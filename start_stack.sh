#!/bin/bash
# Start the Helbreath stack on macOS: PostgreSQL (port 5544) + game server (port 2848).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
PGBIN=/opt/homebrew/opt/postgresql@16/bin
PGDATA="$ROOT/pgdata"
PGPORT=5544

# 1) Ensure PostgreSQL is running
if "$PGBIN/pg_ctl" -D "$PGDATA" status >/dev/null 2>&1; then
  echo "[pg] already running"
else
  echo "[pg] starting on port $PGPORT..."
  "$PGBIN/pg_ctl" -D "$PGDATA" -l "$PGDATA/pg.log" \
    -o "-p $PGPORT -k $PGDATA -c listen_addresses=127.0.0.1" -w start
fi

# 2) Start the game server (foreground; Ctrl-C to stop)
echo "[server] starting hgserver (WebSocket on 2848)..."
cd "$ROOT/server/bin"
exec ./hgserver
