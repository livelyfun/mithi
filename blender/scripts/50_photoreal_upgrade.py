"""Photorealistic upgrade: sculpted rocky terrain, hanging roots, real branching botanical trees,
world-scale box-projected UVs, semantic PBR_* materials, and recessed reflective glass windows."""

import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler, noise

SRC_BLEND = "/home/Livelyfun/Documents/mithi/blender/himalayan-terrace.blend"
OUT_BLEND = "/home/Livelyfun/Documents/mithi/blender/himalayan-terrace_photoreal.blend"

PBR_NAMES = [
    "PBR_Grass",
    "PBR_CliffRock",
    "PBR_StoneWall",
    "PBR_Brick",
    "PBR_Plaster",
    "PBR_RoofTile",
    "PBR_Timber",
    "PBR_Bark",
    "PBR_Snow",
    "PBR_Brass",
    "PBR_PineFoliage",
    "PBR_LeafFoliage",
    "PBR_LaliguransBloom",
    "PBR_Glass",
    "PBR_InteriorGlow",
    "PBR_WetRock",
    "PBR_Water",
    "M_Flag",
    "M_Glow",
    "M_Vertex",
]


def get_mat(name: str):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    return m


def make_all_pbr_materials():
    # Give clean viewport/diffuse colors as fallbacks too
    defaults = {
        "PBR_Grass": (0.28, 0.42, 0.19, 1.0),
        "PBR_CliffRock": (0.24, 0.22, 0.20, 1.0),
        "PBR_StoneWall": (0.48, 0.44, 0.39, 1.0),
        "PBR_Brick": (0.46, 0.18, 0.12, 1.0),
        "PBR_Plaster": (0.82, 0.78, 0.72, 1.0),
        "PBR_RoofTile": (0.36, 0.16, 0.11, 1.0),
        "PBR_Timber": (0.26, 0.16, 0.09, 1.0),
        "PBR_Bark": (0.18, 0.12, 0.08, 1.0),
        "PBR_Snow": (0.90, 0.93, 0.97, 1.0),
        "PBR_Brass": (0.82, 0.56, 0.18, 1.0),
        "PBR_PineFoliage": (0.12, 0.24, 0.11, 1.0),
        "PBR_LeafFoliage": (0.18, 0.34, 0.14, 1.0),
        "PBR_LaliguransBloom": (0.68, 0.12, 0.14, 1.0),
        "PBR_Glass": (0.72, 0.84, 0.94, 0.36),
        "PBR_InteriorGlow": (1.0, 0.72, 0.36, 1.0),
        "PBR_WetRock": (0.12, 0.11, 0.11, 1.0),
        "PBR_Water": (0.28, 0.58, 0.68, 0.82),
        "M_Flag": (0.85, 0.85, 0.85, 1.0),
        "M_Glow": (1.0, 0.68, 0.30, 1.0),
        "M_Vertex": (0.7, 0.7, 0.7, 1.0),
    }
    for name in PBR_NAMES:
        m = get_mat(name)
        m.diffuse_color = defaults[name]
        if name in ("PBR_PineFoliage", "PBR_LeafFoliage", "PBR_LaliguransBloom", "M_Flag"):
            m.use_backface_culling = False
    return {n: bpy.data.materials[n] for n in PBR_NAMES}


def apply_box_uv(me, scale: float = 0.42):
    """World-metric triplanar box projection UV so photo PBR textures never stretch."""
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv_layer = me.uv_layers.active.data
    verts = me.vertices
    for poly in me.polygons:
        nx, ny, nz = abs(poly.normal.x), abs(poly.normal.y), abs(poly.normal.z)
        for li in poly.loop_indices:
            v = verts[me.loops[li].vertex_index].co
            if nz >= nx and nz >= ny:
                uv_layer[li].uv = (v.x * scale, v.y * scale)
            elif nx >= ny:
                uv_layer[li].uv = (v.y * scale, v.z * scale)
            else:
                uv_layer[li].uv = (v.x * scale, v.z * scale)


# ---- Botanical Tree & Bush Builders (Zero Cones, Zero Icospheres!) ----

