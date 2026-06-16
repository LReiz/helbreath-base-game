#!/usr/bin/env python3
"""
Generate per-map teleport configs (mapdata/<MAP>.yaml `teleports:`) for the
modern Helbreath server.

Background: the .amd map files FLAG which tiles are teleport gates (byte 8 bit
0x40) but store NO destination. The original server's destination table was
GM-configured at runtime and does not survive in any public source or on the
CDN. So destinations here are a RECONSTRUCTION built from:
  - exact gate positions extracted from each .amd (reliable), and
  - a documented topology model (below) based on Helbreath map-naming and layout.

Every destination is snapped to the nearest walkable, non-teleport tile next to
the paired gate, so a warp never lands in a wall or on another gate (which would
bounce the player). Gates with no modeled destination are left unmapped on
purpose (harmless walk-over) and reported, rather than sent somewhere wrong.

Usage: python3 generate_teleports.py [mapdata_dir]   (default: mapdata)
"""
import os, re, sys
from collections import deque

MAPDIR = sys.argv[1] if len(sys.argv) > 1 else "mapdata"

# ----------------------------------------------------------------------------
# .amd loading
# ----------------------------------------------------------------------------
def load_amd(path):
    data = open(path, "rb").read()
    header = data[:256].replace(b"\x00", b" ").decode("latin1")
    def gv(k):
        m = re.search(k + r"\s*=?\s*(\d+)", header)
        return int(m.group(1)) if m else 0
    sx, sy, ts = gv("MAPSIZEX"), gv("MAPSIZEY"), gv("TILESIZE")
    if sx <= 0 or sy <= 0 or ts <= 0:
        return None
    body = data[256:]
    tele, blocked = set(), set()
    for y in range(sy):
        for x in range(sx):
            idx = (y * sx + x) * ts
            if idx + 9 > len(body):
                continue
            f = body[idx + 8]
            if f & 0x40:
                tele.add((x, y))
            if f & 0x80:
                blocked.add((x, y))
    return {"sx": sx, "sy": sy, "tele": tele, "blocked": blocked}

def cluster(tele):
    seen, gates = set(), []
    for start in tele:
        if start in seen:
            continue
        comp, q = [], deque([start])
        seen.add(start)
        while q:
            cx, cy = q.popleft()
            comp.append((cx, cy))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (cx + dx, cy + dy)
                    if n in tele and n not in seen:
                        seen.add(n)
                        q.append(n)
        xs = [c[0] for c in comp]
        ys = [c[1] for c in comp]
        gates.append({
            "tiles": sorted(comp), "count": len(comp),
            "cx": round(sum(xs) / len(xs)), "cy": round(sum(ys) / len(ys)),
        })
    gates.sort(key=lambda g: (-g["count"], g["cy"], g["cx"]))
    return gates

# Load every map once.
MAPS = {}
for f in sorted(os.listdir(MAPDIR)):
    if not f.lower().endswith(".amd"):
        continue
    name = f[:-4]
    info = load_amd(os.path.join(MAPDIR, f))
    if not info:
        continue
    info["gates"] = cluster(info["tele"])
    MAPS[name] = info

def walkable(m, x, y):
    return 0 <= x < m["sx"] and 0 <= y < m["sy"] and (x, y) not in m["blocked"]

# A teleport must NOT land the player on or near a teleport tile, or arrival
# re-triggers and the player bounces between maps forever (a real bug we hit).
# Require this many clear tiles (Chebyshev) between the landing and ANY gate.
SAFE_MARGIN = 6

def tele_clear(m, x, y, margin):
    """True if no teleport tile lies within `margin` (Chebyshev) of (x,y)."""
    tele = m["tele"]
    for dx in range(-margin, margin + 1):
        for dy in range(-margin, margin + 1):
            if (x + dx, y + dy) in tele:
                return False
    return True

def landing_near(mapname, tx, ty, margin=SAFE_MARGIN):
    """Nearest walkable tile to (tx,ty) that is >= `margin` tiles from every
    teleport gate on the map. Returns None if no safe tile is reachable (e.g. a
    tiny building map where every walkable tile is near its own gate) -- the
    caller then drops the link rather than create a teleport loop."""
    m = MAPS[mapname]
    seen = {(tx, ty)}
    q = deque([(tx, ty)])
    while q:
        x, y = q.popleft()
        if walkable(m, x, y) and (x, y) not in m["tele"] and tele_clear(m, x, y, margin):
            return (x, y)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            n = (x + dx, y + dy)
            if n not in seen and 0 <= n[0] < m["sx"] and 0 <= n[1] < m["sy"]:
                seen.add(n)
                q.append(n)
    return None

