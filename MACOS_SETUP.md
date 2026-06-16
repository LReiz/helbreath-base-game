# Helbreath on macOS (Apple Silicon)

Full client + server stack built and running natively on macOS arm64.

## Quick start

```bash
# Terminal 1 — start PostgreSQL + game server
./start_stack.sh

# Terminal 2 — launch the game client
./play.sh
```

In the client: click through to login and enter the test account:

- **username:** `test`
- **password:** `test1234`

Registration is enabled in `server/bin/server.yaml`, so you can also create new
accounts from the client. Then create a character and enter the world.

Stop everything with `./stop_stack.sh`.

## What's where

| Piece | Path | Notes |
|-------|------|-------|
| Client binary | `client/bin/helbreath_client` | SFML 3, Mach-O arm64 |
| Server binary | `server/bin/hgserver` | listens on `2848` (WebSocket) |
| Game assets | `client/bin/assets/` | 791 files (~957 MB) from the CDN |
| Maps (server) | `server/bin/mapdata/*.amd` | 79 maps |
| Postgres data | `pgdata/` | cluster on port **5544** |
| Client config | `client/bin/config.json` | server host/port = `127.0.0.1:2848` |
| Server config | `server/bin/server.yaml` | DB on `127.0.0.1:5544`, db `helbreath`/`hgserver` |

## How it was built

- **Deps:** vcpkg (in `./vcpkg`), all libs built from source into `.vcpkg-cache`.
- **Assets:** downloaded from `https://patch.helbreath.dev/test/files/...`
  (the public CDN, `test` channel). The GTK/Win32 patcher is skipped on macOS.
- **macOS client patches** (the only code changes needed):
  - `src/graphics/renderer.cpp` — `#elif defined(__APPLE__)` branch (no-op always-on-top)
  - `src/platform/monitor.cpp` — `__APPLE__` branch using `sf::VideoMode::getDesktopMode()`
  - `src/CMakeLists.txt` — `if(NOT APPLE)` guard around the `helbreath_patcher` (GTK) target
- **Server:** compiled cleanly on macOS as-is (legacy Windows sources are not part of
  the build; modern `src/` is POSIX-clean with an existing `__APPLE__` platform path).

## Rebuilding

```bash
./build_client.sh   # configure + build client (vcpkg)
./build_server.sh   # configure + build server (vcpkg)
```

## Database

Schema loaded from `server/src/database/schema.sql` (15 tables). To inspect:

```bash
/opt/homebrew/opt/postgresql@16/bin/psql -h 127.0.0.1 -p 5544 -U hgserver -d helbreath
```

## Known cosmetic issue

On client shutdown the process prints
`libc++abi: terminating ... mutex lock failed: Invalid argument`. This happens
during static teardown **after** "Application exited normally" and does not affect
gameplay. (Likely an audio/websocket destructor ordering issue at process exit.)
