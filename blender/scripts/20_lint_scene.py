"""Automated scene lint for the Himalayan Terrace .blend."""

import sys
import bpy

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

VALID_PROJECT_IDS = {
    "release-guardian",
    "stockpilot",
    "mpm-services",
    "water-factory-erp",
    "ai-reel-studio",
    "stockmatrix",
    "nepal-clients",
}
VALID_SKILL_IDS = {"languages", "frontend", "backend", "data", "ai-rag", "devops-qa"}
VALID_JOURNEY_IDS = {"schooling", "bit-degree", "how-i-work"}


def run():
    errors = []
    warnings = []

    # 1. Check required collections
    for name in C.TOP_COLLECTIONS:
        if name not in bpy.data.collections:
            errors.append(f"Missing top collection: {name}")
    for name in C.STATION_COLLECTIONS:
        if name not in bpy.data.collections:
            errors.append(f"Missing station collection: {name}")

    # 2. Check camera stops & looks
    for i in range(7):
        if f"CAM_Stop_{i:02d}" not in bpy.data.objects:
            errors.append(f"Missing CAM_Stop_{i:02d}")
        if f"CAM_Look_{i:02d}" not in bpy.data.objects:
            errors.append(f"Missing CAM_Look_{i:02d}")

    # 3. Inspect exported mesh objects
    ref_col = bpy.data.collections.get("00_Reference")
    ref_objs = set(ref_col.all_objects) if ref_col else set()
    total_tris = 0
    seen_meshes = set()
    col_tris = {}

    for ob in bpy.data.objects:
        if ob in ref_objs:
            continue
        if ob.type != "MESH":
            continue

        # Check unapplied non-uniform scale
        sx, sy, sz = ob.scale
        if abs(sx - sy) > 1e-3 or abs(sy - sz) > 1e-3 or abs(sx - 1.0) > 1e-3:
            warnings.append(f"Unapplied scale on {ob.name}: {tuple(round(v, 3) for v in ob.scale)}")

        # Check materials
        for slot in ob.material_slots:
            if slot.material and not (
                slot.material.name.startswith("PAL_") or slot.material.name.startswith("GLOW_")
            ):
                errors.append(f"Non-palette material on {ob.name}: {slot.material.name}")

        # Count triangles (unique datablocks)
        me = ob.data
        if me.name not in seen_meshes:
            seen_meshes.add(me.name)
            me.calc_loop_triangles()
            tri_count = len(me.loop_triangles)
            total_tris += tri_count
            cname = ob.users_collection[0].name if ob.users_collection else "unassigned"
            col_tris[cname] = col_tris.get(cname, 0) + tri_count

        # Check interactive tags
        role = ob.get("role")
        if role in ("workbench", "prayerWheel", "chorten"):
            item_id = ob.get("itemId")
            if not item_id:
                errors.append(f"Interactive object {ob.name} missing itemId")
            elif role == "workbench" and item_id not in VALID_PROJECT_IDS:
                errors.append(f"Unknown project itemId on {ob.name}: {item_id}")
            elif role == "prayerWheel" and item_id not in VALID_SKILL_IDS:
                errors.append(f"Unknown skill itemId on {ob.name}: {item_id}")
            elif role == "chorten" and item_id not in VALID_JOURNEY_IDS:
                errors.append(f"Unknown journey itemId on {ob.name}: {item_id}")

    if total_tris > 90000:
        errors.append(f"Unique triangle budget exceeded: {total_tris} > 90000")

    return {
        "ok": len(errors) == 0,
        "unique_triangles": total_tris,
        "triangles_by_collection": col_tris,
        "errors": errors,
        "warnings": warnings,
    }


if __name__ == "__main__":
    print(run())
