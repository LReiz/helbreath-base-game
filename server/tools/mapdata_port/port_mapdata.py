#!/usr/bin/env python3
"""
Port AUTHENTIC Helbreath teleports / monster spawns / town NPCs into our map YAMLs.

Background
----------
Our earlier teleport_gen / spawn_gen tools RECONSTRUCTED this data because the
original spot-mob + teleport tables were thought lost (they are not stored in the
.amd files). They ARE preserved, however, in the original per-map `.txt` server
configs shipped by the community "Helbreath-International-All-In-One" repo:

    rastaunlimited/Helbreath-International-All-In-One : Maps/*/MAPDATA/*.txt

Those files are vendored under ./authentic/. Each holds the retail directives:

    initial-point        = id  X Y
    teleport-loc         = SX SY  DestMapName  DX DY  Dir
    spot-mob-generator   = Num Type  X1 Y1 X2 Y2  Mob  MaxNum     (Type is always 1 = rect)
    waypoint             = idx  X Y
    npc                  = Name  MoveType  wp1..wp10  NamePrefix

These map almost 1:1 onto the YAML our server already parses (src/world/map.cpp):

    initial_points: - { id, x, y }
    teleports:      - { src_x, src_y, dest_map, dest_x, dest_y, direction }
    spawners:       - { id, type, x1, y1, x2, y2, npc_type, max_count, name? }

Key conversions
---------------
* dest_map / target map names are remapped to OUR file casing. The server's
  name->id lookup is case-SENSITIVE and maps register under their .amd filename
  stem (ARESDEN, Cmdhall_1, ELVINE, Toh1, ...), while the .txt uses lowercase
  (aresden, CmdHall_1, elvine, toh1). Without remapping the teleport target would
  not be found.
* `direction` uses the same 1..8 scheme as our `enum class direction`
  (north=1 .. north_west=8); copied verbatim (clamped to that range).
* `dest_x/dest_y = -1` means "spawn at the destination map's initial point";
  the server already resolves that (player_system::execute_teleport), so it is
  passed through unchanged -- which is why we ALSO port initial-point.
* spot-mob `Mob` codes are the monster ids in src/npc/spot_mob_mapping.h. Codes
  not in that table (e.g. dglv2's 4/5/7/8/9, plus 51/82) are emitted as-is but
  skipped at load; they are listed in the final report.
* `npc =` friendly NPCs (shopkeeper, Tom, Howard, ...) are placed at their first
  waypoint via a name-based 1x1 spawner. Names absent from npcs.yaml (e.g. Gail)
  are skipped and reported.

Usage:  python3 port_mapdata.py [only_map ...]
        (no args = all maps; data-only -- restart the server to apply.
         Adding 28->Troll / 56->Cat to spot_mob_mapping.h needs a rebuild.)
"""

import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
AUTHENTIC_DIR = os.path.join(HERE, "authentic")
MAPDATA_DIR = os.path.abspath(os.path.join(HERE, "..", "..", "bin", "mapdata"))
MAPPING_HDR = os.path.abspath(os.path.join(HERE, "..", "..", "src", "npc", "spot_mob_mapping.h"))

GEN_MARKER = "tools/mapdata_port/port_mapdata.py"


def load_mob_mapping():
    """Parse spot_mob_mapping.h -> {code: name} so monster comments / unmapped
    reporting stay in sync with what the server actually accepts."""
    mapping = {}
    text = open(MAPPING_HDR, encoding="utf-8").read()
    # case N: ... return "Name";
    for m in re.finditer(r"case\s+(\d+):\s*return\s+\"([^\"]+)\";", text):
        mapping[int(m.group(1))] = m.group(2)
    return mapping


def load_registry_names():
    """NPC names available in bin/game_configs/npcs.yaml (for friendly-NPC validation)."""
    path = os.path.join(MAPDATA_DIR, "..", "game_configs", "npcs.yaml")
    names = set()
    for line in open(os.path.abspath(path), encoding="utf-8"):
        m = re.search(r"name:\s*([^,}\s]+)", line)
        if m:
            names.add(m.group(1).strip())
    return names


def build_map_index():
    """Case-insensitive index of our .amd map stems -> actual stem (preserves casing)."""
    index = {}
    for fn in os.listdir(MAPDATA_DIR):
        stem, ext = os.path.splitext(fn)
        if ext.lower() == ".amd":
            index[stem.lower()] = stem
    return index


