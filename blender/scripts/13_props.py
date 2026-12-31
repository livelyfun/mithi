"""Phase 4: Chautari resting platform, stone pathway lanterns, cliff fences & accent boulders."""

import math
import random
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, noise

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def _box(bm, size_xyz, center_xyz, mat_idx, rot_z=0.0, bevel_w=0.015):
    existing = set(bm.faces)
    mat = Matrix.Translation(center_xyz) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((*size_xyz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel_w > 0:
        edges = list({e for v in res["verts"] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=1, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def _cyl(bm, r1, r2, depth, center_xyz, mat_idx, segs=12):
    existing = set(bm.faces)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth,
        matrix=Matrix.Translation(center_xyz),
    )
    for f in bm.faces:
        if f not in existing:
            f.material_index = mat_idx


def build_chautari(col):
    # Stepped circular stone resting bench around the Pipal tree at (-5.2, -5.2, 1.8)
    bm = bmesh.new()
    # 0=StoneWarm, 1=StoneShade
    _cyl(bm, 1.82, 1.78, 0.32, (0, 0, 0.16), 1, segs=14)
    _cyl(bm, 1.48, 1.44, 0.34, (0, 0, 0.48), 0, segs=14)
    _cyl(bm, 0.92, 0.88, 0.24, (0, 0, 0.74), 1, segs=12)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Chautari")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Chautari", me)
    ob.data.materials.append(bpy.data.materials["PAL_StoneWarm"])
    ob.data.materials.append(bpy.data.materials["PAL_StoneShade"])
    ob.location = Vector((-5.2, -5.2, 1.8))
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    col.objects.link(ob)


def make_lantern_mesh(name="MESH_PathLantern"):
    old = bpy.data.meshes.get(name)
    if old:
        bpy.data.meshes.remove(old, do_unlink=True)
    bm = bmesh.new()
    # 0=StoneShade, 1=GLOW_Lantern, 2=TimberDark
    _cyl(bm, 0.18, 0.14, 0.14, (0, 0, 0.07), 0, segs=6)
    _cyl(bm, 0.09, 0.09, 0.56, (0, 0, 0.42), 0, segs=6)
    _box(bm, (0.28, 0.28, 0.06), (0, 0, 0.73), 0, bevel_w=0.01)
    _cyl(bm, 0.11, 0.11, 0.22, (0, 0, 0.87), 1, segs=6)
    _cyl(bm, 0.26, 0.04, 0.18, (0, 0, 1.07), 2, segs=6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in ("PAL_StoneShade", "GLOW_Lantern", "PAL_TimberDark"):
        me.materials.append(bpy.data.materials[m])
    me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    me.update()
    return me


def build_lanterns(col):
    me = make_lantern_mesh()
    locs = [
        (-1.4, -10.2, 1.2),
        (2.4, -8.0, 1.2),
        (5.6, -4.8, 1.8),
        (7.4, -0.2, 1.8),
        (5.6, 2.2, 3.0),
        (2.2, 4.0, 3.0),
        (-2.6, 2.0, 3.6),
        (-5.2, 4.4, 5.4),
        (-2.8, 6.9, 6.6),
        (-1.4, 7.6, 8.6),
    ]
    for i, loc in enumerate(locs):
        ob = bpy.data.objects.new(f"Lantern_{i:02d}", me)
        ob.location = Vector(loc)
        C.tag(ob, role="lantern")
        col.objects.link(ob)


def build_fences(col):
    bm = bmesh.new()
    # 0=TimberDark, 1=TimberLight
    # Curved low timber fence segments along key terrace overlooks
    runs = [
        # (center_xy, radius, start_deg, end_deg, z, posts)
        ((0.0, 0.8), 11.85, -135, -110, 1.2, 5),
        ((0.0, 0.8), 11.85, -70, -42, 1.2, 6),
        ((7.0, 4.6), 4.18, -118, -42, 3.0, 7),
        ((-6.4, 1.0), 3.88, -165, -95, 5.4, 6),
    ]
    for (cx, cy), r, a0, a1, z, n_posts in runs:
        pts = []
        for i in range(n_posts):
            t = i / (n_posts - 1)
            a = math.radians(a0 + (a1 - a0) * t)
            p = Vector((cx + math.cos(a) * r, cy + math.sin(a) * r, z))
            pts.append(p)
            _box(bm, (0.10, 0.10, 0.72), p + Vector((0, 0, 0.36)), 0, rot_z=a, bevel_w=0.01)
        for i in range(n_posts - 1):
            p0, p1 = pts[i], pts[i + 1]
            mid = (p0 + p1) * 0.5
            d = p1 - p0
            length = d.length
            yaw = math.atan2(d.y, d.x)
            for rz in (0.30, 0.58):
                _box(bm, (length, 0.06, 0.07), mid + Vector((0, 0, rz)), 1, rot_z=yaw, bevel_w=0.008)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Fences")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Fences", me)
    ob.data.materials.append(bpy.data.materials["PAL_TimberDark"])
    ob.data.materials.append(bpy.data.materials["PAL_TimberLight"])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    col.objects.link(ob)


def build_rocks(col):
    rng = random.Random(505)
    bm = bmesh.new()
    # 0=RockUnder, 1=StoneShade
    spots = [
        (3.4, 6.2, 6.6, 0.45),
        (5.2, 5.6, 4.8, 0.52),
        (1.6, 6.8, 8.6, 0.42),
        (2.8, 7.2, 8.6, 0.36),
        (10.6, 4.2, 1.8, 0.55),
        (11.6, 3.6, 1.2, 0.48),
        (-3.6, -9.2, 1.2, 0.42),
        (-7.2, -7.0, 1.2, 0.58),
        (-9.4, -2.5, 1.2, 0.52),
        (8.8, -5.8, 1.2, 0.46),
        (9.8, -1.8, 1.2, 0.40),
        (-1.6, 8.8, 6.6, 0.48),
        (2.2, 8.4, 6.6, 0.42),
        (-8.2, 4.4, 3.0, 0.54),
        (4.8, -2.2, 2.4, 0.38),
        (-2.8, -4.4, 2.4, 0.42),
    ]
    for i, (x, y, z, rad) in enumerate(spots):
        existing = set(bm.faces)
        sx = rng.uniform(0.85, 1.35)
        sy = rng.uniform(0.85, 1.25)
        sz = rng.uniform(0.55, 0.85)
        mat = Matrix.Translation((x, y, z + rad * sz * 0.4)) @ Matrix.Rotation(rng.uniform(0, math.tau), 4, "Z") @ Matrix.Diagonal((sx, sy, sz, 1.0))
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rad, matrix=mat)
        for v in res["verts"]:
            n = noise.noise(v.co * 2.3 + Vector((i * 1.3, 0, 0)))
            v.co += Vector((0, 0, n * 0.08))
        m_idx = i % 2
        for f in bm.faces:
            if f not in existing:
                f.material_index = m_idx

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Rocks")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Rocks", me)
    ob.data.materials.append(bpy.data.materials["PAL_RockUnder"])
    ob.data.materials.append(bpy.data.materials["PAL_StoneShade"])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    col.objects.link(ob)


def run():
    col = C.fresh_collection("05_Props")
    build_chautari(col)
    build_lanterns(col)
    build_fences(col)
    build_rocks(col)
    bpy.ops.wm.save_mainfile()
    return {"collection": "05_Props", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
