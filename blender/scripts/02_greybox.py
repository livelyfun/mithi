"""Phase 1: Greybox floating island, 9 terraces, backdrop peaks, 6 stations, path, stream, and camera rig."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, noise

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


# ---- Shared coordinate anchors (also used by later station/camera scripts) ----
STATION_ANCHORS = {
    "ST1_TeaHouse": Vector((0.2, -7.8, 1.2)),
    "ST2_Chorten_1": Vector((7.0, -3.2, 1.8)),
    "ST2_Chorten_2": Vector((7.9, -1.1, 1.8)),
    "ST2_Chorten_3": Vector((8.1, 1.0, 1.8)),
    "ST3_Ghatta": Vector((6.6, 4.8, 3.0)),
    "ST4_Stupa": Vector((-6.4, 1.0, 5.4)),
    "ST5_PostOffice": Vector((-4.6, 6.8, 6.6)),
    "ST6_Summit": Vector((0.0, 7.2, 8.6)),
}

PROJECT_IDS = [
    "release-guardian",
    "stockpilot",
    "mpm-services",
    "water-factory-erp",
    "ai-reel-studio",
    "stockmatrix",
    "nepal-clients",
]

SKILL_IDS = [
    "languages",
    "frontend",
    "backend",
    "data",
    "ai-rag",
    "devops-qa",
]


def make_box(name, size_xyz, location, col, mat_name, rot_z=0.0, **props):
    sx, sy, sz = size_xyz
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(location[0], location[1], location[2]))
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (sx, sy, sz)
    ob.rotation_euler = (0.0, 0.0, rot_z)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    C.assign_mat(ob, mat_name)
    C.link_only_to(ob, col)
    if props:
        C.tag(ob, **props)
    return ob


def make_cyl(name, radius, depth, location, col, mat_name, verts=16, rot_euler=(0.0, 0.0, 0.0), **props):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=location)
    ob = bpy.context.active_object
    ob.name = name
    ob.rotation_euler = rot_euler
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    C.assign_mat(ob, mat_name)
    C.link_only_to(ob, col)
    if props:
        C.tag(ob, **props)
    return ob


def make_cone(name, r1, r2, depth, location, col, mat_name, verts=16, **props):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=location)
    ob = bpy.context.active_object
    ob.name = name
    C.assign_mat(ob, mat_name)
    C.link_only_to(ob, col)
    if props:
        C.tag(ob, **props)
    return ob


def make_terrace_ring(name, center_xy, radius, z_bottom, z_top, segs, wobble, seed, col, mat_top, mat_side):
    bm = bmesh.new()
    cx, cy = center_xy
    top_verts = []
    bot_verts = []
    for i in range(segs):
        a = (i / segs) * math.tau
        n = noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, seed * 0.73)))
        r = radius + n * wobble
        x = cx + math.cos(a) * r
        y = cy + math.sin(a) * r
        top_verts.append(bm.verts.new((x, y, z_top)))
        bot_verts.append(bm.verts.new((x, y, z_bottom)))

    f_top = bm.faces.new(top_verts)
    f_top.material_index = 0
    f_bot = bm.faces.new(list(reversed(bot_verts)))
    f_bot.material_index = 1

    for i in range(segs):
        j = (i + 1) % segs
        f_side = bm.faces.new([bot_verts[i], bot_verts[j], top_verts[j], top_verts[i]])
        f_side.material_index = 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(bpy.data.materials[mat_top])
    ob.data.materials.append(bpy.data.materials[mat_side])
    col.objects.link(ob)
    return ob


def build_island(col):
    # 9 stepped terrace rings rising toward the north peak
    terraces = [
        # (cx, cy, radius, z0, z1, top_mat, side_mat)
        (0.0, 0.0, 13.8, 0.0, 0.6, "PAL_TerraceGreen", "PAL_Soil"),
        (0.0, 0.8, 12.2, 0.6, 1.2, "PAL_TerraceGreen", "PAL_Soil"),
        (0.0, 2.2, 10.6, 1.2, 1.8, "PAL_GrassLight", "PAL_Soil"),
        (0.0, 3.4, 9.2, 1.8, 2.4, "PAL_TerraceGreen", "PAL_StoneShade"),
        (-0.3, 4.4, 7.9, 2.4, 3.0, "PAL_GrassLight", "PAL_StoneShade"),
        (-0.4, 5.2, 6.7, 3.0, 3.6, "PAL_TerraceGreen", "PAL_Soil"),
        (-0.4, 5.8, 5.6, 3.6, 4.8, "PAL_GrassLight", "PAL_StoneShade"),
        (0.0, 6.5, 4.5, 4.8, 6.6, "PAL_StoneWarm", "PAL_RockUnder"),
        (0.0, 7.2, 3.2, 6.6, 8.6, "PAL_Snow", "PAL_RockUnder"),
    ]
    for idx, (cx, cy, r, z0, z1, m_top, m_side) in enumerate(terraces):
        make_terrace_ring(
            f"Terrace_{idx:02d}", (cx, cy), r, z0, z1,
            segs=48, wobble=0.38, seed=idx + 1, col=col,
            mat_top=m_top, mat_side=m_side,
        )

    # Dedicated flat station platforms with retaining walls
    make_cyl("Platform_ST3_Ghatta", 3.9, 2.4, (6.6, 4.8, 1.8), col, "PAL_StoneShade", verts=20)
    make_cyl("Platform_ST3_Top", 4.05, 0.25, (6.6, 4.8, 2.88), col, "PAL_StoneWarm", verts=20)
    make_cyl("Platform_ST4_Stupa", 3.8, 4.2, (-6.4, 1.0, 3.3), col, "PAL_StoneShade", verts=24)
    make_cyl("Platform_ST4_Top", 3.95, 0.25, (-6.4, 1.0, 5.28), col, "PAL_StoneWarm", verts=24)
    make_cyl("Platform_ST5_PostOffice", 2.9, 4.2, (-4.6, 6.8, 4.5), col, "PAL_StoneShade", verts=18)
    make_cyl("Platform_ST5_Top", 3.05, 0.25, (-4.6, 6.8, 6.48), col, "PAL_StoneWarm", verts=18)

    # Floating rocky underside cone (inverted, craggy low-poly)
    bm = bmesh.new()
    rings = 5
    segs = 28
    ring_verts = []
    for r_idx in range(rings):
        t = r_idx / (rings - 1)  # 0 at top, 1 near bottom tip
        z = -t * 7.8
        rad = 13.8 * (1.0 - t * 0.72)
        row = []
        for s in range(segs):
            a = (s / segs) * math.tau
            n = noise.noise(Vector((math.cos(a) * 1.9, math.sin(a) * 1.9, t * 2.5 + 10.0)))
            rr = max(0.8, rad + n * (1.2 + t * 0.8))
            zz = z + n * (0.6 if r_idx > 0 else 0.0)
            row.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr + 0.2, zz)))
        ring_verts.append(row)

    tip = bm.verts.new((0.2, 0.6, -9.8))
    bm.faces.new(ring_verts[0])
    for r_idx in range(rings - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new([
                ring_verts[r_idx][s],
                ring_verts[r_idx + 1][s],
                ring_verts[r_idx + 1][ns],
                ring_verts[r_idx][ns],
            ])
    for s in range(segs):
        ns = (s + 1) % segs
        bm.faces.new([ring_verts[-1][s], tip, ring_verts[-1][ns]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Terrain_Underside")
    bm.to_mesh(me)
    bm.free()
    under = bpy.data.objects.new("Terrain_Underside", me)
    C.assign_mat(under, "PAL_RockUnder")
    col.objects.link(under)

    # Winding stone path guide curve (South -> East -> West -> Summit)
    path_pts = [
        (-1.0, -10.8, 1.25),
        (0.2, -8.2, 1.28),
        (3.8, -6.2, 1.55),
        (7.0, -3.2, 1.88),
        (8.1, 0.8, 1.88),
        (7.2, 4.4, 3.08),
        (2.8, 4.0, 3.1),
        (-2.0, 2.2, 3.7),
        (-6.2, 1.0, 5.48),
        (-5.2, 4.6, 6.0),
        (-4.5, 6.7, 6.68),
        (-1.8, 7.2, 7.6),
        (0.0, 7.2, 8.68),
    ]
    curve_data = bpy.data.curves.new("Path_Guide", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.08
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(path_pts) - 1)
    for i, (x, y, z) in enumerate(path_pts):
        spline.points[i].co = (x, y, z, 1.0)
    spline.use_endpoint_u = True
    path_ob = bpy.data.objects.new("Path_Guide", curve_data)
    C.assign_mat(path_ob, "PAL_StoneWarm")
    col.objects.link(path_ob)

    # Rough stream ribbon + waterfall off the east edge
    stream_pts = [
        (1.6, 6.8, 8.5),
        (3.5, 6.2, 6.6),
        (5.5, 5.8, 4.8),
        (7.8, 5.2, 3.05),
        (9.8, 4.6, 2.5),
        (11.6, 4.2, 1.8),
        (13.2, 4.0, 0.6),
        (13.8, 3.9, -2.5),
        (14.1, 3.8, -6.5),
    ]
    sc = bpy.data.curves.new("Stream_Greybox", type="CURVE")
    sc.dimensions = "3D"
    sc.extrude = 0.48
    sc.bevel_depth = 0.05
    ss = sc.splines.new("POLY")
    ss.points.add(len(stream_pts) - 1)
    for i, (x, y, z) in enumerate(stream_pts):
        ss.points[i].co = (x, y, z, 1.0)
    stream_ob = bpy.data.objects.new("Stream_Greybox", sc)
    C.assign_mat(stream_ob, "PAL_Water")
    col.objects.link(stream_ob)


def build_backdrop(col):
    # Distant Kanchenjunga silhouette (~145 m north, wide low-poly mountain massif)
    peaks = [
        ("Mtn_Kanchenjunga", (0.0, 152.0, -24.0), 68.0, 74.0, "PAL_Snow", "PAL_RockDark"),
        ("Mtn_RidgeLeft", (-68.0, 146.0, -28.0), 58.0, 56.0, "PAL_SnowShade", "PAL_RockUnder"),
        ("Mtn_RidgeRight", (70.0, 148.0, -28.0), 60.0, 58.0, "PAL_SnowShade", "PAL_RockUnder"),
    ]
    for name, loc, rad, height, top_mat, base_mat in peaks:
        # Wide base rock mass dipping cleanly below horizon
        make_cone(f"{name}_Base", rad, rad * 0.34, height * 0.65,
                  (loc[0], loc[1], loc[2] + height * 0.325), col, base_mat, verts=9)
        # Snow cap seamlessly overlapping upper slope
        make_cone(name, rad * 0.39, 0.7, height * 0.44,
                  (loc[0], loc[1], loc[2] + height * 0.78), col, top_mat, verts=9)


def build_stations():
    # ST1: Tea House (About + Services)
    st1 = C.get_or_create_collection("ST1_TeaHouse")
    p1 = STATION_ANCHORS["ST1_TeaHouse"]
    make_box("TeaHouse_Body", (4.2, 2.8, 2.6), (p1.x, p1.y, p1.z + 1.3), st1, "PAL_BrickRed",
             role="station", sectionId="about")
    make_box("TeaHouse_Upper", (4.4, 3.0, 1.5), (p1.x, p1.y, p1.z + 3.2), st1, "PAL_Whitewash")
    make_cone("TeaHouse_Roof", 3.4, 0.2, 1.6, (p1.x, p1.y, p1.z + 4.7), st1, "PAL_TimberDark", verts=4)
    bpy.data.objects["TeaHouse_Roof"].rotation_euler = (0.0, 0.0, math.pi / 4.0)
    make_box("TeaHouse_WindowGlow", (1.2, 0.15, 0.9), (p1.x - 0.8, p1.y - 1.45, p1.z + 1.5), st1, "GLOW_Window")
    make_box("MenuBoard", (1.3, 0.18, 1.6), (p1.x + 2.95, p1.y - 1.15, p1.z + 0.8), st1, "PAL_TimberLight",
             role="menuBoard", sectionId="services", itemId="menu-board")

    # ST2: Milestone Chortens (Journey)
    st2 = C.get_or_create_collection("ST2_Chortens")
    journey_ids = ["schooling", "bit-degree", "how-i-work"]
    for i, jid in enumerate(journey_ids):
        p = STATION_ANCHORS[f"ST2_Chorten_{i+1}"]
        make_box(f"Chorten_{jid}", (1.1, 1.1, 1.0), (p.x, p.y, p.z + 0.5), st2, "PAL_StoneWarm",
                 role="chorten", sectionId="journey", itemId=jid)
        make_cyl(f"ChortenTop_{jid}", 0.42, 0.7, (p.x, p.y, p.z + 1.35), st2, "PAL_Whitewash", verts=12)
        make_cone(f"ChortenSpire_{jid}", 0.22, 0.02, 0.65, (p.x, p.y, p.z + 2.0), st2, "PAL_Gold", verts=8)

    # ST3: Ghatta Workshop (Projects x7 + WaterWheel)
    st3 = C.get_or_create_collection("ST3_Ghatta")
    p3 = STATION_ANCHORS["ST3_Ghatta"]
    make_box("Ghatta_MillHouse", (3.2, 2.8, 2.8), (p3.x - 0.4, p3.y + 0.9, p3.z + 1.4), st3, "PAL_StoneWarm",
             role="station", sectionId="projects")
    make_cone("Ghatta_Roof", 2.8, 0.2, 1.5, (p3.x - 0.4, p3.y + 0.9, p3.z + 3.5), st3, "PAL_BrickRed", verts=4)
    bpy.data.objects["Ghatta_Roof"].rotation_euler = (0.0, 0.0, math.pi / 4.0)
    make_cyl("WaterWheel", 1.35, 0.55, (p3.x + 1.9, p3.y + 0.8, p3.z + 0.6), st3, "PAL_TimberLight",
             verts=16, rot_euler=(0.0, math.pi / 2.0, 0.0), role="wheel", sectionId="projects", anim="spinX")
    # 7 workbenches arranged in an arc facing south-west toward the camera
    for i, pid in enumerate(PROJECT_IDS):
        a = math.radians(-165 + i * 28)
        wx = p3.x + math.cos(a) * 2.75
        wy = p3.y + math.sin(a) * 2.75
        make_box(f"Workbench_{pid}", (0.85, 0.55, 0.72), (wx, wy, p3.z + 0.36), st3, "PAL_TimberLight",
                 rot_z=a + math.pi / 2.0, role="workbench", sectionId="projects", itemId=pid)
        make_box(f"PropStub_{pid}", (0.38, 0.38, 0.42), (wx, wy, p3.z + 0.93), st3, "PAL_Gold" if i % 2 == 0 else "PAL_FlagBlue")

    # ST4: Stupa Courtyard (Skills x6)
    st4 = C.get_or_create_collection("ST4_Stupa")
    p4 = STATION_ANCHORS["ST4_Stupa"]
    make_box("Stupa_Base", (3.2, 3.2, 1.1), (p4.x, p4.y, p4.z + 0.55), st4, "PAL_Whitewash",
             role="station", sectionId="skills")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1.45,
                                         location=(p4.x, p4.y, p4.z + 1.85))
    dome = bpy.context.active_object
    dome.name = "Stupa_Dome"
    dome.scale = (1.0, 1.0, 0.85)
    bpy.ops.object.transform_apply(scale=True)
    C.assign_mat(dome, "PAL_Whitewash")
    C.link_only_to(dome, st4)
    make_box("Stupa_Harmika", (0.95, 0.95, 0.65), (p4.x, p4.y, p4.z + 3.25), st4, "PAL_Gold")
    make_cone("Stupa_Spire", 0.52, 0.06, 2.1, (p4.x, p4.y, p4.z + 4.55), st4, "PAL_Gold", verts=12)

    # 6 Prayer Wheels around the south-east front rim of the stupa courtyard
    for i, sid in enumerate(SKILL_IDS):
        a = math.radians(-145 + i * 32)
        wx = p4.x + math.cos(a) * 2.85
        wy = p4.y + math.sin(a) * 2.85
        make_cyl(f"PrayerWheel_{sid}", 0.28, 0.78, (wx, wy, p4.z + 0.85), st4, "PAL_Gold",
                 verts=12, role="prayerWheel", sectionId="skills", itemId=sid, anim="spinY")
        make_cyl(f"PrayerWheelPost_{sid}", 0.08, 0.55, (wx, wy, p4.z + 0.27), st4, "PAL_TimberDark", verts=8)

    # ST5: Post Office (Contact + CV)
    st5 = C.get_or_create_collection("ST5_PostOffice")
    p5 = STATION_ANCHORS["ST5_PostOffice"]
    make_box("PostOffice_Body", (2.8, 2.4, 2.3), (p5.x, p5.y, p5.z + 1.15), st5, "PAL_Whitewash",
             role="station", sectionId="contact")
    make_cone("PostOffice_Roof", 2.4, 0.2, 1.3, (p5.x, p5.y, p5.z + 2.9), st5, "PAL_BrickRed", verts=4)
    bpy.data.objects["PostOffice_Roof"].rotation_euler = (0.0, 0.0, math.pi / 4.0)
    make_box("Mailbox", (0.55, 0.55, 1.2), (p5.x + 1.65, p5.y - 1.1, p5.z + 0.6), st5, "PAL_MailRed",
             role="mailbox", sectionId="contact", itemId="mailbox")
    make_box("NoticeBoard", (1.2, 0.16, 1.3), (p5.x - 1.65, p5.y - 0.8, p5.z + 0.85), st5, "PAL_TimberLight",
             role="noticeBoard", sectionId="contact", itemId="notice-board")

    # ST6: Summit (CTA)
    st6 = C.get_or_create_collection("ST6_Summit")
    p6 = STATION_ANCHORS["ST6_Summit"]
    make_cone("SummitCairn", 1.15, 0.45, 1.0, (p6.x, p6.y, p6.z + 0.5), st6, "PAL_StoneWarm", verts=7)
    make_cyl("SummitPole", 0.09, 4.4, (p6.x, p6.y, p6.z + 2.6), st6, "PAL_TimberDark", verts=8)
    make_box("SummitFlag", (1.6, 0.08, 0.95), (p6.x + 0.85, p6.y, p6.z + 4.15), st6, "PAL_FlagRed",
             role="flag", sectionId="summit", itemId="summit-flag", anim="sway")


def build_camera_rig(col):
    # (index, stop_xyz, look_xyz, section, fov, dwell)
    stops = [
        (0, (0.0, -86.0, 26.0), (0.0, 2.0, 3.8), "hero", 28.0, 0.30),
        (1, (7.5, -27.0, 7.0), (0.6, -7.8, 2.8), "about", 28.0, 0.35),
        (2, (24.5, -11.5, 7.2), (7.6, -1.0, 2.6), "journey", 28.0, 0.35),
        (3, (21.5, -16.5, 10.5), (6.4, 4.4, 4.0), "projects", 28.0, 0.35),
        (4, (-24.5, -14.5, 11.8), (-6.4, 1.0, 6.6), "skills", 28.0, 0.35),
        (5, (-21.0, -5.5, 12.2), (-4.6, 6.8, 7.6), "contact", 28.0, 0.35),
        (6, (12.0, -19.5, 17.5), (0.0, 7.2, 10.2), "summit", 28.0, 0.40),
    ]
    for i, pos, look, section, fov, dwell in stops:
        s_ob = C.add_empty(
            f"CAM_Stop_{i:02d}", pos, col, display_type="SPHERE", size=0.65,
            section=section, fov=fov, dwell=dwell,
        )
        C.add_empty(f"CAM_Look_{i:02d}", look, col, display_type="PLAIN_AXES", size=0.65, section=section)
        C.look_at(s_ob, Vector(look))


def run():
    # Remove default unused Collection if empty
    default_col = bpy.data.collections.get("Collection")
    if default_col and len(default_col.all_objects) == 0:
        bpy.data.collections.remove(default_col)

    island_col = C.fresh_collection("01_Island")
    backdrop_col = C.fresh_collection("02_Backdrop")
    st_parent = C.get_or_create_collection("03_Stations")
    for st_name in C.STATION_COLLECTIONS:
        C.fresh_collection(st_name, parent=st_parent)
    cam_col = C.fresh_collection("08_CameraRig")

    build_island(island_col)
    build_backdrop(backdrop_col)
    build_stations()
    build_camera_rig(cam_col)

    bpy.ops.wm.save_mainfile()
    total_objs = sum(len(bpy.data.collections[n].all_objects) for n in C.TOP_COLLECTIONS if n in bpy.data.collections)
    return {"saved": C.BLEND_PATH, "total_objects": total_objs}


if __name__ == "__main__":
    print(run())
