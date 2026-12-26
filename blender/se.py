"""Compact Macintosh SE, 800K diskette and internal SCSI disk configuration."""

from math import pi

import trinitron
from mac_keys import make_mouse
from mathutils import Vector
from parts import cord, group, label, mat, mesh
from performa import FRONT, badge, block, lens, mm
from se_keys import make_keyboard

KEYS = (-0.036, -0.162, 0)
MOUSE = (0.25, -0.173, 0)
LAMP = (18, -19.3, 104)


def cabinet():
    shell = mat("SE platinum", "d3cfc0", 0.47)
    rear = mat("SE rear moulding", "c6c2b4", 0.53)
    trim = mat("SE shadow", "807c72")
    cut = mat("SE openings", "27272a", 0.6)
    ink = mat("SE silkscreen", "504e4c")
    # Feet and recessed plinth beneath the full-height front shell.
    for sign in (-1, 1):
        for y in (22, 234):
            block("Foot", (sign * 93, y, 3), (26, 18, 6), cut, 2)
    block("Lower lip", (0, 121, 13), (225, 251, 17), rear, 3)
    block("Foot seam", (0, 121, 21), (229, 254, 2), trim, 0.7)
    # The rear bucket narrows toward the back, just behind the carry handle.
    verts = []
    for y, w, h in ((29, 122, 344), (92, 122, 344), (258, 111, 309)):
        verts.extend(mm((x, y, z)) for x, z in ((-w, 21), (w, 21), (w, h), (-w, h)))
    faces = [(0, 1, 2, 3), (11, 10, 9, 8)]
    for base in (0, 4):
        for i in range(4):
            a, b = base + i, base + (i + 1) % 4
            faces.append((a, a + 4, b + 4, b))
    mesh("Tapered rear housing", verts, faces, rear, 0.006, 5)
    block("Parting line", (0, 30, 182.5), (241, 5, 319), trim, 2)
    block("Display housing", (0, 15, 183), (246, 30, 324), shell, 4.7)
    # Sweep the recessed bezel up to the curved faceplate of the 9-inch CRT.
    trinitron.frame(
        "SE bezel",
        [
            (0.246, 0.217, 0.005, 0.008, 0),
            (0.246, 0.217, 0.005, -0.013, 0),
            (0.245, 0.216, 0.005, -0.016, 0),
            (0.242, 0.213, 0.004, -0.018, 0),
            (0.237, 0.209, 0.003, -0.019, 0),
            (0.215, 0.162, 0.014, -0.019, 0),
            (0.211, 0.158, 0.014, -0.018, 0),
            (0.195, 0.142, 0.014, -0.014, 0.009),
            (0.192, 0.139, 0.014, -0.0138, 0.011),
        ],
        shell,
    )
    trinitron.frame(
        "Tube gasket",
        [
            (0.193, 0.140, 0.014, -0.0138, 0.011),
            (0.190, 0.136, 0.014, -0.0136, 0.011),
            (0.190, 0.136, 0.014, -0.012, 0.011),
        ],
        cut,
    )
    trinitron.tube(mat("Tube glass", "0e1518", 0.18, 0.05, 0.37))
    block("Fascia", (0, -6.5, 77), (246, 25, 112), shell, 4.6)
    block("Brow", (0, -6.5, 337), (246, 25, 16), shell, 4.6)

    # Snow White grooves at the side of the drive bays.
    for i in range(7):
        z = 68 + 6 * i
        block("Flute", (-62, -19, z), (118, 0.55, 2.45), trim, 0.26)
        block("Flute shadow", (-62, -19.25, z + 0.4), (118, 0.18, 1.15), ink, 0.08)
        for sign in (-1, 1):
            block("Return", (sign * 123, 5, z), (0.4, 39, 2.4), trim, 0.18)
    block("SCSI drive reveal", (59, -19, 104), (106, 0.5, 8.6), trim, 0.22)
    block("Disk blank", (59, -19.21, 103.8), (105, 0.5, 7.4), rear, 0.21)
    lens("LED recess", (18, -19.45, 104), 2.1, 0.55, ink)
    lens("DriveLED", LAMP, 1.58, 1.65, mat("SE activity lamp", "719645", 0.25, 0, 0.2))
    block("Slot bevel", (58, -19, 68), (104, 0.6, 10), trim, 0.29)
    block("800K floppy drive", (58, -19.3, 68), (102, 0.5, 7.8), cut, 0.24)
    block("Shutter", (58, -19.6, 65.2), (100, 0.3, 1.7), ink, 0.14)
    lens("Emergency eject", (114, -19, 68), 0.93, 0.65, cut)
    badge(-98, -19.29, 42, 18)
    label("Macintosh SE", mm((-52, -19.27, 41.5)), 0.012, ink, FRONT, "serif", width=0.064)
    # Hand grip and speaker vents, with matching intake slots on either side.
    block("Handle well", (0, 61, 344), (126, 41, 1.2), trim, 0.59)
    block("Hand grip", (0, 60, 344.6), (120, 32, 0.7), cut, 0.34)
    block("Grip lip", (0, 47, 345), (120, 6, 1.4), rear, 0.68)
    for i in range(28):
        x = (i - 13.5) * 7
        block("Top vent", (x, 11, 345), (3.4, 25, 0.6), cut, 0.28)
    for sign in (-1, 1):
        for i in range(21):
            y = 44 + i * 5
            x = sign * (122 - max(0, y - 92) * 11 / 166)
            slit = block("Intake", (x, y, 48), (0.55, 2.65, 36), cut, 0.26)
            if y > 92:
                slit.rotation_euler.z = sign * 0.066
        for i in range(6):
            block("Exhaust", (sign * 122, 64, 282 + i * 7), (0.6, 47, 3.2), trim, 0.29)

    # Service side, visible when turning the model in Explore.
    block("Expansion cover", (0, 258, 136), (174, 2, 43), shell, 0.95)
    block("Serial number plate", (0, 259, 136), (109, 0.6, 32), rear, 0.2)
    label(
        "Apple Computer, Inc.    Macintosh SE",
        mm((0, 259.4, 140)),
        0.006,
        ink,
        (pi / 2, 0, pi),
        "regular",
    )
    for x in (-85, 85):
        for z in (86, 280):
            lens("Case screw", (x, 258, z), 3.4, 2, ink)
    for i in range(14):
        block("Fan grille", (-54, 258, 181 + 5 * i), (72, 0.6, 2.6), cut, 0.29)
    block("Toggle bezel", (67, 258, 234), (22, 5, 33), cut, 2)
    block("Power switch", (67, 262, 234), (17, 7, 27), ink, 1.8).rotation_euler.x = 0.19
    block("AC socket", (66, 259, 191), (33, 6, 25), cut, 1)
    block("Power plug", (66, 271, 191), (27, 30, 19), rear, 3)
    block("I/O surround", (0, 258, 47), (207, 1, 32), trim)
    for x, name in ((-89, "ADB"), (-71, "ADB"), (42, "Printer"), (62, "Modem"), (86, "Sound")):
        lens(name, (x, 259, 47), 5 if name != "Sound" else 3.5, 2, cut)
    block("ADB plug", (-89, 271, 47), (13, 30, 13), shell, 3)
    for x, n, name in ((-32, 10, "Disk"), (13, 13, "SCSI")):
        block(name, (x, 259, 47), (n * 2.7 + 6, 3, 13), ink, 1.4)
        for i in range(2 * n - 1):
            lens("Pin", (x + (i - n + 1) * 1.35, 260.6, 45.6 + 2.8 * (i % 2)), 0.54, 0.5, shell)


