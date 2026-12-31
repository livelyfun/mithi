"""Phase 3: Station 1 — Chiya Pasal (Newari-style Tea House, MenuBoard, benches, brass Kettle)."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

ANCHOR = Vector((0.2, -7.8, 1.2))


def add_box(bm, size_xyz, center_xyz, mat_idx, rot_z=0.0, bevel_w=0.025):
    mat = Matrix.Translation(center_xyz) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((*size_xyz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
        verts = {v for e in edges for v in e.verts}
        for f in bm.faces:
            if any(v in verts for v in f.verts) and f.material_index == 0 and mat_idx != 0:
                f.material_index = mat_idx
    for f in bm.faces:
        if f.calc_center_median() and all(v in res["verts"] for v in f.verts):
            f.material_index = mat_idx
    return res["verts"]


def build_mesh_obj(name, mat_names, builder_fn, col, location=(0, 0, 0), rot_z=0.0, **props):
    bm = bmesh.new()
    builder_fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    for mn in mat_names:
        ob.data.materials.append(bpy.data.materials[mn])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    ob.location = Vector(location)
    ob.rotation_euler = (0.0, 0.0, rot_z)
    col.objects.link(ob)
    if props:
        C.tag(ob, **props)
    return ob


def box_mat(bm, size_xyz, center_xyz, mat_idx, rot_euler=(0.0, 0.0, 0.0), bevel_w=0.02):
    rot = Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    mat = Matrix.Translation(center_xyz) @ rot @ Matrix.Diagonal((*size_xyz, 1.0))
    existing_faces = set(bm.faces)
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        if f not in existing_faces:
            f.material_index = mat_idx


def cyl_mat(bm, radius1, radius2, depth, center_xyz, mat_idx, segs=12, rot_euler=(0.0, 0.0, 0.0)):
    rot = Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    mat = Matrix.Translation(center_xyz) @ rot
    existing_faces = set(bm.faces)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius1, radius2=radius2, depth=depth, matrix=mat,
    )
    for f in bm.faces:
        if f not in existing_faces:
            f.material_index = mat_idx


def build_teahouse(bm):
    # Materials:
    # 0=BrickRed, 1=Whitewash, 2=TimberDark, 3=TimberLight,
    # 4=StoneWarm, 5=StoneShade, 6=GLOW_Window, 7=GLOW_Lantern, 8=Gold

    # Stone plinth
    box_mat(bm, (4.9, 3.8, 0.32), (0.0, -0.25, 0.16), 5, bevel_w=0.03)
    box_mat(bm, (4.6, 3.5, 0.16), (0.0, -0.25, 0.36), 4, bevel_w=0.02)

    # Ground floor (Newari brick)
    box_mat(bm, (4.1, 2.7, 2.05), (0.0, 0.15, 1.44), 0, bevel_w=0.02)

    # Corner dark timber posts
    for sx in (-2.02, 2.02):
        for sy in (-1.18, 1.48):
            box_mat(bm, (0.18, 0.18, 2.15), (sx, sy, 1.48), 2, bevel_w=0.015)

    # Front porch roof overhang + 3 timber columns
    box_mat(bm, (4.5, 1.25, 0.14), (0.0, -1.65, 2.15), 2, rot_euler=(0.24, 0.0, 0.0), bevel_w=0.015)
    for px in (-1.85, 0.0, 1.85):
        box_mat(bm, (0.16, 0.16, 1.72), (px, -2.05, 1.26), 2, bevel_w=0.015)

    # Porch hanging lanterns (GLOW_Lantern)
    for lx in (-1.1, 1.1):
        cyl_mat(bm, 0.02, 0.02, 0.25, (lx, -1.9, 1.98), 2, segs=6)
        cyl_mat(bm, 0.11, 0.08, 0.22, (lx, -1.9, 1.76), 7, segs=8)
        cyl_mat(bm, 0.13, 0.04, 0.08, (lx, -1.9, 1.89), 8, segs=8)

    # Front doorway
    box_mat(bm, (0.95, 0.16, 1.52), (0.65, -1.22, 1.18), 2, bevel_w=0.015)
    box_mat(bm, (0.72, 0.12, 1.38), (0.65, -1.24, 1.15), 3, bevel_w=0.01)

    # Glowing ground window with Newari carved timber lattice frame
    box_mat(bm, (1.35, 0.2, 0.96), (-0.9, -1.22, 1.45), 2, bevel_w=0.015)
    box_mat(bm, (1.06, 0.12, 0.72), (-0.9, -1.26, 1.45), 6, bevel_w=0.005)
    box_mat(bm, (0.06, 0.16, 0.76), (-0.9, -1.28, 1.45), 2, bevel_w=0.005)
    box_mat(bm, (1.12, 0.16, 0.06), (-0.9, -1.28, 1.45), 2, bevel_w=0.005)
    # Side window
    box_mat(bm, (0.18, 0.96, 0.85), (2.06, 0.2, 1.48), 2, bevel_w=0.012)
    box_mat(bm, (0.12, 0.72, 0.62), (2.09, 0.2, 1.48), 6, bevel_w=0.005)

    # Timber floor divider belt
    box_mat(bm, (4.42, 3.02, 0.18), (0.0, 0.15, 2.52), 2, bevel_w=0.02)

    # Second storey (whitewash)
    box_mat(bm, (4.22, 2.82, 1.42), (0.0, 0.15, 3.32), 1, bevel_w=0.025)
    for sx in (-2.08, 2.08):
        for sy in (-1.24, 1.54):
            box_mat(bm, (0.16, 0.16, 1.48), (sx, sy, 3.32), 2, bevel_w=0.012)

    # Upper carved windows (front pair, glowing)
    for wx in (-1.0, 1.0):
        box_mat(bm, (1.05, 0.2, 0.86), (wx, -1.28, 3.35), 2, bevel_w=0.015)
        box_mat(bm, (0.78, 0.12, 0.62), (wx, -1.32, 3.35), 6, bevel_w=0.005)
        box_mat(bm, (0.06, 0.16, 0.66), (wx, -1.34, 3.35), 2, bevel_w=0.005)
        box_mat(bm, (1.22, 0.26, 0.1), (wx, -1.32, 2.9), 2, bevel_w=0.01)

    # Overhanging hipped tile roof (built as flared 4-sided pyramid + timber ridge)
    eave_z = 4.02
    peak_z = 5.55
    v_bl = bm.verts.new((-2.85, -1.95, eave_z))
    v_br = bm.verts.new((2.85, -1.95, eave_z))
    v_tr = bm.verts.new((2.85, 2.25, eave_z))
    v_tl = bm.verts.new((-2.85, 2.25, eave_z))
    v_rl = bm.verts.new((-1.15, 0.15, peak_z))
    v_rr = bm.verts.new((1.15, 0.15, peak_z))

    roof_faces = [
        bm.faces.new([v_bl, v_br, v_rr, v_rl]),
        bm.faces.new([v_tr, v_tl, v_rl, v_rr]),
        bm.faces.new([v_tl, v_bl, v_rl]),
        bm.faces.new([v_br, v_tr, v_rr]),
        bm.faces.new([v_tl, v_tr, v_br, v_bl]),
    ]
    for f in roof_faces:
        f.material_index = 2
    # Ridge cap beam + gold finials
    box_mat(bm, (2.42, 0.2, 0.22), (0.0, 0.15, peak_z + 0.08), 0, bevel_w=0.02)
    for fx in (-1.15, 1.15):
        cyl_mat(bm, 0.09, 0.02, 0.34, (fx, 0.15, peak_z + 0.32), 8, segs=8)

    # Small brick chimney
    box_mat(bm, (0.52, 0.52, 1.1), (1.35, 0.95, 5.15), 0, bevel_w=0.02)
    box_mat(bm, (0.64, 0.64, 0.14), (1.35, 0.95, 5.72), 5, bevel_w=0.015)

    # Front porch benches & low tea table
    box_mat(bm, (1.35, 0.42, 0.1), (-1.1, -1.62, 0.72), 3, bevel_w=0.015)
    for lx in (-1.62, -0.58):
        box_mat(bm, (0.1, 0.34, 0.32), (lx, -1.62, 0.52), 2, bevel_w=0.01)
    box_mat(bm, (0.85, 0.58, 0.08), (-1.1, -2.18, 0.68), 3, bevel_w=0.015)
    for lx in (-1.42, -0.78):
        box_mat(bm, (0.08, 0.42, 0.28), (lx, -2.18, 0.52), 2, bevel_w=0.01)


def build_kettle(bm):
    # Brass kettle sitting on the low porch table
    cyl_mat(bm, 0.17, 0.12, 0.24, (0.0, 0.0, 0.12), 0, segs=12)
    cyl_mat(bm, 0.08, 0.03, 0.08, (0.0, 0.0, 0.27), 0, segs=10)
    # Spout
    cyl_mat(bm, 0.04, 0.025, 0.18, (0.18, 0.0, 0.18), 0, segs=8, rot_euler=(0.0, 0.95, 0.0))
    # Handle arch
    box_mat(bm, (0.28, 0.04, 0.04), (0.0, 0.0, 0.36), 1, bevel_w=0.008)
    for sx in (-0.13, 0.13):
        box_mat(bm, (0.04, 0.04, 0.18), (sx, 0.0, 0.27), 1, bevel_w=0.008)


def build_menu_board(bm):
    # Standing wooden menu board for the 4 Services
    # 0=TimberDark, 1=TimberLight, 2=Whitewash, 3=BrickRed, 4=Gold
    for sx in (-0.56, 0.56):
        box_mat(bm, (0.11, 0.11, 1.82), (sx, 0.0, 0.91), 0, bevel_w=0.012)
        box_mat(bm, (0.18, 0.52, 0.1), (sx, 0.0, 0.05), 0, bevel_w=0.012)
    # Top little gable cap
    box_mat(bm, (1.42, 0.36, 0.14), (0.0, 0.0, 1.85), 3, bevel_w=0.02)
    # Board backing
    box_mat(bm, (1.12, 0.1, 1.18), (0.0, 0.0, 1.18), 1, bevel_w=0.015)
    # 4 horizontal whitewashed service slats
    for i in range(4):
        sz = 1.52 - i * 0.24
        box_mat(bm, (0.94, 0.06, 0.16), (0.0, -0.07, sz), 2, bevel_w=0.008)
        box_mat(bm, (0.08, 0.07, 0.08), (-0.36, -0.08, sz), 4, bevel_w=0.005)


def run():
    col = C.fresh_collection("ST1_TeaHouse", parent=C.get_or_create_collection("03_Stations"))

    teahouse_mats = [
        "PAL_BrickRed", "PAL_Whitewash", "PAL_TimberDark", "PAL_TimberLight",
        "PAL_StoneWarm", "PAL_StoneShade", "GLOW_Window", "GLOW_Lantern", "PAL_Gold",
    ]
    build_mesh_obj(
        "TeaHouse", teahouse_mats, build_teahouse, col,
        location=ANCHOR, rot_z=math.radians(8.0),
        role="station", sectionId="about",
    )

    # Brass kettle on the front tea table + steam emitter empty
    kettle_pos = ANCHOR + Vector((-1.1, -2.18, 0.72))
    build_mesh_obj(
        "Kettle", ["PAL_Gold", "PAL_TimberDark"], build_kettle, col,
        location=kettle_pos,
    )
    C.add_empty(
        "SteamEmitter", kettle_pos + Vector((0.18, 0.0, 0.30)), col,
        display_type="SPHERE", size=0.14, role="emitter", sectionId="about",
    )

    # Standing MenuBoard to the right of the tea house (clear of the wall)
    build_mesh_obj(
        "MenuBoard",
        ["PAL_TimberDark", "PAL_TimberLight", "PAL_Whitewash", "PAL_BrickRed", "PAL_Gold"],
        build_menu_board, col,
        location=ANCHOR + Vector((3.2, -1.0, 0.0)), rot_z=math.radians(-18.0),
        role="menuBoard", sectionId="services", itemId="menu-board",
    )

    bpy.ops.wm.save_mainfile()
    return {"collection": "ST1_TeaHouse", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
