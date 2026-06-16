# Client Progress

## Core Systems

- [x] CMake build system with vcpkg
- [x] SFML rendering backend
- [x] Application lifecycle
- [x] Configuration system

## Graphics & Rendering

- [x] Sprite/PAK asset loading
- [x] Tile map rendering
- [x] Camera system with zoom
- [x] Day/night overlay
- [x] Weather particle system
- [x] Walk-behind tree transparency
- [x] Hair color tinting
- [x] Additive blending for effects
- [x] RGB tint shader for effects
- [ ] Minimap rendering
- [ ] Full equipment rendering

## Entity System

- [x] Entity component system
- [x] Player rendering and animation
- [x] NPC rendering and animation
- [x] Monster rendering and animation
- [x] Character movement (origin/destination model)
- [x] Monster/NPC sounds
- [x] Entity info debug overlay
- [ ] Dead body / corpse rendering
- [ ] Mount rendering

## Combat

- [x] End-to-end combat system
- [x] Dash attacks
- [ ] Critical hit effects
- [ ] Full damage type display

## Magic & Effects

- [x] Spell effect system
- [x] Projectile effects
- [x] Composite/child effects
- [x] Thunder rendering
- [x] Effect test tool
- [ ] All 100+ spells verified

## UI System

- [x] Dialog framework (YAML + C++)
- [x] Login screen
- [x] Character select screen
- [x] Chat system (tabbed, search, channel switching)
- [x] Chat bubbles
- [x] Settings dialog (tabbed)
- [x] Skills dialog
- [x] Fishing dialog
- [x] Guild dialog
- [x] Inventory dialog
- [x] Shop/trade dialogs
- [ ] Party dialog
- [ ] Quest dialogs
- [ ] Remaining dialog types (~30)

## Networking

- [x] Legacy binary packet protocol
- [x] WebSocket JSON protocol
- [x] Launcher authentication
- [x] Reconnect handling
- [x] Server-authoritative hostility/faction
- [ ] Full message handler coverage

## Audio

- [x] Sound effect playback
- [x] Ambient audio
- [x] Monster hurt/death sounds on animation frames
- [ ] Music system
- [ ] Full sound coverage

## Other

- [x] Flatpak packaging
- [x] Fishing system
- [x] Guild system (create, invite, promote/demote, MOTD)
- [ ] Localization
- [ ] Skill training
- [ ] Party system
- [ ] Trade system
- [ ] Crusade/Heldenian events

---

## Recent Changes

### 2026-06-11: EXP/level HUD updates live + correct exp bar
- The HUD exp/level were frozen because the server never pushed `stat_update` on exp gain (server-side fix), and the icon panel computed next-level exp as `stats.level * 1000` — a placeholder that didn't match the server's exp curve, so the bar was always wrong.
- `stat_update_data` now parses `exp_current_level` / `exp_next_level` (absolute cumulative thresholds from the server); the player stats component stores them. `update_icon_panel` feeds the panel per-level values: `set_experience(experience - exp_current_level, exp_next_level - exp_current_level, level)`, so the bar fill and the hover "exp to next" are exact.
- `handle_stat_update` already applied `experience`+`level`; with the server now sending `stat_update` on kills and on enter-game, the numbers and bar update live and are correct from login.
- Character Info dialog: its "Next EXP" read the stale `experience_to_next` (default 100, never updated). Now shows `EXP to Next: <exp_next_level - experience>` using the server thresholds.

### 2026-06-09: Fix stale terrain after teleport (chunk cache not invalidated)
- `map_renderer` caches rendered terrain chunks keyed only by chunk coordinate, with no map identity, and `invalidate_chunks()` was never called — so after a map change the new map reused the previous map's chunks (wrong terrain, black voids, hard diagonal seams)
- Primary fix: call `map_renderer_.invalidate_chunks()` in both `world::load_map` and `world::load_map_data` after a successful load
- Defensive fix: `map_renderer::render_terrain` auto-invalidates when the active map's name changes (the `map` object is reused in place across loads, so a pointer can't detect the change — the name can)
- Made overlapping tile-PAK discovery deterministic: sort candidates and keep the widest range per start id (Tile462-*, Tile474-*, Tile523-*) instead of letting directory order decide
- Fixed the misleading `Loaded map` log (printed the previous map's name with the new map's size) and corrected the `Sinside1` comment (building interiors, not cave interiors)

### 2026-02-22: Item system v2
- Rewrite item types to match v2 wire protocol (universal item shape)
- Replace equip_slot with equip_pos (string enums at wire boundary)
- Equipment model: ID references into inventory instead of copies
- Rewrite all inventory/equipment message handlers for v2 channels
- Update all UI consumers (inventory, shop, bank, trade, craft, paperdoll)
- Switch to PAK-relative sprite lookups (sprite_id + sprite_frame from server)
- Add sprite_frame to protocol spec, fix full_body equip_pos naming

### 2026-02-13: Guild system and rendering fixes
- Add guild system with create, invite, promote/demote, and MOTD support
- Add entity info debug overlay with pin-on-click support
- Replace numeric nation with server-authoritative hostility and faction strings
- Add monster sounds and move hurt/death sounds to animation frames
- Fix map loading: case-insensitive AMD lookup and teleport reload
- Remove action_queue subsystem, inline into input_handler
- Fix movement arrival, effect physics, and input handling
- Replace duplicate no-colorkey textures with shader, add RGB tint to effects
- Fix sprite loading, add hair color tinting, and improve entity overlays

### 2026-02-12: Skills overhaul and Flatpak packaging
- Refactor skills system: simplify to mastery-based model with YAML config
- Add Flatpak packaging and fix compiler warnings
- Add dash attacks, faction name colors, and skills dialog overhaul
- Refactor movement to use origin/destination model and improve combat targeting

### 2026-02-11: Fishing and NPC fixes
- Add fishing system with dialog, network messages, and fish node effects
- Fix NPC rendering, positioning, and animation handling
- Fix chill wind effect: correct sprite index, frame count, and child count
- Add additive blending for effects, effect test tool, and definition fixes

### 2026-02-10: Spell effect overhaul
- Overhaul spell effects, thunder rendering, and message handling

### 2026-02-09: Spell effect fixes
- Fix spell effect definitions and correct spell-to-effect mappings

### 2026-02-08: Combat and magic systems
- Implement end-to-end combat system
- Add magic system, ambient audio, weather/tint settings, and reconnect
- Fix spell effect system: projectiles, composites, and spell ID handling
- Implement weather particle system and day/night overlay

### 2026-02-07: Chat, UI, and view system
- Add launcher auth, reconnect screen, and combat message handlers
- Replace system menu with tabbed settings dialog
- Overhaul chat system with tabbed dialog, search, and unified colors
- Add chat bubbles over player heads
- Implement chat input overlay with channel switching and whisper support
- Decouple view radius from internal resolution
- Support separate X/Y view radius for non-square viewports
