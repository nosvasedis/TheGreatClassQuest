"""The scenery of Hero Duels, sculpted and lit in Blender. Nothing here runs in the app: it only shows the pictures.
    blender -b --factory-startup -P tools/duel-art/sculpt.py -- <outdir> [quick] [piece ...]"""
import bpy, math, os, random, sys
from mathutils import Vector, noise

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(ARGS[0]); QUICK = 'quick' in ARGS; ONLY = [a for a in ARGS[1:] if a != 'quick']
os.makedirs(OUT, exist_ok=True)
TEAMS = dict(fox='#f97316', dolphin='#0ea5e9', turtle='#10b981', bee='#f0b414', unicorn='#8b5cf6', ladybird='#e11d48')
TAU = math.tau


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def start(sky=('#cfe2ff', .75), samples=128):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    pr = bpy.context.preferences.addons['cycles'].preferences
    try:
        pr.compute_device_type = 'OPTIX'; pr.get_devices()
        for d in pr.devices: d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
    sc.cycles.samples = 32 if QUICK else samples; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.42
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*lin(sky[0]), 1); bg.inputs[1].default_value = sky[1]


def mat(colour, rough=.6, metal=0, vary=0, scale=3, bump=0, sheen=0, emit=0, stretch=(1, 1, 1)):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); c = lin(colour)
    p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if sheen:
        p.inputs['Sheen Weight'].default_value = sheen; p.inputs['Sheen Roughness'].default_value = .35
        p.inputs['Sheen Tint'].default_value = (*[min(1, x * 1.6 + .25) for x in c], 1)
    if emit: p.inputs['Emission Color'].default_value = (*c, 1); p.inputs['Emission Strength'].default_value = emit
    if vary or bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); nz = nt.nodes.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = stretch; nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], nz.inputs['Vector'])
        if vary:
            r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
            e[0].position = .32; e[1].position = .68
            e[0].color = (*[x * (1 - vary) for x in c], 1); e[1].color = (*[min(1, x * (1 + vary * .6)) for x in c], 1)
            nt.links.new(nz.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
        if bump:
            b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .06
            nt.links.new(nz.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
    return m


gold = lambda: mat('#f5b93c', .26, 1, .12, 2)
marble = lambda: mat('#fff3e2', .42, 0, .08, 1.4, .08)


def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new('o'); me.from_pydata(v, [], f); me.update(); me.materials.append(m)
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = smooth
    return o


def soft(o, m, bevel=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    return o


def box(size, at, m, bevel=.06, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return soft(o, m, bevel)


def ball(r, at, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=at); o = bpy.context.object; o.scale = scale
    return soft(o, m)


def torus(R, r, at, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=20, location=at, rotation=rot)
    return soft(bpy.context.object, m)


def turn(profile, m, at=(0, 0, 0), seg=128, wave=None):
    v = [((r + (wave(a) if wave else 0)) * math.cos(a), (r + (wave(a) if wave else 0)) * math.sin(a), z) for a in [TAU * i / seg for i in range(seg)] for r, z in profile]
    n = len(profile); f = [(i * n + k, (i + 1) % seg * n + k, (i + 1) % seg * n + k + 1, i * n + k + 1) for i in range(seg) for k in range(n - 1)]
    o = mesh(v, f, m); o.location = at
    b = o.modifiers.new('b', 'BEVEL'); b.width = .035; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .6
    return o


def rope(points, r, m):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5
    s = c.splines.new('NURBS'); s.points.add(len(points) - 1); s.use_endpoint_u = True; s.order_u = 3
    for i, p in enumerate(points): s.points[i].co = (*p, 1)
    o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m)


def lamp(at, to, size, power, colour='#ffffff'):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.size = size; l.color = lin(colour)
    o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)


def shoot(name, to, up, wide, size, back=60):
    """From `back` away, looking `up` units down on `to`; the picture is `wide` units across."""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc = bpy.context.scene; sc.collection.objects.link(o); sc.camera = o
    o.location = (to[0], to[1] - back, to[2] + up); d = Vector(to) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    c.sensor_fit = 'HORIZONTAL'; c.angle = 2 * math.atan(wide / 2 / d.length); c.clip_end = 400
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.resolution_percentage = 50 if QUICK else 100
    sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('DONE', name)


def velvet(c='#7d35d6'): return mat(c, .72, 0, .1, .6, 0, .9)


def dais(colour, r=3):
    s = marble(); g = gold()
    turn([(r * 1.16, 0), (r * 1.16, .34), (r * 1.02, .44)], s)
    torus(r * 1.04, .13, (0, 0, .52), g)
    turn([(r * .98, .5), (r * .95, 1.0), (r * .97, 1.72)], velvet(colour))
    for i in range(18): ball(.15, (math.cos(i / 18 * TAU) * r * .965, math.sin(i / 18 * TAU) * r * .965, 1.12), g)
    torus(r * 1.01, .15, (0, 0, 1.76), g)
    turn([(r * 1.0, 1.82), (r * 1.05, 1.9), (r * 1.05, 2.02), (r * .98, 2.12), (r * .8, 2.14), (0, 2.14)], s)
    torus(r * .8, .035, (0, 0, 2.15), g)


def light(at=(0, 0, 0)):
    x, y, z = at
    lamp((x - 14, y - 22, z + 24), at, 12, 9500, '#fff0d8'); lamp((x + 18, y - 16, z + 8), at, 14, 2600, '#d9c8ff'); lamp((x + 6, y + 18, z + 14), at, 10, 4200, '#ffe2ef')


def isle(colour, stage=True, seed=4, gems=True):
    start(('#dfe6ff', .8)); light(); random.seed(seed); off = Vector((seed * 3.7 - 14.8, 0, 0))
    n, rings = 96, 34; v, f = [], []
    for i in range(rings + 1):
        k = i / rings; base = 4.5 * (1 - k ** 1.5) ** .72 if k < 1 else .05
        for j in range(n):
            a = TAU * j / n; d = Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, k * 3.6)) + off
            q = max(.05, base * (1 + .32 * noise.noise(d) + .17 * noise.noise(d * 2.7) + .06 * noise.noise(d * 6)))
            v.append((math.cos(a) * q, math.sin(a) * q, -k * 6.4 + .35 * noise.noise(d * 2)))
    for i in range(rings):
        for j in range(n): f.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    mesh(v, f, mat('#dcb39c', .8, 0, .26, .9, .8, .25, stretch=(.6, .6, 2.2)))
    top = [(0, 0, .5)]; tf = []
    for ring, (k, z) in enumerate([(.5, .5), (.86, .42), (1.05, .18), (1.09, -.12), (1.05, -.42), (.95, -.55)]):
        for j in range(n):
            x, y, _ = v[j]; drip = .42 * noise.noise(Vector((x * 1.5, y * 1.5, 3))) if ring > 2 else 0; top.append((x * k, y * k, z + drip * 1.8))
    for j in range(n): tf.append((0, 1 + j, 1 + (j + 1) % n))
    for r in range(5):
        for j in range(n): tf.append((1 + r * n + j, 1 + (r + 1) * n + j, 1 + (r + 1) * n + (j + 1) % n, 1 + r * n + (j + 1) % n))
    mesh(top, tf, mat('#7fcb4c', .9, 0, .25, 2.5, .5, .4))
    greens = [mat(c, .85, 0, .25, 4, .4, .4) for c in ('#5fb542', '#7cc94e', '#95d962')]
    pets = [mat(c, .6) for c in ('#ffffff', '#ffc4da', '#ffe07a', '#ff9cbc')]; heart = mat('#ffc83a', .5)
    for i in range(80):
        a = random.uniform(0, TAU); r = random.uniform(3.75, 4.5); x, y = math.cos(a) * r, math.sin(a) * r; s = random.uniform(.2, .42)
        ball(s, (x, y, .4), greens[i % 3], (1, 1, .85))
        if i % 2 == 0:
            fz = .42 + s; m = pets[i // 2 % 4]
            for p in range(5): ball(.1, (x + math.cos(p / 5 * TAU) * .12, y - .15, fz + math.sin(p / 5 * TAU) * .12), m, (1, .5, 1))
            ball(.075, (x, y - .2, fz), heart)
    # Crystals of the team's colour growing out of the rock, facing the class.
    if gems:
        gem = mat(colour, .1, 0, .12, 1.2, 0, 0, .55)
        for turn_, k, size in ((-1.15, .3, .8), (-.95, .37, .5), (.35, .5, .95), (.12, .57, .55), (.62, .42, .45), (-.45, .7, .6), (1.2, .26, .55)):
            i = int(k * rings); j = int(((turn_ - math.pi / 2) % TAU) / TAU * n) % n; p = Vector(v[i * n + j]); out = Vector((p.x, p.y, -1.1)).normalized()
            o = turn([(.01, -.5 * size), (.3 * size, -.3 * size), (.34 * size, 1.0 * size), (.01, 1.55 * size)], gem, p - out * .1, 6); o.rotation_euler = out.to_track_quat('Z', 'Y').to_euler(); o.modifiers.clear()
            for q in o.data.polygons: q.use_smooth = False
    if stage:
        names = set(bpy.data.objects.keys()); dais(colour)
        for o in bpy.data.objects:
            if o.name not in names: o.location.z += .42


def castle():
    """The castle in the sky, far behind the duel."""
    isle('#8fd0ff', False, 7)
    wall = mat('#fff0da', .7, 0, .08, 2, .15); g = gold(); win = mat('#ffd98a', .4, emit=1.2); roofs = [mat(c, .5, 0, .14, 3, .2, .3) for c in ('#5c92ee', '#9470f0')]
    def tower(x, y, r, h, roof):
        turn([(r, 0), (r * .94, h), (r * 1.14, h + r * .25), (r * 1.14, h + r * .5)], wall, (x, y, .4), 48); torus(r * 1.15, r * .07, (x, y, .42 + h + r * .3), g)
        turn([(r * 1.42, 0), (r * .6, r * 1.7), (.02, r * 3.5)], roof, (x, y, .4 + h + r * .45), 48); ball(r * .16, (x, y, .4 + h + r * 4), g)
        for z in (h * .45, h * .8): box((r * .34, .2, r * .7), (x, y - r * .97, .4 + z), win, .08)
    tower(0, 1.2, 1.1, 5.6, roofs[1]); tower(-1.95, .4, .8, 3.8, roofs[0]); tower(1.95, .4, .85, 4.3, roofs[0]); tower(-3.2, -.7, .6, 2.3, roofs[1]); tower(3.2, -.7, .6, 2.5, roofs[1])
    box((6.2, 1.1, 1.9), (0, -.9, 1.2), wall, .06); [box((.42, 1.15, .4), (-2.7 + i * .9, -.9, 2.3), wall, .05) for i in range(7)]
    turn([(.62, 0), (.62, 1.0), (.5, 1.35), (.3, 1.55), (.01, 1.62)], mat('#a86d3e', .6, 0, .2, 2, .2), (0, -1.25, .5), 40); o = torus(.72, .09, (0, -1.5, 1.35), g, (math.pi / 2, 0, 0))
    for x in (-2.2, 2.2): box((.75, .1, 1.2), (x, -1.5, 1.35), velvet('#ef6d9a'), .04); box((.75, .13, .1), (x, -1.52, 1.95), g, .03)


def grove():
    """A blossom isle with a cottage, for the distance."""
    isle('#c9a2ff', False, 9); trunk = mat('#9a6a45', .8, 0, .2, 3, .3)
    for x, y, s, c in ((-2.5, .3, 1.15, '#ffb6d3'), (2.6, .6, 1.0, '#ffd0e2'), (1.2, 2, 1.3, '#f79fc6'), (-1, 2.2, 1, '#ffc3da')):
        turn([(.2 * s, 0), (.13 * s, 1.6 * s)], trunk, (x, y, .4), 20); m = mat(c, .85, 0, .2, 3, .6, .5)
        for dx, dz, r in ((0, 2.3, .95), (-.65, 1.9, .7), (.65, 1.95, .72), (.2, 2.9, .65), (-.3, 2.7, .6)): ball(r * s, (x + dx * s, y - .1 * dz, .4 + dz * s), m)
    box((1.9, 1.5, 1.3), (0, -.9, 1), mat('#fff0da', .7, 0, .08, 2, .15), .06)
    for k in (-1, 1): o = box((1.55, 2, .16), (k * .62, -.9, 2.02), mat('#8d6be8', .55, 0, .14, 4, .3), .05, (0, k * .72, 0))
    box((.45, .1, .75), (0, -1.68, .75), trunk, .04); [box((.32, .1, .34), (x, -1.68, 1.15), mat('#ffd98a', .4, emit=1.2), .03) for x in (-.6, .6)]


def crown():
    start(('#fff2dc', .7)); light((0, 0, 1)); g = gold(); n = 8
    turn([(2.05, 0), (2.2, .08), (2.2, .75), (2.05, .85)], g); torus(2.18, .1, (0, 0, .08), g); torus(2.18, .1, (0, 0, .78), g)
    v, f = [], []; m = 160
    for i in range(m):
        a = TAU * i / m; w = abs(((i / m * n) % 1) - .5) * 2; z = .8 + 1.75 * w ** 1.5
        for r, q in ((2.1, .8), (2.1 + .32 * (z - .8), z)): v.append((math.cos(a) * r, math.sin(a) * r, q))
    for i in range(m): j = (i + 1) % m; f.append((i * 2, j * 2, j * 2 + 1, i * 2 + 1))
    o = mesh(v, f, g); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .14
    for i in range(n):
        a = TAU * i / n; ball(.24, (math.cos(a) * 2.68, math.sin(a) * 2.68, 2.72), g)
        b = a + TAU / n / 2; ball(.2, (math.cos(b) * 2.22, math.sin(b) * 2.22, .43), mat(['#ff4f7d', '#49b6ff', '#3fd694', '#a86bff'][i % 4], .08, emit=.25), (1, 1, 1.25))
    ball(1.95, (0, 0, .8), velvet('#d43a6d'), (1, 1, .75)); box((9, 9, 3), (0, 0, -1.52), g).is_holdout = True


def sword(colour):
    """One sword, point up; the page crosses two of them."""
    start(('#eaf0ff', .85)); light((0, 0, 0)); steel = mat('#eef3ff', .16, .85); g = gold()
    mesh([(-.4, 0, 0), (0, -.16, 0), (.4, 0, 0), (0, .16, 0), (-.33, 0, 5.6), (0, -.14, 5.6), (.33, 0, 5.6), (0, .14, 5.6), (0, 0, 6.7)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)], steel, False)
    rope([(-1.45, 0, .45), (-1.1, 0, -.12), (0, 0, -.18), (1.1, 0, -.12), (1.45, 0, .45)], .19, g); [ball(.3, (s * 1.45, 0, .5), g) for s in (-1, 1)]
    turn([(.19, -1.8), (.23, -1), (.19, -.15)], velvet(colour)); [torus(.21, .045, (0, 0, -1.6 + i * .3), g) for i in range(5)]
    ball(.4, (0, 0, -2.05), g); ball(.3, (0, -.24, -.12), mat(colour, .08, emit=.5))


