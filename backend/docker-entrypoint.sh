#!/bin/sh
set -e

echo "==> Running database migrations via Alembic..."
alembic -c alembic.ini upgrade head

echo "==> Starting Uvicorn server..."
exec "$@"
