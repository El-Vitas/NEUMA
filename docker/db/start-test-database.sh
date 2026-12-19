#!/usr/bin/env bash
# Starts a throwaway PostgreSQL for the backend tests and prints the variables they read.
#
# The test database is rebuilt every run, so it does not need to survive a crash: no disk flushes and the data in
# memory make the integration suite about a third faster than the default settings.
#
#   eval "$(bash docker/db/start-test-database.sh)"
#   bun run test        # from apps/backend
#
# Stop it with: docker rm -f neuma-test-database
set -euo pipefail

NAME="neuma-test-database"
PORT="${NEUMA_TEST_DATABASE_PORT:-5544}"
IMAGE="postgres:18.4-alpine"

docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" \
  -e POSTGRES_USER=neuma -e POSTGRES_PASSWORD=test -e POSTGRES_DB=neuma_test \
  -p "127.0.0.1:$PORT:5432" \
  --tmpfs /var/lib/postgresql:rw,size=2g \
  "$IMAGE" \
  -c fsync=off -c synchronous_commit=off -c full_page_writes=off -c max_connections=300 -c shared_buffers=512MB \
  >/dev/null

for _ in $(seq 60); do
  docker exec "$NAME" pg_isready -U neuma >/dev/null 2>&1 && break
  sleep 1
done

echo "export TEST_DATABASE_URL=postgresql://neuma:test@127.0.0.1:$PORT/neuma_test"
echo "export TEST_DATABASE_ADMIN_URL=postgresql://neuma:test@127.0.0.1:$PORT/postgres"
