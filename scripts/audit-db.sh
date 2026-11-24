#!/usr/bin/env sh
set -eu
# Read-only metadata inventory over the existing Docker network; no published DB port.
docker compose exec -T backend uv run --frozen python -m app.audit_schema --live --output /tmp/si-schema-audit.json
docker compose exec -T backend cat /tmp/si-schema-audit.json
