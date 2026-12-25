"""Atari 65XE, later shell with ECI. Local design dimensions are millimetres.

The long case is moulded in three distinct cross sections. The two sloping
decks share an angle, but the back louvres sit level with the tabletop.
"""

from math import atan, cos, pi, sin

from parts import box, cyl, label, mat, mesh

PITCH = 19.05
TILT = atan(0.175)
S, C = sin(TILT), cos(TILT)
ROT = (TILT, 0, 0)


def mm(x, y, z):
    return x * 0.001, y * 0.001, z * 0.001


def deck(x, y, h, step=0):
    """Height h normal to the inclined keyboard, or its raised console."""
    return mm(x, y - S * h, 21 + 0.175 * (y + 117.5) + C * h + step)


def loft(name, rings, material, radius=0, segments=2):
    """Join CCW outlines along a local axis, including both end caps."""
    n = len(rings[0])
    faces = [list(reversed(range(n))), list(range(n * (len(rings) - 1), n * len(rings)))]
    for k in range(len(rings) - 1):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    return mesh(
        name, [p for ring in rings for p in ring], faces, material, radius * 0.001, segments
    )


def profile(name, path, material, radius, width=350):
    """Extrude a side profile in (depth, height) across the machine."""
    return loft(
        name, [[mm(x, y, z) for y, z in path] for x in (-width / 2, width / 2)], material, radius, 3
    )


def plaque(name, x, y, w, d, h, material, step=0, shear=0, bevel=0.22):
    lines = []
    for z in (h - 1.5, h):
        lines.append(
            [
                deck(x + i * w / 2 + j * shear / 2, y + j * d / 2, z, step)
                for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            ]
        )
    return loft(name, lines, material, bevel)


def enclosure(shell, lower, well):
    for x in (-148, 148):
        for y in (-83, 95):
            cyl("Non-slip foot", mm(x, y, 1.5), 0.009, 0.003, well, bevel=0.00055, vertices=18)
    profile(
        "XE • lower pan",
        [(-109, 8), (-96, 2.8), (114, 2.8), (117.5, 6), (117.5, 43), (30, 43), (-109, 8.8)],
        lower,
        0.85,
        339,
    )
    profile(
        "XE • recessed bridge",
        [(-6, 25), (49, 8), (49, 49), (25, 49), (2, 39), (-6, 38)],
        lower,
        0.8,
        340,
    )
    profile(
        "XE • lower lip",
        [(-117.5, 10.1), (-116, 7.4), (-114, 6.8), (2, 27.1), (2, 33.65), (-117.5, 12.75)],
        lower,
        0.85,
    )
    profile(
        "XE • front seam", [(-116.6, 12.1), (1, 32.65), (1, 35), (-116.6, 14.45)], well, 0.15, 348
    )
    profile(
        "XE • keyboard fascia",
        [
            (-117.5, 13.45),
            (2, 34.36),
            (2, 41.9125),
            (-114, 21.6125),
            (-116.1, 20.48),
            (-117.25, 18.9),
            (-117.5, 17.4),
        ],
        shell,
        1.05,
    )
    # The upper row overhangs its own triangular end piece.
    profile(
        "XE • console",
        [
            (4, 30),
            (6.2, 26.6),
            (35.2, 11),
            (39.5, 11.2),
            (42, 14),
            (42, 50.5),
            (40.8, 53.55),
            (38.4, 55),
            (36, 55.06),
            (7.4, 50.06),
            (5, 48.4),
            (4, 46.1),
        ],
        shell,
        1.45,
    )
    # Rear cover with a lowered bed for the diagonal cooling vanes.
    profile(
        "XE • rear casting",
        [(44, 13), (47, 8.4), (114, 8.4), (117.5, 12.8), (117.5, 51.6), (44, 51.6)],
        shell,
        1.25,
    )
    box("XE • rear front roll", mm(0, 49.5, 50), mm(350, 11, 12), shell, 0.0043, segments=5)

    # The vane tops run into solid triangular cheeks at both ends.
    for left, right, dx_left, dx_right in ((-175, -166, 0, 64), (103, 175, 64, 0)):
        loft(
            "XE • louvre end",
            [
                [
                    mm(left, 51, z),
                    mm(right, 51, z),
                    mm(right + dx_right, 117.5, z),
                    mm(left + dx_left, 117.5, z),
                ]
                for z in (48.5, 56)
            ],
            shell,
            1.65,
            3,
        )
    pitch = 269 / 37
    for i in range(37):
        x = -166 + pitch * (i + 0.5)
        # Each rib ends at the rear edge rather than sticking out past the case.
        shape = [
            (-3, 51.4),
            (3, 51.4),
            (3, 53.6),
            (2.65, 54.85),
            (1.45, 55.7),
            (0, 56),
            (-1.45, 55.7),
            (-2.65, 54.85),
            (-3, 53.6),
        ]
        loft(
            f"XE • louvre {i + 1:02d}",
            [
                [mm(x + u + (y - 51) * 64 / 66.5, y, h) for u, h in reversed(shape)]
                for y in (51, 117.5)
            ],
            shell,
            0.25,
        )
        if i:
            # A support web interrupts each slot just in front of the rear edge.
            for y1, y2 in [(54, 91), (94, 114)]:
                u = x - pitch / 2
                strip = [
                    mm(u + a + (y - 51) * 64 / 66.5, y, 51.78)
                    for a, y in [(-0.72, y1), (0.72, y1), (0.72, y2), (-0.72, y2)]
                ]
                mesh("XE • cooling slot", strip, [(0, 1, 2, 3)], well)


