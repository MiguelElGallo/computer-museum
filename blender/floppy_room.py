"""Generate the disk and cartridge rooms from the shared studio and a machine-specific model."""

import json
import subprocess
from math import pi

import bpy
import ti
from mathutils import Vector


def cameras(machine):
    if machine == "ti":
        return ti.cameras
    if machine == "c64":
        return {
            "desk": ((0.44, -1.16, 0.674), (0.024, -0.024, 0.117), 39, -0.126, -0.007),
            "deck": ((0.42, -0.57, 0.365), (0.272, -0.128, 0.040), 47, -0.025, 0),
        }
    return {
        "desk": ((0.44, -1.19, 0.694), (-0.012, -0.048, 0.116), 38, -0.125, -0.003),
        "deck": ((0.46, -0.55, 0.406), (0.207, -0.125, 0.035), 48, -0.024, 0),
    }


def anchors(machine, xy):
    if machine == "ti":
        return ti.anchors(xy)
    if machine == "c64":
        return {
            "key": xy(Vector((0.289, -0.197, 0.05))),
            "activity": xy(Vector((0.221, -0.16583, 0.0127))),
        }
    return {
        "key": xy(Vector((0.266, -0.157, 0.023))),
        "activity": xy(Vector((0.218, -0.143, 0.011))),
        "system": xy(Vector((0.109, -0.198, 0.0418))),
    }


def pose(machine, game, system, lock):
    objects = bpy.data.objects
    drive = objects["Cartridge" if machine == "ti" else "GameDisk"]
    distance = {"c64": 0.105, "amiga": 0.057, "ti": ti.SLIDE}[machine]
    drive.location.y = drive["open_y"] + distance * game
    if machine == "amiga":
        os_disk = objects["SystemDisk"]
        os_disk.location.x = os_disk["open_x"] - 0.056 * system
    elif "DriveLever" in objects:
        lever = objects["DriveLever"]
        lever.rotation_euler.y = lever["open_angle"] - lock * pi / 2
    bpy.context.view_layer.update()


def prepare(machine):
    obj = bpy.data.objects
    medium = obj["Cartridge" if machine == "ti" else "GameDisk"]
    medium["open_y"] = medium.location.y
    if machine == "amiga":
        obj["SystemDisk"]["open_x"] = obj["SystemDisk"].location.x
    elif "DriveLever" in obj:
        obj["DriveLever"]["open_angle"] = obj["DriveLever"].rotation_euler.y


def shot_sequence(machine, sc, view, title_frame):
    """Keep the front panel visible for the mechanical sounds, then cut to the CRT."""
    # view() always moves the same camera. Snapshot both its pose and lens
    # before composing the next shot, leaving the original as the CRT camera.
    original = sc.camera
    shots = {}
    case, display = ("Case", "RGB") if machine == "dtk" else ("Drive", "Trinitron")
    if machine == "kaypro":
        case, display = "Panel", "Monitor"
    if machine == "performa":
        case, display = "Case", "Performa CRT"
    if machine == "se":
        case, display = "Case", "SE CRT"
    if machine == "ti":
        case = "Module"
    for angle, name in (("desk", "Desk"), ("deck", case), ("play", display)):
        view(angle)
        original.data.shift_x = 0
        if angle == "play":
            shot = original
        else:
            shot = original.copy()
            shot.data = original.data.copy()
            sc.collection.objects.link(shot)
        shot.name = name
        shots[angle] = shot

    cuts = [(1, "desk"), (27, "deck"), (66, "desk")]
    if machine == "amiga":
        cuts.extend([(109, "deck"), (143, "desk")])
    cuts.append((title_frame - 22, "play"))
    if machine == "dtk":
        cuts = [(1, "desk"), (27, "deck"), (54, "desk"), (79, "play")]
    if machine == "ti":
        cuts = [(1, "desk"), (27, "deck"), (47, "desk"), (63, "play")]
    if machine == "kaypro":
        cuts = [(1, "desk"), (27, "deck"), (62, "play")]
    if machine == "performa":
        cuts = [(1, "desk"), (27, "deck"), (50, "play")]
    if machine == "se":
        cuts = [(1, "desk"), (27, "deck"), (48, "play")]
    for frame, angle in cuts:
        sc.timeline_markers.new("Shot • " + angle, frame=frame).camera = shots[angle]
    sc.camera = shots["desk"]


