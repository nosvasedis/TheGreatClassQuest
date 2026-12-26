"""The summer harbour: a horseshoe of island houses round the bay, one stretch of quay with its boat per class,
and in the middle the lighthouse. Grey while the Forgetting Fog holds it.
blender -b --factory-startup -P tools/rescue-art/harbour.py -- <outdir> [quick] [won|grey] | build | fork"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import square as S
from square import *
BUILD, FORK = 'build' in ARGS, 'fork' in ARGS
S.LIVE = not GREY
WHITES = ['#fffaf0', '#fdeccb', '#fbd9cc', '#fffaf0', '#dcebf5', '#fdeccb']
BLUES = ['#2f7fc4', '#1f9aa8', '#d9553f', '#2b67b0', '#e08a2c', '#1f9aa8']
SAILS = ['#e2453c', '#f7b52c', '#1ba39a', '#fff6e4', '#f07a2a', '#3b7be0']


def water(live, k=60, deep='#0f7f9c', pale='#39c0c2'):
    m = mat('water%d' % live, deep if live else '#7d8a98', .1, bump=.5, scale=2.6, vary=.25, coat=.5)
    return mesh('sea', [(-90, -24, 0), (90, -24, 0), (90, 120, 0), (-90, 120, 0)], [(0, 1, 2, 3)], m)


def boat(L, B, hull, stripe, sail=None, cabin=False):
    """A small wooden boat along x, water line at 0."""
    h = M(hull, .5, coat=.4); wd = M('#a4683a', .6, bump=.4, scale=7, vary=.2); rim = lambda u: .34 + .42 * u * u + (.14 * u if u > 0 else 0)
    def shell(u, v): q = u * 2 - 1; w = B * (1 - abs(q) ** 2.6) ** .8 + .015; a = math.pi * v; return (L * q * (1 - .1 * math.sin(a)), w * math.cos(a), rim(q) - (rim(q) + .22 * (1 - q ** 4)) * math.sin(a) ** .62)
    sheet(shell, 48, 20, h, .05)
    for s in (0, 1): tube([shell(i / 40, s) for i in range(41)], .05, M(stripe, .5)); tube([V(shell(i / 40, .06 if not s else .94)) + V((0, .02 * (1 - 2 * s), 0)) for i in range(41)], .03, M('#fff6e4', .5))
    sheet(lambda u, v: (L * .86 * (u * 2 - 1), B * .84 * (1 - abs(u * 2 - 1) ** 2.6) ** .8 * (v * 2 - 1), .2), 24, 6, wd, .04)
    for x in (-.4, .15): box((.22, B * 1.55, .06), (L * x, 0, .36), m=wd, bevel=.02)
    if sail:
        cyl(.05, 3.3, (.1, 0, 1.8), m=wd, r2=.03, seg=14); cr = M('#fff6e4', .85, sheen=0) if False else M('#fff6e4', .85); sc_ = M(sail, .85)
        n = 6
        for i in range(n):   # striped mainsail, full of wind
            sheet(lambda u, v, i=i: ((lambda t: (.04 - (1.25 * (1 - t) ** .9) * u, -.34 * math.sin(math.pi * u) * (1 - t * .6), .75 + 2.5 * t))((i + v) / n)), 14, 6, sc_ if i % 2 == 0 else cr, .02)
        sheet(lambda u, v: (.2 + (1.2 * (1 - v)) * u, -.2 * math.sin(math.pi * u) * (1 - v), .7 + 2.0 * v), 10, 14, cr, .02)
        tube([(.1, 0, .72), (-1.3, 0, .72)], .035, wd); mesh('pen', [(.1, 0, 3.72), (.1, 0, 3.46), (-.45, .06, 3.6)], [(0, 1, 2)], sc_)
    if cabin:
        box((.85, B * 1.15, .72), (-.3, 0, .62), m=M('#fffaf0', .6), bevel=.07); box((1.0, B * 1.35, .1), (-.3, 0, 1.02), m=M(stripe, .5), bevel=.04); g = M('#ffd27a', .3, emit=.5)
        for y in (-B * .59, B * .59): ball(.13, (-.3, y, .72), g, (1, .2, 1), seg=20)
        ball(.13, (.14, 0, .74), g, (.2, 1, 1), seg=20); cyl(.03, 1.1, (.35, 0, .8), m=wd, seg=10); tube([(.35, 0, 1.3), (.95, 0, .7)], .012, wd)


def isle_house(w, d, h, wall, trim, kind, seed):
    """A whitewashed house with soft corners, front at y = 0 looking to -y."""
    r = random.Random(seed); wm = M(wall, .85, bump=.3, scale=2.5, vary=.05); tm = M(trim, .55, bump=.2, scale=8)
    box((w, d, h), (0, d / 2, h / 2), m=wm, bevel=.14); box((w * .56, d * .7, h * .5), (w * .2 * (-1) ** seed, d * .62, h + h * .22), m=wm, bevel=.14)
    if kind == 0:   # a blue dome
        x = w * .2 * (-1) ** seed; cyl(w * .27, .3, (x, d * .55, h * 1.47 + .12), m=wm, seg=40, bevel=.04); ball(w * .26, (x, d * .55, h * 1.47 + .24), tm, (1, 1, .92), seg=48); ball(.06, (x, d * .55, h * 1.47 + .3 + w * .25), M('#f3b23a', .3, metal=1), seg=12)
    if kind == 1: tiles(w / 2 + .24, w * .32, -.24, d + .24, h - .04, '#d8703c'); mesh('g', [(-w / 2, .02, h - .1), (w / 2, .02, h - .1), (0, .02, h + w * .32)], [(0, 1, 2)], wm)
    if kind == 2:   # a terrace with a striped canopy
        for x in (-w * .42, w * .42): cyl(.05, 1.3, (x, .15, h + .65), m=M('#a4683a'), seg=10)
        for i in range(8): X0, X1 = -w * .48 + w * .96 * i / 8, -w * .48 + w * .96 * (i + 1) / 8; sheet(lambda u, v: (X0 + (X1 - X0) * u, -.35 + 1.5 * v, h + 1.2 + .28 * v + .06 * math.sin(math.pi * v)), 3, 8, M(trim if i % 2 else '#fffaf0', .8), .03)
    dr = extrude_shape(arch(.36, .95), .1, tm, .02); dr.location = (-w * .22, -.04, .05); ball(.045, (-w * .22 + .22, -.14, .72), M('#f3b23a', .25, metal=1), seg=12)
    for x, z in ((w * .24, h * .34), (-w * .24, h * .66), (w * .24, h * .66)):
        o = extrude_shape(arch(.23, .4), .06, M('#ffcf7a', .4, emit=.55), 0); o.location = (x, -.02, z)
        for s in (-1, 1): box((.24, .05, .62), (x + s * .38, -.05, z + .3), m=tm, bevel=.02)
        box((.62, .16, .1), (x, -.08, z - .05), m=tm, bevel=.02)
    pk = [M(c, .8) for c in ('#e83e8c', '#f56ba8', '#d92a78')]; gr = M('#4f9a4a', .85)   # bougainvillea over the door
    for i in range(70): t = r.random(); x = -w * .5 + w * .62 * t + r.uniform(-.1, .1); z = h * (.36 + .26 * math.sin(t * 2.6)) + r.uniform(-.16, .2); ball(r.uniform(.055, .1), (x, -.1 - r.uniform(0, .12), z), pk[i % 3] if i % 4 else gr, seg=8)


def lighthouse(floors=6, lit=False):
    """White and red, seven steps: the rock alone, then six floors, the last with the lamp. Foot at z = 0."""
    st = M('#b9a894', .95, bump=.8, scale=2, vary=.2); rd, wh, g = M('#df4038', .6, bump=.15, scale=5), M('#fffaf0', .7, bump=.2, scale=4), M('#f3b23a', .28, metal=1); r = random.Random(5)
    for i in range(26): a = math.tau * i / 26 + r.uniform(-.1, .1); k = r.uniform(1.4, 2.5); ball(r.uniform(.5, .95), (k * math.sin(a), k * math.cos(a), r.uniform(-.2, .3)), st, (1, 1, .72), (r.random(), r.random(), r.random()), seg=9)
    lathe([(0, .2), (1.9, .2), (1.9, .7), (1.75, .8), (0, .8)], M('#d9ccb8', .9, bump=.5, scale=3, vary=.15), seg=64)
    R = lambda z: 1.3 - .52 * (z / 5.2) ** .8; z = .8
    for i in range(min(floors, 5)):
        z0, z1 = .8 + i * 1.04, .8 + (i + 1) * 1.04; lathe([(R(z0 - .8), z0), (R(z1 - .8), z1), (0, z1)], rd if i % 2 else wh, seg=64); torus(R(z1 - .8) + .01, .045, (0, 0, z1), m=wh if i % 2 else rd, seg=64)
        if i % 2 == 0:
            a = (-.35, .5, -.1)[i // 2]; k = R(z0 - .3) + .0; o = extrude_shape(arch(.17, .3), .12, M('#ffc861', .4, emit=.9), 0); o.rotation_euler = (math.pi / 2, 0, a); o.location = (k * math.sin(a), -k * math.cos(a), z0 + .32) if i else (k * math.sin(a), -k * math.cos(a), z0 + .5)
        z = z1
    if floors:
        dr = extrude_shape(arch(.3, .6), .14, M('#2f7fc4', .5), .02); dr.location = (.12, -1.3, .82)
    if floors >= 6:
        lathe([(.7, 0), (1.12, .1), (1.12, .22), (0, .22)], wh, (0, 0, z), 64)
        for i in range(14): a = math.tau * i / 14; cyl(.022, .42, (1.04 * math.sin(a), 1.04 * math.cos(a), z + .42), m=rd, seg=8)
        torus(1.04, .03, (0, 0, z + .64), m=rd, seg=64); cyl(.5, .92, (0, 0, z + .68), m=M('#fff2b8' if lit else '#c9d6de', .2, emit=3.2 if lit else 0), seg=40)
        for i in range(8): a = math.tau * i / 8; cyl(.03, .94, (.54 * math.sin(a), .54 * math.cos(a), z + .68), m=g, seg=8)
        lathe([(.78, 0), (.62, .16), (.3, .52), (.06, .68), (0, .7)], rd, (0, 0, z + 1.14), 48); ball(.1, (0, 0, z + 1.9), g, seg=20)
        if lit and S.LIVE: point((0, -1.1, z + .7), 160, (1, .86, .5), .4)


def quay(a0, a1, r0, r1):
    st = M('#d8c4a4', .92, bump=.55, scale=3, vary=.16); n = 10; P = []
    for z, k in ((-.6, r0), (.62, r0), (.7, r0 + .08), (.7, r1), (-.6, r1)): P.append([(k * math.sin(a0 + (a1 - a0) * j / n), 13 + k * math.cos(a0 + (a1 - a0) * j / n), z) for j in range(n + 1)])
    v = [q for row in P for q in row]; m = n + 1; mesh('quay', v, [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(4) for j in range(n)], st)
    tube([(r0 * math.sin(a0 + (a1 - a0) * j / n), 13 + r0 * math.cos(a0 + (a1 - a0) * j / n), .68) for j in range(n + 1)], .09, M('#efe0c4', .9, bump=.4, scale=4))


def harbour():
    C = V((0, 13, 0)); A = [math.radians(a) for a, _ in CORNERS]; cut = [A[0] - .3] + [(p + q) / 2 for p, q in zip(A, A[1:])] + [A[-1] + .3]; tops = []
    def corner(i, a, d):
        out = V((math.sin(a), math.cos(a), 0)); side = V((math.cos(a), -math.sin(a), 0)); at = C + out * (d + .15); r = random.Random(i + 9); quay(cut[i] + .004, cut[i + 1] - .004, d - 2.7, d + 5); h = r.uniform(2.9, 3.9); up = V((0, 0, .7))
        rot(group('house', lambda: isle_house(r.uniform(3.1, 3.5), 3, h, WHITES[i % 6], BLUES[(i * 5 + 1) % 6], i % 3, i)), -a, at + up)
        j = r.choice((-1, 1)); p = at - out * 1.7 + side * 1.6 * j + up; lamp_post(p.x, p.y, '#ffd98a'); p.z = 0
        for k in range(3): q = at - out * 2.1 - side * j * (.5 + .55 * k) + up; cyl(.24, .46, (q.x, q.y, q.z + .23), m=M(('#b5713d', '#c98a4a', '#9a5d33')[k], .8, bump=.4, scale=6), seg=20, r2=.2); ball(.21, (q.x, q.y, q.z + .47), M(('#ffb03a', '#e8505b', '#8fcf5a')[(i + k) % 3], .7, bump=.5, scale=16), (1, 1, .5), seg=20)
        for s in (-1, 1): q = C + out * (d - 2.55) + side * s * .9 + V((0, 0, .7)); cyl(.12, .4, (q.x, q.y, q.z + .2), m=M('#5a4a58', .5, metal=.5), seg=16, r2=.15)
        b = C + out * (d - 4.0) + side * r.uniform(-.3, .3); e = rot(group('boat', lambda: boat(1.55, .62, ('#fffaf0', '#e2453c', '#2f7fc4', '#f7b52c')[i % 4], ('#2f7fc4', '#fffaf0', '#f7b52c', '#1ba39a')[i % 4], SAILS[i % 6] if i % 2 else None, i % 2 == 0)), -a + r.uniform(-.35, .35) + (math.pi if r.random() > .5 else 0), (b.x, b.y, 0)); e.scale = (1.05,) * 3
        tops.append((at + V((0, 0, h + .9)) - out * .3, None))
    for i, (_, d) in enumerate(CORNERS): owned(i + 1, lambda: corner(i, A[i], d))
    for i, ((p, _), (q, _)) in enumerate(zip(tops, tops[1:])): owned(i + 1, lambda: bunting(p, q, .5, 11))
    e, _ = owned(13, lambda: group('lh', lambda: lighthouse(6, WON))); e.location = C; e.scale = (1.12,) * 3


def hills_and_sea(live):
    water(live); hl = ('#7fae62', '#93ba70', '#8bb568') if live else ('#8f98a0', '#9aa2aa', '#959da6')
    castle(hl, '#f2ded4' if live else '#b4b4be', '#d0604a' if live else '#8d8a96', .4 if live else 0)


def daylight(live):
    set_world((.62, .8, 1) if live else (.72, .77, .84), .74 if live else .9)
    sun((math.radians(46), 0, math.radians(-38)), 2.7 if live else 1.2, (1, .9, .72) if live else (.88, .92, 1), .05 if live else .6); area((0, -10, 12), (0, 12, 1), 16, 900 if live else 300, (1, .94, .85) if live else (.85, .9, 1))


if __name__ == '__main__':
    reset(170)
    if BUILD:  # the lighthouse close up, one more floor in every picture
        step_ = int(next((a[5:] for a in ARGS if a.startswith('step=')), '0')); S.LIVE = True; water(True); daylight(True)
        for k, (x, y, r) in enumerate(((-14, 40, 9), (16, 46, 11), (-30, 60, 14))): ball(1, (x, y, -1), mat('is%d' % k, ('#8ab56a', '#7fae62', '#9abf78')[k], 1, vary=.2, scale=4, bump=.5), (r, r * .6, r * .32), seg=48)
        e, _ = group('lh', lambda: lighthouse(step_, step_ == 6)); e.location = (0, 6, 0); e.scale = (.88,) * 3
        b = rot(group('b1', lambda: boat(1.55, .62, '#e2453c', '#fffaf0', '#f7b52c')), .3, (-6.4, 7.5, 0)); b2 = rot(group('b2', lambda: boat(1.55, .62, '#fffaf0', '#2f7fc4', None, True)), 2.7, (5.6, 5.0, 0))
        camera((0, -17.5, 4.4), (0, 6, 2.25), fov=53, size=(1600, 762)); shoot('build-summer-%d' % step_)
    elif FORK:  # three little jetties lead away from one quay
        S.LIVE = True; water(True); daylight(True); wd = M('#b8794a', .75, bump=.5, scale=6, vary=.2); st = M('#e0cda8', .92, bump=.55, scale=3, vary=.16)
        lathe([(0, .3), (3.1, .3), (3.25, .2), (3.3, -.6)], st, (0, 1.2, 0), 80); torus(3.12, .09, (0, 1.2, .3), m=M('#f2e4c8', .9, bump=.4, scale=4))
        for a in (-46, 0, 46):
            t = math.radians(a); o = V((math.sin(t), math.cos(t), 0)); s = V((math.cos(t), -math.sin(t), 0)); n = 11 if a else 12
            for i in range(n): p = V((0, 1.2, .3)) + o * (3.3 + i * .42); box((1.35, .36, .1), tuple(p), (0, 0, -t + R0.uniform(-.03, .03)), wd, .03)
            for i in range(0, n, 4):
                for q in (-1, 1): p = V((0, 1.2, .2)) + o * (3.3 + i * .42) + s * q * .7; cyl(.08, 1.3, (p.x, p.y, .1), m=wd, seg=14)
            p = V((0, 1.2, 0)) + o * (3.3 + n * .42 + .9); lathe([(0, .36), (1.35, .36), (1.42, .26), (1.45, -.5)], st, tuple(p), 64)
        for k, (x, y, r) in enumerate(((-24, 46, 10), (22, 50, 12), (0, 66, 16))): ball(1, (x, y, -1), mat('is%d' % k, ('#8ab56a', '#7fae62', '#9abf78')[k], 1, vary=.2, scale=4, bump=.5), (r, r * .6, r * .32), seg=48)
        camera((0, -9.6, 5.6), (0, 6.0, 1.0), fov=54, size=(1600, 762)); shoot('fork-summer')
    else:
        harbour(); hills_and_sea(not GREY); daylight(not GREY); camera((0, -10.5, 6.6), (0, 13, 3.6), fov=60, size=(1920, 914)); shoot('harbour-' + ('grey' if GREY else 'won'))
        if WON: idpass('harbour-id', sectors)