def console(shell, well, ink):
    aluminium = mat("XE • satin aluminium", "8A8A83", 0.32, 0.48)
    argent = mat("XE • embossed silver", "F0F0E9", 0.29, 0.38)
    red = mat("XE • red enamel", "DF251A", 0.34)
    # The brushed plate, silver Fuji relief and scarlet wordmark.
    plaque("XE • badge border", -81, 28, 157, 11.7, 0.45, ink, 7.2, 11)
    plaque("XE • badge", -81, 28, 156.3, 11.05, 0.72, aluminium, 7.2, 10.6)
    x = -151
    plaque("XE • Fuji centre", x, 28, 1.48, 8.85, 1.15, argent, 7.2, bevel=0.1)
    for sign in (-1, 1):
        path = [
            (1.26, 4.4),
            (1.26, 1.2),
            (1.41, -0.75),
            (2, -2.35),
            (3.15, -3.58),
            (4.72, -4.25),
            (5.8, -4.4),
            (5.8, -2.66),
            (4.25, -2.1),
            (3.15, -0.78),
            (2.8, 0.87),
            (2.8, 4.4),
        ]
        if sign < 0:
            path.reverse()
        loft(
            "XE • Fuji wing",
            [[deck(x + sign * u, 28 + v, h, 7.2) for u, v in path] for h in (0.65, 1.14)],
            argent,
            0.055,
        )
    label("ATARI", deck(-130, 28, 0.99, 7.2), 0.0136, red, ROT, "black", width=0.0275)
    label("65XE", deck(-22.5, 28, 1, 7.2), 0.01375, argent, ROT, "black", width=0.026)

    # The five switch paddles turn down over the front edge of the raised strip.
    def paddle(name, x, w, matl, rim=False):
        profile_points = [
            (3.77, 42.8),
            (22.8, 42.8),
            (22.8, 53.15),
            (7.5, 50.47),
            (5.15, 49.3),
            (3.85, 47.15),
        ]
        rings = []
        for a in (x, x + w):
            ring = []
            for y, z in profile_points:
                if rim:
                    y = 13.3 + (y - 13.3) * 1.064
                else:
                    y -= 0.97
                    z += 0.86
                ring.append(mm(a + y - 3.77, y, z))
            rings.append(ring)
        loft(name, rings, matl, 0.4 if rim else 0.78, 3)

    paddle("XE • switch recess", 2.9, 144, well, True)
    for i, word in enumerate(("Help", "Start", "Select", "Option", "Reset")):
        x = 5.1 + 28.5 * i
        paddle("XE • " + word, x, 27.1, shell)
        label(word, deck(x + 19.15, 17, 1.53, 7.2), 0.00495, argent, ROT)
    ruby = mat("XE • power LED", "FF2913", 0.24, emission=2.2)
    plaque("XE • power lamp socket", -159, -106.3, 11.9, 2.1, 0.32, well, shear=1.5)
    plaque("XE • power lamp", -159, -106.3, 10, 1.28, 0.51, ruby, shear=1)


