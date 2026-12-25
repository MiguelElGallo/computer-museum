"""Portable program recorder with a hinged acrylic lid and Type I C60."""

from math import cos, pi, sin

from parts import box, cyl, group, label, mat, mesh


def cassette(in_deck=True):
    abs = mat("Tape • ABS", "212327", 0.39)
    carbon = mat("Tape • shadow", "080808", 0.57)
    oxide = mat("Ferric oxide", "371f16", 0.33)
    cream = mat("Tape • stock", "fff0c8", 0.59)
    white = mat("Hubs", "fff9e3", 0.31)
    coral = mat("Vermilion", "fa4616", 0.4)
    gold = mat("Gold", "ffa616", 0.47)
    steel = mat("Screw", "989999", 0.3, 0.82)
    box("Shell", (0, 0, 0.0056), (0.1004, 0.0638, 0.0112), abs, 0.0022, segments=5)
    box("Label recess", (0, 0.0036, 0.0111), (0.091, 0.046, 0.001), carbon, 0.00045)
    box("Paper label", (0, 0.0036, 0.0116), (0.089, 0.044, 0.0004), cream, 0.00019)
    for i, (y, h, m) in enumerate(
        [(-0.0145, 0.0067, coral), (-0.0096, 0.0023, gold), (-0.0074, 0.0016, abs)]
    ):
        box("Stripes", (0, y, 0.01185), (0.08896, h, 0.0001), m)
    for y in (0.013, 0.0218):
        box("Rule", (0.003, y, 0.01188), (0.054, 0.00032, 0.00012), abs)
    box("Side", (-0.035, 0.017, 0.01189), (0.011, 0.011, 0.00013), abs)
    label("A", (-0.035, 0.017, 0.012), 0.010, cream, font="black")
    label(
        "STAR RUN" if in_deck else "C  60",
        (0.003, 0.0176, 0.012),
        0.009,
        abs,
        (0, 0, 0.025),
        "italic",
    )
    label("60" if in_deck else "I", (0.036, 0.017, 0.012), 0.010, abs, font="black")
    label("NORMAL BIAS  •  TYPE I", (0.019, -0.01455, 0.012), 0.0032, cream)
    box("Viewing slot", (0, 0.001, 0.012), (0.064, 0.016, 0.0005), carbon, 0.00023)
    box(
        "Tape window",
        (0, 0.001, 0.0124),
        (0.021, 0.012, 0.00035),
        mat("Window insert", "787572", 0.21),
        0.00015,
    )
    for i in range(-4, 5):
        h = 0.003 if i % 2 == 0 else 0.0013
        box("Tick", (i * 0.002, 0.007 - h / 2, 0.01265), (0.00032, h, 0.00015), cream)
    for side in (-1, 1):
        x = side * 0.02125
        cyl("Tape wind", (x, 0.001, 0.01255), 0.0096, 0.00055, oxide, bevel=0.00022)

        def spool():
            cyl("Spool", (0, 0, 0), 0.0077, 0.00055, white, bevel=0.00015)
            cyl("Hub", (0, 0, 0.00045), 0.0057, 0.0005, carbon)
            for i in range(6):
                a = i * pi / 3
                box(
                    "Hub tooth",
                    (0.0049 * cos(a), 0.0049 * sin(a), 0.0008),
                    (0.00245, 0.00195, 0.0008),
                    white,
                    0.00023,
                    (0, 0, a),
                )
            if in_deck:
                cyl("Spindle", (0, 0, 0.00097), 0.0025, 0.0017, abs, bevel=0.00034)
                for i in range(3):
                    a = i * 2 * pi / 3 + pi / 6
                    box(
                        "Drive lug",
                        (0.0028 * cos(a), 0.0028 * sin(a), 0.001),
                        (0.0032, 0.0014, 0.0015),
                        abs,
                        0.00035,
                        (0, 0, a),
                    )

        group(
            ("ReelLeft" if side < 0 else "ReelRight") if in_deck else "Free hub",
            spool,
            (x, 0.001, 0.0131),
            0.23 * side,
        )
    for x, y in [(-0.046, 0.028), (0.046, 0.028), (-0.046, -0.028), (0.046, -0.028), (0, -0.0215)]:
        cyl("Countersink", (x, y, 0.01125), 0.00165, 0.00045, carbon)
        cyl("Screw", (x, y, 0.01154), 0.00108, 0.0004, steel, vertices=18)
        for a in (-0.7, 0.87):
            box("Slot", (x, y, 0.01178), (0.00155, 0.00025, 0.0001), carbon, rot=(0, 0, a))
    mesh(
        "Head guide",
        [
            (x, y, z)
            for z in (0.0111, 0.013)
            for x, y in [(-0.035, -0.0318), (0.035, -0.0318), (0.03, -0.022), (-0.03, -0.022)]
        ],
        [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)],
        abs,
        0.0006,
    )
    for i in (-1, 1):
        for x in [0.011, 0.024]:
            cyl("Capstan hole", (i * x, -0.027, 0.0131), 0.0025, 0.0003, carbon)
        for j in range(8):
            box(
                "Grip",
                (i * 0.040, -0.021 - j * 0.0012, 0.0113),
                (0.006, 0.00055, 0.00045),
                carbon,
                0.00017,
            )


