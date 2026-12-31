"""Rebuild high-resolution eroded Himalayan mountain backdrop for smooth GPU triplanar PBR blending."""

import math
import bpy
import bmesh
from mathutils import Vector, noise


def _rot2(x, y, ang):
    ca = math.cos(ang)
    sa = math.sin(ang)
    return x * ca - y * sa, x * sa + y * ca


def ridged_fbm(x, y, seed, octaves=4):
    """Domain-warped ridged multifractal noise producing sharp Himalayan arêtes and glacial ridges."""
    # Gentle domain warp to curve ridges organically like tectonic folding
    wx = noise.noise(Vector((x * 0.018 + 3.1, y * 0.018 - 1.7, seed))) * 14.0
    wy = noise.noise(Vector((x * 0.018 - 4.3, y * 0.018 + 2.9, seed + 11.3))) * 14.0
    px = x + wx
    py = y + wy

    value = 0.0
    weight = 1.0
    amp = 0.56
    freq = 0.022
    norm = 0.0
    for i in range(octaves):
        n = noise.noise(Vector((px * freq, py * freq, seed + i * 7.13)))
        # Ridge crease: 1 - |n| squared, sharpened for knife-edge crests
        signal = 1.0 - abs(n)
        signal = signal * signal
        signal *= weight
        weight = max(0.25, min(1.0, signal * 1.9))
        value += signal * amp
        norm += amp
        # Rotate each octave to avoid grid alignment
        px, py = _rot2(px, py, 0.67)
        freq *= 2.08
        amp *= 0.48
    return value / max(norm, 1e-6)


def glacial_gully_carve(x, y, seed):
    """Carve vertical/radiating glacial cirques and chutes along steep flanks."""
    n1 = abs(noise.noise(Vector((x * 0.065, y * 0.045, seed + 23.1))))
    n2 = abs(noise.noise(Vector((x * 0.14, y * 0.09, seed + 41.7))))
    chute = (1.0 - n1) ** 2.2 * 0.65 + (1.0 - n2) ** 2.0 * 0.35
    return chute


