#!/bin/sh
set -eu
curl --fail --silent --show-error "http://localhost:${BACKEND_PORT:-8000}/api/v1/health"
curl --fail --silent --show-error "http://localhost:${FRONTEND_PORT:-5173}/api/v1/health"
curl --fail --silent --show-error --output /dev/null "http://localhost:${FRONTEND_PORT:-5173}/"
