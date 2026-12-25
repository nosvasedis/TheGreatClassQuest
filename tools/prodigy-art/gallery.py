"""tools/prodigy-art/gallery.py: sculpts the Hall of Prodigies (ui/modals/prodigyHall.js) in Blender: one bay of
the marble gallery with its open arch, the gold frame on its stand, and the garland every month hangs on the arch.
The app only shows the finished pictures; tools/prodigy-art/pack.py makes them small.

    blender -b --factory-startup -P tools/prodigy-art/gallery.py -- OUTDIR [quick] job …
    jobs: bay-day bay-golden bay-night, stand-day stand-night, pillar-day pillar-night, garland-<look>-<day|night>

One unit is a ninth of the picture's height. The arch stands left of the middle; the wall on the right is where the
story hangs."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
sys.dont_write_bytecode = True
from nature import *
from mathutils import Matrix, Vector

# props.py paints as it loads; only its shapes are wanted here (leaf, crown, metal).
with open(os.path.join(sys.path[0], 'props.py'), encoding='utf8') as source:
    exec(source.read().split('CAST = {')[0].split('from kit import *')[1])

CX, HALF, SPRING, RISE = -2.97, 4.7, 4.35, 3.5   # the arch: middle, half its width, where it starts to bend, how far it rises
W, H = 20.0, 9.0
FLOOR = 0.85


def arch(grow=0.0, n=72, foot=FLOOR):
    """The arch as points (x, z) from the left foot over the top to the right foot."""
    a, b = HALF + grow, RISE + grow
    pts = [(CX - a, foot)]
    pts += [(CX - a * math.cos(math.pi * i / n), SPRING + b * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return pts + [(CX + a, foot)]


def marble(name, color, vein, rough=.32, scale=.55, amount=.5):
    m = mat(name, color, rough, coat=.25)
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 9
    nz.inputs['Distortion'].default_value = 1.6
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    base, v = hexc(color), hexc(vein)
    mix = [b * (1 - amount) + q * amount for b, q in zip(base, v)]
    els[0].position = .3; els[0].color = (*[c * .94 for c in base], 1)
    els[1].position = .75; els[1].color = (*base, 1)
    for pos, col in ((.475, base), (.5, mix), (.52, base)):
        e = els.new(pos); e.color = (*col, 1)
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    return m


def band(inner, outer, y0, y1, m):
    """A raised ring that follows the arch between two sizes."""
    a, b = arch(inner), arch(outer)
    v = [(x, y0, z) for x, z in a] + [(x, y0, z) for x, z in b] + [(x, y1, z) for x, z in a] + [(x, y1, z) for x, z in b]
    n = len(a); f = []
    for i in range(n - 1):
        f += [(i, i + 1, n + i + 1, n + i), (i, 2 * n + i, 2 * n + i + 1, i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
    o = mesh('band', v, f, m)
    return finish(o, None, .035, True)


def wall(m):
    """The wall round the opening, thick enough to show its side."""
    a = arch()
    x0, x1, z1 = -13, 14, 12
    v, f = [], []
    n = len(a)
    for y in (0, 1.1):
        v += [(x, y, z) for x, z in a]
    f += [(i, i + n, i + n + 1, i + 1) for i in range(n - 1)]
    k = len(v)
    out = []
    for i, (x, z) in enumerate(a):
        if i == 0: out.append((x0, z))
        elif i == n - 1: out.append((x1, z))
        else:
            t = (i - 1) / (n - 3)
            out.append((x0 + (x1 - x0) * t, z1))
    v += [(x, 0, z) for x, z in out]
    f += [(i, i + 1, k + i + 1, k + i) for i in range(n - 1)]
    v += [(x0, 0, z1), (x1, 0, z1)]
    f += [(0, k, k + 1, 1)] if False else []
    f += [(k, k + n, k + 1), (k + n - 1, k + n - 2, k + n + 1)]
    return mesh('wall', v, f, m)


def column(x, y, m, gold, top=SPRING):
    h = top - FLOOR
    box((1.02, .9, .34), (x, y, FLOOR + .17), m=m, bevel=.05)
    prof = [(.46, .34), (.5, .4), (.5, .47), (.45, .53), (.41, .57), (.45, .63), (.44, .7), (.37, .76), (.355, .85), (.35, h * .6), (.325, h - .95), (.345, h - .92), (.345, h - .86), (.32, h - .83)]
    lathe(prof, m, (x, y, FLOOR), 72)
    for i in range(20):   # the flutes: slim raised ribs
        a = 2 * math.pi * i / 20
        o = cyl(.036, h - 1.9, (x + .345 * math.cos(a), y + .345 * math.sin(a), FLOOR + .9 + (h - 1.9) / 2), m=m, seg=10)
    torus(.475, .035, (x, y, FLOOR + .5), m=gold)
    torus(.35, .035, (x, y, FLOOR + h - .88), m=gold)
    # capital: a bell with two rings of gold leaves
    lathe([(.3, h - .86), (.31, h - .6), (.4, h - .34), (.52, h - .2)], m, (x, y, FLOOR), 48)
    for ring, (r, z, L, n) in enumerate(((.33, h - .84, .42, 10), (.36, h - .58, .42, 10))):
        for i in range(n):
            a = 2 * math.pi * (i + ring * .5) / n
            o = leaf(gold, L, .13)
            d = Vector((math.cos(a) * .42, math.sin(a) * .42, .9)).normalized()
            side = Vector((-math.sin(a), math.cos(a), 0)); nrm = d.cross(side)
            o.matrix_world = Matrix(((d.x, side.x, -nrm.x, x + r * math.cos(a)), (d.y, side.y, -nrm.y, y + r * math.sin(a)), (d.z, side.z, -nrm.z, FLOOR + z), (0, 0, 0, 1)))
    for s in (-1, 1):
        t = [(x + s * (.34 + .13 * k / 24 * math.cos(k * .5)), y - .42, FLOOR + h - .22 + .13 * k / 24 * math.sin(k * .5)) for k in range(25)]
        tube(t, .032, gold)
    box((1.12, 1.0, .16), (x, y, FLOOR + h - .08), m=m, bevel=.04)


def lantern(x, y, z, gold, lit):
    glass = mat('lampglass', '#ffd58a' if lit else '#fff3d8', .15, emit=9 if lit else .35)
    cyl(.2, .06, (x, y, z + .03), m=gold); cyl(.13, .34, (x, y, z + .27), m=glass, seg=24)
    for i in range(6):
        a = 6.283 * i / 6; cyl(.014, .36, (x + .17 * math.cos(a), y + .17 * math.sin(a), z + .27), m=gold, seg=8)
    lathe([(.22, .45), (.2, .5), (.09, .62), (.05, .68), (0, .7)], gold, (x, y, z), 32); torus(.05, .012, (x, y, z + .74), (math.pi / 2, 0, 0), gold)


def view():
    camera((CX, -17, H / 2), size=(2400, 1080), rot=(math.pi / 2, 0, 0), fov=2 * math.degrees(math.atan(W / 2 / 17)), shift=(-CX / W, 0))


def light(which, soft=1.0):
    if which == 'day':
        set_world((.78, .84, 1), .4)
        area((-9, -11, 13), (0, 0, 3.5), 4, 1250, (1, .92, .8)); area((9, -10, 7), (4, 0, 4), 6, 430, (1, .87, .74))
        area((CX, 6, 7), (CX, -1, 1.5), 5, 1000, (.86, .93, 1))
    elif which == 'golden':
        set_world((.95, .7, .62), .42)
        area((-10, -9, 9), (0, 0, 3.5), 4, 1500, (1, .76, .5)); area((9, -10, 6), (4, 0, 4), 6, 420, (1, .72, .66))
        area((CX, 5, 6), (CX, -1, 1.5), 5, 1500, (1, .68, .38))
    else:
        set_world((.2, .24, .62), .34)
        area((CX, 6, 9), (CX, -2, 1.5), 5, 700, (.5, .62, 1)); area((-9, -11, 12), (0, 0, 4), 6, 260, (.6, .62, 1))
        for x, y, z, p in ((CX - HALF + .62, -.7, 3.0, 85), (CX + HALF - .62, -.7, 3.0, 85), (6.2, -4.5, 6.6, 420), (CX, -6, 7.5, 260)):
            point((x, y, z), p, (1, .68, .36), .35).visible_camera = False


def bay(which):
    reset(200)
    stone = marble('stone', '#efdfc8', '#c4a988', .4, .4, .26); trim = marble('trim', '#f7efe3', '#cdb799', .25, .7, .35); plum = marble('plum', '#7c5a86', '#c9a6cf', .22, .8, .55)
    gold = mat('gold', '#e8a93a', .24, .95, bump=.05, scale=9)
    wall(stone)
    # courses of stone, cut lightly into the wall right of the arch
    band(0, .3, -.12, .25, trim); band(.3, .72, -.05, .1, plum); band(.72, .92, -.14, .1, trim)
    for g, r in ((.3, .035), (.72, .04)):
        tube([(x, -.13, z) for x, z in arch(g, 60, SPRING)][1:-1], r, gold)
    for i in range(41):   # gold stars set in the plum band
        t = math.pi * (i + .5) / 41; x, z = CX - (HALF + .51) * math.cos(t), SPRING + (RISE + .51) * math.sin(t)
        ball(.055 if i % 2 else .085, (x, -.06, z), gold, (1, .5, 1), seg=16)
    # keystone
    o = extrude_shape([(-.34, 0), (-.5, 1.22), (.5, 1.22), (.34, 0)], .5, trim, .05, (CX, -.2, SPRING + RISE - .08))
    o = extrude_shape([(0, .34), (.1, .1), (.34, 0), (.1, -.1), (0, -.34), (-.1, -.1), (-.34, 0), (-.1, .1)], .08, gold, .03, (CX, -.52, SPRING + RISE + .58))
    for s in (-1, 1):
        column(CX + s * (HALF + .46), -.42, trim, gold)
    # cornice
    for z, d, h, m in ((8.72, .5, .16, trim), (8.9, .72, .22, trim), (8.58, .3, .07, gold)):
        box((28, d, h), (0, -d / 2 + .05, z), m=m, bevel=.03)
    # the panel on the right where the story hangs, and its skirting
    px0, px1 = CX + HALF + 1.75, 13.5
    for i, (g, r, m) in enumerate(((0, .05, trim), (.16, .028, gold))):
        tube_pts = [(px0 + g, 1.95 + g), (px1, 1.95 + g), (px1, 8.05 - g), (px0 + g, 8.05 - g)]
        for (ax, az), (bx, bz) in zip(tube_pts, tube_pts[1:] + tube_pts[:1]):
            L = math.hypot(bx - ax, bz - az); box((L + r * 2 if az == bz else r * 2, .14, r * 2 if az == bz else L + r * 2), ((ax + bx) / 2, -.03, (az + bz) / 2), m=m, bevel=.015)
    for x0, x1 in ((-13, CX - HALF - .95), (CX + HALF + .95, 14)):
        box((x1 - x0, .3, .62), ((x0 + x1) / 2, -.1, FLOOR + .31), m=plum, bevel=.03); box((x1 - x0, .36, .08), ((x0 + x1) / 2, -.12, FLOOR + .66), m=gold, bevel=.02)
    # balustrade
    n = 13; top = 2.3
    box((HALF * 2, .52, .2), (CX, .55, top), m=trim, bevel=.05); box((HALF * 2, .5, .2), (CX, .55, FLOOR + .1), m=trim, bevel=.04)
    h = top - .1 - FLOOR - .2
    for i in range(n):
        x = CX - HALF + (i + .5) * HALF * 2 / n
        lathe([(.17, 0), (.17, .06), (.1, .1), (.1, .15), (.15, .24), (.185, .4), (.16, .56), (.09, h * .64), (.075, h * .76), (.11, h * .83), (.08, h * .88), (.16, h * .95), (.16, h)], trim, (x, .55, FLOOR + .2), 40)
    for s in (-1, 1):
        lantern(CX + s * (HALF - .55), .5, top + .1, gold, which == 'night')
    # polished floor
    ma, mb = marble('fa', '#efe6da', '#c5ad93', .14, .6), marble('fb', '#8d6c97', '#cfb1d4', .14, .7)
    for i in range(-8, 9):
        for j in range(0, 6):
            box((1.7, 1.7, .1), (CX + i * 1.7, .95 - .85 - j * 1.7, FLOOR - .05), m=mb if (i + j) % 2 else ma, bevel=.012)
    view(); light(which); shoot(f'bay-{which}')


def stand(which):
    """The gold frame a portrait looks out of, laurel and crown, on a marble stand. The middle is empty."""
    reset(220)
    trim = marble('trim', '#f7efe3', '#cdb799', .25, .7, .35); plum = marble('plum', '#7c5a86', '#c9a6cf', .2, 1.2, .55)
    gold = metal('gold', .22)
    ring = [(2.0, .0), (2.0, .22), (2.07, .3), (2.14, .26), (2.2, .2), (2.34, .34), (2.5, .36), (2.6, .24), (2.66, .3), (2.74, .22), (2.76, 0), (2.7, -.2), (2.0, -.2), (2.0, 0)]
    o = lathe(ring, gold, (0, 0, 0), 160); o.rotation_euler = (math.pi / 2, 0, 0)
    for i in range(72):
        a = 6.283 * i / 72; ball(.05, (2.07 * math.cos(a), -.3, 2.07 * math.sin(a)), gold, seg=12)
    en = mat('enamel', '#5b2a86', .2, .1, coat=.9)
    o = lathe([(2.3, .345), (2.42, .385), (2.54, .35)], en, seg=160); o.rotation_euler = (math.pi / 2, 0, 0)
    for side in (-1, 1):   # laurel leaves lie round the outside
        for i in range(15):
            a = math.radians(-80 + 145 * i / 14)
            for k, out in enumerate((1, -1)):
                o = leaf(gold, (.98 - .018 * i) * (1 if out > 0 else .8), .22)
                x, z = 2.74 * math.cos(a), 2.74 * math.sin(a)
                ang = a + math.pi / 2 - out * math.radians(36 if out > 0 else 16)
                X = Vector((side * math.cos(ang), -.14, math.sin(ang))).normalized(); Y = Vector((0, -1, 0)).cross(X).normalized(); Z = X.cross(Y)
                o.matrix_world = Matrix(((X.x, Y.x, Z.x, side * x), (X.y, Y.y, Z.y, .02 - .1 * k), (X.z, Y.z, Z.z, z), (0, 0, 0, 1)))
    before = set(bpy.data.objects)
    crown()
    bpy.context.view_layer.update()
    M = Matrix.Translation((0, -.1, 3.42)) @ Matrix.Rotation(math.radians(10), 4, 'X') @ Matrix.Scale(.72, 4)
    for o in set(bpy.data.objects) - before:
        o.matrix_world = M @ o.matrix_world
    # ribbon knot and the stand
    gem = mat('gem', '#8b3fd0', .05, coat=1, emit=.25); ball(.3, (0, -.34, -2.6), gem, (1, .6, 1)); torus(.32, .07, (0, -.32, -2.6), (math.pi / 2, 0, 0), gold)
    z = -2.9
    lathe([(0, z), (1.0, z), (1.05, z - .08), (1.0, z - .16), (.9, z - .2)], gold, (0, 0, 0), 96)
    lathe([(0, z - .16), (1.62, z - .16), (1.7, z - .24), (1.7, z - .42), (1.6, z - .5), (1.45, z - .55), (1.36, z - .68), (1.3, z - .8), (1.3, z - 2.6), (1.38, z - 2.7), (1.5, z - 2.8), (1.72, z - 2.86), (1.76, z - 3.1), (1.76, z - 3.4)], trim, (0, 0, 0), 120)
    lathe([(1.315, z - .84), (1.33, z - 2.56)], plum, (0, 0, 0), 120)
    for zz, r in ((z - .8, 1.35), (z - 2.6, 1.37)):
        torus(r, .05, (0, 0, zz), m=gold)
    for i in range(24):
        a = 6.283 * i / 24; cyl(.055, 1.66, (1.33 * math.cos(a), 1.33 * math.sin(a), z - 1.7), m=trim, seg=12)
    set_world((.8, .82, .95) if which == 'day' else (.3, .32, .7), .55 if which == 'day' else .3)
    camera((0, -30, 0), (0, 0, 0), ortho=8.0, size=(840, 1239), shift=(0, -.11)); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'
    if which == 'day':
        studio(1.25)
        card = mat('card', (1, .93, .8), emit=2.0)
    else:
        area((-4, -5.6, 4), (0, 0, 0), 2.4, 620, (1, .68, .38)); area((5, -3, 2), (0, 0, 0), 2.4, 420, (1, .66, .36)); area((3, 4, 6), (0, 0, 0), 3, 500, (.55, .66, 1))
        card = mat('card', (1, .7, .4), emit=1.5)
    for loc, s in (((-9, -8, 6), (3, .1, 6)), ((10, -7, 2), (1.4, .1, 7))):
        o = box(s, loc, (0, 0, math.atan2(loc[0], -loc[1])), card, 0); o.visible_camera = False
    shoot(f'stand-{which}')


def pillar(which):
    """The near pillar that passes by on the walk from one month to the next."""
    reset(120)
    plum = marble('plum', '#7c5a86', '#c9a6cf', .22, .8, .5); gold = mat('gold', '#e8a93a', .24, .95)
    cyl(1.0, 14, m=plum, seg=96)
    for i in range(18):
        a = 6.283 * i / 18; cyl(.1, 14, (1.0 * math.cos(a), 1.0 * math.sin(a), 0), m=plum if i % 3 else gold, seg=20)
    set_world((.8, .82, .95) if which == 'day' else (.25, .28, .65), .5 if which == 'day' else .3)
    warm = (1, .92, .8) if which == 'day' else (1, .66, .36)
    area((-5, -5, 1), (0, 0, 0), 5, 700 if which == 'day' else 360, warm); area((5, -1, 0), (0, 0, 0), 4, 260, (.8, .86, 1) if which == 'day' else (.5, .6, 1))
    camera((0, -30, 0), (0, 0, 0), ortho=9.0, size=(300, 1080)); bpy.context.scene.camera.data.sensor_fit = 'VERTICAL'
    shoot(f'pillar-{which}')


# ── the garlands ─────────────────────────────────────────────────────────────
LOOKS = {
    'september': dict(leaf=['#6f9a3a', '#c9a53a'], leaf2=['#87a843', '#d98a2e'], size=.3, extra=[('grapes', 16)]),
    'october': dict(leaf=['#e0641f', '#f3b52f'], leaf2=['#b9301f', '#e8862e'], size=.32, extra=[('pumpkin', 9), ('berry', 60, '#b3121c')]),
    'november': dict(leaf=['#8a4a24', '#c98a3a'], leaf2=['#6d5a2a', '#a9793d'], size=.31, extra=[('nut', 34), ('lamp', 11)]),
    'december': dict(fir=['#1f5f3f', '#3f8f5a'], extra=[('berry', 90, '#d3142a'), ('bauble', 16, ['#d8a12c', '#c3202f']), ('spark', 46)]),
    'january': dict(fir=['#5f9aa0', '#cfe6f0'], extra=[('bauble', 15, ['#dfeaf5', '#7fb4e6']), ('berry', 80, '#ffffff'), ('ice', 38)]),
    'february': dict(leaf=['#8fae5c', '#b9cf86'], size=.15, thin=.45, extra=[('blossom', 330, ['#ffd3e4', '#fff3f8', '#ffb4d0'], .19)]),
    'march': dict(leaf=['#6fae3f', '#a9d65f'], leaf2=['#8cc452', '#c8e57c'], size=.24, extra=[('blossom', 85, ['#ffffff', '#fff6cf'], .2), ('blossom', 60, ['#5d8df0', '#8f7bea'], .17)]),
    'april': dict(leaf=['#7db84a', '#b9dd76'], size=.2, thin=.7, extra=[('blossom', 270, ['#ff9cc4', '#ffc4dc', '#ff7fae'], .22), ('blossom', 60, ['#c9a4ff'], .19)]),
    'may': dict(leaf=['#4f9a3a', '#8fc957'], size=.24, extra=[('blossom', 85, ['#e8261f', '#f2503c'], .3), ('blossom', 75, ['#ffffff'], .19), ('blossom', 40, ['#6f8cf5'], .15)]),
    'june': dict(leaf=['#4c8f38', '#86bd4a'], leaf2=['#6fa83f', '#a9cf5a'], size=.28, extra=[('sunflower', 24), ('blossom', 70, ['#ffffff', '#ffe27a'], .17)]),
    'summer': dict(leaf=['#6d9448', '#b3c98a'], size=.22, extra=[('blossom', 230, ['#e0348c', '#f05aa8', '#c42a86'], .2), ('lemon', 22)]),
}


def path(t):
    """A point of the garland and which way it runs: up the left side, over the arch, down the right. t in 0…1."""
    side, tail = 1.55, 0
    total = side * 2 + 13
    s = t * total
    g = -.02
    if s < side: return CX - HALF - g, SPRING - side + s, 0.0
    if s > total - side: return CX + HALF + g, SPRING - (s - (total - side)), 0.0
    a = math.pi * (s - side) / 13
    return CX - (HALF + g) * math.cos(a), SPRING + (RISE + g) * math.sin(a), math.sin(a)


def thick(t):
    """Fullest at the top and at both shoulders, thin at the hanging tips."""
    return (.2 + .8 * min(1, t / .1, (1 - t) / .1)) * (.8 + .32 * math.exp(-((t - .5) / .07) ** 2) + .2 * math.exp(-((t - .13) / .05) ** 2) + .2 * math.exp(-((t - .87) / .05) ** 2))


def spot(rnd, spread=1.0, shell=None):
    t = rnd.random(); x, z, _ = path(t); r = .46 * thick(t) * spread
    a = rnd.uniform(0, 6.283); k = shell if shell is not None else math.sqrt(rnd.random())
    n = Vector((math.cos(a), -abs(math.sin(a)) * 1.1, math.sin(a) * .9 if rnd.random() < .5 else -math.sin(a) * .5)).normalized()
    return Vector((x, -.28, z)) + n * r * k, n, t


def leaves(m, count, size, rnd, thin=1.0, needle=False):
    v, f = [], []
    for _ in range(int(count * thin)):
        p, n, t = spot(rnd)
        d = (n + Vector((rnd.uniform(-.8, .8), rnd.uniform(-.5, .2), rnd.uniform(-.9, .5)))).normalized()
        side = d.cross(Vector((rnd.uniform(-1, 1), -1.4, rnd.uniform(-1, 1)))).normalized(); up = side.cross(d)
        L = size * rnd.uniform(.7, 1.35) * (.7 + .3 * thick(t)); w = L * (.05 if needle else .3)
        q = len(v)
        if needle:
            v += [tuple(p - side * w), tuple(p + side * w), tuple(p + d * L)]; f.append((q, q + 1, q + 2)); continue
        for s, ww, lift in ((0, .1, 0), (.3, .9, .05), (.62, .85, .06), (.86, .4, .02), (1, .02, -.05)):
            c = p + d * L * s + up * L * lift
            v += [tuple(c - side * w * ww + up * L * .08 * ww), tuple(c), tuple(c + side * w * ww + up * L * .08 * ww)]
        for k in range(4):
            a = q + 3 * k; f += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    return mesh('leaves', v, f, m, True)


def aim(objs, p, n, s, spin=0.0):
    X = n.cross(Vector((.2, .3, 1))).normalized(); Y = n.cross(X)
    M = Matrix(((X.x, Y.x, n.x, p.x), (X.y, Y.y, n.y, p.y), (X.z, Y.z, n.z, p.z), (0, 0, 0, 1))) @ Matrix.Rotation(spin, 4, 'Z') @ Matrix.Scale(s, 4)
    for o in objs:
        c = bpy.data.objects.new('c', o.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = M @ o.matrix_world


def hidden(objs):
    bpy.context.view_layer.update()
    for o in objs: o.hide_render = True
    return objs


def dress(name, rnd):
    look_ = LOOKS[name]
    if 'fir' in look_:
        m = foliage('fir', *look_['fir']); leaves(m, 30000, .3, rnd, needle=True); leaves(foliage('fir2', look_['fir'][0], look_['fir'][0]), 9000, .36, rnd, needle=True)
    else:
        leaves(foliage('la', *look_['leaf']), 4200, look_['size'] * .8, rnd, look_.get('thin', 1)); leaves(foliage('lb', *look_.get('leaf2', look_['leaf'])), 2800, look_['size'] * .7, rnd, look_.get('thin', 1))
    tube([(path(i / 60)[0], -.2, path(i / 60)[1]) for i in range(61)], .07, mat('stem', '#6b4a2c', .9), radii=[.4 + .6 * thick(i / 60) for i in range(61)])
    gold = mat('gg', '#eab044', .22, .95)
    for kind, count, *rest in look_['extra']:
        front = lambda sh=1.0: (lambda p, n, t: (p, Vector((n.x * .6, -1, n.z * .5)).normalized(), t))(*spot(rnd, .95, sh))
        if kind == 'berry':
            m = mat('berry', rest[0], .18, coat=.8, sss=.1); o = hidden([ball(.065, (0, 0, 0), m, seg=16)])
            for _ in range(count):
                p, n, t = front()
                for k in range(3): aim(o, p + Vector((rnd.uniform(-.08, .08), -.04, rnd.uniform(-.08, .08))), n, rnd.uniform(.8, 1.2))
        elif kind == 'bauble':
            sets = [hidden([ball(.2, (0, 0, 0), mat('ba', c, .12, .55 if i == 0 else .3, coat=1), seg=32), cyl(.05, .07, (0, 0, .21), m=gold, seg=16)]) for i, c in enumerate(rest[0])]
            for i in range(count):
                t = (i + .5) / count; x, z, _ = path(t); s = rnd.uniform(.85, 1.25)
                for o in sets[i % len(sets)]:
                    c = bpy.data.objects.new('c', o.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = Matrix.Translation((x + rnd.uniform(-.2, .2), -.74, z + rnd.uniform(-.3, .1))) @ Matrix.Scale(s, 4) @ o.matrix_world
        elif kind in ('spark', 'lamp'):
            big = kind == 'lamp'; o = hidden([ball(.13 if big else .045, (0, 0, 0), mat('sp', '#ffc35a', .3, emit=4 if big else 9), (1, 1, 1.25), seg=16)] + ([cyl(.09, .05, (0, 0, .17), m=gold, seg=16), cyl(.09, .05, (0, 0, -.17), m=gold, seg=16)] if big else []))
            for i in range(count):
                x, z, _ = path((i + .5) / count)
                for q in o:
                    c = bpy.data.objects.new('c', q.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = Matrix.Translation((x + rnd.uniform(-.25, .25), -.78, z - (.32 if big else 0) + rnd.uniform(-.2, .2))) @ q.matrix_world
        elif kind == 'ice':
            o = hidden([cyl(.035, .5, (0, 0, -.25), (math.pi, 0, 0), mat('ice', '#eaf6ff', .08, coat=1, emit=.12), r2=.002, seg=10)])
            for i in range(count):
                x, z, _ = path((i + .5) / count); s = rnd.uniform(.6, 1.5)
                c = bpy.data.objects.new('c', o[0].data); bpy.context.scene.collection.objects.link(c); c.matrix_world = Matrix.Translation((x, -.5, z - .25)) @ Matrix.Scale(s, 4) @ o[0].matrix_world
        elif kind in ('blossom', 'sunflower'):
            sun_ = kind == 'sunflower'; cols = ['#ffc21f', '#ffb000'] if sun_ else rest[0]; r = .34 if sun_ else rest[1]
            heart = mat('heart', '#5a3216' if sun_ else ('#2a1a22' if cols[0] == '#e8261f' else '#f6b820'), .8)
            kinds = []
            for c in cols:
                pm = mat('petal', c, .55, sss=.25); parts = []
                for ring in range(2 if sun_ else 1):
                    fl = flower(pm, heart, heart, 14 if sun_ else 5, r * (1 - .18 * ring), 0.02 + .03 * ring); fl[2].hide_render = True; parts += fl[:2]
                parts[1].scale = (1.7, 1.7, .9) if sun_ else (1, 1, .8); kinds.append(hidden(parts))
            for i in range(count):
                p, n, t = front(1.05 if sun_ else rnd.uniform(.85, 1.1))
                if sun_: x, z, _ = path((i + .5) / count); p = Vector((x + rnd.uniform(-.22, .22), -.72, z + rnd.uniform(-.2, .2))); n = Vector((rnd.uniform(-.3, .3), -1, rnd.uniform(-.2, .3))).normalized()
                aim(rnd.choice(kinds), p, n, rnd.uniform(.75, 1.15), rnd.random() * 6)
        elif kind == 'grapes':
            m = [mat('gr', c, .22, coat=.6, sss=.2) for c in ('#5b2a86', '#7d3f9e')]; o = [hidden([ball(.075, (0, 0, 0), q, seg=16)]) for q in m]
            for i in range(count):
                x, z, _ = path((i + .5) / count)
                for k in range(26):
                    q = k / 26; w = .17 * (1 - q) + .03; a = rnd.random() * 6.283
                    aim(rnd.choice(o), Vector((x + w * math.cos(a), -.66 + w * math.sin(a), z - .05 - .55 * q)), Vector((0, -1, 0)), rnd.uniform(.85, 1.1))
        elif kind == 'pumpkin':
            m = mat('pk', '#ee7a1c', .4, coat=.3, vary=.15); parts = [ball(.17, (.13 * math.cos(6.283 * k / 9), .13 * math.sin(6.283 * k / 9), 0), m, (1, 1, 1.05), seg=20) for k in range(9)] + [cyl(.04, .2, (0, 0, .22), (.2, 0, 0), mat('stm', '#5d6b2a', .8), r2=.025, seg=10)]
            hidden(parts)
            for i in range(count):
                x, z, _ = path((i + .5) / count); s = rnd.uniform(.8, 1.25); R = Matrix.Translation((x + rnd.uniform(-.15, .15), -.74, z)) @ Matrix.Rotation(rnd.uniform(-.4, .4), 4, 'Y') @ Matrix.Rotation(rnd.uniform(.1, .5), 4, 'X') @ Matrix.Scale(s, 4)
                for q in parts:
                    c = bpy.data.objects.new('c', q.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = R @ q.matrix_world
        elif kind in ('nut', 'lemon'):
            if kind == 'nut': parts = [ball(.1, (0, 0, 0), mat('nut', '#a5622a', .3, coat=.4), (1, 1, 1.35), seg=20), ball(.11, (0, 0, -.07), mat('cup', '#5e4526', .9, bump=.8, scale=30), (1, 1, .7), seg=20)]
            else: parts = [ball(.15, (0, 0, 0), mat('lem', '#ffd21f', .35, coat=.3, bump=.12, scale=26), (1, 1, 1.25), seg=24), ball(.05, (0, 0, .18), mat('lem2', '#f2c313', .4), (1, 1, 1.3), seg=12)]
            hidden(parts)
            for _ in range(count): p, n, t = front(1.0); aim(parts, p, n, rnd.uniform(.85, 1.25), rnd.random() * 6)


def garland(name, which):
    reset(120)
    plain = mat('plain', '#f3ece2', .6)
    parts = [wall(plain), band(0, .3, -.12, .25, plain), band(.3, .72, -.05, .1, plain), band(.72, .92, -.14, .1, plain)]
    for o in parts: o.is_shadow_catcher = True
    dress(name, random.Random(7))
    view(); light(which)
    if which == 'night': point((CX, -4, 8), 200, (1, .74, .45), .5).visible_camera = False
    shoot(f'garland-{name}-{which}')


for job in [a for a in ARGS[1:] if a not in ('quick', '')]:
    kind, *rest = job.split('-')
    {'bay': bay, 'pillar': pillar, 'stand': stand, 'garland': garland}[kind](*rest)
