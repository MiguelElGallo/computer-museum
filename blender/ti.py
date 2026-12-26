"""Silver TI-99/4A and one 106 × 70 × 22 mm solid state module.

Construction coordinates are millimetres. Y runs from the front switch to the
TV. The module travels horizontally inside the right-hand recess.
"""

from math import atan, cos, pi, sin

from mathutils import Vector
from parts import box, cord, cyl, group, label, mat, mesh

ORIGIN = (0, -0.15, 0)
SOCKET_X = 121
SLIDE = 0.087
CART = (SOCKET_X, -81, 31)
FRONT = (pi / 2, 0, 0)
RAKE = atan(0.25)


def mm(p):
    return tuple(v * 0.001 for v in p)


def part(name, p, size, finish, r=0.5, rot=(0, 0, 0)):
    return box(name, mm(p), mm(size), finish, r * 0.001, rot)


def pin(name, p, r, length, finish, rot=FRONT):
    return cyl(name, mm(p), r * 0.001, length * 0.001, finish, rot, 0.00014, 24)


def slope(y):
    return min(68, 33 + (128 + y) * 0.25)


def rail(name, x0, x1, y0, y1, base, surface, finish, r=0.35):
    """Prismatic section of the sloping cover, split wherever its gradient changes."""
    ys = [y0] + ([12] if y0 < 12 < y1 else []) + [y1]
    loop = [(y0, base), (y1, base)] + [(y, surface(y)) for y in reversed(ys)]
    n = len(loop)
    points = [mm((x, y, z)) for x in (x0, x1) for y, z in loop]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for j in range(n):
        k = (j + 1) % n
        faces.append((j, k, k + n, j + n))
    return mesh(name, points, faces, finish, r * 0.001, 4)


def corner(x, y, sx, sy, r, finish):
    # Round off the corners of a recessed opening in the deck.
    path = [(x, y)]
    for i in range(10):
        theta = i * pi / 18
        path.append((x + sx * r * (1 - cos(theta)), y + sy * r * (1 - sin(theta))))
    if sx * sy > 0:
        path.reverse()
    n = len(path)
    verts = [mm((a, b, 24)) for a, b in path] + [mm((a, b, slope(b))) for a, b in path]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for j in range(n):
        k = (j + 1) % n
        faces.append((j, k, k + n, j + n))
    mesh("Corner fillet", verts, faces, finish, 0.00014)


def badge(ink):
    for text, x, y, h, font in [
        ("T E X A S   I N S T R U M E N T S", -112, -1, 5.75, "serif"),
        ("TI-99", 18, 2, 10.2, "black"),
        ("/4A", 36, 2, 9.3, "regular"),
        ("computer", 22, -5, 4.7, "regular"),
    ]:
        label(text, mm((x, y, slope(y) + 0.14)), h * 0.001, ink, (RAKE, 0, 0), font)
    # Small stamp to the left of the wordmark.
    label("ti", mm((-157, -1, slope(-1) + 0.15)), 0.010, ink, (RAKE, 0, 0), "italic")
    part("Stamp", (-157, -4.7, slope(-4.7) + 0.15), (4.5, 0.75, 0.22), ink, 0.1, (RAKE, 0, 0))


