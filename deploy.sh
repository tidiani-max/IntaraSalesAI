#!/bin/bash
# ==============================================================================
# DEPLOYMENT SCRIPT — sales.intaraai.com (Docker Compose Edition)
# ==============================================================================
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOMAIN="sales.intaraai.com"
EMAIL="admin@intaraai.com"
FE_PORT="5663"
BE_PORT="5664"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}=== Starting Deployment for $DOMAIN ===${NC}"

# 1. Firewall Configuration
echo -e "${GREEN}[1/7] Configuring Firewall (UFW)...${NC}"
if command -v ufw > /dev/null; then
    sudo ufw allow OpenSSH
    sudo ufw allow 'Nginx Full'
    sudo ufw allow "$FE_PORT/tcp"
    sudo ufw allow "$BE_PORT/tcp"
else
    echo -e "${YELLOW}UFW not found, skipping firewall setup.${NC}"
fi

# 2. Check System Prerequisites (Docker & Nginx)
echo -e "${GREEN}[2/7] Verifying System Prerequisites...${NC}"

if ! command -v docker > /dev/null; then
    echo -e "${YELLOW}Docker not found. Installing docker.io...${NC}"
    sudo apt-get update && sudo apt-get install -y docker.io
fi

if ! docker compose version > /dev/null 2>&1; then
    if command -v docker-compose > /dev/null; then
        echo -e "${YELLOW}docker compose v2 not found, but older docker-compose exists.${NC}"
    else
        echo -e "${YELLOW}Docker Compose not found. Installing docker-compose-plugin...${NC}"
        sudo apt-get update && sudo apt-get install -y docker-compose-plugin
    fi
fi

if ! command -v nginx > /dev/null; then
    echo -e "${YELLOW}Nginx not found. Installing nginx...${NC}"
    sudo apt-get update && sudo apt-get install -y nginx
fi

if ! command -v certbot > /dev/null; then
    echo -e "${YELLOW}Certbot not found. Installing certbot...${NC}"
    sudo apt-get update && sudo apt-get install -y certbot python3-certbot-nginx
fi

# 3. Environment File (.env) Setup
echo -e "${GREEN}[3/7] Setting up environment files...${NC}"
ENV_PATH="$SRC_DIR/backend/.env"

cat <<'EOF' > "$ENV_PATH"
# ==============================================================================
# intaraSales — Production Environment
# ==============================================================================

# --- Security ---
SECRET_KEY=super-secret-production-key-minimum-32-characters-abc123xyz456
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
ENCRYPTION_KEY=w8-GV9dNujYJvgWjMV-nCP3CLJfZiPOG96fH4fBHx1g=
ADMIN_SECRET_KEY=Diawara2024!Admin#Secure

# --- Environment ---
ENVIRONMENT=production

# --- Database (local Docker PostgreSQL) ---
DB_PASSWORD=HYYaclTtZXBSlieMyNHoQKVxHilMwEXq
DATABASE_URL=postgresql+asyncpg://evolution:HYYaclTtZXBSlieMyNHoQKVxHilMwEXq@db:5432/whatsapp_saas_indonesia
SYNC_DATABASE_URL=postgresql://evolution:HYYaclTtZXBSlieMyNHoQKVxHilMwEXq@db:5432/whatsapp_saas_indonesia

# --- Redis (local Docker Redis) ---
REDIS_URL=redis://redis:6379/0

# --- App URLs ---
BACKEND_URL=https://sales.intaraai.com/api
FRONTEND_URL=https://sales.intaraai.com
WEBHOOK_BASE_URL=https://sales.intaraai.com/api

# --- Next.js Public URLs (baked at build time) ---
NEXT_PUBLIC_API_URL=https://sales.intaraai.com/api
NEXT_PUBLIC_BACKEND_URL=https://sales.intaraai.com/api
NEXT_PUBLIC_APP_URL=https://sales.intaraai.com

# --- Evolution API (internal Docker network) ---
EVOLUTION_API_URL=http://evolution-api:8080
EVOLUTION_API_KEY=evolution-secret-key-2024

# --- OTP ---
DBUDDYZ_TOKEN=ff4ff341899b637ac7001f8e86de32d0
OTP_EVOLUTION_INSTANCE=suguai-otp

# --- Anthropic AI ---
ANTHROPIC_API_KEY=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

