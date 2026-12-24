#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "[entrypoint] Running database migrations..."
  node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
fi

echo "[entrypoint] Starting Spec1al Infra API..."
exec "$@"
