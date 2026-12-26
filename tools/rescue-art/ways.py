"""The things children guide by ("Go to the blue boat"): eighteen small models, each on its own.
blender -b --factory-startup -P tools/rescue-art/ways.py -- <outdir> [quick] [only=tree,crab]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import square as S
import harbour as H
from square import *
S.LIVE = True
SNOW = lambda: M('#f6f9ff', .7, bump=.35, scale=3)
WOOD = lambda: M('#a5693c', .75, bump=.5, scale=7, vary=.22)
STONE = lambda: M('#a9a3b4', .92, bump=.8, scale=2.4, vary=.22)


def stone_heap(n, R, r0, r1, seed=1, z=0):
    r = random.Random(seed)
    for i in range(n): a = math.tau * i / n; ball(r.uniform(r0, r1), (R * math.cos(a), R * math.sin(a), z), STONE(), (1, 1, .75), (r.random(), r.random(), r.random()), seg=10)


def pine(h=3.2, snow=True, seed=1):
    cyl(.16, .7, (0, 0, .35), m=WOOD(), seg=16); r = random.Random(seed)
    for k in range(4):
        R, z, c = (1.05 - .22 * k) * h / 3.2, (.55 + .62 * k) * h / 3.2, 1.05 * h / 3.2
        def cone(u, v, R=R, z=z, c=c, k=k): a = math.tau * u; q = R * v * (1 + .1 * math.sin(a * 9 + k) * v); return (q * math.cos(a), q * math.sin(a), z + c * (1 - v) - .1 * v * v + .05 * math.sin(a * 9 + k) * v)
        sheet(cone, 72, 10, M('#2f7f5c', .85, bump=.6, scale=9, vary=.2), .04)
        if snow: sheet(lambda u, v: tuple(V(cone(u, v * (.62 + .16 * math.sin(math.tau * u * 5 + k)))) + V((0, 0, .055))), 72, 8, SNOW(), .06)


def rope_bridge(L=2, n=9, gaps=(), W=.55):
    wd = WOOD(); rp = M('#d9b679', .9); sag = lambda t: -.5 * 4 * t * (1 - t)
    for sx in (-1, 1):
        for y in (-W, W): cyl(.09, 1.15, (sx * L, y, .5), m=wd, seg=14); ball(.12, (sx * L, y, 1.1), M('#f3b23a', .4, metal=.6), seg=14)
    for i in range(n):
        if i in gaps: continue
        t = (i + .5) / n; box((2 * L / n * .84, 2 * W + .1, .09), (-L + 2 * L * t, 0, sag(t) + .1), (0, math.atan(2 * (1 - 2 * t) / (2 * L)), 0), wd, .025)
    for y in (-W, W):
        for z in (.0, .82): tube([(-L + 2 * L * i / 30, y, sag(i / 30) * (1 if z == 0 else .8) + .06 + z) for i in range(31)], .035, rp)
        for i in range(1, 8): t = i / 8; x = -L + 2 * L * t; tube([(x, y, sag(t) + .06), (x, y, sag(t) * .8 + .88)], .018, rp)


def campfire(lit=True, s=1):
    stone_heap(9, .72, .17, .25)
    for i in range(5): a = math.tau * i / 5; o = cyl(.1, 1.1, (.24 * math.cos(a), .24 * math.sin(a), .3), (0, -.75, a), WOOD(), seg=14)
    if lit:
        for k, (r, h, c, e) in enumerate(((.4, 1.3, '#ff6a14', 1.1), (.27, .95, '#ffae26', 1.5), (.15, .56, '#fff0a0', 2.2))):
            for j in range(3 if k == 0 else 1): a = math.tau * j / 3 + k; o = lathe([(0, 0), (r * .8, h * .12), (r, h * .3), (r * .62, h * .6), (r * .2, h * .86), (.004, h)], M(c, .6, emit=e), ((.24 * math.cos(a), .2 * math.sin(a), .18) if k == 0 else (0, -.3 - .1 * k, .18)), 28); o.rotation_euler = (.1 * math.sin(a), .1 * math.cos(a), 0)


def snowman():
    ball(.72, (0, 0, .6), SNOW()); ball(.52, (0, 0, 1.55), SNOW()); ball(.38, (0, 0, 2.25), SNOW()); k = M('#2b2438', .5)
    for x in (-.13, .13): ball(.05, (x, -.35, 2.34), k, seg=14)
    cyl(.07, .42, (0, -.52, 2.22), (math.pi / 2, 0, 0), M('#f58a2a', .6), r2=.01, seg=18)
    for i in range(5): t = (i - 2) / 2; ball(.03, (.18 * t, -.36 + .03 * t * t, 2.08 + .05 * t * t), k, seg=10)
    for z in (1.35, 1.62): ball(.055, (0, -.52, z), k, seg=12)
    torus(.36, .1, (0, 0, 1.97), m=M('#e2306c', .9, bump=.4, scale=20)); box((.2, .1, .7), (.24, -.46, 1.62), (.1, .15, 0), M('#e2306c', .9, bump=.4, scale=20), .05); h = M('#4a3390', .6); cyl(.46, .06, (0, 0, 2.56), m=h); cyl(.3, .44, (0, 0, 2.78), m=h, r2=.33); torus(.31, .04, (0, 0, 2.63), m=M('#f3b23a', .3, metal=1))
    for s in (-1, 1): tube([(s * .45, 0, 1.65), (s * .95, -.1, 1.95), (s * 1.2, -.12, 2.25)], .04, WOOD()); tube([(s * .95, -.1, 1.95), (s * 1.22, -.1, 1.98)], .025, WOOD())


def chalet(lit=True):
    w = WOOD()
    for i in range(7): cyl(.17, 2.5, (0, 0, .17 + i * .3), (0, math.pi / 2, 0), w, seg=18); cyl(.17, 2.5, (0, 1.6, .17 + i * .3), (0, math.pi / 2, 0), w, seg=18); [cyl(.17, 1.9, (x, .8, .3 + i * .3), (math.pi / 2, 0, 0), w, seg=18) for x in (-1.12, 1.12)]
    mesh('gab', [(-1.15, -.02, 2.1), (1.15, -.02, 2.1), (0, -.02, 3.0)], [(0, 1, 2)], w)
    for s in (-1, 1): L = 1.75; box((L, 2.6, .14), (s * .72, .75, 2.52), (0, s * .68, 0), w, .04); box((L + .06, 2.7, .22), (s * .74, .75, 2.68), (0, s * .68, 0), SNOW(), .1)
    d = extrude_shape(arch(.3, .85), .1, M('#c2413b', .6), .02); d.location = (-.4, -.24, .05); ball(.04, (-.2, -.34, .7), M('#f3b23a', .3, metal=1), seg=10)
    o = extrude_shape([(-.26, 0), (-.26, .5), (.26, .5), (.26, 0)], .08, M('#ffcc66' if lit else '#6f86a8', .4, emit=1.3 if lit else 0), .01); o.location = (.5, -.22, .75); box((.05, .05, .5), (.5, -.3, 1.0), m=w, bevel=0); box((.52, .05, .05), (.5, -.3, 1.0), m=w, bevel=0); box((.66, .2, .1), (.5, -.3, .72), m=SNOW(), bevel=.04)
    box((.34, .34, .9), (.7, 1.0, 2.9), m=STONE(), bevel=.04); box((.42, .42, .14), (.7, 1.0, 3.38), m=SNOW(), bevel=.05)


def cave():
    r = random.Random(4); st = STONE()
    for i in range(15): a = math.pi * i / 14; ball(r.uniform(.5, .72), (1.25 * math.cos(a), r.uniform(.0, .3), 1.45 * math.sin(a)), st, (1, .9, 1), (r.random(), r.random(), r.random()), seg=11)
    for i in range(9): a = math.pi * i / 8; ball(r.uniform(.8, 1.0), (.95 * math.cos(a), 1.2, 1.2 * math.sin(a)), st, (1, .8, 1), (r.random(), 0, r.random()), seg=11)
    ball(1.05, (0, .75, .4), M('#1a1330', 1), (.95, .4, 1.15)); [ball(.34, (x, -.05, z), SNOW(), (1.3, 1, .45), seg=24) for x, z in ((-.7, 1.75), (0, 2.02), (.72, 1.72))]
    for i in range(4): cyl(.07, .4, (-.45 + .3 * i, -.1, 1.3 - .06 * (i % 2)), (math.pi, 0, 0), M('#d4f0ff', .1), r2=.005, seg=12)


def rock():
    r = random.Random(2)
    for x, y, z, k in ((0, 0, .75, 1.1), (-.95, -.2, .35, .62), (.95, -.1, .42, .7), (.3, -.75, .2, .42)): ball(k, (x, y, z), STONE(), (1, .85, .95), (r.random(), r.random(), r.random()), seg=9)
    for i in range(12): a = r.uniform(0, 6.3); ball(.1, (-.95 + .5 * math.cos(a), -.65, .15 + .25 * r.random()), M('#6fae4e', .9), seg=8)


def gate():
    wd = WOOD(); g = M('#f3b23a', .3, metal=1)
    for x in (-1.2, 1.2): box((.36, .36, 2.1), (x, 0, 1.05), m=STONE(), bevel=.07); ball(.24, (x, 0, 2.32), g)
    for i in range(7): x = -.9 + .3 * i; box((.2, .1, 1.35 + .35 * math.cos((i - 3) * .5)), (x, -.05, .75 + .17 * math.cos((i - 3) * .5)), m=M('#2f8f9b', .6, bump=.4, scale=8), bevel=.04)
    for z in (.4, 1.1): box((2.1, .1, .14), (0, .06, z), m=wd, bevel=.03)
    torus(.12, .03, (.1, -.18, .85), (math.pi / 2, 0, 0), g, 32)


def ladder():
    for x in (-.42, .42): cyl(.075, 3.2, (x, 0, 1.6), m=WOOD(), seg=16)
    for i in range(7): cyl(.06, .9, (0, 0, .35 + i * .42), (0, math.pi / 2, 0), M('#c98a4a', .7, bump=.4, scale=8), seg=14)


def flag(): 
    cyl(.07, 3.2, (0, 0, 1.6), m=WOOD(), seg=16); ball(.13, (0, 0, 3.24), M('#f3b23a', .3, metal=1)); stone_heap(7, .3, .16, .24); sheet(lambda u, v: (.07 + 1.7 * u, .16 * math.sin(u * 7) * u, 3.05 - 1.05 * v - .1 * u), 30, 8, M('#e2306c', .85), .03)
    o = extrude_shape([(math.sin(math.pi * k / 5) * (.3 if k % 2 == 0 else .13), math.cos(math.pi * k / 5) * (.3 if k % 2 == 0 else .13)) for k in range(10)], .1, M('#ffd34f', .6), .01); o.location = (.85, -.12, 2.48)


def barrel(at=(0, 0, 0)):
    b = group('b', lambda: (lathe([(0, 0), (.62, 0), (.78, .4), (.82, .8), (.78, 1.2), (.62, 1.6), (.56, 1.6), (.56, 1.52), (0, 1.52)], M('#b5713d', .7, bump=.5, scale=6, vary=.25), seg=48), [torus(r, .045, (0, 0, z), m=M('#5a5468', .4, metal=.8), seg=48) for r, z in ((.72, .25), (.83, .62), (.83, .98), (.72, 1.35))]))[0]; b.location = at


def net():
    rp = M('#d9b679', .9); wd = WOOD()
    for x in (-1.2, 1.2): cyl(.08, 2.1, (x, 0, 1.05), m=wd, seg=14)
    cyl(.07, 2.8, (0, 0, 2.0), (0, math.pi / 2, 0), wd, seg=14); f = lambda u, v: V((-1.1 + 2.2 * u, -.12 * math.sin(math.pi * u) - .2 * v, 1.95 - 1.35 * v - .3 * math.sin(math.pi * u) * v))
    for k in range(-9, 10):
        for s in (1, -1):
            P = [f(u / 10 if s > 0 else 1 - u / 10, u / 10 + k / 9) for u in range(11) if 0 <= u / 10 + k / 9 <= 1]
            if len(P) > 1: tube(P, .02, rp)
    for i in range(6): p = f(i / 5, 1); ball(.13, p, M(('#e2453c', '#f7b52c', '#2f7fc4')[i % 3], .5))
    p = f(.4, .55); ball(.3, p + V((0, -.1, 0)), M('#ff9a3c', .5), (1, .4, .6), seg=24); mesh('tl', [tuple(p + V((.26, -.1, 0))), tuple(p + V((.5, -.1, .18))), tuple(p + V((.5, -.1, -.18)))], [(0, 1, 2)], M('#ff7a2c', .5))


def anchor():
    m = M('#4c5a74', .35, metal=.7); cyl(.12, 2.1, (0, 0, 1.35), m=m, seg=20); torus(.28, .09, (0, 0, 2.65), (math.pi / 2, 0, 0), m, 40); cyl(.1, 1.3, (0, 0, 2.05), (0, math.pi / 2, 0), m, seg=18); [ball(.15, (x, 0, 2.05), m) for x in (-.65, .65)]
    tube([(1.05 * math.cos(math.pi + math.pi * i / 20), 0, 1.35 + 1.05 * math.sin(math.pi + math.pi * i / 20)) for i in range(21)], .13, m)
    for s in (-1, 1): mesh('fl', [(s * 1.05, -.05, 1.8), (s * .72, -.05, 1.2), (s * 1.38, -.05, 1.25), (s * 1.05, .07, 1.8), (s * .72, .07, 1.2), (s * 1.38, .07, 1.25)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], m)
    tube([(.28 * math.cos(i * .5) + .1 * math.sin(i), -.1 + .04 * math.sin(i * .9), 2.5 - i * .13) for i in range(17)], .055, M('#d9b679', .9))


def lamp():
    p = M('#4b3a5c', .45, metal=.6); g = M('#f3b23a', .3, metal=1); cyl(.55, .16, (0, 0, .1), m=p, r2=.48); cyl(.42, 1.05, (0, 0, .75), m=M('#ffd878', .3, emit=1.6), seg=40)
    for i in range(6): a = math.tau * i / 6; cyl(.04, 1.1, (.46 * math.cos(a), .46 * math.sin(a), .75), m=p, seg=10)
    lathe([(.62, 0), (.5, .16), (.24, .42), (.1, .5), (0, .5)], p, (0, 0, 1.28)); torus(.24, .04, (0, 0, 2.0), (math.pi / 2, 0, 0), g, 40)


def crab():
    c = M('#ee4f3a', .4, bump=.2, scale=9, coat=.5); ball(.8, (0, 0, .72), c, (1.2, .85, .68))
    for s in (-1, 1):
        cyl(.05, .4, (s * .28, -.4, 1.3), m=c, seg=10); ball(.17, (s * .28, -.42, 1.52), M('#fffaf0', .3)); ball(.09, (s * .28, -.56, 1.54), M('#1d1233', .2))
        for k in range(3): y = -.25 + .3 * k; tube([(s * .8, y, .6), (s * 1.3, y - .05, .75), (s * 1.5, y - .1, .1)], .07, c, radii=[1.1, .9, .5])
        tube([(s * .85, -.4, .75), (s * 1.3, -.65, 1.05), (s * 1.3, -.7, 1.35)], .11, c); ball(.36, (s * 1.3, -.72, 1.68), c, (.9, .6, 1)); ball(.17, (s * 1.12, -.85, 2.0), c, (.8, .6, 1.4)); ball(.13, (s * 1.48, -.85, 1.98), c, (.8, .6, 1.4))
    tube([(-.2 + .4 * i / 8, -.7 - .03 * math.sin(math.pi * i / 8), .72 - .09 * math.sin(math.pi * i / 8)) for i in range(9)], .03, M('#7a1c1c', .6))


def shell():
    n = 9
    def f(u, v): a = (u - .5) * 2.5; r = v * (1.75 + .07 * math.cos(u * math.tau * n)); return (r * math.sin(a), -.5 * math.sin(math.pi * v * .62) - .07 * math.cos(u * math.tau * n) * v, .25 + r * math.cos(a))
    m = mat('shell', '#ff9fb4', .35, coat=.6, vary=.25, scale=2.5, sss=.1); sheet(f, 180, 40, m, .07); box((.7, .34, .3), (0, -.05, .2), m=m, bevel=.12)


WAYS = dict(tree=(lambda: pine(), 1.9), bridge=(rope_bridge, 1.1), cave=(cave, 1.35), rock=(rock, 1.0), hut=(chalet, 1.75), gate=(gate, 1.35), ladder=(ladder, 1.75), snowman=(snowman, 1.65), campfire=(campfire, .85), flag=(flag, 1.7),
            boat=(lambda: H.boat(1.55, .62, '#fffaf0', '#2f7fc4', '#e2453c'), 1.75), barrel=(barrel, .85), net=(net, 1.15), anchor=(anchor, 1.6), lighthouse=(lambda: H.lighthouse(6, True), 4.0), lamp=(lamp, 1.1), crab=(crab, 1.05), shell=(shell, 1.1))
if __name__ == '__main__':
    only = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), list(WAYS))
    for n in only:
        reset(110); CACHE.clear(); S.CACHE.clear(); fn, mid = WAYS[n]; k = {'lighthouse': 2.35, 'boat': 1.0, 'hut': 1.15, 'campfire': .7, 'barrel': .8, 'lamp': .8, 'rock': .85}.get(n, 1); S.LIVE = False if False else True
        fn(); set_world((.62, .7, 1), .75); area((-4 * k, -6 * k, mid + 6 * k), (0, 0, mid), 3 * k, 900 * k * k, (1, .9, .74)); area((5 * k, -4 * k, mid + 2 * k), (0, 0, mid), 4 * k, 260 * k * k, (.8, .86, 1)); area((3 * k, 5 * k, mid + 5 * k), (0, 0, mid), 3 * k, 700 * k * k, (.75, .82, 1))
        camera((-4.2 * k, -11.5 * k, mid + 3.2 * k), (0, 0, mid), fov=20, size=(560, 560)); shoot('way-' + n)
