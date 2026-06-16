# Helbreath — Base Game

A modernized reimplementation of the classic late-1990s/early-2000s 2D MMORPG
**Helbreath**, rebuilt in C++20 with PostgreSQL persistence and a WebSocket
protocol. This is a monorepo containing the server, the game client, and a
web-based admin tool.

> **Note:** Proprietary Helbreath game assets (sprites, sounds, and `.amd` map
> tile data) are **not** included in this repository. The source, build tooling,
> and game-config/teleport/spawn data are. See [Assets](#assets) below.

## Components

| Path | What it is | Stack |
|------|-----------|-------|
| [`server/`](server/) | Authoritative game server — auth, world, combat, NPC AI, items, magic, war, persistence | C++20, PostgreSQL (libpqxx), ixwebsocket, spdlog |
| [`client/`](client/) | Game client — rendering, UI, input, networking | C++20, SFML |
| [`admin-tool/`](admin-tool/) | Web admin panel — player/NPC/map management + live world rendering | TypeScript, Vue 3, PixiJS, Pinia, Vite |
| [`tools/`](tools/) | Standalone tooling (teleport generation, etc.) | Python |
| [`server/tools/mapdata_port/`](server/tools/mapdata_port/) | Ports authentic per-map teleports / spot-mob spawns / NPCs into the server's map YAML | Python |

## Building & running (macOS)

The server and client build with CMake + [vcpkg](https://github.com/microsoft/vcpkg)
(not vendored — clone it and point `VCPKG_ROOT` at it). Helper scripts at the repo root:

```bash
./build_server.sh        # configure + build the server (target: hgserver)
./build_client.sh        # configure + build the client (target: helbreath_client)
./start_stack.sh         # start PostgreSQL (port 5544) + the server (WebSocket on 2848)
./play.sh                # launch the client (connects to 127.0.0.1:2848)
./stop_stack.sh          # stop server + PostgreSQL
```

See [`MACOS_SETUP.md`](MACOS_SETUP.md) for full setup details. Per-component build
instructions live in each subdirectory's `CLAUDE.md` / `README.md`.

## Configuration

Runtime config is **not** committed (it may contain credentials). Copy the
templates and fill them in:

- `server/server.yaml.example` → `server/bin/server.yaml`
- `server/GServer.cfg.example` → `server/bin/GServer.cfg`

## Assets

Game art/audio and binary map tiles (`.amd`/`.pak`/`.wav`) are proprietary and
excluded (see [`.gitignore`](.gitignore)). They live in the separate private repo
**`LReiz/helbreath-assets`** as a release artifact (~440 MB). Install them with:

```bash
gh release download v1 -R LReiz/helbreath-assets --pattern 'assets.tar.gz' -D /tmp
tar -xzf /tmp/assets.tar.gz -C client/bin   # creates client/bin/assets/
```

The text game data that drives gameplay — NPC/item/spell configs
(`server/bin/game_configs/`) and per-map teleport/spawn YAML
(`server/bin/mapdata/*.yaml`) — **is** included so the server runs once assets are
in place.
