"""Phase 2: Detailed terraced island, platforms, rocky underside, floating rocks, stone path, spring & waterfall."""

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


def set_smooth(ob, smooth=False):
    me = ob.data
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    me.update()


def make_terrace_ring(name, center_xy, radius, z_bottom, z_top, segs, wobble, seed, col, mat_top, mat_side, bevel_w=0.06):
    bm = bmesh.new()
    cx, cy = center_xy
    top_verts = []
    bot_verts = []
    for i in range(segs):
        a = (i / segs) * math.tau
        n = noise.noise(Vector((math.cos(a) * 1.65, math.sin(a) * 1.65, seed * 0.77)))
        n2 = noise.noise(Vector((math.cos(a) * 3.4, math.sin(a) * 3.4, seed * 1.31))) * 0.28
        r = radius + (n + n2) * wobble
        x = cx + math.cos(a) * r
        y = cy + math.sin(a) * r
        top_verts.append(bm.verts.new((x, y, z_top)))
        bot_verts.append(bm.verts.new((x, y, z_bottom)))

    f_top = bm.faces.new(top_verts)
    f_top.material_index = 0
    f_bot = bm.faces.new(list(reversed(bot_verts)))
    f_bot.material_index = 1

    top_edges = []
    for i in range(segs):
        j = (i + 1) % segs
        f_side = bm.faces.new([bot_verts[i], bot_verts[j], top_verts[j], top_verts[i]])
        f_side.material_index = 1
        e = bm.edges.get((top_verts[i], top_verts[j]))
        if e:
            top_edges.append(e)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel_w > 0 and top_edges:
        bmesh.ops.bevel(
            bm,
            geom=top_edges,
            offset=bevel_w,
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(bpy.data.materials[mat_top])
    ob.data.materials.append(bpy.data.materials[mat_side])
    col.objects.link(ob)
    set_smooth(ob, False)
    return ob


def make_beveled_platform(name, center_xy, radius, z_bottom, z_top, segs, col, mat_top="PAL_StoneWarm", mat_wall="PAL_StoneShade"):
    return make_terrace_ring(
        name, center_xy, radius, z_bottom, z_top,
        segs=segs, wobble=0.06, seed=len(name) * 3.1,
        col=col, mat_top=mat_top, mat_side=mat_wall, bevel_w=0.08,
    )


def build_underside(col):
    rng = random.Random(101)
    bm = bmesh.new()
    rings = 7
    segs = 30
    ring_verts = []
    for r_idx in range(rings):
        t = r_idx / (rings - 1)
        z = -t * 8.2
        rad = 13.8 * ((1.0 - t * 0.78) ** 0.92)
        row = []
        for s in range(segs):
            a = (s / segs) * math.tau
            n = noise.noise(Vector((math.cos(a) * 1.85, math.sin(a) * 1.85, t * 2.8 + 11.3)))
            n2 = noise.noise(Vector((math.cos(a) * 4.2, math.sin(a) * 4.2, t * 4.1 + 3.7))) * 0.35
            rr = max(0.75, rad + (n + n2) * (1.25 + t * 0.7))
            zz = z + n * (0.75 if r_idx > 0 else 0.0)
            row.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr + 0.25, zz)))
        ring_verts.append(row)

    tip = bm.verts.new((0.25, 0.75, -10.4))
    f_cap = bm.faces.new(ring_verts[0])
    f_cap.material_index = 0

    for r_idx in range(rings - 1):
        mat_idx = 0 if r_idx < 3 else 1
        for s in range(segs):
            ns = (s + 1) % segs
            f = bm.faces.new([
                ring_verts[r_idx][s],
                ring_verts[r_idx + 1][s],
                ring_verts[r_idx + 1][ns],
                ring_verts[r_idx][ns],
            ])
            f.material_index = mat_idx

    for s in range(segs):
        ns = (s + 1) % segs
        f = bm.faces.new([ring_verts[-1][s], tip, ring_verts[-1][ns]])
        f.material_index = 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Terrain_Underside")
    bm.to_mesh(me)
    bm.free()

    under = bpy.data.objects.new("Terrain_Underside", me)
    under.data.materials.append(bpy.data.materials["PAL_RockUnder"])
    under.data.materials.append(bpy.data.materials["PAL_RockDark"])
    col.objects.link(under)
    set_smooth(under, False)

    # 4 small faceted floating rock chunks orbiting the underside
    chunks = [
        ("FloatUnder_01", (-10.8, -5.2, -4.6), 1.05, "PAL_RockUnder"),
        ("FloatUnder_02", (9.6, -6.5, -5.8), 0.85, "PAL_RockDark"),
        ("FloatUnder_03", (-6.2, 7.8, -7.2), 1.25, "PAL_RockDark"),
        ("FloatUnder_04", (4.8, 3.2, -9.0), 0.72, "PAL_RockUnder"),
    ]
    for name, loc, rad, mat_name in chunks:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rad)
        for v in bm.verts:
            d = v.co.normalized()
            n = noise.noise(d * 2.1 + Vector((rng.random() * 5, 0, 0)))
            v.co = Vector((v.co.x * (1.0 + n * 0.25), v.co.y * (1.0 + n * 0.25), v.co.z * (0.72 + n * 0.25)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(name, me)
        ob.location = Vector(loc)
        C.assign_mat(ob, mat_name)
        C.tag(ob, role="floatRock", anim="bob")
        col.objects.link(ob)
        set_smooth(ob, False)


def build_path_stones(col):
    rng = random.Random(202)
    # Catmull-like linear interpolated waypoints along the climbing path
    waypoints = [
        Vector((-1.2, -10.8, 1.22)),
        Vector((-0.3, -9.6, 1.22)),
        Vector((1.0, -8.5, 1.22)),
        Vector((3.5, -6.5, 1.22)),
        Vector((5.8, -4.6, 1.82)),
        Vector((7.2, -2.1, 1.82)),
        Vector((7.5, 0.2, 1.82)),
        Vector((7.2, 2.2, 2.42)),
        Vector((6.8, 3.6, 3.02)),
        Vector((4.0, 4.2, 3.02)),
        Vector((1.6, 3.3, 3.02)),
        Vector((-1.4, 2.4, 3.62)),
        Vector((-3.8, 1.6, 4.82)),
        Vector((-5.4, 1.0, 5.42)),
        Vector((-5.8, 3.8, 5.85)),
        Vector((-5.2, 5.4, 6.62)),
        Vector((-3.0, 7.0, 6.62)),
        Vector((-1.4, 7.2, 7.82)),
        Vector((0.0, 7.2, 8.62)),
    ]

    bm = bmesh.new()
    stone_idx = 0
    for i in range(len(waypoints) - 1):
        a = waypoints[i]
        b = waypoints[i + 1]
        dist = (b - a).length
        steps = max(1, int(dist / 0.68))
        tangent = (b - a).normalized()
        yaw = math.atan2(tangent.y, tangent.x)
        for s in range(steps):
            t = s / steps
            pos = a.lerp(b, t)
            # Slight organic stepping offset
            perp = Vector((-tangent.y, tangent.x, 0.0))
            pos += perp * rng.uniform(-0.14, 0.14)
            sx = rng.uniform(0.38, 0.56)
            sy = rng.uniform(0.30, 0.44)
            sz = 0.09
            rot = Matrix.Rotation(yaw + rng.uniform(-0.22, 0.22), 4, "Z")
            mat = Matrix.Translation(pos + Vector((0, 0, sz * 0.45))) @ rot @ Matrix.Diagonal((sx, sy, sz, 1.0))
            res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
            verts = res["verts"]
            edges = list({e for v in verts for e in v.link_edges})
            bmesh.ops.bevel(bm, geom=edges, offset=0.02, segments=1, affect="EDGES", clamp_overlap=True)
            stone_idx += 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Path_Stones")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Path_Stones", me)
    C.assign_mat(ob, "PAL_StoneWarm")
    col.objects.link(ob)
    set_smooth(ob, False)


def make_ribbon(name, pts_and_widths, col, mat_name="PAL_Water", mat_foam="PAL_WaterDeep", drop_thickness=0.14):
    bm = bmesh.new()
    lefts, rights = [], []
    for i, (pt, w) in enumerate(pts_and_widths):
        p = Vector(pt)
        if i == 0:
            tan = (Vector(pts_and_widths[1][0]) - p).normalized()
        elif i == len(pts_and_widths) - 1:
            tan = (p - Vector(pts_and_widths[-2][0])).normalized()
        else:
            tan = (Vector(pts_and_widths[i + 1][0]) - Vector(pts_and_widths[i - 1][0])).normalized()
        side = tan.cross(Vector((0.0, 0.0, 1.0)))
        if side.length < 1e-3:
            side = Vector((0.0, 1.0, 0.0))
        else:
            side.normalize()
        vl = bm.verts.new(p - side * (w * 0.5))
        vr = bm.verts.new(p + side * (w * 0.5))
        lefts.append(vl)
        rights.append(vr)

    for i in range(len(pts_and_widths) - 1):
        f = bm.faces.new([lefts[i], rights[i], rights[i + 1], lefts[i + 1]])
        f.material_index = 0 if i < len(pts_and_widths) - 3 else 1

    # Give slight thickness by extruding downward
    top_faces = list(bm.faces)
    ext = bmesh.ops.extrude_face_region(bm, geom=top_faces)
    down_verts = [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=down_verts, vec=(0.0, 0.0, -drop_thickness))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(bpy.data.materials[mat_name])
    ob.data.materials.append(bpy.data.materials[mat_foam])
    col.objects.link(ob)
    set_smooth(ob, True)
    return ob


def build_water(col):
    # Spring pool just below the summit on the east-northeast face
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=16,
        radius1=1.05, radius2=1.05, depth=0.14,
        matrix=Matrix.Translation((2.2, 6.7, 8.58)),
    )
    me = bpy.data.meshes.new("Spring")
    bm.to_mesh(me)
    bm.free()
    spring = bpy.data.objects.new("Spring", me)
    C.assign_mat(spring, "PAL_WaterDeep")
    col.objects.link(spring)

    # Stream ribbon running from the spring down to the Ghatta wooden channel
    stream_pts = [
        ((2.2, 6.6, 8.62), 0.72),
        ((3.2, 6.3, 6.66), 0.76),
        ((4.4, 6.0, 6.64), 0.80),
        ((5.0, 5.8, 4.86), 0.82),
        ((6.4, 5.5, 4.84), 0.86),
        ((8.2, 5.2, 3.08), 0.90),
        ((9.9, 4.9, 3.06), 0.96),
        ((11.4, 4.5, 1.88), 1.04),
        ((12.8, 4.2, 0.72), 1.12),
    ]
    make_ribbon("Stream", stream_pts, col, "PAL_Water", "PAL_WaterDeep", drop_thickness=0.12)

    # Vertical waterfall cascading off the east cliff edge into the clouds
    wf_pts = [
        ((12.8, 4.2, 0.72), 1.12),
        ((13.4, 4.1, 0.56), 1.16),
        ((13.7, 4.0, -1.0), 1.24),
        ((13.9, 3.9, -3.5), 1.38),
        ((14.0, 3.85, -6.4), 1.56),
        ((14.05, 3.8, -8.5), 1.18),
    ]
    wf = make_ribbon("Waterfall", wf_pts, col, "PAL_Water", "PAL_WaterDeep", drop_thickness=0.22)
    C.tag(wf, role="water", anim="scrollV")


