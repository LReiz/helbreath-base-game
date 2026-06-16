#!/usr/bin/env python3
"""Extract teleport-gate clusters from Helbreath .amd map files.
Each tile is TILESIZE bytes; byte 8 bit 0x40 = teleport, bit 0x80 = blocked.
Adjacent teleport tiles (8-connectivity) form one 'gate'."""
import os, re, json, sys
from collections import deque

MAPDIR = sys.argv[1] if len(sys.argv) > 1 else "mapdata"

def load_amd(path):
    data = open(path, "rb").read()
    header = data[:256].replace(b"\x00", b" ").decode("latin1")
    def gv(k):
        m = re.search(k + r"\s*=?\s*(\d+)", header)
        return int(m.group(1)) if m else 0
    sx, sy, ts = gv("MAPSIZEX"), gv("MAPSIZEY"), gv("TILESIZE")
    if sx <= 0 or sy <= 0 or ts <= 0:
        return None
    tiles = data[256:]
    tele = set(); blocked = set()
    for y in range(sy):
        for x in range(sx):
            idx = (y * sx + x) * ts
            if idx + 9 > len(tiles): continue
            f = tiles[idx + 8]
            if f & 0x40: tele.add((x, y))
            if f & 0x80: blocked.add((x, y))
    return sx, sy, ts, tele, blocked

def cluster(tele):
    seen = set(); gates = []
    for start in tele:
        if start in seen: continue
        comp = []; q = deque([start]); seen.add(start)
        while q:
            cx, cy = q.popleft(); comp.append((cx, cy))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (cx + dx, cy + dy)
                    if n in tele and n not in seen:
                        seen.add(n); q.append(n)
        xs = [c[0] for c in comp]; ys = [c[1] for c in comp]
        gates.append({
            "tiles": sorted(comp),
            "count": len(comp),
            "cx": round(sum(xs)/len(xs)), "cy": round(sum(ys)/len(ys)),
            "minx": min(xs), "maxx": max(xs), "miny": min(ys), "maxy": max(ys),
        })
    gates.sort(key=lambda g: (-g["count"], g["cy"], g["cx"]))
    return gates

result = {}
files = sorted(f for f in os.listdir(MAPDIR) if f.lower().endswith(".amd"))
for f in files:
    name = f[:-4]  # strip .amd, preserve case
    info = load_amd(os.path.join(MAPDIR, f))
    if not info: 
        result[name] = {"error": "bad header"}; continue
    sx, sy, ts, tele, blocked = info
    gates = cluster(tele)
    result[name] = {
        "size": [sx, sy], "tile_size": ts,
        "teleport_tiles": len(tele), "blocked_tiles": len(blocked),
        "gate_count": len(gates), "gates": gates,
        "_blocked": None,  # filled lazily; kept out of json dump below
    }

# Dump full data (without _blocked) for the generator step
dump = {k: {kk: vv for kk, vv in v.items() if kk != "_blocked"} for k, v in result.items()}
json.dump(dump, open("/tmp/gates.json", "w"), indent=1)

# Print summary
print(f"{'MAP':<16}{'SIZE':<12}{'TPtiles':>8}{'GATES':>7}   gate centroids (count)")
tot_t = tot_g = 0
for name in sorted(result):
    v = result[name]
    if "error" in v: 
        print(f"{name:<16}ERROR"); continue
    tot_t += v["teleport_tiles"]; tot_g += v["gate_count"]
    cents = " ".join(f"({g['cx']},{g['cy']})x{g['count']}" for g in v["gates"][:6])
    more = " …" if v["gate_count"] > 6 else ""
    sz = f"{v['size'][0]}x{v['size'][1]}"
    print(f"{name:<16}{sz:<12}{v['teleport_tiles']:>8}{v['gate_count']:>7}   {cents}{more}")
print(f"\nTOTAL maps={len(result)}  teleport_tiles={tot_t}  gates={tot_g}")
