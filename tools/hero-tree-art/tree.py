"""The Hero Tree: one storybook tree with five pairs of boughs, painted asleep once and in bloom once per Hero Class.
blender -b --factory-startup -P tools/hero-tree-art/tree.py -- <outdir> [quick] [only=Sage,asleep]
Then tools/hero-tree-art/pack.py makes the small pictures the app shows. Prints where every skill sits (percent)."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
from kit import *
from nature import foliage, tuft, plant, flower
from mathutils import Vector, Matrix

ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)
W, H = 12.0, 9.0
# height of each pair of boughs above the picture's foot, and how far its skills stand from the trunk
ROWS = [(1.95, 2.35), (3.25, 2.8), (4.55, 2.55), (5.85, 2.2), (7.1, 1.7)]
# the left bough of a pair stands this much higher than the right one, so the tree looks grown
LEAN = (.12, -.14, .16, -.13, .1)
# leaf light, leaf mid, leaf deep, blossom, blossom heart
BLOOM = {
    'Guardian': ('#a9de62', '#4fae4a', '#1f7a43', '#fffbe6', '#ffc83a'),
    'Sage': ('#dba6ff', '#a45cf0', '#6a2fc0', '#ffe3fb', '#ffd257'),
    'Paladin': ('#9cd0ff', '#3f86ee', '#1f4fb8', '#ffffff', '#ffd257'),
    'Artificer': ('#ffd873', '#f29a27', '#c2600f', '#fff4d8', '#e8552d'),
    'Scholar': ('#a5eef5', '#28b1cd', '#0c7494', '#fffdf0', '#ffc83a'),
    'Vanguard': ('#a0f0d3', '#1fb096', '#0b7066', '#fff0c9', '#ff9d3c'),
    'Nomad': ('#b9b4ff', '#6e5ce6', '#3f2fa8', '#ffc9e2', '#ffe27a'),
    'Patron': ('#ffc4d6', '#f2628c', '#c02a5d', '#fff5f8', '#ffd257'),
}
rnd = random.Random(11)


def trunk_at(z):
    """The trunk's middle at a height: a slow, friendly S."""
    return Vector((.34 * math.sin(z * .82 + .5) * min(1, z / 2.4) - .05, .05 * math.cos(z * 1.1), z))


def pads():
    """Every leafy cushion: (centre, radius, row)."""
    out = []
    for i, (z, x) in enumerate(ROWS):
        for s in (-1, 1):
            r = (.84, 1.0, .9, .88, .8)[i] * (1 + .07 * s * (-1) ** i); z = ROWS[i][0] - s * LEAN[i]
            out += [((s * x, .35, z + .02), r, i), ((s * (x + r * .85), .5, z - .16), r * .66, i), ((s * (x - r * .8), .45, z - .02), r * .62, i), ((s * (x + r * .1), .6, z + r * .5), r * .66, i)]
    out += [((0, .3, 7.95), .9, 5), ((-.8, .4, 7.72), .62, 5), ((.82, .4, 7.8), .56, 5), ((.05, .5, 8.36), .5, 5)]
    return out


def back_pads():
    """The shaded leaves behind the trunk that make one crown of it."""
    out = [((s * x, 1.5, z), r, 0) for z, x, r in ((2.35, .95, .8), (3.3, 1.5, 1.0), (4.4, 1.45, 1.05), (5.5, 1.25, 1.0), (6.5, .95, .95), (7.3, .5, .85)) for s in (-1, 1)]
    return out + [((.1, 1.7, z), .95, 0) for z in (2.9, 3.9, 4.9, 5.9, 6.8)]


def wood(asleep):
    a, b = ('#8d84a0', '#655d7c') if asleep else ('#a8713f', '#6a3f20')
    m = bpy.data.materials.new('bark'); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = .8
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (7, 7, .9)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 6
    ramp = nt.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position, e[1].position = .34, .66; e[0].color = (*hexc(b), 1); e[1].color = (*hexc(a), 1)
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .55; bump.inputs['Distance'].default_value = .06
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], nz.inputs['Vector']); nt.links.new(nz.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], p.inputs['Base Color']); nt.links.new(nz.outputs[0], bump.inputs['Height']); nt.links.new(bump.outputs[0], p.inputs['Normal'])
    return m


