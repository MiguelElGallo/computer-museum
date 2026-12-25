"""Commodore 64 breadbin and the 1541-II 5¼-inch disk station.

Nominal shell dimensions are in mm. The drive latch, disk and drive lamp are
independently addressable so the presentation can animate the mechanism.
"""

from math import atan, cos, pi, sin

from atari import loft, mm, profile
from parts import box, cord, cyl, group, label, mat, mesh

FRONT = (pi / 2, 0, 0)
PITCH = 19.05
RAKE = atan(0.145)
ROT = (RAKE, 0, 0)
SHOULDER = atan(0.65)
TILT = (SHOULDER, 0, 0)
INSERT = 0.105
DISK_POS = mm(289, -201, 48)
LEVER_POS = mm(335, -170, 63)


def board(x, y, h):
    return mm(x, y - h * sin(RAKE), 30 + 0.145 * (y + 90) + h * cos(RAKE))


def badge(x, y, h):
    return mm(
        x, 30 + y * cos(SHOULDER) - h * sin(SHOULDER), 55.48 + y * sin(SHOULDER) + h * cos(SHOULDER)
    )


def mark(center, angle, radius, color, fork):
    """The cut ring and two flags on a Commodore fascia."""

    def vertex(x, y):
        return (
            center[0] + radius * x,
            center[1] + radius * y * cos(angle),
            center[2] + radius * y * sin(angle),
        )

    points = []
    for r in (1, 0.56):
        for i in range(25):
            a = 0.68 + i * (2 * pi - 1.36) / 24
            points.append(vertex(r * cos(a), r * sin(a)))
    mesh("CBM • C", points, [(i, i + 1, i + 26, i + 25) for i in range(24)], color)
    for sign, ink in zip((1, -1), fork):
        points = [
            vertex(x, y * sign)
            for x, y in [(0.29, 0.065), (0.99, 0.065), (1.40, 0.49), (0.29, 0.49)]
        ]
        mesh("CBM • flag", points[::sign], [(0, 1, 2, 3)], ink)


def shell(taupe, shadow, trim):
    base = mat("64 • underbody", "87796B")
    joint = mat("64 • moulding seam", "433931")
    for x in (-167, 167):
        for y in (-83, 86):
            cyl("64 • rubber foot", mm(x, y, 2), 0.009, 0.004, shadow, bevel=0.00065, vertices=24)
    profile(
        "64 • underside",
        [(-105, 12), (-97, 4), (96, 4), (106, 12), (107, 21.5), (-107, 21.5)],
        base,
        2.4,
        401,
    )
    box("64 • seam", mm(0, 0, 21.8), mm(401.5, 212.8, 2.2), joint, 0.001)
    # Continuous radius at the nose and the second roll under the cooling grille.
    profile(
        "64 • upper shell",
        [
            (-107.8, 22.4),
            (108, 22.4),
            (108, 58),
            (107.5, 61),
            (106.5, 63.4),
            (104, 65.1),
            (100, 65.88),
            (49, 65.88),
            (46, 65.88),
            (14, 45.08),
            (-90, 30),
            (-98, 28.84),
            (-102, 27.8),
            (-105.4, 26.1),
            (-107.2, 24.5),
        ],
        taupe,
        1.3,
        404,
    )
    for i in range(13):
        y = 49.0 + i * 4.25
        box("64 • grille channel", mm(0, y, 65.90), mm(380, 2.1, 0.22), base, 0.00009)
        box("64 • upper rib", mm(0, y + 1.93, 66.49), mm(382, 2.05, 1.57), taupe, 0.00068)
        for k in (-2, -1, 0, 1, 2):
            box("64 • vent", mm(k * 74, y, 66.05), mm(70, 1.43, 0.17), joint, 0.00007)
    for i in range(2):
        box(
            "64 • nose detail",
            board(0, -89 - i * 3.1, 0.1),
            mm(382, 1.18, 0.36),
            base,
            0.00015,
            ROT,
        )
    # The recessed key wells follow the rake of the case.
    for x, y, w, d in [(-18, -26.1, 308.7, 78.2), (-18, -73.5, 175.3, 21), (159, -26.1, 32, 78.2)]:
        box("64 • injection lip", board(x, y, 0.23), mm(w + 2.7, d + 2.9, 0.8), joint, 0.00038, ROT)
        box("64 • key opening", board(x, y, 0.69), mm(w, d, 0.55), shadow, 0.00025, ROT)
    silver = mat("64 • brushed aluminium", "DCDACD", 0.31, 0.53)
    foil = mat("64 • badge", "242322", 0.39, 0.18)
    box("64 • plaque rebate", badge(-103, 0, 0.4), mm(141, 17.7, 1.5), trim, 0.00071, TILT)
    box("64 • silk screen", badge(-103, 0, 1.22), mm(139.4, 16.3, 0.32), foil, 0.00013, TILT)
    mark(badge(-164, 0, 1.45), SHOULDER, 0.0057, silver, (silver, silver))
    label("commodore", badge(-119.1, 0, 1.48), 0.0165, silver, TILT, "black", width=0.0715)
    label("64", badge(-45, 0, 1.48), 0.0175, silver, TILT, "black", width=0.018)
    shades = ["754bba", "1f90df", "30ba73", "e5da37", "f5901c", "e63122"]
    for i, rgb in enumerate(shades):
        box(
            "64 • spectrum",
            badge(-68, (i - 2.5) * 1.72, 1.46),
            mm(23, 1.73, 0.14),
            mat("CBM • " + rgb, rgb, 0.38),
            rot=TILT,
        )
    led = mat("64 • red power indicator", "ff3015", 0.19, emission=2.7)
    cyl("64 • bezel", badge(160, 2, 1.0), 0.0042, 0.0027, shadow, TILT, 0.0006)
    cyl("64 • power", badge(160, 2, 2.4), 0.00285, 0.0028, led, TILT, 0.0012)
    label("POWER", badge(160, -6, 0.23), 0.0049, shadow, TILT, "bold")