def face_inward(m, x, y):
    """Direction (0-7) from a landing tile toward map center, for natural facing."""
    cx, cy = m["sx"] // 2, m["sy"] // 2
    dx, dy = cx - x, cy - y
    # 8-way: pick dominant axis -> N=0 NE=1 E=2 SE=3 S=4 SW=5 W=6 NW=7
    import math
    ang = math.degrees(math.atan2(dy, dx))  # +x east, +y south
    # map angle to 8 sectors centered on E=0
    dirs = {0: 2, 45: 3, 90: 4, 135: 5, 180: 6, -135: 7, -90: 0, -45: 1}
    best = min(dirs, key=lambda a: abs(((ang - a + 180) % 360) - 180))
    return dirs[best]

def gate_nearest(mapname, x, y):
    """Pick the gate on mapname whose centroid is closest to (x,y)."""
    g = min(MAPS[mapname]["gates"], key=lambda g: (g["cx"] - x) ** 2 + (g["cy"] - y) ** 2)
    return g

# ----------------------------------------------------------------------------
# Topology model. Each LINK is one directed connection:
#   (src_map, src_gate_pick) -> (dst_map, dst_gate_pick)
# gate_pick is an (x,y) hint; the nearest gate centroid is chosen.
# We add the reverse automatically unless one_way=True.
# Every tile of the source gate teleports to a walkable landing next to the
# destination gate.
# ----------------------------------------------------------------------------
links = []  # list of dicts: src, src_hint, dst, dst_hint, tier, note

def link(src, src_hint, dst, dst_hint, tier, note, one_way=False):
    links.append(dict(src=src, sh=src_hint, dst=dst, dh=dst_hint, tier=tier, note=note))
    if not one_way:
        links.append(dict(src=dst, sh=dst_hint, dst=src, dh=src_hint, tier=tier, note=note + " (return)"))

# Explicit one-way links to a LITERAL destination tile (not snapped to a dest
# gate). Used for the city-selection portals on the 'default' start map, which
# must drop the player at a specific spot inside the chosen capital.
explicit = []  # (src, src_gate_hint, dst_map, (dest_x, dest_y), note)
def link_to_tile(src, src_hint, dst, dest_tile, note):
    explicit.append((src, src_hint, dst, dest_tile, note))

# 'default' is the starting / city-selection map: west portal -> Aresden,
# east portal -> Elvine. (Swap the two dest maps below if reversed in-game.)
if "default" in MAPS:
    if "ARESDEN" in MAPS:
        link_to_tile("default", (81, 76), "ARESDEN", (150, 150), "city select -> Aresden")
    if "ELVINE" in MAPS:
        link_to_tile("default", (128, 78), "ELVINE", (150, 150), "city select -> Elvine")

# --- Tier 1: building floor pairs (stairs). Same gate coords on both floors. ---
FLOOR_PAIRS = [
    ("bsmith_1", "bsmith_1f"), ("bsmith_2", "bsmith_2f"),
    ("gshop_1", "gshop_1f"),  ("gshop_2", "gshop_2f"),
    ("wrhus_1", "wrhus_1f"),  ("wrhus_2", "wrhus_2f"),
]
for lo, hi in FLOOR_PAIRS:
    if lo not in MAPS or hi not in MAPS:
        continue
    # Pair gates that exist at the same centroid on both floors (staircases).
    for g in MAPS[lo]["gates"]:
        # find a gate on hi at (near) same position
        cand = [h for h in MAPS[hi]["gates"]
                if abs(h["cx"] - g["cx"]) <= 3 and abs(h["cy"] - g["cy"]) <= 3]
        if cand:
            link(lo, (g["cx"], g["cy"]), hi, (cand[0]["cx"], cand[0]["cy"]),
                 1, f"{lo}<->{hi} staircase")

def is_edge_gate(m, g, margin=26):
    return (g["cx"] < margin or g["cy"] < margin or
            g["cx"] > m["sx"] - margin or g["cy"] > m["sy"] - margin)

def town_gates(town):
    m = MAPS[town]
    edge = [g for g in m["gates"] if is_edge_gate(m, g)]
    interior = [g for g in m["gates"] if not is_edge_gate(m, g)]
    # stable ordering for deterministic assignment
    edge.sort(key=lambda g: (g["cy"], g["cx"]))
    interior.sort(key=lambda g: (g["cy"], g["cx"]))
    return edge, interior

