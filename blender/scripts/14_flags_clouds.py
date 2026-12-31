"""Phase 4: 8 catenary prayer-flag strings (authentic lungta order), 10 puffy clouds & 4 outer floating rocks."""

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

# Authentic Himalayan lungta prayer-flag order: Blue, White, Red, Green, Yellow
FLAG_ORDER = [
    "PAL_FlagBlue",
    "PAL_FlagWhite",
    "PAL_FlagRed",
    "PAL_FlagGreen",
    "PAL_FlagYellow",
]


def build_flag_string(name, p0, p1, sag, n_flags, col, phase_seed=0):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    p0 = Vector(p0)
    p1 = Vector(p1)
    span_vec = p1 - p0
    tangent = span_vec.normalized()
    # Slight side tilt so flags catch wind
    side = tangent.cross(Vector((0.0, 0.0, 1.0))).normalized()

    # Thin string rope (material index 5 = TimberDark)
    rope_segs = max(8, n_flags + 2)
    rope_r = 0.02
    prev_ring = None
    for i in range(rope_segs + 1):
        t = i / rope_segs
        pt = p0.lerp(p1, t)
        pt.z -= sag * 4.0 * t * (1.0 - t)
        ring = [
            bm.verts.new(pt + side * rope_r),
            bm.verts.new(pt + Vector((0, 0, rope_r))),
            bm.verts.new(pt - side * rope_r),
            bm.verts.new(pt - Vector((0, 0, rope_r))),
        ]
        if prev_ring:
            for k in range(4):
                nk = (k + 1) % 4
                f = bm.faces.new([prev_ring[k], prev_ring[nk], ring[nk], ring[k]])
                f.material_index = 5
        prev_ring = ring

    # Hanging rectangular cloth flags with UV.x = position along string, UV.y = 0 top / 1 bottom
    flag_w = min(0.32, (span_vec.length / max(1, n_flags)) * 0.72)
    flag_h = 0.40
    for i in range(n_flags):
        t_c = (i + 0.5) / n_flags
        t0 = t_c - (flag_w * 0.5) / span_vec.length
        t1 = t_c + (flag_w * 0.5) / span_vec.length
        top0 = p0.lerp(p1, t0)
        top1 = p0.lerp(p1, t1)
        top0.z -= sag * 4.0 * t0 * (1.0 - t0)
        top1.z -= sag * 4.0 * t1 * (1.0 - t1)

        sway = math.sin(i * 1.1 + phase_seed) * 0.09
        bot0 = top0 + Vector((0, 0, -flag_h)) + side * sway
        bot1 = top1 + Vector((0, 0, -flag_h)) + side * (sway * 0.9)

        vt0 = bm.verts.new(top0)
        vt1 = bm.verts.new(top1)
        vb1 = bm.verts.new(bot1)
        vb0 = bm.verts.new(bot0)
        f = bm.faces.new([vt0, vt1, vb1, vb0])
        f.material_index = i % 5
        for loop, uv in zip(f.loops, ((t0, 0.0), (t1, 0.0), (t1, 1.0), (t0, 1.0))):
            loop[uv_layer].uv = uv

    bmesh.ops.solidify(bm, geom=[f for f in bm.faces if f.material_index < 5], thickness=0.02)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    for m in FLAG_ORDER + ["PAL_TimberDark"]:
        ob.data.materials.append(bpy.data.materials[m])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    C.tag(ob, role="flag", anim="sway")
    col.objects.link(ob)
    return ob


