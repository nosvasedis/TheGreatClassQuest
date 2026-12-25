"""Ceremony props: medals, crown, laurels, shields, swords, wax seal, fire bowl, podium steps, lantern."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

METALS = {'gold': ('#f3a521', 0.24), 'silver': ('#cfd6e2', 0.2), 'bronze': ('#c47a3f', 0.26), 'steel': ('#8f97cf', 0.28), 'mystery': ('#9a7fd6', 0.3)}


def metal(name, rough=None):
    c, r = METALS[name]
    return mat(name, c, rough or r, 0.92, bump=0.05, scale=5)


def frame(size, ortho, elev=0, shift=(0, 0), power=1.0, world=0.55):
    set_world((0.72, 0.74, 0.95), world)
    e = math.radians(elev)
    camera((0, -20 * math.cos(e), 20 * math.sin(e)), (0, 0, 0), ortho=ortho, size=size, shift=shift)
    studio(1.0, power=power)
    # big soft cards for the metal to mirror
    card = mat('card', (1, .93, .8), emit=2.2)
    for loc, s in (((-7, -6, 5), (3, .1, 5)), ((8, -5, 2), (1.2, .1, 6))):
        o = box(s, loc, (0, 0, math.atan2(loc[0], -loc[1])), card, 0)
        o.visible_camera = False


def leaf(m, L=1.0, W=0.34):
    """A cupped leaf along +x."""
    v, f = [], []
    n = 14
    for i in range(n + 1):
        t = i / n
        w = W * math.sin(math.pi * t ** 0.8) ** 0.9 if 0 < t < 1 else 0
        for s in (-1, -0.5, 0, 0.5, 1):
            v.append((t * L, s * w, 0.22 * abs(s) * w + 0.10 * math.sin(math.pi * t) - (0.03 if s == 0 else 0)))
    for i in range(n):
        for k in range(4):
            q = i * 5 + k
            f.append((q, q + 5, q + 6, q + 1))
    o = mesh('leaf', v, f, m, True)
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.05
    finish(o, sub=1)
    return o


def laurel(name):
    m = metal(name, 0.3)
    for side in (-1, 1):
        stem = []
        for i in range(16):
            a = math.radians(-82 + 148 * i / 15)
            stem.append((side * 2.35 * math.cos(a), 0, 2.35 * math.sin(a)))
        tube(stem, 0.055, m)
        for i in range(11):
            a = math.radians(-74 + 140 * i / 10)
            for k, out in enumerate((1, -1)):
                x, z = 2.35 * math.cos(a), 2.35 * math.sin(a)
                L = (0.98 - 0.028 * i) * (1 if out > 0 else 0.86)
                o = leaf(m, L, 0.24)
                ang = a + math.pi / 2 - out * math.radians(38)
                dx, dz = side * math.cos(ang), math.sin(ang)
                from mathutils import Matrix, Vector
                X = Vector((dx, -0.16, dz)).normalized()
                N = Vector((0, -1, 0))
                Y = N.cross(X).normalized(); Z = X.cross(Y)
                o.matrix_world = Matrix((( X.x, Y.x, Z.x, side * x), (X.y, Y.y, Z.y, -0.05 * k), (X.z, Y.z, Z.z, z), (0, 0, 0, 1)))
        ball(0.13, (side * 0.12, -0.1, -2.36), m)


def shield(name):
    m = metal(name)
    enamel = mat('enamel', '#2a1a5c', 0.28, 0.1, coat=0.8, bump=0.03, scale=3, vary=0.2)

    def outline(s):
        pts = [(0, 1.92), (0.5, 1.72), (1.1, 1.52), (1.6, 1.42)]
        right = pts + [(1.6, 0.1)]
        for i in range(1, 13):
            t = i / 12
            right.append((1.6 * math.cos(t * math.pi / 2) ** 0.85, 0.1 - 2.02 * math.sin(t * math.pi / 2) ** 1.08))
        full = right + [(-x, y) for x, y in reversed(right[1:-1])]
        return [(x * s, y * s) for x, y in full]
    extrude_shape(outline(1.0), 0.24, m, 0.09, (0, 0, 0))
    extrude_shape(outline(0.8), 0.2, enamel, 0.05, (0, -0.13, 0))
    o = tube([(x, -0.27, y) for x, y in outline(0.84)], 0.06, m, cyclic=True)
    for x, z in ((0, 1.72), (1.42, 1.25), (-1.42, 1.25), (0, -1.72), (1.4, 0), (-1.4, 0)):
        ball(0.1, (x, -0.26, z), m)


def crown():
    g = metal('gold')
    velvet = mat('velvet', '#8f1431', 0.8, bump=0.1, scale=9, vary=0.2)
    lathe([(1.5, -0.95), (1.68, -0.95), (1.74, -0.85), (1.7, -0.72), (1.64, -0.66), (1.66, -0.42), (1.74, -0.34), (1.76, -0.24), (1.68, -0.16), (1.52, -0.16)], g)
    ball(1.46, (0, 0, -0.05), velvet, (1, 1, 0.62))
    N = 8
    for i in range(N):
        a = 2 * math.pi * i / N - math.pi / 2
        big = i % 2 == 0
        h = 1.55 if big else 1.0
        w = 0.55
        pts = [(-w, 0), (-w * .55, h * .45), (-w * .3, h * .8), (0, h), (w * .3, h * .8), (w * .55, h * .45), (w, 0)]
        o = extrude_shape(pts, 0.06, g, 0.04)
        o.location = (1.62 * math.cos(a), 1.62 * math.sin(a), -0.26)
        o.rotation_euler = (math.pi / 2 + 0.16, 0, a + math.pi / 2)
        r = 1.62 + (h + .1) * 0.16
        ball(0.17 if big else 0.13, (r * math.cos(a), r * math.sin(a), h - 0.14), g)
        gem = mat('gem', ['#d11f3a', '#1f7ae0', '#12a56b', '#1f7ae0'][i % 4], 0.06, coat=1, emit=0.25)
        ball(0.15 if big else 0.11, (1.72 * math.cos(a), 1.72 * math.sin(a), -0.54), gem, (1, 1, 1.1))
        if big:
            ball(0.13, (1.74 * math.cos(a), 1.74 * math.sin(a), 0.3), gem)


def coin(name):
    g = metal(name)
    lathe([(0, 0.12), (1.35, 0.12), (1.42, 0.16), (1.5, 0.26), (1.72, 0.28), (1.82, 0.2), (1.85, 0), (1.82, -0.2), (0, -0.2)], g)
    for i in range(36):
        a = 2 * math.pi * i / 36
        ball(0.055, (1.6 * math.cos(a), 1.6 * math.sin(a), 0.28), g, seg=12)
    for side in (-1, 1):
        for i in range(7):
            a = math.radians(-70 + 130 * i / 6)
            o = leaf(g, 0.5, 0.12)
            o.location = (side * 1.13 * math.cos(a), 1.13 * math.sin(a), 0.17)
            o.rotation_euler = (0, 0, a + math.pi / 2 - .3 if side > 0 else math.pi - (a + math.pi / 2 - .3))
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        if o.type in ('MESH', 'CURVE') and not o.parent and o.name != 'Cube':
            from mathutils import Matrix
            o.matrix_world = Matrix.Rotation(math.pi / 2, 4, 'X') @ o.matrix_world


def swords():
    steel = mat('steelb', '#dfe6f2', 0.16, 0.95)
    g = metal('gold')
    grip = mat('grip', '#6b2230', 0.6, bump=0.6, scale=12)
    for s in (-1, 1):
        parts = []
        v = [(-.2, 0, 0), (0, -.09, 0), (.2, 0, 0), (0, .09, 0), (-.17, 0, 3.1), (0, -.07, 3.1), (.17, 0, 3.1), (0, .07, 3.1), (0, 0, 3.55)]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]
        parts.append(mesh('blade', v, f, steel))
        parts.append(tube([(-.72, 0, .12), (-.4, -.02, -.06), (0, -.03, -.08), (.4, -.02, -.06), (.72, 0, .12)], .1, g))
        parts += [ball(.14, (-.74, 0, .14), g), ball(.14, (.74, 0, .14), g), ball(.17, (0, -.06, -.06), mat('ruby', '#d11f3a', .08, coat=1, emit=.25))]
        parts.append(cyl(.1, .85, (0, 0, -.52), m=grip, seg=24))
        parts.append(ball(.19, (0, 0, -1.02), g))
        from mathutils import Matrix
        M = Matrix.Translation((0, -.14 if s > 0 else .14, 0)) @ Matrix.Rotation(s * math.radians(40), 4, 'Y') @ Matrix.Translation((0, 0, -1.25))
        bpy.context.view_layer.update()
        for o in parts:
            o.matrix_world = M @ o.matrix_world


def seal():
    wax = mat('wax', '#b3141f', 0.32, sss=0.15, coat=0.5, bump=0.12, scale=2.2, vary=0.12)
    random.seed(4)
    k = [random.uniform(-1, 1) for _ in range(12)]
    rad = lambda a: 1.75 + 0.09 * math.sin(3 * a + k[0]) + 0.07 * math.sin(5 * a + k[1] * 3) + 0.05 * math.sin(8 * a + k[2] * 3)
    v, f = [(0, 0.02, 0)], []
    prof = [(0.35, .0), (0.62, 0.0), (0.7, 0.06), (0.735, .2), (0.8, .27), (0.9, .24), (0.97, .12), (1, -.05), (.97, -.2)]
    n, seg = len(prof), 120
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, h in prof:
            R = rad(a) * r if r > .7 else 1.75 * r
            v.append((R * math.cos(a), -h, R * math.sin(a)))
    for i in range(seg):
        j = (i + 1) % seg
        f.append((0, 1 + i * n, 1 + j * n))
        for q in range(n - 1):
            f.append((1 + i * n + q, 1 + i * n + q + 1, 1 + j * n + q + 1, 1 + j * n + q))
    o = finish(mesh('seal', v, f, wax, True), sub=1)
    # pressed star ring and question mark
    for i in range(16):
        a = 2 * math.pi * i / 16
        ball(.05, (1.08 * math.cos(a), -.03, 1.08 * math.sin(a)), wax, seg=14)
    cu = bpy.data.curves.new('q', 'FONT'); cu.body = '?'; cu.size = 1.9; cu.extrude = .05; cu.bevel_depth = .045; cu.bevel_resolution = 4
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    try:
        cu.font = bpy.data.fonts.load('C:/Windows/Fonts/georgiab.ttf')
    except Exception:
        pass
    q = bpy.data.objects.new('q', cu); bpy.context.scene.collection.objects.link(q)
    cu.materials.append(mat('waxgold', '#f0b544', .3, .6, coat=.4))
    q.rotation_euler = (math.pi / 2, 0, 0); q.location = (0, -.05, .04)


def bowl():
    iron = mat('iron', '#6d5a5c', 0.42, 0.75, bump=0.25, scale=5, vary=0.25)
    g = metal('gold', 0.32)
    coal = mat('coal', '#ff5a14', .9, emit=.9, bump=1, scale=7)
    lathe([(0, 1.0), (.5, 1.02), (1.0, 1.2), (1.45, 1.6), (1.72, 2.1), (1.86, 2.16), (1.86, 2.3), (1.62, 2.3), (1.45, 1.95)], iron)
    torus(1.8, .1, (0, 0, 2.28), m=g)
    torus(1.02, .08, (0, 0, 1.2), m=g)
    random.seed(3)
    for i in range(26):
        a = random.random() * 6.28; r = 1.25 * random.random() ** .5
        ball(random.uniform(.2, .32), (r * math.cos(a), r * math.sin(a), 2.08 + .18 * (1 - r)), coal, seg=10)
    for i in range(10):
        a = 2 * math.pi * i / 10 - math.pi / 2
        ball(.12, (1.42 * math.cos(a), 1.42 * math.sin(a), 1.66), g, seg=16)
    lathe([(.24, 1.02), (.34, .8), (.22, .55), (.19, -1.6), (.3, -1.9), (.24, -2.0)], iron)
    torus(.25, .07, (0, 0, .55), m=g); torus(.27, .07, (0, 0, -1.6), m=g)
    ball(.36, (0, 0, .75), g, (1, 1, .8))
    for i in range(3):
        a = 2 * math.pi * i / 3 - math.pi / 2 + .5
        c, s = math.cos(a), math.sin(a)
        tube([(.15 * c, .15 * s, -1.75), (.6 * c, .6 * s, -1.85), (.95 * c, .95 * s, -2.35), (1.25 * c, 1.25 * s, -2.62), (1.5 * c, 1.5 * s, -2.55)], .13, iron)
        ball(.17, (1.5 * c, 1.5 * s, -2.5), g)
    point((0, 0, 3.3), 260, (1, .72, .42), .7)
    point((0, -2.6, 3.0), 90, (1, .72, .42), .7)


def step(name, h):
    """Marble podium block, 6 wide, h high; metal top edge, a sunk front panel."""
    tint = {'gold': '#f3dfb6', 'silver': '#dfe3ee', 'bronze': '#ecd3bd'}[name]
    marble = mat('marble', tint, 0.35, bump=.04, scale=.8, vary=.13, coat=.3)
    g = metal(name)
    box((5.9, 2.6, h), (0, 0, 0), m=marble, bevel=.08)
    box((6.2, 2.9, .2), (0, 0, h / 2), m=g, bevel=.08)
    box((6.1, 2.8, .16), (0, 0, -h / 2 + .1), m=g, bevel=.06)
    pw, ph = 5.1, h - .95
    if ph > .5:
        z = -.03
        tube([(-pw / 2, -1.33, z - ph / 2), (-pw / 2, -1.33, z + ph / 2)], .045, g)
        tube([(pw / 2, -1.33, z - ph / 2), (pw / 2, -1.33, z + ph / 2)], .045, g)
        tube([(-pw / 2, -1.33, z + ph / 2), (pw / 2, -1.33, z + ph / 2)], .045, g)
        tube([(-pw / 2, -1.33, z - ph / 2), (pw / 2, -1.33, z - ph / 2)], .045, g)
        for x in (-1, 1):
            for y in (-1, 1):
                ball(.1, (x * pw / 2, -1.34, z + y * ph / 2), g, seg=20)


def lantern():
    """A paper festival lantern."""
    paper = mat('paper', '#e8701f', .8, emit=.55, vary=.12, scale=3)
    nt = paper.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (1, .55, .12, 1); r.color_ramp.elements[1].color = (.7, .09, .02, 1)
    nt.links.new(lw.outputs['Facing'], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Emission Color'])
    prof = []
    for i in range(61):
        t = i / 60; z = -1.35 + 2.7 * t
        R = .72 + .78 * math.sin(math.pi * t) ** .7
        prof.append((R + .045 * math.cos(t * 9 * 2 * math.pi), z))
    lathe(prof, paper)
    g = metal('gold', .3)
    lathe([(0, 1.62), (.45, 1.6), (.8, 1.42), (.8, 1.3), (.6, 1.3)], g); lathe([(.6, -1.3), (.8, -1.32), (.8, -1.44), (.4, -1.6), (0, -1.6)], g)
    torus(.2, .05, (0, 0, 1.8), (math.pi / 2, 0, 0), g)
    tube([(0, 0, -1.6), (0, 0, -2.0)], .04, g)
    ball(.14, (0, 0, -1.95), mat('bead', '#c81e3a', .3, coat=1))
    for i in range(7):
        x = (i - 3) * .045
        tube([(x * .4, 0, -2.05), (x, 0, -2.6)], .03, mat('silk', '#c81e3a', .7))


CAST = {
    'laurel-gold': (lambda: laurel('gold'), (400, 400), 6.0, 0, (0, 0)),
    'laurel-silver': (lambda: laurel('silver'), (400, 400), 6.0, 0, (0, 0)),
    'crown': (crown, (360, 270), 4.6, 14, (0, .06)),
    'swords': (swords, (460, 420), 4.7, 0, (0, 0)),
    'seal': (seal, (320, 320), 4.0, 0, (0, 0)),
    'bowl': (bowl, (300, 420), 5.75, 11, (0, -.02)),
    'step-1': (lambda: step('gold', 2.75), (720, 380), 6.36, 9, (0, 0)),
    'step-2': (lambda: step('silver', 1.75), (720, 268), 6.36, 9, (0, 0)),
    'step-3': (lambda: step('bronze', 1.2), (720, 206), 6.36, 9, (0, 0)),
    'lantern': (lantern, (170, 240), 5.0, 4, (0, -.05)),
}
for k in METALS:
    CAST['shield-' + k] = ((lambda k=k: shield(k)), (280, 314), 4.45, 0, (0, 0))
for k in ('gold', 'silver', 'bronze'):
    CAST['coin-' + k] = ((lambda k=k: coin(k)), (200, 200), 3.8, 0, (0, 0))

names = [a for a in ARGS[1:] if a != 'quick'] or list(CAST)
for n in names:
    fn, size, ortho, elev, shift = CAST[n]
    reset(128)
    fn()
    frame(size, ortho, elev, shift)
    shoot('prop-' + n)
