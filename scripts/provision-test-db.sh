#!/usr/bin/env sh
# Recreate the dedicated test database inside its Compose project. This command deletes that test database.
set -eu

: "${POSTGRES_USER:=si_etudes}"
: "${POSTGRES_DB:=si_etudes_test}"

compose() {
  docker compose -p si-etudes-tests -f docker-compose.yml -f docker-compose.test.yml "$@"
}

compose up -d --wait postgres
compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$POSTGRES_DB' AND pid <> pg_backend_pid();" \
  -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\";" \
  -c "CREATE DATABASE \"$POSTGRES_DB\";"
compose run --rm backend uv run --frozen alembic upgrade head
echo "Base Docker de test provisionnée : $POSTGRES_DB"