def console():
    steel = mat("Satin aluminium", "d3d5d7", 0.38, 0.67)
    edge = mat("Rolled edge", "ececf0", 0.24, 0.75)
    black = mat("Charcoal moulding", "242427", 0.38)
    grey = mat("Side panel", "39393c", 0.36)
    ink = mat("Console lettering", "151416", 0.48)
    slot = mat("Port shadow", "09080b", 0.73)
    copper = mat("Connector contacts", "dbad65", 0.25, 0.78)
    for x in (-150, 150):
        for y in (-105, 105):
            pin("Isolation foot", (x, y, 4.5), 10, 9, black, (0, 0, 0))
    part("Lower tray", (0, 0, 12.5), (341, 245, 9), black, 3.8)
    part("Base", (0, 0, 19), (376, 255, 12), black, 2.4)
    part("Seam", (0, 0, 24.3), (375, 254, 1.35), slot, 0.4)
    part("Power housing", (0, 94.3, 44.5), (375.8, 66.6, 39.6), black, 1.45)
    part("Front lip", (0, -126.3, 30.1), (376, 3.2, 4.4), grey, 1.2)
    for i in range(15):
        part("Underside intake", (-139 + i * 4, -122, 10), (1.6, 4, 3.1), slot, 0.42)
    # Longitudinal shoulders flank the two black wells.
    for a, b in [(-188.5, -175), (58, 65), (177, 188.5)]:
        rail("Rolled shell", a, b, -128, 61, 25, slope, steel, 0.8)
    rail("Palm edge", -175, 177, -128, -120, 25, slope, steel, 0.62)
    rail("Identification bar", -175, 58, -9, 61, 25, slope, steel, 0.48)
    rail("Cartridge hood", 65, 177, 49, 61, 25, slope, steel, 0.4)
    for a, b, y in [(-175, 58, -9), (65, 177, 49)]:
        for x, sx in [(a, 1), (b, -1)]:
            corner(x, -120, sx, 1, 6, steel)
            corner(x, y, sx, -1, 6, steel)
    part("Folded nose", (0, -127.8, 31.8), (374, 1.0, 2.7), edge, 0.43)
    part("Rear cap", (0, 94.9, 66.1), (377, 66.2, 3.8), steel, 1.65)
    part("Break line", (0, 61.37, 66.1), (375, 0.78, 2.5), slot, 0.3)
    for i in range(7):
        y = 71 + 7.86 * i
        part("Vent rim", (120, y, 68), (112, 3.5, 0.55), edge, 0.27)
        part("Power supply vent", (120, y, 68.21), (110.8, 2.62, 0.64), slot, 0.32)
    badge(ink)
    # Moulded keyboard surround and sloping black return behind the top row.
    rail("Keyboard pan", -175, 58, -120, -9, 18, lambda y: 31 + 0.185 * (y + 120), black, 0.55)
    rail("Upper keywell", -174, 57, -19, -9, 28, lambda y: 51 + (y + 19) * 1.25, grey, 0.65)
    for x in (-174, 57):
        rail("Key guide", x - 0.69, x + 0.69, -118, -12, 23, lambda y: slope(y) - 1.2, grey, 0.38)
    # Sealed guide bed, side rails and shutter above the plug-in card.
    part("Cartridge bed", (121, -32, 27.8), (112, 177, 5.6), black, 1.6)
    for x in (66.15, 175.85):
        rail("Module guide", x - 1.08, x + 1.08, -119, 53, 25, lambda y: slope(y) - 1, black, 0.55)
        part("Contact ridge", (x, -31, 31), (3.1, 163, 0.86), grey, 0.3)
    part("Module socket", (121, 45.7, 45), (110, 8, 36), slot, 0.8)
    part("Spring cover", (121, 39, 60), (110, 24, 12), grey, 1.6)
    part("Shutter", (121, 28, 55.55), (108, 2.8, 3.5), black, 0.67)
    part("Back lip", (121, 48, 66.1), (110, 4, 2.25), edge, 0.7)
    for i in range(18):
        part("Socket contact", (99.4 + 2.54 * i, 41.7, 42), (1.2, 1.5, 4), copper, 0.14)
    # External I/O and front power switch.
    part("Switch recess", (154, -127.5, 20.3), (36, 2, 10.1), slot, 0.75)
    part("Power slider", (160, -129.4, 20.1), (18, 5, 10.4), grey, 1.1)
    for i in range(9):
        part("Thumb ridge", (152.9 + i * 1.77, -132, 20), (1.05, 1.2, 9.6), black, 0.37)
    pin("Pilot bezel", (139, -128.25, 20.8), 3.7, 1.8, slot)
    pin("Power light", (139, -129.23, 20.8), 2.1, 1.1, mat("Pilot red", "ff3611", 0.18, 0, 2.85))
    part("Peripheral connector", (188.15, 52, 29), (1.4, 69, 17), slot, 0.68)
    part("Expansion PCB", (189, 52, 29), (2, 59, 2), mat("Printed board", "8a5e38"), 0.3)
    for i in range(22):
        for z in [27.7, 30.3]:
            part("Edge finger", (189.7, 25.3 + 2.54 * i, z), (1.3, 1.64, 0.72), copper, 0.14)
    part("Joystick socket", (-188, 3, 33), (2, 24, 13), slot, 1)
    for row in [0, 1]:
        for i in range(5 - row):
            pin(
                "Controller",
                (-189.4, -2.5 + row * 1.38 + 2.76 * i, 34.4 - 2.8 * row),
                0.48,
                2,
                copper,
                (0, pi / 2, 0),
            )
    for j in range(77):
        part("Back cooling slot", (-181 + j * 4.75, 127.6, 54), (1.8, 0.66, 16), slot, 0.3)
    part("Cassette port", (-155, 127.7, 31), (27, 1.2, 12), slot, 0.55)
    part("Power inlet", (-120, 128, 31), (23, 3, 12), slot, 0.65)
    pin("Video DIN", (161, 128, 33), 8, 3, slot)


