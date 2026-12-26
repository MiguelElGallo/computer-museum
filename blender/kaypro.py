"""Kaypro 10. The case tips back on its bail and the cover becomes the keyboard.

Dimensions in millimetres. The open front rim is y=0, facing the visitor.
The tube inherits the projection and UVs of the common curved CRT mesh.
"""

from math import cos, pi, sin

import bpy
import trinitron
from mathutils import Vector
from parts import box, cord, cyl, group, label, mat

FRONT = (pi / 2, 0, 0)
BACK = (pi / 2, 0, pi)
SIDE = (0, pi / 2, 0)
ORIGIN = (0, 44, 68)
TILT = -0.183
POWER = (65, 17.4, 179)
READY = (115, 17.4, 179)
KEYBOARD = (0, -156, 0)
TUBE_SCALE = 0.648


def mm(p):
    return tuple(i * 0.001 for i in p)


def block(name, pos, size, material, radius=0.45, rot=(0, 0, 0)):
    return box(name, mm(pos), mm(size), material, radius * 0.001, rot)


def pin(name, pos, r, depth, material, axis=FRONT):
    return cyl(name, mm(pos), r * 0.001, depth * 0.001, material, axis, 0.00023, 24)


def ink(text, x, z, h, m, y=21.4, font="black", width=None):
    return label(text, mm((x, y, z)), h * 0.001, m, FRONT, font, width=width)


def colors():
    return (
        mat("Slate enamel", "586674", 0.46, 0.28),
        mat("Blued aluminium", "8392a1", 0.48, 0.43),
        mat("Oxide black", "1a1b1f", 0.46),
        mat("Recess", "07070a", 0.71),
        mat("Nickel", "b6b9b9", 0.26, 0.79),
        mat("Screen print", "eeeada", 0.46),
    )


def face():
    enamel, grey, black, void, silver, ivory = colors()
    # The front of the folded steel case projects beyond its striped fascia.
    block("Fascia", (117, 25.5, 101), (218, 7, 199), grey, 1)
    block("Left trim", (-216, 25.5, 101), (20, 7, 199), grey, 0.7)
    block("Recess", (-99, 28, 101), (215, 3, 199), void, 0.4)
    for i in range(13):
        for x, w in [(117, 218), (-216, 20)]:
            block("Pinstripe", (x, 21.88, 13 + i * 15.7), (w, 0.22, 0.52), ivory, 0.08)
    block("Lower flange", (0, 19.5, 7), (452, 5, 10), enamel)
    for x in (-178, -10, 178):
        pin("Screw", (x, 16.9, 7), 3.1, 2.4, black)
        for t in (0, pi / 2):
            block("Phillips", (x, 15.65, 7), (4, 0.28, 0.7), void, 0.12, (0, t + 0.21, 0))
    for pos, name in [(POWER, "PowerLED"), (READY, "DriveLED")]:
        x, _, z = pos
        pin("Lamp surround", (x, 21.25, z), 4.4, 2.2, black)
        pin("Socket", (x, 20, z), 3.95, 0.7, silver)
        pin(name, (x, 19, z), 3.12, 2.6, mat(name + " ruby", "91100b", 0.18, 0, 0.15))
    ink("POWER", 65, 166, 7.2, ivory)
    ink("10 MB", 115, 168, 6.65, ivory)
    ink("READY", 115, 163.5, 6.65, ivory)
    red = mat("Safety tape", "aa2228", 0.36)
    for z, text, w in [(138, "BEFORE  POWER  DOWN", 101), (123, "ENTER  'SAFETY'", 85)]:
        block("Embossed tape", (91, 21.54, z), (w, 0.62, 9.3), red, 0.25)
        ink(text, 91, z, 6.3, ivory, 21.12, "mono", (w - 14) * 0.001)
    # Vertical 5.25-inch half-height drive. Empty throughout the exhibit.
    bezel = mat("Drive moulding", "323338", 0.5)
    block("Disk drive reveal", (175, 21, 99), (44, 3.8, 151), void)
    block("5.25 inch drive", (175, 18.95, 99), (42, 3.5, 149), bezel, 1)
    block("Floppy throat", (170, 16.85, 99), (11, 1.3, 143), black)
    pin("Finger well", (170, 16.47, 105), 10.95, 1.6, black)
    pin("Finger recess", (170, 15.6, 105), 8.7, 0.3, void)
    block("Empty slot", (170, 15.32, 99), (4.5, 0.9, 136), void, 0.35)
    for z in (34, 164):
        block("Guide", (171, 14.95, z), (1, 0.6, 6), silver)
    pin("Drive pivot", (168, 14, 57), 3.1, 5, black)
    block("Open latch", (164, 10.7, 66), (5, 7, 33), black, 1.2)
    for z in range(54, 80, 3):
        block("Grip rib", (164, 7.03, z), (4, 0.57, 1.2), bezel, 0.2)
    pin("Floppy indicator", (190, 16.55, 39), 2.3, 2, mat("Dormant red", "651721", 0.3))