def keycap(x, y, width, material, name):
    """Tapered shell with a shallow cylindrical dish and a rolled top edge."""

    def outline(w, d, r, h):
        line = []
        for ox, oy, a in [(1, -1, -pi / 2), (1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi)]:
            for t in (a, a + pi / 4, a + pi / 2):
                u, v = ox * (w / 2 - r) + r * cos(t), oy * (d / 2 - r) + r * sin(t)
                line.append(deck(x + u, y + v * C, h, 0))
            if a in (0, pi):
                for f in (0.45, 0, -0.45):
                    line.append(
                        deck(x + f * ox * w / 2, y + oy * d * C / 2, h - (0.27 if f else 0.34))
                    )
        return line

    rings = [
        outline(width - 0.55, 18.35, 1.14, -0.1),
        outline(width - 1.97, 16.15, 1.3, 8.45),
        outline(width - 2.67, 15.45, 1.14, 8.93),
        outline(width - 3.56, 14.56, 1.04, 9.16),
    ]
    o = loft("Key • " + name, rings, material)
    # Blender triangulates the top n-gon. Smooth only the moulded shoulders.
    for face in o.data.polygons:
        if face.index >= 20:
            face.use_smooth = True


def front_print(key, x, y, color):
    """Draw the ATASCII graphics marks in a five-unit grid on each key skirt."""
    # Control-key mapping at https://sheet.shiar.nl/keyboard/altgr/atari
    connections = {
        "Q": "RD",
        "W": "LRD",
        "E": "LD",
        "R": "LR",
        "A": "RUD",
        "S": "LRUD",
        "D": "LUD",
        "Z": "RU",
        "X": "LRU",
        "C": "LU",
    }
    masks = {
        "T": (14, 31, 31, 31, 14),
        "Y": (28,) * 5,
        "U": (0, 0, 0, 31, 31),
        "I": (0, 0, 0, 3, 3),
        "O": (0, 0, 0, 24, 24),
        "P": (4, 4, 31, 21, 4),
        "F": (1, 2, 4, 8, 16),
        "G": (16, 8, 4, 2, 1),
        "H": (1, 3, 7, 15, 31),
        "J": (16, 24, 28, 30, 31),
        "K": (3, 3, 0, 0, 0),
        "L": (24, 24, 0, 0, 0),
        "V": (16,) * 5,
        "B": (1,) * 5,
        "N": (0, 0, 0, 0, 31),
        "M": (31, 0, 0, 0, 0),
        ":": (4, 14, 31, 21, 4),
        "[": (10, 31, 31, 14, 4),
        "]": (4, 14, 31, 14, 4),
    }
    if key not in connections and key not in masks:
        return
    verts, faces = [], []

    def rectangle(left, bottom, right, top):
        faces.append(list(range(len(verts), len(verts) + 4)))
        for u, v in [(left, bottom), (right, bottom), (right, top), (left, top)]:
            h = 3.55 + 0.72 * v
            verts.append(deck(x + 0.72 * u, y + (-9.28 + 0.128 * h) * C, h))

    for a, b, c, d in [
        (-0.36, -0.36, 5.36, 0),
        (-0.36, 5, 5.36, 5.36),
        (-0.36, 0, 0, 5),
        (5, 0, 5.36, 5),
    ]:
        rectangle(a, b, c, d)
    if key in connections:
        arms = connections[key]
        rectangle(0 if "L" in arms else 2, 2, 5 if "R" in arms else 3, 3)
        if "U" in arms:
            rectangle(2, 3, 3, 5)
        if "D" in arms:
            rectangle(2, 0, 3, 2)
    else:
        for v, bits in enumerate(reversed(masks[key])):
            for u in range(5):
                if bits & (16 >> u):
                    rectangle(u, v, u + 1, v + 1)
    mesh("XE • front print " + key, verts, faces, color)


