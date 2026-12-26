"""Generate the exhibit in a stand-alone Blender background process."""

import json
import os
import sys

import bpy

sys.dont_write_bytecode = True
from math import pi
from pathlib import Path

from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
sys.path.insert(0, str(HERE))
import atari
import recorder
import trinitron
from parts import box, cord, cyl, group, mat, rgb

JOB = Path(os.environ["JOB"]).resolve()
OUT = JOB / "renders"
args = sys.argv[sys.argv.index("--") + 1 :]
assert Path(bpy.app.tempdir).resolve().is_relative_to(JOB), bpy.app.tempdir
print("Blender tempdir", bpy.app.tempdir, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.filepath = str(OUT / "preview.png")
sc.render.engine = "CYCLES"
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.cycles.max_bounces = 5
sc.cycles.use_denoising = True
sc.cycles.samples = 10
sc.render.resolution_x = 1280
sc.render.resolution_y = 800
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.29
sc.unit_settings.system = "METRIC"
sc.unit_settings.length_unit = "MILLIMETERS"
prefs = bpy.context.preferences.addons["cycles"].preferences
if sys.platform == "darwin":
    prefs.compute_device_type = "METAL"
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    if any(d.use for d in prefs.devices):
        sc.cycles.device = "GPU"

machine = next(
    (name for name in ("c64", "amiga", "dtk", "ti", "kaypro", "performa", "se") if name in args),
    "atari",
)
disk_room = machine != "atari"
if machine in ("dtk", "kaypro", "performa", "se"):
    import importlib

    hardware = importlib.import_module(machine)
    tv = hardware.build()
else:
    tv = group("Sony • 14 inch Trinitron", trinitron.build, (0.003, 0.067, 0.017), 0.014)
if disk_room:
    import importlib

    import floppy_room

    OUT = OUT / machine
    OUT.mkdir(exist_ok=True, parents=True)
    if machine not in ("dtk", "kaypro", "performa", "se"):
        importlib.import_module(machine).build()
else:
    xe = group("Atari • 65XE", atari.build, (-0.056, -0.146, 0), 0.018)
    player = group("Program recorder", recorder.build, (0.222, -0.086, 0), -0.115)
    tape = group(
        "Spare compact cassette",
        lambda: recorder.cassette(False),
        (0.207, -0.232, 0),
        0.18,
    )
bpy.context.view_layer.update()


def wire():
    pvc = mat("PVC", "202023", 0.43)
    sio = mat("SIO plug", "918e84", 0.54)
    a = xe.matrix_world @ Vector((0.111, 0.118, 0.019))
    b = player.matrix_world @ Vector((0, 0.079, 0.023))
    box("SIO connector", a + Vector((0, 0.011, 0)), (0.033, 0.023, 0.014), sio, 0.003)
    for i in range(6):
        cyl(
            "Strain relief",
            a + Vector((0, 0.022 + 0.0016 * i, 0)),
            0.0052,
            0.0012,
            pvc,
            (pi / 2, 0, 0),
        )
    cord(
        "SIO lead",
        [
            a + Vector((0, 0.024, 0)),
            (0.06, 0.018, 0.016),
            (0.132, 0.025, 0.006),
            (0.207, 0.049, 0.004),
            (0.259, 0.079, 0.0037),
            (0.249, 0.105, 0.004),
            (0.227, 0.09, 0.005),
            (0.236, 0.043, 0.01),
            b,
        ],
        0.0035,
        pvc,
    )
    for i, x in enumerate([-0.13, -0.104]):
        a = xe.matrix_world @ Vector((x, 0.118, 0.020))
        cyl("DIN", a + Vector((0, 0.011, 0)), 0.0068, 0.026, pvc, (pi / 2, 0, 0), 0.0008)
        cord(
            "Power" if i == 0 else "RF cable",
            [
                a + Vector((0, 0.021, 0)),
                (-0.224, 0.013, 0.012 + i * 0.004),
                (-0.28, 0.026 + 0.04 * i, 0.006),
                (-0.34, 0.090 + 0.053 * i, 0.003),
                (-0.316, 0.206 + 0.048 * i, 0.003),
                (-0.262, 0.241 + 0.067 * i, 0.003),
                (-0.24, 0.317 + 0.05 * i, 0.004),
                (-0.217, 0.46, 0.007),
                (-0.17, 0.508, 0.005),
                (-0.10, 0.502, 0.006),
                (0.014, 0.445, 0.012),
                (0.021, 0.437, 0.132),
            ]
            if i == 1
            else [
                a + Vector((0, 0.021, 0)),
                (-0.218, 0.014, 0.014),
                (-0.285, 0.016, 0.005),
                (-0.37, 0.078, 0.003),
                (-0.45, 0.137, 0.003),
                (-0.57, 0.14, 0.003),
                (-1.85, 0.255, 0.003),
            ],
            0.00285,
            pvc,
        )
    cord(
        "TV power",
        [
            (-0.04, 0.427, 0.084),
            (-0.06, 0.448, 0.025),
            (-0.14, 0.47, 0.003),
            (-0.3, 0.426, 0.003),
            (-0.47, 0.461, 0.003),
            (-1.8, 0.42, 0.003),
        ],
        0.003,
        pvc,
    )


if not disk_room:
    group("Cabling", wire)
bpy.context.view_layer.update()


def export_glb():
    # Keep animated roots and merge like materials for the realtime viewer.
    bpy.ops.object.select_all(action="DESELECT")
    bodies = [o for o in sc.objects if o.type in ("MESH", "CURVE", "FONT")]
    for o in bodies:
        o.select_set(True)
    bpy.context.view_layer.objects.active = bodies[0]
    bpy.ops.object.convert(target="MESH")
    batches = {}
    for o in list(sc.objects):
        if o.type != "MESH":
            continue
        p = o.parent
        while (
            p
            and p.parent
            and p.name
            not in [
                "ReelLeft",
                "ReelRight",
                "PlayKey",
                "GameDisk",
                "Cartridge",
                "SystemDisk",
                "DriveLever",
                "DriveLED",
            ]
        ):
            p = p.parent
        if p != o.parent:
            w = o.matrix_world.copy()
            o.parent = p
            o.matrix_world = w
        batches.setdefault((p, o.data.materials[0]), []).append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for (p, m), obs in batches.items():
        if len(obs) < 2:
            continue
        with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs):
            bpy.ops.object.join()
    bpy.ops.export_scene.gltf(
        filepath=str(PROJECT / "public" / (machine + ".glb" if disk_room else "exhibit.glb")),
        export_format="GLB",
        export_animations=False,
        export_extras=False,
    )


