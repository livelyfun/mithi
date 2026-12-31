"""Phase 3: Station 2 — Three stepped whitewashed Milestone Chortens (Journey)."""

import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

CHORTENS = [
    ("schooling", Vector((7.0, -3.2, 1.8)), 0.0),
    ("bit-degree", Vector((7.9, -1.1, 1.8)), -0.18),
    ("how-i-work", Vector((8.1, 1.0, 1.8)), -0.35),
]


def _box(bm, sx, sy, sz, cz, mat_idx, bevel_w=0.025):
    existing = set(bm.faces)
    res = bmesh.ops.create_cube(
        bm, size=1.0,
        matrix=Matrix.Translation((0, 0, cz)) @ Matrix.Diagonal((sx, sy, sz, 1.0)),
    )
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def _cyl(bm, r1, r2, depth, cz, mat_idx, segs=12):
    existing = set(bm.faces)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth,
        matrix=Matrix.Translation((0, 0, cz)),
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def build_chorten(name, loc, rot_z, item_id, col):
    bm = bmesh.new()
    # 0=StoneWarm, 1=StoneShade, 2=Whitewash, 3=Gold, 4=BrickRed
    _box(bm, 1.28, 1.28, 0.24, 0.12, 1, 0.025)
    _box(bm, 1.06, 1.06, 0.26, 0.37, 0, 0.025)
    _box(bm, 0.88, 0.88, 0.42, 0.71, 2, 0.025)
    # Red decorative band
    _box(bm, 0.92, 0.92, 0.10, 0.94, 4, 0.015)
    # Whitewashed dome (vase)
    _cyl(bm, 0.44, 0.36, 0.56, 1.27, 2, segs=12)
    _cyl(bm, 0.36, 0.20, 0.16, 1.63, 2, segs=12)
    # Gold harmika + 4-ring spire + finial
    _box(bm, 0.42, 0.42, 0.24, 1.81, 3, 0.018)
    for i in range(4):
        z = 2.00 + i * 0.13
        r = 0.20 - i * 0.036
        _cyl(bm, r, r * 0.82, 0.11, z, 3, segs=10)
    _cyl(bm, 0.07, 0.01, 0.28, 2.58, 3, segs=8)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    for m in ("PAL_StoneWarm", "PAL_StoneShade", "PAL_Whitewash", "PAL_Gold", "PAL_BrickRed"):
        ob.data.materials.append(bpy.data.materials[m])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    ob.location = loc
    ob.rotation_euler = (0.0, 0.0, rot_z)
    C.tag(ob, role="chorten", sectionId="journey", itemId=item_id)
    col.objects.link(ob)
    return ob


def run():
    col = C.fresh_collection("ST2_Chortens", parent=C.get_or_create_collection("03_Stations"))
    for jid, loc, rz in CHORTENS:
        build_chorten(f"Chorten_{jid}", loc, rz, jid, col)
    bpy.ops.wm.save_mainfile()
    return {"collection": "ST2_Chortens", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
