"""Reopen the requested exhibit, check media and motion, render evidence for V1."""

import json
import os
import sys
import wave
from array import array
from math import isclose, pi
from pathlib import Path

import bpy


def verify_disk_room(sc, machine, title):
    amiga = machine == "amiga"
    title_frame = {"ti": 112, "amiga": 193, "c64": 157}[machine]
    expected = [(1, "Desk"), (27, "Drive"), (66, "Desk")]
    if amiga:
        expected.extend([(109, "Drive"), (143, "Desk")])
    expected.append((title_frame - 22, "Trinitron"))
    if machine == "ti":
        expected = [(1, "Desk"), (27, "Module"), (47, "Desk"), (63, "Trinitron")]
    markers = sc.timeline_markers
    assert sorted((m.frame, m.camera.name) for m in markers if m.camera) == expected
    assert markers["Load"].frame == 31 and markers[title].frame == title_frame
    assert (
        sc.objects["Ink • " + title.upper()].parent
        == sc.objects["Cartridge" if machine == "ti" else "GameDisk"]
    )
    assert sc.objects["Desk"].data.shift_x == 0
    assert len({sc.objects[name].data for _, name in expected}) == 3
    for frame, name in expected:
        sc.frame_set(frame)
        assert sc.camera.name == name

    def check_motion(name, attribute, axis, rest, travel, start, middle, end):
        obj = sc.objects[name]
        assert obj.children
        for frame in (1, start, middle, end, sc.frame_end):
            sc.frame_set(frame)
            distance = getattr(obj, attribute)[axis] - obj[rest]
            if frame == middle:
                assert sc.camera.name == ("Module" if machine == "ti" else "Drive")
                assert 0 < distance / travel < 1
            else:
                assert isclose(distance, 0 if frame <= start else travel, abs_tol=1e-6)

    if amiga:
        assert markers["DF1 • " + title].frame == 115
        check_motion("SystemDisk", "location", 0, "open_x", -0.056, 31, 38, 45)
        check_motion("GameDisk", "location", 1, "open_y", 0.057, 115, 122, 129)
    elif machine == "ti":
        check_motion("Cartridge", "location", 1, "open_y", 0.087, 31, 37, 45)
    else:
        check_motion("GameDisk", "location", 1, "open_y", 0.105, 31, 36, 42)
        check_motion("DriveLever", "rotation_euler", 1, "open_angle", -pi / 2, 41, 43, 45)
    print("Verified drive motion and camera cuts", expected, flush=True)


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
machine = args[0] if args else "atari"
title = {
    "atari": "Star Run",
    "c64": "Coast 64",
    "amiga": "Skywake",
    "dtk": "Volt",
    "ti": "Firefly",
    "kaypro": "BASIC-80",
    "performa": "System 7",
    "se": "The Long Tide",
}[machine]
number = {"atari": 1, "c64": 2, "amiga": 3, "dtk": 4, "ti": 5, "kaypro": 6, "performa": 7, "se": 8}[
    machine
]
job = Path(os.environ["JOB"]).resolve()
assert Path(bpy.app.tempdir).resolve().is_relative_to(job)
print("Blender tempdir", bpy.app.tempdir, flush=True)
bpy.ops.wm.open_mainfile(filepath=str(Path(__file__).parent / f"Exhibit {number:02d}.blend"))
assert Path(bpy.app.tempdir).resolve().is_relative_to(job)
sc = bpy.context.scene
assert sc.render.fps == 15 and sc.frame_start == 1 and sc.frame_end == 255
assert sc.use_audio and sc.sync_mode == "AUDIO_SYNC"
assert Path(sc.render.filepath).is_relative_to(job)
strip = sc.sequence_editor.strips[0]
atlas = bpy.data.images["atlas.png"]
assert tuple(atlas.size) == (5120, 3840) and atlas.packed_file.size > 0
nodes = bpy.data.objects["Phosphor"].active_material.node_tree.nodes
assert nodes[title + " • CRT"].image == atlas
for frame in (1, 16, 17, 127, 193, 255):
    sc.frame_set(frame)
    row, col = divmod(frame - 1, 16)
    assert tuple(nodes["Current frame"].inputs[2].default_value) == (col / 16, (15 - row) / 16, 0)
if machine == "atari":
    source = job / "star-run.wav"
    assert strip.sound.packed_file.size > 900000
    sc.render.resolution_percentage = 40
    sc.cycles.samples = 6
    for frame, shot in [(1, "Desk"), (63, "Recorder"), (183, "Trinitron")]:
        sc.frame_set(frame)
        assert sc.camera.name == shot
        assert (bpy.data.objects["PlayKey"].location.z < 0.037) == (frame == 63)
        sc.render.filepath = str(job / "renders" / ("blender-" + shot + ".png"))
        bpy.ops.render.render(write_still=True)
else:
    directory = job / "renders" / machine
    source = directory / "drive.wav"
    assert atlas.packed_file.data == (directory / "atlas.png").read_bytes()
    assert strip.sound.packed_file.data == source.read_bytes()
    if machine in ("dtk", "kaypro", "performa", "se"):
        assert "GameDisk" not in sc.objects
        shots = [(1, "Desk"), (27, "Case"), (54, "Desk"), (79, "RGB")]
        if machine == "kaypro":
            shots = [(1, "Desk"), (27, "Panel"), (62, "Monitor")]
            strength = (
                sc.objects["PowerLED"]
                .active_material.node_tree.nodes["Principled BSDF"]
                .inputs["Emission Strength"]
            )
            for frame in (1, 30, 31, 255):
                sc.frame_set(frame)
                assert (strength.default_value > 1) == (frame >= 31)
        if machine == "performa":
            shots = [(1, "Desk"), (27, "Case"), (50, "Performa CRT")]
        if machine == "se":
            shots = [(1, "Desk"), (27, "Case"), (48, "SE CRT")]
        for frame, name in shots:
            sc.frame_set(frame)
            assert sc.camera.name == name
        assert (
            sc.timeline_markers[title].frame
            == {"kaypro": 121, "dtk": 148, "performa": 136, "se": 129}[machine]
        )
        lamp = sc.objects["DriveLED"].active_material.node_tree
        strength = lamp.nodes["Principled BSDF"].inputs["Emission Strength"]
        activity = json.loads((directory / "activity.json").read_text())
        assert any(activity)
        for frame, lit in enumerate(activity[:255], 1):
            sc.frame_set(frame)
            assert (strength.default_value > 1) == lit, frame
    else:
        verify_disk_room(sc, machine, title)
print("Verified", len(sc.objects), "objects, packed screen and sound.", flush=True)

# Verify the actual mix, even if the source file is no longer available.
strip.sound.filepath = "//packed-only.wav"
mixed = job / "temp" / ("playback.wav" if machine == "atari" else f"{machine}-playback.wav")
bpy.ops.sound.mixdown(filepath=str(mixed), container="WAV", codec="PCM", format="S16")
with wave.open(str(mixed)) as f:
    assert f.getframerate() == 48000
    f.setpos(2 * 48000)
    with wave.open(str(source)) as reference:
        original = array("h", reference.readframes(reference.getnframes()))
    channel = array("h", f.readframes(len(original)))[:: f.getnchannels()]
    assert len(channel) == len(original)
    similarity = (
        sum(a * b for a, b in zip(channel, original))
        / (sum(x * x for x in channel) * sum(x * x for x in original)) ** 0.5
    )
    print("Packed sound waveform correlation at 2 s:", similarity)
    assert similarity > 0.999
