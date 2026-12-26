"""The hilltop the Starfall heroes stand on, by moonlight: snow, grass and autumn.
blender -b --factory-startup -P tools/star-hero-art/knoll.py -- <outdir> [quick]   then pack.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
from kit import *

LOOKS = {'snow': ('#e9efff', None), 'grass': ('#4f9a45', ('#5fae4c', '#7cc257', '#3f8a44')), 'autumn': ('#a8893a', ('#c39a3e', '#d5a94a', '#8f8a3c'))}
ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)
rnd = random.Random(4)
bumps = [(rnd.uniform(-10, 10), rnd.uniform(-5, 2), rnd.uniform(.7, 2.2), rnd.uniform(.03, .11)) for _ in range(46)]


def height(x, y):
    z = -.011 * x * x - (.05 * y * y if y > 0 else .035 * y * y) + sum(h * math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)) for a, b, r, h in bumps)
    return z


# the hero's own steps up through the snow
STEPS = [(.35 + .045 * k * k * .9 + (.13 if k % 2 else -.13), -.95 - .42 * k) for k in range(12)]


def snow(x, y):
    dent = sum(math.exp(-(((x - a) / .085) ** 2 + ((y - b) / .15) ** 2) ** 2) for a, b in STEPS if abs(x - a) < .3 and abs(y - b) < .45)
    return height(x, y) * 1.25 + .035 * math.sin(x * 1.1 + y * 1.9) + .02 * math.sin(x * 2.7 - y * 1.3) - .1 * dent


for look_name, (ground, blades) in LOOKS.items():
    if ONLY and look_name not in ONLY: continue
    reset(120); set_world((.3, .36, .72), .55)
    nx, ny = (260, 120) if blades else (900, 420)
    v = [(-11 + 22 * i / nx, -7 + 11 * j / ny, 0) for j in range(ny + 1) for i in range(nx + 1)]
    v = [(x, y, height(x, y) if blades else snow(x, y)) for x, y, _ in v]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh('knoll', v, f, mat('ground', ground, .9, bump=.35 if not blades else .2, scale=5, vary=.05 if not blades else .3, sss=.2 if not blades else 0), True)
    if blades:
        kinds = []
        for c in blades:
            m = mat('blade' + c, c, .7); vv, ff = [], []
            for k in range(6):
                a = k * 1.05 + rnd.random(); l = rnd.uniform(.14, .27); s = .02; n = len(vv); lean = rnd.uniform(.03, .1)
                vv += [(-s * math.sin(a), s * math.cos(a), 0), (s * math.sin(a), -s * math.cos(a), 0), (lean * math.cos(a), lean * math.sin(a), l)]; ff.append((n, n + 1, n + 2))
            o = mesh('t', vv, ff, m); o.location = (0, 90, 0); kinds.append(o.data)
        for _ in range(11000):
            x, y = rnd.uniform(-10, 10), rnd.uniform(-6.5, 3.2)
            o = bpy.data.objects.new('t', rnd.choice(kinds)); bpy.context.scene.collection.objects.link(o)
            o.location = (x, y, height(x, y) - .01); o.rotation_euler = (0, 0, rnd.uniform(0, 6)); q = rnd.uniform(.7, 1.25); o.scale = (q, q, q)
    for _ in range(34 if blades else 0):
        x, y = rnd.uniform(-9.5, 9.5), rnd.uniform(-5, 2.4)
        if abs(x) < 5 and y > -1: continue
        ball(rnd.uniform(.05, .13), (x, y, height(x, y) + .02), mat('stone', '#8f93b8', .8), (1.2, 1, .7), seg=16)
    area((7, 6, 9), (0, 0, 0), 5, 2300, (.72, .82, 1)); area((-8, -7, 8), (0, -2, 0), 6, 900, (.6, .66, 1)); area((0, 2, 5), (0, -1, 0), 5, 260, (.8, .86, 1))
    camera((0, -20, 9.4), (0, -1.9, -.55), ortho=17.4, size=(1800, 700)); shoot('knoll-' + look_name)