def link_town_buildings(town, building_maps, tier=2):
    """Assign each interior town gate (a building door) to one building map,
    bidirectionally. The door->building identity is a consistent reconstruction
    (not guaranteed to match retail), but every building becomes reachable and
    returns the player to the same door."""
    if town not in MAPS:
        return
    _, interior = town_gates(town)
    bset = [b for b in building_maps if b in MAPS and MAPS[b]["gates"]]
    for gate, b in zip(interior, bset):
        bg = MAPS[b]["gates"][0]  # the building's entrance/exit gate
        link(town, (gate["cx"], gate["cy"]), b, (bg["cx"], bg["cy"]), tier,
             f"{town} door -> {b}")

# --- Tier 2: Aresden <-> middleland <-> Elvine main travel route. ---
# Reconstruction: Aresden placed north of middleland, Elvine south.
if "ARESDEN" in MAPS and "middleland" in MAPS:
    link("ARESDEN", (32, 279), "middleland", (103, 20), 2, "Aresden field gate -> middleland (north)")
if "ELVINE" in MAPS and "middleland" in MAPS:
    link("ELVINE", (224, 20), "middleland", (350, 503), 2, "Elvine field gate -> middleland (south)")

# --- Tier 2: towns <-> their farms (other large edge gate). ---
if "ARESDEN" in MAPS and "arefarm" in MAPS:
    link("ARESDEN", (262, 20), "arefarm", (120, 23), 2, "Aresden -> Aresden farm")
if "ELVINE" in MAPS and "elvfarm" in MAPS:
    link("ELVINE", (277, 196), "elvfarm", (160, 229), 2, "Elvine -> Elvine farm")

# --- Tier 2: town interior doors <-> faction building interiors. ---
# _1 = Aresden side, _2 = Elvine side. Door->building identity is a consistent
# reconstruction (see link_town_buildings docstring).
ARESDEN_BUILDINGS = ["bsmith_1", "gshop_1", "wrhus_1", "cath_1", "cityhall_1",
                     "Cmdhall_1", "gldhall_1", "wzdtwr_1", "areuni", "arejail",
                     "arewrhus", "aresdend1", "arebrk11", "arebrk12",
                     "arebrk21", "arebrk22"]
ELVINE_BUILDINGS  = ["bsmith_2", "gshop_2", "wrhus_2", "cath_2", "cityhall_2",
                     "Cmdhall_2", "gldhall_2", "wzdtwr_2", "elvuni", "elvjail",
                     "elvwrhus", "elvined1", "elvbrk11", "elvbrk12",
                     "elvbrk21", "elvbrk22"]
link_town_buildings("ARESDEN", ARESDEN_BUILDINGS)
link_town_buildings("ELVINE", ELVINE_BUILDINGS)

# --- Tier 2: dungeon descent chain (town dungeon L1 -> shared deep levels). ---
DUNGEON_CHAIN = ["aresdend1", "dglv2", "dglv3", "dglv4"]
for a, b in zip(DUNGEON_CHAIN, DUNGEON_CHAIN[1:]):
    if a in MAPS and b in MAPS:
        # pick distinct gates: deepest map's first gate, src's last gate
        ga = MAPS[a]["gates"][-1]
        gb = MAPS[b]["gates"][0]
        link(a, (ga["cx"], ga["cy"]), b, (gb["cx"], gb["cy"]), 2, f"{a} -> {b} descent")
if "elvined1" in MAPS and "dglv2" in MAPS:
    link("elvined1", (MAPS["elvined1"]["gates"][-1]["cx"], MAPS["elvined1"]["gates"][-1]["cy"]),
         "dglv2", (MAPS["dglv2"]["gates"][1]["cx"], MAPS["dglv2"]["gates"][1]["cy"]),
         2, "Elvine dungeon -> dglv2")

# --- Tier 2: Tower of Helbreath ascent chain. ---
for chain in (["Toh1", "Toh2", "Toh3"],):
    for a, b in zip(chain, chain[1:]):
        if a in MAPS and b in MAPS:
            ga, gb = MAPS[a]["gates"][0], MAPS[b]["gates"][0]
            link(a, (ga["cx"], ga["cy"]), b, (gb["cx"], gb["cy"]), 2, f"{a} -> {b}")

# --- Tier 2: mirror / paired special maps (same gate layout). ---
for a, b in [("Resurr1", "Resurr2"), ("middled1n", "middled1x")]:
    if a in MAPS and b in MAPS and MAPS[a]["gates"] and MAPS[b]["gates"]:
        ga, gb = MAPS[a]["gates"][0], MAPS[b]["gates"][0]
        link(a, (ga["cx"], ga["cy"]), b, (gb["cx"], gb["cy"]), 2, f"{a} <-> {b}")

