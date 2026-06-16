#!/usr/bin/env python3
"""
Generate reconstructed NPC spot-mob spawners for Helbreath maps.

Background
----------
The original Helbreath spot-mob-generator data (which monsters spawn where) was
GM-set at runtime and does not survive in the .amd map files -- exactly like the
teleport destinations (see tools/teleport_gen/). The server's spawn-point system
is fully implemented (spot_mob_generator -> register_spawn_points -> spawn_point
with max_count alive-limit + respawn delay), but every map config ships with zero
spawners, so nothing spawns.

This tool authors reconstructed spawners. For each map it reads the .amd file to
find genuinely walkable open ground (spawn_npc does NOT validate walkability, so a
spawn area over walls would spawn monsters inside walls), then writes a top-level
`spawners:` block into the map's YAML config, bounded by marker comments so re-runs
are idempotent and the block can be removed by hand.

YAML schema (consumed by src/world/map.cpp + src/application.cpp):
  spawners:
    - { id, type, x1, y1, x2, y2, npc_type, max_count }
  where `npc_type` is the LEGACY spot-mob code mapped by spot_mob_type_to_name()
  (10=Slime, 14=Orc, ...), `type` 1 = rect area, max_count = max alive at once.
  Respawn delay is fixed at 60s server-side (register_spawn_points).

Usage:
  python3 generate_spawns.py [mapdata_dir]
  (default mapdata_dir: ../../bin/mapdata relative to this script)
"""

import os
import re
import sys
import glob

# Legacy spot-mob npc_type codes (must match src/npc/spot_mob_mapping.h).
# Bosses (ice_queen / lich_king / troll_chieftain / demon_lord) are intentionally
# excluded per the requested scope ("everything except bosses").
SLIME, GIANT_ANT, ORC, ZOMBIE, SKELETON, SCORPION = 10, 16, 14, 18, 11, 17
STONE_GOLEM, CYCLOPS, AMPHIS, CLAY_GOLEM = 12, 13, 22, 23
ORGE, HELLBOUND, DARK_ELF, BEHOLDER = 29, 27, 54, 53
ETTIN, MOUNTAIN_GIANT, GAGOYLE = 59, 58, 52
GUARD_ARESDEN, GUARD_ELVINE, GUARD_NEUTRAL = 24, 25, 26

# Per-map spawners: (label, npc_type, max_count_alive, num_spawn_areas).
# Scope = current test-path maps only.
MAP_SPAWNS = {
    "huntzone1": [("Slime", SLIME, 5, 2), ("Giant-Ant", GIANT_ANT, 4, 2),
                  ("Scorpion", SCORPION, 4, 1), ("Orc", ORC, 3, 1)],
    "huntzone2": [("Orc", ORC, 4, 2), ("Zombie", ZOMBIE, 4, 1),
                  ("Skeleton", SKELETON, 3, 2), ("Giant-Ant", GIANT_ANT, 4, 1)],
    "aresdend1": [("Skeleton", SKELETON, 4, 2), ("Zombie", ZOMBIE, 4, 1),
                  ("Orc", ORC, 3, 1), ("Giant-Ant", GIANT_ANT, 3, 1)],
    "elvined1":  [("Skeleton", SKELETON, 4, 2), ("Zombie", ZOMBIE, 4, 1),
                  ("Orc", ORC, 3, 1), ("Scorpion", SCORPION, 3, 1)],
    "dglv2":     [("Stone-Golem", STONE_GOLEM, 3, 1), ("Cyclops", CYCLOPS, 3, 1),
                  ("Amphis", AMPHIS, 4, 1), ("Clay-Golem", CLAY_GOLEM, 3, 1)],
    "dglv3":     [("Orge", ORGE, 3, 1), ("Hellbound", HELLBOUND, 3, 1),
                  ("Dark-Elf", DARK_ELF, 3, 1), ("Beholder", BEHOLDER, 2, 1)],
    "dglv4":     [("Ettin", ETTIN, 3, 1), ("Mountain-Giant", MOUNTAIN_GIANT, 2, 1),
                  ("Gagoyle", GAGOYLE, 3, 1), ("Beholder", BEHOLDER, 2, 1)],
    "middleland": [("Orc", ORC, 4, 2), ("Zombie", ZOMBIE, 4, 2),
                   ("Stone-Golem", STONE_GOLEM, 3, 1), ("Cyclops", CYCLOPS, 2, 1),
                   ("Scorpion", SCORPION, 4, 1)],
    # Cities: friendly town NPCs + guards. Spec is a NAME (string) -> spawn-by-name;
    # townsfolk/shopkeepers have no legacy spot-mob code so they must be placed by name.
    "ARESDEN": [("Guard-Aresden", "Guard-Aresden", 2, 2), ("Guard-Neutral", "Guard-Neutral", 1, 1),
                ("ShopKeeper", "ShopKeeper-W", 1, 1), ("Gandlf", "Gandlf", 1, 1), ("Howard", "Howard", 1, 1),
                ("Tom", "Tom", 1, 1), ("William", "William", 1, 1), ("Kennedy", "Kennedy", 1, 1)],
    "ELVINE":  [("Guard-Elvine", "Guard-Elvine", 2, 2), ("Guard-Neutral", "Guard-Neutral", 1, 1),
                ("ShopKeeper", "ShopKeeper-W", 1, 1), ("Gandlf", "Gandlf", 1, 1), ("Howard", "Howard", 1, 1),
                ("Tom", "Tom", 1, 1), ("William", "William", 1, 1), ("Kennedy", "Kennedy", 1, 1)],
}