def module():
    plastic = mat("Module ABS", "232329", 0.34)
    edge = mat("Part line", "111114")
    enamel = mat("Label red", "c43120", 0.35)
    milk = mat("Screen white", "fff6d8")
    gold = mat("Label gold", "ffda56")
    part("Top shell", (0, 0, 16.3), (105.7, 69.8, 11.3), plastic, 1.52)
    part("Moulding joint", (0, 0, 10.6), (105.45, 69.7, 1.1), edge, 0.46)
    part("Bottom shell", (0, 0, 5.1), (105.7, 69.8, 10.2), plastic, 1.35)
    part("Connector guard", (0, 34.9, 10), (75, 1, 13), edge, 0.5)
    for i in range(5):
        part("Finger grip", (0, 10.5 + i * 4.7, 21.94), (90, 1.1, 1.13), edge, 0.51)
    part("Label recess", (0, -12.1, 21.97), (100, 38, 1.06), edge, 0.52)
    part("Label", (0, -12.1, 22.54), (98, 36.2, 0.26), enamel, 0.12)
    part("Night sky", (-0.1, -15.71, 22.72), (96.8, 27.8, 0.13), mat("Midnight", "182139"), 0.06)
    label("TEXAS INSTRUMENTS", mm((-46.2, 1.94, 22.78)), 0.00445, milk, font="serif", align="LEFT")
    label("COMMAND MODULE", mm((46, 1.94, 22.78)), 0.00358, milk, font="bold", align="RIGHT")
    label("FIREFLY", mm((9.5, -14.5, 22.86)), 0.0176, gold, font="black")
    label("SOLID STATE SOFTWARE", mm((8.5, -25.1, 22.87)), 0.00363, milk, font="bold")
    label("FIREFLY", mm((0, -34.96, 11)), 0.010, milk, FRONT, "black")
    # Pixel insect and sparks printed in flat enamel on the cartridge.
    wing = mat("Glow", "81e7d4")
    for j, row in enumerate([".w...w.", "ww.g.ww", ".wwgww.", "..ggg..", "..gyg..", "...y..."]):
        for i, c in enumerate(row):
            if c == ".":
                continue
            part(
                "Firefly",
                (-32 + (i - 3) * 2.65, -9 - j * 2.67, 22.86),
                (2.6, 2.6, 0.15),
                {"w": wing, "y": milk, "g": gold}[c],
                0.05,
            )
    for x, y in [
        (-44, -8),
        (-40, -20),
        (-22, -7),
        (-24, -21),
        (-29, -25),
        (39, -6),
        (43, -20),
        (35, -25),
    ]:
        part("Spark", (x, y, 22.87), (1.2, 1.2, 0.14), milk, 0.06)


def supply():
    dark = mat("Adapter", "28282a", 0.39)
    part("Transformer", (0, 0, 32), (74, 95, 61), dark, 5)
    part("Transformer joint", (0, 0, 30), (74.45, 95.3, 1.6), mat("Case joint", "161517"), 0.7)
    for i in range(8):
        part("Flute", (0, 5 + i * 4.6, 62.1), (65, 2.1, 1.7), mat("Port shadow", "09080b"), 0.6)
    label("TEXAS INSTRUMENTS", mm((0, -12, 62.6)), 0.0047, mat("Stamp", "515153"), font="serif")
    label("AC ADAPTER", mm((0, -20, 62.6)), 0.0032, mat("Stamp", "515153"))


def wires():
    rubber = mat("Rubber cable", "242126", 0.48)

    def cable(name, points, r):
        cord(name, [mm(p) for p in points], r * 0.001, rubber)

    pin("AV plug", (161, -13, 33), 7.2, 24, rubber)
    part("Transformer plug", (-120, -11, 31), (20, 21, 11), rubber, 2)
    cable(
        "Video",
        [
            (161, -3, 33),
            (166, 22, 21),
            (210, 26, 6),
            (237, 70, 3),
            (228, 185, 3),
            (237, 368, 4),
            (197, 469, 6),
            (78, 483, 40),
            (38, 439, 120),
        ],
        2.8,
    )
    cable(
        "AC",
        [
            (-120, -1, 31),
            (-146, 38, 12),
            (-193, 66, 8),
            (-256, 53, 4),
            (-273, 8, 17),
            (-256, -43, 26),
        ],
        3.1,
    )
    cable(
        "Mains lead",
        [
            (-287, -92, 26),
            (-329, -88, 8),
            (-405, -6, 4),
            (-460, 175, 4),
            (-720, 233, 4),
            (-1560, 412, 4),
        ],
        3.2,
    )
    cable(
        "TV mains",
        [(-31, 442, 90), (-96, 492, 13), (-191, 466, 6), (-454, 381, 4), (-1280, 405, 3)],
        3,
    )


def build():
    import ti_keys

    body = group("TI-99 4A", console, ORIGIN)
    keys = group("Black keyboard", ti_keys.build, mm((-58.5, -64.5, 35.9)))
    keys.rotation_euler.x = atan(0.185)
    keys.parent = body
    cart = group("Cartridge", module, mm(CART))
    cart.parent = body
    group("Power adapter", supply, (-0.252, -0.095, 0), 0.106)
    group("Wiring", wires)


def anchors(xy):
    return {"key": xy(Vector(ORIGIN) + Vector(mm((SOCKET_X, -92, 54))))}


cameras = {
    "desk": ((0.391, -1.13, 0.669), (-0.012, -0.036, 0.123), 43, -0.129, -0.006),
    "deck": ((0.255, -0.51, 0.406), (0.104, -0.185, 0.047), 51, -0.017, -0.029),
}