def wires():
    cable = mat("SE leads", "b7b3a5")

    def lead(name, pts, r):
        cord(name, [mm(pt) for pt in pts], r / 1000, cable)

    lead(
        "Keyboard lead",
        [
            (-269, -111, 22),
            (-298, -111, 21),
            (-334, -76, 8),
            (-309, -31, 4),
            (-198, 47, 3),
            (-167, 146, 3),
            (-161, 236, 6),
            (-112, 317, 31),
            (-89, 305, 47),
            (-89, 283, 47),
        ],
        2.3,
    )
    lead(
        "Mouse lead",
        [
            (250, -118, 12),
            (252, -84, 5),
            (237, -64, 3),
            (219, -76, 8),
            (212, -108, 21),
            (197, -111, 22),
        ],
        1.9,
    )
    lead(
        "AC cable",
        [
            (66, 283, 191),
            (66, 321, 183),
            (54, 369, 62),
            (42, 406, 15),
            (30, 433, 5),
            (18, 464, 3.8),
            (-9, 534, 3.8),
            (-57, 624, 3.8),
        ],
        3.5,
    )


def build():
    # The shared projection and glass mesh use the dimensions of this tube.
    trinitron.X, trinitron.Z = 0, 0.229
    trinitron.W, trinitron.H = 0.190, 0.136
    make_keyboard().location = KEYS
    make_mouse().location = MOUSE
    group("Wiring", wires)
    return group("Macintosh SE", cabinet)


def anchors(xy):
    return {"key": xy(Vector(mm((-98, -19, 42)))), "activity": xy(Vector(mm(LAMP)))}


cameras = {
    "desk": ((0.405, -1.23, 0.552), (0, -0.032, 0.152), 45, -0.115, -0.006),
    "deck": ((0.142, -0.564, 0.175), (0, -0.035, 0.086), 48, 0, 0),
    "play": ((0, -0.488, 0.229), (0, -0.01, 0.229), 59, 0, 0),
}