def build_wood(m, asleep):
    # the trunk is a plait of strands, so it looks grown, not turned
    k = 7
    for j in range(k):
        pts, rad = [], []
        for n in range(22):
            z = .35 + n * (7.95 - .35) / 21; t = n / 21
            a = j / k * 6.283 + z * .55; r = .29 * (1 - t) ** .8 + .03 + .3 * math.exp(-(z - .35) * 1.7)
            c = trunk_at(z); pts.append((c.x + math.cos(a) * r, c.y + math.sin(a) * r * .8, z)); rad.append(1.0 - .78 * t + .35 * math.exp(-(z - .35) * 2))
        tube(pts, .195, m, radii=rad)
    for j in range(9):  # roots
        a = j / 9 * 6.283 + .2; l = rnd.uniform(1.0, 1.6)
        tube([(math.cos(a) * .3, math.sin(a) * .25, .95), (math.cos(a) * .55, math.sin(a) * .5, .62), (math.cos(a) * l * .8, math.sin(a) * l * .7, .5), (math.cos(a + .2) * l * 1.15, math.sin(a + .2) * l, .3)], .17, m, radii=[1.1, 1, .7, .25])
    for i, (z, x) in enumerate(ROWS):
        for s in (-1, 1):
            z = ROWS[i][0] - s * LEAN[i]; c = trunk_at(z - .8); th = (.17, .165, .15, .13, .11)[i]
            tip = (s * (x + .1), .3, z - .12)
            tube([tuple(c), (s * x * .3, .1, z - .6), (s * x * .66, .2, z - .52), (s * (x - .1), .28, z - .34), tip], th, m, radii=[1.5, 1.1, .9, .7, .45])
            for q in range(4):  # twigs
                f = rnd.uniform(.55, 1.05); up = rnd.uniform(.35, .95); o = rnd.uniform(-.55, .75)
                b0 = Vector((s * x * f, .28, z - .42 + .2 * f * f))
                tube([tuple(b0), (b0.x + s * o * .4, .2, b0.z + up * .5), (b0.x + s * o, rnd.uniform(-.1, .5), b0.z + up)], .04, m, radii=[1.2, .8, .25])


def leaves(pad_list, mats, dens, size, keep=1.0, seed=3):
    r2 = random.Random(seed); lots = [([], []) for _ in mats]
    for (c, r, _row) in pad_list:
        for _ in range(int(dens * r * r * keep)):
            u, w = r2.random() * 2 - 1, r2.random() * 6.283; s = math.sqrt(1 - u * u)
            n = Vector((s * math.cos(w), s * math.sin(w), u))
            if n.y > .55: continue  # nobody sees the back
            rr = r * (.84 + .24 * r2.random()); p = Vector(c) + Vector((n.x * rr * 1.08, n.y * rr * .8, n.z * rr * .74))
            nn = (n + Vector((r2.uniform(-.5, .5), r2.uniform(-.5, .5), r2.uniform(-.1, .7)))).normalized()
            t = nn.cross(Vector((r2.random() - .5, r2.random() - .5, r2.random() - .5))).normalized(); b = nn.cross(t); sz = size * r2.uniform(.7, 1.35)
            # light leaves on top, deep ones below
            lit = n.z * .8 - n.x * .25 + r2.uniform(-.45, .45); k = 0 if lit > .38 else 1 if lit > -.3 else 2
            v, f = lots[min(k, len(mats) - 1)]; q = len(v)
            v += [tuple(p - t * sz), tuple(p - t * sz * .2 + b * sz * .5 + nn * .03), tuple(p + t * sz), tuple(p - t * sz * .2 - b * sz * .5 + nn * .03)]; f.append((q, q + 1, q + 2, q + 3))
    for (v, f), m in zip(lots, mats):
        if v: mesh('leaves', v, f, m)


