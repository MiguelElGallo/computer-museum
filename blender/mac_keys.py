"""US Apple Keyboard II M0487 and the original angular one-button ADB mouse.

All measurements here are in mm. Both assembly origins sit on the desk.
The rear bar carries the two side-facing ADB sockets and the power key.
"""

from math import atan, cos, pi, sin

from parts import box, cyl, group, label, mat, mesh

PITCH = 19.05
DECK = 18.5
SLOPE = atan(0.085)
CAP = DECK + 9.4


def mm(x, y, z):
    return x * 0.001, y * 0.001, z * 0.001


def block(name, x, y, z, width, depth, height, finish, radius=0):
    return box(name, mm(x, y, z), mm(width, depth, height), finish, radius * 0.001)


def profile(name, width, section, finish, radius):
    """Extrude a side elevation across the width of the moulding."""
    verts = [mm(x, y, z) for x in (-width / 2, width / 2) for y, z in section]
    n = len(section)
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    return mesh(name, verts, faces, finish, radius * 0.001, 4)


def badge(x, y, z, size, ink=None):
    """Small inlaid fruit mark. The different stripes follow the curved edges."""
    colors = ("65b448", "ffca30", "ff8625", "e33335", "ae438b", "2194cf")
    bands = [
        [
            (-4.2, 2),
            (-3.6, 2.8),
            (-2.4, 3.3),
            (-1.6, 3.3),
            (0, 2.8),
            (1.7, 3.45),
            (3, 3.3),
            (4.1, 2.5),
            (3.55, 2),
        ],
        [(-4.5, 0.6), (-4.2, 2), (3.55, 2), (3.1, 1.4), (2.96, 0.6)],
        [(-4.34, -0.8), (-4.5, 0.6), (2.96, 0.6), (3.12, -0.15), (3.55, -0.8)],
        [(-3.92, -2.2), (-4.34, -0.8), (3.55, -0.8), (4.35, -1.32), (3.98, -2.2)],
        [(-3.2, -3.6), (-3.92, -2.2), (3.98, -2.2), (3.2, -3.6)],
        [
            (-3.2, -3.6),
            (3.2, -3.6),
            (2.5, -4.5),
            (1.8, -4.8),
            (0, -4.35),
            (-1.8, -4.87),
            (-2.5, -4.52),
        ],
        [(0, 3.25), (0.25, 4.3), (1.1, 5.3), (2.35, 5.85), (2.2, 4.75), (1.45, 3.75), (0.65, 3.24)],
    ]
    for points, color in zip(bands, (*colors, colors[0]), strict=True):
        verts = [mm(x + a * size, y + b * size, z) for a, b in reversed(points)]
        mesh("Apple inlay", verts, [tuple(range(len(verts)))], ink or mat("Enamel " + color, color))


