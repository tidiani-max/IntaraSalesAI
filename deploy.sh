#!/bin/bash
# ==============================================================================
# DEPLOYMENT SCRIPT — sales.intaraai.com (Docker Compose Edition)
# Full fresh deploy — WIPES THE DATABASE, runs migrations, restores from backup.
#
# ⚠️  EMERGENCY / FIRST-TIME-SETUP USE ONLY. ⚠️
# For routine updates use redeploy.sh instead — it never touches the database.
#
# This script requires typing a confirmation phrase before it will proceed,
# specifically so it can never be run by accident.
# ==============================================================================
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOMAIN="sales.intaraai.com"
EMAIL="admin@intaraai.com"
FE_PORT="5663"
BE_PORT="5664"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "${RED}=============================================================${NC}"
echo -e "${RED}  WARNING: This script WIPES the production database.${NC}"
echo -e "${RED}  It will DROP whatsapp_saas_indonesia and recreate it empty${NC}"
echo -e "${RED}  before restoring from whatever backup file it finds.${NC}"
echo -e "${RED}  If you just want to deploy new code, press Ctrl+C now and${NC}"
echo -e "${RED}  run ./redeploy.sh instead — it does NOT touch the database.${NC}"
echo -e "${RED}=============================================================${NC}"
read -p "Type exactly WIPE PRODUCTION DATA to continue: " CONFIRM
if [ "$CONFIRM" != "WIPE PRODUCTION DATA" ]; then
    echo -e "${YELLOW}Confirmation not matched. Aborting — nothing was touched.${NC}"
    exit 0
fi

echo -e "${GREEN}=== Starting Fresh Deployment for $DOMAIN ===${NC}"

# Prevent this from running at the same time as redeploy.sh (or itself
# twice). Same lockfile as redeploy.sh so the two scripts can't race
# each other's "alembic upgrade head" step.
LOCKFILE="/tmp/intara_deploy.lock"
exec 200>"$LOCKFILE"
if ! flock -n 200; then
    echo -e "${RED}ERROR: Another deploy is already running. Aborting.${NC}"
    exit 1
fi

# 1. Firewall
echo -e "${GREEN}[1/9] Configuring Firewall...${NC}"
if command -v ufw > /dev/null; then
    sudo ufw allow OpenSSH
    sudo ufw allow 'Nginx Full'
    sudo ufw allow "$FE_PORT/tcp"
    sudo ufw allow "$BE_PORT/tcp"
fi

# 2. Prerequisites
echo -e "${GREEN}[2/9] Verifying Prerequisites...${NC}"
command -v docker > /dev/null || { sudo apt-get update && sudo apt-get install -y docker.io; }
docker compose version > /dev/null 2>&1 || sudo apt-get install -y docker-compose-plugin
command -v nginx > /dev/null || sudo apt-get install -y nginx
command -v certbot > /dev/null || sudo apt-get install -y certbot python3-certbot-nginx

# 3. Env file
echo -e "${GREEN}[3/9] Setting up environment...${NC}"
ENV_PATH="$SRC_DIR/backend/.env"

