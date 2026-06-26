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

# Docker
if ! command -v docker > /dev/null; then
    echo -e "${YELLOW}Docker not found. Installing docker.io...${NC}"
    sudo apt-get update && sudo apt-get install -y docker.io
fi

# Docker Compose
if ! docker compose version > /dev/null 2>&1; then
    if command -v docker-compose > /dev/null; then
        echo -e "${YELLOW}docker compose v2 command not found, but older docker-compose exists.${NC}"
    else
        echo -e "${YELLOW}Docker Compose not found. Installing docker-compose-plugin...${NC}"
        sudo apt-get update && sudo apt-get install -y docker-compose-plugin
    fi
fi

# Nginx
if ! command -v nginx > /dev/null; then
    echo -e "${YELLOW}Nginx not found. Installing nginx...${NC}"
    sudo apt-get update && sudo apt-get install -y nginx
fi

# Certbot
if ! command -v certbot > /dev/null; then
    echo -e "${YELLOW}Certbot not found. Installing certbot and python3-certbot-nginx...${NC}"
    sudo apt-get update && sudo apt-get install -y certbot python3-certbot-nginx
fi

# 3. Environment File (.env) Setup
echo -e "${GREEN}[3/6] Setting up environment files...${NC}"
ENV_PATH="$SRC_DIR/backend/.env"

if [ ! -f "$ENV_PATH" ]; then
    echo -e "${YELLOW}Creating default .env file in $ENV_PATH...${NC}"
    
    # Generate random passwords & keys
    DB_PASS=$(openssl rand -hex 16)
    SECRET_KEY=$(openssl rand -hex 32)
    ENCRYPTION_KEY=$(openssl rand -base64 32)
    EVO_KEY=$(openssl rand -hex 16)

    cat <<EOF > "$ENV_PATH"
# Database Configuration
DB_PASSWORD=$DB_PASS
DATABASE_URL=postgresql+asyncpg://evolution:$DB_PASS@db:5432/whatsapp_saas_indonesia
SYNC_DATABASE_URL=postgresql://evolution:$DB_PASS@db:5432/whatsapp_saas_indonesia

# Redis Configuration
REDIS_URL=redis://redis:6379/0

# Security
SECRET_KEY=$SECRET_KEY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
ENCRYPTION_KEY=$ENCRYPTION_KEY
ADMIN_SECRET_KEY=$(openssl rand -hex 12)

# Environment
ENVIRONMENT=production

# App URLs
BACKEND_URL=https://$DOMAIN/api
FRONTEND_URL=https://$DOMAIN

# Evolution API
EVOLUTION_API_URL=http://evolution-api:8080
EVOLUTION_API_KEY=$EVO_KEY

# Next.js Build-time environment variables
NEXT_PUBLIC_API_URL=https://$DOMAIN/api
NEXT_PUBLIC_BACKEND_URL=https://$DOMAIN/api
EOF
    echo -e "${GREEN}Created .env file with generated secure keys. Please update remaining vars if needed.${NC}"
else
    echo -e "${GREEN}Existing .env file found in $ENV_PATH. Using it.${NC}"
fi

# 4. Pull and Start Services via Docker Compose
echo -e "${GREEN}[4/6] Starting application containers...${NC}"
# Load env variables for docker compose build-arg interpolation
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

    # FastAPI Uploads (Media access)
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