if "glb" in args:
    export_glb()
    sys.exit(0)


def timber():
    m = mat("Oiled walnut", "745137", 0.47)
    nt = m.node_tree

    def node(typ, x, y):
        ob = nt.nodes.new(typ)
        ob.location = (x, y)
        return ob

    bs = nt.nodes.get("Principled BSDF")
    inp = node("ShaderNodeTexCoord", -1200, 0).outputs["Object"]

    def noise(vec, scale, detail, y):
        stretch = node("ShaderNodeVectorMath", -1010, y)
        stretch.operation = "MULTIPLY"
        stretch.inputs[1].default_value = vec
        nt.links.new(inp, stretch.inputs[0])
        tex = node("ShaderNodeTexNoise", -780, y)
        nt.links.new(stretch.outputs[0], tex.inputs["Vector"])
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = detail
        tex.inputs["Distortion"].default_value = 0.46
        tex.inputs["Roughness"].default_value = 0.57
        return tex.outputs[0]

    grain = noise((1, 19, 15), 7, 6, 320)
    pores = noise((1, 13, 10), 81, 3, -60)
    mix = node("ShaderNodeMixRGB", -500, 50)
    nt.links.new(grain, mix.inputs[1])
    nt.links.new(pores, mix.inputs[2])
    mix.inputs[0].default_value = 0.32
    ramp = node("ShaderNodeValToRGB", -300, 200)
    ramp.color_ramp.elements[0].position = 0.24
    ramp.color_ramp.elements[0].color = rgb("20130f")
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = rgb("80533a")
    ramp.color_ramp.elements.new(0.53).color = rgb("462f20")
    nt.links.new(mix.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bs.inputs["Base Color"])
    bump = node("ShaderNodeBump", -260, -140)
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.00034
    nt.links.new(pores, bump.inputs["Height"])
    nt.links.new(bump.outputs[0], bs.inputs["Normal"])
    return m


