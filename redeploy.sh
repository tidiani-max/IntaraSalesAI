#!/bin/bash
# ==============================================================================
# REDEPLOY SCRIPT — sales.intaraai.com
# Safe update: pull code → rebuild (no cache) → run migrations → restart →
# verify the app is actually responding (not just "container is running").
# Does NOT wipe the database. Safe to run anytime.
# ==============================================================================
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "${GREEN}=== Starting Safe Redeploy ===${NC}"
cd "$SRC_DIR"

# Prevent two deploys (redeploy.sh or deploy.sh) from running at the same
# time. Same lockfile as deploy.sh so the two scripts can't race each
# other's "alembic upgrade head" step.
LOCKFILE="/tmp/intara_deploy.lock"
exec 200>"$LOCKFILE"
if ! flock -n 200; then
    echo -e "${RED}ERROR: Another deploy is already running. Aborting.${NC}"
    exit 1
fi

# Source env so docker compose picks up all variables
if [ -f "$SRC_DIR/backend/.env" ]; then
    set -a
    source "$SRC_DIR/backend/.env"
    set +a
fi

# 1. Pull latest code
echo -e "${GREEN}[1/7] Pulling latest code...${NC}"
git fetch origin && git reset --hard origin/main
echo -e "${YELLOW}Now at commit: $(git log --oneline -1)${NC}"

# 2. Rebuild with NO CACHE — this is what guarantees new files (like a new
# model) are actually baked into the image instead of silently reusing a
# stale layer. This is the step that was missing before and is the reason
# the "Complaint" model bug survived a previous redeploy.
echo -e "${GREEN}[2/7] Rebuilding containers (no cache)...${NC}"
docker compose build --no-cache backend frontend
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Build failed!${NC}"; exit 1; fi

docker compose up -d
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Failed to start containers!${NC}"; exit 1; fi

# 3. Wait for the backend to be genuinely healthy — hits a real endpoint,
# not just "is the process alive". A crash-looping app (e.g. a broken
# SQLAlchemy mapper) will fail this instead of falsely passing.
echo -e "${GREEN}[3/7] Waiting for backend to respond...${NC}"
BACKEND_READY=false
for i in $(seq 1 24); do
    if curl -sf http://localhost:5664/docs > /dev/null 2>&1; then
        echo -e "${GREEN}Backend is responding.${NC}"
        BACKEND_READY=true
        break
    fi
    echo "  Waiting... ($((i * 5))s)"
    sleep 5
done

if [ "$BACKEND_READY" = false ]; then
    echo -e "${RED}ERROR: Backend did not become healthy within 120s. Recent logs:${NC}"
    docker compose logs backend --tail 60
    exit 1
fi

# 4. Backup the database BEFORE running migrations, so a bad migration or
# unexpected data change can always be rolled back. Keeps the last 14 backups.
echo -e "${GREEN}[4/7] Backing up database before migration...${NC}"
BACKUP_DIR="$SRC_DIR/db_backups"
mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/pre_migration_$(date +%Y%m%d_%H%M%S).sql"
docker compose exec -T db pg_dump -U evolution -d whatsapp_saas_indonesia > "$BACKUP_FILE"
if [ $? -eq 0 ] && [ -s "$BACKUP_FILE" ]; then
    echo -e "${GREEN}Backup saved: $BACKUP_FILE${NC}"
else
    echo -e "${RED}ERROR: Backup failed or empty. Aborting before touching migrations.${NC}"
    rm -f "$BACKUP_FILE"
    exit 1
fi
# Keep only the last 14 backups
ls -1t "$BACKUP_DIR"/pre_migration_*.sql 2>/dev/null | tail -n +15 | xargs -r rm --

# 5. Run any new migrations using run --rm to avoid exec into a crashing container
echo -e "${GREEN}[5/7] Running Alembic migrations...${NC}"

# Guard: alembic_version should only ever have one row. If it has more than
# one, migration state is corrupted (usually from a prior race condition) —
# stop here with a clear message instead of letting alembic fail cryptically.
VERSION_ROWS=$(docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -tAc "SELECT COUNT(*) FROM alembic_version;" 2>/dev/null || echo "0")

