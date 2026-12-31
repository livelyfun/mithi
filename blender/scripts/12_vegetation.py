"""Phase 4: Instanced Himalayan pines, laligurans (rhododendron), pipal tree & tea-bush rows."""

import math
import random
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

# Exact terrace ring definitions matching 03_terrain.py: (cx, cy, radius, z_top)
TERRACES = [
    (0.0, 0.0, 13.8, 0.6),
    (0.0, 0.8, 12.2, 1.2),
    (0.0, 2.2, 10.6, 1.8),
    (0.0, 3.4, 9.2, 2.4),
    (-0.3, 4.4, 7.9, 3.0),
    (-0.4, 5.2, 6.7, 3.6),
    (-0.4, 5.8, 5.6, 4.8),
    (0.0, 6.5, 4.5, 6.6),
    (0.0, 7.2, 3.25, 8.6),
]

# Keep-out circles: (x, y, radius) for stations, platforms, chautari, and stream
KEEP_OUT = [
    (0.2, -7.8, 3.9),   # ST1 TeaHouse + porch + MenuBoard
    (3.4, -8.8, 1.4),   # MenuBoard
    (7.0, -3.2, 1.4),   # Chorten 1
    (7.9, -1.1, 1.4),   # Chorten 2
    (8.1, 1.0, 1.4),    # Chorten 3
    (7.0, 4.6, 4.8),    # ST3 Ghatta platform
    (-6.4, 1.0, 4.5),   # ST4 Stupa platform
    (-5.0, 6.8, 3.7),   # ST5 PostOffice platform
    (0.0, 7.2, 3.2),    # ST6 Summit cap
    (-5.2, -5.2, 2.1),  # Chautari resting platform
    (-1.0, -10.8, 1.8), # South path entry
    (3.5, -6.5, 1.4),   # Climbing path east
    (9.5, 4.8, 1.8),    # East stream & waterfall rim
    (11.8, 4.4, 1.8),
]


def ground_z(x: float, y: float, margin: float = 0.55):
    for cx, cy, r, z_top in reversed(TERRACES):
        if math.hypot(x - cx, y - cy) <= r - margin:
            return z_top
    return None


