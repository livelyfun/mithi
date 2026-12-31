"""Phase 6: Export flattened scene as Draco-compressed GLB with GPU instancing and custom extras."""

import json
import os
import bpy

GLB_PATH = "/home/Livelyfun/Documents/mithi/public/models/himalayan-terrace.glb"
STATS_PATH = "/home/Livelyfun/Documents/mithi/blender/export_stats.json"
EXPORT_COLLECTIONS = [
    "01_Island",
    "02_Backdrop",
    "03_Stations",
    "04_Vegetation",
    "05_Props",
    "06_Animated",
    "07_Hotspots",
    "08_CameraRig",
]


def run():
    if bpy.context.active_object and bpy.context.active_object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")

    # Collect object names FIRST so changing hide/select flags never mutates an active iterator
    names = []
    seen = set()
    for cname in EXPORT_COLLECTIONS:
        col = bpy.data.collections.get(cname)
        if not col:
            continue
        for ob in list(col.all_objects):
            if ob is not None and ob.name not in seen:
                seen.add(ob.name)
                names.append(ob.name)

    selected = 0
    for name in names:
        ob = bpy.data.objects.get(name)
        if ob is None:
            continue
        ob.hide_viewport = False
        ob.hide_set(False)
        ob.select_set(True)
        selected += 1

    os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_extras=True,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_gpu_instances=True,
        export_image_format="WEBP",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_color_quantization=10,
    )

    size_bytes = os.path.getsize(GLB_PATH)
    stats = {
        "glb_path": GLB_PATH,
        "selected_objects": selected,
        "size_bytes": size_bytes,
        "size_kb": round(size_bytes / 1024, 1),
        "size_mb": round(size_bytes / (1024 * 1024), 3),
    }
    with open(STATS_PATH, "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2)
    print(json.dumps(stats))


if __name__ == "__main__":
    run()