def parse_txt(path):
    """Parse one authentic map .txt into structured directives."""
    out = {"initial_points": [], "teleports": [], "spawners": [], "waypoints": {}, "npcs": []}
    for raw in open(path, encoding="latin-1"):
        line = raw.strip()
        if not line or line.startswith("//") or "=" not in line:
            continue
        key, _, rhs = line.partition("=")
        key = re.sub(r"\s+", "", key).lower()
        tok = rhs.split()
        try:
            if key == "initial-point" and len(tok) >= 3:
                out["initial_points"].append((int(tok[0]), int(tok[1]), int(tok[2])))
            elif key == "teleport-loc" and len(tok) >= 6:
                out["teleports"].append(
                    (int(tok[0]), int(tok[1]), tok[2], int(tok[3]), int(tok[4]), int(tok[5]))
                )
            elif key == "spot-mob-generator" and len(tok) >= 8:
                # Num Type X1 Y1 X2 Y2 Mob MaxNum  (all observed generators are Type 1 = rect)
                out["spawners"].append(
                    (int(tok[1]), int(tok[2]), int(tok[3]), int(tok[4]),
                     int(tok[5]), int(tok[6]), int(tok[7]))
                )
            elif key == "waypoint" and len(tok) >= 3:
                out["waypoints"][int(tok[0])] = (int(tok[1]), int(tok[2]))
            elif key == "npc" and len(tok) >= 3:
                # Name MoveType wp1 .. wpN NamePrefix  -> first waypoint index = tok[2]
                out["npcs"].append((tok[0], int(tok[2])))
        except ValueError:
            continue  # malformed numeric token -> skip the line
    return out


def norm_dir(d):
    return d if 0 <= d <= 8 else 5  # our enum: none=0, north=1 .. north_west=8


def emit_yaml(map_stem, src_txt_name, data, map_index, mob_map, reg_names, report):
    lines = [
        f"# Authentic Helbreath map config for {map_stem}.",
        f"# Ported verbatim from the original {src_txt_name} server config",
        f"# (rastaunlimited/Helbreath-International-All-In-One .../MAPDATA/{src_txt_name}).",
        f"# Generated by {GEN_MARKER} -- re-run to regenerate; do not hand-edit.",
        "",
    ]

    # --- initial points ---
    if data["initial_points"]:
        lines.append("initial_points:")
        for (pid, x, y) in data["initial_points"]:
            lines.append(f"  - {{ id: {pid}, x: {x}, y: {y} }}")
        lines.append("")

    # --- teleports ---
    if data["teleports"]:
        lines.append("teleports:")
        for (sx, sy, dest, dx, dy, d) in data["teleports"]:
            stem = map_index.get(dest.lower())
            if stem is None:
                report["missing_dest"].setdefault(map_stem, set()).add(dest)
                stem = dest  # keep original; teleport will be dead until the map exists
            lines.append(
                f"  - {{ src_x: {sx}, src_y: {sy}, dest_map: {stem}, "
                f"dest_x: {dx}, dest_y: {dy}, direction: {norm_dir(d)} }}"
            )
        lines.append("")

    # --- spawners: monsters then friendly NPCs ---
    spawner_lines = []
    sid = 1
    for (stype, x1, y1, x2, y2, mob, maxn) in data["spawners"]:
        name = mob_map.get(mob)
        if name is None:
            tag = "UNMAPPED code -> skipped at load"
            report["unmapped_codes"].setdefault(mob, set()).add(map_stem)
        elif name not in reg_names:
            tag = f"{name} (no npcs.yaml entry -> skipped at load)"
            report["missing_registry"].setdefault(f"{mob} {name}", set()).add(map_stem)
        else:
            tag = name
        spawner_lines.append(
            f"  - {{ id: {sid}, type: {stype}, x1: {x1}, y1: {y1}, x2: {x2}, y2: {y2}, "
            f"npc_type: {mob}, max_count: {maxn} }}  # {tag}"
        )
        sid += 1

    npc_lines = []
    for (npc_name, wp_idx) in data["npcs"]:
        if npc_name not in reg_names:
            report["skipped_npcs"].setdefault(npc_name, set()).add(map_stem)
            continue
        coord = data["waypoints"].get(wp_idx)
        if coord is None and data["initial_points"]:
            coord = (data["initial_points"][0][1], data["initial_points"][0][2])
        if coord is None:
            report["skipped_npcs"].setdefault(npc_name + " (no waypoint)", set()).add(map_stem)
            continue
        cx, cy = coord
        npc_lines.append(
            f"  - {{ id: {sid}, type: 1, x1: {cx}, y1: {cy}, x2: {cx}, y2: {cy}, "
            f'name: "{npc_name}", npc_type: 0, max_count: 1 }}  # {npc_name}'
        )
        sid += 1
        report["placed_npcs"] += 1

    if spawner_lines or npc_lines:
        lines.append("spawners:")
        if spawner_lines:
            lines.append("  # monsters / guards (spot-mob-generator)")
            lines.extend(spawner_lines)
        if npc_lines:
            lines.append("  # town NPCs (npc= directive, placed at first waypoint)")
            lines.extend(npc_lines)
        lines.append("")

    return "\n".join(lines).rstrip("\n") + "\n"


