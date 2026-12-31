"""Phase 5: Day (dawn) and Night look-dev presets for Blender preview renders."""

import math
import sys
import bpy
from mathutils import Vector

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C

PRESETS = {
    "day": {
        "horizon": "#F6C9A8",
        "zenith": "#8FB8DE",
        "bg_strength": 1.0,
        "sun_color": "#FFE2C0",
        "sun_energy": 3.2,
        "sun_pos": (-18.0, -24.0, 26.0),
        "fill_color": "#9FBCE0",
        "fill_energy": 0.65,
        "glow_window": 0.85,
        "glow_lantern": 1.15,
        "exposure": 0.0,
    },
    "night": {
        "horizon": "#2B3440",
        "zenith": "#141B2D",
        "bg_strength": 0.72,
        "sun_color": "#9DB4FF",
        "sun_energy": 0.72,
        "sun_pos": (18.0, -18.0, 30.0),
        "fill_color": "#384B78",
        "fill_energy": 0.24,
        "glow_window": 4.2,
        "glow_lantern": 5.0,
        "exposure": 0.25,
    },
}


def set_emission(mat_name: str, strength: float):
    mat = bpy.data.materials.get(mat_name)
    if not mat or not mat.use_nodes:
        return
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED" and "Emission Strength" in n.inputs:
            n.inputs["Emission Strength"].default_value = strength


def apply_preset(mode: str = "day"):
    if mode not in PRESETS:
        raise ValueError(f"Unknown preset: {mode}")
    p = PRESETS[mode]
    scn = bpy.context.scene
    scn.view_settings.exposure = p["exposure"]

    # World sky gradient centered tightly on camera view direction around horizon!
    world = scn.world or bpy.data.worlds.new("World_Himalayan")
    scn.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    n_out = nt.nodes.new("ShaderNodeOutputWorld")
    n_out.location = (520, 0)
    n_bg = nt.nodes.new("ShaderNodeBackground")
    n_bg.location = (280, 0)
    n_bg.inputs["Strength"].default_value = p["bg_strength"]

    n_ramp = nt.nodes.new("ShaderNodeValToRGB")
    n_ramp.location = (-40, 0)
    elems = n_ramp.color_ramp.elements
    elems[0].position = 0.42
    elems[0].color = C.hex_rgba(p["horizon"])
    elems[1].position = 0.54
    elems[1].color = C.hex_rgba(p["zenith"])

    n_sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    n_sep.location = (-280, 0)
    n_tex = nt.nodes.new("ShaderNodeTexCoord")
    n_tex.location = (-500, 0)

    nt.links.new(n_tex.outputs["Generated"], n_sep.inputs["Vector"])
    nt.links.new(n_sep.outputs["Z"], n_ramp.inputs["Fac"])
    nt.links.new(n_ramp.outputs["Color"], n_bg.inputs["Color"])
    nt.links.new(n_bg.outputs["Background"], n_out.inputs["Surface"])

    # Update sun & fill lights in 00_Reference
    sun = bpy.data.objects.get("Sun_Dawn")
    if sun and sun.type == "LIGHT":
        sun.data.color = C.hex_rgba(p["sun_color"])[:3]
        sun.data.energy = p["sun_energy"]
        sun.location = Vector(p["sun_pos"])
        C.look_at(sun, Vector((0.0, 0.0, 3.0)))

    fill = bpy.data.objects.get("Fill_Sky")
    if fill and fill.type == "LIGHT":
        fill.data.color = C.hex_rgba(p["fill_color"])[:3]
        fill.data.energy = p["fill_energy"]

    set_emission("GLOW_Window", p["glow_window"])
    set_emission("GLOW_Lantern", p["glow_lantern"])
    return {"preset": mode, "horizon": p["horizon"], "zenith": p["zenith"]}


def run(mode: str = "day"):
    res = apply_preset(mode)
    bpy.ops.wm.save_mainfile()
    return res


if __name__ == "__main__":
    print(run("day"))
