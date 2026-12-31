"""Phase 0: Initialize clean Blender scene, collections, dawn sky, sun, and save .blend."""

import os
import sys
import math
import bpy
from mathutils import Vector

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def run():
    scn = bpy.context.scene

    # Remove default objects (NEVER call read_factory_settings — that unloads MCP!)
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)

    # Units & render settings
    scn.unit_settings.system = "METRIC"
    scn.unit_settings.scale_length = 1.0
    scn.render.engine = "BLENDER_EEVEE"
    scn.view_settings.view_transform = "AgX"
    scn.view_settings.look = "None"
    scn.view_settings.exposure = 0.0
    scn.render.resolution_x = 1920
    scn.render.resolution_y = 1080
    scn.render.film_transparent = False
    scn.render.image_settings.file_format = "PNG"

    # Collection tree
    cols = {}
    for name in C.TOP_COLLECTIONS:
        cols[name] = C.fresh_collection(name)

    st_parent = cols["03_Stations"]
    for st_name in C.STATION_COLLECTIONS:
        cols[st_name] = C.fresh_collection(st_name, parent=st_parent)

    ref_col = cols["00_Reference"]

    # Dawn sky world shader (horizon #F6C9A8 -> zenith #8FB8DE)
    world = scn.world or bpy.data.worlds.new("World_Dawn")
    scn.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    n_out = nt.nodes.new("ShaderNodeOutputWorld")
    n_out.location = (500, 0)
    n_bg = nt.nodes.new("ShaderNodeBackground")
    n_bg.location = (250, 0)
    n_bg.inputs["Strength"].default_value = 0.9

    n_ramp = nt.nodes.new("ShaderNodeValToRGB")
    n_ramp.location = (-50, 0)
    elems = n_ramp.color_ramp.elements
    elems[0].position = 0.48
    elems[0].color = C.hex_rgba("#F6C9A8")  # warm dawn horizon
    elems[1].position = 0.68
    elems[1].color = C.hex_rgba("#8FB8DE")  # cool morning sky

    n_sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    n_sep.location = (-280, 0)
    n_tex = nt.nodes.new("ShaderNodeTexCoord")
    n_tex.location = (-500, 0)

    nt.links.new(n_tex.outputs["Generated"], n_sep.inputs["Vector"])
    nt.links.new(n_sep.outputs["Z"], n_ramp.inputs["Fac"])
    nt.links.new(n_ramp.outputs["Color"], n_bg.inputs["Color"])
    nt.links.new(n_bg.outputs["Background"], n_out.inputs["Surface"])

    # Warm dawn sun in 00_Reference
    sun_data = bpy.data.lights.new("Sun_Dawn", type="SUN")
    sun_data.energy = 3.2
    sun_data.color = C.hex_rgba("#FFE2C0")[:3]
    sun_data.angle = math.radians(3.5)
    sun = bpy.data.objects.new("Sun_Dawn", sun_data)
    sun.location = Vector((-18.0, -24.0, 26.0))
    C.look_at(sun, Vector((0.0, 0.0, 3.0)))
    ref_col.objects.link(sun)

    # Soft cool fill light so shadows read cleanly in greybox
    fill_data = bpy.data.lights.new("Fill_Sky", type="SUN")
    fill_data.energy = 0.65
    fill_data.color = C.hex_rgba("#9FBCE0")[:3]
    fill_data.angle = math.radians(25.0)
    fill_data.use_shadow = False
    fill = bpy.data.objects.new("Fill_Sky", fill_data)
    fill.location = Vector((20.0, 18.0, 20.0))
    C.look_at(fill, Vector((0.0, 0.0, 3.0)))
    ref_col.objects.link(fill)

    # Preview camera in 00_Reference
    cam_data = bpy.data.cameras.new("Cam_Preview")
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(28.0)
    cam_data.clip_start = 0.2
    cam_data.clip_end = 500.0
    cam = bpy.data.objects.new("Cam_Preview", cam_data)
    cam.location = Vector((0.0, -58.0, 21.0))
    C.look_at(cam, Vector((0.0, 0.0, 4.2)))
    ref_col.objects.link(cam)
    scn.camera = cam

    os.makedirs(os.path.dirname(C.BLEND_PATH), exist_ok=True)
    os.makedirs(C.RENDER_DIR, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=C.BLEND_PATH)
    return {
        "saved": C.BLEND_PATH,
        "collections": [c.name for c in bpy.data.collections],
        "engine": scn.render.engine,
        "view_transform": scn.view_settings.view_transform,
    }


if __name__ == "__main__":
    print(run())