def rig():
    box("Walnut", (0, -0.6, -0.026), (12, 2.38, 0.052), timber(), 0.009)
    wall = mat(
        "Mineral paint",
        {
            "se": "142d3b",
            "performa": "272441",
            "kaypro": "3c2220",
            "ti": "192f22",
            "dtk": "18243b",
            "amiga": "173335",
            "c64": "332842",
            "atari": "142123",
        }[machine],
        0.85,
    )
    box("Backdrop", (0, 0.615, 0.54), (12, 0.03, 2.6), wall)
    box(
        "Backing",
        (0, 0.592, 0.023),
        (12, 0.018, 0.046),
        mat("Skirting", "1e2524"),
        0.004,
    )
    sc.world = bpy.data.worlds.new("Studio")
    if bpy.app.version < (5, 0, 0):
        sc.world.use_nodes = True
    sc.world.node_tree.nodes.get("Background").inputs[0].default_value = (
        0.084,
        0.108,
        0.16,
        1,
    )

    def light(name, pos, target, power, size, tint, width=None):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = power
        data.shape = "DISK" if width is None else "RECTANGLE"
        data.size = size
        if width is not None:
            data.size_y = width
        data.color = tint
        ob = bpy.data.objects.new(name, data)
        sc.collection.objects.link(ob)
        ob.location = pos
        ob.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()

    light("Softbox", (-0.52, -0.47, 0.68), (0, 0, 0.1), 9.5, 0.29, (1, 0.84, 0.69), 0.55)
    light(
        "Window",
        (0.5, 0.42, 0.55),
        (0, 0, 0.07),
        14,
        0.23,
        {
            "se": (0.33, 0.79, 1),
            "performa": (0.50, 0.55, 1),
            "kaypro": (1, 0.46, 0.24),
            "ti": (0.72, 1, 0.43),
            "dtk": (0.36, 0.59, 1),
            "amiga": (0.48, 0.83, 1),
            "c64": (0.79, 0.46, 1),
            "atari": (1, 0.61, 0.32),
        }[machine],
        0.39,
    )
    light("Fill", (0.45, -0.58, 0.42), (0, 0, 0.06), 3.1, 0.46, (0.57, 0.73, 1))
    light(
        "Practical",
        (-0.14, 0.415, 0.24),
        (-0.25, 0.60, 0.25),
        1.8,
        0.36,
        {
            "se": (0.16, 0.88, 0.86),
            "performa": (0.66, 0.37, 1),
            "kaypro": (1, 0.26, 0.13),
            "ti": (0.55, 0.95, 0.20),
            "dtk": (0.32, 0.54, 1),
            "amiga": (0.27, 0.96, 0.78),
            "c64": (0.45, 0.3, 0.95),
            "atari": (0.38, 0.67, 0.91),
        }[machine],
    )
    light(
        "CRT spill",
        {"se": (0, -0.060, 0.22), "dtk": (0, -0.024, 0.344), "performa": (0, -0.061, 0.259)}.get(
            machine, (-0.012, 0.013, 0.157)
        ),
        (0, -0.25, 0.065),
        0.46,
        0.241,
        (0.13, 0.96, 0.52) if machine == "kaypro" else (0.095, 0.27, 1),
        0.18,
    )


group("Studio", rig)
cam = bpy.data.cameras.new("Photographic study")
camera = bpy.data.objects.new("Camera", cam)
sc.collection.objects.link(camera)
sc.camera = camera
cam.clip_start = 0.01
cam.clip_end = 50


def view(which):
    settings = {
        "desk": ((0.407, -1.13, 0.646), (0, -0.029, 0.132), 42.5, -0.129, -0.013),
        "deck": ((0.292, -0.365, 0.443), (0.197, -0.112, 0.035), 42, -0.040, -0.009),
        "play": ((-0.01, -0.83, 0.233), (-0.014, 0.018, 0.193), 56, 0, 0.0),
    }
    if disk_room:
        settings.update(
            hardware.cameras
            if machine in ("dtk", "kaypro", "performa", "se")
            else floppy_room.cameras(machine)
        )
    loc, aim, cam.lens, cam.shift_x, cam.shift_y = settings[which]
    # Overscan keeps the composition intact on wide monitors.
    overscan = sc.render.resolution_x / sc.render.resolution_y / 1.6
    cam.lens /= overscan
    cam.shift_x /= overscan
    cam.shift_y /= overscan
    camera.location = loc
    camera.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

    def xy(v):
        p = world_to_camera_view(sc, camera, v)
        return [round(p.x, 7), round(1 - p.y, 7)]

    def corner(x, z):
        return xy(
            tv.matrix_world
            @ Vector(
                (
                    trinitron.X + x * trinitron.W / 2,
                    -0.013 + 0.011 * x * x,
                    trinitron.Z + z * trinitron.H / 2,
                )
            )
        )

    def rect(o, r):
        return [
            xy(o.matrix_world @ Vector((x * r, y * r, 0.001)))
            for x, y in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
        ]

    obj = bpy.data.objects
    mapping = {
        "crt": [[corner(i / 16, z) for i in range(-16, 17)] for z in [1, -1]],
    }
    if disk_room:
        mapping.update(
            hardware.anchors(xy)
            if machine in ("dtk", "kaypro", "performa", "se")
            else floppy_room.anchors(machine, xy)
        )
        return mapping
    mapping.update(
        {
            "reels": [rect(obj[name], 0.006) for name in ["ReelLeft", "ReelRight"]],
            "key": xy(obj["PlayKey"].matrix_world @ Vector((0, 0, 0.0085))),
        }
    )
    if not ("save" in args or "pressed" in args):
        (OUT / (which + ".json")).write_text(json.dumps(mapping))
    print(which, "display center", corner(0, 0), "KEY", mapping["key"], flush=True)
    sc.render.filepath = str(OUT / (which + ".png"))


