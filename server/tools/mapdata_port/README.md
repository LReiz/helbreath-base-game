# mapdata_port — authentic teleports / spawns / town NPCs

Ports the **original retail** per-map teleport gates, monster spot-mob generators,
town NPCs and initial points into our server's map YAMLs (`bin/mapdata/<MAP>.yaml`).

## Why this exists

Our first pass (`tools/teleport_gen/`, `tools/spawn_gen/`) **reconstructed** teleport
destinations and monster spawns because the original tables aren't stored in the
`.amd` map files. They are, however, preserved in the original per-map `.txt`
server configs shipped by the community repo
[`rastaunlimited/Helbreath-International-All-In-One`](https://github.com/rastaunlimited/Helbreath-International-All-In-One)
under `Maps/*/MAPDATA/*.txt`. Those files are vendored here in `authentic/` and are
the source of truth, so this tool **supersedes** teleport_gen / spawn_gen for every
map it covers (all 79). Do not re-run those older tools on these maps — they would
overwrite authentic data with guesses.

## What it ports

| `.txt` directive | → YAML | notes |
|---|---|---|
| `initial-point = id X Y` | `initial_points:` | needed for player spawn & `-1,-1` teleports |
| `teleport-loc = SX SY Dest DX DY Dir` | `teleports:` | `Dest` remapped to our file casing; `Dir` is the 1–8 enum; `-1,-1` → initial point |
| `spot-mob-generator = N 1 X1 Y1 X2 Y2 Mob Max` | `spawners:` | `Mob` = monster id (`spot_mob_mapping.h`); `Max` = alive cap |
| `npc = Name MoveType wp.. Prefix` | `spawners:` (name-based) | placed at first waypoint; names validated against `npcs.yaml` |

`dest_map` / target names are remapped to OUR `.amd` filename casing because the
server's map lookup is case-sensitive (maps register under their file stem:
`ARESDEN`, `Cmdhall_1`, `ELVINE`, `Toh1`, …).

## Usage

```bash
python3 port_mapdata.py            # all maps (data only — restart server to apply)
python3 port_mapdata.py ARESDEN    # one or more specific maps
```

The YAML files are regenerated wholesale and carry a "do not hand-edit" header;
to change anything, edit the `authentic/*.txt` source (or this script) and re-run.

## Known gaps (printed in the run report)

- **Unmapped spot-mob codes** `4,5,7,8,9` (dglv2), `51`, `82`: not real wild
  monsters in our NPC registry. Emitted into the YAML but skipped at load. The
  original server defaulted unknown codes to Orc; we skip instead (by choice).
- **Mapped but no `npcs.yaml` entry**: `67 McGaffin`, `68 Perry`, `69 Devlin`
  (Aresden/Elvine townsfolk). They need NPC definitions before they will spawn.
- **`Gail`** (Cmdhall NPC) is not in `npcs.yaml`, so it is skipped.

Two registry fixes were made alongside this tool so authentic spawns resolve:
added `28→Troll` / `56→Cat` and aligned `65/74/75/77/78` names in
`src/npc/spot_mob_mapping.h` to match `npcs.yaml`.
