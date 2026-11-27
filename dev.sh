#!/usr/bin/env bash
set -euo pipefail
set -m # put each background job in its own process group, so cleanup can kill it and its children

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BE_DIR="$DIR/sms-be"
FE_DIR="$DIR/sms-fe"

ensure_db() {
  if docker ps --filter "name=^sms-mariadb$" --filter status=running --format '{{.Names}}' | grep -q sms-mariadb; then
    return
  fi
  if docker ps -a --filter "name=^sms-mariadb$" --format '{{.Names}}' | grep -q sms-mariadb; then
    echo "Starting existing sms-mariadb container..."
    docker start sms-mariadb >/dev/null
  else
    echo "Creating sms-mariadb container..."
    (cd "$BE_DIR" && npm run db:start)
  fi

  echo -n "Waiting for MariaDB to be ready..."
  for _ in $(seq 1 30); do
    if docker exec sms-mariadb healthcheck.sh --connect --innodb_initialized >/dev/null 2>&1; then
      echo " ready."
      return
    fi
    echo -n "."
    sleep 1
  done
  echo
  echo "MariaDB did not become ready in time." >&2
  exit 1
}

cleanup() {
  echo
  echo "Stopping backend and frontend..."
  # Negative pid = signal the whole process group, so npm's forked children
  # (e.g. Nest's watch-mode child process) get stopped too, not just the wrapper.
  [[ -n "${BE_PID:-}" ]] && kill -TERM "-$BE_PID" 2>/dev/null || true
  [[ -n "${FE_PID:-}" ]] && kill -TERM "-$FE_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

ensure_db

(cd "$BE_DIR" && npm run start:dev) &
BE_PID=$!

(cd "$FE_DIR" && npm run dev) &
FE_PID=$!

echo "Backend (pid $BE_PID) on http://localhost:3000"
echo "Frontend (pid $FE_PID) on http://localhost:5173"
echo "Press Ctrl+C to stop both."

wait "$BE_PID" "$FE_PID"
