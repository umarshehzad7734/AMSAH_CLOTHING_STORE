#!/usr/bin/env bash
# Dev helper: restart the production server on a given port (default 3100).
set -u
PORT="${1:-3100}"
for pid in $(pgrep -f "next-server" || true); do kill -9 "$pid" 2>/dev/null || true; done
sleep 2
(setsid npx next start -p "$PORT" > /tmp/prod.log 2>&1 < /dev/null &)
for _ in $(seq 1 30); do
  if curl -sf -o /dev/null "http://localhost:$PORT/"; then echo "ready on $PORT"; exit 0; fi
  sleep 1
done
echo "server did not start"; tail -5 /tmp/prod.log; exit 1
