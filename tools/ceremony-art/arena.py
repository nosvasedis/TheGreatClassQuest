"""The amphitheatre behind the Classic Arena. Two light passes (moonlight, torchlight) in plain white,
so the app can colour each with the month's own sky and fire; and two halves of the crowd on their own."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(7)
sc = reset(200)

AX, AY = 27.0, 36.0
stone = mat('stone', '#cdb9a4', 0.8, bump=0.5, scale=1.6, vary=0.18)
stone2 = mat('stone2', '#b59c88', 0.85, bump=0.5, scale=0.9, vary=0.3)
dark = mat('dark', '#5d4a48', 0.9)
sand = mat('sand', '#d3b48c', 0.95, bump=0.45, scale=2.2, vary=0.13)
trim = mat('trim', '#e7b75c', 0.35, 0.8)


def at(t, extra=0.0):
    """A point on the arena's oval; t is the angle from straight ahead, extra moves outwards."""
    return ((AX + extra) * math.sin(t), (AY + extra) * math.cos(t))


def ring(profile, m, a0=-1.75, a1=1.75, seg=220, name='ring'):
    v, f = [], []
    n = len(profile)
    for i in range(seg + 1):
        t = a0 + (a1 - a0) * i / seg
        for off, z in profile:
            x, y = at(t, off)
            v.append((x, y, z))
    for i in range(seg):
        for k in range(n - 1):
            f.append((i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k))
    return mesh(name, v, f, m)


# floor, with an inlaid ring of paler stone
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=60, fill_type='NGON')
finish(bpy.context.object, sand, smooth=False)
for R, w in ((15.5, .45), (14.3, .16)):
    torus(R, w, (0, 4, -w * 0.82), m=stone)

WALL = 4.2
ring([(0, 0), (0, 0.5), (-0.35, 0.5), (-0.35, 0), ], stone2)
ring([(0, 0.5), (0.05, WALL), (-0.4, WALL + 0.02), (-0.4, WALL + 0.45), (0.7, WALL + 0.45)], stone)
ring([(-0.43, WALL + 0.14), (-0.43, WALL + 0.32)], trim)
TIERS, RISE, DEPTH = 7, 1.05, 1.75
prof = [(0.7, WALL + 0.45), (0.7, WALL - 0.1)]
for k in range(TIERS):
    prof += [(0.7 + k * DEPTH, WALL - 0.1 + k * RISE), (0.7 + (k + 1) * DEPTH, WALL - 0.1 + k * RISE)]
prof.append((0.7 + TIERS * DEPTH, WALL + TIERS * RISE + 0.4))
ring(prof, stone)
TOP = WALL + TIERS * RISE + 0.4
BACK = 0.7 + TIERS * DEPTH


# colonnade: arches cut in a curved wall, so the night sky shows through
def arch_panel(t0, t1, z0, h, off, m, depth=1.1, pier=0.2):
    """One bay with a round arch, built as a strip round the opening."""
    n = 14
    outer, inner = [], []
    tw = t1 - t0
    ia, ib = t0 + tw * pier, t1 - tw * pier
    spring = h * 0.52
    pts = [(ia, 0.0), (ia, spring)]
    for i in range(1, n):
        a = math.pi * (1 - i / n)
        pts.append(((ia + ib) / 2 + (ib - ia) / 2 * math.cos(a), spring + h * 0.27 * math.sin(a)))
    pts += [(ib, spring), (ib, 0.0)]
    top = [(t0, 0.0), (t0, spring)] + [(t0 + tw * i / n, h) for i in range(1, n)] + [(t1, spring), (t1, 0.0)]
    top[1] = (t0, h * 0.8)
    top[-2] = (t1, h * 0.8)
    v, f = [], []
    k = len(pts)
    for o2 in (off, off + depth):
        for lst in (pts, top):
            for t, z in lst:
                x, y = at(t, o2)
                v.append((x, y, z0 + z))
    for i in range(k - 1):
        f.append((i, i + 1, k + i + 1, k + i))
        f.append((2 * k + i, 2 * k + i + 1, i + 1, i))
        f.append((k + i, k + i + 1, 3 * k + i + 1, 3 * k + i))
    # fill the shoulder between the spring line and the straight top
    return mesh('arch', v, f, m)


