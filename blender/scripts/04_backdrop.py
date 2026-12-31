"""Phase 2: Sweeping low-poly Kanchenjunga Himalayan backdrop pushed back to frame the dawn sky."""

import math
import sys
import bpy
import bmesh
from mathutils import Vector, noise

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def build_ridge_mesh(name, center_x, center_y, span_x, depth_y, base_z, peaks, seg_x, seg_y, seed, col):
    """Build a jagged low-poly mountain range with snow caps on upper/south faces."""
    bm = bmesh.new()
    grid = []
    for iy in range(seg_y + 1):
        ty = iy / seg_y  # 0 = front (south), 1 = back (north)
        row = []
        for ix in range(seg_x + 1):
            tx = ix / seg_x  # 0..1 across width
            x = center_x + (tx - 0.5) * span_x
            y = center_y + (ty - 0.5) * depth_y

            # Envelope drops to base_z at front, back, and far left/right
            env_y = math.sin(ty * math.pi) ** 0.85
            env_x = math.sin(tx * math.pi) ** 0.45

            # Sum triangular mountain peaks
            h = 0.0
            for px, py, ph, pr in peaks:
                dx = (x - px) / pr
                dy = (y - py) / (pr * 0.65)
                d = math.sqrt(dx * dx + dy * dy)
                if d < 1.0:
                    ridge = (1.0 - d) ** 1.25 * ph
                    h = max(h, ridge)

            n1 = noise.noise(Vector((x * 0.045, y * 0.045, seed)))
            n2 = noise.noise(Vector((x * 0.11, y * 0.11, seed + 5.7))) * 0.35
            z = base_z + (h + max(0.0, (n1 + n2) * 9.0 + 4.0) * env_y) * env_x
            # Keep ridge front/edges cleanly grounded below horizon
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
            f.calc_center_median()
            cz = f.calc_center_median().z
            ny = f.normal.y
            # Material slots: 0=Snow, 1=SnowShade, 2=RockUnder, 3=RockDark
            if cz > base_z + 36.0:
                f.material_index = 0 if ny <= 0.15 else 1
            elif cz > base_z + 25.0:
                f.material_index = 1 if (ny > 0.05 or cz < base_z + 31.0) else 0
            elif cz > base_z + 14.0:
                f.material_index = 2
            else:
                f.material_index = 3

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = bpy.data.objects.new(name, me)
    for m in ("PAL_Snow", "PAL_SnowShade", "PAL_RockUnder", "PAL_RockDark"):
        ob.data.materials.append(bpy.data.materials[m])
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    ob.data.update()
    col.objects.link(ob)
    return ob


def update_hero_camera():
    s0 = bpy.data.objects.get("CAM_Stop_00")
    l0 = bpy.data.objects.get("CAM_Look_00")
    if s0 and l0:
        s0.location = Vector((0.0, -96.0, 24.0))
        l0.location = Vector((0.0, 2.0, 2.2))
        C.look_at(s0, l0.location)


def run():
    col = C.fresh_collection("02_Backdrop")

    # Distant Kanchenjunga massif — pushed far north so warm sky & clouds fill upper frame
    build_ridge_mesh(
        "Mtn_Kanchenjunga",
        center_x=0.0, center_y=176.0, span_x=175.0, depth_y=64.0, base_z=-36.0,
        peaks=[
            (-26.0, 174.0, 44.0, 38.0),
            (0.0, 180.0, 56.0, 46.0),   # main Kanchenjunga summit framed below top edge
            (28.0, 175.0, 46.0, 36.0),
            (54.0, 178.0, 38.0, 30.0),
        ],
        seg_x=36, seg_y=12, seed=1.4, col=col,
    )

    # Flanking ridges slightly wider & lower for layered aerial depth
    build_ridge_mesh(
        "Mtn_RidgeLeft",
        center_x=-92.0, center_y=158.0, span_x=120.0, depth_y=52.0, base_z=-36.0,
        peaks=[
            (-112.0, 160.0, 46.0, 36.0),
            (-76.0, 156.0, 52.0, 38.0),
            (-48.0, 162.0, 38.0, 28.0),
        ],
        seg_x=24, seg_y=10, seed=4.2, col=col,
    )

    build_ridge_mesh(
        "Mtn_RidgeRight",
        center_x=94.0, center_y=162.0, span_x=125.0, depth_y=52.0, base_z=-36.0,
        peaks=[
            (52.0, 164.0, 36.0, 28.0),
            (84.0, 160.0, 51.0, 38.0),
            (118.0, 162.0, 44.0, 34.0),
        ],
        seg_x=24, seg_y=10, seed=7.9, col=col,
    )

    update_hero_camera()
    bpy.ops.wm.save_mainfile()
    return {"collection": "02_Backdrop", "objects": len(col.all_objects)}


if __name__ == "__main__":
    print(run())
