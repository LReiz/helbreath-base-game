# Helbreath Remote Administration Tool

## Project Overview

Web-based remote administration tool for the Helbreath game server. Provides full server control, player observation, and game world visualization through two modes:

- **Dialog Mode**: Simple panels for server management (players, items, bans, config, chat monitoring)
- **Render Mode**: Full PixiJS-based game world rendering with maps, NPCs, players, and real-time observation

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| **TypeScript** | Language (strict mode) |
| **Vue 3** | UI framework (Composition API + `<script setup>`) |
| **PixiJS 8** | 2D game world rendering |
| **Pinia** | State management |
| **Radix Vue** | Accessible UI primitives (dialogs, dropdowns, tabs, tooltips) |
| **Tailwind CSS** | Styling |
| **Vite** | Build tooling |

---

## Coding Style

### TypeScript Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Files | kebab-case | `player-list.vue`, `map-renderer.ts` |
| Components | PascalCase | `PlayerList.vue`, `MapViewport.vue` |
| Types/Interfaces | PascalCase | `PlayerState`, `MapTile` |
| Variables/functions | camelCase | `playerHealth`, `calculateDamage()` |
| Constants | SCREAMING_SNAKE | `MAX_INVENTORY_SLOTS`, `TILE_SIZE` |
| Composables | `use` prefix | `useMapRenderer()`, `useWebSocket()` |
| Stores | descriptive noun | `usePlayerStore()`, `useMapStore()` |
| Enums | PascalCase + PascalCase members | `DamageType.Physical` |

### Formatting

- 4 spaces indentation (no tabs)
- 120 character line length max
- Single quotes for strings
- Trailing commas in multiline
- No semicolons (ESLint/Prettier enforced)
- `<script setup lang="ts">` for all Vue components
- Template, script, style ordering in SFCs

### Vue Patterns

```vue
<script setup lang="ts">
// Imports grouped: vue → libraries → stores → composables → components → types
import { ref, computed, onMounted } from 'vue'
import { usePlayerStore } from '@/stores/player'
import type { PlayerState } from '@/types/player'

const playerStore = usePlayerStore()
const selectedPlayer = ref<PlayerState | null>(null)
</script>

<template>
  <!-- Template uses kebab-case for custom components in template -->
  <player-list :players="playerStore.activePlayers" @select="selectedPlayer = $event" />
</template>
```

---

## Architecture

### Directory Structure

```
src/
├── main.ts                         # App entry point
├── App.vue                         # Root layout
├── assets/                         # Static assets (sprites, icons)
├── components/
│   ├── admin/                      # Server administration panels
│   │   ├── PlayerManager.vue       # Player list, kick/ban/teleport
│   │   ├── ItemManager.vue         # Item creation/modification
│   │   ├── NpcManager.vue          # NPC spawning/configuration
│   │   ├── MapManager.vue          # Map configuration, warps
│   │   ├── ServerConfig.vue        # Server settings
│   │   ├── ChatMonitor.vue         # Real-time chat across all channels
│   │   └── EventLog.vue            # Server event stream
│   ├── viewport/                   # Game world rendering
│   │   ├── GameViewport.vue        # PixiJS canvas container
│   │   ├── EntityOverlay.vue       # HTML overlays for entity info
│   │   └── MinimapPanel.vue        # Minimap with player dots
│   ├── ui/                         # Shared UI components (Radix-based)
│   │   ├── Dialog.vue
│   │   ├── DataTable.vue
│   │   ├── CommandPalette.vue
│   │   └── ...
│   └── layout/                     # App shell
│       ├── Sidebar.vue
│       ├── Topbar.vue
│       └── PanelLayout.vue
├── composables/
│   ├── useGameRenderer.ts          # PixiJS app lifecycle + rendering
│   ├── useWebSocket.ts             # Server connection management
│   ├── useAdminCommands.ts         # GM/admin command dispatch
│   └── useAssets.ts                # Sprite loading (atlas, spritesheets)
├── pixi/
│   ├── GameRenderer.ts             # PixiJS application + layer management
│   ├── MapLayer.ts                 # Terrain + object rendering (chunk-based)
│   ├── EntityLayer.ts              # Player/NPC/monster sprites (Y-sorted)
│   ├── OverlayLayer.ts             # Grid, walkability, selection overlays
│   └── CameraController.ts         # Pan, zoom, follow-entity, cinematic mode
├── stores/
│   ├── connection.ts               # WebSocket state, auth, reconnection
│   ├── server.ts                   # Server config, status, metrics
│   ├── players.ts                  # Online players, stats, positions
│   ├── entities.ts                 # All entities (NPCs, monsters, items)
│   ├── map.ts                      # Current map data, tile state
│   ├── chat.ts                     # Chat message history across channels
│   ├── events.ts                   # Event log (combat, deaths, logins)
│   └── assets.ts                   # Sprite atlas, texture cache
├── types/
│   ├── player.ts                   # PlayerState, Equipment, Inventory
│   ├── entity.ts                   # Entity, NPC, Monster types
│   ├── map.ts                      # MapTile, MapData, TileFlags
│   ├── protocol.ts                 # WebSocket message types
│   ├── items.ts                    # Item definitions, properties
│   └── admin.ts                    # Admin command types, permissions
├── protocol/
│   ├── messages.ts                 # Message type definitions (mirrors server)
│   ├── serialization.ts            # Encode/decode helpers
│   └── handlers.ts                 # Incoming message routing to stores
└── utils/
    ├── coordinates.ts              # Screen ↔ tile coordinate conversion
    ├── sprite-lookup.ts            # Sprite ID → texture mapping
    └── formatting.ts               # Damage numbers, stat display
```

