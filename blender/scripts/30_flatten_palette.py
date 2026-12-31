"""Phase 6: Flatten PAL_*/GLOW_* material slots into vertex colors (COLOR_0) on an export copy."""

import bpy

EXPORT_BLEND = "/home/Livelyfun/Documents/mithi/blender/himalayan-terrace_export.blend"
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


def make_export_material(name: str, roughness: float, metallic: float = 0.0, emissive: bool = False, double_sided: bool = False):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided

    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.22

    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.location = (-180, 0)
    vcol.layer_name = "Col"

    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    if emissive and "Emission Color" in bsdf.inputs:
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Emission Color"])
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 1.6

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def collect_exported_objects():
    objs = []
    seen = set()
    for cname in EXPORT_COLLECTIONS:
        col = bpy.data.collections.get(cname)
        if not col:
            continue
        for ob in col.all_objects:
            if ob.name not in seen:
                seen.add(ob.name)
                objs.append(ob)
    return objs


def run():
    # Ensure export materials exist
    m_vertex = make_export_material("M_Vertex", roughness=0.90, metallic=0.0)
    m_glow = make_export_material("M_Glow", roughness=0.25, metallic=0.0, emissive=True)
    m_water = make_export_material("M_Water", roughness=0.16, metallic=0.05)
    m_flag = make_export_material("M_Flag", roughness=0.85, metallic=0.0, double_sided=True)
    export_mats = [m_vertex, m_glow, m_water, m_flag]

    objs = collect_exported_objects()
    seen_meshes = set()
    flattened = 0

    for ob in objs:
        if ob.type != "MESH":
            continue
        me = ob.data
        if me.name in seen_meshes:
            continue
        seen_meshes.add(me.name)

        # Capture original material colors & target export material per old slot index
        slot_info = []
        for slot in ob.material_slots:
            mat = slot.material
            if not mat:
                slot_info.append(((0.8, 0.8, 0.8, 1.0), 0, False))
                continue
            mname = mat.name
            col_rgba = tuple(mat.diffuse_color)
            if mname.startswith("GLOW_"):
                slot_info.append((col_rgba, 1, True))   # M_Glow
            elif mname.startswith("PAL_Water"):
                slot_info.append((col_rgba, 2, False))  # M_Water
            elif mname.startswith("PAL_Flag"):
                slot_info.append((col_rgba, 3, False))  # M_Flag
            else:
                slot_info.append((col_rgba, 0, False))  # M_Vertex

        if not slot_info:
            slot_info = [((0.8, 0.8, 0.8, 1.0), 0, False)]

        # Create/replace corner BYTE_COLOR attribute "Col"
        col_attr = me.color_attributes.get("Col")
        if col_attr is None:
            col_attr = me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        me.color_attributes.active_color = col_attr
        me.color_attributes.default_color_name = "Col"

        new_mat_indices = []
        for poly in me.polygons:
            s_idx = min(poly.material_index, len(slot_info) - 1)
            rgba, target_slot, is_glow = slot_info[s_idx]
            # Subtle hemisphere/normal AO tint so low-poly facets pop cleanly even in flat fill light
            if is_glow:
                shade = 1.0
            else:
                nz = max(-1.0, min(1.0, poly.normal.z))
                shade = 0.80 + 0.20 * ((nz + 1.0) * 0.5)
            r = min(1.0, rgba[0] * shade)
            g = min(1.0, rgba[1] * shade)
            b = min(1.0, rgba[2] * shade)
            for li in poly.loop_indices:
                col_attr.data[li].color = (r, g, b, 1.0)
            new_mat_indices.append(target_slot)

        # Replace material slots with only the used export materials (preserves minimal draw calls)
        used = sorted(set(new_mat_indices))
        remap = {old_i: new_i for new_i, old_i in enumerate(used)}
        me.materials.clear()
        for u in used:
            me.materials.append(export_mats[u])
        for poly, old_target in zip(me.polygons, new_mat_indices):
            poly.material_index = remap[old_target]

        me.update()
        flattened += 1

    bpy.ops.wm.save_as_mainfile(filepath=EXPORT_BLEND)
    print({"flattened_meshes": flattened, "saved": EXPORT_BLEND})


if __name__ == "__main__":
    run()
