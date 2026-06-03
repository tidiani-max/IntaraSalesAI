#!/bin/bash
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
    CREATE DATABASE evolution_db;
    GRANT ALL PRIVILEGES ON DATABASE evolution_db TO evolution;
EOSQL
