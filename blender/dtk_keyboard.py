"""A two-tone 101-key US enhanced AT keyboard for the TECH-1230.

Dimensions are millimetres. The rear cord exits at (-167, 101, 22).
"""

from math import atan, cos, pi, sin

from parts import box, cyl, group, label, mat, mesh

PITCH = 19.05
RAKE = atan(0.102)
TOP = (RAKE, 0, 0)


def mm(x, y, z):
    return x / 1000, y / 1000, z / 1000


def deck(x, y, height=0):
    """Local coordinates on the raked upper shell."""
    return mm(x, y * cos(RAKE) - height * sin(RAKE), 22 + y * sin(RAKE) + height * cos(RAKE))


def loft(name, rings, material, radius):
    faces = [(3, 2, 1, 0)]
    for j in range(0, 4 * (len(rings) - 1), 4):
        for i in range(4):
            a, b = j + i, j + (i + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces.append(tuple(range(len(rings) * 4 - 4, len(rings) * 4)))
    return mesh(name, [v for ring in rings for v in ring], faces, material, radius / 1000, 2)


def housing(plastic, ink):
    under = mat("AT keyboard • warm grey", "B3AC97", 0.53)
    dark = mat("AT keyboard • shadow", "393732", 0.56)
    rubber = mat("AT keyboard • cord", "9C978B", 0.58)
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]

    def ring(x, y, front, back):
        return [mm(i * x, j * y, back if j > 0 else front) for i, j in corners]

    loft(
        "Bottom tray",
        [ring(224, 81, 2, 2), ring(231, 88, 6, 9), ring(231, 88, 8, 21)],
        under,
        1.4,
    )
    loft("Case split", [ring(230, 87, 7, 20), ring(230, 87, 10, 23)], dark, 0.4)
    loft(
        "Upper tray",
        [ring(232.5, 90, 8.7, 21.7), ring(232.5, 90, 12.82, 31.18)],
        plastic,
        1.8,
    )
    for i, j in corners:
        box("Grip pad", mm(202 * i, 69 * j, 1.3), mm(26, 10, 2.6), dark, 0.001)
    # A ribbed strain relief emerges from the rear case split.
    cyl("Cord boot", mm(-167, 94.5, 22), 0.0038, 0.013, rubber, (pi / 2, 0, 0), 0.0004)
    for i in range(5):
        cyl(
            "Cord rib",
            mm(-167, 90.5 + 2.25 * i, 22),
            0.005 - i * 0.0002,
            0.0012,
            rubber,
            (pi / 2, 0, 0),
            0.0002,
            24,
        )
    # Lock status strip sits above the numeric keypad.
    box("Indicator recess", deck(181, 48, 0.12), mm(77, 20, 0.7), under, 0.00033, TOP)
    box("Lock panel", deck(181, 48, 0.46), mm(75, 18, 0.6), plastic, 0.00028, TOP)
    lit = mat("AT keyboard • Num Lock", "82E140", 0.27, emission=0.75)
    lens = mat("AT keyboard • dark lens", "183728", 0.28)
    for i, word in enumerate(("Num Lock", "Caps Lock", "Scroll Lock")):
        x = 156 + 25 * i
        box("Lens surround", deck(x, 51.4, 0.8), mm(8, 3.8, 0.6), dark, 0.00029, TOP)
        box("Lens", deck(x, 51.4, 1.1), mm(6, 2.3, 0.7), lens if i else lit, 0.0003, TOP)
        label(word, deck(x, 44.4, 0.84), 0.0042, ink, TOP, "narrow")
    for i in range(3):
        box("Rear trim", deck(0, 73 + i * 2.7, 0.05), mm(439, 1.1, 0.45), under, 0.0002, TOP)


