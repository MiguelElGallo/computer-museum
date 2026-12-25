"""DTK TECH-1230 mini desktop, enhanced keyboard and RGB monitor.

The case origin is on the table at the centre of the front face. The drawing
helpers use millimetres. See docs/hdd.md for the fascia reference.
"""

from math import pi

import trinitron
from mathutils import Vector
from parts import box, cord, cyl, group, label, mat, mesh

FRONT = (pi / 2, 0, 0)
SIDE = (0, pi / 2, 0)
UNIT = (0, -0.052, 0)
CRT = (0.017, -0.002, 0.1855)


def mm(values):
    return tuple(v * 0.001 for v in values)


def block(name, pos, size, material, radius=0.4, rot=(0, 0, 0)):
    return box(name, mm(pos), mm(size), material, radius * 0.001, rot)


def print_on(text, pos, size, ink, font="bold"):
    return label(text, mm(pos), size * 0.001, ink, FRONT, font)


def dial(name, pos, r, depth, finish, axis=FRONT):
    return cyl(name, mm(pos), r * 0.001, depth * 0.001, finish, axis, 0.00035, vertices=32)


def slash(x, width, finish):
    pts = [
        (x, -0.7, 56),
        (x + width, -0.7, 56),
        (x + width + 76, -0.7, 141),
        (x + 76, -0.7, 141),
    ]
    mesh("Diagonal inlay", [mm(p) for p in pts], [(0, 1, 2, 3)], finish)


