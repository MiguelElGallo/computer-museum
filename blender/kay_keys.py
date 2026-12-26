"""Kaypro 10 detachable keyboard inside the travel lid, in millimetres.

The jack takes a modular cord at (-101, 101, 24) on the rear edge.
Layout reference https://www.ripleyauctions.com/auction-lot/vintage-kaypro-10-full-featured-transportable-co_ADC4F78873
"""

from math import atan, cos, pi, sin

from parts import box, cyl, group, label, mat, mesh

PITCH = 19.05
DECK = 32
TOP = 44
LEFT = -193.6
PAD = 126


def mm(x, y, z):
    return x * 0.001, y * 0.001, z * 0.001


def block(name, x, y, z, w, d, h, finish, radius=0):
    return box(name, mm(x, y, z), mm(w, d, h), finish, radius * 0.001)


def wordmark(x, y, z, ink):
    """Nine slanted screen-printed stripes. Coordinates give the centre."""
    glyphs = [
        [
            "1100111",
            "1101110",
            "1111100",
            "1111000",
            "1111000",
            "1111100",
            "1101100",
            "1100110",
            "1100111",
        ],
        [
            "0011100",
            "0011100",
            "0111110",
            "0110110",
            "0110110",
            "1111111",
            "1111111",
            "1100011",
            "1100011",
        ],
        [
            "1100011",
            "1100011",
            "0110110",
            "0111110",
            "0011100",
            "0011100",
            "0011100",
            "0011100",
            "0011100",
        ],
        [
            "1111110",
            "1111111",
            "1100011",
            "1100011",
            "1111111",
            "1111100",
            "1100000",
            "1100000",
            "1100000",
        ],
        [
            "1111110",
            "1111111",
            "1100011",
            "1100011",
            "1111110",
            "1111100",
            "1101110",
            "1100111",
            "1100011",
        ],
        [
            "0111110",
            "1111111",
            "1100011",
            "1100011",
            "1100011",
            "1100011",
            "1100011",
            "1111111",
            "0111110",
        ],
    ]
    verts, faces = [], []
    for row in range(9):
        pattern = "0".join(g[row] for g in glyphs)
        v = (4 - row) * 1.18
        for i, bit in enumerate(pattern):
            if bit != "1" or (i and pattern[i - 1] == "1"):
                continue
            end = (pattern + "0").index("0", i)
            a = len(verts)
            for u, dv in [(i, -0.24), (end, -0.24), (end, 0.24), (i, 0.24)]:
                verts.append(mm(x + u - 23.5 + (v + dv) * 0.24, y + v + dv, z))
            faces.append((a, a + 1, a + 2, a + 3))
    return mesh("Kaypro • striped badge", verts, faces, ink)


def pinstripe(ink):
    # Narrow printed silver line with a divider around the separate keypad.
    verts, faces = [], []
    for corner, (x, y) in enumerate([(202, 30), (-202, 30), (-202, -79), (202, -79)]):
        for i in range(11):
            angle = (corner + i / 10) * pi / 2
            for r in (10.4, 8.2):
                verts.append(mm(x + r * cos(angle), y + r * sin(angle), DECK + 0.06))
    for i in range(0, len(verts), 2):
        j = (i + 2) % len(verts)
        faces.append((i, j, j + 1, i + 1))
    mesh("Silver • key surround", verts, faces, ink)
    block("Keypad divider", 114, -24.5, DECK + 0.032, 2.2, 128, 0.06, ink)