BAYS = 44
H = 5.4
for b in range(BAYS):
    a0 = -1.6 + 3.2 * b / BAYS
    a1 = -1.6 + 3.2 * (b + 1) / BAYS
    arch_panel(a0, a1, TOP, H, BACK, stone)
    # a slim half column on each pier
    x, y = at(a0, BACK - 0.12)
    cyl(0.32, H * 0.86, (x, y, TOP + H * 0.43), m=stone, seg=20)
    box((0.9, 0.9, 0.3), (x, y, TOP + H * 0.86), (0, 0, -a0), stone2, 0.05)
ring([(BACK - 0.5, TOP + H), (BACK - 0.5, TOP + H + 0.55), (BACK + 1.4, TOP + H + 0.55)], stone2)
ring([(BACK - 0.2, TOP + H - 0.05), (BACK - 0.5, TOP + H)], stone2)
for b in range(BAYS * 2):
    if b % 2:
        continue
    t = -1.6 + 3.2 * (b + 0.5) / (BAYS * 2)
    x, y = at(t, BACK)
    box((1.0, 0.8, 0.7), (x, y, TOP + H + 0.9), (0, 0, -t), stone2, 0.08)

# stairs between the wedges of seats
STAIRS = [-1.25, -0.95, -0.62, -0.3, 0.3, 0.62, 0.95, 1.25]
for t in STAIRS:
    for k in range(TIERS * 2):
        off = 0.7 + k * DEPTH / 2
        x, y = at(t, off + DEPTH / 4)
        box((1.5, DEPTH / 2 + 0.05, RISE), (x, y, WALL - 0.45 + k * RISE / 2), (0, 0, -t), stone2, 0.03)

# gates and cloth in the arena wall
cloth = [mat('cl%d' % i, c, 0.85, bump=0.2, scale=2, vary=0.15) for i, c in enumerate(['#c9973c', '#a83a35'])]
gate_ts = [0.0] + [s * g for s in (-1, 1) for g in (0.42, 0.8, 1.12)]
for t in gate_ts:
    big = t == 0
    w, h = (4.4, 3.5) if big else (2.6, 2.7)
    x, y = at(t, -0.1)
    pts = [(-w / 2, 0), (-w / 2, h * 0.6)] + [(w / 2 * math.cos(math.pi * (1 - i / 16)), h * 0.6 + h * 0.4 * math.sin(math.pi * i / 16)) for i in range(1, 16)] + [(w / 2, h * 0.6), (w / 2, 0)]
    extrude_shape(pts, 0.3, dark, 0.02, (x, y, 0), (math.pi / 2, 0, -t))
    x, y = at(t, -0.3)
    rim = [(px * 1.0, 0, pz) for px, pz in pts]
    o = tube(rim, 0.24, stone2)
    o.location = (x, y, 0)
    o.rotation_euler = (0, 0, -t)
    if big:
        for i in range(-3, 4):
            o = cyl(0.07, 3.2, (x + i * 0.6, y, 1.6 if abs(i) < 3 else 1.1), m=trim, seg=12)
banner_ts = [s * g for s in (-1, 1) for g in (0.2, 0.61, 0.97, 1.27)]
for i, t in enumerate(banner_ts):
    x, y = at(t, -0.55)
    v, f = [], []
    for r in range(9):
        for c in range(7):
            u = c / 6 - 0.5
            z = 3.9 - r * 0.36 - (0.5 * (0.5 - abs(u)) * 1.2 if r == 8 else 0)
            v.append((u * 1.7, 0.12 * math.sin(c * 1.9 + r * 0.25), z))
    for r in range(8):
        for c in range(6):
            q = r * 7 + c
            f.append((q, q + 1, q + 8, q + 7))
    o = mesh('banner', v, f, cloth[i % 2], True)
    o.location = (x, y, 0)
    o.rotation_euler = (0, 0, -t)
    o = cyl(0.07, 2.1, (x, y, 3.95), (0, math.pi / 2, -t), trim, seg=12)

# little fire bowls round the rail
LAMPS = [-1.3, -1.1, -0.87, -0.7, -0.5, -0.28, -0.09, 0.09, 0.28, 0.5, 0.7, 0.87, 1.1, 1.3]
glow = mat('glow', (1, 1, 1), emit=5.0)
flames = []
lights = []
for t in LAMPS:
    x, y = at(t, -0.1)
    lathe([(0.0, 0.0), (0.12, 0.0), (0.1, 0.3), (0.42, 0.5), (0.5, 0.75), (0.4, 0.75)], trim, (x, y, WALL + 0.45), 24)
    flames.append(ball(0.34, (x, y, WALL + 1.45), glow, (0.8, 0.8, 1.5), seg=16))
    x2, y2 = at(t, -0.9)
    lights.append(point((x2, y2, WALL + 1.9), 420, r=0.5))