def build_cloud(name, center_xyz, scale_f, seed, col):
    rng = random.Random(seed)
    bm = bmesh.new()
    # Merge 4-5 faceted icosphere puffs into one soft low-poly cloud
    puffs = [
        ((0.0, 0.0, 0.0), 1.35 * scale_f, (1.25, 0.95, 0.65)),
        ((-1.15 * scale_f, 0.1 * scale_f, -0.15 * scale_f), 0.98 * scale_f, (1.1, 0.9, 0.62)),
        ((1.18 * scale_f, -0.05 * scale_f, -0.12 * scale_f), 1.05 * scale_f, (1.15, 0.9, 0.60)),
        ((0.42 * scale_f, 0.25 * scale_f, 0.42 * scale_f), 0.85 * scale_f, (1.05, 0.9, 0.72)),
    ]
    if rng.random() < 0.7:
        puffs.append(((-0.38 * scale_f, -0.22 * scale_f, 0.35 * scale_f), 0.78 * scale_f, (1.0, 0.9, 0.72)))
    for off, rad, sc in puffs:
        mat = Matrix.Translation(off) @ Matrix.Diagonal((*sc, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rad, matrix=mat)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    ob.location = Vector(center_xyz)
    C.assign_mat(ob, "PAL_Snow" if seed % 2 == 0 else "PAL_Whitewash")
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    C.tag(ob, role="cloud", anim="drift")
    col.objects.link(ob)
    return ob


def build_float_rock(name, loc, rad, seed, col):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rad)
    for v in bm.verts:
        n = noise.noise(v.co * 1.9 + Vector((seed, 0, 0)))
        v.co = Vector((v.co.x * (1.0 + n * 0.25), v.co.y * (1.0 + n * 0.25), v.co.z * (0.72 + n * 0.25)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = Vector(loc)
    C.assign_mat(ob, "PAL_RockUnder" if seed % 2 == 0 else "PAL_RockDark")
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    C.tag(ob, role="floatRock", anim="bob")
    col.objects.link(ob)
    return ob


def run():
    col = C.fresh_collection("06_Animated")

    # 8 iconic catenary prayer-flag strings radiating from the Summit & connecting stations
    strings = [
        ("Flags_01", (0.0, 7.2, 13.0), (-5.0, 6.8, 10.1), 0.72, 12, 1),   # Summit -> Post Office
        ("Flags_02", (0.0, 7.2, 13.0), (-6.4, 1.0, 10.7), 1.05, 16, 2),   # Summit -> Stupa spire
        ("Flags_03", (0.0, 7.2, 13.0), (6.45, 5.65, 7.2), 1.20, 18, 3),   # Summit -> Ghatta roof
        ("Flags_04", (-6.4, 1.0, 10.7), (-5.0, 6.8, 10.0), 0.75, 12, 4),  # Stupa -> Post Office
        ("Flags_05", (-6.4, 1.0, 9.2), (0.2, -7.8, 6.6), 1.35, 20, 5),    # Stupa -> Tea House
        ("Flags_06", (0.2, -7.8, 6.6), (7.0, -3.2, 4.3), 1.00, 16, 6),    # Tea House -> Chorten 1
        ("Flags_07", (7.0, -3.2, 4.3), (8.1, 1.0, 4.3), 0.60, 10, 7),     # Chorten 1 -> Chorten 3
        ("Flags_08", (8.1, 1.0, 4.3), (6.45, 5.65, 6.8), 0.72, 12, 8),    # Chorten 3 -> Ghatta
    ]
    for args in strings:
        build_flag_string(*args[:5], col, phase_seed=args[5])

    # 10 puffy drifting clouds framing the island, waterfall base & mountain horizon
    clouds = [
        ("Clouds_01", (-18.5, -2.0, 12.5), 1.45, 11),
        ("Clouds_02", (19.5, 2.0, 11.2), 1.65, 12),
        ("Clouds_03", (-15.0, 16.0, 15.8), 1.95, 13),
        ("Clouds_04", (17.5, 18.0, 16.5), 1.85, 14),
        ("Clouds_05", (14.2, 3.8, -7.8), 1.75, 15),   # misty cloud beneath waterfall!
        ("Clouds_06", (16.4, 4.2, -7.0), 1.25, 16),
        ("Clouds_07", (-12.8, 6.0, -4.2), 1.35, 17),
        ("Clouds_08", (0.0, 34.0, 19.5), 2.45, 18),
        ("Clouds_09", (-28.0, 38.0, 21.0), 2.65, 19),
        ("Clouds_10", (31.0, 34.0, 18.5), 2.55, 20),
    ]
    for name, loc, sc, seed in clouds:
        build_cloud(name, loc, sc, seed, col)

    # 4 outer floating rocks
    for i, (loc, rad) in enumerate([
        ((-16.2, -6.0, -1.8), 0.92),
        ((15.8, -4.5, -2.4), 0.78),
        ((-14.5, 10.5, 1.2), 0.85),
        ((16.5, 9.8, 0.5), 0.68),
    ]):
        build_float_rock(f"FloatRock_{i+1:02d}", loc, rad, 30 + i, col)

    bpy.ops.wm.save_mainfile()
    return {"collection": "06_Animated", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