### State Flow

```
Server ←→ WebSocket ←→ Protocol Handlers → Pinia Stores → Vue Components
                                                        → PixiJS Renderer
```

- **WebSocket** manages the persistent connection and handles reconnection
- **Protocol handlers** deserialize messages and dispatch to appropriate stores
- **Pinia stores** hold all reactive state; components and renderer both read from them
- **PixiJS renderer** reads from stores but does not write to them (one-way data flow)
- **Admin commands** flow: Component → `useAdminCommands` → WebSocket → Server

---

## Server Communication

### WebSocket JSON Protocol

The admin tool connects as a privileged client using the same WebSocket JSON protocol as the game client. Admin sessions authenticate with elevated permissions.

### Key Message Types

**Observation (Server → Admin):**
- `player_position_update` - Player movement
- `combat_attack_broadcast` - Combat events with damage
- `entity_death` - Deaths (players, NPCs, monsters)
- `chat_message_broadcast` - All chat channels including whispers
- `environment_update` - Weather, time, server state
- `ground_item_removed` / `item_obtained` - Item events

**Control (Admin → Server):**
- `player_teleport` - Move players between maps/positions
- `set_render_mode` - Modify client rendering restrictions
- `view_range_update` - Set visibility radius + `sees_all` flag
- GM chat via `chat_message` with gm channel
- Admin commands via dedicated admin message types

### Observer Mode

The admin tool connects with `sees_all: true` to receive all entity updates regardless of distance. This enables full map visualization without normal view range limits.

---

## PixiJS Rendering

### Reference Implementation

The map-editor (`../map-editor`) provides proven patterns for PixiJS tile rendering:

- **RenderTexture baking**: Render tile layers to textures for efficient pan/zoom
- **Lazy spritesheet loading**: Only load spritesheets needed for the current map
- **Atlas-based sprite lookup**: `atlas.json` maps sprite IDs to spritesheet frames
- **Chunk-based rendering**: 16x16 tile chunks for efficient culling

### Layer Hierarchy

```
worldContainer (zoom/pan transform)
├── terrainLayer        # Baked ground tiles (RenderTexture)
├── objectLayer         # Baked map objects (RenderTexture)
├── entityContainer     # Y-sorted entities (players, NPCs, monsters)
│   └── per-entity: body + armor + weapon + shield + helmet + hair sprites
├── effectLayer         # Spell effects, damage numbers
├── overlayLayer        # Grid, walkability, selection highlights
└── uiLayer             # Name plates, health bars, status icons
```

### Tile Data Format (AMD)

Maps use the AMD binary format (same as map-editor):
- Header: 256 bytes (map dimensions)
- Per tile: 10 bytes (terrain sprite, object sprite, flags)
- Flags: blocked (0x80), teleport (0x40), farming (0x20), buildable (0x10)

### Entity Rendering

Characters are composited from multiple sprite layers:
1. Body (base model, 8 directional)
2. Armor (equipment-dependent)
3. Weapon (equipment-dependent)
4. Shield
5. Helmet
6. Hair (color-tinted)
7. Underwear
8. Status effect overlay

Entities are Y-sorted and interleaved with map tile objects for correct depth.

### Coordinate System

