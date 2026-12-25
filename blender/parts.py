"""Small parametric parts. All dimensions in metres, all paint colours in sRGB."""

import os

import bmesh
import bpy


def rgb(code):
    c = bytes.fromhex(code.lstrip("#"))
    return tuple(
        (v / 255 / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in c
    ) + (1.0,)


def mat(name, hex_color, rough=0.45, metal=0, emission=0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgb(hex_color)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = m.diffuse_color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emission:
        b.inputs["Emission Color"].default_value = m.diffuse_color
        b.inputs["Emission Strength"].default_value = emission
    return m


def attach(ob, material, bevel, segments):
    if material:
        ob.data.materials.append(material)
    if bevel:
        b = ob.modifiers.new("Soft tooling radius", "BEVEL")
        b.width = bevel
        b.segments = segments
        b.harden_normals = True
        b.limit_method = "ANGLE"
        b.angle_limit = 0.52
        n = ob.modifiers.new("Face normals", "WEIGHTED_NORMAL")
        n.keep_sharp = True
    return ob


def obj(name, data, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def mesh(name, verts, faces, material, bevel=0, segments=3):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    return attach(obj(name, me), material, bevel, segments)


def box(name, loc, size, material, bevel=0, rot=(0, 0, 0), segments=3):
    x, y, z = [i / 2 for i in size]
    ob = mesh(
        name,
        [
            (-x, -y, -z),
            (x, -y, -z),
            (x, y, -z),
            (-x, y, -z),
            (-x, -y, z),
            (x, -y, z),
            (x, y, z),
            (-x, y, z),
        ],
        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
        material,
        bevel,
        segments,
    )
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), bevel=0, vertices=48):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = len(f.vertices) == 4
    return attach(obj(name, me, loc, rot), material, bevel, 3)


fonts = {}


def label(text, loc, size, material, rot=(0, 0, 0), font="bold", align="CENTER", width=None):
    if font not in fonts:
        names = {
            "bold": "Supplemental/Arial Bold.ttf",
            "regular": "Supplemental/Arial.ttf",
            "black": "Supplemental/Arial Black.ttf",
            "narrow": "Supplemental/Arial Narrow Bold.ttf",
            "italic": "Supplemental/Arial Bold Italic.ttf",
            "mono": "Menlo.ttc",
            "serif": "Supplemental/Times New Roman Bold.ttf",
        }
        path = "/System/Library/Fonts/" + names[font]
        fonts[font] = bpy.data.fonts.load(path) if os.path.exists(path) else bpy.data.fonts[0]
    curve = bpy.data.curves.new(text, "FONT")
    curve.font = fonts[font]
    curve.body = text
    curve.size = size
    curve.resolution_u = 2
    curve.align_x = align
    curve.align_y = "CENTER"
    ob = obj("Ink • " + text, curve, loc, rot)
    curve.materials.append(material)
    if width:
        bpy.context.view_layer.update()
        ob.scale.x = width / max(1e-6, ob.dimensions.x)
    return ob


def cord(name, coords, radius, material):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 3
    data.resolution_u = 24
    s = data.splines.new("BEZIER")
    s.bezier_points.add(len(coords) - 1)
    for bp, p in zip(s.bezier_points, coords):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = obj(name, data)
    data.materials.append(material)
    return ob


def parent_set(name, children, loc=(0, 0, 0), rot=(0, 0, 0)):
    root = obj(name, None, loc, rot)
    root.empty_display_size = 0.012
    for ob in children:
        if ob.parent is None:
            ob.parent = root
    return root


def group(name, function, loc=(0, 0, 0), angle=0):
    prev = set(bpy.context.scene.objects)
    function()
    return parent_set(name, set(bpy.context.scene.objects) - prev, loc, (0, 0, angle))