def cap(x, y, width, m, name):
    """Tapered ABS skirt and a cylindrical dip under each fingertip."""

    def outline(w, d, r, h):
        ring = []
        for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for k in range(3):
                a = (i + k / 2) * pi / 2
                ring.append(
                    board(x + sx * (w / 2 - r) + cos(a) * r, y + sy * (d / 2 - r) + sin(a) * r, h)
                )
            if i in (0, 2):
                for f in (0.45, 0, -0.45):
                    ring.append(board(x + sx * f * w / 2, y + sy * d / 2, h - (0.5 if f else 0.67)))
        return ring

    rings = [
        outline(width - 1, 18, 1.5, 1.05),
        outline(width - 2.3, 16.5, 1.7, 4.7),
        outline(width - 4.9, 14.4, 1.9, 11.8),
        outline(width - 5.8, 13.4, 1.65, 12.6),
        outline(width - 6.9, 12.7, 1.35, 12.85),
    ]
    ob = loft("64 • key " + name, rings, m)
    for poly in ob.data.polygons:
        if poly.index >= 20:
            poly.use_smooth = True


def keyboard():
    dark = mat("64 • espresso keycaps", "3b302b", 0.36)
    cream = mat("64 • white key legends", "f9f1d8", 0.44)
    grey = mat("64 • function keys", "948478", 0.39)
    graphic = mat("64 • PETSCII", "DED3BF")
    rows = [
        [
            "←",
            "!/1",
            '"/2',
            "#/3",
            "$/4",
            "%/5",
            "&/6",
            "'/7",
            "(/8",
            ")/9",
            "0",
            "+",
            "-",
            "£",
            "CLR/HOME",
            "INST/DEL",
        ],
        [("CTRL", 1.5), *"QWERTYUIOP@*↑", ("RESTORE", 1.5)],
        ["RUN/STOP", "SHIFT/LOCK", *"ASDFGHJKL", "[/:", "]/;", "=", ("RETURN", 2)],
        [
            "CBM",
            ("SHIFT", 1.5),
            *"ZXCVBNM",
            "</,",
            ">/.",
            "?//",
            ("SHIFT", 1.5),
            "↑   ↓/CRSR",
            "←   →/CRSR",
        ],
    ]
    colors = ["BLK", "WHT", "RED", "CYN", "PUR", "GRN", "BLU", "YEL"]

    # Coordinates are local to the front face of the key, in millimetres.
    def face(x, y, word, size):
        pt = list(board(x, y - 7.94, 7.44))
        pt[1] -= 0.00016
        label(word, pt, size, graphic, (RAKE + 1.383, 0, 0), "mono")

    for i, row in enumerate(rows):
        y = 2.5 - i * PITCH
        offset = 0
        for j, key in enumerate(row):
            word, w = key if isinstance(key, tuple) else (key, 1)
            x = -18 + (offset + w / 2 - 8) * PITCH
            offset += w
            cap(x, y, w * PITCH, dark, word)
            if word == "CBM":
                mark(board(x, y, 12.985), RAKE, 0.0045, cream, (cream, cream))
            elif "/" in word:
                first, second = word.split("/", 1)
                size = 0.00425 if len(word) > 5 else 0.0062
                for text, dy in [(first, 2.68), (second, -2.68)]:
                    label(
                        text,
                        board(x, y + dy, 12.985),
                        size,
                        cream,
                        ROT,
                        "narrow" if size < 0.005 else "bold",
                    )
            else:
                size = 0.00825 if len(word) == 1 else 0.005
                label(word, board(x, y, 12.985), size, cream, ROT, "bold")
            if i == 0 and 1 <= j <= 8:
                face(x, y, colors[j - 1], 0.0035)
            if i == 0 and j in [9, 10]:
                face(x, y, "RVS " + ("ON" if j == 9 else "OFF"), 0.0032)
            if word in GLYPHS:
                face(x, y, GLYPHS[word], 0.0041)
        assert offset == 16
        cap(159, y, 28.58, grey, "f" + str(2 * i + 1))
        label("f " + str(2 * i + 1), board(159, y, 12.985), 0.009, cream, ROT, "bold")
        face(159, y, "f " + str(2 * i + 2), 0.0049)
    cap(-18, 2.5 - 4 * PITCH, 9 * PITCH, dark, "Space")


