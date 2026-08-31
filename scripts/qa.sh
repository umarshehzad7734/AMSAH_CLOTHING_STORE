#!/usr/bin/env bash
# Runs every browser QA suite against a running server.
#
#   bash scripts/qa.sh                     # against http://localhost:3000
#   BASE_URL=http://localhost:3100 bash scripts/qa.sh
set -u

BASE="${BASE_URL:-http://localhost:3000}"
echo "Running QA against $BASE"

# The suites share one IP bucket, so clear the limiter before starting.
node scripts/clear-rate-limits.mjs > /dev/null 2>&1 || true

failed=0
for suite in e2e-check e2e-auth e2e-checkout e2e-admin e2e-reviews e2e-quickview e2e-security e2e-cancel; do
  printf "%-18s " "$suite"
  if output=$(BASE_URL="$BASE" node "scripts/$suite.mjs" 2>&1); then
    echo "$output" | tail -1
  else
    echo "$output" | tail -1
    echo "$output" | grep "^FAIL" | sed 's/^/    /'
    failed=1
  fi
done

printf "%-18s " "notifications"
if output=$(npm run --silent check:notifications 2>&1); then
  echo "$output" | tail -1
else
  echo "$output" | tail -3
  failed=1
fi

printf "%-18s " "a11y"
if output=$(BASE_URL="$BASE" node scripts/a11y-check.mjs 2>&1); then
  echo "$output" | head -1
else
  echo "$output" | head -20
  failed=1
fi

node scripts/clear-rate-limits.mjs > /dev/null 2>&1 || true

if [ "$failed" -eq 0 ]; then
  echo "All suites passed."
else
  echo "Some suites reported failures."
  exit 1
fi
