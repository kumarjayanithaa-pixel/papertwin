#!/usr/bin/env sh
set -eu

bun run dev --host 0.0.0.0 --port 4173 > /tmp/papertwin-mobile.log 2>&1 &

attempt=0
while [ "$attempt" -lt 60 ]; do
  if curl --fail --silent http://127.0.0.1:4173/ > /dev/null; then
    BASE_URL=http://127.0.0.1:4173 MOBILE_WEB=true bun run test:browser
    exit $?
  fi
  attempt=$((attempt + 1))
  sleep 2
done

cat /tmp/papertwin-mobile.log
exit 1