GLYPHS = {
    "Q": "•   ├",
    "W": "○  ┤",
    "E": "─  ┬",
    "R": "─  ┴",
    "T": "│  ├",
    "Y": "│  ┤",
    "U": "╭  ╮",
    "I": "╮  ╭",
    "O": "╯  ╰",
    "P": "╰  ╯",
    "A": "♠  ┌",
    "S": "♥  ┐",
    "D": "─  └",
    "F": "─  ┘",
    "G": "│  ▌",
    "H": "│  ▐",
    "J": "╰  ╲",
    "K": "╮  ╱",
    "L": "╭  ╳",
    "Z": "♦  ▐",
    "X": "♣  ▌",
    "C": "─  ─",
    "V": "╳  ╱",
    "B": "│  ─",
    "N": "╱  ╲",
    "M": "╲  ╱",
}


def ports(shadow, metal):
    right = (0, pi / 2, 0)
    rear = (-pi / 2, 0, 0)
    gold = mat("64 • pins", "d3ad70", 0.28, 0.6)
    for i, y in enumerate((-21, 12), 1):
        for x, w, h, m in [
            (202, 25, 14.2, shadow),
            (202.55, 20, 11.4, metal),
            (203, 18.3, 9.7, shadow),
        ]:
            box("64 • control port", mm(x, y, 27), mm(1.07, w, h), m, 0.00045)
        for n, z in [(5, 28.6), (4, 25.4)]:
            for j in range(n):
                cyl(
                    "64 • DE9 pin",
                    mm(203.4, y + (j - (n - 1) / 2) * 3.2, z),
                    0.00054,
                    0.0015,
                    gold,
                    right,
                    vertices=8,
                )
        label("CONTROL " + str(i), mm(202.12, y, 36), 0.0035, shadow, (pi / 2, 0, pi / 2))
    box("64 • switch seat", mm(202, 48, 27), mm(1.5, 22, 17), shadow, 0.0007)
    box(
        "64 • rocker",
        mm(203, 48, 27),
        mm(5, 16, 12),
        mat("64 • rocker", "3f3933"),
        0.00085,
        (0, 0, -0.12),
    )
    cyl("64 • power socket", mm(202, 82, 27), 0.0092, 0.002, shadow, right, 0.0006)
    for x, w in [(133, 68), (-83, 33), (-148, 70)]:
        box("64 • slot rim", mm(x, 108, 32), mm(w, 1, 22), shadow, 0.0004)
        box("64 • board edge", mm(x, 108.7, 32), mm(w - 8, 1, 2), gold)
    for x, r in [(-37, 9.1), (2, 9.1), (46, 5.4)]:
        cyl("64 • DIN rim", mm(x, 108, 31), r * 0.001, 0.003, metal, rear, 0.0005)
        cyl("64 • plug seat", mm(x, 109.5, 31), (r - 0.8) * 0.001, 0.001, shadow, rear)