def lid():
    alloy = mat("Lid • aluminium", "a7acb3", 0.36, 0.57)
    rubber = mat("Lid • rubber", "18191a", 0.63)
    steel = mat("Lid • black steel", "252529", 0.34, 0.55)
    dark = mat("Lid • socket", "0e0e10", 0.75)
    for x in (-207, 207):
        for y in (-83, 83):
            cyl("Anti-slip pad", mm(x, y, 2), 0.008, 0.004, rubber, bevel=0.0007, vertices=24)
    wedge = [
        mm(x, y, z) for x in (-228, 228) for y, z in [(-101, 4), (101, 4), (101, 42), (-101, 14)]
    ]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    for i in range(4):
        j = (i + 1) % 4
        faces.append((i, j, j + 4, i + 4))
    mesh("Keyboard lid", wedge, faces, alloy, 0.0016, 4)
    for side in (-1, 1):
        for y in (-79, 79):
            cyl(
                "Lid screw",
                mm(228.2 * side, y, 22 + y * 14 / 101),
                0.0024,
                0.0007,
                steel,
                (0, pi / 2, 0),
                0.00023,
                16,
            )
        block("Clasp backing", 228 * side, 0, 17, 1.5, 23, 16, steel, 0.75)
        block("Clasp catch", 230.6 * side, 0, 18, 5.2, 21, 12, steel, 0.75)
        block("Catch lip", 232.8 * side, 0, 20, 1.6, 21, 11, steel, 0.42)
        for y in (-6.5, 6.5):
            cyl(
                "Clasp rivet",
                mm(233.61 * side, y, 18),
                0.0018,
                0.00065,
                alloy,
                (0, pi / 2, 0),
                0.00023,
                16,
            )
    block("Modular jack", -101, 100.8, 24, 16, 1.6, 13, steel, 0.65)
    block("Jack recess", -101, 101.64, 24, 11.6, 0.15, 8, dark)


def keycap(name, x, y, width, depth, finish, height=TOP, elbow=False):
    """A low skirt tapers into the rounded, narrower cap surface."""
    w, d = (width * PITCH - 0.92) / 2, (depth * PITCH - 0.92) / 2
    rings = []
    for z, inset in ((31, 0), (34, 0), (height, 2.26)):
        a, b = w - inset, d - inset
        profile = [(-a, -b), (a, -b), (a, b)]
        if elbow:
            # One continuous inverted-L return above the right Shift key.
            profile.extend(
                [
                    (w - PITCH + 0.92 + inset, b),
                    (w - PITCH + 0.92 + inset, -inset - 0.46),
                    (-a, -inset - 0.46),
                ]
            )
        else:
            profile.append((-a, b))
        rings.append([mm(x + u, y + v, z) for u, v in profile])
    n = len(rings[0])
    faces = [tuple(reversed(range(n))), tuple(range(2 * n, 3 * n))]
    for layer in (0, n):
        for i in range(n):
            a, b = layer + i, layer + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    return mesh(
        "Kaypro key • " + name, [v for ring in rings for v in ring], faces, finish, 0.00108, 3
    )


def arrow(x, y, direction, ink):
    points = [
        (-3.55, -0.61),
        (0.85, -0.61),
        (0.85, -1.7),
        (3.75, 0),
        (0.85, 1.7),
        (0.85, 0.61),
        (-3.55, 0.61),
    ]
    a, b = direction
    verts = [mm(x + a * u - b * v, y + b * u + a * v, TOP + 0.07) for u, v in points]
    mesh("Arrow", verts, [tuple(range(7))], ink)


def build():
    lid()
    # Pivot the keys and the faceplate together about the middle of the lid.
    slope = atan(14 / 101)
    plate = group("Sloped keybed", keybed, mm(0, DECK * sin(slope), DECK * (1 - cos(slope))))
    plate.rotation_euler.x = slope