def keyboard(well, ink):
    ivory = mat("XE • ivory keys", "F1EEDD", 0.48)
    warm = mat("XE • space and shift", "E6E0CF", 0.5)
    soft = mat("XE • front print", "8A897F", 0.6)
    plaque("XE • key well", 0, -46.6, 288.8, 76.8, 0.29, well)
    plaque("XE • space bar well", 0, -94.45, 174.6, 20.65, 0.31, well)
    # Legend, width in units, optional lower legend. Four rows of 15 units.
    rows = [
        [("Esc", 1)]
        + [(s, 1, n) for s, n in zip("!\"#$%&'@()", "1234567890")]
        + [("Clear", 1, "<"), ("Insert", 1, ">"), ("Delete", 1, "Bk  Sp"), ("Break", 1)],
        [("Clr", 1.5, "Tab")]
        + [(k, 1) for k in "QWERTYUIOP"]
        + [("_", 1, "-"), ("|", 1, "="), ("Return", 1.5)],
        [("Control", 1.75)]
        + [(k, 1) for k in "ASDFGHJKL"]
        + [(":", 1, ";"), ("\\", 1, "+"), ("^", 1, "*"), ("Caps", 1.25)],
        [("Shift", 2.25)]
        + [(k, 1) for k in "ZXCVBNM"]
        + [("[", 1, ","), ("]", 1, "."), ("?", 1, "/"), ("Shift", 1.75), ("Inverse", 1)],
    ]
    arrows = {"_": 0, "|": pi, "\\": pi / 2, "^": -pi / 2}
    for i, row in enumerate(rows):
        assert sum(entry[1] for entry in row) == 15
        edge = -7.5 * PITCH
        y = -18.1 - i * PITCH * C
        for word, units, *sub in row:
            w = units * PITCH
            x = edge + w / 2
            edge += w
            keycap(x, y, w, warm if word == "Shift" else ivory, word)
            tx = x - w / 2 + 4.15
            front_print(word, tx, y, soft)

            def print_key(text, dx=0, dy=3.45, size=4.8, color=ink, tx=tx, y=y):
                label(text, deck(tx + dx, y + dy, 9.4), size * 0.001, color, ROT, align="LEFT")

            if word in ("Control", "Clr"):
                b = 15.5 if word == "Control" else 7.5
                plaque(
                    "XE • inverse legend", tx + b / 2 - 0.6, y + 3.46, b, 4.05, 9.29, ink, bevel=0.5
                )
                print_key(word, size=4.38, color=ivory)
                if word == "Clr":
                    print_key("Set", 12)
            elif word in arrows or word == "Inverse":
                cx, cy = tx + 1.5, y + 3.3
                plaque("XE • graphic legend", cx, cy, 4.3, 4.3, 9.27, ink, bevel=0.46)
                if word == "Inverse":
                    path = [(1.52, -1.52), (1.52, 1.52), (-1.52, -1.52)]
                else:
                    path = [
                        (-0.44, -1.42),
                        (0.44, -1.42),
                        (0.44, 0.1),
                        (1.04, -0.48),
                        (1.6, 0.16),
                        (0, 1.68),
                        (-1.6, 0.16),
                        (-1.04, -0.48),
                        (-0.44, 0.1),
                    ]
                    a = arrows[word]
                    path = [(u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)) for u, v in path]
                    print_key(word, 6.8, 3.9, 5)
                mesh(
                    "XE • key symbol",
                    [deck(cx + u, cy + v, 9.42) for u, v in path],
                    [list(range(len(path)))],
                    ivory,
                )
            elif len(word) == 1 and word.isalpha():
                print_key(word, dy=2.64, size=7.6)
            else:
                print_key(word, size=5.1 if len(word) == 1 else 4.55)
            if sub:
                print_key(sub[0], dy=-3.6, size=5.18 if len(sub[0]) == 1 else 4.25)
    keycap(0, -18.1 - 4 * PITCH * C, 9 * PITCH, warm, "Space")