def scene(which):
    global rnd
    rnd = random.Random(11); sc = reset(150); asleep = which == 'asleep'
    sc.view_settings.view_transform = 'Standard'; set_world((.62, .74, 1.0) if not asleep else (.55, .6, .85), .75)
    sun((math.radians(48), math.radians(-28), math.radians(-18)), 3.6 if not asleep else 2.1, (1, .9, .74) if not asleep else (.82, .86, 1), .16)
    area((5, 3, 9), (0, 0, 5), 4, 420, (.8, .86, 1)); area((-2, -9, 3), (0, 0, 4), 7, 260, (1, .92, .84))
    build_wood(wood(asleep), asleep)
    P = pads()
    if asleep:
        ms = [foliage('s' + str(i), a, b) for i, (a, b) in enumerate((('#eef0fb', '#dfe3f4'), ('#cdd3ea', '#dbe0f2'), ('#a9b0d2', '#bcc3e0')))]; core = mat('core', '#a3aacd', .9); shy = [foliage('b0', '#aeb5d6', '#a2a9cd'), foliage('b1', '#979ec4', '#8b92ba')]
    else:
        li, mi, de, bl, he = BLOOM[which]
        ms = [foliage('a', li, mi), foliage('b', mi, li), foliage('c', de, mi)]; core = mat('core', de, .9); shy = [foliage('b0', de, mi), foliage('b1', de, de)]
    for (c, r, _) in P + back_pads(): ball(r * .82, c, core, (1.05, .72, .7), seg=24)
    leaves(P, ms, 1150, .125); leaves(back_pads(), shy, 900, .125, seed=9)
    if not asleep:
        fl = flower(mat('petal', bl, .5, sss=.2), mat('heart', he, .5), mat('stem', de), petals=5, r=.115, h=.02)
        r3 = random.Random(8)
        for (c, r, _) in P:
            for _ in range(int(15 * r)):
                a, u = r3.uniform(0, 6.283), r3.uniform(.1, .98); d = Vector((math.cos(a) * u, -math.sqrt(1 - u * u), math.sin(a) * u))
                pos = Vector(c) + Vector((d.x * r * 1.14, d.y * r * .9, d.z * r * .82)); q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); sz = r3.uniform(.75, 1.35)
                for o in fl:
                    cc = bpy.data.objects.new('fl', o.data); sc.collection.objects.link(cc); cc.matrix_world = Matrix.Translation(pos) @ q @ Matrix.Scale(sz, 4) @ o.matrix_basis
    # the knoll it stands on
    gm = mat('grass', '#7fae4c' if not asleep else '#7d8a92', .95, vary=.3, scale=1.2, bump=.3)
    hill = lathe([(.001, .62), (1.2, .58), (2.4, .42), (3.6, .12), (4.5, -.4), (5.2, -1.2)], gm, seg=96); hill.scale = (1.05, .6, 1)
    tm = [mat('t1', '#94c355' if not asleep else '#929db0', .9), mat('t2', '#5f9a41' if not asleep else '#6f7a90', .9)]
    tufts = [tuft(tm[i % 2], 9, .26, seed=i) for i in range(4)]; r4 = random.Random(4)
    for _ in range(420):
        x, y = r4.uniform(-4.4, 4.4), r4.uniform(-2.2, .8); rr = math.hypot(x / 1.05, y / .6)
        if rr > 4.4: continue
        zz = float(np.interp(rr, [0, 1.2, 2.4, 3.6, 4.5], [.62, .58, .42, .12, -.4])); plant([tufts[r4.randrange(4)]], (x, y, zz - .03), r4.uniform(.6, 1.1), r4.uniform(0, 6.28))
    cam = camera((0, -30, 4.5 + 30 * math.tan(math.radians(4))), ortho=W, size=(1440, 1080), rot=(math.radians(86), 0, 0))
    if which == (ONLY or ['asleep'])[0] or which == 'asleep':
        from bpy_extras.object_utils import world_to_camera_view as wc
        bpy.context.view_layer.update(); at = lambda p: (lambda v: [round(v.x * 100, 1), round((1 - v.y) * 100, 1)])(wc(sc, cam, Vector(p)))
        print('SPOTS', json.dumps([[at((-x, 0, z + LEAN[i])), at((x, 0, z - LEAN[i])), at(tuple(trunk_at(z - .28)))] for i, (z, x) in enumerate(ROWS)] + [at((0, 0, 8.05))]), flush=True)
    shoot('tree-' + which)


for name in ONLY or ['asleep', *BLOOM]:
    scene(name)