def cap(name, x, y, width, depth, finish):
    verts = []
    for z, taper in ((DECK, 0), (DECK + 2.8, 0.24), (CAP, 2.1)):
        a = (PITCH * width - 0.85) / 2 - taper
        b = (PITCH * depth - 0.85) / 2 - taper * 0.76
        verts.extend(mm(x + u, y + v, z) for u, v in ((-a, -b), (a, -b), (a, b), (-a, b)))
    faces = [(3, 2, 1, 0), (8, 9, 10, 11)]
    for k in (0, 4):
        for i in range(4):
            a, b = k + i, k + (i + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    mesh("M0487 key • " + name, verts, faces, finish, 0.00105, 3)


def keybed():
    keys = mat("Apple • ivory ABS keys", "e0dcd2", 0.45)
    ink = mat("Apple • key ink", "2e3037", 0.55)
    well = mat("Apple • key well", "383632")
    for left, length in ((-191, 15), (114, 4)):
        block(
            "Key recess",
            left + length * PITCH / 2,
            -11.5,
            DECK,
            length * PITCH + 1,
            96.6,
            0.25,
            well,
        )

    def key(col, row, name, width=1, shift=None, pad=False, depth=1):
        x = (114 if pad else -191) + PITCH * (col + width / 2)
        y = -11.5 + (2 - row - (depth - 1) / 2) * PITCH
        cap(name, x, y, width, depth, keys)
        left = x - PITCH * width / 2 + 4.3

        def legend(word, px=left, py=y - 3.1, size=6.7, font="italic"):
            label(word, mm(px, py, CAP + 0.08), size / 1000, ink, font=font, align="LEFT")

        if shift:
            legend(shift, py=y + 3.1, size=5.6)
            legend(name, size=5.8)
        elif name == "caps lock":
            legend("caps", py=y + 1.6, size=4.5)
            legend("lock", size=4.5)
        elif name == "command":
            badge(x - 9, y - 0.5, CAP + 0.08, 0.65, ink)
            legend("⌘", x + 5.8, y, 10.3, "mono")
        elif name in ("←", "→", "↓", "↑"):
            legend(name, x - 3.2, y, 10.3, "mono")
        elif name == "space":
            return
        elif len(name) > 1:
            legend(name, py=y - 3.1 - (depth - 1) * PITCH / 2, size=4.3)
        else:
            legend(name)
            if name in ("D", "K", "5"):
                cyl(
                    "Tactile locator",
                    mm(x + 2, y, CAP + 0.07),
                    0.00072,
                    0.00032,
                    keys,
                    bevel=0.00013,
                    vertices=12,
                )

    key(0, 0, "`", 1.25, "~")
    for i, (word, shift) in enumerate(zip("1234567890-=", "!@#$%^&*()_+", strict=True)):
        key(i + 1.25, 0, word, shift=shift)
    key(13.25, 0, "delete", 1.75)
    for row, start, letters, modifier in (
        (1, 1.5, "QWERTYUIOP", "tab"),
        (2, 1.75, "ASDFGHJKL", "caps lock"),
        (3, 2.25, "ZXCVBNM", "shift"),
    ):
        key(0, row, modifier, start)
        for i, letter in enumerate(letters):
            key(start + i, row, letter)
    key(11.5, 1, "[", shift="{")
    key(12.5, 1, "]", shift="}")
    key(13.5, 1, "\\", 1.5, "|")
    key(10.75, 2, ";", shift=":")
    key(11.75, 2, "'", shift='"')
    key(12.75, 2, "return", 2.25)
    for i, (word, shift) in enumerate(zip(",./", "<>?", strict=True)):
        key(9.25 + i, 3, word, shift=shift)
    key(12.25, 3, "shift", 2.75)
    key(0, 4, "ctrl")
    key(1, 4, "option", 1.25)
    key(2.25, 4, "command", 1.75)
    key(4, 4, "space", 6)
    key(10, 4, "esc")
    for i, arrow in enumerate("←→↓↑"):
        key(11 + i, 4, arrow)
    for row, names in enumerate((("clear", "=", "/", "*"), "789-", "456+", "123")):
        for i, name in enumerate(names):
            key(i, row, name, pad=True)
    key(3, 3, "enter", pad=True, depth=2)
    key(0, 4, "0", 2, pad=True)
    key(2, 4, ".", pad=True)


def keyboard():
    shell = mat("Apple • warm platinum", "d3cfc0", 0.52)
    shadow = mat("Apple • assembly gaps", "6e6b62")
    rubber = mat("Apple • lead boots", "98958b")
    block("Keyboard base", 0, -11.5, 5, 404, 127, 7, shell, 2)
    block("Bottom joint", 0, -11.5, 8.5, 403, 126, 0.95, shadow, 0.35)
    profile(
        "Keyboard rim",
        405,
        [(-75.5, 8.9), (52.5, 8.9), (52.5, DECK + 52.5 * 0.085), (-75.5, DECK - 75.5 * 0.085)],
        shell,
        1.4,
    )
    for x in (-173, 173):
        for y in (-57, 38):
            cyl("Non-slip foot", mm(x, y, 0.8), 0.006, 0.0016, rubber, bevel=0.0005, vertices=18)
    block("ADB rail", 0, 63, 16, 310, 25, 26, shell, 1.8)
    block("Power recess", -81, 64, 29, 39.6, 17, 0.25, shadow, 0.1)
    block("M0487 key • power", -81, 64, 30, 38.2, 15.8, 2.8, shell, 1.3)
    mesh(
        "Power triangle",
        [mm(-95, 64, 31.48), mm(-90, 61, 31.48), mm(-90, 67, 31.48)],
        [(0, 1, 2)],
        shadow,
    )
    badge(-127, 64, 29.07, 1.02)
    for side in (-1, 1):
        for x, r, d, paint in [
            (154.9, 7.65, 0.8, shadow),
            (163.5, 6.6, 17, rubber),
            (175, 3.8, 10, rubber),
        ]:
            cyl(
                "ADB plug",
                mm(side * x, 64, 18),
                r / 1000,
                d / 1000,
                paint,
                (0, pi / 2, 0),
                0.00034,
                24,
            )
        for x in (173, 175.3, 177.6):
            cyl("Rib", mm(side * x, 64, 18), 0.0043, 0.0011, rubber, (0, pi / 2, 0), 0.00021, 20)
    bed = group("M0487 keybed", keybed, mm(0, DECK * sin(SLOPE), DECK * (1 - cos(SLOPE))))
    bed.rotation_euler.x = SLOPE


def mouse():
    shell = mat("Apple • warm platinum", "d3cfc0", 0.52)
    shadow = mat("Apple • assembly gaps", "6e6b62")
    rubber = mat("Apple • lead boots", "98958b")
    # Two distinct top slopes with a ridge under the palm.
    block("Mouse sole", 0, 0, 4.7, 57, 94, 8, shell, 2)
    block("Mouse housing joint", 0, 0, 8.7, 56.5, 93.5, 1.2, shadow, 0.5)
    profile(
        "ADB mouse housing",
        58,
        [(-47.5, 9.1), (47.5, 9.1), (47.5, 18.3), (-22, 30), (-47.5, 19.5)],
        shell,
        2.4,
    )
    for y in (-33, 33):
        block("Mouse glide", 0, y, 0.45, 39, 4, 0.9, rubber, 0.43)
    cyl("Ball retaining ring", mm(0, 1, 0.56), 0.017, 0.0005, shadow, vertices=32)
    cyl("Roller opening", mm(0, 1, 0.37), 0.011, 0.0005, rubber, vertices=28)
    angle = -atan(11.7 / 69.5)
    for name, height, w, d, h, paint, bevel in (
        ("Switch gap", 0, 41, 30, 0.27, shadow, 0.1),
        ("Single button", 0.85, 39.4, 28.5, 2, shell, 0.9),
    ):
        button = block(name, 0, 24, 30 - 46 * 11.7 / 69.5 + height, w, d, h, paint, bevel)
        button.rotation_euler.x = angle
    mark = group(
        "Embossed mark", lambda: badge(0, 0, 0.09, 0.79, rubber), mm(0, -35, 30 - 13 * 10.5 / 25.5)
    )
    mark.rotation_euler.x = atan(10.5 / 25.5)
    cyl("Mouse lead", mm(0, 51, 12), 0.0035, 0.009, rubber, (pi / 2, 0, 0), 0.0004, 20)
    for y in (48.5, 50.4, 52.3, 54.2):
        cyl("Mouse strain relief", mm(0, y, 12), 0.0041, 0.001, rubber, (pi / 2, 0, 0), 0.00019, 20)


def make_keyboard():
    return group("Apple keyboard II", keyboard)


def make_mouse():
    return group("Apple mouse", mouse)
