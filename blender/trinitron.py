"""14-inch class Trinitron study. Front plane faces -Y."""

from math import cos, pi, sin

from parts import box, cyl, label, mat, mesh

FRONT = (pi / 2, 0, 0)
X, Z = -0.017, 0.170
W, H = 0.281, 0.211


def profile(w, h, r, y, depth, n=16):
    out = []
    for i, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(n + 1):
            t = (i + j / n) * pi / 2
            x = sx * (w / 2 - r) + cos(t) * r
            z = sz * (h / 2 - r) + sin(t) * r
            out.append((X + x, y + depth * (x / (w / 2)) ** 2, Z + z))
        # Match the curved tube across the entire top and bottom lip.
        if i in (0, 2):
            for k in range(1, 48):
                x = sx * (w / 2 - r) * (1 - k / 24)
                out.append((X + x, y + depth * (x / (w / 2)) ** 2, Z + sz * h / 2))
    return out


def frame(name, sections, m):
    rings = [profile(*s) for s in sections]
    n = len(rings[0])
    faces = []
    for j in range(len(rings) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    ob = mesh(name, [v for ring in rings for v in ring], faces, m)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def tube(m):
    # A cylindrical faceplate with an oversized edge hidden in the mask.
    nx, ny = 64, 4
    pts, uv, quads = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            x = (u - 0.5) * W * 1.04
            pts.append((X + x, -0.013 + 0.011 * (2 * x / W) ** 2, Z + (v - 0.5) * H * 1.04))
            uv.append(((u - 0.5) * 1.04 + 0.5, (v - 0.5) * 1.04 + 0.5))
            a = j * (nx + 1) + i
            if i < nx and j < ny:
                quads.append((a, a + 1, a + 2 + nx, a + 1 + nx))
    ob = mesh("Phosphor", pts, quads, m)
    layer = ob.data.uv_layers.new(name="Screen")
    for f in ob.data.polygons:
        f.use_smooth = True
        for index in f.loop_indices:
            layer.data[index].uv = uv[ob.data.loops[index].vertex_index]
    return ob


def build():
    dark = mat("Graphite ABS", "303138", 0.4)
    grey = mat("Metallic charcoal", "42454b", 0.36, 0.25)
    black = mat("Baffle", "0d0e12", 0.65)
    bevel = mat("Shadow mask", "191a20", 0.31)
    alloy = mat("Hairline silver", "b1b5b4", 0.29, 0.72)
    silver = mat("Chrome logotype", "e7e5df", 0.27, 0.45)
    ink = mat("Ivory screen print", "dbdbd7")
    glass = mat("Tuner display", "0e0e0f", 0.16)
    screen = mat("Tube glass", "040819", 0.24, 0.05, 1)
    g = screen.node_tree.nodes.get("Principled BSDF")
    g.inputs["Emission Color"].default_value = (0.002, 0.003, 0.008, 1)
    g.inputs["Specular IOR Level"].default_value = 0.22
    red = mat("Standby", "f33b15", 0.25, 0, 3.8)
    box("Swivel pedestal", (0, 0.154, -0.0085), (0.345, 0.289, 0.017), black, 0.004)
    for x in (-0.144, 0.144):
        box("Isolation foot", (x, 0.135, 0.006), (0.038, 0.229, 0.012), black, 0.003)
    box("Base", (0, 0.145, 0.018), (0.351, 0.276, 0.022), dark, 0.006)
    box(
        "Injection moulded cabinet",
        (0, 0.112, 0.156),
        (0.379, 0.195, 0.290),
        dark,
        0.014,
        segments=8,
    )
    # Back tapers from the square bezel down to the CRT neck.
    verts = []
    for d, w, h in [
        (0.156, 0.371, 0.282),
        (0.22, 0.367, 0.278),
        (0.314, 0.256, 0.221),
        (0.371, 0.21, 0.198),
    ]:
        verts.extend(
            [(x * w / 2, d, 0.156 + z * h / 2) for x, z in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
        )
    faces = [(0, 1, 2, 3), (15, 14, 13, 12)]
    for k in (0, 4, 8):
        for i in range(4):
            a, b = k + i, k + (i + 1) % 4
            faces.append((a, a + 4, b + 4, b))
    mesh("Tube neck housing", verts, faces, dark, 0.009, 5)
    box("Rear service cover", (0, 0.371, 0.157), (0.187, 0.009, 0.166), grey, 0.004)
    for i in range(29):
        x = (i - 14) * 0.005
        box("Rear vent", (x, 0.376, 0.204), (0.0024, 0.001, 0.042), black, 0.0004)
    for i in range(51):
        x = (i - 25) * 0.0062
        box("Top vent", (x, 0.147, 0.301), (0.0032, 0.075, 0.0009), black, 0.00044)
    for s in (-1, 1):
        for i in range(19):
            box(
                "Side vent",
                (s * 0.1895, 0.145, 0.195 + i * 0.0042),
                (0.0007, 0.077, 0.0018),
                black,
                0.0003,
            )
        box("Side vent", (s * 0.1895, 0.142, 0.054), (0.001, 0.08, 0.008), black, 0.00048)
        for i in range(4):
            box(
                "Cabinet detail",
                (s * 0.19, 0.067 + i * 0.0035, 0.156),
                (0.0008, 0.0012, 0.268),
                bevel,
                0.0003,
            )
    box("Fascia seam", (0, 0.056, 0.156), (0.380, 0.002, 0.291), black, 0.0008)
    box("Front surround", (0, 0.036, 0.156), (0.383, 0.056, 0.295), grey, 0.008, segments=8)
    box("Recess behind bezel", (0, 0.009, 0.156), (0.369, 0.007, 0.28), dark, 0.003)
    box("Front panel", (0, 0.004, 0.156), (0.374, 0.008, 0.284), dark, 0.003)
    # Cylindrical glass edges terminate just inside the inner ring.
    frame(
        "Bezel",
        [
            (0.312, 0.251, 0.013, 0.002, 0),
            (0.312, 0.251, 0.013, -0.012, 0),
            (0.310, 0.250, 0.013, -0.015, 0),
            (0.306, 0.247, 0.013, -0.016, 0),
            (0.304, 0.238, 0.014, -0.016, 0),
        ],
        grey,
    )
    frame(
        "Polished chamfer",
        [(0.304, 0.238, 0.014, -0.016, 0), (0.302, 0.236, 0.015, -0.0159, 0)],
        alloy,
    )
    frame(
        "Mask",
        [
            (0.302, 0.236, 0.015, -0.0159, 0),
            (0.300, 0.234, 0.016, -0.016, 0),
            (0.294, 0.228, 0.018, -0.015, 0),
            (0.286, 0.216, 0.020, -0.014, 0.008),
            (W, H, 0.022, -0.0135, 0.011),
            (W - 0.001, H - 0.001, 0.022, -0.012, 0.011),
        ],
        bevel,
    )
    tube(screen)
    # Inset speaker and mechanical channel selector bank
    box("Speaker", (0.159, -0.003, 0.197), (0.035, 0.008, 0.189), black, 0.003)
    for i in range(58):
        box(
            "Grille louvre",
            (0.159, -0.008, 0.109 + i * 0.00308),
            (0.034, 0.005, 0.0016),
            grey,
            0.0006,
        )
    box("Tuner plate", (0.159, -0.004, 0.074), (0.035, 0.007, 0.052), bevel, 0.002)
    box("IR window", (0.159, -0.008, 0.088), (0.028, 0.003, 0.014), glass, 0.001)
    for i, word in enumerate(["TV/VIDEO", "AUTO"]):
        box("Selector", (0.159, -0.009, 0.055 + i * 0.013), (0.025, 0.004, 0.006), grey, 0.00075)
        label(word, (0.159, -0.0111, 0.055 + i * 0.013), 0.0029, ink, FRONT)
    # Lower strip and physical controls
    box("Chin", (0, -0.003, 0.029), (0.356, 0.012, 0.030), grey, 0.002)
    box("Lower inset", (0.001, -0.009, 0.028), (0.348, 0.002, 0.022), dark, 0.0008)
    label("SONY", (X, -0.0103, 0.029), 0.0215, silver, FRONT, "serif", width=0.058)
    label("Trinitron", (-0.137, -0.01615, 0.2916), 0.0057, ink, FRONT, "bold", width=0.029)
    for i, h in enumerate(["ec5030", "54bd68", "539de8"]):
        box(
            "Tricolour",
            (-0.158 + 0.00165 * i, -0.01617, 0.2916),
            (0.0014, 0.00025, 0.0037),
            mat("RGB" + str(i), h),
        )
    for i, title in enumerate(["VOLUME", "PROGRAMME"]):
        x = 0.07 + i * 0.043
        label(title, (x, -0.0104, 0.0355), 0.00375, ink, FRONT)
        for j in (-1, 1):
            xx = x + j * 0.0086
            box("Rocker", (xx, -0.0118, 0.025), (0.016, 0.006, 0.009), grey, 0.001)
            label("+" if j > 0 else "–", (xx, -0.0149, 0.025), 0.006, ink, FRONT)
    box("Power", (0.159, -0.013, 0.028), (0.023, 0.009, 0.013), bevel, 0.0015)
    cyl("Standby LED", (0.14, -0.011, 0.028), 0.00165, 0.002, red, FRONT)
    box("AV well", (-0.131, -0.011, 0.029), (0.066, 0.003, 0.019), bevel, 0.001)
    for i, c in enumerate(["dbc356", "ededeb", "131216"]):
        xx = -0.15 + i * 0.017
        for r, y, m in [
            (0.005, -0.013, black),
            (0.004, -0.0133, mat("AV" + str(i), c)),
            (0.0022, -0.0136, black),
        ]:
            cyl("RCA", (xx, y, 0.029), r, 0.001, m, FRONT)
    label("VIDEO IN", (-0.081, -0.0104, 0.029), 0.0042, ink, FRONT)
