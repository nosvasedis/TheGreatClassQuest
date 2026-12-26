"""The carnival square: one corner per class (house, stall and lanterns), grey until the class wins its colours back,
and in the middle the carousel that turns again when enough corners shine.
blender -b --factory-startup -P tools/rescue-art/square.py -- <outdir> [quick] [won] [grey]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from organic import *
R0 = random.Random(11)
WON, GREY = 'won' in ARGS, 'grey' in ARGS
LIVE = True   # does the thing being built have its colours?
CACHE = {}


def ashen(c):
    r, g, b = hexc(c); y = .3 * r + .55 * g + .15 * b; y = .055 + y * .42; return (y * .93, y * .95, y * 1.16)


def M(c, rough=.75, **k):
    key = (c, rough, LIVE, *sorted(k.items()))
    if key not in CACHE:
        if not LIVE: k = {**k, 'emit': 0, 'metal': 0}
        CACHE[key] = mat('m%d' % len(CACHE), c if LIVE else ashen(c), rough if LIVE else .92, **k)
    return CACHE[key]


def rot(o, a, at):
    e, _ = o; e.rotation_euler = (0, 0, a); e.location = at; return e


def arch(w, h, n=12): return [(-w, 0), (-w, h)] + [(w * math.cos(math.pi - math.pi * i / n), h + w * math.sin(math.pi * i / n)) for i in range(1, n)] + [(w, h), (w, 0)]


def window(x, y, z, w=.34, h=.5, box_=True):
    lit = M('#ffb84a', .4, emit=1.25); o = extrude_shape(arch(w, h), .06, lit, 0); o.location = (x, y, z)
    fr = M('#6b4128', .7); tube([(a, 0, b) for a, b in arch(w * 1.08, h)], .045, fr, True).location = (x, y - .05, z)
    tube([(0, 0, 0), (0, 0, h + w)], .022, fr).location = (x, y - .05, z); tube([(-w, 0, h * .7), (w, 0, h * .7)], .022, fr).location = (x, y - .05, z)
    if box_:
        box((w * 2.5, .2, .16), (x, y - .14, z - .1), m=M('#8a5532'), bevel=.03)
        for i in range(7): ball(.075, (x + (i - 3) * w * .37, y - .17 + R0.uniform(-.05, .05), z + .04 + R0.uniform(0, .05)), M(('#ff5d8f', '#ffd24a', '#ff8a3c', '#c084fc')[i % 4]), seg=10)


def house(w, d, h, wall, roof, seed):
    """Half-timbered, front at y = 0 looking to -y."""
    r = random.Random(seed); wm = M(wall, .85, bump=.35, scale=3, vary=.08); bm = M('#5e3823', .75, bump=.4, scale=6, vary=.2); st = M('#b7a596', .9, bump=.6, scale=3, vary=.2)
    box((w, d, h), (0, d / 2, h / 2), m=wm, bevel=.05); box((w + .16, d + .16, .5), (0, d / 2, .25), m=st, bevel=.08)
    mid = h * .5; box((w + .2, d + .2, .16), (0, d / 2, mid), m=bm, bevel=.03); box((w + .14, d + .14, .14), (0, d / 2, h), m=bm, bevel=.03)
    for x in (-w / 2, w / 2): box((.17, .17, h), (x, 0, h / 2), m=bm, bevel=.03); box((.17, .17, h), (x, d, h / 2), m=bm, bevel=.03)
    for s in (-1, 1):
        a = math.atan2(h - mid, w * .24); L = math.hypot(h - mid, w * .24); box((L * .96, .1, .12), (s * w * .37, -.03, (h + mid) / 2), (0, -s * a if s < 0 else a - math.pi, 0), bm, .02)
    H = w * .62; o = .32
    # roof: rows of round tiles on two slopes, the gable to the front
    tiles(w / 2 + o, H + .2, -o, d + o, h - .16, roof)
    g = mesh('gable', [(-w / 2, .02, h), (w / 2, .02, h), (0, .02, h + H)], [(0, 1, 2)], wm); 
    for s in (-1, 1):
        L = math.hypot(w / 2 + .3, H + .2); box((L, .14, .2), (s * (w / 4 + .12), -.3, h + H / 2 - .02), (0, s * math.atan2(H + .2, w / 2 + .3), 0), bm, .04)
    box((.13, .1, H * .8), (0, -.03, h + H * .42), m=bm, bevel=.02); box((w * .5, .1, .13), (0, -.03, h + H * .4), m=bm, bevel=.02)
    window(-w * .22, -.05, mid + .5, .27, .42); window(w * .22, -.05, mid + .5, .27, .42)
    c = r.choice((-1, 1)); box((.42, .42, 1.3), (c * w * .3, d * .6, h + H * .75), m=M('#b5654a', .9, bump=.5, scale=5, vary=.2), bevel=.05); box((.54, .54, .14), (c * w * .3, d * .6, h + H * .75 + .65), m=st, bevel=.04)
    dr = extrude_shape(arch(.36, .95), .1, M('#7a4526', .7, bump=.3), .02); dr.location = (-w * .27, -.08, .1); ball(.045, (-w * .27 + .22, -.2, .72), M('#f3b23a', .25, metal=1), seg=14)
    window(w * .3, -.1, .8, .24, .34, False)


def tiles(hw, H, y0, y1, z, c):
    cols = [M(c, .7, bump=.3, scale=5, vary=.12), M(tint(c, 1.18), .7, bump=.3, scale=5, vary=.12), M(tint(c, .82), .7, bump=.3, scale=5, vary=.12)]
    L = math.hypot(hw, H); rows = int(L / .27); ny = int((y1 - y0) / .3); me = {}
    for s in (-1, 1):
        d = V((-s * hw, 0, H)) / L; n = V((s * H, 0, hw)) / L
        for j in range(rows + 1):
            for i in range(ny + 1):
                k = R0.choice((0, 0, 1, 2)); v, f = me.setdefault(k, ([], [])); b = len(v); o = V((s * hw, y0 + (i + (j % 2) * .5) * .3, z)) + d * (j * .27)
                e = [(-.145, .36), (-.145, .06), (-.1, 0), (0, -.03), (.1, 0), (.145, .06), (.145, .36)]
                for t in (.075, .0):
                    for a, q in e: v.append(tuple(o + V((0, a, 0)) + d * (q - .04) + n * (t - q * .12 + .03)))
                m = len(e); f.append(tuple(range(b, b + m))); f += [(b + q, b + m + q, b + m + (q + 1) % m, b + (q + 1) % m) for q in range(m)]
        box((.12, y1 - y0, .06), (0, 0, -50), m=cols[0])
        q = [V((s * hw, y0, z - .05)), V((s * hw, y1, z - .05)), V((0, y1, z + H - .05)), V((0, y0, z + H - .05))]; mesh('under', [tuple(p) for p in q], [(0, 1, 2, 3)], cols[2])
    for k, (v, f) in me.items(): mesh('tiles', v, f, cols[k])
    cyl(.09, y1 - y0 + .1, (0, (y0 + y1) / 2, z + H + .03), (math.pi / 2, 0, 0), cols[2], seg=16)


def tint(c, k): return '#' + ''.join('%02x' % max(0, min(255, int(int(c[i:i + 2], 16) * k))) for i in (1, 3, 5))


def stall(c, goods):
    """A striped carnival stall, front to -y."""
    wd = M('#9a6238', .8, bump=.4, scale=7, vary=.2); W, D = 1.15, .62
    for x in (-W, W):
        for y in (-D, D): cyl(.055, 2.0 + (.3 if y > 0 else 0), (x, y, 1.0 + (.15 if y > 0 else 0)), m=wd, seg=14)
    box((2 * W + .2, 2 * D, .12), (0, 0, .92), m=wd, bevel=.03); 
    n = 10
    for i in range(n):
        m = M(c if i % 2 else '#fff3df', .8); x0, x1 = -W - .2 + (2 * W + .4) * i / n, -W - .2 + (2 * W + .4) * (i + 1) / n
        sheet(lambda u, v: (x0 + (x1 - x0) * u, D + .15 - v * (2 * D + .75), 2.45 - .42 * v - .1 * math.sin(math.pi * v)), 4, 14, m, .03)
        o = extrude_shape([(-(x1 - x0) / 2, 0), (-(x1 - x0) / 2, -.12)] + [((x1 - x0) / 2 * math.cos(math.pi + math.pi * k / 8), -.12 + .12 * math.sin(math.pi + math.pi * k / 8)) for k in range(1, 8)] + [((x1 - x0) / 2, -.12), ((x1 - x0) / 2, 0)], .03, m, .006); o.location = ((x0 + x1) / 2, -D - .6, 2.04)
        m2 = M(c if i % 2 else '#fff3df', .85); X0, X1 = -W + 2 * W * i / n, -W + 2 * W * (i + 1) / n; sheet(lambda u, v: (X0 + (X1 - X0) * u, -D - .02 + .03 * math.sin(u * math.pi), .9 - .86 * v), 4, 4, m2, .02)
    r = random.Random(goods); k = goods % 4
    for i in range(13):
        x = -W * .85 + i * W * 1.7 / 12; y = -.25 + .2 * (i % 2)
        if k == 0: ball(.13, (x, y, 1.1), M(r.choice(('#ff5d8f', '#ffd24a', '#38c6b4', '#a46cf0'))), seg=20)
        elif k == 1: cyl(.02, .3, (x, y, 1.13), m=M('#fff3df'), seg=8); ball(.14, (x, y, 1.36), M(r.choice(('#ff9ac2', '#bfe6ff', '#ffc4dc')), 1), (1, 1, 1.15), seg=20)
        elif k == 2 and i % 2 == 0: cyl(.1, .26, (x, y, 1.1), m=M(r.choice(('#d6246e', '#3558c8', '#1597a5')), .4), r2=.14, seg=20); ball(.13, (x, y, 1.26), M('#fff0c2', 1, bump=1, scale=14), seg=16)
        elif k == 3 and i % 3 == 0:
            q = face_mask_small(r.choice(('#ffd35c', '#fff6e6', '#ff8fb8', '#8fd8ff'))); q.location = (x, y, 1.3); 


def face_mask_small(c):
    global QUICK
    q = face_mask(c, n=60, accent=R0.choice(('#d6246e', '#1597a5', '#7a35c4'))); q.scale = (.24,) * 3
    if not LIVE:
        q.data.materials.clear(); q.data.materials.append(M(c))
    return q


def lamp_post(x, y, c):
    p = M('#4b3a5c', .5, metal=.6); cyl(.07, 2.9, (x, y, 1.45), m=p, seg=16); lathe([(.24, 0), (.2, .12), (.1, .3), (.08, .5)], p, (x, y, 0), 32)
    ball(.25, (x, y, 3.1), M(c, .5, emit=1.15), seg=32); cyl(.14, .1, (x, y, 3.36), m=p, seg=20); cyl(.12, .1, (x, y, 2.86), m=p, seg=20)
    if LIVE: point((x, y - .4, 3.0), 60, hexc(c), .3)


FLAGS = ['#e2306c', '#f5b52e', '#1ba3a3', '#7a3fd0', '#f07a2a', '#3b6be0']


def bunting(a, b, sag, n, lights=False):
    a, b = V(a), V(b); P = [a.lerp(b, i / 40) - V((0, 0, sag * 4 * (i / 40) * (1 - i / 40))) for i in range(41)]; tube(P, .014, M('#4b3a5c'))
    at = lambda t: P[min(39, int(t * 40))].lerp(P[min(40, int(t * 40) + 1)], t * 40 % 1); d = (b - a); d.z = 0; d.normalize()
    for i in range(n):
        t = (i + .5) / n; p = at(t)
        if lights: ball(.07, p - V((0, 0, .09)), M(('#ffd778', '#ffb0c8', '#a8f0e4')[i % 3], .4, emit=1.7), seg=14)
        else:
            w = .2; k = R0.uniform(-.09, .09); mesh('flag', [tuple(p - d * w), tuple(p + d * w), tuple(p + V((k, k, -.46)))], [(0, 1, 2)], M(FLAGS[i % 6], .85))


def horse(c, mane):
    """A carousel horse: seat height 0, looking to +x."""
    B = limb((-.42, 0, 0, .2), (0, 0, -.02, .19), (.38, 0, .04, .2), n=14) + limb((.36, 0, .1, .17), (.6, 0, .42, .12), (.7, 0, .6, .115), n=14) + limb((.7, 0, .6, .115), (.95, 0, .44, .07), n=9)
    for x, y, bend in ((.4, .1, .3), (.4, -.1, .16), (-.45, .1, -.24), (-.45, -.1, -.1)): B += limb((x, y, -.08, .1), (x + bend, y, -.34, .06), (x + bend * .5, y, -.6, .045), n=14)
    B += limb((.66, .05, .7, .035), (.66, .07, .84, .012), n=6) + limb((.66, -.05, .7, .035), (.66, -.07, .84, .012), n=6)
    o = body(B, lambda p, n: c, .024, 6, M(c, .35, coat=.6)); t = M(mane, .5)
    for i in range(7):
        k = i / 6; tube([(.3 + .42 * k, 0, .28 + .46 * k), (.17 + .42 * k, .02, .36 + .44 * k), (.08 + .4 * k, .03 * (-1) ** i, .2 + .46 * k)], .06, t, radii=[1, .8, .2])
    tube([(-.58, 0, .08), (-.82, 0, .14), (-.88, 0, -.12), (-.98, 0, -.34)], .075, t, radii=[.6, 1, .8, .15]); g = M('#f3b23a', .28, metal=1)
    box((.34, .42, .07), (-.04, 0, .18), m=M(mane, .5), bevel=.03); o = torus(.215, .025, (.12, 0, 0), (0, math.pi / 2, 0), g, 40); cyl(.03, 2.7, (-.04, 0, .15), m=g, seg=14)


def carousel(at):
    g = M('#f3b23a', .28, metal=1); R = 2.7; cr = M('#fff3df', .6); ro = '#d6246e'; x, y, z = at
    def build():
        lathe([(0, 0), (R + .5, 0), (R + .5, .22), (R + .1, .24), (R + .1, .5), (0, .5)], M('#8c6f9e', .8), seg=96); torus(R + .1, .06, (0, 0, .5), m=g); torus(R + .5, .05, (0, 0, .22), m=g)
        lathe([(.72, .5), (.72, .7), (.6, .8), (.6, 3.2), (.75, 3.4)], M('#2f8f9b', .5), seg=48)
        for i in range(8): a = math.tau * i / 8; o = box((.3, .04, 1.5), (.61 * math.sin(a), -.61 * math.cos(a), 1.95), (0, 0, a), M('#ffe6a8', .15, metal=.5), .03)
        n = 24
        for i in range(n):  # the big striped roof
            m = M(ro if i % 2 else '#fff3df', .7, sheen=0) if False else M(ro if i % 2 else '#fff3df', .7)
            def roof(u, v, i=i): a = math.tau * (i + u) / n; r = (R + .38) * v ** .85 + .02; return (r * math.sin(a), -r * math.cos(a), 5.35 - 1.75 * v ** .8 - .05 * math.sin(math.pi * u) * v)
            sheet(roof, 5, 24, m, .04)
            def hang(u, v, i=i): a = math.tau * (i + u) / n; r = R + .4; return (r * math.sin(a), -r * math.cos(a), 3.62 - v * (.26 + .2 * math.sin(math.pi * u)))
            sheet(hang, 8, 6, M('#f5b52e' if i % 2 else '#7a35c4', .7), .04)
            a = math.tau * (i + .5) / n; ball(.07, ((R + .46) * math.sin(a), -(R + .46) * math.cos(a), 3.64), M('#ffd070', .4, emit=1.8), seg=14)
        torus(R + .42, .055, (0, 0, 3.64), m=g); lathe([(.0, 0), (.24, 0), (.3, .1), (.14, .24), (.1, .4), (.2, .55), (.2, .68), (.05, .82), (.03, 1.2), (0, 1.25)], g, (0, 0, 5.28), 48)
        fl = sheet(lambda u, v: (u * .9, .1 * math.sin(u * 6), 6.45 - .42 * v * (1 - u) - .21 * u), 24, 6, M('#1ba3a3', .8), .01)
        for i in range(10):
            a = math.tau * i / 10 + .16; o = group('h', lambda: horse(('#fff6ea', '#ffd9e6', '#d9f3ff', '#fff0c4', '#e9dcff')[i % 5], ('#d6246e', '#7a35c4', '#1597a5', '#f07a2a', '#3558c8')[i % 5]))[0]
            o.location = ((R - .45) * math.sin(a), -(R - .45) * math.cos(a), 1.5 + .2 * math.sin(i * 2.4)); o.rotation_euler = (0, 0, a); o.scale = (.95,) * 3
    e, _ = group('carousel', build); e.location = at
    if LIVE:
        for i in range(6): a = math.tau * i / 6; point((x + 1.6 * math.sin(a), y - 1.6 * math.cos(a), z + 3.2), 40, (1, .74, .4), .3)


def cobbles(k=3.3):
    """Real stones in rings round the carousel."""
    r = random.Random(3); sets = {}; cx, cy = 0, 13.0; cs = ['#b79bb0', '#a88aa6', '#c7aeb6', '#9a7f9d', '#bda2a4']
    while k < 21:
        n = max(3, int(math.tau * k / .5)); off = r.random()
        for i in range(n):
            a = math.tau * (i + off) / n; x, y = cx + k * math.sin(a), cy - k * math.cos(a)
            if y < -3.5 or y > 23 or abs(x) > 6 + max(0, y + 6) * .62: continue
            v, f = sets.setdefault(r.randrange(5), ([], [])); b = len(v); w, h = .225 + r.uniform(-.02, .015), .185; z = r.uniform(-.02, .025); ca, sa = math.cos(a), math.sin(a)
            for s, zz in ((1, -.06), (.97, .03), (.8, .075)):
                for q in range(8): t = math.tau * (q + .5) / 8; px, py = w * s * math.copysign(abs(math.cos(t)) ** .55, math.cos(t)), h * s * math.copysign(abs(math.sin(t)) ** .55, math.sin(t)); v.append((x + px * ca - py * sa, y + px * sa + py * ca, z + zz))
            f += [(b + l * 8 + q, b + l * 8 + (q + 1) % 8, b + l * 8 + 8 + (q + 1) % 8, b + l * 8 + 8 + q) for l in range(2) for q in range(8)]; f.append(tuple(range(b + 16, b + 24)))
        k += .42
    for i, (v, f) in sets.items(): mesh('stones', v, f, mat('st%d' % i, cs[i], .6, bump=.35, scale=7, vary=.12), True)
    o = mesh('ground', [(-60, -20, -.03), (60, -20, -.03), (60, 90, -.03), (-60, 90, -.03)], [(0, 1, 2, 3)], mat('mortar', '#5a4763', .95, bump=.3, scale=6))


WALLS = ['#f7dfc0', '#f4c9b6', '#d9e4cf', '#f9e6b2', '#cfdfee', '#ecd0e2']
ROOFS = ['#c4532f', '#a8405f', '#3f7f8f', '#c9782c', '#6a4fa8', '#b84a3a']
AWN = ['#d6246e', '#1597a5', '#7a35c4', '#f07a2a', '#3558c8', '#2f9a5a']
# twelve corners in a horseshoe round the carousel: (angle from the back, distance)
CORNERS = [(-104, 10.6), (-84, 11.0), (-64, 11.6), (-45, 11.9), (-27, 12.2), (-9, 12.4), (9, 12.4), (27, 12.2), (45, 11.9), (64, 11.6), (84, 11.0), (104, 10.6)]
OPEN = {2, 5, 8, 11}


def square():
    global LIVE
    C = V((0, 13, 0)); tops = []
    def corner(i, a, d):
        t = math.radians(a); out = V((math.sin(t), math.cos(t), 0)); at = C + out * d; r = random.Random(i + 4); w, h = r.uniform(3.3, 3.8), r.uniform(4.0, 5.2)
        rot(group('house', lambda: house(w, 3.2, h, WALLS[i % 6], ROOFS[(i * 5 + 1) % 6], i)), -t, at)
        side = V((math.cos(t), -math.sin(t), 0)); rot(group('stall', lambda: stall(AWN[(i * 5) % 6], i)), -t + r.uniform(-.1, .1), at - out * 2.3 + side * r.uniform(-.25, .25))
        p = at - out * 2.0 + side * 2.15; lamp_post(p.x, p.y, ('#ffd27a', '#ff9dbf', '#9be8dc')[i % 3]); tops.append((at - out * .35 + V((0, 0, h - .1)), LIVE))
        if LIVE: q = at - out * 2.6 + V((0, 0, 2.6)); point(q, 130, (1, .72, .42), .5)
    for i, (a, d) in enumerate(CORNERS): LIVE = not GREY and (WON or i not in OPEN); owned(i + 1, lambda: corner(i, a, d))
    LIVE = not GREY and WON; owned(13, lambda: carousel((0, 13, 0)))
    for i, ((p, l), (q, m)) in enumerate(zip(tops, tops[1:])): LIVE = l and m; owned(i + 1, lambda: bunting(p, q, .5, 11))
    for i, (p, l) in enumerate(tops): LIVE = l; owned(i + 1, lambda: bunting(p + V((0, 0, .5)), C + V((0, 0, 5.4)), .7, 20, i % 2 == 0))
    LIVE = True; cobbles(); r = random.Random(8)
    for _ in range(0 if GREY else 420): # confetti on the stones, only where colour is back
        a, k = r.uniform(-1.9, 1.9), r.uniform(3.6, 10); i = min(range(12), key=lambda j: abs(math.radians(CORNERS[j][0]) - a))
        if not WON and (i in OPEN or k < 6): continue
        p = C + V((math.sin(a), math.cos(a), 0)) * k; box((.1, .06, .012), (p.x, p.y, .1), (r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(0, 6)), M(r.choice(FLAGS), .7), 0)


def sectors():
    """The ground cut like a cake: every class has the stones in front of its house."""
    A = [math.radians(a) for a, _ in CORNERS]; cut = [-math.pi] + [(p + q) / 2 for p, q in zip(A, A[1:])] + [math.pi]; out = []
    for i in range(12):
        k = [cut[i] + (cut[i + 1] - cut[i]) * j / 12 for j in range(13)]; v = [(0, 13, .09)] + [(40 * math.sin(a), 13 + 40 * math.cos(a), .09) for a in k]
        out.append((mesh('cake', v, [(0, j + 1, j + 2) for j in range(12)]), i + 1))
    return out


def castle(hills=('#6a5a94', '#7a62a2', '#7a62a2'), wall='#e2bfc0', roof='#c65a48', lit=1.8):
    """Home's castle on its hill, small and far behind the roofs."""
    st = mat('cst', wall, .9, bump=.3, scale=.8, vary=.1); rf = mat('crf', roof, .7, bump=.3, scale=2, vary=.15); lt = mat('clt', '#ffc45a', .4, emit=lit); X, Y = -13, 76
    for x, y, a, c in ((X, Y + 7, (26, 14, 12.5), hills[0]), (-52, Y + 22, (40, 16, 13.5), hills[1]), (34, Y + 20, (46, 16, 12.5), hills[2])): ball(1, (x, y, -2), mat('hill', c, 1, vary=.18, scale=5, bump=.6), a, seg=64)
    def build():
        for x, y, r, h, c in ((0, 2, 2.3, 11, 7), (-4.6, 0, 1.7, 7, 5), (4.6, 0, 1.7, 7.6, 5), (-2.4, -1.5, 1.2, 8.5, 4.4), (2.5, -1.5, 1.2, 9.4, 4.4), (-7.4, 1, 1.3, 5.4, 4), (7.4, 1, 1.3, 5.6, 4)):
            lathe([(r * 1.08, -3), (r, 1), (r, h - .8), (r * 1.18, h - .3), (r * 1.18, h)], st, (x, y, 0), 40); lathe([(r * 1.32, 0), (r * .7, c * .42), (r * .3, c * .76), (.03, c)], rf, (x, y, h), 40)
            for z in (.45, .72): o = extrude_shape(arch(.28, .7), .1, lt, 0); o.location = (x, y - r - .05, h * z)
        box((13, 2, 7), (0, 0, 1.5), m=st, bevel=.1)
        for i in range(12): box((.6, 2.2, .7), (-6 + i * 12 / 11, 0, 5.3), m=st, bevel=.05)
    e, _ = group('castle', build); e.location = (X, Y, 9.6); e.scale = (.56,) * 3


if __name__ == '__main__':
    sc = reset(190); set_world((.30, .27, .62), .62); square(); castle()
    # the castle's hill and far roofs are Home's; here a dusk sky that melts from violet to rose
    sun((math.radians(58), 0, math.radians(-42)), 1.15, (1, .72, .62), .12); area((0, -8, 16), (0, 12, 0), 14, 1500, (.62, .62, 1))
    if WON: point((0, 9.5, 6), 500, (1, .7, .45), 1)
    camera((0, -10.5, 6.6), (0, 13, 4.0), fov=60, size=(1920, 914)); shoot('square' + ('-won' if WON else '-grey' if GREY else ''))
    if WON: idpass('square-id', sectors)
