"""Phase 3: Station 6 — Summit Cairn, timber pole & waving multi-segment SummitFlag."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

ANCHOR = Vector((0.0, 7.2, 8.6))


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=10):
    existing = set(bm.faces)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth,
        matrix=Matrix.Translation(center_xyz),
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def build_cairn(col):
    bm = bmesh.new()
    # 0=StoneWarm, 1=StoneShade, 2=RockUnder, 3=Snow
    layers = [
        (1.38, 1.15, 0.36, 0.18, 2),
        (1.05, 0.85, 0.34, 0.50, 1),
        (0.76, 0.60, 0.30, 0.80, 0),
        (0.50, 0.34, 0.24, 1.05, 3),
    ]
    for r1, r2, h, z, m in layers:
        _cyl(bm, r1, r2, h, (0.0, 0.0, z), m, segs=7)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("SummitCairn")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("SummitCairn", me)
    for m in ("PAL_StoneWarm", "PAL_StoneShade", "PAL_RockUnder", "PAL_Snow"):
        ob.data.materials.append(bpy.data.materials[m])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    ob.location = ANCHOR
    C.tag(ob, role="station", sectionId="summit")
    col.objects.link(ob)


def build_pole(col):
    bm = bmesh.new()
    # 0=TimberDark, 1=Gold
    _cyl(bm, 0.11, 0.075, 4.6, (0.0, 0.0, 2.3), 0, segs=8)
    for rz in (1.4, 2.8, 4.15):
        _cyl(bm, 0.12, 0.12, 0.08, (0.0, 0.0, rz), 1, segs=8)
    _cyl(bm, 0.12, 0.02, 0.36, (0.0, 0.0, 4.78), 1, segs=8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("SummitPole")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("SummitPole", me)
    ob.data.materials.append(bpy.data.materials["PAL_TimberDark"])
    ob.data.materials.append(bpy.data.materials["PAL_Gold"])
    ob.location = ANCHOR + Vector((0.0, 0.0, 0.9))
    col.objects.link(ob)


def build_flag(col):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    segs_x = 8
    width = 2.05
    height = 1.12
    cols = []
    for i in range(segs_x + 1):
        t = i / segs_x
        x = t * width
        # Gentle baked wave so it looks alive even in still renders
        y = math.sin(t * math.pi * 2.2) * 0.14 * t
        taper = 1.0 - t * 0.18
        v_bot = bm.verts.new((x, y, -height * 0.5 * taper))
        v_top = bm.verts.new((x, y, height * 0.5 * taper))
        cols.append((v_bot, v_top, t))

    for i in range(segs_x):
        b0, t0, u0 = cols[i]
        b1, t1, u1 = cols[i + 1]
        f = bm.faces.new([b0, b1, t1, t0])
        for loop, uv in zip(f.loops, ((u0, 1.0), (u1, 1.0), (u1, 0.0), (u0, 0.0))):
            loop[uv_layer].uv = uv

    # Slight thickness for clean shadows
    ext = bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.04)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("SummitFlag")
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new("SummitFlag", me)
    C.assign_mat(ob, "PAL_FlagRed")
    ob.location = ANCHOR + Vector((0.08, 0.0, 4.78))
    C.tag(ob, role="flag", sectionId="summit", itemId="summit-flag", anim="sway")
    col.objects.link(ob)


def run():
    col = C.fresh_collection("ST6_Summit", parent=C.get_or_create_collection("03_Stations"))
    build_cairn(col)
    build_pole(col)
    build_flag(col)
    bpy.ops.wm.save_mainfile()
    return {"collection": "ST6_Summit", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