def side_graphics(s):
    enamel, _, black, void, silver, ivory = colors()
    # Slotted upper intake and the white striped wordmark on the side panels.
    for i in range(29):
        y = 72 + 8.66 * i
        block("Louvre", (s * 228.15, y, 183), (1.2, 4.5, 21), void, 0.55)
        for z in (172.5, 193.5):
            pin("Slot end", (s * 228.16, y, z), 2.23, 1.1, void, SIDE)
    rot = (pi / 2, 0, s * pi / 2)
    tag = label("KAYPRO 10", mm((s * 228.22, 226, 52)), 0.0375, ivory, rot, "black", width=0.15)
    tag.data.shear = 0.26
    for i in range(8):
        block("Ink break", (s * 228.41, 226, 40.5 + i * 3.35), (0.22, 164, 0.91), enamel, 0.04)
    for i in range(4):
        block("Paint line", (s * 228.21, 75, 47 + i * 3.35), (0.35, 150, 1.65), ivory, 0.09)
    for y, z in [(50, 178), (51, 11), (320, 180), (319, 12)]:
        pin("Cover screw", (s * 228.4, y, z), 3.4, 2, silver, SIDE)
        for angle in (0.25, pi / 2 + 0.25):
            block("Slot", (s * 229.47, y, z), (0.32, 4, 0.85), black, 0.12, (angle, 0, 0))
    block("Latch base", (s * 230, 24, 101), (5, 32, 28), black, 1.2)
    block("Buckle", (s * 234, 15, 101), (4.3, 45, 24), black, 1.4)
    for z in (95, 107):
        pin("Rivet", (s * 237, 27, z), 2, 1.8, silver, SIDE)
    for z in (91, 111):
        block("Catch", (s * 234, -7, z), (5, 4, 4), silver, 0.75)


