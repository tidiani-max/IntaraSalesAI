#!/bin/bash
# ==============================================================================
# REDEPLOY SCRIPT — sales.intaraai.com
# Safe update: pull code → run new migrations → rebuild → restart
# Does NOT wipe the database. Safe to run anytime.
# ==============================================================================
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "${GREEN}=== Starting Safe Redeploy ===${NC}"
cd "$SRC_DIR"

# Source env so docker compose picks up all variables
if [ -f "$SRC_DIR/backend/.env" ]; then
    set -a
    source "$SRC_DIR/backend/.env"
    set +a
fi

# 1. Pull latest code
echo -e "${GREEN}[1/4] Pulling latest code...${NC}"
git fetch origin && git reset --hard origin/main

# 2. Rebuild and restart containers
echo -e "${GREEN}[2/4] Rebuilding containers...${NC}"
docker compose up -d --build
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Build failed!${NC}"; exit 1; fi

# Wait for backend to be healthy instead of fixed sleep
echo -e "${YELLOW}Waiting for backend to be healthy...${NC}"
for i in $(seq 1 24); do
    if docker compose exec -T backend echo "ok" > /dev/null 2>&1; then
        echo -e "${GREEN}Backend is ready.${NC}"
        break
    fi
    echo "  Waiting... ($((i * 5))s)"
    sleep 5
done

# 3. Run any new migrations using run --rm to avoid exec into crashing container
echo -e "${GREEN}[3/4] Running Alembic migrations...${NC}"
docker compose run --rm -T backend alembic upgrade head
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Migration failed!${NC}"; exit 1; fi

# 4. Restart backend to pick up changes
echo -e "${GREEN}[4/4] Restarting backend...${NC}"
docker compose restart backend
sleep 5

echo -e "${GREEN}=== Redeploy Complete! ===${NC}"