def build():
    plastic = mat("AT keyboard • bisque", "D8D1B9", 0.49)
    ivory = mat("AT keyboard • alphanumeric", "F0ECD9", 0.47)
    stone = mat("AT keyboard • modifier", "A8A38F", 0.51)
    ink = mat("AT keyboard • doubleshot", "252421", 0.61)
    well = mat("AT keyboard • plate", "514E46", 0.55)
    housing(plastic, ink)
    p = PITCH

    def center(col, row, w, h):
        return (col + w / 2 - 11.5) * p, (row + h / 2) * p - 66

    def bed(col, row, w, h):
        x, y = center(col, row, w, h)
        box("Key well", deck(x, y, 0.08), mm(w * p + 2, h * p + 2, 0.6), well, 0.00028, TOP)

    bed(0, 1, 15, 4)
    for col, width in ((0, 1.5), (2.5, 10), (13.5, 1.5)):
        bed(col, 0, width, 1.1)
    for col, width in ((0, 1), (2, 4), (6.5, 4), (11, 4), (15.5, 3)):
        bed(col, 5.5, width, 1)
    bed(15.5, 3, 3, 2)
    bed(15.5, 0, 3, 1)
    bed(16.5, 1, 1, 1)
    bed(19, 0, 4, 5)

    angles = {"Left": pi, "Right": 0, "Up": pi / 2, "Down": -pi / 2}

    def arrow(x, y, height, direction, size):
        a = angles[direction]
        shape = [(-4, -0.65), (1, -0.65), (1, -2.7), (4.4, 0), (1, 2.7), (1, 0.65), (-4, 0.65)]
        mesh(
            "Cursor arrow",
            [
                deck(
                    x + size * (cos(a) * u - sin(a) * v),
                    y + size * (sin(a) * u + cos(a) * v),
                    height + 0.12,
                )
                for u, v in shape
            ],
            [list(range(7))],
            ink,
        )

    def key(col, row, word, w=1, h=1, grey=False):
        x, y = center(col, row, w, h)
        hx, hy = (p * w - 1.1) / 2, (p * h - 1.1) / 2
        corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        # A near-vertical skirt and tapered walls lead to a softened shoulder.
        height = 11 + (0.6 if row >= 4 else 0)
        loft(
            "AT key • " + (word or "Space"),
            [
                [deck(x + i * (hx - d), y + j * (hy - d), z) for i, j in corners]
                for d, z in ((0, 0.2), (0.15, 2.5), (1.75, height - 1), (2.5, height))
            ],
            stone if grey else ivory,
            0.53,
        )
        if word in ("F", "J", "5"):
            box("Home bar", deck(x, y - 4.7, height), mm(5.2, 0.95, 0.7), ivory, 0.00034, TOP)
        if word in angles:
            arrow(x, y, height, word, 1)
        elif word:
            lines = word.split("|", 1)
            for i, line in enumerate(lines):
                if col >= 19 and line in angles:
                    arrow(x, y - 3, height, line, 0.61)
                    continue
                size = 0.0071 if len(line) == 1 else 0.0053 if len(line) <= 3 else 0.0046
                if len(line) > 4 and w == 1:
                    size = 0.0041
                label(
                    line,
                    deck(x - hx + 4, y + hy - 6 - 5.8 * i, height + 0.11),
                    size,
                    ink,
                    TOP,
                    "narrow" if len(line) >= 5 else "bold",
                    "LEFT",
                )

    # No Windows keys. Leave two blanks either side of the Alt and space cluster.
    key(0, 0, "Ctrl", 1.5, grey=True)
    key(2.5, 0, "Alt", 1.5, grey=True)
    key(4, 0, "", 7)
    key(11, 0, "Alt", 1.5, grey=True)
    key(13.5, 0, "Ctrl", 1.5, grey=True)
    rows = (
        (1, 2.25, "Shift", [*"ZXCVBNM", "<|,", ">|.", "?|/"], "Shift"),
        (2, 1.75, "Caps Lock", [*"ASDFGHJKL", ":|;", "\"|'"], "Enter"),
        (3, 1.5, "Tab", [*"QWERTYUIOP", "{|[", "}|]"], "¦|\\"),
        (4, 1, "~|`", [a + "|" + b for a, b in zip("!@#$%^&*()_+", "1234567890-=")], "Backspace"),
    )
    for row, left, first, keys, last in rows:
        key(0, row, first, left, grey=row != 4)
        for i, word in enumerate(keys):
            key(left + i, row, word)
        key(left + len(keys), row, last, 15 - left - len(keys), grey=row != 3)
    key(0, 5.5, "Esc", grey=True)
    for i in range(12):
        key(2 + i + 0.5 * (i // 4), 5.5, f"F{i + 1}", grey=4 <= i < 8)

    for row, words in (
        (5.5, ("Print|Screen", "Scroll|Lock", "Pause|Break")),
        (4, ("Insert", "Home", "Page|Up")),
        (3, ("Delete", "End", "Page|Down")),
        (0, ("Left", "Down", "Right")),
    ):
        for i, word in enumerate(words):
            key(15.5 + i, row, word, grey=True)
    key(16.5, 1, "Up", grey=True)
    for i, word in enumerate(("Num|Lock", "/", "*", "-")):
        key(19 + i, 4, word, grey=True)
    for row, words in enumerate(
        (("1|End", "2|Down", "3|PgDn"), ("4|Left", "5", "6|Right"), ("7|Home", "8|Up", "9|PgUp")), 1
    ):
        for i, word in enumerate(words):
            key(19 + i, row, word)
    key(19, 0, "0|Ins", 2)
    key(21, 0, ".|Del")
    key(22, 0, "Enter", h=2, grey=True)
    key(22, 2, "+", h=2, grey=True)


def keyboard(parent):
    board = group("Enhanced AT keyboard • 101 keys", build)
    board.parent = parent
    return board
