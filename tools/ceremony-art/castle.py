"""The Grand Guild Ceremony's festival castle: two wings of towers round an open lawn, tents and lamps, at sunset and at night."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nature import *
night = 'night' in ARGS
reset(180)
stone = mat('stone', '#c9b7c4', .85, bump=.45, scale=1.4, vary=.16)
stone2 = mat('stone2', '#a893ad', .85, bump=.45, scale=1.2, vary=.18)
roof = mat('roof', '#5b4aa6', .6, bump=.5, scale=3.5, vary=.25)
roof2 = mat('roof2', '#7a3f8e', .6, bump=.5, scale=3.5, vary=.25)
gold = mat('gold', '#f3a521', .3, .9)
win = mat('win', '#ffc766', .4, emit=5.5 if night else 2.6)
grass = mat('grass', '#6f9a55', .95, bump=.4, scale=.7, vary=.2)
path = mat('path', '#d8bfa4', .95, bump=.4, scale=1.5, vary=.15)
F = 960 / math.tan(math.radians(25))


def gz(x, y): return -.5 + .03 * max(0, y - 30) + .10 * math.sin(x * .22) + .00035 * x * x * max(0, min(1, (y - 25) / 30))


ground(gz, -110, 110, 6, 95, 200, 90, grass)
ground(lambda x, y: -4 + 13 * math.exp(-((x + 55) / 30) ** 2) + 12 * math.exp(-((x - 60) / 32) ** 2) + 6 * math.exp(-((x) / 60) ** 2) - .008 * (y - 150) ** 2, -160, 160, 125, 175, 120, 20, mat('far', '#8a7fae', 1, vary=.1, scale=.1))
v, f = [], []
for i in range(60):
    t = i / 59; y = 7 + 62 * t; x = 1.6 * math.sin(t * 4) ; w = 2.2 + .5 * t
    for s in (-1, 1):
        v.append((x + s * w, y, gz(x + s * w, y) + .07))
    if i:
        q = (i - 1) * 2; f.append((q, q + 1, q + 3, q + 2))
mesh('path', v, f, path, True)


def window(x, y, z, r, a, s=1.0):
    """A lit arched window set in a round wall, facing angle a."""
    pts = [(-.32, 0), (-.32, .8)] + [(.32 * math.cos(math.pi - math.pi * i / 10), .8 + .36 * math.sin(math.pi * i / 10)) for i in range(1, 10)] + [(.32, .8), (.32, 0)]
    px, py = x + r * math.sin(a), y - r * math.cos(a)
    o = extrude_shape([(p * s, q * s) for p, q in pts], .12, win, .0); o.location = (px, py, z); o.rotation_euler = (math.pi / 2, 0, a)
    o = tube([(p * s * 1.15, -.08, q * s * 1.06 - .02) for p, q in pts], .07 * s, stone2, cyclic=True); o.location = (px, py, z); o.rotation_euler = (0, 0, a)


def tower(x, y, r, h, rh, rm, wins, flag=True):
    z = gz(x, y) - .4
    lathe([(r * 1.16, 0), (r * 1.1, 1.0), (r, 1.5), (r * .97, h * .55), (r * 1.0, h - 1.0), (r * 1.17, h - .4), (r * 1.2, h), (r * 1.2, h + .9), (r * 1.05, h + .9), (r * 1.05, h + .2)], stone, (x, y, z), 64)
    n = 12
    for i in range(n):
        a = 6.283 * i / n
        box((.62 * r / 2.1, .3, .62), (x + r * 1.13 * math.sin(a), y - r * 1.13 * math.cos(a), z + h + 1.2), (0, 0, a), stone2, .06)
        cyl(.14, .5, (x + r * 1.08 * math.sin(a + .26), y - r * 1.08 * math.cos(a + .26), z + h - .65), m=stone2, seg=10)
    zr = z + h + 1.0
    lathe([(r * 1.06, 0), (r * 1.0, .1), (r * .62, rh * .38), (r * .28, rh * .74), (.05, rh)], rm, (x, y, zr), 64)
    for k in range(1, 7):
        t = k / 7.5; rr = np.interp(t, [0, .38, .74, 1], [r * 1.03, r * .63, r * .29, .05])
        torus(rr, .05, (x, y, zr + rh * t), m=rm)
    ball(.2, (x, y, zr + rh + .1), gold); cyl(.04, 1.6, (x, y, zr + rh + .8), m=gold, seg=8)
    if flag:
        v, f = [], []
        for i in range(9):
            t = i / 8; w = .42 * (1 - t)
            for s in (-1, 1):
                v.append((x + 1.9 * t, y + .16 * math.sin(t * 7), zr + rh + 1.2 + s * w + .08 * math.sin(t * 6)))
            if i:
                q = 2 * (i - 1); f.append((q, q + 1, q + 3, q + 2))
        mesh('flag', v, f, mat('fl', '#f2b134' if x < 0 else '#e2507a', .8), True)
    for a, zz, s in wins:
        window(x, y, z + zz, r * 1.0, a, s)


def wall(x0, y0, x1, y1, h):
    d = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; z = gz(cx, cy) - .5
    box((d, 1.4, h), (cx, cy, z + h / 2), (0, 0, a), stone, .08)
    box((d, 1.7, .3), (cx, cy, z + h - .1), (0, 0, a), stone2, .06)
    n = int(d / 1.25)
    for i in range(n):
        t = (i + .5) / n
        box((.7, .45, .75), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - .5, z + h + .4), (0, 0, a), stone2, .06)


# the banner towers stand at 12%, 25%, 75% and 88% of the width
Y = 62
X = lambda p, y=Y: (p - .5) * 1920 / F * y
for s in (-1, 1):
    p = lambda q: X(.5 + s * q)
    tower(p(.38), Y, 2.5, 13.2, 6.2, roof, [(-.45, 3.6, .9), (.45, 3.6, .9), (0, 11, 1.0)])
    tower(p(.25), Y - 2, 2.0, 10.0, 5.2, roof2, [(-.4, 2.8, .8), (.42, 2.8, .8), (0, 8.2, .9)])
    tower(p(.315), Y + 7, 2.6, 14.6, 6.8, roof2, [(-.3, 12, 1.1), (.35, 12, 1.1), (0, 9.4, 1.0)])
    tower(p(.47), Y + 5, 2.2, 10.6, 5.6, roof2, [(0, 8, 1), (-.4, 4, .9)])
    tower(p(.17), Y + 6, 1.5, 6.4, 3.8, roof, [(0, 4.6, .8)])
    wall(p(.36), Y, p(.27), Y - 1.6, 6.2)
    wall(p(.24), Y - 1, p(.175), Y + 5, 4.6)
    wall(p(.52), Y + 4, p(.4), Y + 1, 6.6)
    for q in (.30, .333):
        window(p(q), Y - 1.75, gz(0, Y) + 1.2, 0, 0, 1.5)
# low wall and gate far behind the lawn
wall(X(.33, 72), 72, X(.67, 72), 72, 3.0)
for s in (-1, 1):
    tower(s * 3.4, 71, 1.15, 5.2, 3.0, roof, [(0, 3.6, .7)])
extrude_shape([(-1.7, 0), (-1.7, 2)] + [(1.7 * math.cos(math.pi - math.pi * i / 14), 2 + 1.5 * math.sin(math.pi * i / 14)) for i in range(1, 14)] + [(1.7, 2), (1.7, 0)], .4, win, .02, (0, 71.1, gz(0, 71) - .2))

# festival tents
def tent(x, y, r, h, c1, c2):
    z = gz(x, y); ma, mb = mat('t1', c1, .75), mat('t2', c2, .75); n = 16
    for i in range(n):
        a0, a1 = 6.283 * i / n, 6.283 * (i + 1) / n
        v = []
        for a in (a0, a1):
            for rr, zz in ((r, 0), (r * 1.02, h * .42), (r * 1.14, h * .4), (r * .5, h * .72), (.05, h)):
                v.append((x + rr * math.cos(a), y + rr * math.sin(a), z + zz))
        mesh('tent', v, [(0, 5, 6, 1), (2, 7, 8, 3), (3, 8, 9, 4)], ma if i % 2 else mb)
        m = 6.283 * (i + .5) / n; ball(r * .13, (x + r * 1.13 * math.cos(m), y + r * 1.13 * math.sin(m), z + h * .4), ma if i % 2 else mb, (1, 1, .8), seg=12)
    ball(.16, (x, y, z + h + .1), gold)
    point((x, y - r * 1.5, z + 1.6), 160 if night else 60, (1, .7, .38), .4)


for x, y, r, h, a, b in [(-15.5, 44, 2.3, 5.0, '#d6456b', '#fff0de'), (-11.2, 49, 1.8, 4.1, '#3f79c9', '#fff0de'), (-18.5, 38, 1.7, 3.9, '#e39a2d', '#fff0de'),
                         (15.5, 44, 2.3, 5.0, '#7a4cc0', '#fff0de'), (11.2, 49, 1.8, 4.1, '#2fa07a', '#fff0de'), (18.3, 38, 1.7, 3.9, '#d6456b', '#fff0de')]:
    tent(x, y, r, h, a, b)
trunk = mat('trunk', '#7a5236', .9, bump=.5, scale=5)
g1 = [foliage('g1', '#4c8a4a', '#86b85a'), foliage('g2', '#3e7a58', '#6fa562')]
tr = leaf_blob_tree('ta', [(0, 0, 4.0, 1.7), (-1.1, .1, 3.3, 1.2), (1.15, 0, 3.4, 1.25), (.2, .2, 5.1, 1.1)], g1, trunk, seed=1)
rnd = random.Random(4)
for x, y, s in [(-24, 41, 1.2), (24, 41, 1.2), (-27, 50, 1.3), (27, 50, 1.3), (-8, 58, .8), (8, 58, .8), (-21.5, 31, .95), (21.5, 31, .95), (-31, 60, 1.4), (31, 60, 1.4)]:
    plant(tr, (x, y, gz(x, y)), s, x)
for k in range(9):
    y = 14 + k * 6
    for s in (-1, 1):
        x = 1.6 * math.sin((y - 7) / 62 * 4) + s * 3.0; z = gz(x, y)
        cyl(.05, 1.5, (x, y, z + .75), m=stone2, seg=8); ball(.2, (x, y, z + 1.6), win, seg=16)
        point((x, y, z + 1.6), 55 if night else 22, (1, .72, .4), .2)
tg = [tuft(foliage('t%d' % i, a, b), 10, .4, i) for i, (a, b) in enumerate([('#5c9450', '#a3c465'), ('#4c8656', '#86b264')])]
fl = [flower(mat('fp%d' % i, c, .6, sss=.2), mat('h', '#ffcf3d', .6), mat('st', '#3f8a3a', .8)) for i, c in enumerate(['#ffd9ea', '#ffe27a', '#c9b0ff'])]
for i in range(14000):
    y = 8 + 42 * rnd.random() ** 1.7; x = rnd.uniform(-1, 1) * (4 + y * .52)
    if abs(x - 1.6 * math.sin((y - 7) / 62 * 4)) < 2.4:
        continue
    plant(rnd.choice(fl) if i % 17 == 0 else [rnd.choice(tg)], (x, y, gz(x, y) - .02), rnd.uniform(.7, 1.4), rnd.random() * 6)
if night:
    set_world((.17, .18, .55), .55)
    sun((math.radians(52), 0, math.radians(-38)), .95, (.55, .65, 1), .08)
else:
    set_world((.62, .42, .66), .85)
    sun((math.radians(70), 0, math.radians(55)), 2.7, (1, .62, .42), .08)
    sun((math.radians(76), 0, math.radians(200)), 2.2, (1, .5, .4), .1)
for s in (-1, 1):
    for q in (.38, .25, .315):
        area((X(.5 + s * q), Y - 9, .6), (X(.5 + s * q), Y, 8), 1.5, 330 if night else 420, (1, .72, .45))
camera((0, 0, 3.0), fov=50, size=(1920, 1080), rot=(math.pi / 2, 0, 0), shift=(0, (850 - 540) / 1920))
sc = bpy.context.scene
sc.render.use_border = sc.render.use_crop_to_border = True
sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 0, 1, 0, 900 / 1080
shoot('castle-night' if night else 'castle-sunset')
