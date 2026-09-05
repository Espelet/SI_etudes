#!/usr/bin/env bash
# Per-boot startup for the SI Études dev environment.
# Starts PostgreSQL, ensures the app/test databases exist and applies migrations.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PG_MAJOR=17
PG_BIN="/usr/lib/postgresql/${PG_MAJOR}/bin"
export PGDATA="${PGDATA:-$HOME/pgdata}"
export PATH="$HOME/.local/bin:$PATH"

set -a
# shellcheck disable=SC1091
. "${REPO_ROOT}/.env"
set +a
export POSTGRES_HOST=127.0.0.1
export POSTGRES_PORT="${POSTGRES_PORT:-5432}"

echo "==> Starting PostgreSQL"
if ! "${PG_BIN}/pg_ctl" -D "${PGDATA}" status >/dev/null 2>&1; then
  "${PG_BIN}/pg_ctl" -D "${PGDATA}" -l "$HOME/pg.log" \
    -o "-p ${POSTGRES_PORT} -k /tmp -c listen_addresses=127.0.0.1" -w start
else
  echo "PostgreSQL already running"
fi

echo "==> Waiting for PostgreSQL to accept connections"
for _ in $(seq 1 30); do
  if "${PG_BIN}/pg_isready" -h 127.0.0.1 -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "==> Ensuring databases exist"
for db in "${POSTGRES_DB}" "${POSTGRES_DB}_test"; do
  if ! "${PG_BIN}/psql" -h /tmp -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d postgres \
    -tAc "SELECT 1 FROM pg_database WHERE datname='${db}'" | grep -q 1; then
    "${PG_BIN}/psql" -h /tmp -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d postgres \
      -c "CREATE DATABASE ${db} OWNER ${POSTGRES_USER}"
  fi
done

echo "==> Applying database migrations"
cd "${REPO_ROOT}/backend"
uv run --frozen alembic upgrade head

echo "==> start.sh complete"