def computer():
    taupe = mat("64 • warm ABS", "b4a590", 0.49)
    shadow = mat("64 • key bed", "171316", 0.55)
    trim = mat("64 • nickel", "888579", 0.37, 0.46)
    shell(taupe, shadow, trim)
    keyboard()
    ports(shadow, trim)


def drive():
    ivory = mat("1541 • light ABS", "d9ceba", 0.44)
    cover = mat("1541 • casing", "c9bda9", 0.48)
    joint = mat("1541 • seam", "7d7367", 0.51)
    shadow = mat("1541 • mechanism", "151318", 0.39)
    ink = mat("1541 • legends", "474341", 0.41)
    trim = mat("1541 • aluminium", "8b8881", 0.33, 0.58)
    for x in (-73, 73):
        for y in (-105, 105):
            cyl("1541 • feet", mm(x, y, 2), 0.007, 0.004, shadow, bevel=0.0005, vertices=24)
    box("1541 • base", mm(0, 0, 14.5), mm(181, 250, 21), cover, 0.0035)
    box("1541 • case seam", mm(0, 1.5, 24.5), mm(181, 250, 2), joint, 0.00085)
    box("1541 • top cover", mm(0, 3.8, 51), mm(184, 248.4, 52), cover, 0.004, segments=5)
    for i in range(34):
        y = -82 + 5.25 * i
        box("1541 • top vent", mm(0, y, 77), mm(135, 1.78, 0.53), joint, 0.00024)
        if i % 2 == 0:
            for x in (-1, 1):
                box("1541 • side vent", mm(x * 92, y, 50), mm(0.42, 2.4, 27), ink, 0.00019)
    for side in (-1, 1):
        for i in range(3):
            box(
                "1541 • groove",
                mm(side * (85.8 - i * 3.1), -1, 76.94),
                mm(1.3, 207, 0.32),
                joint,
                0.00015,
            )
    for x in (-1, 1):
        for i in range(2):
            box("1541 • reveal", mm(x * 89.4, -104 + i * 4, 51), mm(5.5, 1.75, 42), joint, 0.00083)
    box("1541 • fascia seam", mm(0, -120, 40.5), mm(182, 4, 70), joint, 0.0016)
    box("1541 • face", mm(0, -124.5, 41), mm(183, 7, 70), ivory, 0.003)
    box("1541 • bezel lip", mm(0, -128.1, 51), mm(157, 1.2, 45), joint, 0.0005)
    box("1541 • mechanism panel", mm(0, -128.8, 51), mm(155, 1.5, 43), ivory, 0.0007)
    box("1541 • disk throat", mm(0, -129.69, 48), mm(142, 1.2, 6.8), shadow, 0.00058)
    for i in (-1, 1):
        box("1541 • slot ridge", mm(0, -130.21, 48 + i * 3.78), mm(142, 1.2, 0.69), joint, 0.00029)
    for y, r, m in [(-129.61, 8.4, joint), (-129.94, 7.6, shadow)]:
        cyl("1541 • lever seat", mm(46, y, 63), r * 0.001, 0.00055, m, FRONT)
    # Status lamps and the manufacturer lockup on the lower panel.
    for i, (tag, rgb) in enumerate([("POWER", "63f45b"), ("DRIVE", "ac3620")]):
        x = -68
        z = 20.6 - i * 7.9
        box("1541 • light pipe", mm(x, -128.28, z), mm(9, 1, 3.5), shadow, 0.00042)
        box(
            "DriveLED" if i else "1541 • power",
            mm(x, -128.83, z),
            mm(7.7, 0.64, 2.6),
            mat("1541 • " + tag, rgb, 0.19, emission=0.17 if i else 1.8),
            0.00031,
        )
        label(tag, mm(x + 8, -128.2, z), 0.004, ink, FRONT, "bold", align="LEFT")
    mark(
        mm(-21, -128.28, 17.4),
        pi / 2,
        0.0061,
        mat("1541 • C", "294a85"),
        (mat("1541 • blue", "294a85"), mat("1541 • red", "de371e")),
    )
    label("commodore", mm(11, -128.3, 17.8), 0.0115, ink, FRONT, "black", width=0.046)
    label("1541-II", mm(54, -128.3, 20.1), 0.012, ink, FRONT, "black", width=0.032)
    label("FLOPPY DISK DRIVE", mm(54, -128.3, 12.6), 0.0043, ink, FRONT, "bold", width=0.032)
    for x in (-50, -23, 41):
        cyl("1541 • rear rim", mm(x, 128, 45), 0.009, 0.002, trim, FRONT, 0.00045)
        cyl("1541 • serial DIN", mm(x, 129, 45), 0.0077, 0.002, shadow, FRONT)
        for i in range(6):
            a = pi * i / 3
            cyl(
                "1541 • socket",
                mm(x + 4.4 * cos(a), 130, 45 + 4.4 * sin(a)),
                0.0008,
                0.0006,
                joint,
                FRONT,
                vertices=10,
            )
    box("1541 • switch", mm(68, 129, 45), mm(17, 5, 16), shadow, 0.0014)