def is_clear(x: float, y: float, extra_r: float = 0.0) -> bool:
    for kx, ky, kr in KEEP_OUT:
        if math.hypot(x - kx, y - ky) < (kr + extra_r):
            return False
    return True


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=7):
    existing = set(bm.faces)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth,
        matrix=Matrix.Translation(center_xyz),
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def _ico(bm, radius, center_xyz, scale_xyz, mat_idx, subdiv=1):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Matrix.Diagonal((*scale_xyz, 1.0))
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius, matrix=mat)
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def make_pine_mesh(name="MESH_Pine"):
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old, do_unlink=True)
    bm = bmesh.new()
    # 0=TimberDark, 1=TeaGreen, 2=TerraceGreen
    _cyl(bm, 0.14, 0.09, 1.15, (0, 0, 0.575), 0, segs=6)
    _cyl(bm, 0.92, 0.12, 1.15, (0, 0, 1.38), 1, segs=7)
    _cyl(bm, 0.72, 0.10, 1.05, (0, 0, 2.08), 2, segs=7)
    _cyl(bm, 0.50, 0.04, 0.95, (0, 0, 2.72), 1, segs=7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in ("PAL_TimberDark", "PAL_TeaGreen", "PAL_TerraceGreen"):
        me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    me.update()
    return me


def make_laligurans_mesh(name="MESH_Laligurans"):
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old, do_unlink=True)
    bm = bmesh.new()
    # 0=TimberDark, 1=TeaGreen, 2=Laligurans (crimson rhododendron blossoms!)
    _cyl(bm, 0.14, 0.08, 1.05, (0, 0, 0.525), 0, segs=6)
    _ico(bm, 0.72, (0.0, 0.0, 1.48), (1.05, 1.0, 0.85), 1, subdiv=1)
    _ico(bm, 0.52, (0.48, 0.25, 1.65), (0.95, 0.95, 0.82), 1, subdiv=1)
    _ico(bm, 0.48, (-0.42, -0.22, 1.55), (0.92, 0.92, 0.82), 1, subdiv=1)
    # Bright crimson blossom puffs
    for bx, by, bz, br in [
        (0.28, -0.35, 1.92, 0.30),
        (-0.34, 0.22, 1.88, 0.28),
        (0.05, 0.15, 2.08, 0.32),
        (0.55, -0.05, 1.72, 0.24),
        (-0.52, -0.10, 1.68, 0.22),
    ]:
        _ico(bm, br, (bx, by, bz), (1.0, 1.0, 0.88), 2, subdiv=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in ("PAL_TimberDark", "PAL_TeaGreen", "PAL_Laligurans"):
        me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    me.update()
    return me


def make_pipal_mesh(name="MESH_Pipal"):
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old, do_unlink=True)
    bm = bmesh.new()
    # 0=TimberDark, 1=TerraceGreen, 2=GrassLight
    _cyl(bm, 0.34, 0.20, 2.35, (0, 0, 1.175), 0, segs=8)
    for ax, ay in [(0.45, 0.25), (-0.42, 0.30), (0.0, -0.45)]:
        existing = set(bm.faces)
        mat = Matrix.Translation((ax * 0.65, ay * 0.65, 2.15)) @ Euler((ay * 0.9, -ax * 0.9, 0)).to_matrix().to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.14, radius2=0.07, depth=1.2, matrix=mat)
        for f in bm.faces:
            if f not in existing:
                f.material_index = 0
    _ico(bm, 1.35, (0.0, 0.0, 3.05), (1.15, 1.12, 0.72), 1, subdiv=1)
    _ico(bm, 0.98, (0.92, 0.42, 2.85), (1.05, 1.0, 0.68), 2, subdiv=1)
    _ico(bm, 0.94, (-0.88, 0.38, 2.92), (1.0, 1.02, 0.70), 1, subdiv=1)
    _ico(bm, 0.90, (0.15, -0.82, 2.80), (1.05, 0.95, 0.68), 2, subdiv=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in ("PAL_TimberDark", "PAL_TerraceGreen", "PAL_GrassLight"):
        me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    me.update()
    return me


def make_tea_bush_mesh(name="MESH_TeaBush"):
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old, do_unlink=True)
    bm = bmesh.new()
    # 0=TeaGreen, 1=GrassLight
    _ico(bm, 0.38, (0.0, 0.0, 0.24), (1.25, 1.02, 0.72), 0, subdiv=1)
    _ico(bm, 0.24, (0.16, 0.06, 0.38), (1.15, 0.95, 0.62), 1, subdiv=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in ("PAL_TeaGreen", "PAL_GrassLight"):
        me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    me.update()
    return me


def run():
    rng = random.Random(404)
    col = C.fresh_collection("04_Vegetation")

    me_pine = make_pine_mesh()
    me_lali = make_laligurans_mesh()
    me_pipal = make_pipal_mesh()
    me_tea = make_tea_bush_mesh()

    # Hero Pipal tree centered in the Chautari resting platform at (-5.2, -5.2, 1.8)
    pipal = bpy.data.objects.new("TREE_Pipal_Chautari", me_pipal)
    pipal.location = Vector((-5.2, -5.2, 1.8))
    pipal.rotation_euler = (0.0, 0.0, 0.4)
    C.tag(pipal, role="vegetation", kind="pipal")
    col.objects.link(pipal)

    # Scatter pines & laligurans around curated perimeter rings + northern flanks
    placed_trees = [(-5.2, -5.2)]
    pine_count = 0
    lali_count = 0

    candidates = []
    for ring_idx, (cx, cy, r, z_top) in enumerate(TERRACES[:7]):
        count = 16 if ring_idx <= 2 else 10
        for i in range(count):
            a = (i / count) * math.tau + rng.uniform(-0.18, 0.18)
            rr = r - rng.uniform(0.65, 1.15)
            candidates.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr, ring_idx))

    for x, y, ring_idx in candidates:
        if pine_count + lali_count >= 28:
            break
        gz = ground_z(x, y, margin=0.45)
        if gz is None or not is_clear(x, y, extra_r=0.45):
            continue
        if any(math.hypot(x - px, y - py) < 1.9 for px, py in placed_trees):
            continue
        # Keep front hero view of Tea House mostly open (only flank left/right)
        if y < -6.5 and abs(x) < 4.5:
            continue

        is_lali = (rng.random() < 0.32 and lali_count < 9)
        me = me_lali if is_lali else me_pine
        prefix = "TREE_Laligurans" if is_lali else "TREE_Pine"
        idx = lali_count if is_lali else pine_count
        ob = bpy.data.objects.new(f"{prefix}_{idx:02d}", me)
        ob.location = Vector((x, y, gz))
        ob.rotation_euler = (0.0, 0.0, rng.uniform(0.0, math.tau))
        C.tag(ob, role="vegetation", kind="laligurans" if is_lali else "pine")
        col.objects.link(ob)
        placed_trees.append((x, y))
        if is_lali:
            lali_count += 1
        else:
            pine_count += 1

    # Curved Ilam-style tea bush rows along lower 3 terraces (Terrace_00..02)
    tea_count = 0
    for ring_idx in (0, 1, 2):
        cx, cy, r, z_top = TERRACES[ring_idx]
        row_r = r - 0.85
        steps = 44 if ring_idx == 0 else (36 if ring_idx == 1 else 28)
        for i in range(steps):
            if tea_count >= 84:
                break
            a = (i / steps) * math.tau
            x = cx + math.cos(a) * row_r
            y = cy + math.sin(a) * row_r
            if not is_clear(x, y, extra_r=0.25):
                continue
            if any(math.hypot(x - px, y - py) < 1.15 for px, py in placed_trees):
                continue
            # Leave nice breathing gap right in front of the Tea House doorway
            if ring_idx == 1 and y < -9.2 and abs(x) < 2.6:
                continue
            ob = bpy.data.objects.new(f"BUSH_Tea_{tea_count:03d}", me_tea)
            ob.location = Vector((x, y, z_top - 0.02))
            ob.rotation_euler = (0.0, 0.0, a + math.pi / 2.0)
            C.tag(ob, role="vegetation", kind="tea")
            col.objects.link(ob)
            tea_count += 1

    bpy.ops.wm.save_mainfile()
    return {
        "collection": "04_Vegetation",
        "pipal": 1,
        "pines": pine_count,
        "laligurans": lali_count,
        "tea_bushes": tea_count,
        "total": 1 + pine_count + lali_count + tea_count,
    }


if __name__ == "__main__":
    print(run())