def star():
    start(('#fff2dc', .8)); light((0, 0, 0)); g = mat('#ffc53d', .2, 1, .08, 2); v, n = [], 10
    for i in range(n): a = TAU * i / n + math.pi / 2; r = 2 if i % 2 == 0 else .98; v.append((math.cos(a) * r, 0, math.sin(a) * r))
    v += [(0, -.75, 0), (0, .75, 0)]; o = mesh(v, [(i, (i + 1) % n, n) for i in range(n)] + [((i + 1) % n, i, n + 1) for i in range(n)], g, False)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .16; b.segments = 5
    for p in o.data.polygons: p.use_smooth = True


def laurel():
    start(('#fff2dc', .75)); light((0, 0, 0)); g = gold()
    for s in (-1, 1):
        stem = [(s * math.sin(t) * 3, 0, -math.cos(t) * 3) for t in [.12 + i / 24 * 2.25 for i in range(25)]]; rope(stem, .07, g)
        for i in range(1, 12):
            t = .12 + i / 11.5 * 2.25; p = Vector((s * math.sin(t) * 3, 0, -math.cos(t) * 3)); along = Vector((s * math.cos(t), 0, math.sin(t))); out = Vector((s * math.sin(t), 0, -math.cos(t)))
            for side in (1, -1):
                d = (along * 1.0 + out * side * .75 + Vector((0, -.25, 0))).normalized(); L = 1.12 - i * .025; o = ball(.5, p + d * L * .55, g, (.34, .13, L)); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    ball(.24, (0, -.15, -3), g)


