"""Generate each disk room from the shared studio and a machine-specific model."""

import json
import subprocess
from math import pi

import bpy
from mathutils import Vector


def cameras(machine):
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
    drive = objects["GameDisk"]
    distance = 0.105 if machine == "c64" else 0.057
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
    obj["GameDisk"]["open_y"] = obj["GameDisk"].location.y
    if machine == "amiga":
        obj["SystemDisk"]["open_x"] = obj["SystemDisk"].location.x
    elif "DriveLever" in obj:
        obj["DriveLever"]["open_angle"] = obj["DriveLever"].rotation_euler.y


def shot_sequence(machine, sc, view, title_frame):
    """Keep the disk in close-up throughout insertion, then cut to the CRT."""
    # view() always moves the same camera. Snapshot both its pose and lens
    # before composing the next shot, leaving the original as the CRT camera.
    original = sc.camera
    shots = {}
    for angle, name in (("desk", "Desk"), ("deck", "Drive"), ("play", "Trinitron")):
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
    for frame, angle in cuts:
        sc.timeline_markers.new("Shot • " + angle, frame=frame).camera = shots[angle]
    sc.camera = shots["desk"]


def save(machine, sc, view, project, out):
    """Store the editable film with timed shots, packed CRT frames and drive audio."""
    title = "Skywake" if machine == "amiga" else "Coast 64"
    title_frame = 193 if machine == "amiga" else 157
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

    timeline._screen(bpy.data.objects["Sony • 14 inch Trinitron"], out / "atlas.png")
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
    for name, axis, offset, duration in (
        [("SystemDisk", 0, 0, 0.9), ("GameDisk", 1, 5.6, 0.9)]
        if machine == "amiga"
        else [("GameDisk", 1, 0, 0.68), ("DriveLever", 1, 0.70, 0.2)]
    ):
        item = bpy.data.objects.get(name)
        if not item:
            continue
        prop = "rotation_euler" if name == "DriveLever" else "location"
        item.keyframe_insert(data_path=prop, frame=start + offset * 15, index=axis)
        delta = {
            "SystemDisk": -0.056,
            "GameDisk": 0.057 if machine == "amiga" else 0.105,
            "DriveLever": -pi / 2,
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
    filename = "Exhibit 02.blend" if machine == "c64" else "Exhibit 03.blend"
    bpy.ops.wm.save_as_mainfile(
        filepath=str(project / "blender" / filename), compress=True, relative_remap=False
    )


def generate(machine, sc, args, view, out, project):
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
        if angle == "play" or not final:
            continue
        if machine == "amiga":
            pose(machine, 0, 1, 0)
            render(angle + "-boot")
        pose(machine, 1, 1, 1)
        render(angle + "-loaded")
    if final:
        (project / "src" / (machine + "-angles.json")).write_text(json.dumps(angle_map) + "\n")
