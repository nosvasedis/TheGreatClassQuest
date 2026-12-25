"""The Growth Festival's garden: meadow and hills by day and at dusk, the rose gate, pots, can, petals, bed."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nature import *

PALETTES = {'rose': ('#f9a8d4', '#ec4899'), 'sun': ('#fde068', '#f59e0b'), 'lilac': ('#c4b5fd', '#8b5cf6'), 'peach': ('#fdba74', '#f97316'),
            'sky': ('#a5f3fc', '#06b6d4'), 'poppy': ('#fda4a4', '#ef4444'), 'mint': ('#bbf7d0', '#22c55e'), 'gold': ('#ffe14a', '#eaa308')}


def props_light(power=1.0):
    set_world((.85, .92, 1), .75)
    area((-5, -7, 8), (0, 0, 0), 4, 1000 * power, (1, .94, .82))
    area((6, 1, 6), (0, 0, 0), 3, 480 * power, (.85, .92, 1))
    area((0, -8, -2), (0, 0, 0), 6, 160 * power, (1, .92, .86))


def hills(dusk):
    grass = mat('grass', '#6fbf4b', .9, bump=.35, scale=.5, vary=.2)
    far = mat('far', '#8fcf9a', .95, bump=.2, scale=.15, vary=.12)
    farther = mat('farther', '#a9d6cf', .95, vary=.08, scale=.1)
    path = mat('path', '#e9cf9e', .95, bump=.4, scale=1.2, vary=.14)
    trunk = mat('trunk', '#8a5a34', .9, bump=.5, scale=5, vary=.25)

    def z1(x, y):
        return -.4 + .9 * math.sin(x * .09 + 1.2) * min(1, max(0, (y - 4) / 14)) + .04 * max(0, y - 12) + .0016 * x * x * min(1, max(0, (y - 8) / 20)) + .12 * math.sin(x * .5) * math.cos(y * .4)
    ground(z1, -60, 60, -4, 44, 160, 80, grass)
    ground(lambda x, y: 1.2 + 8.5 * math.exp(-((x + 26) / 20) ** 2) + 7.5 * math.exp(-((x - 30) / 24) ** 2) + 2.6 * math.exp(-((x - 2) / 14) ** 2) - .012 * (y - 58) ** 2, -110, 110, 18, 80, 160, 50, far)
    ground(lambda x, y: 2 + 20 * math.exp(-((x + 60) / 34) ** 2) + 22 * math.exp(-((x - 62) / 36) ** 2) + 8 * math.exp(-((x + 8) / 30) ** 2) - .01 * (y - 120) ** 2, -200, 200, 95, 145, 160, 20, farther)
    # a path winding to the hills
    v, f = [], []
    for i in range(70):
        t = i / 69; y = 1 + 40 * t; x = 3.4 * math.sin(t * 5.2) * (.4 + t) + 1.0; w = 1.15 * (1 - .35 * t)
        for s in (-1, -.4, .4, 1):
            v.append((x + s * w, y, z1(x + s * w, y) + .06 - (.08 if abs(s) == 1 else 0)))
        if i:
            for k in range(3):
                q = (i - 1) * 4 + k; f.append((q, q + 1, q + 5, q + 4))
    mesh('path', v, f, path, True)
    greens = [foliage('g1', '#4fa83c', '#7ccf4e'), foliage('g2', '#3c9150', '#66c46a')]
    pinks = [foliage('p1', '#f29cc3', '#ffd3e6'), foliage('p2', '#f7b3cf', '#fff0f6')]
    lime = [foliage('l1', '#93c83e', '#c6e86a'), foliage('l2', '#7ab93c', '#a9da58')]
    shapes = [(0, 0, 4.2, 1.7), (-1.2, .1, 3.5, 1.2), (1.25, 0, 3.6, 1.25), (.3, -.7, 3.4, 1.2), (.2, .2, 5.3, 1.1)]
    shape2 = [(0, 0, 3.8, 1.5), (-.9, .2, 4.6, 1.1), (.9, -.2, 4.8, 1.15), (0, 0, 5.7, .9)]
    trees = [leaf_blob_tree('ta', shapes, greens, trunk, seed=1), leaf_blob_tree('tb', shape2, lime, trunk, seed=2), leaf_blob_tree('tc', shapes, pinks, trunk, seed=3)]
    for x, y, k, s in [(-12.5, 12, 0, 1.05), (-9.2, 17, 2, .95), (-17, 17, 1, 1.15), (-21, 23, 0, 1.2), (-14.5, 27, 2, 1.0), (13, 12.5, 2, 1.1), (17, 17, 0, 1.15), (10.2, 19, 1, .95), (22, 24, 1, 1.2), (15.5, 28, 0, 1.0), (-5.5, 32, 1, .8), (6.8, 34, 0, .85), (27, 30, 2, 1.1), (-28, 31, 0, 1.2)]:
        plant(trees[k], (x, y, z1(x, y)), s, x)
    rnd = random.Random(5)
    for _ in range(46):
        x, y = rnd.uniform(-70, 75), rnd.uniform(50, 60)
        z = 1.2 + 8.5 * math.exp(-((x + 26) / 20) ** 2) + 7.5 * math.exp(-((x - 30) / 24) ** 2) + 2.6 * math.exp(-((x - 2) / 14) ** 2) - .012 * (y - 58) ** 2
        plant(trees[rnd.choice((0, 0, 1))], (x, y, z - .4), rnd.uniform(.6, .95), x)
    # a little cottage on the far hill
    wall = mat('wall', '#fff1d6', .8, bump=.2, scale=3); roof = mat('roof', '#d2603f', .8, bump=.6, scale=5, vary=.2); win = mat('win', '#ffd27a', .4, emit=6 if dusk else .5)
    cx, cy = -17, 50; cz = 7.4
    box((5, 4, 3.2), (cx, cy, cz + 1.2), m=wall, bevel=.1)
    o = extrude_shape([(-3.3, 0), (0, 2.8), (3.3, 0)], 4.8, roof, .12); o.location = (cx, cy, cz + 2.7)
    box((.8, .8, 1.8), (cx + 1.5, cy, cz + 5), m=wall, bevel=.06)
    for dx in (-1.3, 1.3):
        box((.9, .2, 1), (cx + dx, cy - 2.05, cz + 1.4), m=win, bevel=.04)
    # white fence on both sides
    white = mat('white', '#fffaf0', .55)
    for s in (-1, 1):
        prev = None
        for i in range(17):
            x = s * (5.2 + i * .82); y = 8.2 + .0 * i + .05 * i * i * .35; z = z1(x, y)
            o = extrude_shape([(-.16, 0), (-.16, 1.15), (0, 1.42), (.16, 1.15), (.16, 0)], .07, white, .02); o.location = (x, y, z)
            if prev:
                for h in (.4, .95):
                    tube([(prev[0], prev[1] + .07, prev[2] + h), (x, y + .07, z + h)], .06, white)
            prev = (x, y, z)
    # grass and flowers
    tg = [tuft(foliage('t%d' % i, a, b), 10, .42, i) for i, (a, b) in enumerate([('#58ad3f', '#9ddb58'), ('#4aa04a', '#7fce58')])]
    stem = mat('stem', '#3f9a3a', .8); heart = mat('heart', '#ffcf3d', .6)
    fl = [flower(mat('fp%d' % i, c, .6, sss=.2), heart, stem) for i, c in enumerate(['#ff8fc0', '#fff4f8', '#ffd84d', '#b79bff', '#ff8a6b', '#7fd8ff'])]
    rnd = random.Random(9)
    for i in range(15000):
        y = 2.2 + 26 * rnd.random() ** 1.9; x = rnd.uniform(-1, 1) * (6 + y * .95)
        t = (y - 1) / 40; px = 3.4 * math.sin(t * 5.2) * (.4 + t) + 1.0
        if abs(x - px) < 1.15:
            continue
        s = rnd.uniform(.7, 1.4)
        if i % 13 == 0:
            plant(rnd.choice(fl), (x, y, z1(x, y)), rnd.uniform(.9, 1.5), rnd.random() * 6)
        else:
            plant([rnd.choice(tg)], (x, y, z1(x, y) - .03), s, rnd.random() * 6)
    if dusk:
        set_world((.62, .46, .9), .75)
        sun((math.radians(72), 0, math.radians(118)), 2.6, (1, .55, .42), .1)
        point((cx, cy - 5, cz + 2), 700, (1, .7, .35), .5)
        for x in (-12, -6.5, 6.5, 12):
            point((x, 7.2, z1(x, 7.2) + 1.6), 130, (1, .72, .4), .3)
    else:
        set_world((.66, .84, 1), .85)
        sun((math.radians(46), 0, math.radians(38)), 3.6, (1, .93, .78), .06)
    camera((0, -8, 3.4), fov=62, size=(1920, 1080), rot=(math.pi / 2, 0, 0), shift=(0, (560 - 540) / 1920 + .03))
    sc = bpy.context.scene
    sc.render.use_border = sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 0, 1, 0, 810 / 1080


def bed():
    """The class bed along the bottom: a grassy lip and dark, crumbly soil. Tiles are not needed: it spans the screen."""
    soil = mat('soil', '#7a4826', .95, bump=1.0, scale=3, vary=.35)
    clod = mat('clod', '#8b542d', .95, bump=.8, scale=6, vary=.3)
    def z(x, y): return .5 * math.exp(-((y - .8) / 1.0) ** 2) + .07 * math.sin(x * 2.1 + y) + .05 * math.sin(x * 5.3 + 2 * y)
    ground(z, -17, 17, -6, 4, 500, 90, soil)
    rnd = random.Random(3)
    for _ in range(900):
        x, y = rnd.uniform(-16, 16), rnd.uniform(-2.6, 1.8)
        ball(rnd.uniform(.03, .13), (x, y, z(x, y) + .01), clod, (1, 1, .7), seg=8)
    tg = [tuft(foliage('t%d' % i, a, b), 12, .55, i) for i, (a, b) in enumerate([('#58ad3f', '#9ddb58'), ('#4aa04a', '#7fce58')])]
    for _ in range(5200):
        x = rnd.uniform(-16.5, 16.5); y = rnd.uniform(1.75, 3.0)
        plant([rnd.choice(tg)], (x, y, z(x, y) - .05), rnd.uniform(.7, 1.35), rnd.random() * 6)
    for _ in range(900):
        x = rnd.uniform(-16.5, 16.5); y = rnd.uniform(-2.35, -1.75)
        plant([rnd.choice(tg)], (x, y, z(x, y) - .05), rnd.uniform(.4, .8), rnd.random() * 6)
    set_world((.75, .88, 1), .8)
    sun((math.radians(44), 0, math.radians(35)), 3.4, (1, .93, .8), .08)
    camera((0, -13, 5.4), (0, .15, .1), ortho=30, size=(1920, 250))


def rose(m, s=1.0):
    parts = []
    rnd = random.Random(1)
    for ring_i, (n, r, tilt, w) in enumerate(((3, .07, .25, .16), (5, .15, .55, .2), (6, .25, .95, .24))):
        for i in range(n):
            a = 6.283 * i / n + ring_i * .5
            o = ball(1, (r * math.cos(a), r * math.sin(a), .16 - ring_i * .06), m, (.05, w * .8, w * .8), (0, tilt, a), seg=14)
            parts.append(o)
    for o in parts:
        o.hide_render = True
    bpy.context.view_layer.update()
    return parts


def gate_arch():
    wood = mat('wood', '#fff6e6', .5, bump=.15, scale=4, vary=.07)
    leafs = [foliage('g1', '#4a9f3b', '#86d154'), foliage('g2', '#3a8d4a', '#68c36a')]
    def arc(R, n=40):
        pts = [(-R, 0, -3.4), (-R, 0, -1.5), (-R, 0, .2)]
        pts += [(R * math.cos(math.pi - math.pi * i / n), 0, .4 + R * math.sin(math.pi * i / n)) for i in range(n + 1)]
        return pts + [(R, 0, .2), (R, 0, -1.5), (R, 0, -3.4)]
    for y in (-.35, .35):
        for R in (3.0, 3.55):
            tube([(x, y, z) for x, _, z in arc(R)], .1, wood)
    for i in range(0, 27):
        t = i / 26
        a = math.pi * t
        for y in (-.35, .35):
            tube([(-3.0 * math.cos(a), y, .4 + 3.0 * math.sin(a)), (-3.55 * math.cos(a), y, .4 + 3.55 * math.sin(a))], .05, wood)
    for s in (-1, 1):
        box((.95, 1.1, .3), (s * 3.27, 0, -3.35), m=wood, bevel=.06)
        for k in range(6):
            z = -2.9 + k * .55
            tube([(s * 3.0, -.35, z), (s * 3.55, -.35, z)], .05, wood)
    # climbing leaves and roses
    rnd = random.Random(12)
    path = arc(3.3, 60)
    mats = [mat('r%d' % i, c, .55, sss=.25) for i, c in enumerate(['#ff7fb2', '#ffb1cf', '#ffd95e', '#ff9a76', '#fff2f4'])]
    roses = [rose(m) for m in mats]
    from mathutils import Matrix, Vector, Euler
    dense = []
    for i in range(len(path) - 1):
        a, b = path[i], path[i + 1]
        L = math.dist(a, b)
        for _ in range(int(L * 26) + 1):
            t = rnd.random(); dense.append((a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t))
    blobs = []
    for x, z in dense:
        w = .3 + .22 * math.sin(x * 2.3 + z * 1.7) + (.18 if z > 1.5 else 0)
        blobs.append((x + rnd.gauss(0, .17), rnd.uniform(-.35, .35), z + rnd.gauss(0, .17), max(.16, w)))
    v, f = [[], []], [[], []]
    for bx, by, bz, br in blobs:
        for _ in range(26):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
            p = Vector((bx, by - .12, bz)) + d * br * rnd.uniform(.6, 1.05)
            t = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).cross(d + Vector((0, -.8, .4))).normalized(); b2 = t.cross(d).normalized(); sz = rnd.uniform(.09, .17)
            k = rnd.random() < .5; q = len(v[k])
            v[k] += [p - t * sz, p + b2 * sz * .55, p + t * sz, p - b2 * sz * .55]; f[k].append((q, q + 1, q + 2, q + 3))
    for k in (0, 1):
        mesh('ivy%d' % k, v[k], f[k], leafs[k])
    placed = []
    for _ in range(900):
        x, z = rnd.choice(dense); x += rnd.gauss(0, .2); z += rnd.gauss(0, .2)
        s = rnd.uniform(.75, 1.45) * (1.15 if z > 1.2 else .85)
        if z < -2.9 or any((x - a) ** 2 + (z - b) ** 2 < (.24 * (s + c)) ** 2 for a, b, c in placed):
            continue
        placed.append((x, z, s))
        M = Matrix.Translation((x, -.62 - rnd.random() * .15, z)) @ Euler((math.pi / 2 + rnd.uniform(-.4, .4), 0, rnd.uniform(-.4, .4))).to_matrix().to_4x4() @ Matrix.Rotation(rnd.random() * 6, 4, 'Z') @ Matrix.Scale(s, 4)
        for o in rnd.choice(roses):
            c = bpy.data.objects.new('r', o.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = M @ o.matrix_world
        if len(placed) > 74:
            break
    props_light(1.2)
    camera((0, -20, 1.6), (0, 0, .4), ortho=9.9, size=(900, 800))


def gate_door():
    white = mat('white', '#fffaf0', .5, bump=.1, scale=4, vary=.05); g = mat('hinge', '#e8a92e', .3, .9)
    for i in range(6):
        x = -1.2 + i * .48; h = 2.5 + .75 * math.sin((i + 1) / 6 * math.pi / 2)
        extrude_shape([(-.17, -1.6), (-.17, h - 1.85), (0, h - 1.55), (.17, h - 1.85), (.17, -1.6)], .1, white, .03, (x, -.1, 0))
    for z in (-1.0, .35):
        box((2.75, .1, .2), (0, .02, z), m=white, bevel=.03)
        box((.6, .06, .1), (-1.05, -.2, z), m=g, bevel=.03)
    ball(.12, (1.15, -.28, -.3), g)
    props_light(.75)
    camera((0, -20, 0), (0, 0, .05), ortho=3.85, size=(270, 360))


def petal(name):
    a, b = PALETTES[name]
    m = mat('petal', a, .5, sss=.3)
    nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); mp = nt.nodes.new('ShaderNodeMapRange'); r = nt.nodes.new('ShaderNodeValToRGB')
    mp.inputs['From Min'].default_value = 0; mp.inputs['From Max'].default_value = 2.0
    nt.links.new(tc.outputs['Object'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], mp.inputs[0]); nt.links.new(mp.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
    e = r.color_ramp.elements; e[0].color = (*hexc(b), 1); e[0].position = .12; e[1].color = (*[min(1, c * 1.0) for c in hexc(a)], 1); e[1].position = .62
    x = e.new(.95); x.color = (*[c * .68 + .32 for c in hexc(a)], 1)
    v, f = [], []
    n, k = 26, 12
    for i in range(n + 1):
        t = i / n
        w = .62 * (math.sin(math.pi * min(1, t * .93 + .07) ** 1.35) ** .62) if t < 1 else 0
        w = max(w, .17 * (1 - t))
        for j in range(k + 1):
            u = j / k * 2 - 1
            z = 2 * t - (.1 * (1 - abs(u)) ** 2 * t ** 6)
            y = .34 * u * u * w - .55 * math.sin(t * 2.4) * .45 + .035 * math.sin(u * 9) * t
            v.append((u * w, y, z))
    for i in range(n):
        for j in range(k):
            q = i * (k + 1) + j; f.append((q, q + 1, q + k + 2, q + k + 1))
    o = mesh('petal', v, f, m, True); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .05; finish(o, sub=1)
    props_light(.82)
    camera((0, -20, 1), (0, 0, 1), ortho=2.1, size=(100, 160))


def pot(gold):
    clay = mat('clay', '#f0b429' if gold else '#d9713f', .28 if gold else .75, .85 if gold else 0, bump=.12, scale=5, vary=0 if gold else .16)
    soil = mat('soil', '#5f3518', .95, bump=1, scale=6, vary=.3)
    lathe([(0, -1.4), (1.05, -1.4), (1.15, -1.32), (1.5, .5), (1.72, .5), (1.8, .58), (1.82, 1.1), (1.75, 1.2), (1.6, 1.2), (1.55, .9)], clay)
    for i in range(18):
        a = 6.283 * i / 18
        ball(.1, (1.36 * math.cos(a), 1.36 * math.sin(a), -.35), clay, seg=14)
    ball(1.56, (0, 0, .92), soil, (1, 1, .22))
    props_light()
    camera((0, -20, 4.4), (0, 0, -.1), ortho=3.9, size=(260, 240))


def can():
    tin = mat('tin', '#58b7e8', .3, .35, coat=.6, bump=.04, scale=3); g = mat('brass', '#f0ae2f', .28, .9)
    lathe([(0, -1.2), (1.2, -1.2), (1.28, -1.1), (1.22, -.9), (1.1, .9), (1.12, 1.0), (1.0, 1.05), (.95, .8)], tin)
    torus(1.25, .07, (0, 0, -1.02), m=g); torus(1.1, .07, (0, 0, .98), m=g)
    tube([(1.0, 0, -.6), (1.6, 0, -.35), (2.2, 0, .5), (2.75, 0, 1.15)], .2, tin, radii=[1.3, 1.1, .85, .7])
    cyl(.2, .5, (2.95, 0, 1.38), (0, math.radians(42), 0), tin, .48, 40); cyl(.5, .1, (3.14, 0, 1.6), (0, math.radians(42), 0), g, .5, 40)
    tube([(-.85, 0, 1.0), (-.9, 0, 1.9), (0, 0, 2.3), (.9, 0, 1.9), (.85, 0, 1.0)], .11, g)
    tube([(-1.15, 0, .6), (-2.0, 0, .75), (-2.1, 0, -.2), (-1.2, 0, -.75)], .11, g)
    fl = mat('fl', '#fff3f7', .5); hh = mat('hh', '#ffcf3d', .5)
    for x, z, s in ((-.35, -.1, 1), (.45, .25, .7), (.35, -.55, .6)):
        y = -math.sqrt(max(0, 1.17 ** 2 - x * x)) - .03
        for i in range(6):
            a = 6.283 * i / 6; ball(.15 * s, (x + .2 * s * math.cos(a), y, z + .2 * s * math.sin(a)), fl, (1, .3, 1), seg=16)
        ball(.12 * s, (x, y - .05, z), hh, (1, .5, 1), seg=16)
    props_light()
    camera((0, -20, 4), (.55, 0, .5), ortho=6.1, size=(460, 330))


def mound():
    soil = mat('soil', '#7a4826', .95, bump=1.0, scale=3, vary=.35); clod = mat('clod', '#8b542d', .95, bump=.8, scale=6, vary=.3)
    ball(3, (0, 0, -1), soil, (1, .7, .55), seg=96)
    rnd = random.Random(8)
    for _ in range(170):
        a = rnd.random() * 6.283; r = 2.9 * rnd.random() ** .5; x, y = r * math.cos(a), .7 * r * math.sin(a); z = -1 + 1.65 * math.sqrt(max(0, 1 - (r / 3) ** 2))
        ball(rnd.uniform(.05, .16), (x, y, z), clod, (1, 1, .7), seg=10)
    tg = [tuft(foliage('t', '#58ad3f', '#9ddb58'), 12, .6, 1)]
    for _ in range(260):
        a = rnd.uniform(math.pi, 6.283) if rnd.random() < .75 else rnd.random() * math.pi; plant(tg, (3.0 * math.cos(a), 2.0 * math.sin(a), -1.0 + rnd.uniform(0, .1)), rnd.uniform(.6, 1.1), rnd.random() * 6)
    props_light()
    camera((0, -20, 5), (0, 0, -.4), ortho=6.7, size=(420, 160))


def leafpic():
    m = foliage('leaf', '#4fae3e', '#4fae3e')
    v, f = [], []
    n, k = 26, 10
    for i in range(n + 1):
        t = i / n; w = .5 * math.sin(math.pi * t ** .85) if 0 < t < 1 else 0
        for j in range(k + 1):
            u = j / k * 2 - 1; v.append((2 * t, .3 * abs(u) * w - .25 * math.sin(math.pi * t) + .02 * math.sin(abs(u) * 6 + t * 24), u * w + .32 * math.sin(math.pi * t * .8)))
    for i in range(n):
        for j in range(k):
            q = i * (k + 1) + j; f.append((q, q + 1, q + k + 2, q + k + 1))
    o = mesh('leaf', v, f, m, True); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .03; finish(o, sub=1)
    props_light(.9)
    camera((1, -20, .3), (1, 0, .3), ortho=2.15, size=(180, 116))


CAST = {'hills-day': lambda: hills(False), 'hills-dusk': lambda: hills(True), 'bed': bed, 'arch': gate_arch, 'door': gate_door,
        'pot': lambda: pot(False), 'pot-gold': lambda: pot(True), 'can': can, 'mound': mound, 'leaf': leafpic}
for k in PALETTES:
    CAST['petal-' + k] = (lambda k=k: petal(k))
for n in ([a for a in ARGS[1:] if a != 'quick'] or list(CAST)):
    reset(128)
    CAST[n]()
    shoot('garden-' + n)
