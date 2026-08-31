#!/bin/bash
#
# SessionStart hook for Claude Code on the web.
#
# A fresh container has the repository but nothing else: no node_modules, no
# running database, no .env. This brings the project to the point where
# `npm run dev`, `npm run lint`, `npm run typecheck`, `npm run build` and the
# browser QA suites all work.
#
# Safe to run repeatedly — every step checks before acting.
set -euo pipefail

# Only set up the remote container. Local machines have their own setup.
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
cd "$PROJECT_DIR"

DB_NAME="amsah"
DB_USER="amsah"
DB_PASSWORD="amsah_dev_password"
DB_URL="postgresql://${DB_USER}:${DB_PASSWORD}@127.0.0.1:5432/${DB_NAME}?schema=public"

log() { echo "[session-start] $*"; }

# --- 1. Dependencies --------------------------------------------------------
# `npm install` rather than `npm ci` so a warm container can skip the work.
if [ ! -d node_modules ] || [ package.json -nt node_modules ]; then
  log "Installing dependencies…"
  npm install --no-audit --no-fund
else
  log "Dependencies already installed."
fi

# --- 2. PostgreSQL ----------------------------------------------------------
if command -v pg_isready > /dev/null 2>&1; then
  if ! pg_isready -q 2>/dev/null; then
    log "Starting PostgreSQL…"
    (service postgresql start || pg_ctlcluster 16 main start) > /dev/null 2>&1 || true

    for _ in $(seq 1 20); do
      pg_isready -q 2>/dev/null && break
      sleep 1
    done
  fi

  if pg_isready -q 2>/dev/null; then
    log "PostgreSQL is running."

    # Role and database, created only when missing.
    if ! su postgres -c "psql -tAc \"SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'\"" 2>/dev/null | grep -q 1; then
      log "Creating database role '${DB_USER}'…"
      su postgres -c "psql -c \"CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}' SUPERUSER;\"" > /dev/null 2>&1 || true
    fi

    if ! su postgres -c "psql -tAc \"SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'\"" 2>/dev/null | grep -q 1; then
      log "Creating database '${DB_NAME}'…"
      su postgres -c "psql -c 'CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};'" > /dev/null 2>&1 || true
    fi
  else
    log "WARNING: PostgreSQL did not start. Database-backed work will not run."
  fi
else
  log "WARNING: PostgreSQL is not installed in this container."
fi

# --- 3. Environment ---------------------------------------------------------
# .env is gitignored, so a fresh container has none. Build one from the example
# with a generated AUTH_SECRET; real business values stay as placeholders, which
# the app detects and handles.
if [ ! -f .env ] && [ -f .env.example ]; then
  log "Creating .env from .env.example…"
  cp .env.example .env
  SECRET="$(node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))")"
  # Use a non-/ delimiter: both values contain slashes.
  sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=\"${SECRET}\"|" .env
  sed -i "s|^DATABASE_URL=.*|DATABASE_URL=\"${DB_URL}\"|" .env
fi

# Make the URL available to shell commands too, not only to Next.js.
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export DATABASE_URL=\"${DB_URL}\"" >> "$CLAUDE_ENV_FILE"
  # Playwright uses the preinstalled browser; never download another.
  echo "export PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers" >> "$CLAUDE_ENV_FILE"
  echo "export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1" >> "$CLAUDE_ENV_FILE"
fi

# --- 4. Prisma --------------------------------------------------------------
# The generated client is gitignored, so it must be built before typecheck,
# lint or build will pass.
if [ ! -d src/generated/prisma ]; then
  log "Generating the Prisma client…"
  npx prisma generate > /dev/null 2>&1 || log "WARNING: prisma generate failed."
else
  log "Prisma client already generated."
fi

if pg_isready -q 2>/dev/null; then
  log "Applying migrations…"
  DATABASE_URL="$DB_URL" npx prisma migrate deploy > /dev/null 2>&1 \
    || log "WARNING: prisma migrate deploy failed."

  # Seed only an empty catalogue, so real data is never overwritten.
  PRODUCT_COUNT="$(PGPASSWORD="$DB_PASSWORD" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" \
    -tAc 'SELECT count(*) FROM products;' 2>/dev/null || echo 0)"

  if [ "${PRODUCT_COUNT:-0}" = "0" ]; then
    log "Seeding the dummy catalogue…"
    DATABASE_URL="$DB_URL" npm run db:seed > /dev/null 2>&1 || log "WARNING: seed failed."
  else
    log "Catalogue already has ${PRODUCT_COUNT} product(s); skipping seed."
  fi
fi

log "Ready."
