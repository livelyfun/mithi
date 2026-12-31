"""Phase 3: Populate the 7 Ghatta workbenches with miniature project props."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def _box(bm, size_xyz, center_xyz, mat_idx, rot_euler=(0.0, 0.0, 0.0), bevel_w=0.01):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*size_xyz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=10, rot_euler=(0.0, 0.0, 0.0)):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth, matrix=mat,
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def prop_release_guardian(bm):
    # Mini stone watchtower + glowing beacon lamp
    # 0=StoneWarm, 1=StoneShade, 2=TimberDark, 3=GLOW_Lantern, 4=BrickRed
    _box(bm, (0.34, 0.34, 0.08), (0.0, 0.0, 0.04), 1, bevel_w=0.01)
    _cyl(bm, 0.14, 0.11, 0.44, (0.0, 0.0, 0.28), 0, segs=8)
    _box(bm, (0.28, 0.28, 0.06), (0.0, 0.0, 0.52), 2, bevel_w=0.008)
    _cyl(bm, 0.08, 0.08, 0.14, (0.0, 0.0, 0.62), 3, segs=8)
    _cyl(bm, 0.16, 0.02, 0.14, (0.0, 0.0, 0.76), 4, segs=8)


def prop_stockpilot(bm):
    # Stacked timber crates + open white ledger book
    # 0=TimberLight, 1=TimberDark, 2=Whitewash, 3=Gold
    _box(bm, (0.24, 0.24, 0.20), (-0.18, -0.06, 0.10), 0, bevel_w=0.01)
    _box(bm, (0.22, 0.22, 0.18), (-0.16, 0.10, 0.18), 1, rot_euler=(0, 0, 0.2), bevel_w=0.01)
    _box(bm, (0.18, 0.18, 0.16), (-0.17, -0.04, 0.28), 3, bevel_w=0.01)
    # Open ledger book
    _box(bm, (0.24, 0.30, 0.04), (0.18, 0.0, 0.02), 1, bevel_w=0.005)
    _box(bm, (0.10, 0.26, 0.03), (0.12, 0.0, 0.05), 2, rot_euler=(0, -0.18, 0), bevel_w=0.004)
    _box(bm, (0.10, 0.26, 0.03), (0.24, 0.0, 0.05), 2, rot_euler=(0, 0.18, 0), bevel_w=0.004)


def prop_mpm_services(bm):
    # Tiny brick-roof house + miniature ladder + red toolbox
    # 0=Whitewash, 1=BrickRed, 2=TimberDark, 3=MailRed, 4=Gold
    _box(bm, (0.36, 0.28, 0.26), (-0.08, 0.02, 0.13), 0, bevel_w=0.01)
    _cyl(bm, 0.26, 0.03, 0.20, (-0.08, 0.02, 0.36), 1, segs=4, rot_euler=(0, 0, math.pi / 4))
    # Tiny ladder leaning on side
    for sx in (0.14, 0.22):
        _box(bm, (0.02, 0.02, 0.34), (sx, -0.08, 0.15), 2, rot_euler=(0.35, 0, 0), bevel_w=0.002)
    # Red toolbox
    _box(bm, (0.20, 0.12, 0.11), (0.22, 0.10, 0.055), 3, bevel_w=0.008)
    _box(bm, (0.10, 0.03, 0.04), (0.22, 0.10, 0.125), 4, bevel_w=0.004)


def prop_water_factory_erp(bm):
    # Mini conveyor belt + 3 turquoise water jars
    # 0=RockDark, 1=TimberLight, 2=Water, 3=WaterDeep, 4=Whitewash
    _box(bm, (0.68, 0.22, 0.10), (0.0, 0.0, 0.05), 0, bevel_w=0.01)
    _box(bm, (0.62, 0.16, 0.03), (0.0, 0.0, 0.11), 1, bevel_w=0.005)
    for x in (-0.20, 0.0, 0.20):
        _cyl(bm, 0.075, 0.075, 0.18, (x, 0.0, 0.21), 2, segs=10)
        _cyl(bm, 0.075, 0.035, 0.06, (x, 0.0, 0.33), 3, segs=10)
        _cyl(bm, 0.038, 0.038, 0.03, (x, 0.0, 0.37), 4, segs=8)


def prop_ai_reel_studio(bm):
    # Dual-reel film projector + glowing projection lens
    # 0=RockDark, 1=Gold, 2=GLOW_Window, 3=TimberDark
    _box(bm, (0.34, 0.20, 0.22), (0.0, 0.0, 0.16), 0, bevel_w=0.012)
    _box(bm, (0.42, 0.28, 0.06), (0.0, 0.0, 0.03), 3, bevel_w=0.008)
    # Two gold film reels
    for rx in (-0.11, 0.11):
        _cyl(bm, 0.12, 0.12, 0.05, (rx, 0.0, 0.38), 1, segs=12, rot_euler=(math.pi / 2, 0, 0))
    # Lens + glow front
    _cyl(bm, 0.06, 0.08, 0.14, (0.21, 0.0, 0.17), 0, segs=10, rot_euler=(0, math.pi / 2, 0))
    _cyl(bm, 0.05, 0.05, 0.04, (0.28, 0.0, 0.17), 2, segs=10, rot_euler=(0, math.pi / 2, 0))


def prop_stockmatrix(bm):
    # 3x3 grid shelf of colored inventory cubes
    # 0=TimberDark, 1=FlagBlue, 2=FlagGreen, 3=FlagYellow, 4=FlagRed
    _box(bm, (0.56, 0.22, 0.04), (0.0, 0.0, 0.02), 0, bevel_w=0.006)
    _box(bm, (0.56, 0.22, 0.04), (0.0, 0.0, 0.22), 0, bevel_w=0.006)
    _box(bm, (0.56, 0.22, 0.04), (0.0, 0.0, 0.42), 0, bevel_w=0.006)
    for sx in (-0.26, 0.26):
        _box(bm, (0.04, 0.22, 0.44), (sx, 0.0, 0.22), 0, bevel_w=0.005)
    for row, z in enumerate((0.11, 0.31)):
        for col_i, x in enumerate((-0.14, 0.0, 0.14)):
            m_idx = 1 + (row * 3 + col_i) % 4
            _box(bm, (0.10, 0.12, 0.11), (x, 0.0, z), m_idx, bevel_w=0.008)


def prop_nepal_clients(bm):
    # Cluster of 3 angled colorful shop signboards
    # 0=TimberDark, 1=FlagBlue, 2=FlagRed, 3=FlagYellow, 4=Whitewash
    specs = [
        (-0.22, 0.04, 0.44, 0.22, 1),
        (0.0, -0.04, 0.56, 0.0, 2),
        (0.22, 0.04, 0.48, -0.22, 3),
    ]
    for x, y, h, rz, m_idx in specs:
        _box(bm, (0.04, 0.04, h), (x, y, h * 0.5), 0, rot_euler=(0, 0, rz), bevel_w=0.004)
        _box(bm, (0.22, 0.05, 0.15), (x, y, h - 0.08), m_idx, rot_euler=(0, 0, rz), bevel_w=0.006)
        _box(bm, (0.16, 0.06, 0.05), (x, y, h - 0.08), 4, rot_euler=(0, 0, rz), bevel_w=0.003)


PROPS = {
    "release-guardian": (prop_release_guardian, ["PAL_StoneWarm", "PAL_StoneShade", "PAL_TimberDark", "GLOW_Lantern", "PAL_BrickRed"]),
    "stockpilot": (prop_stockpilot, ["PAL_TimberLight", "PAL_TimberDark", "PAL_Whitewash", "PAL_Gold"]),
    "mpm-services": (prop_mpm_services, ["PAL_Whitewash", "PAL_BrickRed", "PAL_TimberDark", "PAL_MailRed", "PAL_Gold"]),
    "water-factory-erp": (prop_water_factory_erp, ["PAL_RockDark", "PAL_TimberLight", "PAL_Water", "PAL_WaterDeep", "PAL_Whitewash"]),
    "ai-reel-studio": (prop_ai_reel_studio, ["PAL_RockDark", "PAL_Gold", "GLOW_Window", "PAL_TimberDark"]),
    "stockmatrix": (prop_stockmatrix, ["PAL_TimberDark", "PAL_FlagBlue", "PAL_FlagGreen", "PAL_FlagYellow", "PAL_FlagRed"]),
    "nepal-clients": (prop_nepal_clients, ["PAL_TimberDark", "PAL_FlagBlue", "PAL_FlagRed", "PAL_FlagYellow", "PAL_Whitewash"]),
}


def run():
    col = C.get_or_create_collection("ST3_Ghatta", parent=C.get_or_create_collection("03_Stations"))
    created = []
    for pid, (fn, mats) in PROPS.items():
        old = bpy.data.objects.get(f"ProjectProp_{pid}")
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
        bench = bpy.data.objects.get(f"Workbench_{pid}")
        if not bench:
            continue
        bm = bmesh.new()
        fn(bm)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(f"ProjectProp_{pid}")
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(f"ProjectProp_{pid}", me)
        for m in mats:
            ob.data.materials.append(bpy.data.materials[m])
        ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
        ob.data.update()
        # Sit cleanly on top of workbench (height = 0.72)
        ob.location = bench.location + Vector((0.0, 0.0, 0.72))
        ob.rotation_euler = bench.rotation_euler
        C.tag(ob, role="projectProp", sectionId="projects", itemId=pid)
        col.objects.link(ob)
        created.append(ob.name)

    bpy.ops.wm.save_mainfile()
    return {"props_created": len(created), "names": created}


if __name__ == "__main__":
    print(run())
