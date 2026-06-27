#!/bin/bash

# ==============================================================================
# REDEPLOY SCRIPT — sales.intaraai.com (Docker Compose Edition)
# ==============================================================================

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_PATH="$SRC_DIR/backend/.env"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}=== Starting Redeployment ===${NC}"

# 1. Pull Latest Code
echo -e "${GREEN}[1/4] Pulling latest code...${NC}"
cd "$SRC_DIR"
git pull
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: git pull failed! Aborting redeployment...${NC}"
    exit 1
fi

# 2. Check for environment file
if [ ! -f "$ENV_PATH" ]; then
    echo -e "${RED}ERROR: Environment file not found at $ENV_PATH! Please run deploy.sh first.${NC}"
    exit 1
fi

# 3. Rebuild & Restart Containers
echo -e "${GREEN}[2/4] Rebuilding and starting containers...${NC}"
# Load env variables for docker compose build-arg interpolation
if [ -f "$ENV_PATH" ]; then
    set -a
    source "$ENV_PATH"
    set +a
fi

docker compose down 2>/dev/null || true
docker compose up -d --build
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: docker compose up failed!${NC}"
    exit 1
fi

# 4. Reload Nginx (sanity check)
echo -e "${GREEN}[3/4] Checking and reloading Nginx...${NC}"
if command -v nginx > /dev/null; then
    sudo nginx -t && sudo systemctl reload nginx
else
    echo -e "${YELLOW}Nginx not found on host, skipping reload.${NC}"
fi

# 5. Status Verification
echo -e "${GREEN}[4/4] Verifying container status...${NC}"
docker compose ps

echo -e "${GREEN}=== Redeployment Complete! ===${NC}"
