#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'finasist_app') THEN
      CREATE ROLE finasist_app LOGIN PASSWORD '${FINASIST_APP_PASSWORD}';
    ELSE
      ALTER ROLE finasist_app PASSWORD '${FINASIST_APP_PASSWORD}';
    END IF;
  END
  \$\$;
  GRANT CONNECT ON DATABASE finasist TO finasist_app;
  GRANT USAGE ON SCHEMA public TO finasist_app;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO finasist_app;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO finasist_app;
EOSQL
