"""1992 Macintosh Performa 400, separate 14-inch display and ADB peripherals."""

from bisect import bisect_right
from itertools import pairwise
from math import pi

import trinitron
from mathutils import Vector
from parts import box, cord, cyl, group, label, mat, mesh

FRONT = (pi / 2, 0, 0)
UNIT = (0, -0.079, 0)
CRT = (0.017, -0.032, 0.094)
KEYS = (-0.036, -0.209, 0)
MOUSE = (0.238, -0.199, 0)


def mm(pos):
    return tuple(i / 1000 for i in pos)


def block(name, pos, size, material, radius=0.4):
    return box(name, mm(pos), mm(size), material, radius / 1000)


def lens(name, pos, r, depth, material):
    return cyl(name, mm(pos), r / 1000, depth / 1000, material, FRONT, 0.0002, 28)


def badge(x, y, z, size):
    """Inlaid six-colour badge cut into strips along a shared silhouette."""
    edges = [
        (-6, -2.7, 2.9),
        (-5.4, -3.7, 3.8),
        (-4, -4.7, 4.9),
        (-3, -5.2, 5.3),
        (-2.4, -5.4, 4.3),
        (-1, -5.7, 3.6),
        (0, -5.7, 3.5),
        (1, -5.5, 3.9),
        (2, -5, 4.9),
        (3, -4.1, 4.1),
        (3.4, -2.7, 3.1),
        (3.6, -2.2, 2.2),
    ]

    def v(u, h):
        return mm((x + u * size / 13, y, z + h * size / 13))

    colors = ["199bd3", "86257a", "df302c", "ed7024", "ffc531", "61a63d"]
    paints = [mat("Enamel " + color, color, 0.32) for color in colors]
    for (a, l, r), (b, p, q) in pairwise(edges):
        index = bisect_right((-4, -2.4, -1, 1, 2), a)
        for sign, start, end in [(-1, l, p), (1, r, q)]:
            # Rounded lobes at the lower and upper edges.
            def mid(h):
                return -5.55 if h == -6 else 3.1 if h >= 3.4 else h

            pts = [v(start, a), v(0, mid(a)), v(0, mid(b)), v(end, b)]
            mesh("Badge enamel", pts, [(0, 1, 2, 3) if sign < 0 else (3, 2, 1, 0)], paints[index])
    leaf = [(-0.15, 3.7), (0, 4.9), (1, 6), (2.9, 6.8), (2.7, 5.35), (1.45, 4.1)]
    mesh("Badge leaf", [v(*p) for p in leaf], [tuple(reversed(range(6)))], paints[5])


