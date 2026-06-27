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
echo -e "${GREEN}[1/6] Configuring Firewall (UFW)...${NC}"
if command -v ufw > /dev/null; then
    sudo ufw allow OpenSSH
    sudo ufw allow 'Nginx Full'
    sudo ufw allow "$FE_PORT/tcp"
    sudo ufw allow "$BE_PORT/tcp"
else
    echo -e "${YELLOW}UFW not found, skipping firewall setup.${NC}"
fi

# 2. Check System Prerequisites (Docker & Nginx)
echo -e "${GREEN}[2/6] Verifying System Prerequisites...${NC}"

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
echo -e "${GREEN}[3/6] Setting up environment files...${NC}"
ENV_PATH="$SRC_DIR/backend/.env"

if [ ! -f "$ENV_PATH" ]; then
    echo -e "${YELLOW}Creating .env file at $ENV_PATH...${NC}"

    cat <<'EOF' > "$ENV_PATH"
# ==============================================================================
# intaraSales — Production Environment
# ==============================================================================

# --- Security ---
SECRET_KEY=REPLACE_WITH_SECRET_KEY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
ENCRYPTION_KEY=REPLACE_WITH_ENCRYPTION_KEY
ADMIN_SECRET_KEY=REPLACE_WITH_ADMIN_SECRET_KEY

# --- Environment ---
ENVIRONMENT=production

# --- Database (local Docker PostgreSQL) ---
DB_PASSWORD=REPLACE_WITH_DB_PASSWORD
DATABASE_URL=postgresql+asyncpg://evolution:REPLACE_WITH_DB_PASSWORD@db:5432/whatsapp_saas_indonesia
SYNC_DATABASE_URL=postgresql://evolution:REPLACE_WITH_DB_PASSWORD@db:5432/whatsapp_saas_indonesia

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
EVOLUTION_API_KEY=REPLACE_WITH_EVOLUTION_API_KEY

# --- OTP ---
DBUDDYZ_TOKEN=REPLACE_WITH_DBUDDYZ_TOKEN
OTP_EVOLUTION_INSTANCE=suguai-otp

# --- Anthropic AI ---
ANTHROPIC_API_KEY=REPLACE_WITH_ANTHROPIC_API_KEY

# --- Cloudinary (image/file storage) ---
CLOUDINARY_CLOUD_NAME=REPLACE_WITH_CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY=REPLACE_WITH_CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET=REPLACE_WITH_CLOUDINARY_API_SECRET

# --- Payment Bridge ---
PAYMENT_BRIDGE_API_KEY=REPLACE_WITH_PAYMENT_BRIDGE_API_KEY
PAYMENT_BRIDGE_API_URL=https://paymentbridge.intaraai.com
PAYMENT_BRIDGE_GATEWAY_ID=REPLACE_WITH_PAYMENT_BRIDGE_GATEWAY_ID
PAYMENT_BRIDGE_PRODUCT_CODE=AIRES
PAYMENT_BRIDGE_WEBHOOK_SECRET=REPLACE_WITH_PAYMENT_BRIDGE_WEBHOOK_SECRET

# --- Midtrans ---
MIDTRANS_CLIENT_KEY=REPLACE_WITH_MIDTRANS_CLIENT_KEY
MIDTRANS_SERVER_KEY=REPLACE_WITH_MIDTRANS_SERVER_KEY
NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=false

# --- Meta / WhatsApp Cloud API ---
META_APP_ID=REPLACE_WITH_META_APP_ID
META_APP_SECRET=REPLACE_WITH_META_APP_SECRET
META_VERIFY_TOKEN=REPLACE_WITH_META_VERIFY_TOKEN
NEXT_PUBLIC_META_APP_ID=REPLACE_WITH_META_APP_ID
NEXT_PUBLIC_META_CONFIG_ID=REPLACE_WITH_META_CONFIG_ID
WHATSAPP_ACCESS_TOKEN=REPLACE_WITH_WHATSAPP_ACCESS_TOKEN
WHATSAPP_PHONE_NUMBER_ID=REPLACE_WITH_WHATSAPP_PHONE_NUMBER_ID
EOF

    echo -e "${GREEN}.env file created successfully.${NC}"
    echo -e "${RED}IMPORTANT: Edit backend/.env and fill in all REPLACE_WITH_* values before proceeding!${NC}"
    echo -e "${YELLOW}Press ENTER when you have filled in the .env file...${NC}"
    read -r
else
    echo -e "${GREEN}Existing .env file found. Using it as-is.${NC}"
fi

# 4. Pull and Start Services via Docker Compose
echo -e "${GREEN}[4/6] Starting application containers...${NC}"

if [ -f "$ENV_PATH" ]; then
    set -a
    source "$ENV_PATH"
    set +a
fi

cd "$SRC_DIR"
docker compose down 2>/dev/null || true
docker compose up -d --build

if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Docker Compose build or startup failed!${NC}"
    exit 1
fi

# 5. Write Host Nginx Config
echo -e "${GREEN}[5/6] Writing host Nginx config...${NC}"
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

# 6. SSL Configuration
echo -e "${GREEN}[6/6] Requesting SSL Certificate from Let's Encrypt...${NC}"
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos -m $EMAIL --redirect

echo -e "${GREEN}=== Deployment Complete! Visit https://$DOMAIN ===${NC}"