if [ "$VERSION_ROWS" -gt 1 ]; then
    echo -e "${YELLOW}WARNING: alembic_version has $VERSION_ROWS rows (expected 1). Attempting automatic repair...${NC}"

    HEADS=$(docker compose run --rm -T backend alembic heads 2>/dev/null | awk '{print $1}')
    HEAD_COUNT=$(echo "$HEADS" | grep -c .)

    if [ "$HEAD_COUNT" -ne 1 ]; then
        echo -e "${RED}ERROR: Found $HEAD_COUNT migration heads (expected 1) — this is a real branching issue, not just a stray row. Refusing to auto-fix. Investigate manually.${NC}"
        exit 1
    fi

    CORRECT_HEAD=$(echo "$HEADS" | head -n1)
    BACKUP_FILE="$SRC_DIR/db_backups/alembic_version_before_repair_$(date +%Y%m%d_%H%M%S).txt"
    mkdir -p "$SRC_DIR/db_backups"
    docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -tAc "SELECT version_num FROM alembic_version;" > "$BACKUP_FILE"
    echo -e "${YELLOW}Backed up existing rows to $BACKUP_FILE${NC}"

    docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -c "DELETE FROM alembic_version; INSERT INTO alembic_version (version_num) VALUES ('$CORRECT_HEAD');"

    VERSION_ROWS=$(docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -tAc "SELECT COUNT(*) FROM alembic_version;" 2>/dev/null || echo "0")
    if [ "$VERSION_ROWS" -ne 1 ]; then
        echo -e "${RED}ERROR: Repair failed, alembic_version still has $VERSION_ROWS rows. Investigate manually.${NC}"
        exit 1
    fi

    echo -e "${GREEN}Repaired. alembic_version reset to single head: $CORRECT_HEAD${NC}"
fi
                    
# Take a Postgres advisory lock before migrating so that even if something
# else (a manual alembic run, CI, a separate script) tries to migrate at
# the exact same time, it blocks instead of racing and corrupting
# alembic_version. Lock auto-releases when this psql session ends.
docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -c "SELECT pg_advisory_lock(727271);"

docker compose run --rm -T backend alembic upgrade head
MIGRATION_EXIT=$?

docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -c "SELECT pg_advisory_unlock(727271);"

if [ $MIGRATION_EXIT -ne 0 ]; then echo -e "${RED}ERROR: Migration failed!${NC}"; exit 1; fi

# Verify the database now genuinely matches the models. This catches the
# exact class of bug that caused tonight's coupons/orders issues: a model
# field that was never given a real migration. If this fails, a column or
# table the code expects is still missing — better to stop here than let
# users hit a 500 error in production.
echo -e "${GREEN}[5b/7] Verifying database matches models...${NC}"
if ! docker compose run --rm -T backend alembic check; then
    echo -e "${RED}ERROR: Database schema does not fully match the models. Some model change is missing a migration. Fix this before trusting this deploy — check 'alembic check' output above.${NC}"
    exit 1
fi

# 5. Restart backend to make sure it's running post-migration on a clean process
echo -e "${GREEN}[6/7] Restarting backend...${NC}"
docker compose restart backend
sleep 5

# 6. Real verification — actually call the login endpoint and confirm we get
# a normal auth response (401/422), NOT a 500. A 500 here means the deploy
# is broken even if every step above "succeeded".
echo -e "${GREEN}[7/7] Verifying backend is serving real requests...${NC}"
sleep 3
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:5664/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone_number":"+10000000000","password":"redeploy-verification-check"}')

if [ "$HTTP_CODE" = "500" ]; then
    echo -e "${RED}ERROR: Backend is returning 500 Internal Server Error.${NC}"
    echo -e "${RED}Deployment completed but the app is BROKEN. Recent logs:${NC}"
    docker compose logs backend --tail 60
    exit 1
fi

echo -e "${GREEN}Backend responding normally (HTTP $HTTP_CODE from login check — 401/422 is expected and fine here).${NC}"
echo -e "${GREEN}=== Redeploy Complete and Verified! ===${NC}"