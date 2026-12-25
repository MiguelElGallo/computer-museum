"""Amiga 500 with a Workbench disk, a second 880 KB drive and two-button mouse.

Dimensions are millimetres. Keyboard coordinates start at the front left corner
of the plastic shell. The disk groups are independent so the drives can load
in sequence. Positive local Y always points towards the shutter of a disk.
"""

from math import atan, cos, pi, sin

from parts import box, cord, cyl, group, label, mat, mesh

PITCH = 19.05
SLOPE = 0.15
TILT = atan(SLOPE)
TOP = (TILT, 0, 0)
FRONT = (pi / 2, 0, 0)
SYSTEM_TRAVEL = (-0.056, 0, 0)
GAME_TRAVEL = (0, 0.057, 0)
DF0_LED = (0.109, -0.198, 0.0418)
DF1_LED = (0.218, -0.143, 0.011)


def mm(x, y, z):
    return x / 1000, y / 1000, z / 1000


def deck(x, y, height):
    return mm(x, y - sin(TILT) * height, 23 + y * SLOPE + cos(TILT) * height)


def loft(name, outlines, material, bevel=0, segments=2):
    """Sweep CCW cross sections between centre lines, closing both ends."""
    n = len(outlines[0])
    faces = [list(reversed(range(n))), list(range((len(outlines) - 1) * n, len(outlines) * n))]
    for j in range(len(outlines) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    return mesh(
        name, [v for ring in outlines for v in ring], faces, material, bevel / 1000, segments
    )


def profile(name, shape, left, right, material, bevel):
    return loft(name, [[mm(x, y, z) for y, z in shape] for x in (left, right)], material, bevel, 3)


def plastic():
    return mat("A500 • warm grey", "D6D1BC", 0.47)


def dark():
    return mat("A500 • opening", "242321", 0.54)


def shell():
    body = plastic()
    shadow = dark()
    base = mat("A500 • lower shell", "B7B19B", 0.52)
    groove = mat("A500 • seams", "615C4F", 0.6)
    for x in (32, 442):
        for y in (28, 274):
            cyl("Rubber foot", mm(x, y, 1.7), 0.009, 0.0034, shadow, bevel=0.0006, vertices=18)
    profile(
        "A500 • underside",
        [(3, 12), (12, 3), (292, 3), (301, 9), (301, 18), (3, 16)],
        2,
        472,
        base,
        1.45,
    )
    profile("A500 • shell seam", [(2, 15), (301, 17), (301, 20), (2, 18)], 1, 473, groove, 0.65)
    profile(
        "A500 • main wedge",
        [
            (0, 17),
            (302, 18.7),
            (302, 51),
            (298, 55),
            (188, 55),
            (149, 45.35),
            (6, 23.9),
            (2, 22.4),
            (0, 20.4),
        ],
        0,
        474,
        body,
        1.8,
    )
    profile(
        "A500 • raised back",
        [
            (153, 45),
            (294, 46),
            (294, 58.4),
            (291, 60),
            (206, 60),
            (195, 59.5),
            (176, 54),
            (153, 46.6),
        ],
        6,
        468,
        body,
        1.25,
    )
    box("A500 • parting line", mm(237, 153, 46), mm(462, 1.1, 0.5), groove, 0.0002, TOP)
    # Continuous horizontal channels over the motherboard, with a comb of
    # fine vanes along the very back edge.
    for i in range(10):
        y = 211 + 6.85 * i
        box("Cooling slit", mm(237, y, 60.02), mm(458, 2.4, 0.35), groove, 0.00015)
        box("Raised rail", mm(237, y + 2.6, 60.52), mm(460, 3.8, 1.8), body, 0.00078)
    box("Cooling intake", mm(237, 290, 59.95), mm(451, 20, 0.36), groove, 0.00015)
    for i in range(77):
        box("Vertical louvre", mm(13 + i * 5.89, 290, 59.9), mm(3.9, 22.5, 4.2), body, 0.0009)
    # Extruded tone-on-tone lettering on the sloped area, above the logo badge.
    emboss = mat("A500 • relief", "C4BCA5", 0.47)
    raised = label(
        "AMIGA", mm(404, 184.8, 56.9), 0.022, emboss, (atan(0.289), 0, 0), "serif", width=0.107
    )
    raised.data.extrude = 0.0006
    raised.data.shear = 0.23
    silver = mat("A500 • brushed silver", "888D90", 0.35, 0.55)
    blue = mat("A500 • Commodore blue", "244680")
    red = mat("A500 • Commodore red", "D03625")
    box("Inset badge", deck(444, 142, 0.15), mm(18, 18, 0.8), groove, 0.00035, TOP)
    box("Metal badge", deck(444, 142, 0.56), mm(17, 17, 0.6), silver, 0.00025, TOP)
    label("C", deck(441.6, 142, 1), 0.015, mat("A500 • badge white", "FAF8EF"), TOP, "black")
    for d, material in ((1, blue), (-1, red)):
        box(
            "Commodore bars",
            deck(448, 142 + 1.6 * d, 1),
            mm(5.4, 1.85, 0.3),
            material,
            0.00013,
            TOP,
        )
    for y, word, material in [
        (131, "POWER", mat("A500 • power lamp", "F22413", 0.27, 0, 2)),
        (124, "DRIVE", mat("DF0 activity", "6F3814", 0.35)),
    ]:
        box(word + " seat", deck(444, y, 0.16), mm(18, 3.7, 0.74), groove, 0.00031, TOP)
        box(word + " indicator", deck(444, y, 0.52), mm(16.5, 2.55, 0.56), material, 0.00025, TOP)
        label(word, deck(423, y, 0.35), 0.00445, groove, TOP)
    # Right edge of the wedge, with the DF0 mouth, thumb cutout and long eject bar.
    box("DF0 • recessed fascia", mm(474, 216, 31), mm(1.1, 120, 23), base, 0.00054)
    box("DF0 • slot lip", mm(474.65, 216, 30), mm(0.85, 99, 8.2), groove, 0.00039)
    box("DF0 • slot", mm(475, 216, 30), mm(0.8, 96, 6.2), shadow, 0.00037)
    box("DF0 • thumb recess", mm(474.8, 216, 30), mm(1.3, 25, 15), shadow, 0.0006)
    box("DF0 • eject surround", mm(474.7, 251, 21), mm(1, 21, 6), groove, 0.00048)
    box("DF0 • eject", mm(477, 251, 21), mm(5.8, 18, 4.8), body, 0.00079)
    for i in range(3):
        box("Eject grip", mm(479.95, 251, 19.85 + i * 1.1), mm(0.24, 14, 0.32), base)
    # Detachable side access panel over the expansion bus.
    box("Expansion door", mm(-0.2, 223, 31), mm(0.7, 118, 23), groove, 0.0003)
    box("Expansion door cover", mm(-0.64, 223, 31), mm(1, 116, 21.5), body, 0.00045)
    for i in range(8):
        box("Expansion door ribs", mm(-1.2, 188 + 9 * i, 31), mm(0.4, 2, 13), base, 0.00017)


def keyboard():
    paper = mat("A500 • ivory key", "F1ECDA", 0.41)
    modifier = mat("A500 • modifier key", "A69E8C", 0.48)
    ink = mat("A500 • key ink", "151413", 0.66)
    shadow = dark()
    p = PITCH

    def well(x, y, w, d):
        box("Keyboard aperture", deck(x, y, 0.16), mm(w, d / cos(TILT), 0.8), shadow, 0.00039, TOP)

    def key(x, y, word, width=1, grey=False, depth=1):
        hx, hy = (width * p - 1) / 2, (depth * p - 1) / 2
        corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        loft(
            "Key • " + (word or "Space"),
            [
                [deck(x + i * (hx - margin), y + j * (hy - margin), z) for i, j in corners]
                for z, margin in ((0.1, 0), (2, 0.04), (9.9, 1.73), (10.7, 2.44))
            ],
            modifier if grey else paper,
            0.42,
        )
        if not word:
            return
        if word in ("Amiga L", "Amiga R"):
            label("A", deck(x - 1, y, 10.82), 0.009, ink, TOP, "italic")
            for n in range(3):
                box(
                    "Amiga flash",
                    deck(x + 2 + n * 1.3, y, 10.84),
                    mm(0.53, 5.3, 0.14),
                    ink,
                    rot=(TILT, 0, -0.26),
                )
            return
        if word in ("←", "→", "↓", "↑"):
            # Arrow stems and triangles are geometry, independent of system glyphs.
            theta = {"←": pi, "→": 0, "↓": -pi / 2, "↑": pi / 2}[word]
            profile_xy = [
                (-4, -0.54),
                (1.2, -0.54),
                (1.2, -2.6),
                (4.5, 0),
                (1.2, 2.6),
                (1.2, 0.54),
                (-4, 0.54),
            ]
            mesh(
                "Cursor legend",
                [
                    deck(
                        x + cos(theta) * u - sin(theta) * v,
                        y + sin(theta) * u + cos(theta) * v,
                        10.86,
                    )
                    for u, v in profile_xy
                ],
                [list(range(7))],
                ink,
            )
            return
        if len(word) == 2 and not word.startswith("F"):
            label(word[0], deck(x - 2.7, y + 3.1, 10.86), 0.0064, ink, TOP, "black")
            label(word[1], deck(x - 2.7, y - 2.4, 10.86), 0.0064, ink, TOP, "black")
        elif word == "Caps":
            label("Caps", deck(x, y + 2.5, 10.86), 0.00385, ink, TOP)
            label("Lock", deck(x, y - 1.6, 10.86), 0.00385, ink, TOP)
            box(
                "Caps lock light",
                deck(x, y - 5.3, 10.86),
                mm(5, 1.3, 0.17),
                mat("A500 • Caps", "88251C"),
                0.00008,
                TOP,
            )
        else:
            size = 0.0084 if len(word) == 1 else 0.0056
            align = "CENTER" if len(word) > 3 else "LEFT"
            label(
                word,
                deck(x if align == "CENTER" else x - hx + 4.1, y + hy - 6.8, 10.86),
                size,
                ink,
                TOP,
                "black" if len(word) <= 3 else "bold",
                align,
            )

    # Standard US 94-key layout. The vertical keys on the keypad bridge two rows.
    left = 13
    main = left + 7.5 * p
    base = 32
    well(main, base + 2.5 * p, 15 * p + 2, 4 * p + 2)
    well(main, base, 13.18 * p, p + 2)
    rows = [
        [("Alt", 1.3), ("Amiga L", 1.3), ("", 7.8), ("Amiga R", 1.3), ("Alt", 1.3)],
        [("Shift", 2.5), *list("ZXCVBNM"), "<,", ">.", "?/", ("Shift", 2.5)],
        [("Ctrl", 1), ("Caps", 1), *list("ASDFGHJKL"), ":;", "\"'"],
        [("Tab", 1.5), *list("QWERTYUIOP"), "{[", "}]"],
        [
            "~`",
            "!1",
            "@2",
            "#3",
            "$4",
            "%5",
            "^6",
            "&7",
            "*8",
            "(9",
            ")0",
            "_-",
            "+=",
            "|\\",
            ("←", 1),
        ],
    ]
    for row, items in enumerate(rows):
        x = left + (p if row == 0 else 0)
        for item in items:
            special = isinstance(item, tuple)
            word, width = item if special else (item, 1)
            key(x + width * p / 2, base + row * p, word, width, special and bool(word))
            x += width * p
    # A single reverse-L return cap spans the home row and the bracket row.
    x, y = left + 13 * p, base + 2 * p
    rings = []
    for z, inset in ((0.1, 0.5), (2, 0.54), (9.9, 2.23), (10.7, 2.94)):
        rings.append(
            [
                deck(x + u, y + v, z)
                for u, v in [
                    (inset, -p / 2 + inset),
                    (2 * p - inset, -p / 2 + inset),
                    (2 * p - inset, 1.5 * p - inset),
                    (0.5 * p + inset, 1.5 * p - inset),
                    (0.5 * p + inset, 0.5 * p - inset),
                    (inset, 0.5 * p - inset),
                ]
            ]
        )
    loft("Key • Return", rings, modifier, 0.39)
    label("Return", deck(x + p, y, 10.86), 0.0056, ink, TOP)
    # Stepped esc and two banks of five wide F keys.
    y = base + 5.25 * p
    well(left + p / 2, y, p + 2, p + 2)
    key(left + p / 2, y, "Esc", grey=True)
    for index in range(2):
        x = left + p * (1.55 + index * 6.79)
        well(x + 3.13 * p, y, 6.25 * p + 1.85, p + 2)
        for i in range(5):
            key(x + (i + 0.5) * 1.25 * p, y, "F" + str(1 + index * 5 + i), 1.25, True)
    cursor = 336
    well(cursor, base + 4 * p, p * 3 + 2, p + 2)
    key(cursor - 0.75 * p, base + 4 * p, "Del", 1.5, True)
    key(cursor + 0.75 * p, base + 4 * p, "Help", 1.5, True)
    well(cursor, base + p, p * 3 + 2, p + 2)
    well(cursor, base + 2 * p, p + 2, p + 2)
    for i, word in enumerate(["←", "↓", "→"]):
        key(cursor + (i - 1) * p, base + p, word)
    key(cursor, base + 2 * p, "↑")
    pad = 422
    well(pad, base + 2 * p, 4 * p + 2, 5 * p + 2)
    for row, words in enumerate(
        [("0", "."), ("1", "2", "3"), ("4", "5", "6"), ("7", "8", "9", "+"), ("(", ")", "/", "*")]
    ):
        x = pad - 2 * p
        for word in words:
            width = 2 if word == "0" else 1
            key(x + width * p / 2, base + row * p, word, width, row == 4 or word == "+")
            x += width * p
    key(pad + 1.5 * p, base + 0.5 * p, "Enter", 1, True, 2)
    key(pad + 1.5 * p, base + 2 * p, "-", grey=True)


def ports():
    steel = mat("A500 • steel", "8F9490", 0.3, 0.72)
    gold = mat("A500 • pins", "D8B47A", 0.26, 0.55)
    for x, title, pins in [
        (113, "VIDEO", 23),
        (185, "SERIAL", 25),
        (247, "PARALLEL", 25),
        (321, "DISK DRIVE", 23),
        (382, "MOUSE", 9),
        (422, "JOYSTICK", 9),
    ]:
        w = 13 + pins * 1.4
        box("D-sub bezel", mm(x, 302, 31), mm(w, 1.25, 14.4), steel, 0.00052)
        box(title, mm(x, 302.8, 31), mm(w - 8, 1.35, 12.4), dark(), 0.00061)
        for r in range(2):
            cols = pins // 2 + r
            for i in range(cols):
                cyl(
                    "D-sub",
                    mm(x + (i - cols / 2 + 0.5) * 2.65, 303.7, 29.5 + r * 3),
                    0.00054,
                    0.001,
                    gold,
                    FRONT,
                    vertices=8,
                )
        label(title, mm(x, 302.1, 43), 0.0037, dark(), (pi / 2, 0, pi))
    box("Power supply", mm(60, 302, 30), mm(15, 1, 16), dark(), 0.00047)
    for i, color in enumerate(("9D2828", "E9E7D9")):
        x = 19 + i * 12
        cyl("Audio rim", mm(x, 303, 31), 0.0054, 0.003, steel, FRONT, 0.0005)
        cyl("Stereo", mm(x, 305, 31), 0.0045, 0.002, mat("Phono " + color, color), FRONT)
        cyl("Jack", mm(x, 306, 31), 0.0025, 0.001, dark(), FRONT)


def computer():
    shell()
    keyboard()
    ports()


def external():
    """Compact ridged third-party DF1 enclosure, styled for the A500."""
    body = plastic()
    lower = mat("DF1 • lower case", "BDB7A5", 0.51)
    shadow = dark()
    for x in (-52, 52):
        for y in (-64, 64):
            cyl("Drive foot", mm(x, y, 2), 0.006, 0.004, shadow, bevel=0.0005, vertices=18)
    box("Drive • base", mm(0, 0, 9), mm(135, 174, 11), lower, 0.0025)
    box("Drive • separation line", mm(0, 0, 14.6), mm(135, 174, 1.7), shadow, 0.00075)
    box("Drive • cover", mm(0, 0, 26), mm(138, 176, 23), body, 0.0025, segments=5)
    box("Drive • face", mm(0, -87.5, 21), mm(133, 3, 33), body, 0.00139)
    box("Disk inlet lip", mm(0, -89.04, 23), mm(103, 0.9, 8.5), lower, 0.00044)
    box("Disk inlet", mm(0, -89.5, 23), mm(98, 0.95, 6.1), shadow, 0.00045)
    box("Finger recess", mm(0, -89.75, 23), mm(27, 0.54, 14), shadow, 0.00024)
    box("Release socket", mm(44, -89.3, 11), mm(22, 1.35, 8), shadow, 0.00055)
    box("Release button", mm(44, -91, 11), mm(20, 5, 6.7), lower, 0.001)
    for i in range(3):
        box("Button texture", mm(44, -93.5, 9.6 + i * 1.4), mm(16, 0.35, 0.55), body, 0.00014)
    box("Drive lamp bezel", mm(-48, -89, 11), mm(16, 1, 4.7), shadow, 0.00047)
    box(
        "Drive activity",
        mm(-48, -89.6, 11),
        mm(13.5, 0.9, 2.8),
        mat("DF1 activity", "7F4813", 0.39),
        0.00037,
    )
    for i in range(14):
        y = 2 + 5.5 * i
        box("DF1 • air slot", mm(0, y, 37.42), mm(120, 1.4, 0.36), shadow, 0.00015)
        box("DF1 • fin", mm(0, y + 2.7, 37.79), mm(121, 3.4, 1.55), body, 0.0007)
    for i in (-1, 1):
        for j in range(7):
            box("Side vent", mm(69 * i, 38, 18 + j * 2.35), mm(0.23, 71, 1), shadow)
    box("DF1 plaque", mm(0, -57, 37.64), mm(106, 24, 0.75), lower, 0.00033)
    box(
        "Drive print",
        mm(0, -57, 38.07),
        mm(104.4, 22.4, 0.32),
        mat("Drive • label", "E9E6D8"),
        0.00015,
    )
    label("AMIGA", mm(-23, -55.4, 38.31), 0.013, shadow, font="serif")
    label("3.5   EXTERNAL  DRIVE", mm(-23, -62.2, 38.31), 0.00415, shadow, font="narrow")
    label("DF1:", mm(32, -57, 38.31), 0.0145, shadow, font="black")
    for i, color in enumerate(("C83732", "ED9D24", "319373", "1066A7")):
        box(
            "Label accent",
            mm(8 + i * 2, -57, 38.31),
            mm(1.65, 18, 0.1),
            mat("DF1 band " + color, color),
            rot=(0, 0, -0.27),
        )


def disk(kind):
    """90 × 94 mm double-density disk with a shutter and write-protect tab."""
    info = {
        "system": ("2451A5", "21458A", "Workbench 1.3", "DF0:    SYSTEM"),
        "game": ("C93429", "C32E22", "STAR RUN", "DF1:    GAME"),
        "spare": ("252833", "1C6492", "DATA", "3.5    DD"),
    }
    color, band, title, caption = info[kind]
    case = mat("Floppy • " + kind, color, 0.49)
    metal = mat("Shutter steel", "B2B5B4", 0.34, 0.66)
    label_ink = mat("Disk ink", "1B2230")
    paper = mat("Disk paper", "FAF5E8", 0.72)
    stripe = mat("Disk band " + kind, band)
    shape = [(-45, -47), (45, -47), (45, 42), (40, 47), (-45, 47)]
    loft("3.5 inch floppy", [[mm(x, y, z) for x, y in shape] for z in (-1.6, 1.6)], case, 0.65, 3)
    box("Shutter seat", mm(0, 30, 1.59), mm(68, 34, 0.25), dark(), 0.0001)
    box("Shutter • broad", mm(-6, 31.2, 1.78), mm(34, 31.6, 0.38), metal, 0.00016)
    box("Shutter • narrow", mm(19.9, 31.2, 1.78), mm(5.1, 31.6, 0.38), metal, 0.00016)
    for y in (16.6, 45.4):
        box("Shutter • bridge", mm(14.25, y, 1.78), mm(6.6, 2.6, 0.38), metal, 0.00015)
    box("Shutter fold", mm(-0.25, 47, 0), mm(45.4, 0.38, 3.77), metal, 0.00017)
    box("Reverse shutter", mm(0, 31, -1.7), mm(45, 31, 0.32), metal, 0.00015)
    cyl("Hub", mm(0, 0, -1.61), 0.012, 0.0005, metal, bevel=0.00017)
    cyl("Centre bore", mm(0, 0, -1.92), 0.00218, 0.00013, dark())
    box("Drive pin", mm(0, -7, -1.91), mm(4, 3, 0.18), dark())
    box("Write protect", mm(-40, -39, 1.61), mm(4, 6, 0.22), dark(), 0.0001)
    box("Slider", mm(-40, -40.3, 1.75), mm(3.6, 2.62, 0.26), case, 0.00012)
    mesh("Insert arrow", [mm(-39, 35, 1.7), mm(-33, 35, 1.7), mm(-36, 41, 1.7)], [(0, 1, 2)], paper)
    box("Paper", mm(0, -19.8, 1.71), mm(71, 51, 0.24), paper, 0.00011)
    box("Label ribbon", mm(0, -2.8, 1.87), mm(71, 10, 0.1), stripe)
    label(caption, mm(0, -2.8, 1.99), 0.0062, paper, font="bold")
    label(
        title,
        mm(0, -21.6, 1.96),
        0.0098 if kind == "system" else 0.0128,
        label_ink,
        font="italic" if kind == "system" else "black",
    )
    box("Fine line", mm(0, -33, 1.9), mm(64, 0.44, 0.12), label_ink)
    label("AMIGA    •    880 KB", mm(-10, -39.2, 1.98), 0.00431, label_ink)
    for i, color in enumerate(("CC3723", "DB7C24", "EDC827", "31976B", "2166B9")):
        box(
            "Paper stripes",
            mm(18 + 3 * i, -39.2, 1.9),
            mm(2.6, 6, 0.1),
            mat("Floppy stripe " + color, color),
            rot=(0, 0, -0.27),
        )


def mouse():
    """Two-button tank mouse with the stepped shoulder of the original case."""
    body = plastic()
    base = mat("Mouse • shell", "C3BDA8")
    top = mat("Mouse • buttons", "AAA28E")
    box("Mouse • pan", mm(0, 0, 6), mm(64, 100, 11), base, 0.004)
    box("Mouse • seam", mm(0, 0, 11.4), mm(65, 100, 1.6), dark(), 0.00075)
    profile(
        "Mouse • cover",
        [(-51, 12), (50, 12), (50, 25), (47, 30), (16, 30), (-12, 26), (-45, 22), (-51, 20)],
        -33,
        33,
        body,
        2.6,
    )
    box("Button apertures", mm(0, 31, 29.9), mm(58, 31, 1), dark(), 0.00047)
    for x in (-14.4, 14.4):
        box("Mouse button", mm(x, 31, 30.4), mm(27.5, 31, 3.8), top, 0.00135)
    cyl("Mouse cable relief", mm(0, 51, 19), 0.004, 0.012, base, FRONT, 0.00063)


def wiring():
    grey = mat("Amiga • cable", "8F897B", 0.54)
    black = mat("Amiga • black jacket", "232427", 0.47)

    def cable(name, points, radius, m):
        cord(name, [mm(*point) for point in points], radius / 1000, m)

    for x, w in [(-222, 41), (-14, 41), (47, 24), (-275, 17)]:
        box("Plug", mm(x, -7, 31), mm(w, 26, 13), grey if x != -275 else black, 0.0019)
    cable(
        "DF1 • drive lead",
        [
            (-14, 2, 31),
            (-12, 31, 19),
            (11, 43, 9),
            (108, 39, 4),
            (178, 23, 4),
            (208, 44, 5),
            (228, 82, 5),
            (265, 78, 13),
            (266, 32, 21),
        ],
        3.3,
        grey,
    )
    cable(
        "Tank mouse lead",
        [
            (47, 4, 31),
            (49, 20, 19),
            (79, 24, 7),
            (152, 11, 3),
            (175, 39, 3),
            (189, 107, 3),
            (254, 128, 3),
            (337, 94, 3),
            (360, 20, 3),
            (350, -128, 3),
            (312, -174, 8),
            (312, -210, 19),
        ],
        1.9,
        grey,
    )
    cable(
        "Supply",
        [
            (-275, 2, 31),
            (-278, 42, 18),
            (-310, 78, 4),
            (-421, 99, 3),
            (-511, 85, 3),
            (-862, 182, 3),
            (-1850, 257, 3),
        ],
        2.8,
        black,
    )
    cable(
        "RGB cable",
        [
            (-222, 3, 31),
            (-238, 43, 12),
            (-273, 109, 4),
            (-255, 206, 3),
            (-214, 339, 3),
            (-183, 475, 3),
            (-104, 490, 3),
            (-14, 453, 32),
            (21, 437, 132),
        ],
        3.2,
        black,
    )
    cable(
        "TV power",
        [
            (-40, 427, 84),
            (-60, 448, 25),
            (-140, 470, 3),
            (-300, 426, 3),
            (-470, 461, 3),
            (-1850, 420, 3),
        ],
        3,
        black,
    )


def build():
    group("Amiga 500", computer, mm(-335, -322, 0))
    group("External drive DF1", external, mm(266, -54, 0))
    group("SystemDisk", lambda: disk("system"), mm(146, -106, 30), pi / 2)
    group("GameDisk", lambda: disk("game"), mm(266, -151, 23))
    group("Spare 3.5 inch disk", lambda: disk("spare"), mm(207, -260, 2.1), -0.19)
    group("Tank mouse", mouse, mm(312, -265, 0))
    group("Amiga cables", wiring)
