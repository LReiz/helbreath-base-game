#!/bin/bash
# Stop the Helbreath server and PostgreSQL.
ROOT="$(cd "$(dirname "$0")" && pwd)"
PGBIN=/opt/homebrew/opt/postgresql@16/bin
PGDATA="$ROOT/pgdata"

echo "[server] stopping hgserver..."
pkill -f "$ROOT/server/bin/hgserver" 2>/dev/null && echo "  stopped" || echo "  not running"

echo "[pg] stopping PostgreSQL..."
"$PGBIN/pg_ctl" -D "$PGDATA" -m fast stop 2>/dev/null && echo "  stopped" || echo "  not running"
