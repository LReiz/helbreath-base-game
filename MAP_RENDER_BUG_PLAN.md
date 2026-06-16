# Fix plan: maps render wrong terrain after teleport (stale chunk cache)

## Symptom (what the player sees)
- After teleporting (especially into building interiors: `Cmdhall_2`, `cath_2`, `gshop_2`, etc.):
  - **All interiors look like the "same place"** — the terrain shown is whatever map was rendered *before*, not the map you're actually on.
  - **Collision/walls are correct for the real map** but don't match the visible terrain ("physical limits in a different position").
  - Large **black areas** and **hard diagonal seams** (chunk-edge aligned) in the view.
- This is NOT lighting (verified: `map_renderer` `config_.light_level` is a constant `1.0f` and every tile's `light_level` is `255`), NOT missing assets (verified: 790/791 files match the official CDN manifest), NOT a tile-id mapping gap (verified: the broken maps' terrain ids are all covered with valid frame indices), and NOT the teleport loop (already fixed separately).

## Root cause (confirmed)
The terrain renderer caches rendered **chunks** and **never invalidates them on a map change**.

Evidence in `client/src/world/map_renderer.*`:
- Chunks are keyed **only by chunk coordinate**, with no map identity:
  - `struct chunk_key { int cx, cy; ... }` and `std::unordered_map<chunk_key, chunk_data, chunk_key_hash> chunks_;` (`map_renderer.hpp:114-135`).
- A chunk is re-rendered **only when `!chunk.valid`** (`map_renderer.cpp:152-154`); once rendered it stays `valid = true` forever (`map_renderer.cpp:105`).
- `void map_renderer::invalidate_chunks()` exists (`map_renderer.cpp:24`) **but is called by nobody** (grep across `src/` finds only the definition/declaration; the `set_map`/`invalidate` hits in `game_state.cpp:2235` and `map_dialog.hpp:42` are the unrelated minimap).
- The map-change hook does **not** invalidate chunks: `world_.set_events({.on_map_changed = ...})` in `client/src/gameplay/game_state.cpp:972-983` only starts BGM and a screen-transition effect.

So when you go from map A to map B:
1. `world::load_map` correctly loads B's tile data into `current_map_` (data is fine).
2. But chunk `(cx,cy)` rendered for A is still `valid`, so `render(rend, B, cam)` **reuses A's chunk** at the same coordinate → you see A's terrain on B.
3. Chunk coordinates the new camera needs that A never rendered come up empty → transparent → **black**. The boundary between reused-stale and never-rendered chunks is a chunk edge → **hard diagonal seam** in iso view.

This single bug explains every symptom (same-place visuals, mismatched walls, black, seams).

### Note: the "swapped map sizes" in the log are a red herring
`client/bin/client.log` shows lines like `Loaded map 'ELVINE' (100x100)` / `Loaded map 'Cmdhall_2' (300x300)`, which look swapped. That is a **logging artifact**: `map::load_from_memory` logs `name_` *before* `world::load_map` calls `set_name()` (`world.cpp:172` load → `world.cpp:183` set_name). So the line prints the *previous* map's name with the *newly loaded* map's size. The map data itself loads correctly. Do not chase this.

## The fix (primary)
Invalidate the chunk cache whenever the active map changes. `world` owns the renderer (`map_renderer map_renderer_;` at `world.hpp:199`), so do it inside the load path so every caller is covered.

In `client/src/world/world.cpp`:
- In `world::load_map(...)`, after the successful load (right after `current_map_.set_name(map_name);`, ~line 183), add:
  ```cpp
  map_renderer_.invalidate_chunks();
  ```
- In `world::load_map_data(...)`, after a successful `current_map_.load_from_memory(...)` (~line 201), add the same call.

`invalidate_chunks()` just flips every cached chunk to `valid = false` (keeps texture allocations), so the next frame re-renders each visible chunk against the new map. Cheap and correct.

## The fix (defensive, recommended)
Make the renderer self-correcting so this can never silently regress:
- Give `map_renderer` a way to detect the active map changed and auto-invalidate. Two options:
  1. Track the last-rendered map identity in `render(const map& m, ...)` — store `const map* last_map_` (or the map's name/generation counter) and call `invalidate_chunks()` at the top of `render()` when it differs from the current `&m`.
  2. Add a monotonically increasing "generation" to `map` that bumps on every `load_from_memory`, store it per chunk, and treat a chunk as invalid when its generation != the map's current generation.
- Option 1 is the smallest and robust enough. Keep the explicit `invalidate_chunks()` in the load path too (belt and suspenders).

## How to verify the fix
1. Rebuild the client (`cd client && cmake --build build` — output `client/bin/helbreath_client`).
2. Server is already running on `:2848` with teleports configured; log in `test`/`test1234`, character `HELLena` (currently on `default` 128,79).
3. Repro path: walk through the city-selection portal into Elvine, then enter several buildings (cathedral, command hall, shop) and re-exit.
   - Before fix: interiors show the previous map's terrain / black / seams.
   - After fix: each interior shows its own terrain, aligned with the walls; no black voids or hard seams; moving between maps swaps terrain cleanly.
4. Optional instrumentation while testing: temporarily log in `render()` when an auto-invalidate fires, to confirm it triggers exactly on map changes.

## Secondary cleanups (minor, not the cause — do after the main fix)
- **Overlapping tile PAKs**: `client/bin/assets/sprites/` ships duplicate/overlapping ranges (`Tile462-464` vs `Tile462-473` vs `Tile462-475`; `Tile474-478` vs `Tile474-488`; `Tile523-530` vs `Tile523-532`). `tile_sprite_registry::discover_tile_pak_list()` registers a start-id only if `!has_mapping(start_id)`, so whichever is discovered first wins nondeterministically (directory order). Decide the canonical PAK per range (prefer the widest correct one) or make discovery deterministic. Low impact today but a latent rendering bug.
- **Stale-name log**: fix the `Loaded map` log to print the name *after* `set_name`, so logs stop looking swapped.
- **Wrong comment**: `tile_sprite_registry::register_core_paks()` labels `Sinside1` (ids 70–96) as "Cave interiors"; the original client comment is `건물 내부` = **building interiors**. Cosmetic, but it misled debugging.

## Key files
- `client/src/world/map_renderer.cpp` / `.hpp` — chunk cache (`chunks_`, `get_or_create_chunk`, `render_chunk`, `render`, `invalidate_chunks`).
- `client/src/world/world.cpp` / `.hpp` — `load_map`, `load_map_data`, owns `map_renderer_`.
- `client/src/gameplay/game_state.cpp:972` — `on_map_changed` hook (alternative place to call invalidate, but doing it in `world` is cleaner).