def case():
    ivory = mat("DTK ABS", "ddd6bf", 0.45)
    cream = mat("DTK enamel", "d4cdb8", 0.49)
    shadow = mat("Panel gap", "615c50")
    dark = mat("Charcoal", "1d1b1b")
    nickel = mat("Brushed nickel", "bebbab", 0.29, 0.72)
    navy = mat("Cobalt", "143585", 0.3)
    steel = mat("Backplate", "88857f", 0.45, 0.55)
    for x in (-184, 184):
        for y in (46, 362):
            dial("Foot", (x, y, 4.5), 14, 9, dark, (0, 0, 0))
    block("Steel cover", (0, 214, 78), (445, 388, 143), cream, 3.2)
    block("Edge reveal", (0, 20, 78), (442, 3, 140), shadow, 1)
    block("Moulded fascia", (0, 10, 78), (445, 20, 143), ivory, 2.7)
    for i in range(8):
        z = 17 + 5.3 * i
        block("Air intake", (-89, -0.25, z), (265, 0.8, 2.1), shadow, 0.33)
        block("Vent blade", (-89, -0.85, z + 1.35), (265, 2.1, 2.75), ivory, 0.62)
    for z, x, width in [(141, -88, 265), (90, -136, 169), (99, 23, 42), (56, -89, 265)]:
        block("Inset", (x, -0.15, z), (width, 0.5, 0.75), shadow, 0.15)
    for x, z, d in [(-29, 115.5, 68), (-17, 77.5, 57.5)]:
        block("Inset", (x, -0.15, z), (0.75, 0.5, d), shadow, 0.15, (0, 0.73, 0))
    for x in [-83, -71, -59]:
        slash(x, 3.55, navy)
    gold = mat("Gold foil", "ffdf92", 0.31, 0.48)
    block("Badge", (-184, -1.2, 116), (29, 2.9, 28), nickel, 1.3)
    block("Enamel", (-184, -2.8, 116), (27.5, 1.0, 26.5), dark, 0.8)
    print_on("dtk", (-184, -3.38, 120), 18, gold, "black")
    print_on("TECH-1230", (-184, -3.38, 108), 4.45, ivory, "narrow")
    block("Switch panel", (-110, -0.85, 116), (100, 2.2, 26), dark, 1.4)
    block(
        "Anodized face",
        (-110, -2, 116),
        (98, 0.4, 24),
        mat("Gunmetal", "444855", 0.36, 0.42),
        0.2,
    )
    for i, (r, material) in enumerate([(8.6, dark), (7.7, nickel), (5.9, steel), (5.2, nickel)]):
        dial("Keyboard lock", (-138, -2.2 - i * 0.78, 116), r, 1.7, material)
    block("Keyway", (-138, -5.52, 116), (2, 0.6, 8), dark, 0.28, (0, 0.32, 0))
    for z in [111, 121]:
        block("Lock icon", (-153, -2.25, z), (5, 0.3, 3.8), nickel, 0.12)
        for dx in [-1.6, 1.6]:
            block("Shackle", (-153 + dx, -2.28, z + 2.6), (0.6, 0.32, 2.9), nickel, 0.08)
        block("Shackle", (-153, -2.28, z + 4), (3.8, 0.32, 0.6), nickel, 0.08)
    for x, word, tint in [
        (-124, "PWR", mat("Green lamp", "83ff68", 0.2, 0, 1.4)),
        (-109, "HDD", mat("HDD lens", "8c2414", 0.24, 0, 0.2)),
    ]:
        print_on(word, (x, -2.24, 120), 4.4, ivory, "narrow")
        block("Recess", (x, -2.6, 110), (8, 1.2, 4.4), dark, 0.5)
        block(
            "DriveLED" if word == "HDD" else "Power lamp",
            (x, -3.1, 110),
            (5.7, 1.8, 2.75),
            tint,
            0.56,
        )
    for x, word, tint in [
        (-92, "TURBO", mat("Turbo green", "138145", 0.23, 0, 0.5)),
        (-73, "RESET", mat("Reset red", "f03719", 0.26)),
    ]:
        print_on(word, (x, -2.24, 107.8), 4.2, ivory, "narrow")
        block("Button collar", (x, -2.96, 118.6), (14.6, 2.3, 14.4), dark, 1)
        block(word, (x, -4.88, 118.6), (10.7, 4.8, 10.7), tint, 1.2)
    # Three half-height bays. The top drive is empty, the HDD is internal.
    block("Bay cage", (119, -0.24, 78), (151, 1.4, 128), dark, 0.55)
    for z in (36, 78):
        block("Bay cover", (119, -1.2, z), (148.3, 2.6, 40.5), ivory, 1.1)
    fdd = mat("Drive face", "bab4a3")
    block("Empty drive", (119, -1.64, 120), (148.3, 3.6, 40.4), fdd, 0.9)
    block("Finger recess", (119, -3.37, 120), (65, 0.66, 30), shadow, 0.3)
    block("Finger rest", (119, -3.8, 110), (59, 1.1, 9), fdd, 0.48)
    block("Empty slot", (119, -4, 122), (140, 2, 5.3), dark, 0.8)
    dial("Latch collar", (84, -5.3, 132), 5.7, 4, shadow)
    block("Latch", (99, -9, 132), (37, 6, 6), ivory, 1.35)
    dial("Inactive indicator", (61, -3.8, 132), 2.6, 2, mat("Dark acrylic", "4f1512"))
    for side in (-1, 1):
        for i in range(34):
            block(
                "Chassis vent",
                (side * 222.5, 52 + 4.4 * i, 47),
                (0.7, 1.8, 49),
                shadow,
                0.26,
            )
    block("Switch well", (222.8, 316, 103), (3, 72, 48), dark, 1.4)
    block(
        "Mains switch",
        (227, 316, 103),
        (12, 41, 20),
        mat("Safety red", "aa2015"),
        2,
        (0, 0, -0.17),
    )
    block("I", (234, 306, 103), (1, 1.4, 8), ivory, 0.3)
    # Rear I/O shield and PSU. Round cutouts are dark insets.
    block("Rear chassis", (0, 408, 78), (439, 3, 137), steel, 1)
    for j in range(8):
        x = -191 + 22 * j
        block("Expansion shield", (x, 411, 81), (19, 2, 111), nickel, 0.64)
        dial("Slot screw", (x, 412, 132), 2.5, 2, dark)
        if j in [1, 4, 5, 6]:
            block("D-sub", (x, 414, 90), (12, 6, 20 if j == 1 else 40), dark, 1.4)
            for z in (64, 116):
                dial("Screw post", (x, 414, z), 2.55, 7, nickel)
    block("Power supply", (133, 410, 80), (163, 2, 122), nickel, 0.6)
    dial("Fan", (103, 412, 79), 39, 2, dark)
    for i in range(-6, 7):
        block(
            "Fan guard",
            (103, 414, 79 + i * 5.5),
            (2 * (39**2 - (i * 5.5) ** 2) ** 0.5, 2, 1.6),
            nickel,
            0.56,
        )
    for z in (60, 101):
        block("IEC socket", (177, 414, z), (34, 8, 24), dark, 2)
    dial("Keyboard DIN", (-9, 411, 36), 8, 8, dark)