def ports(lower, well):
    steel = mat("XE • port shields", "A6A39C", 0.32, 0.63)
    gold = mat("XE • contacts", "D6BA88", 0.28, 0.6)
    right = (0, pi / 2, 0)
    rear = (pi / 2, 0, 0)
    for index, y in enumerate((62, 94), 1):
        box(f"Joystick {index}", mm(174.98, y, 14.55), mm(0.7, 24.7, 14.1), well, 0.0003)
        for size, x, material in ((1.05, 175.45, steel), (0.91, 175.75, well)):
            shape = [(-7.3, -4.8), (7.3, -4.8), (9.3, 4.8), (-9.3, 4.8)]
            loft(
                "DE-9",
                [[mm(t, y + size * u, 14.5 + size * v) for u, v in shape] for t in (x - 0.52, x)],
                material,
                0.23,
            )
        for count, z in ((5, 16.2), (4, 12.9)):
            for pin in range(count):
                cyl(
                    "DE-9 pin",
                    mm(176, y + (pin - (count - 1) / 2) * 3.1, z),
                    0.00049,
                    0.0011,
                    gold,
                    right,
                    vertices=8,
                )
        label(str(index), mm(169.7, y, 6), 0.0038, well, (pi / 2, 0, pi / 2))

    box("XE • connector panel", mm(0, 117.53, 23), mm(339, 0.6, 31.7), lower, 0.0002)
    box("XE • SIO", mm(111, 118, 19), mm(34.5, 1.55, 15), well, 0.00072)
    for count, z in ((7, 20.8), (6, 17.2)):
        for pin in range(count):
            cyl(
                "SIO contact",
                mm(111 + (pin - (count - 1) / 2) * 3.52, 119, z),
                0.00055,
                0.001,
                steel,
                rear,
                vertices=8,
            )
    for x, z, r, pins in [(-60, 21, 9.25, 5), (-130, 21, 9.25, 7), (-104, 19, 5.75, 1)]:
        cyl("DIN • rim", mm(x, 118, z), r * 0.001, 0.001, steel, rear, vertices=24)
        cyl("DIN • socket", mm(x, 118.6, z), (r - 0.85) * 0.001, 0.001, well, rear, vertices=24)
        for i in range(pins):
            a = pi * (i / max(1, pins - 1))
            radius = 4.5 if pins > 1 else 0
            cyl(
                "DIN • contact",
                mm(x + radius * cos(a), 119.2, z - radius * sin(a)),
                0.0007 if radius else 0.0021,
                0.0006,
                steel,
                rear,
                vertices=10,
            )
    box("XE • rocker", mm(-150, 119.5, 19.4), mm(10, 5.5, 16), well, 0.00087, rot=(0.14, 0, 0))
    box("XE • cart bay", mm(9.8, 118, 18), mm(108, 1, 22), well, 0.00038)
    for x, w, word in [(28, 55, "Cartridge"), (-22, 33, "Expansion")]:
        box(word, mm(x, 118.7, 20), mm(w, 1.8, 13), lower, 0.00068)
        box(word + " slot", mm(x, 119.7, 21), mm(w - 11, 0.42, 2), well)
        label(word, mm(x, 119.88, 16.3), 0.00332, well, (pi / 2, 0, pi))
    for x, word in [(111, "Peripheral"), (-60, "Monitor"), (-104, "Television"), (-130, "Power")]:
        label(word, mm(x, 118.08, 8.98), 0.0034, well, (pi / 2, 0, pi))


def build():
    shell = mat("XE • dove grey ABS", "AAACAC", 0.49)
    lower = mat("XE • underside", "A3A6A7", 0.51)
    well = mat("XE • recesses", "252529", 0.57)
    ink = mat("XE • charcoal print", "34343A", 0.54)
    enclosure(shell, lower, well)
    console(shell, well, ink)
    keyboard(well, ink)
    ports(lower, well)