def lever():
    mechanism = mat("1541 • lever", "83796a", 0.35)
    cyl("1541 • shaft", (0, 0, 0), 0.0062, 0.010, mechanism, FRONT, 0.0007)
    box("1541 • lever grip", mm(-13.5, -4, 0), mm(36, 9, 10.5), mechanism, 0.0021)
    for i in range(6):
        box("1541 • grip rib", mm(-27 + 2.55 * i, -8.6, 0), mm(1, 0.7, 8), mechanism, 0.00033)


def jacket(inner, outer, thickness, m, square=False):
    """Annulus with a true open hub, round inside and square outer envelope."""
    sides = 64
    verts = []
    for z in (-thickness / 2, thickness / 2):
        for r in (inner, outer):
            for i in range(sides):
                x, y = cos(i * pi * 2 / sides), sin(i * pi * 2 / sides)
                radius = r / max(abs(x), abs(y)) if square and r == outer else r
                verts.append(mm(radius * x, radius * y, z))
    faces = []
    for i in range(sides):
        j = (i + 1) % sides
        for a, b in [(0, 2), (2, 3), (3, 1), (1, 0)]:
            faces.append((a * sides + i, b * sides + i, b * sides + j, a * sides + j))
    mesh("5¼ • jacket" if square else "5¼ • magnetic platter", verts, faces, m, 0.00011, 2)