# NOTE: this heredoc writes backend/.env from the values embedded below.
# If you rotate any secret, update it here AND on the VPS file directly —
# whichever was changed last wins the next time this script runs.
cat <<'EOF' > "$ENV_PATH"
SECRET_KEY=super-secret-production-key-minimum-32-characters-abc123xyz456
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
ENCRYPTION_KEY=w8-GV9dNujYJvgWjMV-nCP3CLJfZiPOG96fH4fBHx1g=
ADMIN_SECRET_KEY=Diawara2024!Admin#Secure
ENVIRONMENT=production
DB_PASSWORD=HYYaclTtZXBSlieMyNHoQKVxHilMwEXq
DATABASE_URL=postgresql+asyncpg://evolution:HYYaclTtZXBSlieMyNHoQKVxHilMwEXq@db:5432/whatsapp_saas_indonesia
SYNC_DATABASE_URL=postgresql://evolution:HYYaclTtZXBSlieMyNHoQKVxHilMwEXq@db:5432/whatsapp_saas_indonesia
REDIS_URL=redis://redis:6379/0
BACKEND_URL=https://sales.intaraai.com/api
FRONTEND_URL=https://sales.intaraai.com
WEBHOOK_BASE_URL=https://sales.intaraai.com/api
WEBHOOK_INTERNAL_URL=http://whatsapp-backend:8000
NEXT_PUBLIC_API_URL=https://sales.intaraai.com/api
NEXT_PUBLIC_API_URL=https://sales.intaraai.com/api
NEXT_PUBLIC_BACKEND_URL=https://sales.intaraai.com/api
NEXT_PUBLIC_APP_URL=https://sales.intaraai.com
EVOLUTION_API_URL=http://evolution-api:8080
EVOLUTION_API_KEY=evolution-secret-key-2024
DBUDDYZ_TOKEN=ff4ff341899b637ac7001f8e86de32d0
OTP_EVOLUTION_INSTANCE=suguai-otp
ANTHROPIC_API_KEY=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
CLOUDINARY_CLOUD_NAME=dyuxflv3l
CLOUDINARY_API_KEY=487151796862266
CLOUDINARY_API_SECRET=yJ-FSjLqFWXKcDmp7H0J_pe7ztw
PAYMENT_BRIDGE_API_KEY=PB-3EOknY4jTssOJXHdFnD5bYDs
PAYMENT_BRIDGE_API_URL=https://paymentbridge.intaraai.com
PAYMENT_BRIDGE_GATEWAY_ID=d8b16abfacb649b6a2d41b41e5192bd4
PAYMENT_BRIDGE_PRODUCT_CODE=AIRES
PAYMENT_BRIDGE_WEBHOOK_SECRET=b'whsec_i2uOwoMa8w1gKgdPIAZfQiMs3U1nDhrCDPTf9ZV2'
MIDTRANS_CLIENT_KEY=Mid-client-xxxxxxxxxxxxxxxx
MIDTRANS_SERVER_KEY=Mid-server-xxxxxxxxxxxxxxxx
NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=false
META_APP_ID=1098920539035078
META_APP_SECRET=aca5ebdd58e426fd082416ce31ecde61
META_VERIFY_TOKEN=my_whatsapp_verify_token_2024
NEXT_PUBLIC_META_APP_ID=1098920539035078
NEXT_PUBLIC_META_CONFIG_ID=895305853389374
WHATSAPP_ACCESS_TOKEN=EAAht8DZCGt8ABQwllaApiS1NZAZBmJ6xRWqJeGBzjIsJnAFAPSKriZCutuUHP8z8KQEqfXajzsbqsCZASZCHGUonoheNRBhIr54F8SbIK6B06QDDcDcZBZBpfSz98Np40QV8j0wu1r6YZAOCjHZBsld9p0t61SApHDQp1yxDf20gi2aatv44vGEf95CxP11BkqgYqNdNy2tjZCshWjngTmLZCvvKtzU75r5nasJZC1GZBWTb7Id307EM085kRWgPRWI91QXo8TZAc9F1B1ZCag1YXGpdKhjaCCwV7gZDZD
WHATSAPP_PHONE_NUMBER_ID=935052733035257
EOF

set -a; source "$ENV_PATH"; set +a

# 4. Backup existing VPS data BEFORE wiping
echo -e "${GREEN}[4/9] Backing up existing database from VPS...${NC}"
cd "$SRC_DIR"

DB_RUNNING=$(docker compose ps db --format json 2>/dev/null | grep -c "running" || true)
if [ "$DB_RUNNING" -gt 0 ]; then
    BUSINESSES_COUNT=$(docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -tAc "SELECT COUNT(*) FROM businesses;" 2>/dev/null || echo "0")
    echo -e "${YELLOW}Found $BUSINESSES_COUNT businesses in current VPS database.${NC}"

    if [ "$BUSINESSES_COUNT" -gt 0 ]; then
        echo -e "${YELLOW}Dumping VPS data before wipe...${NC}"
        docker compose exec -T db pg_dump \
            -U evolution \
            -d whatsapp_saas_indonesia \
            --data-only \
            --column-inserts \
            --disable-triggers \
            -f /tmp/vps_auto_backup.sql
        docker compose cp db:/tmp/vps_auto_backup.sql "$SRC_DIR/local_data_fresh.sql"
        echo -e "${GREEN}VPS data backed up to local_data_fresh.sql${NC}"

        # ALSO copy to a timestamped, never-overwritten backup folder so a
        # second run of this script (or any mistake) can never destroy the
        # only copy of the pre-wipe data.
        mkdir -p "$SRC_DIR/db_backups"
        cp "$SRC_DIR/local_data_fresh.sql" "$SRC_DIR/db_backups/pre_wipe_$(date +%Y%m%d_%H%M%S).sql"
        echo -e "${GREEN}Also archived to db_backups/ (kept permanently).${NC}"
    else
        echo -e "${YELLOW}No business data on VPS, skipping backup.${NC}"
    fi
