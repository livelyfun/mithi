"""Phase 3: Station 5 — Hulak Ghar (Post Office, red Mailbox, ParcelCV & live-site NoticeBoard)."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

ANCHOR = Vector((-5.0, 6.8, 6.6))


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


def build_post_office(bm):
    # 0=Whitewash, 1=BrickRed, 2=TimberDark, 3=TimberLight, 4=StoneShade, 5=GLOW_Window, 6=GLOW_Lantern, 7=Gold
    _box(bm, (3.25, 2.75, 0.26), (0.0, 0.0, 0.13), 4, bevel_w=0.025)
    _box(bm, (2.85, 2.35, 1.15), (0.0, 0.1, 0.84), 1, bevel_w=0.025)
    _box(bm, (2.92, 2.42, 1.15), (0.0, 0.1, 1.98), 0, bevel_w=0.025)
    # Timber belt & corner posts
    _box(bm, (3.08, 2.58, 0.14), (0.0, 0.1, 1.42), 2, bevel_w=0.015)
    for sx in (-1.42, 1.42):
        for sy in (-1.08, 1.28):
            _box(bm, (0.15, 0.15, 2.34), (sx, sy, 1.42), 2, bevel_w=0.012)
    # Doorway + small overhang + lantern
    _box(bm, (0.86, 0.16, 1.42), (0.45, -1.12, 0.96), 2, bevel_w=0.015)
    _box(bm, (0.64, 0.12, 1.28), (0.45, -1.15, 0.94), 3, bevel_w=0.01)
    _box(bm, (1.45, 0.65, 0.10), (0.45, -1.40, 1.72), 2, rot_euler=(0.22, 0, 0), bevel_w=0.01)
    _cyl(bm, 0.09, 0.07, 0.18, (-0.15, -1.48, 1.50), 6, segs=8)
    # Glowing window
    _box(bm, (0.95, 0.18, 0.78), (-0.72, -1.12, 1.92), 2, bevel_w=0.012)
    _box(bm, (0.72, 0.12, 0.56), (-0.72, -1.16, 1.92), 5, bevel_w=0.005)
    # Hipped brick-tile roof
    ez, pz = 2.54, 3.72
    v0 = bm.verts.new((-1.95, -1.55, ez))
    v1 = bm.verts.new((1.95, -1.55, ez))
    v2 = bm.verts.new((1.95, 1.75, ez))
    v3 = bm.verts.new((-1.95, 1.75, ez))
    rl = bm.verts.new((-0.72, 0.1, pz))
    rr = bm.verts.new((0.72, 0.1, pz))
    for verts in ([v0, v1, rr, rl], [v2, v3, rl, rr], [v3, v0, rl], [v1, v2, rr], [v3, v2, v1, v0]):
        f = bm.faces.new(verts)
        f.material_index = 1
    _box(bm, (1.62, 0.16, 0.16), (0.0, 0.1, pz + 0.06), 2, bevel_w=0.015)
    _cyl(bm, 0.07, 0.02, 0.25, (-0.72, 0.1, pz + 0.24), 7, segs=8)
    _cyl(bm, 0.07, 0.02, 0.25, (0.72, 0.1, pz + 0.24), 7, segs=8)


def build_mailbox(bm):
    # Classic red arched pillar mailbox
    # 0=MailRed, 1=TimberDark, 2=Gold, 3=StoneShade
    _cyl(bm, 0.30, 0.30, 0.18, (0.0, 0.0, 0.09), 3, segs=12)
    _cyl(bm, 0.24, 0.24, 0.92, (0.0, 0.0, 0.64), 0, segs=12)
    _cyl(bm, 0.27, 0.27, 0.08, (0.0, 0.0, 1.12), 0, segs=12)
    existing = set(bm.faces)
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=0.26, matrix=Matrix.Translation((0.0, 0.0, 1.14)))
    for f in bm.faces:
        if f not in existing:
            f.material_index = 0
    # Mail slot
    _box(bm, (0.24, 0.06, 0.05), (0.0, -0.23, 0.92), 1, bevel_w=0.004)
    # Brass emblem plate
    _box(bm, (0.14, 0.04, 0.10), (0.0, -0.23, 0.72), 2, bevel_w=0.004)


def build_parcel_cv(bm):
    # Tied paper parcel with gold ribbon representing downloadable CV
    # 0=StoneWarm, 1=Gold, 2=BrickRed
    _box(bm, (0.52, 0.38, 0.26), (0.0, 0.0, 0.13), 0, bevel_w=0.015)
    _box(bm, (0.54, 0.06, 0.28), (0.0, 0.0, 0.13), 1, bevel_w=0.005)
    _box(bm, (0.06, 0.40, 0.28), (0.0, 0.0, 0.13), 1, bevel_w=0.005)
    _cyl(bm, 0.07, 0.07, 0.04, (0.0, 0.0, 0.28), 2, segs=8)


def build_notice_board(bm):
    # Wooden notice board with 4 colorful pinned live-site cards
    # 0=TimberDark, 1=TimberLight, 2=FlagBlue, 3=FlagGreen, 4=FlagYellow, 5=FlagRed, 6=BrickRed
    for sx in (-0.58, 0.58):
        _box(bm, (0.10, 0.10, 1.65), (sx, 0.0, 0.825), 0, bevel_w=0.01)
    _box(bm, (1.42, 0.32, 0.12), (0.0, 0.0, 1.66), 6, bevel_w=0.018)
    _box(bm, (1.14, 0.09, 0.96), (0.0, 0.0, 1.12), 1, bevel_w=0.012)
    cards = [
        (-0.27, 1.32, 2),
        (0.27, 1.32, 3),
        (-0.27, 0.92, 4),
        (0.27, 0.92, 5),
    ]
    for cx, cz, m_idx in cards:
        _box(bm, (0.42, 0.05, 0.28), (cx, -0.06, cz), m_idx, bevel_w=0.006)


def make_obj(name, mats, fn, col, loc, rot_z=0.0, **props):
    bm = bmesh.new()
    fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    for m in mats:
        ob.data.materials.append(bpy.data.materials[m])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    ob.location = loc
    ob.rotation_euler = (0.0, 0.0, rot_z)
    if props:
        C.tag(ob, **props)
    col.objects.link(ob)
    return ob


def run():
    col = C.fresh_collection("ST5_PostOffice", parent=C.get_or_create_collection("03_Stations"))

    make_obj(
        "PostOffice",
        ["PAL_Whitewash", "PAL_BrickRed", "PAL_TimberDark", "PAL_TimberLight",
         "PAL_StoneShade", "GLOW_Window", "GLOW_Lantern", "PAL_Gold"],
        build_post_office, col, ANCHOR + Vector((0.0, 0.2, 0.0)), rot_z=math.radians(-16.0),
        role="station", sectionId="contact",
    )

    # Mailbox clearly positioned south-west on the platform, away from Terrace_07!
    make_obj(
        "Mailbox",
        ["PAL_MailRed", "PAL_TimberDark", "PAL_Gold", "PAL_StoneShade"],
        build_mailbox, col, ANCHOR + Vector((-1.75, -1.65, 0.0)), rot_z=math.radians(-22.0),
        role="mailbox", sectionId="contact", itemId="mailbox",
    )

    make_obj(
        "ParcelCV",
        ["PAL_StoneWarm", "PAL_Gold", "PAL_BrickRed"],
        build_parcel_cv, col, ANCHOR + Vector((-0.85, -1.85, 0.0)), rot_z=math.radians(14.0),
        role="parcelCV", sectionId="contact", itemId="cv-parcel",
    )

    make_obj(
        "NoticeBoard",
        ["PAL_TimberDark", "PAL_TimberLight", "PAL_FlagBlue", "PAL_FlagGreen",
         "PAL_FlagYellow", "PAL_FlagRed", "PAL_BrickRed"],
        build_notice_board, col, ANCHOR + Vector((1.25, -1.85, 0.0)), rot_z=math.radians(-28.0),
        role="noticeBoard", sectionId="contact", itemId="notice-board",
    )

    bpy.ops.wm.save_mainfile()
    return {"collection": "ST5_PostOffice", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