- **Tile coordinates**: Integer grid positions (x, y)
- **Screen coordinates**: Pixel positions after camera transform
- **TILE_SIZE**: 32 pixels
- Conversion: `screenToTile()` and `tileToScreen()` (see `../map-editor/src/pixi/MapRenderer.ts`)

---

## Game Systems Reference

### Player Stats

```typescript
interface PlayerState {
    id: number
    name: string
    level: number
    class: 'warrior' | 'mage'
    nation: string
    gender: 'male' | 'female'
    position: { map: string, x: number, y: number }
    health: number          // max = (vit * 3) + (level * 2) + (str / 2)
    mana: number            // max = (mag * 2) + (level * 2) + (int / 2)
    stamina: number         // max = (str * 2) + (level * 2)
    hunger: number
    experience: number
    pkCount: number
    stats: {
        str: number, vit: number, dex: number,
        int: number, mag: number, cha: number
    }
    equipment: Equipment    // 15 slots
    inventory: Item[]       // 50 slots
    skills: SkillMap        // weapon proficiencies 0-100%
    activeEffects: Effect[] // buffs/debuffs with timers
    isGm: boolean
}
```

### Item System

- 50 inventory slots + 15 equipment slots + 120 bank slots
- Items have: id, quantity, durability, color attribute
- Equipment provides: resistances, spell accuracy, attack bonuses, HP/MP recovery

### Combat

- Weapon types: fist, archery, two-hand, sword, spear, axe, hammer, staff, shield
- Attack types: normal, ranged, super attacks (8 tiers)
- Damage types: physical, magic
- Status effects: poison, paralysis, frozen, invisible, invulnerable, berserk

### Magic

- 100+ spell types (damage, healing, buffs, debuffs, teleport, summon, polymorph)
- Area of effect spells, projectile spells, targeted spells
- 9-slot spell hotbar

### Chat Channels

`normal`, `shout` (map-wide), `whisper` (private), `guild`, `party`, `gm`, `trade`, `global`, `emote`, `faction`

GM messages render with cyan glow + outline pulse effect.

---

## Admin Tool Features

### Dialog Mode (Priority)

1. **Dashboard** - Server status, online players, uptime, performance metrics
2. **Player Manager** - Search, inspect, kick, ban, teleport, modify stats/inventory
3. **Chat Monitor** - Real-time feed of all channels, filter by channel/player, whisper interception
4. **Item Manager** - Grant items, modify equipment, search item database
5. **NPC/Monster Manager** - Spawn, despawn, configure behavior
6. **Map Manager** - View maps, configure warps/teleports, toggle tile flags
7. **Event Log** - Filterable stream of combat, deaths, trades, logins, admin actions
8. **Server Config** - Runtime configuration, experience rates, drop rates, event toggles
9. **Ban Manager** - IP bans, account bans, ban history
10. **Command Console** - Direct GM command input with autocomplete

### Render Mode

1. **Full map rendering** with terrain, objects, and entities
2. **Camera controls** - Pan, zoom (0.25x-4x), follow player, cinematic mode
3. **Entity inspection** - Click entity to see full stat panel
4. **Overlay toggles** - Walkability, grid, NPC patrol routes, aggro ranges
5. **Real-time updates** - Entities move, fight, cast spells as server broadcasts
6. **Minimap** - Overview with colored dots (players=green, NPCs=blue, monsters=red)
7. **Map switching** - Select and load any server map

---

## Notes for AI Assistants

1. **Follow Vue 3 Composition API patterns** - Always use `<script setup>`, composables for shared logic
2. **Use Pinia for all shared state** - No component-local state for data that crosses components
3. **Keep PixiJS isolated** - Renderer reads stores, never writes. Vue components never touch PixiJS directly; use composables as the bridge
4. **Reference the map-editor** (`../map-editor`) for PixiJS patterns - tile rendering, asset loading, camera controls are solved problems there
5. **Reference the client** (`../client`) for game mechanics - stat formulas, entity composition, protocol message types
6. **Radix Vue for all interactive UI** - Dialogs, dropdowns, menus, tabs, tooltips. Don't build custom implementations of things Radix provides
7. **Tailwind for styling** - No custom CSS unless absolutely necessary
8. **Type everything** - No `any`, use discriminated unions for message types
9. **WebSocket reconnection** - Handle disconnects gracefully with exponential backoff
10. **Performance** - Lazy-load spritesheets, use RenderTexture baking for tile layers, chunk-based rendering for large maps