def apply_box_uv(me, scale=0.04):
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv_layer = me.uv_layers.active.data
    verts = me.vertices
    for poly in me.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            co = verts[me.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer[li].uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                uv_layer[li].uv = (co.y * scale, co.z * scale)
            else:
                uv_layer[li].uv = (co.x * scale, co.z * scale)


def get_or_create_mountain_mat():
    mat = bpy.data.materials.get("PBR_Mountain")
    if mat is None:
        mat = bpy.data.materials.new(name="PBR_Mountain")
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.72, 0.75, 0.80, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.88
    return mat


def build_eroded_ridge(name, center_x, center_y, span_x, depth_y, base_z, peaks, seg_x, seg_y, seed, col, mat):
    """Build a smooth-shaded high-res mountain massif with ridged multifractal arêtes and glacial gullies."""
    bm = bmesh.new()
    grid = []

    for iy in range(seg_y + 1):
        ty = iy / seg_y
        row = []
        for ix in range(seg_x + 1):
            tx = ix / seg_x
            x = center_x + (tx - 0.5) * span_x
            y = center_y + (ty - 0.5) * depth_y

            # Smooth envelope drops cleanly below the sea of clouds on all sides
            env_y = math.sin(ty * math.pi) ** 0.78
            env_x = math.sin(tx * math.pi) ** 0.72
            env = env_x * env_y

            # Blend peaks using smooth max (LogSumExp-style) + sharp arête spines
            peak_h = 0.0
            for px, py, ph, pr, ridge_ang in peaks:
                dx = x - px
                dy = y - py
                rx, ry = _rot2(dx, dy, ridge_ang)
                # Elongated ridge crest along local X, steeper across Y
                nx = rx / pr
                ny = ry / (pr * 0.58)
                # Slight ridge spine warping
                spine = noise.noise(Vector((x * 0.032, y * 0.032, seed + 2.3))) * 0.16
                d = math.sqrt(nx * nx + (ny + spine) * (ny + spine))
                if d < 1.28:
                    falloff = max(0.0, 1.0 - d / 1.28)
                    # Concave glacial flank profile: steeper near the sharp summit
                    contrib = (falloff ** 1.38) * ph
                    # Smooth union so neighbouring peaks form believable saddles/cols
                    k = 6.5
                    if peak_h == 0.0:
                        peak_h = contrib
                    else:
                        m = max(peak_h, contrib)
                        peak_h = m + math.log(math.exp((peak_h - m) / k) + math.exp((contrib - m) / k)) * k - k * 0.18

            rfbm = ridged_fbm(x, y, seed, octaves=4)
            gully = glacial_gully_carve(x, y, seed)
            detail_amp = 7.5 + peak_h * 0.14
            gully_carve = gully * (2.0 + peak_h * 0.065)

            # Secondary shoulder foothills rising gently from base_z
            foothill = (0.3 + 0.7 * rfbm) * 8.0 * env_y
            height = peak_h + rfbm * detail_amp - gully_carve + foothill
            height = max(0.0, height) * (0.12 + 0.88 * env_x) * (env_y ** 0.52)

            z = base_z + height
            if iy == 0 or iy == seg_y or ix == 0 or ix == seg_x:
                z = base_z
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for iy in range(seg_y):
        for ix in range(seg_x):
            v00 = grid[iy][ix]
            v10 = grid[iy][ix + 1]
            v11 = grid[iy + 1][ix + 1]
            v01 = grid[iy + 1][ix]
            f = bm.faces.new([v00, v10, v11, v01])
            f.smooth = True
            f.material_index = 0

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    me.materials.append(mat)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    apply_box_uv(me, scale=0.04)
    me.update()

    ob = bpy.data.objects.new(name, me)
    ob.data = me
    col.objects.link(ob)
    return ob


def run():
    col = bpy.data.collections.get("02_Backdrop")
    if col is None:
        col = bpy.data.collections.new("02_Backdrop")
        bpy.context.scene.collection.children.link(col)

    # Remove old low-poly mountain meshes cleanly
    old_objs = list(col.objects)
    for ob in old_objs:
        me = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
            bpy.data.meshes.remove(me)

    mat = get_or_create_mountain_mat()

    # Main 5-peak Kanchenjunga massif, base dropped to z=-58 deep beneath the cloud sea
    build_eroded_ridge(
        "Mtn_Kanchenjunga",
        center_x=0.0, center_y=176.0, span_x=205.0, depth_y=72.0, base_z=-58.0,
        peaks=[
            (-60.0, 173.0, 44.0, 34.0, 0.25),   # Yalung shoulder
            (-29.0, 176.0, 50.0, 38.0, -0.18),  # West peak
            (0.0, 180.0, 56.0, 44.0, 0.12),     # Main Kanchenjunga summit (~z=+10..+14)
            (30.0, 175.0, 51.0, 39.0, -0.22),   # Central/South twin
            (60.0, 178.0, 45.0, 34.0, 0.30),    # East bastion
        ],
        seg_x=110, seg_y=48, seed=1.4, col=col, mat=mat,
    )

    # Flanking western ridge for sweeping layered alpine depth
    build_eroded_ridge(
        "Mtn_RidgeLeft",
        center_x=-96.0, center_y=156.0, span_x=140.0, depth_y=58.0, base_z=-58.0,
        peaks=[
            (-126.0, 158.0, 38.0, 36.0, 0.32),
            (-88.0, 155.0, 44.0, 40.0, -0.16),
            (-54.0, 160.0, 36.0, 30.0, 0.20),
        ],
        seg_x=72, seg_y=32, seed=4.2, col=col, mat=mat,
    )

    # Flanking eastern ridge (kept clear below the NASA cratered moon)
    build_eroded_ridge(
        "Mtn_RidgeRight",
        center_x=98.0, center_y=160.0, span_x=140.0, depth_y=58.0, base_z=-58.0,
        peaks=[
            (56.0, 162.0, 34.0, 30.0, -0.25),
            (90.0, 158.0, 42.0, 40.0, 0.18),
            (128.0, 161.0, 36.0, 36.0, -0.30),
        ],
        seg_x=72, seg_y=32, seed=7.9, col=col, mat=mat,
    )

    bpy.ops.wm.save_mainfile()
    bounds = {
        ob.name: [round(min(v.co.z for v in ob.data.vertices), 2), round(max(v.co.z for v in ob.data.vertices), 2)]
        for ob in col.objects if ob.type == "MESH"
    }
    total_tris = sum(len(ob.data.polygons) * 2 for ob in col.objects if ob.type == "MESH")
    return {"collection": "02_Backdrop", "objects": len(col.objects), "approx_tris": total_tris, "z_bounds": bounds}


if __name__ == "__main__":
    print(run())