def floppy(game=True):
    polymer = mat("5¼ • jacket", "222328", 0.53)
    magnetic = mat("5¼ • oxide", "433431", 0.25, 0.25)
    grey = mat("5¼ • welds", "363739", 0.44)
    paper = mat("5¼ • paper", "f4ecd8", 0.59)
    edge = mat("5¼ • ferrule", "a69885", 0.38, 0.22)
    ink = mat("5¼ • ink", "16171b", 0.48)
    color = mat("5¼ • label red", "ed471f") if game else mat("5¼ • label blue", "25769e")
    # The envelope terminates outside the hub reinforcement.
    jacket(19, 66.55, 1.52, polymer, True)
    jacket(14.25, 19.1, 1.65, magnetic)
    jacket(14.25, 16.3, 1.85, edge)
    for side in (-1, 1):
        box("5¼ • seam", mm(side * 63.4, 0, 0.795), mm(0.47, 126, 0.08), grey)
        box("5¼ • stress relief", mm(side * 9.7, 64, 0.79), mm(2.4, 5.1, 0.14), ink)
    box("5¼ • write protect notch", mm(64.42, -27, 0.82), mm(4.21, 7, 0.21), grey)
    for y in (35, 55):
        cyl("5¼ • aperture", mm(0, y, 0.82), 0.006, 0.00014, magnetic)
    box("5¼ • head window", mm(0, 45, 0.825), mm(12, 20, 0.14), magnetic)
    cyl("5¼ • index sensor", mm(-20.4, 11.3, 0.855), 0.0031, 0.00023, magnetic)
    box("5¼ • sticker", mm(-2, -42, 0.92), mm(109, 34.8, 0.31), paper, 0.00014)
    box("5¼ • label stripe", mm(-2, -55.65, 1.11), mm(109, 7.1, 0.1), color)
    box("5¼ • flag", mm(-47.5, -37.4, 1.11), mm(12, 15.2, 0.095), ink)
    label("A" if game else "B", mm(-47.5, -37.4, 1.2), 0.0115, paper, font="black")
    for y in (-47.35, -31.6):
        box("5¼ • ruled line", mm(5, y, 1.1), mm(86, 0.49, 0.11), ink)
    label(
        "STAR RUN" if game else "BACKUP", mm(4, -39.6, 1.22), 0.0141, ink, (0, 0, 0.019), "italic"
    )
    label("C64    /    5¼   DS • DD", mm(-30, -55.9, 1.25), 0.0053, paper, font="bold")
    label("GAME   01" if game else "DATA   02", mm(36, -55.7, 1.25), 0.0053, paper, font="bold")


def cables():
    vinyl = mat("64 • cable", "242328", 0.46)
    serial = mat("64 • cable sheath", "978d80", 0.48)
    for x in (-95, -56):
        cyl("64 • DIN plug", mm(x, -14, 31), 0.007, 0.033, vinyl, FRONT, 0.00085)
        for j in range(4):
            cyl("64 • strain relief", mm(x, 3 + j * 2, 31), 0.0059, 0.001, vinyl, FRONT)
    for x in (239, 330):
        cyl("1541 • DIN plug", mm(x, 109, 45), 0.007, 0.034, vinyl, FRONT, 0.0008)
    cyl("64 • supply plug", mm(161, -56, 27), 0.007, 0.034, vinyl, (0, pi / 2, 0), 0.001)
    cord(
        "64 • composite",
        [
            mm(-56, 0, 31),
            mm(-91, 39, 13),
            mm(-244, 36, 6),
            mm(-321, 85, 3.1),
            mm(-298, 172, 3.1),
            mm(-233, 250, 4.1),
            mm(-216, 414, 5),
            mm(-139, 486, 4),
            mm(-32, 468, 6),
            mm(21, 439, 130),
        ],
        0.0031,
        vinyl,
    )
    cord(
        "64 • power",
        [
            mm(177, -56, 27),
            mm(186, -27, 12),
            mm(163, 22, 4),
            mm(-101, 20, 3.1),
            mm(-300, 10, 3.1),
            mm(-454, 113, 3.1),
            mm(-1850, 192, 3.1),
        ],
        0.0031,
        vinyl,
    )
    cord(
        "64 • serial",
        [
            mm(-95, 0, 31),
            mm(-38, 30, 15),
            mm(90, 41, 4.1),
            mm(172, 47, 3.9),
            mm(186, 134, 3.9),
            mm(216, 166, 6.9),
            mm(239, 126, 45),
        ],
        0.0039,
        serial,
    )
    cord(
        "1541 • supply",
        [
            mm(330, 120, 45),
            mm(347, 193, 10),
            mm(443, 231, 3.2),
            mm(580, 214, 3.2),
            mm(1750, 300, 3.2),
        ],
        0.0032,
        vinyl,
    )
    cord(
        "64 • TV power",
        [
            mm(-40, 427, 84),
            mm(-71, 457, 22),
            mm(-170, 428, 3),
            mm(-289, 400, 3),
            mm(-480, 440, 3),
            mm(-1870, 415, 3),
        ],
        0.003,
        vinyl,
    )


def build():
    group("Commodore 64", computer, mm(-58, -138, 0))
    group("Commodore 1541-II", drive, mm(289, -37, 0))
    group("GameDisk", floppy, DISK_POS)
    group("DriveLever", lever, LEVER_POS)
    group("Spare floppy", lambda: floppy(False), mm(285, -35, 77.82), -0.15)
    group("Cabling", cables)