# Cities cluster their NPCs near these anchors (town center / where players arrive)
# instead of scattering across the whole 300x300 map.
CITY_ANCHORS = {"ELVINE": (151, 56), "ARESDEN": (211, 133)}

MARKER_BEGIN = "# --- generated spawners (tools/spawn_gen/generate_spawns.py) ---"
MARKER_END = "# --- end generated spawners ---"

HEADER_SIZE = 256
TILE_SIZE = 10


def load_amd_walkable(path):
    """Return (width, height, walkable[y][x], teleport[y][x]) parsed from an .amd."""
    with open(path, "rb") as f:
        data = f.read()
    header = bytes(c if c != 0 else 0x20 for c in data[:HEADER_SIZE]).decode("latin-1")
    mx = re.search(r"MAPSIZEX\s*=?\s*(\d+)", header)
    my = re.search(r"MAPSIZEY\s*=?\s*(\d+)", header)
    if not mx or not my:
        raise ValueError(f"{path}: MAPSIZEX/Y not found in header")
    width, height = int(mx.group(1)), int(my.group(1))
    walkable = [[False] * width for _ in range(height)]
    teleport = [[False] * width for _ in range(height)]
    base = HEADER_SIZE
    for y in range(height):
        for x in range(width):
            flags = data[base + (y * width + x) * TILE_SIZE + 8]
            walkable[y][x] = (flags & 0x80) == 0
            teleport[y][x] = (flags & 0x40) != 0
    return width, height, walkable, teleport


def open_fraction(walkable, teleport, cx, cy, half):
    """Walkable fraction of the (2*half+1)^2 box; returns -1 if any teleport tile."""
    total = ok = 0
    for y in range(cy - half, cy + half + 1):
        for x in range(cx - half, cx + half + 1):
            if teleport[y][x]:
                return -1.0
            total += 1
            if walkable[y][x]:
                ok += 1
    return ok / total if total else 0.0


