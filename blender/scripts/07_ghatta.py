"""Phase 3: Station 3 — Ghatta Water-Mill Workshop, wooden Channel, spoked WaterWheel & 7 Workbenches."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

ANCHOR = Vector((7.0, 4.6, 3.0))

PROJECT_IDS = [
    "release-guardian",
    "stockpilot",
    "mpm-services",
    "water-factory-erp",
    "ai-reel-studio",
    "stockmatrix",
    "nepal-clients",
]


def _box(bm, size_xyz, center_xyz, mat_idx, rot_euler=(0.0, 0.0, 0.0), bevel_w=0.02):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*size_xyz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=12, rot_euler=(0.0, 0.0, 0.0)):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth, matrix=mat,
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def build_mill_house(bm):
    # 0=StoneWarm, 1=StoneShade, 2=BrickRed, 3=TimberDark, 4=TimberLight, 5=GLOW_Window, 6=Gold
    # Base plinth
    _box(bm, (3.45, 3.05, 0.28), (0.0, 0.0, 0.14), 1, bevel_w=0.025)
    # Stone walls
    _box(bm, (3.1, 2.7, 2.55), (0.0, 0.0, 1.54), 0, bevel_w=0.03)
    # Timber corner beams
    for sx in (-1.54, 1.54):
        for sy in (-1.34, 1.34):
            _box(bm, (0.18, 0.18, 2.65), (sx, sy, 1.56), 3, bevel_w=0.015)
    # Timber doorway facing south-west
    _box(bm, (0.9, 0.16, 1.5), (-0.45, -1.36, 1.05), 3, bevel_w=0.015)
    _box(bm, (0.68, 0.12, 1.36), (-0.45, -1.39, 1.02), 4, bevel_w=0.01)
    # Glowing workshop window
    _box(bm, (0.95, 0.18, 0.78), (0.72, -1.36, 1.62), 3, bevel_w=0.015)
    _box(bm, (0.72, 0.12, 0.56), (0.72, -1.39, 1.62), 5, bevel_w=0.005)
    # Overhanging brick-tile hipped roof
    ez, pz = 2.82, 4.18
    v0 = bm.verts.new((-2.25, -1.95, ez))
    v1 = bm.verts.new((2.25, -1.95, ez))
    v2 = bm.verts.new((2.25, 1.95, ez))
    v3 = bm.verts.new((-2.25, 1.95, ez))
    rl = bm.verts.new((-0.85, 0.0, pz))
    rr = bm.verts.new((0.85, 0.0, pz))
    for verts in ([v0, v1, rr, rl], [v2, v3, rl, rr], [v3, v0, rl], [v1, v2, rr], [v3, v2, v1, v0]):
        f = bm.faces.new(verts)
        f.material_index = 2
    _box(bm, (1.88, 0.18, 0.18), (0.0, 0.0, pz + 0.07), 3, bevel_w=0.02)
    _cyl(bm, 0.08, 0.02, 0.28, (-0.85, 0.0, pz + 0.26), 6, segs=8)
    _cyl(bm, 0.08, 0.02, 0.28, (0.85, 0.0, pz + 0.26), 6, segs=8)

    # Axle housing bracket on east wall
    _box(bm, (0.55, 0.36, 0.36), (1.72, 0.0, 1.15), 3, bevel_w=0.02)

    # Wooden water trough channel feeding water wheel from north
    _box(bm, (0.62, 2.25, 0.12), (2.22, 1.15, 2.22), 4, rot_euler=(-0.18, 0.0, 0.0), bevel_w=0.012)
    for sx in (1.94, 2.50):
        _box(bm, (0.08, 2.25, 0.26), (sx, 1.15, 2.34), 3, rot_euler=(-0.18, 0.0, 0.0), bevel_w=0.01)
    # Trough support stilts
    for sy in (0.65, 1.75):
        _box(bm, (0.14, 0.14, 2.3), (2.22, sy, 1.15), 3, bevel_w=0.012)


def build_water_wheel(bm):
    # Origin sits right on the axle so anim="spinX" rotates smoothly!
    # 0=TimberLight, 1=TimberDark, 2=Gold
    _cyl(bm, 0.18, 0.18, 0.92, (0.0, 0.0, 0.0), 1, segs=10, rot_euler=(0.0, math.pi / 2.0, 0.0))
    _cyl(bm, 0.10, 0.10, 1.04, (0.0, 0.0, 0.0), 2, segs=8, rot_euler=(0.0, math.pi / 2.0, 0.0))

    # Twin rim rings (built from 12 segments each)
    n_paddles = 12
    radius = 1.26
    for i in range(n_paddles):
        a = (i / n_paddles) * math.tau
        py = math.cos(a) * radius
        pz = math.sin(a) * radius
        # Radial spoke pair
        _box(bm, (0.09, 0.09, radius * 2.0), (0.24, 0.0, 0.0), 1, rot_euler=(a, 0.0, 0.0), bevel_w=0.008)
        _box(bm, (0.09, 0.09, radius * 2.0), (-0.24, 0.0, 0.0), 1, rot_euler=(a, 0.0, 0.0), bevel_w=0.008)
        # Rim chord segment
        _box(bm, (0.09, 0.68, 0.13), (0.24, py, pz), 1, rot_euler=(a + math.pi / 2.0, 0.0, 0.0), bevel_w=0.01)
        _box(bm, (0.09, 0.68, 0.13), (-0.24, py, pz), 1, rot_euler=(a + math.pi / 2.0, 0.0, 0.0), bevel_w=0.01)
        # Flat paddle blade
        _box(bm, (0.66, 0.12, 0.34), (0.0, math.cos(a) * (radius + 0.08), math.sin(a) * (radius + 0.08)),
             0, rot_euler=(a + math.pi / 2.0, 0.0, 0.0), bevel_w=0.01)


def build_workbench(bm):
    # Origin at ground center; tabletop top surface sits exactly at z = 0.72
    # 0=TimberLight, 1=TimberDark
    _box(bm, (0.94, 0.62, 0.10), (0.0, 0.0, 0.67), 0, bevel_w=0.015)
    for sx in (-0.38, 0.38):
        for sy in (-0.23, 0.23):
            _box(bm, (0.09, 0.09, 0.62), (sx, sy, 0.31), 1, bevel_w=0.01)
    # Crossbar shelf
    _box(bm, (0.76, 0.42, 0.06), (0.0, 0.0, 0.22), 1, bevel_w=0.008)


def run():
    col = C.fresh_collection("ST3_Ghatta", parent=C.get_or_create_collection("03_Stations"))

    # Mill house positioned on north-west half of Platform_ST3_Ghatta (r=4.35)
    mill_pos = ANCHOR + Vector((-0.55, 1.05, 0.0))
    bm_m = bmesh.new()
    build_mill_house(bm_m)
    bmesh.ops.recalc_face_normals(bm_m, faces=bm_m.faces)
    me_m = bpy.data.meshes.new("Ghatta_MillHouse")
    bm_m.to_mesh(me_m)
    bm_m.free()
    mill = bpy.data.objects.new("Ghatta_MillHouse", me_m)
    for m in ("PAL_StoneWarm", "PAL_StoneShade", "PAL_BrickRed", "PAL_TimberDark", "PAL_TimberLight", "GLOW_Window", "PAL_Gold"):
        mill.data.materials.append(bpy.data.materials[m])
    mill.data.polygons.foreach_set("use_smooth", [False] * len(mill.data.polygons))
    mill.data.update()
    mill.location = mill_pos
    C.tag(mill, role="station", sectionId="projects")
    col.objects.link(mill)

    # Water wheel mounted on east wall of mill house
    bm_w = bmesh.new()
    build_water_wheel(bm_w)
    bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
    me_w = bpy.data.meshes.new("WaterWheel")
    bm_w.to_mesh(me_w)
    bm_w.free()
    wheel = bpy.data.objects.new("WaterWheel", me_w)
    for m in ("PAL_TimberLight", "PAL_TimberDark", "PAL_Gold"):
        wheel.data.materials.append(bpy.data.materials[m])
    wheel.data.polygons.foreach_set("use_smooth", [False] * len(wheel.data.polygons))
    wheel.data.update()
    wheel.location = mill_pos + Vector((2.22, 0.0, 1.15))
    C.tag(wheel, role="wheel", sectionId="projects", anim="spinX")
    col.objects.link(wheel)

    # 7 Workbenches on a clean arc along the south/east edge of Platform_ST3_Ghatta
    # Angles -114 deg to -12 deg keep ALL 7 squarely on the stone platform with zero terrace clipping!
    for i, pid in enumerate(PROJECT_IDS):
        a = math.radians(-114.0 + i * 17.0)
        wx = ANCHOR.x + math.cos(a) * 3.28
        wy = ANCHOR.y + math.sin(a) * 3.28
        bm_b = bmesh.new()
        build_workbench(bm_b)
        bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
        me_b = bpy.data.meshes.new(f"Workbench_{pid}")
        bm_b.to_mesh(me_b)
        bm_b.free()
        bench = bpy.data.objects.new(f"Workbench_{pid}", me_b)
        bench.data.materials.append(bpy.data.materials["PAL_TimberLight"])
        bench.data.materials.append(bpy.data.materials["PAL_TimberDark"])
        bench.data.polygons.foreach_set("use_smooth", [False] * len(bench.data.polygons))
        bench.data.update()
        bench.location = Vector((wx, wy, ANCHOR.z))
        bench.rotation_euler = (0.0, 0.0, a + math.pi / 2.0)
        C.tag(bench, role="workbench", sectionId="projects", itemId=pid)
        col.objects.link(bench)

    bpy.ops.wm.save_mainfile()
    return {"collection": "ST3_Ghatta", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