def monitor():
    """Beige tilt-base colour CRT with a separate dark escutcheon."""
    shell = mat("Monitor ABS", "dad3bd", 0.46)
    border = mat("Surround", "c2bca9", 0.48)
    inset = mat("Monitor inset", "343438", 0.5)
    black = mat("Dial", "202021")
    x = -17
    dial("Swivel", (x, 153, -29), 126, 14, border, (0, 0, 0))
    dial("Bearing", (x, 153, -19), 106, 7, inset, (0, 0, 0))
    block("Tilt cradle", (x, 142, -1), (223, 199, 31), shell, 9)
    block("Display cabinet", (x, 88, 152), (348, 147, 297), shell, 9)
    block("Split line", (x, 59, 152), (350, 4, 298), inset, 1.6)
    block("Monitor fascia", (x, 29, 152), (352, 57, 300), shell, 5)
    rings = []
    for y, w, h in [(139, 346, 295), (199, 336, 282), (319, 211, 183), (363, 206, 176)]:
        rings.extend(
            mm((x + a * w / 2, y, 152 + b * h / 2)) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        )
    faces = [(0, 1, 2, 3), (15, 14, 13, 12)]
    for base in [0, 4, 8]:
        for j in range(4):
            a = base + j
            b = base + (j + 1) % 4
            faces.append((a, a + 4, b + 4, b))
    mesh("Tapered rear housing", rings, faces, shell, 0.006, 5)
    for i in range(-24, 25):
        block("Thermal vent", (x + i * 6, 117, 300.55), (2.3, 61, 0.64), inset, 0.22)
    for s in (-1, 1):
        for i in range(19):
            block(
                "Louvre",
                (x + s * 174, 115, 161 + i * 5.65),
                (0.64, 70, 2.2),
                inset,
                0.22,
            )
    for i in range(-12, 13):
        block("Exhaust", (x + i * 6, 363, 188), (2.3, 1, 63), inset, 0.3)
    trinitron.frame(
        "Outer bevel",
        [
            (0.329, 0.252, 0.011, 0.002, 0),
            (0.329, 0.252, 0.011, -0.004, 0),
            (0.327, 0.250, 0.011, -0.006, 0),
            (0.310, 0.239, 0.014, -0.006, 0),
            (0.307, 0.236, 0.014, -0.004, 0),
        ],
        border,
    )
    trinitron.frame(
        "Shroud",
        [
            (0.308, 0.237, 0.014, -0.004, 0),
            (0.305, 0.234, 0.015, -0.017, 0),
            (0.301, 0.232, 0.015, -0.019, 0),
            (0.294, 0.228, 0.018, -0.019, 0),
            (0.286, 0.216, 0.020, -0.014, 0.008),
            (0.281, 0.211, 0.022, -0.0135, 0.011),
            (0.280, 0.210, 0.022, -0.012, 0.011),
        ],
        inset,
    )
    trinitron.tube(mat("Tube glass", "050612", 0.22, 0.04, 0.45))
    block("Control panel", (x, -0.5, 23), (324, 2.5, 30), border, 2)
    print_on("RGB", (-160, -1.9, 24), 13, inset, "italic")
    print_on("ENHANCED COLOR", (-119, -1.9, 23), 6, inset, "narrow")
    for cx, word in [(48, "BRIGHT"), (81, "CONTRAST")]:
        print_on(word, (cx, -1.88, 31), 4.1, inset, "narrow")
        dial(word, (cx, -4, 19), 7.2, 8, inset)
        block("Indicator", (cx, -8, 23), (1, 1, 3.8), shell)
    block("Switch", (126, -3, 23), (23, 3.9, 18), black, 0.94)
    block("Power", (126, -6, 23), (17, 5.9, 12), shell, 1)
    dial("Power LED", (105, -2, 23), 2, 1.6, mat("Monitor power", "98ff62", 0.28, 0, 2))


def wires():
    black = mat("Black cord", "28262a")
    ivory = mat("DIN cord", "b8b09c")

    def route(name, pts, r, tint):
        cord(name, [mm(p) for p in pts], r * 0.001, tint)

    route(
        "Display cable",
        [
            (-48, 360, 281),
            (-46, 403, 264),
            (-134, 411, 226),
            (-169, 408, 160),
            (-169, 383, 90),
            (-169, 363, 90),
        ],
        3.7,
        black,
    )
    route(
        "Monitor supply",
        [
            (42, 360, 277),
            (77, 415, 242),
            (165, 428, 134),
            (177, 395, 101),
            (177, 363, 101),
        ],
        3.45,
        black,
    )
    route(
        "Mains",
        [
            (177, 363, 60),
            (177, 392, 60),
            (193, 435, 10),
            (263, 475, 4),
            (467, 518, 4),
            (920, 583, 4),
        ],
        3.6,
        black,
    )
    route(
        "Keyboard lead",
        [
            (-167, -149, 22),
            (-174, -119, 14),
            (-234, -112, 10),
            (-270, -75, 5),
            (-258, 92, 4),
            (-253, 332, 4),
            (-213, 392, 5),
            (-79, 398, 5),
            (-9, 383, 36),
            (-9, 358, 36),
        ],
        2.3,
        ivory,
    )


def build():
    group("DTK TECH-1230", case, UNIT)
    from dtk_keyboard import keyboard

    group("Enhanced keyboard", lambda: keyboard(None), (0, -0.25, 0))
    group("Wiring", wires)
    return group("RGB monitor", monitor, CRT)


def anchors(xy):
    return {
        name: xy(Vector(UNIT) + Vector(mm((x, -4, z))))
        for name, x, z in [("key", -73, 118.6), ("activity", -109, 110)]
    }


cameras = {
    "desk": ((0.505, -1.45, 0.697), (0, -0.047, 0.209), 43, -0.124, -0.01),
    "deck": ((0.057, -0.615, 0.229), (-0.003, -0.054, 0.085), 46, -0.006, 0),
    "play": ((0.005, -0.849, 0.365), (0, -0.007, 0.357), 56, 0, 0),
}