def _add_branch_tube(bm, points, radii, segs=6, mat_idx=0, uv_layer=None):
    rings = []
    for i, (pt, r) in enumerate(zip(points, radii)):
        p = Vector(pt)
        if i == 0:
            tan = (Vector(points[1]) - p).normalized()
        elif i == len(points) - 1:
            tan = (p - Vector(points[-2])).normalized()
        else:
            tan = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((1, 0, 0))
        u_ax = tan.cross(up).normalized()
        v_ax = tan.cross(u_ax).normalized()
        ring = []
        for s in range(segs):
            a = (s / segs) * math.tau
            vco = p + (u_ax * math.cos(a) + v_ax * math.sin(a)) * r
            ring.append(bm.verts.new(vco))
        rings.append((ring, i / max(1, len(points) - 1)))

    for i in range(len(rings) - 1):
        r0, v0 = rings[i]
        r1, v1 = rings[i + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            f = bm.faces.new([r0[s], r0[ns], r1[ns], r1[s]])
            f.material_index = mat_idx
            f.smooth = True
            if uv_layer is not None:
                u0, u1 = s / segs, (s + 1) / segs
                for loop, uv in zip(f.loops, ((u0, v0 * 2.0), (u1, v0 * 2.0), (u1, v1 * 2.0), (u0, v1 * 2.0))):
                    loop[uv_layer].uv = uv


def _add_curved_card(bm, uv_layer, center, normal_euler, width, height, bend, mat_idx):
    """Slightly arched quad spray card with exact 0..1 UVs for alpha-cutout botanical sprites."""
    rot = Euler(normal_euler, "XYZ").to_matrix().to_4x4()
    xf = Matrix.Translation(center) @ rot
    hw, hh = width * 0.5, height * 0.5
    p_bl = xf @ Vector((-hw, 0.0, -hh))
    p_bm = xf @ Vector((0.0, -bend * 0.5, -hh))
    p_br = xf @ Vector((hw, 0.0, -hh))
    p_tl = xf @ Vector((-hw, bend, hh))
    p_tm = xf @ Vector((0.0, bend * 0.4, hh))
    p_tr = xf @ Vector((hw, bend, hh))

    bl = bm.verts.new(p_bl)
    bm_v = bm.verts.new(p_bm)
    br = bm.verts.new(p_br)
    tl = bm.verts.new(p_tl)
    tm = bm.verts.new(p_tm)
    tr = bm.verts.new(p_tr)

    f1 = bm.faces.new([bl, bm_v, tm, tl])
    f1.material_index = mat_idx
    f1.smooth = True
    for loop, uv in zip(f1.loops, ((0.0, 0.0), (0.5, 0.0), (0.5, 1.0), (0.0, 1.0))):
        loop[uv_layer].uv = uv

    f2 = bm.faces.new([bm_v, br, tr, tm])
    f2.material_index = mat_idx
    f2.smooth = True
    for loop, uv in zip(f2.loops, ((0.5, 0.0), (1.0, 0.0), (1.0, 1.0), (0.5, 1.0))):
        loop[uv_layer].uv = uv


def rebuild_botanical_pine(me, mats):
    rng = random.Random(101)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    # Materials: 0=PBR_Bark, 1=PBR_PineFoliage

    # Slightly sinuous tapered bark trunk
    trunk_pts = [
        (0.0, 0.0, -0.08),
        (0.04, 0.02, 0.85),
        (-0.03, 0.04, 1.85),
        (0.02, -0.02, 2.85),
        (0.0, 0.0, 3.65),
    ]
    _add_branch_tube(bm, trunk_pts, [0.16, 0.125, 0.095, 0.055, 0.02], segs=7, mat_idx=0, uv_layer=uv)

    # 5 drooping branch whorls with crossed needle-spray cards
    tiers = [
        (1.05, 5, 1.25, 0.98),
        (1.58, 5, 1.06, 0.88),
        (2.12, 4, 0.88, 0.80),
        (2.65, 4, 0.68, 0.72),
        (3.15, 3, 0.48, 0.62),
    ]
    for tz, n_br, b_len, card_s in tiers:
        base_yaw = rng.uniform(0, math.tau)
        for i in range(n_br):
            a = base_yaw + (i / n_br) * math.tau + rng.uniform(-0.22, 0.22)
            dx, dy = math.cos(a), math.sin(a)
            p0 = Vector((0.0, 0.0, tz))
            p1 = Vector((dx * b_len * 0.55, dy * b_len * 0.55, tz - 0.14))
            p2 = Vector((dx * b_len, dy * b_len, tz - 0.04))
            _add_branch_tube(bm, [p0, p1, p2], [0.04, 0.025, 0.012], segs=4, mat_idx=0, uv_layer=uv)
            # Pair of drooping crossed needle spray cards on each limb
            for off_pitch, roll in [(0.95, 0.0), (1.15, 0.55)]:
                pos = p1.lerp(p2, 0.55) + Vector((0, 0, rng.uniform(-0.04, 0.08)))
                _add_curved_card(
                    bm, uv, pos,
                    (off_pitch + rng.uniform(-0.14, 0.14), roll, a + math.pi / 2),
                    card_s * 1.15, card_s * 1.25, 0.16, mat_idx=1,
                )
    # Crown spire needle tuft
    for k in range(3):
        _add_curved_card(bm, uv, Vector((0, 0, 3.55)), (0.28, 0.0, k * math.tau / 3), 0.72, 0.92, 0.10, mat_idx=1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    saved_idx = [p.material_index for p in me.polygons]
    me.materials.clear()
    me.materials.append(mats["PBR_Bark"])
    me.materials.append(mats["PBR_PineFoliage"])
    for p, idx in zip(me.polygons, saved_idx):
        p.material_index = idx
    me.update()


def rebuild_botanical_laligurans(me, mats):
    rng = random.Random(202)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    # 0=PBR_Bark, 1=PBR_LeafFoliage, 2=PBR_LaliguransBloom

    _add_branch_tube(bm, [(0, 0, -0.06), (0.06, -0.04, 0.65), (-0.02, 0.06, 1.22)], [0.16, 0.12, 0.09], segs=7, mat_idx=0, uv_layer=uv)
    boughs = [
        (0.75, 0.55, 1.85),
        (-0.68, 0.42, 1.78),
        (0.22, -0.72, 1.72),
        (-0.35, -0.58, 1.88),
        (0.08, 0.18, 2.15),
    ]
    for bx, by, bz in boughs:
        p0 = Vector((-0.02, 0.04, 1.15))
        pm = Vector((bx * 0.5, by * 0.5, (1.15 + bz) * 0.52))
        p1 = Vector((bx, by, bz))
        _add_branch_tube(bm, [p0, pm, p1], [0.065, 0.042, 0.02], segs=5, mat_idx=0, uv_layer=uv)
        # Lush crossed rhododendron leaf cards
        for _ in range(4):
            off = Vector((rng.uniform(-0.38, 0.38), rng.uniform(-0.38, 0.38), rng.uniform(-0.18, 0.25)))
            _add_curved_card(
                bm, uv, p1 + off,
                (rng.uniform(0.55, 1.25), rng.uniform(-0.4, 0.4), rng.uniform(0, math.tau)),
                0.95, 0.92, 0.18, mat_idx=1,
            )
        # Crimson laligurans blossom cards clustered on branch tips
        for _ in range(3):
            off = Vector((rng.uniform(-0.34, 0.34), rng.uniform(-0.34, 0.34), rng.uniform(0.05, 0.32)))
            _add_curved_card(
                bm, uv, p1 + off,
                (rng.uniform(0.35, 1.15), rng.uniform(-0.35, 0.35), rng.uniform(0, math.tau)),
                0.68, 0.68, 0.14, mat_idx=2,
            )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    saved_idx = [p.material_index for p in me.polygons]
    me.materials.clear()
    me.materials.append(mats["PBR_Bark"])
    me.materials.append(mats["PBR_LeafFoliage"])
    me.materials.append(mats["PBR_LaliguransBloom"])
    for p, idx in zip(me.polygons, saved_idx):
        p.material_index = idx
    me.update()


def rebuild_botanical_pipal(me, mats):
    rng = random.Random(303)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    # 0=PBR_Bark, 1=PBR_LeafFoliage

    # Wide buttressed sacred Pipal trunk
    _add_branch_tube(
        bm,
        [(0, 0, -0.08), (0.04, 0.02, 0.8), (-0.03, 0.04, 1.65), (0.0, 0.0, 2.35)],
        [0.42, 0.30, 0.24, 0.18], segs=8, mat_idx=0, uv_layer=uv,
    )
    # 5 sweeping gnarled boughs + hanging aerial roots
    for i in range(5):
        a = (i / 5) * math.tau + 0.25
        dx, dy = math.cos(a), math.sin(a)
        p0 = Vector((0, 0, 2.05))
        pm = Vector((dx * 0.95, dy * 0.95, 2.55))
        p1 = Vector((dx * 1.75, dy * 1.75, 2.85 + rng.uniform(-0.2, 0.3)))
        _add_branch_tube(bm, [p0, pm, p1], [0.13, 0.085, 0.04], segs=6, mat_idx=0, uv_layer=uv)
        # Hanging aerial root strand
        r_top = pm.lerp(p1, 0.35)
        _add_branch_tube(bm, [r_top, r_top + Vector((0.05, 0, -1.0)), r_top + Vector((0, 0.04, -2.15))], [0.035, 0.025, 0.018], segs=4, mat_idx=0, uv_layer=uv)
        # Dense overlapping heart-leaf canopy cards
        for _ in range(9):
            off = Vector((rng.uniform(-0.78, 0.78), rng.uniform(-0.78, 0.78), rng.uniform(-0.28, 0.55)))
            _add_curved_card(
                bm, uv, p1 + off,
                (rng.uniform(0.65, 1.38), rng.uniform(-0.4, 0.4), rng.uniform(0, math.tau)),
                1.25, 1.18, 0.22, mat_idx=1,
            )
    # Upper central crown
    for _ in range(10):
        off = Vector((rng.uniform(-0.85, 0.85), rng.uniform(-0.85, 0.85), rng.uniform(3.05, 3.85)))
        _add_curved_card(
            bm, uv, off,
            (rng.uniform(0.55, 1.30), rng.uniform(-0.4, 0.4), rng.uniform(0, math.tau)),
            1.28, 1.22, 0.22, mat_idx=1,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    saved_idx = [p.material_index for p in me.polygons]
    me.materials.clear()
    me.materials.append(mats["PBR_Bark"])
    me.materials.append(mats["PBR_LeafFoliage"])
    for p, idx in zip(me.polygons, saved_idx):
        p.material_index = idx
    me.update()


def rebuild_botanical_tea_bush(me, mats):
    rng = random.Random(404)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    # Intersecting dense leafy tea shrub cards (no smooth spheres!)
    for i in range(9):
        a = (i / 9) * math.tau + rng.uniform(-0.2, 0.2)
        rad = rng.uniform(0.05, 0.22)
        pos = Vector((math.cos(a) * rad, math.sin(a) * rad, rng.uniform(0.22, 0.36)))
        _add_curved_card(
            bm, uv, pos,
            (rng.uniform(0.55, 1.25), rng.uniform(-0.35, 0.35), a),
            0.62, 0.54, 0.12, mat_idx=0,
        )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(mats["PBR_LeafFoliage"])
    me.update()


# ---- Sculpted Island Terrain, Hanging Roots & Multi-Layer Waterfall ----

def sculpt_terrain_and_roots(mats):
    island_col = bpy.data.collections.get("01_Island")
    if not island_col:
        return

    # 1. Subdivide & organically displace terraces (keep top mostly flat for buildings, jagged cliffs!)
    for ob in list(island_col.all_objects):
        if ob.type != "MESH":
            continue
        if ob.name.startswith("Terrace_"):
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=1, use_grid_fill=False)
            is_snow_peak = ob.name == "Terrace_08"
            for v in bm.verts:
                n1 = noise.noise(v.co * 0.42 + Vector((1.7, 3.1, 0.5)))
                n2 = noise.noise(v.co * 1.15 + Vector((4.2, 0.8, 2.3)))
                r = math.hypot(v.co.x, v.co.y)
                if r > 2.2:
                    v.co.x += n1 * 0.22 + n2 * 0.08
                    v.co.y += n1 * 0.22 + n2 * 0.08
                # Gentle natural vertical undulation only on outer edges
                v.co.z += (n2 * 0.045)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(ob.data)
            bm.free()
            # Map face materials: top -> PBR_Grass (or PBR_Snow on peak), side -> PBR_CliffRock / PBR_StoneWall
            me = ob.data
            me.materials.clear()
            top_mat = mats["PBR_Snow"] if is_snow_peak else mats["PBR_Grass"]
            side_mat = mats["PBR_CliffRock"] if ob.name in ("Terrace_06", "Terrace_07", "Terrace_08") else mats["PBR_StoneWall"]
            me.materials.append(top_mat)
            me.materials.append(side_mat)
            for p in me.polygons:
                p.material_index = 0 if p.normal.z > 0.55 else 1
                p.use_smooth = p.normal.z > 0.55
            apply_box_uv(me, scale=0.32)
            me.update()

        elif ob.name == "Terrain_Underside":
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=1, use_grid_fill=False)
            for v in bm.verts:
                strata = math.sin(v.co.z * 2.1 + noise.noise(v.co * 0.28) * 3.0) * 0.42
                crag = noise.noise(v.co * 0.55) * 0.85 + noise.noise(v.co * 1.4) * 0.35
                rad = math.hypot(v.co.x, v.co.y)
                if rad > 0.4 and v.co.z < -0.15:
                    dir_xy = Vector((v.co.x, v.co.y, 0.0)).normalized()
                    v.co += dir_xy * (strata + crag * 0.6)
                    v.co.z += crag * 0.32
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(ob.data)
            bm.free()
            me = ob.data
            me.materials.clear()
            me.materials.append(mats["PBR_CliffRock"])
            for p in me.polygons:
                p.material_index = 0
                p.use_smooth = False
            apply_box_uv(me, scale=0.22)
            me.update()

        elif ob.name.startswith("Platform_"):
            me = ob.data
            me.materials.clear()
            me.materials.append(mats["PBR_StoneWall"])
            for p in me.polygons:
                p.material_index = 0
                p.use_smooth = False
            apply_box_uv(me, scale=0.45)
            me.update()

        elif ob.name == "Path_Stones":
            me = ob.data
            me.materials.clear()
            me.materials.append(mats["PBR_StoneWall"])
            for p in me.polygons:
                p.material_index = 0
                p.use_smooth = False
            apply_box_uv(me, scale=0.85)
            me.update()

        elif ob.name.startswith("FloatUnder_"):
            me = ob.data
            me.materials.clear()
            me.materials.append(mats["PBR_CliffRock"])
            for p in me.polygons:
                p.material_index = 0
                p.use_smooth = False
            apply_box_uv(me, scale=0.48)
            me.update()

        elif ob.name in ("Stream", "Waterfall", "Spring"):
            me = ob.data
            me.materials.clear()
            me.materials.append(mats["PBR_Water"])
            for p in me.polygons:
                p.material_index = 0
                p.use_smooth = True
            apply_box_uv(me, scale=0.4)
            me.update()

    # 2. Add gnarled hanging bark roots draping below the island rim
    old_roots = bpy.data.objects.get("Underside_Roots")
    if old_roots:
        bpy.data.objects.remove(old_roots, do_unlink=True)
    bm_r = bmesh.new()
    uv_r = bm_r.loops.layers.uv.new("UVMap")
    rng = random.Random(808)
    for i in range(10):
        a = (i / 10) * math.tau + rng.uniform(-0.18, 0.18)
        r_start = rng.uniform(11.6, 13.4)
        length = rng.uniform(2.6, 6.2)
        pts = []
        rads = []
        for s in range(5):
            t = s / 4
            rr = r_start - t * rng.uniform(1.8, 3.8)
            ang = a + math.sin(t * math.pi * 1.5 + i) * 0.14
            pts.append((math.cos(ang) * rr, math.sin(ang) * rr, 0.15 - t * length))
            rads.append(0.18 * (1.0 - t * 0.82))
        _add_branch_tube(bm_r, pts, rads, segs=5, mat_idx=0, uv_layer=uv_r)
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    me_r = bpy.data.meshes.new("Underside_Roots")
    bm_r.to_mesh(me_r)
    bm_r.free()
    me_r.materials.append(mats["PBR_Bark"])
    roots_ob = bpy.data.objects.new("Underside_Roots", me_r)
    island_col.objects.link(roots_ob)

    # 3. Add dark wet rocky streambed lining under the east waterfall rim
    old_bed = bpy.data.objects.get("Waterfall_WetRock")
    if old_bed:
        bpy.data.objects.remove(old_bed, do_unlink=True)
    bm_b = bmesh.new()
    bed_pts = [
        (2.4, 6.6, 8.45, 0.9),
        (5.0, 5.8, 4.72, 1.05),
        (8.4, 5.1, 2.95, 1.15),
        (11.4, 4.5, 1.75, 1.25),
        (12.9, 4.2, 0.62, 1.35),
    ]
    for x, y, z, rad in bed_pts:
        for k in range(3):
            ox = x + rng.uniform(-0.7, 0.7)
            oy = y + rng.uniform(-0.65, 0.65)
            mat = Matrix.Translation((ox, oy, z)) @ Matrix.Diagonal((rad * 0.45, rad * 0.35, 0.28, 1.0))
            bmesh.ops.create_icosphere(bm_b, subdivisions=1, radius=1.0, matrix=mat)
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    me_b = bpy.data.meshes.new("Waterfall_WetRock")
    bm_b.to_mesh(me_b)
    bm_b.free()
    me_b.materials.append(mats["PBR_WetRock"])
    apply_box_uv(me_b, scale=0.6)
    bed_ob = bpy.data.objects.new("Waterfall_WetRock", me_b)
    island_col.objects.link(bed_ob)


# ---- Remap Station & Prop Materials + Split Windows into Reflective Glass + Interior Glow ----

def remap_architectural_materials(mats):
    seen_meshes = set()
    for ob in list(bpy.data.objects):
        if ob.type != "MESH":
            continue
        if any(c.name == "00_Reference" for c in ob.users_collection):
            continue
        if any(c.name == "01_Island" for c in ob.users_collection):
            continue
        if any(c.name == "04_Vegetation" for c in ob.users_collection):
            continue

        me = ob.data
        if me.name in seen_meshes:
            continue
        seen_meshes.add(me.name)

        role = ob.get("role")
        if role == "flag" or ob.name.startswith("Flags_") or ob.name == "SummitFlag":
            # Keep flag cloth on M_Flag with preserved UVs
            continue

        if ob.name.startswith("Mtn_"):
            old_mats = [m.name if m else "" for m in me.materials]
            me.materials.clear()
            me.materials.append(mats["PBR_Snow"])
            me.materials.append(mats["PBR_CliffRock"])
            for p in me.polygons:
                old_n = old_mats[min(p.material_index, len(old_mats) - 1)] if old_mats else ""
                p.material_index = 0 if "Snow" in old_n else 1
                p.use_smooth = False
            apply_box_uv(me, scale=0.05)
            me.update()
            continue

        if ob.name.startswith("Clouds_"):
            continue

        old_mats = [m.name if m else "" for m in me.materials]
        if not old_mats:
            continue

        is_building = ob.name in ("TeaHouse", "Ghatta_MillHouse", "PostOffice")
        new_slot_map = {}
        new_mat_list = []

        def slot_for(pbr_name: str) -> int:
            if pbr_name not in new_slot_map:
                new_slot_map[pbr_name] = len(new_mat_list)
                new_mat_list.append(mats[pbr_name])
            return new_slot_map[pbr_name]

        # Decide semantic PBR material per polygon
        poly_targets = []
        for p in me.polygons:
            old_n = old_mats[min(p.material_index, len(old_mats) - 1)]
            if old_n == "GLOW_Window":
                target = "PBR_InteriorGlow"
            elif old_n == "GLOW_Lantern":
                target = "M_Glow"
            elif old_n == "PAL_BrickRed":
                # Sloped roof faces get real terracotta tiles; vertical walls get Newari brick
                target = "PBR_RoofTile" if (is_building and p.normal.z > 0.25) else "PBR_Brick"
            elif old_n == "PAL_Whitewash":
                target = "PBR_Plaster"
            elif old_n in ("PAL_TimberDark", "PAL_TimberLight"):
                target = "PBR_Timber"
            elif old_n in ("PAL_StoneWarm", "PAL_StoneShade"):
                target = "PBR_StoneWall"
            elif old_n == "PAL_Gold":
                target = "PBR_Brass"
            elif old_n in ("PAL_RockUnder", "PAL_RockDark"):
                target = "PBR_CliffRock"
            elif old_n in ("PAL_Snow", "PAL_SnowShade"):
                target = "PBR_Snow"
            elif old_n in ("PAL_Water", "PAL_WaterDeep"):
                target = "PBR_Water"
            else:
                # Keep accent colors (Mailbox red, stock cubes, etc.) on M_Vertex with baked vertex color!
                target = "M_Vertex"
            poly_targets.append((target, old_n))

        # Keep vertex colors for any M_Vertex polygons (Mailbox red, NoticeBoard cards, StockMatrix cubes)
        if any(t == "M_Vertex" for t, _ in poly_targets):
            col_attr = me.color_attributes.get("Col") or me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
            me.color_attributes.active_color = col_attr
            me.color_attributes.default_color_name = "Col"
            for p, (t, old_n) in zip(me.polygons, poly_targets):
                mat_old = bpy.data.materials.get(old_n)
                rgba = tuple(mat_old.diffuse_color) if mat_old else (0.8, 0.8, 0.8, 1.0)
                for li in p.loop_indices:
                    col_attr.data[li].color = rgba

        # Assign new material indices
        indices = [slot_for(t) for t, _ in poly_targets]
        me.materials.clear()
        for m in new_mat_list:
            me.materials.append(m)
        for p, idx in zip(me.polygons, indices):
            p.material_index = idx

        # Box-project world-scale UVs
        uv_scale = 0.55 if is_building else 0.72
        apply_box_uv(me, scale=uv_scale)
        me.update()

        # Add recessed reflective glass pane in front of building window polygons!
        if is_building and "PBR_InteriorGlow" in new_slot_map:
            glass_name = f"{ob.name}_Glass"
            old_g = bpy.data.objects.get(glass_name)
            if old_g:
                bpy.data.objects.remove(old_g, do_unlink=True)
            glow_idx = new_slot_map["PBR_InteriorGlow"]
            bm_g = bmesh.new()
            for p in me.polygons:
                if p.material_index == glow_idx and abs(p.normal.z) < 0.25:
                    offset = p.normal * 0.03
                    verts = [bm_g.verts.new(me.vertices[vi].co + offset) for vi in p.vertices]
                    bm_g.faces.new(verts)
            if len(bm_g.faces) > 0:
                bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
                me_g = bpy.data.meshes.new(glass_name)
                bm_g.to_mesh(me_g)
                bm_g.free()
                me_g.materials.append(mats["PBR_Glass"])
                apply_box_uv(me_g, scale=1.0)
                g_ob = bpy.data.objects.new(glass_name, me_g)
                g_ob.location = ob.location
                g_ob.rotation_euler = ob.rotation_euler
                for col in ob.users_collection:
                    col.objects.link(g_ob)
            else:
                bm_g.free()


def run():
    bpy.ops.wm.open_mainfile(filepath=SRC_BLEND)
    mats = make_all_pbr_materials()

    # 1. Sculpted terrain, hanging roots, wet streambed
    sculpt_terrain_and_roots(mats)

    # 2. Rebuild shared botanical meshes (all 69 instances update automatically!)
    if "MESH_Pine" in bpy.data.meshes:
        rebuild_botanical_pine(bpy.data.meshes["MESH_Pine"], mats)
    if "MESH_Laligurans" in bpy.data.meshes:
        rebuild_botanical_laligurans(bpy.data.meshes["MESH_Laligurans"], mats)
    if "MESH_Pipal" in bpy.data.meshes:
        rebuild_botanical_pipal(bpy.data.meshes["MESH_Pipal"], mats)
    if "MESH_TeaBush" in bpy.data.meshes:
        rebuild_botanical_tea_bush(bpy.data.meshes["MESH_TeaBush"], mats)

    # 3. Architectural PBR remapping + reflective glass panes
    remap_architectural_materials(mats)

    # Preserve M_Flag on flag strings with proper vertex colors
    for ob in list(bpy.data.objects):
        if ob.type == "MESH" and (ob.name.startswith("Flags_") or ob.name == "SummitFlag"):
            me = ob.data
            old_mats = [m.name if m else "" for m in me.materials]
            col_attr = me.color_attributes.get("Col") or me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
            me.color_attributes.active_color = col_attr
            me.color_attributes.default_color_name = "Col"
            for p in me.polygons:
                old_n = old_mats[min(p.material_index, len(old_mats) - 1)] if old_mats else ""
                m_old = bpy.data.materials.get(old_n)
                rgba = tuple(m_old.diffuse_color) if m_old else (0.9, 0.25, 0.2, 1.0)
                for li in p.loop_indices:
                    col_attr.data[li].color = rgba
            me.materials.clear()
            me.materials.append(mats["M_Flag"])
            for p in me.polygons:
                p.material_index = 0
            me.update()

    # Count final unique triangles
    seen = set()
    total_tris = 0
    for ob in bpy.data.objects:
        if ob.type == "MESH" and not any(c.name == "00_Reference" for c in ob.users_collection):
            if ob.data.name not in seen:
                seen.add(ob.data.name)
                ob.data.calc_loop_triangles()
                total_tris += len(ob.data.loop_triangles)

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print({"saved": OUT_BLEND, "unique_triangles": total_tris})


if __name__ == "__main__":
    run()