def main():
    only = set(sys.argv[1:])
    mob_map = load_mob_mapping()
    reg_names = load_registry_names()
    map_index = build_map_index()

    report = {
        "missing_dest": {},      # map -> set(dest names we don't have)
        "unmapped_codes": {},    # code -> set(maps)
        "missing_registry": {},  # "code name" -> set(maps) : mapped but no npcs.yaml entry
        "skipped_npcs": {},      # npc name -> set(maps)
        "placed_npcs": 0,
        "written": 0, "created": 0, "no_map": [],
        "tot_tp": 0, "tot_sp": 0, "tot_ip": 0,
    }

    for fn in sorted(os.listdir(AUTHENTIC_DIR)):
        if not fn.lower().endswith(".txt"):
            continue
        src_stem = os.path.splitext(fn)[0]
        map_stem = map_index.get(src_stem.lower())
        if map_stem is None:
            report["no_map"].append(src_stem)
            continue
        if only and map_stem not in only and src_stem not in only:
            continue

        data = parse_txt(os.path.join(AUTHENTIC_DIR, fn))
        yaml_path = os.path.join(MAPDATA_DIR, map_stem + ".yaml")
        existed = os.path.exists(yaml_path)
        content = emit_yaml(map_stem, fn, data, map_index, mob_map, reg_names, report)
        with open(yaml_path, "w", encoding="utf-8") as f:
            f.write(content)

        report["written"] += 1
        report["created"] += 0 if existed else 1
        report["tot_tp"] += len(data["teleports"])
        report["tot_sp"] += len(data["spawners"])
        report["tot_ip"] += len(data["initial_points"])
        flag = "" if existed else "  (new)"
        print(f"[ok] {map_stem:13s} ip={len(data['initial_points']):2d} "
              f"tp={len(data['teleports']):3d} mob={len(data['spawners']):2d} "
              f"npc={len(data['npcs'])}{flag}")

    print("\n=== SUMMARY ===")
    print(f"maps written: {report['written']} ({report['created']} new yaml created)")
    print(f"totals: {report['tot_ip']} initial points, {report['tot_tp']} teleport tiles, "
          f"{report['tot_sp']} monster generators, {report['placed_npcs']} town NPCs placed")
    if report["no_map"]:
        print(f"\n.txt with no matching .amd (skipped): {', '.join(report['no_map'])}")
    if report["unmapped_codes"]:
        print("\nUnmapped spot-mob codes (emitted but skipped at load - extend spot_mob_mapping.h to enable):")
        for code in sorted(report["unmapped_codes"]):
            print(f"  code {code:3d}: {', '.join(sorted(report['unmapped_codes'][code]))}")
    if report["missing_registry"]:
        print("\nMapped monsters with no npcs.yaml entry (skipped at load - add them to spawn):")
        for cn in sorted(report["missing_registry"], key=lambda s: int(s.split()[0])):
            print(f"  {cn}: {', '.join(sorted(report['missing_registry'][cn]))}")
    if report["skipped_npcs"]:
        print("\nFriendly NPC names not in npcs.yaml (skipped):")
        for nm in sorted(report["skipped_npcs"]):
            print(f"  {nm}: {', '.join(sorted(report['skipped_npcs'][nm]))}")
    if report["missing_dest"]:
        print("\nTeleport destinations with no local map (dead until the map is added):")
        for mp in sorted(report["missing_dest"]):
            print(f"  {mp} -> {', '.join(sorted(report['missing_dest'][mp]))}")


if __name__ == "__main__":
    main()
