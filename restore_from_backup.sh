#!/bin/bash
# ==============================================================================
# RESTORE FROM BACKUP — sales.intaraai.com
# Restores business data into the running database after a fresh deploy,
# redeploy, or VPS snapshot restore. Run this AFTER redeploy.sh has
# completed successfully and the backend is verified healthy.
#
# Usage: ./restore_from_backup.sh path/to/backup.sql
# ==============================================================================
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

BACKUP_FILE="$1"
if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}Usage: $0 path/to/backup.sql${NC}"
    exit 1
fi

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SRC_DIR"

echo -e "${YELLOW}This will restore data from:${NC} $BACKUP_FILE"
echo -e "${YELLOW}into the whatsapp_saas_indonesia database on this server.${NC}"
echo -e "${YELLOW}Existing rows with the same IDs may cause conflicts if data already exists.${NC}"
read -p "Continue? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

# Make sure backend/db are up before restoring
docker compose up -d db
sleep 3

echo -e "${GREEN}Restoring...${NC}"
docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia < "$BACKUP_FILE"
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Restore failed or had errors. Check output above.${NC}"
    exit 1
fi

echo -e "${GREEN}Restore complete. Restarting backend...${NC}"
docker compose restart backend
sleep 5

echo -e "${GREEN}Verifying...${NC}"
BUSINESSES_COUNT=$(docker compose exec -T db psql -U evolution -d whatsapp_saas_indonesia -tAc "SELECT COUNT(*) FROM businesses;" 2>/dev/null || echo "0")
echo -e "${GREEN}Businesses now in database: $BUSINESSES_COUNT${NC}"
echo -e "${GREEN}Done. Test login to confirm accounts are back.${NC}"