# --- Tier 2: middleland <-> hunting zones (overflow edge gates). ---
HUNT = ["huntzone1", "huntzone2", "huntzone3", "huntzone4"]
if "middleland" in MAPS:
    ml_edges = [g for g in MAPS["middleland"]["gates"] if is_edge_gate(MAPS["middleland"], g)]
    # skip the two already used for the towns (north/south extremes)
    used = {(103, 20), (350, 503)}
    spare = [g for g in ml_edges if (g["cx"], g["cy"]) not in used]
    for g, hz in zip(spare, HUNT):
        if hz in MAPS and MAPS[hz]["gates"]:
            hg = MAPS[hz]["gates"][0]
            link("middleland", (g["cx"], g["cy"]), hz, (hg["cx"], hg["cy"]), 2,
                 f"middleland -> {hz}")

# ----------------------------------------------------------------------------
# Build per-map teleport entries.
# ----------------------------------------------------------------------------
out = {name: [] for name in MAPS}     # map -> list of (src_x,src_y,dst_map,dx,dy,dir)
mapped_gates = {name: set() for name in MAPS}
skipped = []

for L in links:
    src, dst = L["src"], L["dst"]
    if src not in MAPS or dst not in MAPS:
        continue
    sg = gate_nearest(src, *L["sh"])
    dg = gate_nearest(dst, *L["dh"])
    land = landing_near(dst, dg["cx"], dg["cy"])
    if not land:
        skipped.append((src, dst, "no walkable landing"))
        continue
    d = face_inward(MAPS[dst], *land)
    for (sx, sy) in sg["tiles"]:
        out[src].append((sx, sy, dst, land[0], land[1], d))
    mapped_gates[src].add((sg["cx"], sg["cy"]))

# Explicit literal-tile links (e.g. city-selection portals).
for (src, src_hint, dst, dest_tile, note) in explicit:
    if src not in MAPS or dst not in MAPS:
        continue
    sg = gate_nearest(src, *src_hint)
    land = landing_near(dst, dest_tile[0], dest_tile[1])  # snap to walkable, just in case
    if not land:
        skipped.append((src, dst, "no walkable landing for explicit"))
        continue
    d = face_inward(MAPS[dst], *land)
    for (sx, sy) in sg["tiles"]:
        out[src].append((sx, sy, dst, land[0], land[1], d))
    mapped_gates[src].add((sg["cx"], sg["cy"]))

# ----------------------------------------------------------------------------
# Write yaml files (teleports only). Dedup src tiles (last wins).
# ----------------------------------------------------------------------------
written = 0
for name, entries in out.items():
    if not entries:
        continue
    seen = {}
    for (sx, sy, dm, dx, dy, dr) in entries:
        seen[(sx, sy)] = (dm, dx, dy, dr)
    path = os.path.join(MAPDIR, name + ".yaml")
    with open(path, "w") as fh:
        fh.write(f"# Auto-generated teleport destinations for {name}.\n")
        fh.write("# Source gate tiles come from the .amd; destinations are a reconstruction\n")
        fh.write("# (see tools/teleport_gen/generate_teleports.py). Edit freely.\n")
        fh.write("teleports:\n")
        for (sx, sy), (dm, dx, dy, dr) in sorted(seen.items()):
            fh.write(f"  - {{ src_x: {sx}, src_y: {sy}, dest_map: {dm}, "
                     f"dest_x: {dx}, dest_y: {dy}, direction: {dr} }}\n")
    written += 1

# ----------------------------------------------------------------------------
# Coverage report.
# ----------------------------------------------------------------------------
total_gates = sum(len(m["gates"]) for m in MAPS.values())
total_mapped = sum(len(s) for s in mapped_gates.values())
print(f"Wrote {written} map yaml files into {MAPDIR}/")
print(f"Gates mapped: {total_mapped} / {total_gates} "
      f"({total_mapped*100//max(total_gates,1)}%)  across {len([1 for e in out.values() if e])} maps")
print("\nPer-map teleport entries written:")
for name in sorted(out):
    if out[name]:
        ng = len(MAPS[name]["gates"])
        print(f"  {name:<14} {len(set((x,y) for x,y,*_ in out[name])):>3} src tiles  "
              f"({len(mapped_gates[name])}/{ng} gates)")
if skipped:
    print("\nSkipped (no landing):")
    for s in skipped:
        print("  ", s)
print("\nNOTE: gates not listed above are intentionally left unmapped (no confident\n"
      "destination) and are harmless walk-over tiles until authored.")