jobs = {}
for key, c in dict(TEAMS, pearl='#cdbcf2').items(): jobs['isle-' + key] = lambda c=c, k=key: (isle(c), shoot('isle-' + k, (0, 0, -1.75), 17, 11.4, (640, 640)))
jobs['castle'] = lambda: (castle(), shoot('castle', (.1, 0, 1.9), 9, 11.9, (620, 1010)))
jobs['grove'] = lambda: (grove(), shoot('grove', (0, 0, -.9), 13, 11.4, (440, 460)))
jobs['crown'] = lambda: (crown(), shoot('crown', (0, 0, 1.3), 16, 6.6, (420, 332)))
jobs['sword-a'] = lambda: (sword('#3fa4f4'), shoot('sword-a', (0, 0, 2.1), 0, 3.8, (200, 505)))
jobs['sword-b'] = lambda: (sword('#f4608f'), shoot('sword-b', (0, 0, 2.1), 0, 3.8, (200, 505)))
jobs['star'] = lambda: (star(), shoot('star', (0, 0, 0), 3, 4.5, (200, 200)))
jobs['laurel'] = lambda: (laurel(), shoot('laurel', (0, 0, .1), 0, 8.6, (560, 540)))
for name, job in jobs.items():
    if not ONLY or any(name.startswith(o) for o in ONLY): job()