def rear():
    enamel, grey, black, void, silver, ivory = colors()
    block("Rear plate", (0, 328, 101), (452, 4, 199), enamel)
    for x in (-200, 200):
        for z in (21, 181):
            pin("Cord peg", (x, 343, z), 7, 27, black)
            pin("Cord retainer", (x, 357, z), 11, 4, black)
    block("Cooling fan", (-141, 341, 94), (94, 23, 94), black, 3)
    pin("Fan inlet", (-141, 353, 94), 41, 1.4, void)
    for i in range(12):
        t = i * pi / 6
        block(
            "Fan guard",
            (-141 + 21 * sin(t), 354, 94 + 21 * cos(t)),
            (1.7, 1.5, 40),
            grey,
            0.47,
            (0, t, 0),
        )
    for r in (12, 22, 32, 41):
        cord(
            "Fan ring",
            [mm((-141 + r * cos(i * pi / 16), 355, 94 + r * sin(i * pi / 16))) for i in range(33)],
            0.00093,
            silver,
        )
    pin("Hub", (-141, 355, 94), 12, 3, black)
    pin("Reset", (-141, 334, 159), 6, 9, black)
    pin("Brightness", (-60, 337, 89), 10, 16, black)
    block("Power rocker", (-38, 335, 90), (17, 11, 26), black, 1.8)
    block("On", (-38, 342, 94), (12, 4, 13), mat("Switch red", "b43225"), 0.55, (-0.27, 0, 0))
    for x, w, text in [
        (28, 39, "SERIAL DATA"),
        (80, 39, "SERIAL PRINTER"),
        (145, 62, "PARALLEL PRINTER"),
    ]:
        block("I/O surround", (x, 332, 92), (w + 6, 5, 18), silver)
        block("D-sub", (x, 335, 92), (w, 2.4, 12), black, 1.2)
        for i in range(25 if w == 39 else 36):
            pin(
                "Contact",
                (x - w * 0.4 + (i // 2) * w * 0.8 / (12 if w == 39 else 17), 337, 90 + 4 * (i % 2)),
                0.54,
                2,
                silver,
            )
        label(text, mm((x, 330.4, 112)), 0.0049, ivory, BACK)
    block("Serial number plate", (76, 330.4, 156), (94, 1, 29), black, 0.8)
    label("KAYPRO  CORPORATION", mm((76, 331.1, 161)), 0.0078, ivory, BACK)
    label("SOLANA BEACH, CALIFORNIA", mm((76, 331.1, 152)), 0.0048, ivory, BACK)
    block("Keyboard jack", (-176, 333, 32), (17, 8, 16), black, 0.75)
    pin("Strain relief", (-25, 337, 46), 6, 15, black)


def enclosure():
    enamel, _, black, _, silver, _ = colors()
    block("Chassis", (0, 178, 101), (449, 297, 197), enamel, 1.55)
    for z in (1, 201):
        block("Folded sheet", (0, 165, z), (455, 330, 2), enamel, 0.82)
        block("Bare edge", (0, 0.1, z), (455, 0.42, 1.5), silver, 0.19)
    for s in (-1, 1):
        block("Case side", (s * 227, 165, 101), (2, 330, 201), enamel, 0.88)
        block("Cut edge", (s * 227, 0.1, 101), (1.45, 0.42, 201), silver, 0.17)
        side_graphics(s)
        pin("Back foot", (s * 173, 316, -4.8), 11, 10, black, (0, 0, 0))
    for x in (-110, 0, 110):
        pin("Lid screw", (x, 145, 202.1), 2.6, 0.72, silver, (0, 0, 0))
    face()
    rear()


def crt():
    mask = mat("Recessed monitor bezel", "242426", 0.45)
    glass = mat("Tube glass", "0c1916", 0.28, 0.04, 0.05)
    trinitron.frame(
        "Monitor hood",
        [
            (0.350, 0.286, 0.009, 0.005, 0),
            (0.350, 0.286, 0.009, -0.038, 0),
            (0.346, 0.282, 0.010, -0.041, 0),
            (0.337, 0.273, 0.012, -0.041, 0),
            (0.331, 0.267, 0.014, -0.040, 0),
            (0.291, 0.220, 0.021, -0.016, 0.009),
            (0.284, 0.214, 0.022, -0.014, 0.011),
            (0.280, 0.210, 0.022, -0.0135, 0.011),
            (0.279, 0.209, 0.022, -0.012, 0.011),
        ],
        mask,
    )
    trinitron.tube(glass)


def wiring():
    rubber = mat("Kaypro cable", "19181a", 0.39)

    def cable(name, pts, r):
        return cord(name, [mm(p) for p in pts], r * 0.001, rubber)

    # Bent wire kickstand supports the front edge.
    cable(
        "Folding bail",
        [
            (-173, 81, 62),
            (-173, 28, 12),
            (-171, 21, 4),
            (-161, 19, 3),
            (161, 19, 3),
            (171, 21, 4),
            (173, 28, 12),
            (173, 81, 62),
        ],
        3,
    )
    cable(
        "Power cord",
        [(-25, 387, 51), (-28, 430, 23), (-92, 498, 5), (-478, 439, 4), (-1510, 384, 4)],
        3.3,
    )
    cable(
        "Keyboard lead", [(-176, 377, 39), (-179, 427, 10), (-247, 425, 5), (-256.2, 285, 11)], 2.3
    )
    # A short, close-pitched helix between the keyboard and the modular plug.
    pts = []
    for i in range(59 * 12 + 1):
        t = 2 * pi * i / 12
        pts.append((-264 + 7.8 * cos(t), 285 - i * 4.9 / 12, 11 + 7.8 * sin(t)))
    data = bpy.data.curves.new("Coil", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = 0.0021
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(pts) - 1)
    for p, v in zip(spline.points, pts):
        p.co = (*mm(v), 1)
    from parts import obj

    obj("Coil", data)
    data.materials.append(rubber)
    cable(
        "Plug lead",
        [pts[-1], (-245, -20, 7), (-184, -26, 5), (-113, -26, 23), (-101, -41, 24)],
        2.3,
    )
    block("Modular plug", (-101, -48, 24), (9, 17, 8), rubber, 0.95)


def build():
    import kay_keys

    case = group("Kaypro 10", enclosure, mm(ORIGIN))
    case.rotation_euler.x = TILT
    tv = group(
        "Green CRT",
        crt,
        Vector(mm((-97, 25, 105))) - Vector((trinitron.X, 0, trinitron.Z)) * TUBE_SCALE,
    )
    tv.scale = (TUBE_SCALE,) * 3
    tv.parent = case
    group("Kaypro keyboard", kay_keys.build, mm(KEYBOARD))
    group("Kaypro cables", wiring)
    return tv


def anchors(xy):
    def front(point):
        return xy(bpy.data.objects["Kaypro 10"].matrix_world @ Vector(mm(point)))

    return {"key": front((65, 18, 168)), "power": front(POWER), "activity": front(READY)}


cameras = {
    "desk": ((0.465, -1.15, 0.565), (-0.012, 0.005, 0.128), 46, -0.135, -0.04),
    "deck": ((0.286, -0.60, 0.29), (0.05, 0.086, 0.165), 59, -0.024, 0.009),
    "play": ((-0.097, -0.795, 0.318), (-0.097, 0.079, 0.168), 99, 0, -0.012),
}
