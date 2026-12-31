"""Phase 3: Station 4 — Whitewashed Stupa, gold harmika with eyes, 13-step spire, butter lamps & 6 Prayer Wheels."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

ANCHOR = Vector((-6.4, 1.0, 5.4))

SKILL_IDS = [
    "languages",
    "frontend",
    "backend",
    "data",
    "ai-rag",
    "devops-qa",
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


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=16, rot_euler=(0.0, 0.0, 0.0)):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth, matrix=mat,
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def build_stupa(bm):
    # 0=Whitewash, 1=StoneWarm, 2=StoneShade, 3=Gold, 4=BrickRed, 5=TimberDark, 6=GLOW_Lantern
    # 2-step mandala plinth
    _box(bm, (3.6, 3.6, 0.36), (0.0, 0.0, 0.18), 2, bevel_w=0.03)
    _box(bm, (3.15, 3.15, 0.42), (0.0, 0.0, 0.57), 1, bevel_w=0.03)
    _box(bm, (2.75, 2.75, 0.24), (0.0, 0.0, 0.90), 0, bevel_w=0.025)
    # Brick accent strip
    _box(bm, (2.82, 2.82, 0.10), (0.0, 0.0, 1.04), 4, bevel_w=0.015)

    # Smooth whitewashed stupa dome
    existing = set(bm.faces)
    res = bmesh.ops.create_uvsphere(
        bm, u_segments=22, v_segments=12, radius=1.42,
        matrix=Matrix.Translation((0.0, 0.0, 1.88)) @ Matrix.Diagonal((1.0, 1.0, 0.82, 1.0)),
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = 0
            f.smooth = True

    # Gold harmika block
    _box(bm, (0.98, 0.98, 0.62), (0.0, 0.0, 3.24), 3, bevel_w=0.025)
    # Painted Buddha eye plates (dark timber) on all 4 faces of the harmika
    for rot_z in (0.0, math.pi / 2, math.pi, 3 * math.pi / 2):
        rot = Matrix.Rotation(rot_z, 4, "Z")
        for ex in (-0.20, 0.20):
            p = rot @ Vector((ex, -0.50, 3.28))
            _box(bm, (0.20, 0.04, 0.08), p, 5, rot_euler=(0, 0, rot_z), bevel_w=0.004)
        p_nose = rot @ Vector((0.0, -0.50, 3.14))
        _box(bm, (0.07, 0.04, 0.16), p_nose, 5, rot_euler=(0, 0, rot_z), bevel_w=0.004)

    # 13-step tapered gold spire (bhis)
    for i in range(13):
        t = i / 12.0
        z = 3.66 + i * 0.135
        r = 0.50 * (1.0 - t * 0.72)
        _cyl(bm, r, r * 0.90, 0.105, (0.0, 0.0, z), 3, segs=12)

    # Umbrella canopy & finial
    _cyl(bm, 0.24, 0.05, 0.16, (0.0, 0.0, 5.42), 3, segs=12)
    _cyl(bm, 0.06, 0.01, 0.34, (0.0, 0.0, 5.66), 3, segs=8)

    # 6 small glowing butter lamps around the base plinth
    for i in range(6):
        a = math.radians(-150 + i * 36)
        lx = math.cos(a) * 1.98
        ly = math.sin(a) * 1.98
        _cyl(bm, 0.09, 0.06, 0.08, (lx, ly, 0.08), 3, segs=8)
        _cyl(bm, 0.045, 0.01, 0.11, (lx, ly, 0.17), 6, segs=6)


def build_prayer_wheel(bm):
    # Origin at ground center; drum spins around Z (or local Y in glTF = vertical)
    # 0=Gold, 1=BrickRed, 2=TimberDark
    _cyl(bm, 0.28, 0.28, 0.68, (0.0, 0.0, 0.86), 0, segs=12)
    # Red mantle band around middle
    _cyl(bm, 0.295, 0.295, 0.30, (0.0, 0.0, 0.86), 1, segs=12)
    # Decorative gold top & bottom caps
    _cyl(bm, 0.32, 0.32, 0.08, (0.0, 0.0, 1.22), 0, segs=12)
    _cyl(bm, 0.32, 0.32, 0.08, (0.0, 0.0, 0.50), 0, segs=12)
    _cyl(bm, 0.09, 0.02, 0.18, (0.0, 0.0, 1.35), 0, segs=8)
    # Central spindle post
    _cyl(bm, 0.06, 0.06, 0.52, (0.0, 0.0, 0.26), 2, segs=8)


def run():
    col = C.fresh_collection("ST4_Stupa", parent=C.get_or_create_collection("03_Stations"))

    bm = bmesh.new()
    build_stupa(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Stupa")
    bm.to_mesh(me)
    bm.free()
    stupa = bpy.data.objects.new("Stupa", me)
    for m in ("PAL_Whitewash", "PAL_StoneWarm", "PAL_StoneShade", "PAL_Gold", "PAL_BrickRed", "PAL_TimberDark", "GLOW_Lantern"):
        stupa.data.materials.append(bpy.data.materials[m])
    stupa.location = ANCHOR
    C.tag(stupa, role="station", sectionId="skills")
    col.objects.link(stupa)

    # 6 Prayer Wheels around the south-facing rim of Platform_ST4_Stupa (r=4.05)
    for i, sid in enumerate(SKILL_IDS):
        a = math.radians(-155.0 + i * 31.0)
        wx = ANCHOR.x + math.cos(a) * 3.05
        wy = ANCHOR.y + math.sin(a) * 3.05
        bm_w = bmesh.new()
        build_prayer_wheel(bm_w)
        bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
        me_w = bpy.data.meshes.new(f"PrayerWheel_{sid}")
        bm_w.to_mesh(me_w)
        bm_w.free()
        wheel = bpy.data.objects.new(f"PrayerWheel_{sid}", me_w)
        for m in ("PAL_Gold", "PAL_BrickRed", "PAL_TimberDark"):
            wheel.data.materials.append(bpy.data.materials[m])
        wheel.data.polygons.foreach_set("use_smooth", [False] * len(wheel.data.polygons))
        wheel.data.update()
        wheel.location = Vector((wx, wy, ANCHOR.z))
        C.tag(wheel, role="prayerWheel", sectionId="skills", itemId=sid, anim="spinY")
        col.objects.link(wheel)

    bpy.ops.wm.save_mainfile()
    return {"collection": "ST4_Stupa", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
