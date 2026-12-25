"""The hill where the Hero of the Day is crowned, by night and at sunrise, in four seasons.
Usage: blender -b --factory-startup -P tools/dawn-art/hill.py -- <outdir> [quick] [spring-night summer-dawn ...]
The sky is left clear: styles/hero_dawn.css paints it, so the sun can rise behind the hills."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ceremony-art'))
from nature import *

LOOK = {
    'spring': dict(near='#6bb84a', mid='#86c46a', leaves=[('#f29cc3', '#ffd9e8'), ('#5cab43', '#8fd45a')], tuft=[('#58ad3f', '#9ddb58'), ('#4aa04a', '#7fce58')], flowers=['#ff9cc8', '#fff4f8', '#ffd84d', '#c3a8ff']),
    'summer': dict(near='#57a63e', mid='#7cbd58', leaves=[('#3f9a3c', '#77c94d'), ('#6fb23a', '#b6de5a')], tuft=[('#4da23a', '#8fd350'), ('#3f9447', '#74c350')], flowers=['#ffd84d', '#fff6e0', '#ff8a5c']),
    'autumn': dict(near='#a99a45', mid='#c0a55a', leaves=[('#c9541f', '#f59a3c'), ('#d18a1f', '#f7c948')], tuft=[('#a89a3c', '#d9c25a'), ('#9a7f35', '#c9a24a')], flowers=['#f5a13c', '#e4622f']),
    'winter': dict(near='#eaf1ff', mid='#dfe9fb', leaves=[('#dbe6fb', '#ffffff'), ('#2f6b57', '#4f8f72')], tuft=[('#dfe8fa', '#ffffff')], flowers=[])
}


def near_z(x, y):
    """The crown of our hill: flat where the stone circle lies, falling away to the valley."""
    d = math.hypot(x * .62, y - 2)
    return -.055 * max(0, d - 4.2) ** 1.72 + .05 * math.sin(x * .9) * math.cos(y * .7) * min(1, max(0, d - 4) / 3)


def layer(cx, w, h, y0, base):
    return lambda x, y: base + sum(hh * math.exp(-((x - c) / ww) ** 2) for c, ww, hh in zip(cx, w, h)) - .004 * (y - y0) ** 2


def hill(season, dawn):
    sc = reset(110)
    L = LOOK[season]
    snow = season == 'winter'
    haze = '#f3b48f' if dawn else '#4b5b9c'

    def fade(c, k):
        a, b = hexc(c), hexc(haze)
        return tuple(x * (1 - k) + y * k for x, y in zip(a, b))
    grass = mat('grass', L['near'], .9, bump=.35, scale=.7, vary=.1 if snow else .22)
    mids = [mat('mid%d' % i, fade(L['mid'], k), .95, bump=.15, scale=.12, vary=.1) for i, k in enumerate((.12, .38, .62))]
    trunk = mat('trunk', '#7d5232', .9, bump=.5, scale=5, vary=.25)
    ground(near_z, -34, 34, -7, 26, 200, 100, grass)
    rows = [
        (layer((-40, 38, -8), (22, 24, 12), (9, 10, 1.6), 60, -15), -120, 120, 24, 84, mids[0]),
        (layer((-72, 76, 24, -26), (32, 34, 16, 14), (22, 24, 6, 5), 120, -17), -210, 210, 62, 150, mids[1]),
        (layer((-150, 140, -52, 60), (46, 52, 26, 24), (50, 54, 24, 21), 230, -19), -380, 380, 120, 270, mids[2]),
    ]
    for fn, x0, x1, y0, y1, m in rows:
        ground(fn, x0, x1, y0, y1, 200, 40, m)
    # solid ground under it all, so no sky shows between the hills
    ground(lambda x, y: -21 - .012 * max(0, y - 60), -400, 400, 14, 300, 8, 8, mids[1])
    # the river that will catch the first light
    water = mat('water', '#ffd9a0' if dawn else '#5f86d8', .16, .0, bump=.5, scale=.35, vary=.35, emit=.75 if dawn else .1)
    v, f = [], []
    for i in range(60):
        t = i / 59; y = 34 + 150 * t; x = 9 * math.sin(t * 7.5) * (1 - t * .7); w = 1.7 + 2.0 * t
        z = max(r[0](x, y) if r[2] <= y <= r[4] else -99 for r in [(fn, a, b, c, d) for fn, a, c, b, d in [(q[0], q[1], q[3], q[2], q[4]) for q in rows]]) + .25
        v += [(x - w, y, max(z, -15.2)), (x + w, y, max(z, -15.2))]
        if i: q = 2 * (i - 1); f.append((q, q + 1, q + 3, q + 2))
    mesh('river', v, f, water, True)

    greens = [foliage('f%d' % i, a, b) for i, (a, b) in enumerate(L['leaves'])]
    puffs = [(0, 0, 4.2, 1.7), (-1.2, .1, 3.5, 1.2), (1.25, 0, 3.6, 1.25), (.3, -.7, 3.4, 1.2), (.2, .2, 5.3, 1.1)]
    tall = [(0, 0, 3.8, 1.5), (-.9, .2, 4.6, 1.1), (.9, -.2, 4.8, 1.15), (0, 0, 5.7, .9)]
    trees = [leaf_blob_tree('ta', puffs, [greens[0]], trunk, seed=1), leaf_blob_tree('tb', tall, [greens[1]], trunk, seed=2)]
    # two old trees frame the stage; smaller ones step down the slope
    for x, y, k, s in [(-15.5, 5.5, 0, 1.55), (16, 5, 0, 1.5), (-20.5, 9, 1, 1.5), (21, 9.5, 1, 1.5), (-13, 12, 1, 1.0), (13.5, 12.5, 0, .95), (-24, 3, 0, 1.4), (25, 3, 1, 1.5)]:
        plant(trees[k], (x, y, near_z(x, y) - .2), s, x)
    rnd = random.Random(4)
    fn = rows[0][0]
    for _ in range(130):
        x = rnd.choice((-1, 1)) * rnd.uniform(9, 70); y = rnd.uniform(44, 62)
        plant(trees[rnd.choice((0, 1))], (x, y, fn(x, y) - .5), rnd.uniform(.6, 1.05), x)
    fn = rows[1][0]
    for _ in range(90):
        x = rnd.uniform(-120, 120); y = rnd.uniform(104, 122)
        if abs(x) > 14: plant(trees[rnd.choice((0, 1))], (x, y, fn(x, y) - .5), rnd.uniform(.8, 1.3), x)

    # the village in the valley
    wall = mat('wall', '#ffe9c9', .8); roofs = [mat('r%d' % i, '#f4f8ff' if snow else c, .8, vary=.1, scale=3) for i, c in enumerate(('#c4553b', '#5a6fb8', '#b9713a'))]
    win = mat('win', '#ffc65c', .4, emit=2 if dawn else 9)
    fn = rows[0][0]
    for i, (x, y) in enumerate([(-22, 47), (-17.5, 50), (-27, 50), (-31, 46), (-13.5, 46.5), (21, 48), (26, 46), (17, 50.5), (31, 50), (13.5, 46)]):
        z = fn(x, y) - .2; s = 1.0 + .25 * (i % 3)
        box((3 * s, 2.6 * s, 2.4 * s), (x, y, z + 1.1 * s), m=wall, bevel=.08)
        o = extrude_shape([(-2 * s, 0), (0, 1.9 * s), (2 * s, 0)], 3 * s, roofs[i % 3], .1); o.location = (x, y, z + 2.2 * s)
        for dx in (-.75, .75):
            box((.62 * s, .2, .8 * s), (x + dx * s, y - 1.36 * s, z + 1.15 * s), m=win, bevel=.03)
    # the castle on the far hill, left of the sunrise
    stone = mat('cstone', fade('#e6d3d9', .25), .85, bump=.1, scale=1); cone = mat('cone', fade('#f1f5ff' if snow else '#6d4fc0', .2), .6)
    fn = rows[1][0]; cx, cy = -47, 112; cz = fn(cx, cy) - 1
    for dx, dy, r, h in ((0, 0, 3.2, 17), (-6, 1, 2.4, 11), (6.2, 1, 2.5, 12.5), (-11.5, 2, 2, 7.5), (11.5, 2, 2, 8), (2.8, -2, 1.7, 13.5)):
        cyl(r, h + 6, (cx + dx, cy + dy, cz + h / 2 - 3), m=stone, seg=32)
        cyl(r * 1.35, r * 2.6, (cx + dx, cy + dy, cz + h + r * 1.3), m=cone, r2=.02, seg=32)
        cyl(r * 1.18, .8, (cx + dx, cy + dy, cz + h - .2), m=stone, seg=32)
        for a in (-.5, .45):
            box((.7, .5, 1.5), (cx + dx + r * math.sin(a), cy + dy - r * math.cos(a), cz + h * .72 + a), m=win, bevel=.03)
    box((22, 2, 7), (cx, cy + 1.6, cz + 1.6), m=stone, bevel=.1)

    # the stone circle with its golden sun
    slab = mat('slab', '#d9d2dc' if not snow else '#cfd6ea', .7, bump=.45, scale=2.2, vary=.16)
    gold = mat('gold', '#f3a521', .25, .92, bump=.05, scale=5)
    lathe([(0, .16), (3.9, .16), (4.02, .12), (4.05, -.6)], slab, (0, 2, 0))
    lathe([(4.1, .02), (4.75, .02), (4.85, -.04), (4.85, -.6)], slab, (0, 2, 0))
    for R, w in ((3.55, .05), (1.55, .045)): torus(R, w, (0, 2, .165), m=gold)
    for i in range(16):
        a = 2 * math.pi * i / 16; big = i % 2 == 0
        o = extrude_shape([(-.2 if big else -.12, 1.75), (0, 3.3 if big else 2.7), (.2 if big else .12, 1.75)], .03, gold, .015, rot=(0, 0, a)); o.location = (0, 2, .165)
    # four lanterns on posts
    iron = mat('iron', '#6a5636', .4, .8); glow = mat('lamp', '#ffc25a', .3, emit=3 if dawn else 22)
    for x, y in ((-6.4, .6), (6.4, .6), (-5.3, 5.2), (5.3, 5.2)):
        z = near_z(x, y)
        cyl(.07, 2.3, (x, y, z + 1.1), m=iron, seg=16); ball(.27, (x, y, z + 2.5), glow, (1, 1, 1.15), seg=24)
        lathe([(.34, 0), (.3, .06), (.05, .3), (0, .36)], gold, (x, y, z + 2.76), seg=24); lathe([(0, 0), (.24, 0), (.26, .06), (.2, .1)], gold, (x, y, z + 2.16), seg=24)
        point((x, y - .5, z + 2.4), 28 if dawn else 95, (1, .7, .36), .25)
    # grass and flowers
    tg = [tuft(foliage('t%d' % i, a, b), 10, .3 if snow else .42, i) for i, (a, b) in enumerate(L['tuft'])]
    stem = mat('stem', '#3f9a3a', .8); heart = mat('heart', '#ffcf3d', .6)
    fl = [flower(mat('fp%d' % i, c, .6, sss=.2), heart, stem) for i, c in enumerate(L['flowers'])]
    rnd = random.Random(9)
    for i in range(2500 if snow else 14000):
        y = -5.5 + 24 * rnd.random() ** 1.5; x = rnd.uniform(-1, 1) * (12 + (y + 6) * .9)
        if math.hypot(x, y - 2) < 4.95: continue
        z = near_z(x, y)
        if fl and i % 15 == 0: plant(rnd.choice(fl), (x, y, z), rnd.uniform(.8, 1.3), rnd.random() * 6)
        else: plant([rnd.choice(tg)], (x, y, z - .03), rnd.uniform(.6, 1.2), rnd.random() * 6)

    if dawn:
        set_world((1.0, .72, .58), .62)
        sun((math.radians(-77), 0, math.radians(4)), 5.2, (1, .66, .34), .05)
        sun((math.radians(52), 0, math.radians(-30)), 1.1, (1, .8, .72), .5)
    else:
        set_world((.2, .28, .72), .42)
        sun((math.radians(48), 0, math.radians(-42)), 1.05, (.62, .74, 1), .1)
        sun((math.radians(-60), 0, math.radians(30)), .6, (.5, .55, 1), .3)
    camera((0, -12.5, 5.0), fov=66, size=(1920, 1080), rot=(math.pi / 2, 0, 0), shift=(0, .035))
    r = sc.render; r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, 760 / 1080


want = [a for a in ARGS[1:] if '-' in a] or [f'{s}-{t}' for s in LOOK for t in ('night', 'dawn')]
for name in want:
    season, time = name.split('-'); hill(season, time == 'dawn'); shoot('hill-' + name)
