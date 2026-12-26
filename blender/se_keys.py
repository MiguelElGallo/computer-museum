"""US Apple Standard Keyboard (M0116), in mm, for the Macintosh SE.

The keybed is pitched as a unit. The ADB leads leave the strain reliefs
at (±233, 51, 22) in the keyboard's desk-relative coordinate system.
"""

from math import atan, pi

from mac_keys import PITCH, badge, block, mm, profile
from parts import cyl, group, label, mat, mesh

SLOPE = 0.15
DECK = 26
TOP = 11.6
LEFT = -9.75 * PITCH
PAD = 5.75 * PITCH
MID = -13


def cap(name, x, y, width, depth, finish):
    """Tapered Alps caps. Return spans two rows with a single stepped skirt."""
    verts = []
    for z, taper in ((0, 0), (3, 0.12), (TOP, 2.15)):
        w = (width * PITCH - 0.9) / 2 - taper
        h = (depth * PITCH - 0.9) / 2 - taper * 0.73
        outline = [(-w, -h), (w, -h), (w, h)]
        if name == "return":
            elbow = w - PITCH + 0.9 + 2 * taper
            outline.extend([(elbow, h), (elbow, h - PITCH), (-w, h - PITCH)])
        else:
            outline.append((-w, h))
        verts.extend(mm(x + u, y + v, z) for u, v in outline)
    n = len(outline)
    faces = [tuple(reversed(range(n))), tuple(range(2 * n, 3 * n))]
    for k in (0, n):
        for i in range(n):
            a, b = k + i, k + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    mesh("M0116 key • " + name, verts, faces, finish, 0.00115, 3)


def keybed():
    keys = mat("Ivory PBT", "e5e2dc", 0.48)
    ink = mat("Key dye", "31313b")
    well = mat("Switch plate", "393735")
    for start, count in ((LEFT, 14.5), (PAD, 4)):
        block("Key recess", start + count * PITCH / 2, MID, 0, count * PITCH + 2, 97, 0.3, well)
    badge(-197, MID - 2 * PITCH, 0.1, 0.95)
    block("Power recess", -72, 47, 0, 39.5, 18.7, 0.3, well)
    block("M0116 key • power", -72, 47, 5.2, 38, 17, 10.4, keys, 1.3)
    label("◁", mm(-85, 47, 10.48), 0.009, ink, font="mono")

    def key(col, row, name, width=1, shift=None, *, pad=False, depth=1):
        x = (PAD if pad else LEFT) + PITCH * (col + width / 2)
        y = MID + (2 - row - (depth - 1) / 2) * PITCH
        cap(name, x, y, width, depth, keys)
        left = x - width * PITCH / 2 + 4.25
        baseline = y - 3.2 - (depth - 1) * PITCH / 2

        def legend(word, px=left, py=baseline, size=6.9, font="italic"):
            ob = label(word, mm(px, py, TOP + 0.08), size / 1000, ink, font=font, align="LEFT")
            if font == "italic":
                ob.scale.x = 0.78

        if shift:
            legend(shift, py=y + 3.1, size=6)
            legend(name, size=6.1)
        elif name == "caps lock":
            legend("caps", py=y + 1.5, size=4.8)
            legend("lock", size=4.8)
        elif name == "command":
            badge(x - 10, y - 2, TOP + 0.08, 0.52, ink)
            legend("⌘", x + 5.8, y - 2, 10.3, "mono")
        elif name in ("←", "→", "↓", "↑"):
            legend(name, x - 3.3, y - 1, 11, "mono")
        elif name != "space":
            legend(name, size=4.55 if len(name) > 1 else 6.9)
            if name in ("D", "K") or (pad and name == "5"):
                cyl(
                    "Tactile locator",
                    mm(x + 2, y, TOP),
                    0.00072,
                    0.00045,
                    keys,
                    bevel=0.00016,
                    vertices=12,
                )

    key(0, 0, "esc")
    for i, (name, shift) in enumerate(zip("1234567890-=", "!@#$%^&*()_+", strict=True)):
        key(i + 1, 0, name, shift=shift)
    key(13, 0, "delete", 1.5)
    for row, start, letters, modifier in (
        (1, 1.5, "QWERTYUIOP", "tab"),
        (2, 1.75, "ASDFGHJKL", "control"),
        (3, 2.25, "ZXCVBNM", "shift"),
    ):
        key(0, row, modifier, start)
        for i, letter in enumerate(letters):
            key(start + i, row, letter)
    key(11.5, 1, "[", shift="{")
    key(12.5, 1, "]", shift="}")
    key(10.75, 2, ";", shift=":")
    key(11.75, 2, "'", shift='"')
    key(12.75, 1, "return", 1.75, depth=2)
    for i, (name, shift) in enumerate(zip(",./", "<>?", strict=True)):
        key(9.25 + i, 3, name, shift=shift)
    key(12.25, 3, "shift", 2.25)
    key(0, 4, "caps lock")
    key(1, 4, "option")
    key(2, 4, "command", 1.75)
    key(3.75, 4, "`", shift="~")
    key(4.75, 4, "space", 4.75)
    key(9.5, 4, "\\", shift="|")
    for i, arrow in enumerate("←→↓↑"):
        key(10.5 + i, 4, arrow)
    for row, names in enumerate((("clear", "=", "/", "*"), "789+", "456-", "123")):
        for i, name in enumerate(names):
            key(i, row, name, pad=True)
    key(3, 3, "enter", pad=True, depth=2)
    key(0, 4, "0", 2, pad=True)
    key(2, 4, ".", pad=True)


def keyboard():
    shell = mat("Apple • warm platinum", "d3cfc0", 0.52)
    shadow = mat("Apple • assembly gaps", "6e6b62")
    rubber = mat("Apple • lead boots", "98958b")
    block("Keyboard base", 0, 0, 5.1, 416, 140, 7.2, shell, 2.5)
    block("Bottom joint", 0, 0, 8.7, 415, 139, 1, shadow, 0.4)
    profile(
        "Keyboard rim",
        418,
        [(-71, 9.1), (71, 9.1), (71, DECK + 71 * SLOPE), (-71, DECK - 71 * SLOPE)],
        shell,
        2.6,
    )
    for side in (-1, 1):
        for y in (-55, 55):
            cyl(
                "Non-slip foot",
                mm(side * 180, y, 0.8),
                0.006,
                0.0016,
                rubber,
                bevel=0.0005,
                vertices=18,
            )
        for x, radius, length, paint in (
            (209, 7.7, 0.8, shadow),
            (216.5, 6.8, 15, rubber),
            (228.5, 3.7, 10, rubber),
            (225, 4.4, 1, rubber),
            (227.5, 4.4, 1, rubber),
            (230, 4.4, 1, rubber),
            (232.5, 4.4, 1, rubber),
        ):
            cyl(
                "ADB plug",
                mm(side * x, 51, 22),
                radius / 1000,
                length / 1000,
                paint,
                (0, pi / 2, 0),
                0.0003,
                24,
            )
    bed = group("M0116 keybed", keybed, mm(0, 0, DECK))
    bed.rotation_euler.x = atan(SLOPE)


def make_keyboard():
    return group("Standard keyboard", keyboard)
