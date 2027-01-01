set -eu
export PGDATA=$(mktemp -d)
initdb --auth=trust -U postgres >/dev/null
pg_ctl -o "-c listen_addresses=127.0.0.1 -c shared_buffers=16MB -c max_connections=20" -w start
export DATABASE_URL=postgresql://postgres@127.0.0.1/postgres
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/demo-schema.sql
exec node cloud.js