def run():
    col = C.fresh_collection("01_Island")

    # 9 stepped terrace rings rising toward the north peak
    terraces = [
        (0.0, 0.0, 13.8, 0.0, 0.6, "PAL_TerraceGreen", "PAL_Soil"),
        (0.0, 0.8, 12.2, 0.6, 1.2, "PAL_TerraceGreen", "PAL_Soil"),
        (0.0, 2.2, 10.6, 1.2, 1.8, "PAL_GrassLight", "PAL_Soil"),
        (0.0, 3.4, 9.2, 1.8, 2.4, "PAL_TerraceGreen", "PAL_StoneShade"),
        (-0.3, 4.4, 7.9, 2.4, 3.0, "PAL_GrassLight", "PAL_StoneShade"),
        (-0.4, 5.2, 6.7, 3.0, 3.6, "PAL_TerraceGreen", "PAL_Soil"),
        (-0.4, 5.8, 5.6, 3.6, 4.8, "PAL_GrassLight", "PAL_StoneShade"),
        (0.0, 6.5, 4.5, 4.8, 6.6, "PAL_StoneWarm", "PAL_RockUnder"),
        (0.0, 7.2, 3.25, 6.6, 8.6, "PAL_Snow", "PAL_RockUnder"),
    ]
    for idx, (cx, cy, r, z0, z1, m_top, m_side) in enumerate(terraces):
        make_terrace_ring(
            f"Terrace_{idx:02d}", (cx, cy), r, z0, z1,
            segs=52, wobble=0.38, seed=idx + 1, col=col,
            mat_top=m_top, mat_side=m_side, bevel_w=0.06,
        )

    # Dedicated flat station platforms (beveled stone retaining walls)
    make_beveled_platform("Platform_ST3_Ghatta", (7.0, 4.6), 4.35, 0.6, 3.0, 24, col)
    make_beveled_platform("Platform_ST4_Stupa", (-6.4, 1.0), 4.05, 1.2, 5.4, 28, col)
    make_beveled_platform("Platform_ST5_PostOffice", (-5.0, 6.8), 3.25, 2.4, 6.6, 22, col)

    build_underside(col)
    build_path_stones(col)
    build_water(col)

    bpy.ops.wm.save_mainfile()
    return {"collection": "01_Island", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