def build():
    base = mat("Deck • graphite", "393b40")
    dark = mat("Deck • mechanism", "151518", 0.37)
    grey = mat("Deck • ABS", "b4b4ae", 0.42)
    key = mat("Deck • keys", "dfddd2", 0.34)
    silver = mat("Deck • trim", "949793", 0.28, 0.6)
    red = mat("Record", "c92115", 0.39)
    orange = mat("Deck • PLAY", "f75c16")
    for s in (-1, 1):
        for t in (-1, 1):
            cyl("Foot", (s * 0.052, t * 0.067, 0.002), 0.007, 0.004, dark, bevel=0.0005)
    box("Lower enclosure", (0, 0, 0.014), (0.132, 0.169, 0.022), base, 0.005)
    box("Reveal", (0, 0, 0.024), (0.132, 0.169, 0.003), dark, 0.0014)
    box("Deck", (0, 0, 0.031), (0.133, 0.170, 0.012), grey, 0.004)
    for i in range(13):
        box("Speaker", (0, 0.074 - 0.00165 * i, 0.037), (0.113, 0.00092, 0.00073), dark, 0.00035)
    box("Nameplate", (0, 0.045, 0.0372), (0.115, 0.012, 0.001), base, 0.00045)
    label("ATARI", (-0.041, 0.045, 0.03777), 0.006, key, font="black")
    label("PROGRAM RECORDER", (-0.004, 0.045, 0.03777), 0.0039, key)
    box("Counter", (0.039, 0.045, 0.038), (0.018, 0.009, 0.001), dark, 0.00039)
    label("0 0 0", (0.039, 0.045, 0.03865), 0.0058, key, font="mono")
    box("Zero", (0.053, 0.045, 0.039), (0.004, 0.006, 0.003), base, 0.0007)
    box("Transport well", (0, -0.004, 0.038), (0.116, 0.076, 0.003), dark, 0.001)
    group("Loaded C60", cassette, (0, -0.004, 0.039))
    for s in (-1, 1):
        box("Door sides", (s * 0.056, -0.004, 0.0465), (0.009, 0.077, 0.019), base, 0.0015)
        box("Window edge", (s * 0.052, -0.004, 0.05625), (0.0007, 0.070, 0.00045), silver)
        box("Door rails", (0, -0.004 + s * 0.035, 0.0465), (0.110, 0.007, 0.019), base, 0.001)
    lid = mat("Clear acrylic", "d8e6e9", 0.23)
    # Thin sheet approximation. The graphite frame defines the visible edge.
    nt = lid.node_tree
    if not nt.nodes.get("Sheet"):
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.name = "Sheet"
        mix.inputs[0].default_value = 0.023
        nt.links.new(nt.nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
        nt.links.new(nt.nodes.get("Principled BSDF").outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], nt.nodes.get("Material Output").inputs[0])
    box("Acrylic", (0, -0.004, 0.055), (0.103, 0.063, 0.0005), lid, 0.00024)
    box("Transport keys", (0, -0.062, 0.037), (0.117, 0.033, 0.003), base, 0.001)
    for i, (title, mark) in enumerate(
        [
            ("REC", "o"),
            ("PLAY", ">"),
            ("REW", "<<"),
            ("F.FWD", ">>"),
            ("STOP", "■"),
            ("PAUSE", "II"),
        ]
    ):
        x = (i - 2.5) * 0.0187

        def button(i=i, mark=mark):
            box("Piano key", (0, 0, 0.004), (0.0178, 0.022, 0.009), red if i == 0 else key, 0.0013)
            box(
                "Inset bar",
                (0, -0.008, 0.0085),
                (0.014, 0.0013, 0.00038),
                orange if i == 1 else (key if i == 0 else base),
                0.00015,
            )
            if i == 1:
                mesh(
                    "Play symbol",
                    [(-0.0025, -0.002, 0.0086), (0.003, 0.001, 0.0086), (-0.0025, 0.004, 0.0086)],
                    [(0, 1, 2)],
                    dark,
                )
            elif i == 0:
                cyl("Record dot", (0, 0.001, 0.0086), 0.0025, 0.00022, key)
            elif i == 4:
                box("Stop symbol", (0, 0.001, 0.0086), (0.004, 0.004, 0.0002), dark)
            else:
                label(mark, (0, 0.001, 0.0086), 0.006, dark, font="black")

        group("PlayKey" if i == 1 else "Key " + title, button, (x, -0.066, 0.038))
        label(title, (x, -0.0488, 0.0387), 0.00345, key)
    for s in (-1, 1):
        box("Grip", (s * 0.066, 0.023, 0.014), (0.001, 0.054, 0.007), dark, 0.00033)
        for j in range(18):
            box(
                "Grip ribs",
                (s * 0.0666, 0.002 + j * 0.00245, 0.014),
                (0.001, 0.001, 0.006),
                base,
                0.00035,
            )
