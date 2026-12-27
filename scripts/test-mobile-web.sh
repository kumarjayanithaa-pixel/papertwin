#!/usr/bin/env sh
set -eu

appium driver install chromium@1.5.1
appium --address 0.0.0.0 --port 4723 > /tmp/appium.log 2>&1 &
bun run dev --host 0.0.0.0 --port 4173 > /tmp/papertwin-mobile.log 2>&1 &

attempt=0
while [ "$attempt" -lt 60 ]; do
  if curl --fail --silent http://127.0.0.1:4723/status > /dev/null && curl --fail --silent http://127.0.0.1:4173/ > /dev/null; then
    BASE_URL=http://127.0.0.1:4173 APPIUM_SERVER_URL=http://127.0.0.1:4723 MOBILE_WEB=true bun run test:browser
    exit $?
  fi
  attempt=$((attempt + 1))
  sleep 2
done

cat /tmp/appium.log
cat /tmp/papertwin-mobile.log
exit 1