def keybed():
    enamel = mat("Lid • blue-grey enamel", "778392", 0.42, 0.44)
    ink = mat("Lid • silver print", "d5d9db", 0.5, 0.23)
    steel = mat("Lid • black steel", "252529", 0.34, 0.55)
    block("Lid seam", 0, 0, 28.1, 453.8, 201, 0.8, steel, 0.38)
    block("Key plate", 0, 0, 30, 452.9, 200.6, 4, enamel, 1.9)
    wordmark(-183, 77, DECK + 0.085, ink)
    pinstripe(ink)
    black = mat("Kaypro • black keycaps", "202025", 0.36)
    ink = mat("Kaypro • legends", "fffbed", 0.49)
    pan = mat("Kaypro • keywell", "0b0b10", 0.7)
    red = mat("Kaypro • caps lens", "6c1017", 0.22)

    def cutout(x, y, width, depth=1):
        block(
            "Keywell",
            x + width * PITCH / 2,
            y,
            DECK + 0.025,
            width * PITCH + 0.48,
            depth * PITCH + 0.48,
            0.06,
            pan,
            0.02,
        )

    def key(col, row, name, width=1, shift=None, *, pad=False, depth=1, direction=None):
        x = (PAD if pad else LEFT) + (col + width / 2) * PITCH
        y = 7 - (row + (depth - 1) / 2) * PITCH

        def legend(word, offset=0, size=8.7, font="regular"):
            label(word, mm(x, y + offset, TOP + 0.07), size * 0.001, ink, font=font)

        # Original lock and shift keys have lower shelves on either side.
        if name in ("SHIFT", "CAPS LOCK"):
            keycap(name + " skirt", x, y, width, 1, black, 38.3)
            if name == "CAPS LOCK":
                cyl("Caps lens", mm(x + 8.8, y, 38.44), 0.00165, 0.0005, red, vertices=18)
                x -= PITCH / 4
            width = 1 if name == "CAPS LOCK" else 1.36
        keycap(name, x, y, width, depth, black, elbow=name == "RETURN")
        if direction:
            arrow(x, y, direction, ink)
        elif name == "ENTER":
            for i, char in enumerate(name):
                legend(char, (2 - i) * 3.12, 3.9, "bold")
        elif name == "RETURN":
            legend(name, -PITCH / 2, 3.8, "bold")
        elif name == "SPACE":
            return
        elif shift:
            legend(shift, 3.17, 5.65, "bold")
            legend(name, -2.86, 6.1)
        elif " " in name:
            for i, word in enumerate(name.split()):
                legend(word, 1.94 - i * 3.86, 3.55, "bold")
        elif len(name) > 1:
            legend(name, 0, 3.82, "bold")
        else:
            legend(name)

    for row, start, width in [
        (-1, 11, 4),
        (0, 0, 15),
        (1, 0, 15.5),
        (2, -0.75, 16.25),
        (3, 0.25, 14.75),
        (4, 2.4, 8.85),
    ]:
        cutout(LEFT + start * PITCH, 7 - row * PITCH, width)
    cutout(PAD, 7 - 1.5 * PITCH, 4, 4)
    for i, vector in enumerate([(0, 1), (0, -1), (-1, 0), (1, 0)]):
        key(11 + i, -1, "Arrow", direction=vector)
    key(0, 0, "ESC")
    for col, (glyph, upper) in enumerate(zip("1234567890-=`", "!@#$%^&*()_+~", strict=True), 1):
        key(col, 0, glyph, shift=upper)
    key(14, 0, "BACK SPACE")
    key(0, 1, "TAB", 1.5)
    for i, word in enumerate("QWERTYUIOP"):
        key(1.5 + i, 1, word)
    key(11.5, 1, "[", shift="{")
    key(12.5, 1, "]", shift="}")
    key(14.5, 1, "DEL")
    key(-0.75, 2, "CTRL")
    key(0.25, 2, "CAPS LOCK", 1.5)
    for i, word in enumerate("ASDFGHJKL"):
        key(1.75 + i, 2, word)
    key(10.75, 2, ";", shift=":")
    key(11.75, 2, "'", shift='"')
    key(12.75, 1, "RETURN", 1.75, depth=2)
    key(14.5, 2, "\\", shift="|")
    key(0.25, 3, "SHIFT", 1.875)
    for i, word in enumerate("ZXCVBNM"):
        key(2.125 + i, 3, word)
    for i, (word, upper) in enumerate(zip(",./", "<>?", strict=True)):
        key(9.125 + i, 3, word, shift=upper)
    key(12.125, 3, "SHIFT", 1.875)
    key(14, 3, "LINE FEED")
    key(2.4, 4, "SPACE", 8.85)
    for row, digits in enumerate(["789-", "456,", "123"]):
        for col, digit in enumerate(digits):
            key(col, row, digit, pad=True)
    key(3, 2, "ENTER", depth=2, pad=True)
    key(0, 3, "0", 2, pad=True)
    key(2, 3, ".", pad=True)
