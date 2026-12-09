#!/bin/sh
set -eu
work=$(mktemp -d)
name="academy-postgres-$(basename "$work" | tr '.' '-')"
image="${ACADEMY_POSTGRES_IMAGE:-postgres:16}"
cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
docker run --rm -d --name "$name" -e POSTGRES_PASSWORD=academy-local-only "$image" >/dev/null
tries=0
until docker exec "$name" pg_isready -U postgres -h 127.0.0.1 >/dev/null 2>&1; do
  tries=$((tries + 1))
  if [ "$tries" -ge 30 ]; then docker logs "$name"; exit 1; fi
  sleep 1
done
docker exec "$name" createdb -U postgres academy_orig
docker exec "$name" psql -U postgres -d academy_orig -v ON_ERROR_STOP=1 -c   "CREATE TABLE orders(id int PRIMARY KEY, amount int CHECK (amount >= 0)); INSERT INTO orders VALUES (1,1200),(2,3500);"
docker exec "$name" pg_dump -U postgres -Fc academy_orig > "$work/academy.dump"
docker exec "$name" psql -U postgres -d academy_orig -v ON_ERROR_STOP=1 -c "INSERT INTO orders VALUES (3,100);"
docker exec "$name" createdb -U postgres academy_restore
docker exec -i "$name" pg_restore -U postgres --exit-on-error -d academy_restore < "$work/academy.dump"
restored=$(docker exec "$name" psql -U postgres -d academy_restore -At -c 'SELECT count(*) || chr(58) || sum(amount) FROM orders')
original=$(docker exec "$name" psql -U postgres -d academy_orig -At -c 'SELECT count(*) FROM orders')
test "$restored" = "2:4700"
test "$original" = "3"
printf '%s\n' "Restore validado: $restored; origem segue com $original registros."
