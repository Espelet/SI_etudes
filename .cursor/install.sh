#!/usr/bin/env bash
# Idempotent bootstrap for the SI Études dev environment (native, non-Docker).
# Installs PostgreSQL 17, uv + Python 3.13, backend and frontend dependencies,
# creates a local .env and initialises a PostgreSQL data directory.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PG_MAJOR=17
PG_BIN="/usr/lib/postgresql/${PG_MAJOR}/bin"
export PGDATA="${PGDATA:-$HOME/pgdata}"
UV_VERSION=0.12.10

echo "==> Installing system packages (PostgreSQL ${PG_MAJOR}, build tools)"
if [ ! -x "${PG_BIN}/postgres" ]; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq curl ca-certificates gnupg lsb-release build-essential
  sudo install -d /usr/share/postgresql-common/pgdg
  sudo curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc \
    -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc
  echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" \
    | sudo tee /etc/apt/sources.list.d/pgdg.list >/dev/null
  sudo apt-get update -qq
  sudo apt-get install -y -qq "postgresql-${PG_MAJOR}" "postgresql-client-${PG_MAJOR}"
else
  echo "PostgreSQL ${PG_MAJOR} already installed"
fi

echo "==> Installing uv ${UV_VERSION}"
if ! command -v uv >/dev/null 2>&1; then
  curl -LsSf "https://astral.sh/uv/${UV_VERSION}/install.sh" | sh
fi
export PATH="$HOME/.local/bin:$PATH"

echo "==> Creating local .env if missing"
if [ ! -f "${REPO_ROOT}/.env" ]; then
  cp "${REPO_ROOT}/.env.example" "${REPO_ROOT}/.env"
  # Dev-only synthetic password for the local, non-published database.
  sed -i 's/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=dev_local_password/' "${REPO_ROOT}/.env"
fi

echo "==> Syncing backend dependencies (Python 3.13)"
cd "${REPO_ROOT}/backend"
uv python install 3.13
uv sync --frozen

echo "==> Installing frontend dependencies"
cd "${REPO_ROOT}"
npm ci

echo "==> Initialising PostgreSQL data directory"
if [ ! -f "${PGDATA}/PG_VERSION" ]; then
  set -a
  # shellcheck disable=SC1091
  . "${REPO_ROOT}/.env"
  set +a
  mkdir -p "${PGDATA}"
  PWFILE="$(mktemp)"
  printf '%s' "${POSTGRES_PASSWORD}" > "${PWFILE}"
  "${PG_BIN}/initdb" -D "${PGDATA}" -U "${POSTGRES_USER}" \
    --auth-local=trust --auth-host=scram-sha-256 --pwfile="${PWFILE}" --encoding=UTF8
  rm -f "${PWFILE}"
else
  echo "PostgreSQL data directory already initialised at ${PGDATA}"
fi

echo "==> install.sh complete"
