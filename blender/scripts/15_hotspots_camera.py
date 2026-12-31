"""Phase 5: Hotspot anchor empties and finalized camera rig with intermediate via points."""

import sys
import bpy
from mathutils import Vector

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def run():
    hs_col = C.fresh_collection("07_Hotspots")

    # Station-level hotspot anchors (placed above landmarks for HTML labels)
    station_hs = [
        ("HS_about", (0.2, -7.8, 6.2), "about"),
        ("HS_services", (3.4, -8.8, 3.6), "services"),
        ("HS_journey", (7.7, -1.1, 4.9), "journey"),
        ("HS_projects", (6.5, 5.4, 7.6), "projects"),
        ("HS_skills", (-6.4, 1.0, 11.4), "skills"),
        ("HS_contact", (-5.0, 6.8, 10.6), "contact"),
        ("HS_summit", (0.0, 7.2, 14.2), "summit"),
    ]
    for name, loc, sec in station_hs:
        C.add_empty(name, loc, hs_col, display_type="SINGLE_ARROW", size=0.45,
                    role="hotspot", sectionId=sec)

    # Per-item hotspots derived directly from placed objects
    count = len(station_hs)
    for ob in list(bpy.data.objects):
        role = ob.get("role")
        item_id = ob.get("itemId")
        sec = ob.get("sectionId")
        if role == "workbench" and item_id:
            C.add_empty(f"HS_project_{item_id}", ob.location + Vector((0, 0, 1.55)), hs_col,
                        display_type="PLAIN_AXES", size=0.25, role="hotspot", sectionId=sec, itemId=item_id)
            count += 1
        elif role == "prayerWheel" and item_id:
            C.add_empty(f"HS_skill_{item_id}", ob.location + Vector((0, 0, 1.65)), hs_col,
                        display_type="PLAIN_AXES", size=0.25, role="hotspot", sectionId=sec, itemId=item_id)
            count += 1
        elif role == "chorten" and item_id:
            C.add_empty(f"HS_journey_{item_id}", ob.location + Vector((0, 0, 2.85)), hs_col,
                        display_type="PLAIN_AXES", size=0.25, role="hotspot", sectionId=sec, itemId=item_id)
            count += 1
        elif role in ("mailbox", "parcelCV", "noticeBoard", "menuBoard") and item_id:
            C.add_empty(f"HS_{role}", ob.location + Vector((0, 0, 1.95)), hs_col,
                        display_type="PLAIN_AXES", size=0.25, role="hotspot", sectionId=sec, itemId=item_id)
            count += 1

    # Finalized camera rig (smooth headroom on every stop)
    cam_col = C.fresh_collection("08_CameraRig")
    stops = [
        (0, (0.0, -96.0, 24.0), (0.0, 2.0, 2.2), "hero", 28.0, 0.30),
        (1, (5.2, -26.8, 6.4), (0.8, -7.8, 3.2), "about", 28.0, 0.35),
        (2, (24.5, -11.5, 7.2), (7.6, -1.0, 2.8), "journey", 28.0, 0.35),
        (3, (19.5, -11.2, 8.8), (7.2, 4.4, 4.0), "projects", 28.0, 0.35),
        (4, (-22.5, -15.5, 11.4), (-6.4, 1.0, 7.6), "skills", 28.0, 0.35),
        (5, (-21.0, -6.5, 12.6), (-4.6, 6.8, 8.0), "contact", 28.0, 0.35),
        (6, (12.5, -21.0, 18.2), (0.0, 7.2, 10.6), "summit", 28.0, 0.40),
    ]
    for i, pos, look, section, fov, dwell in stops:
        s_ob = C.add_empty(f"CAM_Stop_{i:02d}", pos, cam_col, display_type="SPHERE", size=0.65,
                           section=section, fov=fov, dwell=dwell)
        C.add_empty(f"CAM_Look_{i:02d}", look, cam_col, display_type="PLAIN_AXES", size=0.65,
                    section=section)
        C.look_at(s_ob, Vector(look))

    # Smooth arc via-points for sweeping camera travel between opposite sides of the island
    vias = [
        ("CAM_Via_3to4_South", (2.0, -28.0, 14.5)),
        ("CAM_Via_5to6_NorthWest", (-8.5, -18.5, 17.5)),
    ]
    for name, loc in vias:
        C.add_empty(name, loc, cam_col, display_type="CUBE", size=0.45)

    bpy.ops.wm.save_mainfile()
    return {"hotspots": count, "camera_stops": len(stops), "vias": len(vias)}


if __name__ == "__main__":
    print(run())
