"""Render cropped media travel from the same camera as the still drive view."""

import json
import subprocess

import bpy
import numpy as np
from floppy_room import pose


# Frame rectangles on a 1320 x 550 reference grid. Each includes the shadow.
def generate(machine, sc, view, out, project):
    render = sc.render
    render.resolution_x = 2112
    render.resolution_y = 880
    render.use_persistent_data = True
    sc.cycles.samples = 11
    view("deck")
    render.use_border = render.use_crop_to_border = True
    regions = json.loads((project / "src/motion.json").read_text())
    for part, (x, y, width, height) in regions[machine].items():
        render.border_min_x = x / 1320
        render.border_max_x = (x + width) / 1320
        render.border_min_y = 1 - (y + height) / 550
        render.border_max_y = 1 - y / 550
        for i in range(16):
            p = (i + 1) / 17
            if machine == "c64":
                pose(machine, min(p * 0.9 / 0.68, 1), 0, max(0, (p * 0.9 - 0.70) / 0.20))
            elif machine == "ti":
                pose(machine, p, 0, 0)
            else:
                pose(machine, p if part == "disk" else 0, p if part == "system" else 1, 0)
            frame = out / f"{part}-{i:02}.png"
            render.filepath = str(frame)
            bpy.ops.render.render(write_still=True)
            image = bpy.data.images.load(str(frame))
            image.colorspace_settings.name = "Non-Color"
            w, h = image.size
            if i == 0:
                sheet = np.empty((h * 4, w * 4, 3), dtype=np.uint8)
            pixels = np.empty((h, w, 4), dtype=np.float32)
            image.pixels.foreach_get(pixels.ravel())
            bpy.data.images.remove(image)
            row, column = divmod(i, 4)
            sheet[row * h : (row + 1) * h, column * w : (column + 1) * w] = np.rint(
                pixels[::-1, :, :3] * 255
            ).astype(np.uint8)
        ppm = out / (part + ".ppm")
        with ppm.open("wb") as f:
            f.write(f"P6\n{4 * w} {4 * h}\n255\n".encode())
            f.write(sheet.tobytes())
        target = project / "public" / (machine + "-" + part + ".webp")
        subprocess.run(["cwebp", "-quiet", "-q", "91", str(ppm), "-o", str(target)], check=True)