else
    echo -e "${YELLOW}DB container not running, skipping backup.${NC}"
fi

# 5. Wipe DB and start fresh
echo -e "${GREEN}[5/9] Resetting database...${NC}"
docker compose down 2>/dev/null || true
docker compose up -d db redis

echo -e "${YELLOW}Waiting 20 seconds for PostgreSQL...${NC}"
sleep 20

docker compose exec -T db psql -U evolution -d postgres -c \
    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'whatsapp_saas_indonesia' AND pid <> pg_backend_pid();"
docker compose exec -T db psql -U evolution -d postgres -c "DROP DATABASE IF EXISTS whatsapp_saas_indonesia;"
docker compose exec -T db psql -U evolution -d postgres -c "CREATE DATABASE whatsapp_saas_indonesia;"

# 6. Build with NO CACHE — guarantees new files/models are actually included
echo -e "${GREEN}[6/9] Building containers (no cache)...${NC}"
docker compose build --no-cache
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Build failed!${NC}"; exit 1; fi

echo -e "${YELLOW}Starting all containers...${NC}"
docker compose up -d
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Failed to start containers!${NC}"; exit 1; fi

echo -e "${YELLOW}Waiting for backend to respond...${NC}"
BACKEND_READY=false
for i in $(seq 1 24); do
    if curl -sf http://localhost:$BE_PORT/docs > /dev/null 2>&1; then
        BACKEND_READY=true
        break
    fi
    echo "  Waiting... ($((i * 5))s)"
    sleep 5
done
if [ "$BACKEND_READY" = false ]; then
    echo -e "${RED}ERROR: Backend did not come up. Recent logs:${NC}"
    docker compose logs backend --tail 60
    exit 1
fi

# 7. Run migrations
echo -e "${GREEN}[7/9] Running Alembic migrations...${NC}"
docker compose exec -T backend alembic upgrade head
if [ $? -ne 0 ]; then echo -e "${RED}ERROR: Migration failed!${NC}"; exit 1; fi
echo -e "${GREEN}Migrations complete.${NC}"

# 8. Restore data
echo -e "${GREEN}[8/9] Restoring seed data...${NC}"
if [ -f "$SRC_DIR/local_data_fresh.sql" ]; then
    echo -e "${YELLOW}Restoring from local_data_fresh.sql...${NC}"
    docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia < "$SRC_DIR/local_data_fresh.sql"
    echo -e "${GREEN}Data restored.${NC}"
    docker compose restart backend
    sleep 10
else
    echo -e "${YELLOW}No local_data_fresh.sql found — skipping restore. Clean install.${NC}"
fi

# 9. Nginx + SSL
echo -e "${GREEN}[9/9] Writing Nginx config...${NC}"
NGINX_CONF="/etc/nginx/sites-available/$DOMAIN"
sudo tee "$NGINX_CONF" > /dev/null <<EOF
server {
    server_name $DOMAIN;
    client_max_body_size 100M;
    location / {
        proxy_pass http://127.0.0.1:$FE_PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    location /api/ {
        rewrite ^/api/(.*)$ /\$1 break;
        proxy_pass http://127.0.0.1:$BE_PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'keep-alive';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    location /api/auth/whatsapp/qr-stream {
        rewrite ^/api/(.*)$ /\$1 break;
        proxy_pass http://127.0.0.1:$BE_PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
    location /uploads/ {
        proxy_pass http://127.0.0.1:$BE_PORT/uploads/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    listen 80;
}
EOF

sudo ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/"
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos -m $EMAIL --redirect

echo -e "${GREEN}=== Fresh Deployment Complete! Visit https://$DOMAIN ===${NC}"