def computer():
    shell = mat("Platinum", "d3cfc0", 0.47)
    skirt = mat("Lower moulding", "bdb8ae", 0.54)
    seam = mat("Casing seam", "645f58")
    void = mat("SuperDrive interior", "151416", 0.7)
    ports = mat("Mac socket plate", "797974", 0.39, 0.4)
    for x in (-123, 123):
        for y in (28, 362):
            block("Rubber foot", (x, y, 3), (19, 21, 6), seam, 2)
    block("Lower chassis", (0, 204, 16), (291, 367, 24), skirt, 4)
    block("Recess below fascia", (0, 194, 25), (306, 383, 5), seam, 2)
    block("Main housing", (0, 194, 39), (310, 388, 27), shell, 2.8)
    block("Split line", (0, 194, 52.3), (307, 385, 1.8), seam, 0.7)
    block("Snap-fit cover", (0, 194, 63.2), (310, 388, 21.6), shell, 2.9)
    block("Front insert", (0, 2, 51.8), (305, 4.4, 15), shell, 1.2)
    # The slot is on the right, with a metal shutter and recessed manual eject.
    block("Disk opening", (82, -0.39, 51), (99, 1.1, 8.6), seam, 0.54)
    block("Floppy throat", (82, -1, 51), (96, 0.6, 6.5), void, 0.3)
    block("Dust shutter", (82, -1.32, 49.4), (93, 0.3, 1.9), ports, 0.12)
    lens("Paperclip eject", (136, -0.35, 51), 0.92, 0.65, void)
    badge(-134, -0.68, 36, 12.5)
    label(
        "Macintosh Performa 400",
        mm((-122, -0.7, 36)),
        0.0092,
        mat("Mac ink", "484445"),
        FRONT,
        "serif",
        "LEFT",
        0.078,
    )
    # Snow White grooves turn into an open grille at the back of the case.
    for sign in (-1, 1):
        for i in range(4):
            z = 31 + i * 7
            block("Side groove", (155 * sign, 267, z), (0.45, 218, 1.9), seam)
            for j in range(16):
                block("Intake", (155.27 * sign, 175 + 12.4 * j, z), (0.3, 10.1, 1.6), void)
    for i in range(-19, 20):
        block("Lid vent", (7.2 * i, 282, 74), (2.5, 178, 0.38), seam)
    for x in (-119, 119):
        block("Release latch", (x, 388, 60), (25, 4, 17), shell, 1)
        block("Catch", (x, 391, 58), (19, 3, 6), skirt)
    block("Rear skirt", (0, 383, 30), (295, 12, 45), shell, 3)
    block("Expansion cover", (91, 390, 32), (85, 3, 22), skirt, 1)
    block("Mains inlet", (101, 392, 30), (31, 5, 21), void, 1.8)
    block("Rocker well", (129, 392, 28), (15, 5, 19), void, 1.2)
    block("Power rocker", (129, 395, 28), (11, 4, 15), seam)
    for x, n in [(28, 25), (-53, 15)]:
        w = 8 + n * 1.35
        block("D-sub shell", (x, 392, 27), (w + 3, 7, 14), ports, 2)
        block("D-sub socket", (x, 396, 27), (w, 2, 11), void, 1.3)
        for i in range(n):
            lens(
                "Connector contact",
                (x + (i // 2 - n // 4) * 2.65 + i % 2 * 1.325, 397.2, 25 + 4 * (i % 2)),
                0.56,
                0.5,
                skirt,
            )
    for x, r in [(-129, 4), (-114, 4), (-95, 7), (-10, 7), (-28, 7)]:
        lens("Jack", (x, 390, 27), r + 1, 4, ports)
        lens("Socket", (x, 392, 27), r, 1, void)
    for x in [-131, -116, -101, -86, -71, -56, -41, -26, -11, 4, 19, 34]:
        block("Outlet", (x, 389, 60), (11, 0.8, 2.1), seam)


def monitor():
    """352 x 375 x 324 mm Performa Display, with a separate tilt foot."""
    shell = mat("Display platinum", "d9d5c8", 0.48)
    outer = mat("Display rim", "c6c1b6", 0.47)
    seam = mat("Display seams", "665f58")
    void = mat("Display grille", "343337")
    x = -17
    cyl("Swivel", mm((x, 160, -15)), 0.118, 0.010, outer, bevel=0.002)
    block("Cradle", (x, 162, -4), (240, 238, 21), shell, 6)
    block("Face housing", (x, 45, 153), (352, 90, 302), shell, 9)
    block("Joint", (x, 79, 153), (351, 3, 300), seam, 1)
    block("Display enclosure", (x, 117, 153), (351, 73, 300), shell, 8)
    rings = []
    for y, w, h in [(140, 349, 298), (178, 345, 294), (293, 228, 198), (352, 217, 180)]:
        rings.extend(
            mm((x + a * w / 2, y, 153 + b * h / 2)) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        )
    faces = [(0, 1, 2, 3), (15, 14, 13, 12)]
    for j in range(12):
        k = j + 1 if j % 4 != 3 else j - 3
        faces.append((j, j + 4, k + 4, k))
    mesh("Taper to neck", rings, faces, shell, 0.007, 5)
    for i in range(-23, 24):
        block("Top grille", (x + i * 6.2, 116, 303.03), (2.7, 52, 0.55), void)
    for s in (-1, 1):
        for i in range(18):
            block("Side grille", (x + s * 175.5, 116, 147 + i * 7), (0.5, 53, 2.8), void)
        for i in range(5):
            block("Side recess", (x + s * 176, 44, 32 + i * 6), (0.4, 49, 1.6), seam)
    for i in range(-12, 13):
        block("Rear vent", (x + i * 7, 352, 178), (3.1, 0.7, 93), void)
    for a in (-26, 26):
        lens("Vertical trim", (x + a, 352, 105), 6, 5, seam)
    trinitron.frame(
        "Radius around tube",
        [
            (0.348, 0.261, 0.014, 0.008, 0),
            (0.348, 0.260, 0.014, -0.009, 0),
            (0.345, 0.257, 0.013, -0.015, 0),
            (0.339, 0.251, 0.012, -0.018, 0),
            (0.301, 0.232, 0.014, -0.018, 0),
            (0.295, 0.226, 0.016, -0.017, 0),
            (0.284, 0.214, 0.021, -0.014, 0.011),
        ],
        shell,
    )
    trinitron.frame(
        "Glass seal",
        [
            (0.285, 0.215, 0.021, -0.014, 0.011),
            (0.280, 0.210, 0.022, -0.013, 0.011),
            (0.279, 0.209, 0.022, -0.010, 0.011),
        ],
        void,
    )
    trinitron.tube(mat("Tube glass", "0c1016", 0.17, 0.05, 0.37))
    block("Chin", (x, -7.2, 25), (348, 21.6, 45), shell, 5)
    block("Shadow line", (x, -17.8, 42), (334, 0.6, 1.1), seam)
    badge(x - 137, -18.4, 23.5, 17)
    for i in range(4):
        a = x + 33 + 19 * i
        label(("H", "V", "◐", "☼")[i], mm((a, -18.29, 34)), 0.006, seam, FRONT, "mono")
        lens("Bevel", (a, -18, 22), 6.8, 1, seam)
        lens("Trim", (a, -19, 22), 5.9, 3, outer)
        block("Tick", (a, -20.56, 24.6), (0.72, 0.2, 3.8), void)
    block("Power recess", (x + 136, -18, 23), (26, 2, 17), seam, 1.1)
    block("Power switch", (x + 136, -20, 23), (24.5, 4, 15.4), outer, 1.1)
    label("I   O", mm((x + 136, -22.16, 23)), 0.007, seam, FRONT, "regular")
    lens("DriveLED", (x + 115, -18.7, 23), 2.1, 1.5, mat("Display LED", "709349", 0.28, 0, 0.2))


def wires():
    cable = mat("ADB cable", "b7b3a5")

    def lead(name, pts, r):
        cord(name, [mm(pt) for pt in pts], r / 1000, cable)

    lead(
        "Keyboard lead",
        [
            (-216, -145, 18),
            (-233, -145, 18),
            (-253, -112, 6),
            (-195, -60, 2.5),
            (-173, 114, 2.5),
            (-178, 321, 4),
            (-109, 370, 15),
            (-95, 339, 27),
            (-95, 312, 27),
        ],
        2.3,
    )
    lead(
        "Mouse lead",
        [
            (238, -144, 12),
            (237, -118, 6),
            (211, -81, 2.4),
            (181, -114, 7),
            (165, -145, 18),
            (144, -145, 18),
        ],
        1.9,
    )
    lead("Video cable", [(-53, 317, 27), (-53, 380, 54), (-63, 362, 113), (-69, 320, 178)], 3.7)
    lead(
        "Display power",
        [(48, 319, 165), (54, 357, 83), (86, 418, 15), (103, 484, 5), (115, 611, 3.5)],
        3.5,
    )
    lead(
        "AC cable",
        [(101, 313, 30), (101, 355, 22), (28, 404, 9), (-71, 471, 5), (-82, 611, 3.5)],
        3.5,
    )


def build():
    from mac_keys import make_keyboard, make_mouse

    group("Performa 400", computer, UNIT)
    make_keyboard().location = KEYS
    make_mouse().location = MOUSE
    group("Wiring", wires)
    return group("Performa Display", monitor, CRT)


def anchors(xy):
    return {
        "key": xy(Vector((0.136, -0.054, 0.117))),
        "activity": xy(Vector((0.115, -0.05145, 0.117))),
    }


cameras = {
    "desk": ((0.445, -1.34, 0.665), (0, -0.024, 0.171), 43, -0.115, -0.006),
    "deck": ((0.174, -0.654, 0.196), (0, -0.068, 0.083), 44, 0, 0),
    "play": ((0, -0.862, 0.264), (0, -0.04, 0.264), 57, 0, 0),
}
