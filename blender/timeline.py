"""The 17-second cassette demonstration embedded in the editable Blender file."""

import wave
from math import ceil

import bpy

FPS = 15
FRAMES = 255
SOUND_FRAME = 1 + 2 * FPS
GRID = 16
WIDTH, HEIGHT = 320, 240


def _interpolate(owner, mode):
    """Use stepped atlas changes and constant-rate physical motion."""
    animation = owner.animation_data
    action_strip = animation.action.layers[0].strips[0]
    for curve in action_strip.channelbag(animation.action_slot).fcurves:
        for point in curve.keyframe_points:
            point.interpolation = mode


def _screen(tv, path):
    tube = next(o for o in tv.children_recursive if o.name == "Phosphor")
    atlas = bpy.data.images.load(str(path))
    if tuple(atlas.size) != (GRID * WIDTH, GRID * HEIGHT):
        raise ValueError(f"Expected {GRID} × {GRID} frames at {WIDTH} × {HEIGHT} pixels")
    atlas.pack()
    tree = tube.active_material.node_tree

    def node(kind, name, x):
        n = tree.nodes.new("ShaderNode" + kind)
        n.name = n.label = name
        n.location = (x, -200)
        return n

    uv = node("UVMap", "Tube coordinates", -1430)
    uv.uv_map = "Screen"
    # The curved mesh extends past the bezel. Clamp half a texel inside the
    # selected cell, so no frame can pick up colour from its neighbour.
    lo = node("VectorMath", "Lower pixel centre", -1230)
    lo.operation = "MAXIMUM"
    lo.inputs[1].default_value = (0.5 / WIDTH, 0.5 / HEIGHT, 0)
    hi = node("VectorMath", "Upper pixel centre", -1030)
    hi.operation = "MINIMUM"
    hi.inputs[1].default_value = (1 - 0.5 / WIDTH, 1 - 0.5 / HEIGHT, 0)
    cell = node("VectorMath", "Current frame", -830)
    cell.operation = "MULTIPLY_ADD"
    cell.inputs[1].default_value = (1 / GRID, 1 / GRID, 0)
    texture = node("TexImage", "Star Run • CRT", -600)
    texture.image = atlas
    texture.interpolation = "Closest"
    texture.extension = "EXTEND"
    # Retain the reflective glass on top of the phosphors.
    glass = tree.nodes["Principled BSDF"]
    glass.inputs["Emission Strength"].default_value = 1.65
    for current, following in ((uv, lo), (lo, hi), (hi, cell), (cell, texture)):
        tree.links.new(current.outputs[0], following.inputs[0])
    tree.links.new(texture.outputs["Color"], glass.inputs["Emission Color"])

    offset = cell.inputs[2]
    for frame in range(1, FRAMES + 1):
        row, col = divmod(frame - 1, GRID)
        offset.default_value = (col / GRID, (GRID - row - 1) / GRID, 0)
        offset.keyframe_insert(data_path="default_value", frame=frame, index=0)
        if not col:
            offset.keyframe_insert(data_path="default_value", frame=frame, index=1)
    _interpolate(tree, "CONSTANT")


def _transport(player, duration):
    # Mirror the latching click, motor and release in src/tape.js.
    parts = {o.name: o for o in player.children_recursive}
    start = SOUND_FRAME + 0.8 * FPS
    halt = SOUND_FRAME + (duration - 0.25) * FPS
    for name, radius in (("ReelLeft", 0.021), ("ReelRight", 0.012)):
        reel = parts[name]
        reel.keyframe_insert(data_path="rotation_euler", frame=start, index=2)
        # Tape speed 4.76 cm/s, with different supply and take-up radii.
        reel.rotation_euler.z += 0.0476 / radius * (halt - start) / FPS
        reel.keyframe_insert(data_path="rotation_euler", frame=halt, index=2)
        _interpolate(reel, "LINEAR")

    key = parts["PlayKey"]
    rest = key.location.z
    for frame, depth in (
        (SOUND_FRAME + 8, 0),
        (SOUND_FRAME + 10, 0.0038),
        (halt, 0.0038),
        (halt + 2, 0),
    ):
        key.location.z = rest - depth
        key.keyframe_insert(data_path="location", frame=frame, index=2)
    _interpolate(key, "LINEAR")


def animate(sc, tv, player, job):
    """Set up a portable, driver-free animation for a fresh exhibit scene."""
    sc.render.fps, sc.render.fps_base = FPS, 1
    sc.frame_start, sc.frame_end = 1, FRAMES
    sc.sync_mode = "AUDIO_SYNC"
    sc.use_audio = True
    wav = job / "star-run.wav"
    with wave.open(str(wav), "rb") as audio:
        duration = audio.getnframes() / audio.getframerate()
    strip = sc.sequence_editor_create().strips.new_sound(
        "Star Run • cassette monitor", str(wav), 1, SOUND_FRAME
    )
    strip.sound.pack()
    _screen(tv, job / "renders" / "atlas.png")
    _transport(player, duration)
    sc.timeline_markers.new("READY", frame=1)
    for seconds, label in (
        (0, "Cassette prompt"),
        (0.63, "PLAY"),
        (0.8, "Leader"),
        (2.3, "Record 1"),
        (4.75, "Record 2"),
        (7.2, "End record"),
        (duration - 0.25, "Motor stops"),
        (duration, "STAR RUN"),
    ):
        sc.timeline_markers.new(label, frame=SOUND_FRAME + ceil(seconds * FPS))
    sc.frame_set(1)