def find_centers(width, height, walkable, teleport, needed, anchor=None, max_radius=18):
    """Find `needed` well-separated open centers. If `anchor` is given, cluster them
    within max_radius of the anchor (closest-first) so they appear near the player
    (used for cities). Otherwise spread across the whole map via buckets."""
    for half, thresh in ((2, 0.84), (1, 0.88), (1, 0.78)):
        margin = half + 4
        ylo, yhi, xlo, xhi = margin, height - margin, margin, width - margin
        if anchor:
            ax, ay = anchor
            ylo, yhi = max(margin, ay - max_radius), min(height - margin, ay + max_radius + 1)
            xlo, xhi = max(margin, ax - max_radius), min(width - margin, ax + max_radius + 1)
        candidates = []
        for cy in range(ylo, yhi):
            for cx in range(xlo, xhi):
                if not walkable[cy][cx]:
                    continue
                frac = open_fraction(walkable, teleport, cx, cy, half)
                if frac >= thresh:
                    candidates.append((frac, cx, cy))
        if len(candidates) < needed:
            continue
        if anchor:
            ax, ay = anchor
            # Closest to the anchor first, with a minimum separation so they don't overlap.
            candidates.sort(key=lambda t: (abs(t[1] - ax) + abs(t[2] - ay), -t[0]))
            chosen = []
            for _, cx, cy in candidates:
                if all(abs(cx - ox) + abs(cy - oy) >= 6 for ox, oy in chosen):
                    chosen.append((cx, cy))
                if len(chosen) >= needed:
                    break
            if len(chosen) >= needed:
                return half, chosen
            continue
        # Spread selection: bucket the map into a coarse grid, take the best
        # candidate per bucket, deterministically.
        import math
        g = max(2, int(math.ceil(math.sqrt(needed * 2))))
        bw, bh = max(1, width // g), max(1, height // g)
        best = {}
        for frac, cx, cy in candidates:
            key = (cx // bw, cy // bh)
            cur = best.get(key)
            if cur is None or frac > cur[0]:
                best[key] = (frac, cx, cy)
        winners = sorted(best.values(), key=lambda t: (-t[0], t[1], t[2]))
        if len(winners) >= needed:
            return half, [(cx, cy) for _, cx, cy in winners[:needed]]
        # Not enough buckets filled: fall back to spread over all candidates.
        candidates.sort(key=lambda t: (-t[0], t[1], t[2]))
        chosen = []
        min_sep = max(6, min(width, height) // (g + 1))
        for _, cx, cy in candidates:
            if all(abs(cx - ox) + abs(cy - oy) >= min_sep for ox, oy in chosen):
                chosen.append((cx, cy))
            if len(chosen) >= needed:
                break
        if len(chosen) >= needed:
            return half, chosen
    return None, []


def strip_existing_block(text):
    """Remove a previously-generated spawners block (between markers), if present."""
    if MARKER_BEGIN in text and MARKER_END in text:
        pre = text.split(MARKER_BEGIN, 1)[0]
        post = text.split(MARKER_END, 1)[1]
        return pre.rstrip("\n") + "\n" + post.lstrip("\n")
    return text


def resolve(mapdata_dir, name, ext):
    """Case-insensitive lookup of <name>.<ext> in mapdata_dir (handles ARESDEN.AMD)."""
    target = f"{name}.{ext}".lower()
    for fn in os.listdir(mapdata_dir):
        if fn.lower() == target:
            return os.path.join(mapdata_dir, fn)
    return None


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    mapdata_dir = os.path.abspath(os.path.join(here, "..", "..", "bin", "mapdata"))
    only = set(sys.argv[1:])  # optional: limit to these map names (e.g. ARESDEN ELVINE)

    grand_total = 0
    for name, spawns in MAP_SPAWNS.items():
        if only and name not in only:
            continue
        amd = resolve(mapdata_dir, name, "amd")
        yml = resolve(mapdata_dir, name, "yaml")
        if not amd or not yml:
            print(f"[skip] {name}: missing {'amd' if not amd else 'yaml'}")
            continue
        width, height, walkable, teleport = load_amd_walkable(amd)
        needed = sum(n_areas for _, _, _, n_areas in spawns)
        half, centers = find_centers(width, height, walkable, teleport, needed, anchor=CITY_ANCHORS.get(name))
        if not centers:
            print(f"[skip] {name}: could not find {needed} open spawn areas ({width}x{height})")
            continue

        # Assign centers to monster areas (round-robin order preserved).
        entries = []
        ci = 0
        sid = 1
        for label, spec, max_count, n_areas in spawns:
            for _ in range(n_areas):
                cx, cy = centers[ci % len(centers)]
                ci += 1
                x1, y1 = cx - half, cy - half
                x2, y2 = cx + half, cy + half
                entries.append((sid, x1, y1, x2, y2, spec, max_count, label))
                sid += 1

        block = [MARKER_BEGIN, "spawners:"]
        for (eid, x1, y1, x2, y2, spec, max_count, label) in entries:
            # spec is a NPC name (string -> spawn-by-name) or a legacy spot-mob code (int)
            ref = f'name: "{spec}", npc_type: 0' if isinstance(spec, str) else f"npc_type: {spec}"
            block.append(
                f"  - {{ id: {eid}, type: 1, x1: {x1}, y1: {y1}, x2: {x2}, y2: {y2}, "
                f"{ref}, max_count: {max_count} }}  # {label}"
            )
        block.append(MARKER_END)

        with open(yml, "r", encoding="utf-8") as f:
            text = f.read()
        text = strip_existing_block(text).rstrip("\n") + "\n\n" + "\n".join(block) + "\n"
        with open(yml, "w", encoding="utf-8") as f:
            f.write(text)

        print(f"[ok]   {name:11s} ({width}x{height}): {len(entries)} spawners, "
              f"{needed} areas (box {2*half+1}x{2*half+1}) -> {os.path.basename(yml)}")
        grand_total += len(entries)

    print(f"\nDone. Wrote {grand_total} spawners across {len(MAP_SPAWNS)} maps.")


if __name__ == "__main__":
    main()