for t in [-1.6 + 3.2 * (b + 0.5) / BAYS for b in range(BAYS)]:
    x, y = at(t, BACK + 2.0)
    lights.append(point((x, y, TOP + 1.4), 170, r=0.6))

# crowd
tones = ['#c9a28a', '#b7a08f', '#d9c3a8', '#a98f9b', '#c7b4a0', '#bd9a7b', '#a6a0a8', '#d2b08c', '#9f8894', '#cbbba9']
body = random_mat('body', tones)
skin = random_mat('skin', ['#f0c8a4', '#d9a57c', '#a8744e', '#f3d2b4', '#7e563c'])


def person_mesh(arms):
    bpy.ops.object.select_all(action='DESELECT')
    parts = [ball(0.42, (0, 0, 0.55), body, (1, 0.75, 1.35), seg=16), ball(0.3, (0, 0, 1.38), skin, seg=16)]
    hair = ball(0.315, (0, 0.05, 1.46), body, (1, 1, 0.85), seg=16)
    parts.append(hair)
    if arms:
        for s in (-1, 1):
            parts.append(cyl(0.1, 0.8, (s * 0.52, 0, 1.45), (0, s * 0.35, 0), body, 0.09, 10))
            parts.append(ball(0.12, (s * 0.66, 0, 1.88), skin, seg=10))
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.object
    o.hide_render = True
    return o.data


people_meshes = [person_mesh(False), person_mesh(True), person_mesh(False)]
crowds = [[], []]
for k in range(TIERS):
    off = 0.7 + k * DEPTH + DEPTH * 0.5
    t = -1.45
    while t < 1.45:
        t += (0.95 + random.random() * 0.5) / 34
        if any(abs(t - s) < 0.034 for s in STAIRS) or random.random() < 0.07:
            continue
        x, y = at(t, off + random.uniform(-0.2, 0.2))
        o = bpy.data.objects.new('p', random.choice(people_meshes))
        sc.collection.objects.link(o)
        s = random.uniform(0.85, 1.12)
        o.location = (x, y, WALL - 0.1 + k * RISE)
        o.rotation_euler = (0, 0, -t + random.uniform(-0.3, 0.3))
        o.scale = (s, s, s * random.uniform(0.92, 1.1))
        crowds[random.random() < 0.5].append(o)

people = set(crowds[0] + crowds[1])
props = [o for o in sc.objects if o.type in ('MESH', 'CURVE') and o not in people and not o.hide_render]

SIZE = (1920, 1080)
cam = camera((0, -30, 6.4), fov=75, size=SIZE, rot=(math.pi / 2, 0, 0), shift=(0, (700 - 540) / 1920))
sc.render.use_border = True
sc.render.use_crop_to_border = True
sc.render.border_min_x, sc.render.border_max_x = 0, 1
sc.render.border_min_y, sc.render.border_max_y = 0, 760 / 1080

moon = sun((math.radians(48), 0, math.radians(-152)), 2.0, (0.94, 0.97, 1), 0.12)
front = area((-16, -26, 20), (0, 20, 5), 16, 5200)
key_l = point((-15.5, -8, 7.5), 2300, r=1)
key_r = point((15.5, -8, 7.5), 2300, r=1)


def light(which):
    torch = which == 'torch'
    set_world((0.8, 0.88, 1), 0.0 if torch else 0.42)
    moon.hide_render = front.hide_render = torch
    for l in lights + [key_l, key_r]:
        l.hide_render = not torch
    p = next(n for n in glow.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Emission Strength'].default_value = 3.0 if torch else 0.0


def layer(which):
    for i, group in enumerate(crowds):
        for o in group:
            o.hide_render = which != 'all' and which != i and which != 'arch'
            o.visible_camera = which in ('all', i)
    for o in props:
        o.is_holdout = which in (0, 1)


jobs = [a for a in ARGS[1:] if a != 'quick'] or ['arch', 'crowd']
for pas in ('moon', 'torch'):
    light(pas)
    if 'all' in jobs:
        layer('all'); shoot(f'arena-all-{pas}')
    if 'arch' in jobs:
        layer('arch'); shoot(f'arena-arch-{pas}')
    if 'crowd' in jobs:
        layer(0); shoot(f'arena-crowd-a-{pas}')
        layer(1); shoot(f'arena-crowd-b-{pas}')
