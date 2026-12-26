"""TI-99/4A silver console keyboard. The case supplies the keywell and rake."""

from math import atan

from parts import cyl, label, mat, mesh

PITCH = 19.05
HEIGHT = 14
FRONT = atan(HEIGHT / 3.7)


def mm(x, y, z):
    return x * 0.001, y * 0.001, z * 0.001


def keycap(name, x, y, width, material):
    """Taper toward the back, leaving the forward ramp for the FCTN legend."""
    w = (width * PITCH - 0.95) / 2
    r = w - 2.1
    corners = [
        (-w, -9, 0),
        (w, -9, 0),
        (w, 9, 0),
        (-w, 9, 0),
        (-r, -5.3, HEIGHT),
        (r, -5.3, HEIGHT),
        (r, 7.2, HEIGHT),
        (-r, 7.2, HEIGHT),
    ]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    for i in range(4):
        j = (i + 1) % 4
        faces.append((i, j, j + 4, i + 4))
    verts = [mm(x + dx, y + dy, z) for dx, dy, z in corners]
    mesh("TI key • " + name, verts, faces, material, 0.0012, 4)


def arrow(base, direction, ink):
    """Use a solid arrow silhouette independent of the installed font."""
    points = [(-3, -0.65), (0, -0.65), (0, -2.4), (3.5, 0), (0, 2.4), (0, 0.65), (-3, 0.65)]
    dx, dy = direction
    verts = [mm(u * dx - v * dy, v * dx + u * dy, 0) for u, v in points]
    mark = mesh("Cursor", verts, [tuple(range(7))], ink)
    mark.location = base
    mark.rotation_euler.x = FRONT


def build():
    plastic = mat("TI • charcoal keycaps", "28272a", 0.41)
    ink = mat("TI • key legends", "f9f7e9", 0.49)
    dots = {
        "ENTER": mat("TI • enter dot", "ffdc37"),
        "CTRL": mat("TI • control dot", "ee513b"),
        "FCTN": ink,
    }
    arrows = {"E": (0, 1), "S": (-1, 0), "D": (1, 0), "X": (0, -1)}
    functions = dict(zip("WRTUIOPAFGZC", "~[]_?'\"|{}\\`", strict=True))

    def key(col, row, name, width=1, shifted=None):
        x = (col + width / 2 - 6) * PITCH
        y = (row - 2) * PITCH
        keycap(name, x, y, width, plastic)

        def top(word, offset, size, font="bold"):
            label(word, mm(x, y + offset, HEIGHT + 0.05), size * 0.001, ink, font=font)

        if shifted:
            top(shifted, 3.34, 5.35)
            top(name, -1.55, 5.9)
        elif name == "ALPHA LOCK":
            top("ALPHA", 2.65, 3.3, "narrow")
            top("LOCK", -0.9, 3.3, "narrow")
        elif len(name) == 1:
            top(name, 0.95, 7.6, "regular")
        elif name != "SPACE":
            top(name, 0.95, 3.45, "narrow")

        z = 9.2
        front = mm(x, y - 9 + z * 3.7 / HEIGHT - 0.055, z)
        if name in arrows:
            arrow(front, arrows[name], ink)
        elif name in dots:
            cyl(
                "Indicator • " + name,
                front,
                0.00198,
                0.00014,
                dots[name],
                (FRONT, 0, 0),
                vertices=24,
            )
        elif name in functions:
            label(functions[name], front, 0.0065, ink, (FRONT, 0, 0))

    for col, (number, symbol) in enumerate(zip("1234567890=", "!@#$%^&*()+", strict=True)):
        key(col, 4, number, shifted=symbol)
    for i, letter in enumerate("QWERTYUIOP"):
        key(i + 0.5, 3, letter)
    key(10.5, 3, "/", shifted="-")
    for i, letter in enumerate("ASDFGHJKL"):
        key(i + 1, 2, letter)
    key(10, 2, ";", shifted=":")
    key(11, 2, "ENTER")
    key(0.5, 1, "SHIFT")
    for i, letter in enumerate("ZXCVBNM"):
        key(i + 1.5, 1, letter)
    key(8.5, 1, ",", shifted="<")
    key(9.5, 1, ".", shifted=">")
    key(10.5, 1, "SHIFT", 1.5)
    key(0.5, 0, "ALPHA LOCK")
    key(1.5, 0, "CTRL")
    key(2.5, 0, "SPACE", 8)
    key(10.5, 0, "FCTN")
