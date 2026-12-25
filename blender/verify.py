"""Reopen the saved file, check packing and motion, render three evidence frames."""

import os
import wave
from array import array
from pathlib import Path

import bpy

job = Path(os.environ["JOB"]).resolve()
assert Path(bpy.app.tempdir).resolve().is_relative_to(job)
bpy.ops.wm.open_mainfile(filepath=str(Path(__file__).parent / "Exhibit 01.blend"))
sc = bpy.context.scene
assert sc.render.fps == 15 and sc.frame_end == 255
assert sc.sequence_editor.strips[0].sound.packed_file.size > 900000
assert bpy.data.images["atlas.png"].packed_file.size > 0
assert Path(sc.render.filepath).is_relative_to(job)
print("Verified", len(sc.objects), "objects, packed screen and sound.", flush=True)
sc.render.resolution_percentage = 40
sc.cycles.samples = 6
for frame, shot in [(1, "Desk"), (63, "Recorder"), (183, "Trinitron")]:
    sc.frame_set(frame)
    assert sc.camera.name == shot
    assert (bpy.data.objects["PlayKey"].location.z < 0.037) == (frame == 63)
    sc.render.filepath = str(job / "renders" / ("blender-" + shot + ".png"))
    bpy.ops.render.render(write_still=True)

# Verify the actual mix, even if the source file is no longer available.
strip = sc.sequence_editor.strips[0]
strip.sound.filepath = "//packed-only.wav"
mixed = job / "temp" / "playback.wav"
bpy.ops.sound.mixdown(filepath=str(mixed), container="WAV", codec="PCM", format="S16")
with wave.open(str(mixed)) as f:
    assert f.getframerate() == 48000
    f.setpos(2 * 48000)
    with wave.open(str(job / "star-run.wav")) as reference:
        original = array("h", reference.readframes(reference.getnframes()))
    channel = array("h", f.readframes(len(original)))[:: f.getnchannels()]
    assert len(channel) == len(original)
    similarity = (
        sum(a * b for a, b in zip(channel, original))
        / (sum(x * x for x in channel) * sum(x * x for x in original)) ** 0.5
    )
    print("Packed sound waveform correlation at 2 s:", similarity)
    assert similarity > 0.999
