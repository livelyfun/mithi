"""Phase 0: Create PAL_* and GLOW_* materials plus reference swatch board & 1.75m scale figure."""

import sys
import bpy
from mathutils import Vector

SCRIPTS_DIR = "/home/Livelyfun/Documents/mithi/blender/scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import _common as C


def make_material(name: str, hex_color: str):
    rgba = C.hex_rgba(hex_color)
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = rgba

    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (300, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = 0.88
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.22

    if name.startswith("GLOW_"):
        bsdf.inputs["Roughness"].default_value = 0.25
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = rgba
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 2.4
    elif name == "PAL_Water" or name == "PAL_WaterDeep":
        bsdf.inputs["Roughness"].default_value = 0.18
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.65
    elif name == "PAL_Gold":
        bsdf.inputs["Metallic"].default_value = 0.82
        bsdf.inputs["Roughness"].default_value = 0.32

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def run():
    ref_col = C.get_or_create_collection("00_Reference")

    # Create or update all palette materials
    created = []
    for name, hx in C.PALETTE.items():
        make_material(name, hx)
        created.append(name)

    # Rebuild reference palette board & scale figure inside a dedicated sub-collection (hidden from render)
    board_col = C.fresh_collection("REF_Board", parent=ref_col)
    board_col.hide_render = True

    names = list(C.PALETTE.keys())
    cols_per_row = 7
    spacing = 0.85
    origin = Vector((-28.0, -4.0, 0.0))

    for i, name in enumerate(names):
        r = i // cols_per_row
        c = i % cols_per_row
        bpy.ops.mesh.primitive_cube_add(
            size=0.65,
            location=(origin.x + c * spacing, origin.y, origin.z + (3 - r) * spacing),
        )
        ob = bpy.context.active_object
        ob.name = f"Swatch_{name}"
        ob.scale = (1.0, 0.2, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        C.assign_mat(ob, name)
        C.link_only_to(ob, board_col)
        ob.hide_render = True

    # 1.75m human scale reference cylinder at (-22, -4, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.22, depth=1.75, location=(-20.0, -4.0, 0.875))
    fig = bpy.context.active_object
    fig.name = "REF_ScaleFigure_175cm"
    C.assign_mat(fig, "PAL_FlagBlue")
    C.link_only_to(fig, board_col)
    fig.hide_render = True

    bpy.ops.wm.save_mainfile()
    return {"materials": len(created), "names": created}


if __name__ == "__main__":
    print(run())