def save(machine, sc, view, project, out):
    """Store the editable film with timed shots, packed CRT frames and drive audio."""
    title, title_frame, number = {
        "c64": ("Coast 64", 157, 2),
        "amiga": ("Skywake", 193, 3),
        "dtk": ("Volt", 148, 4),
        "ti": ("Firefly", 112, 5),
        "kaypro": ("BASIC-80", 121, 6),
        "performa": ("System 7", 136, 7),
        "se": ("The Long Tide", 129, 8),
    }[machine]
    shot_sequence(machine, sc, view, title_frame)
    bpy.ops.object.select_all(action="DESELECT")
    fonts = [o for o in sc.objects if o.type == "FONT"]
    for o in fonts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = fonts[0]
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

    tube = {
        "dtk": "RGB monitor",
        "kaypro": "Green CRT",
        "performa": "Performa Display",
        "se": "Macintosh SE",
    }.get(machine, "Sony • 14 inch Trinitron")
    timeline._screen(bpy.data.objects[tube], out / "atlas.png")
    if machine == "kaypro":
        power = bpy.data.objects["PowerLED"].active_material.node_tree
        strength = power.nodes["Principled BSDF"].inputs["Emission Strength"]
        for frame, value in ((1, 0.15), (31, 10)):
            strength.default_value = value
            strength.keyframe_insert(data_path="default_value", frame=frame)
        timeline._interpolate(power, "CONSTANT")
    if machine in ("dtk", "kaypro", "performa", "se"):
        # Derive the lens emission from the same access times as Web Audio.
        lamp = bpy.data.objects["DriveLED"].active_material.node_tree
        strength = lamp.nodes["Principled BSDF"].inputs["Emission Strength"]
        previous = None
        for frame, active in enumerate(json.loads((out / "activity.json").read_text()), 1):
            if previous != active:
                strength.default_value = 10 if active else 0.2
                strength.keyframe_insert(data_path="default_value", frame=frame)
                previous = active
        timeline._interpolate(lamp, "CONSTANT")
    nodes = bpy.data.objects["Phosphor"].active_material.node_tree.nodes
    screen = next(node for node in nodes if node.type == "TEX_IMAGE")
    screen.name = screen.label = title + " • CRT"
    sc.render.fps = 15
    sc.frame_end = 255
    sc.frame_start = 1
    sc.sync_mode = "AUDIO_SYNC"
    sc.use_audio = True
    strip = sc.sequence_editor_create().strips.new_sound(
        "Drive sounds", str(out / "drive.wav"), 1, 31
    )
    strip.sound.pack()
    start = 31
    movement = {
        "amiga": [("SystemDisk", 0, 0, 0.9), ("GameDisk", 1, 5.6, 0.9)],
        "c64": [("GameDisk", 1, 0, 0.68), ("DriveLever", 1, 0.70, 0.2)],
        "dtk": [],
        "kaypro": [],
        "performa": [],
        "se": [],
        "ti": [("Cartridge", 1, 0, 0.9)],
    }
    for name, axis, offset, duration in movement[machine]:
        item = bpy.data.objects.get(name)
        if not item:
            continue
        prop = "rotation_euler" if name == "DriveLever" else "location"
        item.keyframe_insert(data_path=prop, frame=start + offset * 15, index=axis)
        delta = {
            "SystemDisk": -0.056,
            "GameDisk": 0.057 if machine == "amiga" else 0.105,
            "DriveLever": -pi / 2,
            "Cartridge": ti.SLIDE,
        }[name]
        getattr(item, prop)[axis] += delta
        item.keyframe_insert(data_path=prop, frame=start + (offset + duration) * 15, index=axis)
    sc.timeline_markers.new("Load", frame=31)
    if machine == "amiga":
        sc.timeline_markers.new("DF1 • " + title, frame=115)
    sc.timeline_markers.new(title, frame=title_frame)
    sc.render.filepath = str(out / "film_")
    sc.frame_set(1)
    sc.cycles.samples = 48
    sc.render.resolution_x = 2560
    sc.render.resolution_y = 1600
    bpy.context.preferences.filepaths.save_version = 0
    filename = f"Exhibit {number:02d}.blend"
    bpy.ops.wm.save_as_mainfile(
        filepath=str(project / "blender" / filename), compress=True, relative_remap=False
    )


def generate(machine, sc, args, view, out, project):
    if machine not in ("dtk", "kaypro", "performa", "se"):
        prepare(machine)
    if "motion" in args:
        import insertion

        insertion.generate(machine, sc, view, out, project)
        return
    if "animation" in args:
        save(machine, sc, view, project, out)
        return
    final = "final" in args
    sc.render.resolution_x, sc.render.resolution_y = (2880, 1200) if final else (1440, 600)
    sc.cycles.samples = 20 if final else 6
    sc.render.use_persistent_data = True
    angle_map = {}
    for angle in ("desk", "deck", "play"):
        if machine not in ("dtk", "kaypro", "performa", "se"):
            pose(machine, 0, 0, 0)
        mapping = view(angle)
        angle_map[angle] = mapping
        if angle not in args:
            continue

        def render(name):
            path = out / (name + ".png")
            sc.render.filepath = str(path)
            print("render", path, flush=True)
            bpy.ops.render.render(write_still=True)
            if final:
                subprocess.run(
                    [
                        "cwebp",
                        "-quiet",
                        "-q",
                        "91",
                        str(path),
                        "-o",
                        str(project / "public" / (machine + "-" + name + ".webp")),
                    ],
                    check=True,
                )

        render(angle)
        if angle == "play" or not final or machine in ("dtk", "kaypro", "performa", "se"):
            continue
        if machine == "amiga":
            pose(machine, 0, 1, 0)
            render(angle + "-boot")
        pose(machine, 1, 1, 1)
        render(angle + "-loaded")
    if final:
        (project / "src" / (machine + "-angles.json")).write_text(json.dumps(angle_map) + "\n")
