"""Shared constants and helpers for the Himalayan Terrace Blender build."""

import math
import random
import bpy
from mathutils import Vector

BLEND_PATH = "/home/Livelyfun/Documents/mithi/blender/himalayan-terrace.blend"
RENDER_DIR = "/home/Livelyfun/Documents/mithi/blender/renders/checkpoints"

TOP_COLLECTIONS = [
    "00_Reference",
    "01_Island",
    "02_Backdrop",
    "03_Stations",
    "04_Vegetation",
    "05_Props",
    "06_Animated",
    "07_Hotspots",
    "08_CameraRig",
]

STATION_COLLECTIONS = [
    "ST1_TeaHouse",
    "ST2_Chortens",
    "ST3_Ghatta",
    "ST4_Stupa",
    "ST5_PostOffice",
    "ST6_Summit",
]

PALETTE = {
    "PAL_StoneWarm": "#E8DCC8",
    "PAL_StoneShade": "#BFAE95",
    "PAL_Whitewash": "#F4EFE6",
    "PAL_BrickRed": "#A2472F",
    "PAL_TimberDark": "#5B3A29",
    "PAL_TimberLight": "#8A5A3C",
    "PAL_TerraceGreen": "#7FA66A",
    "PAL_TeaGreen": "#4F7A4A",
    "PAL_GrassLight": "#A8C686",
    "PAL_Soil": "#8C6A4F",
    "PAL_RockUnder": "#6E6259",
    "PAL_RockDark": "#4A423C",
    "PAL_Snow": "#F7F9FC",
    "PAL_SnowShade": "#C9D6E8",
    "PAL_Water": "#6FB7C9",
    "PAL_WaterDeep": "#3E8AA0",
    "PAL_Gold": "#E0A93B",
    "PAL_Laligurans": "#D8434E",
    "PAL_MailRed": "#C8372D",
    "PAL_FlagBlue": "#2F6FB5",
    "PAL_FlagWhite": "#F4F4F0",
    "PAL_FlagRed": "#D2443A",
    "PAL_FlagGreen": "#3F9A5B",
    "PAL_FlagYellow": "#F2C230",
    "GLOW_Window": "#FFC873",
    "GLOW_Lantern": "#FF9F45",
}

rng = random.Random(42)


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(h: str) -> tuple[float, float, float, float]:
    h = h.lstrip("#")
    return tuple(srgb_to_linear(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)


def fresh_collection(name: str, parent=None):
    """Delete and recreate a collection so scripts are idempotent."""
    old = bpy.data.collections.get(name)
    if old:
        for ob in list(old.all_objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        for child in list(old.children):
            bpy.data.collections.remove(child)
        bpy.data.collections.remove(old)
    col = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(col)
    return col


def get_or_create_collection(name: str, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def link_only_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def assign_mat(obj, mat_name: str):
    mat = bpy.data.materials.get(mat_name)
    if mat is None:
        raise ValueError(f"Material not found: {mat_name}")
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def tag(obj, **props):
    for k, v in props.items():
        obj[k] = v


def look_at(obj, target: Vector):
    direction = target - obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    obj.rotation_euler = rot_quat.to_euler()


def add_empty(name: str, location, col, display_type="PLAIN_AXES", size=0.5, **props):
    ob = bpy.data.objects.new(name, None)
    ob.location = Vector(location)
    ob.empty_display_type = display_type
    ob.empty_display_size = size
    col.objects.link(ob)
    if props:
        tag(ob, **props)
    return ob