if "portrait" in args:
    import subprocess

    import timeline

    timeline._screen(tv, OUT / "atlas.png")
    # Show each game's title screen in the room picker. Entering the desk
    # starts at power-on and plays the complete startup sequence.
    sc.frame_set(
        {
            "atari": 184,
            "c64": 166,
            "amiga": 201,
            "dtk": 159,
            "ti": 123,
            "kaypro": 123,
            "performa": 147,
            "se": 141,
        }[machine]
    )
    if machine == "ti":
        floppy_room.prepare(machine)
        floppy_room.pose(machine, 1, 0, 0)
    sc.render.resolution_x = 1100
    sc.render.resolution_y = 920
    sc.cycles.samples = 24
    camera.location = (0.4, -1.15, 0.70)
    target = Vector((0.008, -0.03, 0.108))
    if machine == "dtk":
        camera.location = (0.47, -1.32, 0.69)
        target = Vector((0, -0.04, 0.20))
    if machine == "se":
        camera.location = (0.39, -1.02, 0.49)
        target = Vector((0, -0.014, 0.14))
    if machine == "performa":
        camera.location = (0.45, -1.12, 0.57)
        target = Vector((0, -0.034, 0.163))
        lamp = bpy.data.objects["DriveLED"].active_material.node_tree.nodes["Principled BSDF"]
        lamp.inputs["Emission Strength"].default_value = 9
    if machine == "kaypro":
        camera.location = (0.49, -1.03, 0.54)
        target = Vector((0, 0.012, 0.114))
        for name in ("DriveLED", "PowerLED"):
            lamp = bpy.data.objects[name].active_material.node_tree.nodes["Principled BSDF"]
            lamp.inputs["Emission Strength"].default_value = 10
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    cam.lens = 54 if machine == "kaypro" else 49
    path = OUT / "portrait.png"
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    webp = PROJECT / "public" / (machine + "-room.webp")
    subprocess.run(["cwebp", "-quiet", "-q", "91", str(path), "-o", str(webp)], check=True)
    sys.exit(0)

if disk_room:
    floppy_room.generate(machine, sc, args, view, OUT, PROJECT)
    sys.exit(0)

if "pressed" in args:
    bpy.data.objects["PlayKey"].location.z -= 0.0044
if "save" in args:
    view("desk")
    # Convert installed font outlines to meshes so the file is self contained.
    bpy.ops.object.select_all(action="DESELECT")
    type_objects = [o for o in sc.objects if o.type == "FONT"]
    for o in type_objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = type_objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.shading.type = "MATERIAL"
            area.spaces.active.shading.use_scene_lights = True
            area.spaces.active.shading.use_scene_world = True
    import timeline

    timeline.animate(sc, tv, player, JOB)
    # Give the offline film a centred master shot and two detail cameras.
    shots = {"desk": camera}
    cam.shift_x = -0.014
    camera.name = "Desk"
    for name in ["deck", "play"]:
        shot = camera.copy()
        shot.data = cam.copy()
        shot.name = "Recorder" if name == "deck" else "Trinitron"
        sc.collection.objects.link(shot)
        shots[name] = shot
    for name in ["deck", "play"]:
        camera = shots[name]
        cam = camera.data
        sc.camera = camera
        view(name)
        cam.shift_x = 0.020 if name == "deck" else 0
    for i, name in [(1, "desk"), (34, "deck"), (103, "desk"), (164, "play")]:
        sc.timeline_markers.new("Shot • " + name, frame=i).camera = shots[name]
    sc.camera = shots["desk"]
    sc.frame_set(1)
    sc.render.filepath = str(OUT / "film_")
    sc.cycles.samples = 64
    sc.render.resolution_x = 2560
    sc.render.resolution_y = 1600
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(HERE / "Exhibit 01.blend"), compress=True, relative_remap=False
    )
if "final" in args:
    sc.cycles.samples = 40
    sc.render.resolution_x = 3600
    sc.render.resolution_y = 1500
for which in ("desk", "deck", "play"):
    if which in args:
        view(which)
        if "pressed" in args:
            sc.render.filepath = str(OUT / "pressed.png")
        bpy.ops.render.render(write_still=True)