# --- Cloudinary (image/file storage) ---
CLOUDINARY_CLOUD_NAME=dyuxflv3l
CLOUDINARY_API_KEY=487151796862266
CLOUDINARY_API_SECRET=yJ-FSjLqFWXKcDmp7H0J_pe7ztw

# --- Payment Bridge ---
PAYMENT_BRIDGE_API_KEY=PB-3EOknY4jTssOJXHdFnD5bYDs
PAYMENT_BRIDGE_API_URL=https://paymentbridge.intaraai.com
PAYMENT_BRIDGE_GATEWAY_ID=d8b16abfacb649b6a2d41b41e5192bd4
PAYMENT_BRIDGE_PRODUCT_CODE=AIRES
PAYMENT_BRIDGE_WEBHOOK_SECRET=b'whsec_i2uOwoMa8w1gKgdPIAZfQiMs3U1nDhrCDPTf9ZV2'

# --- Midtrans ---
MIDTRANS_CLIENT_KEY=Mid-client-xxxxxxxxxxxxxxxx
MIDTRANS_SERVER_KEY=Mid-server-xxxxxxxxxxxxxxxx
NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=false

# --- Meta / WhatsApp Cloud API ---
META_APP_ID=1098920539035078
META_APP_SECRET=aca5ebdd58e426fd082416ce31ecde61
META_VERIFY_TOKEN=my_whatsapp_verify_token_2024
NEXT_PUBLIC_META_APP_ID=1098920539035078
NEXT_PUBLIC_META_CONFIG_ID=895305853389374
WHATSAPP_ACCESS_TOKEN=EAAht8DZCGt8ABQwllaApiS1NZAZBmJ6xRWqJeGBzjIsJnAFAPSKriZCutuUHP8z8KQEqfXajzsbqsCZASZCHGUonoheNRBhIr54F8SbIK6B06QDDcDcZBZBpfSz98Np40QV8j0wu1r6YZAOCjHZBsld9p0t61SApHDQp1yxDf20gi2aatv44vGEf95CxP11BkqgYqNdNy2tjZCshWjngTmLZCvvKtzU75r5nasJZC1GZBWTb7Id307EM085kRWgPRWI91QXo8TZAc9F1B1ZCag1YXGpdKhjaCCwV7gZDZD
WHATSAPP_PHONE_NUMBER_ID=935052733035257
EOF

echo -e "${GREEN}.env file created/updated successfully.${NC}"

# 4. Pull and Start Services via Docker Compose
echo -e "${GREEN}[4/7] Starting application containers...${NC}"

set -a
source "$ENV_PATH"
set +a

cd "$SRC_DIR"
docker compose down 2>/dev/null || true
docker compose up -d --build

if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Docker Compose build or startup failed!${NC}"
    exit 1
fi

# 5. Run Database Migrations
echo -e "${GREEN}[5/7] Running database migrations...${NC}"
echo -e "${YELLOW}Waiting 15 seconds for database to be ready...${NC}"
sleep 15

docker compose exec -T backend alembic upgrade head
if [ $? -ne 0 ]; then
    echo -e "${YELLOW}WARNING: Alembic migration failed or already up to date. Continuing...${NC}"
fi

# 6. Restore seed data
echo -e "${GREEN}[6/7] Checking for seed data...${NC}"
if [ -f "$SRC_DIR/local_data_fresh.sql" ]; then
    echo -e "${YELLOW}Found local_data_fresh.sql — restoring seed data...${NC}"
    docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia < "$SRC_DIR/local_data_fresh.sql"
    echo -e "${GREEN}Seed data restored.${NC}"
    docker compose restart backend
    echo -e "${GREEN}Backend restarted.${NC}"
else
    echo -e "${YELLOW}No local_data_fresh.sql found — skipping seed data restore.${NC}"
fi

# 7. Write Host Nginx Config
echo -e "${GREEN}[7/7] Writing host Nginx config...${NC}"
NGINX_CONF="/etc/nginx/sites-available/$DOMAIN"

sudo tee "$NGINX_CONF" > /dev/null <<EOF
server {
    server_name $DOMAIN;
    client_max_body_size 100M;

    # Next.js Frontend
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

    # FastAPI Backend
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

    # WebSocket for QR stream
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

    # Uploads / Media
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

# SSL Configuration
echo -e "${GREEN}[SSL] Requesting SSL Certificate from Let's Encrypt...${NC}"
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos -m $EMAIL --redirect

echo -e "${GREEN}=== Deployment Complete! Visit https://$DOMAIN ===${NC}"