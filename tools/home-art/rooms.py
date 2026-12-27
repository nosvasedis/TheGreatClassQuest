"""The inside of the village's houses: eight rooms, one for each teacher (features/homeHouse/rooms.mjs says who lives where).
blender -b --factory-startup -P tools/home-art/rooms.py -- <outdir> [only=hearth,ship] [light=day,golden,night] [view=room,floor,foot] [w=1920] [samples=96]
Every room has the same camera, the same floor and the same free places, so the heroes, the class's banner and the month's things
fit into all of them. One unit is about as tall as a hero. The glass of the windows is left open: the live sky shows through.
The wall stands at y 0, the camera at y -17; x -10.3 .. 10.3 is what it sees of the wall."""
import sys, os, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'page-art'))
import props, scenes
from props import *
from props import PR
arg = lambda k, d: opt.get(k, d)
# ── Balls and boxes without Blender's slow operators: a room has thousands of them ──
import kit, bmesh
from mathutils import Matrix, Euler
_T = {}
def _shape(key, make):
    if key not in _T or key[0] not in bpy.data.meshes: me = bpy.data.meshes.new(key[0]); b = bmesh.new(); make(b); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.use_fake_user = True; _T[key] = me.name; q = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', q); _T[key + ('v',)] = q.reshape(-1, 3)
    return bpy.data.meshes[_T[key]], _T[key + ('v',)]
def _put(key, make, size, at, rot, mt):
    t, v = _shape(key, make); me = t.copy(); me.vertices.foreach_set('co', (v * np.array(size, np.float32)).ravel()); me.update(); mt and me.materials.append(mt); o = bpy.data.objects.new('q', me); o.location = at; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def ball(r, at=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    seg = 14 if r * max(scale) < .1 else 24 if r * max(scale) < .4 else 48; return _put((f'ball{seg}',), lambda b: bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg // 2, radius=1), [r * k for k in scale], at, rot, m)
def box(size, at=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=.03):
    o = _put(('box',), lambda b: bmesh.ops.create_cube(b, size=1), size, at, rot, m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    return o
for _m in (kit, scenes, props): _m.ball, _m.box = ball, box
EYE, FAR, W, TALL, SKYLINE = 3.2, 17.0, 20.6, 1 / 2.1, .325   # how wide the wall is seen, the picture's height for its width, where the eye's height stands in it
HOUR = 'day'
# hour: window light (hue, power), sun through the window (hue, power, from), fill from our side (hue, power), world, lamps
HOURS = {
    'day':    (('#e6f1ff', 520), ('#fff0cf', 3.6, (2.6, 7, 6.2)), ('#fff2dc', 900), ('#f4ecdf', .62), .55),
    'golden': (('#ffd0a0', 420), ('#ffb468', 5.0, (4.2, 7, 3.6)), ('#ffe0b8', 720), ('#f7d9bb', .52), 1.0),
    'night':  (('#6f8cff', 170), ('#8ea6ff', .7, (2.6, 7, 6.2)), ('#ffcf9a', 430), ('#75659a', .36), 2.3),
}
def lampk(): return HOURS[HOUR][4]
def begin_room(rx=1920, ry=914):
    scenes.begin('#ffffff', '#ffffff', '#ffffff', '#ffffff', .01, 1, (0, -1, 1), .001)
    s = bpy.context.scene; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = rx, ry; s.cycles.samples = int(arg('samples', 96)); s.cycles.max_bounces = 7
    s.view_settings.view_transform = 'Standard'
    w = s.world.node_tree; bg = next(n for n in w.nodes if n.type == 'BACKGROUND'); [w.links.remove(l) for i in bg.inputs for l in list(i.links)]
    win, sun, fill, world, _ = HOURS[HOUR]; bg.inputs['Color'].default_value = (*rgb(world[0]), 1); bg.inputs['Strength'].default_value = world[1]
    for l in [o for o in s.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l)
    c = s.camera; c.data.dof.use_dof = False; c.location = (0, -FAR, EYE); c.rotation_euler = (math.pi / 2, 0, 0); c.data.sensor_width = 36; c.data.lens = 36 * FAR / W; c.data.shift_y = -(.5 - SKYLINE) * TALL
    l = bpy.data.lights.new('s', 'SUN'); l.energy, l.angle, l.color = sun[1], .04, rgb(sun[0]); o = bpy.data.objects.new('s', l); s.collection.objects.link(o); o.rotation_euler = (-Vector(sun[2])).to_track_quat('-Z', 'Y').to_euler()
    area((-4, -14, 9), (0, -3, 1), 9, fill[0], fill[1]); area((7, -13, 6), (1, -2, 1), 6, fill[0], fill[1] * .32)
def area(at, to, size, hue, e, y=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy, l.color, l.size = e, rgb(hue), size
    if y: l.shape = 'RECTANGLE'; l.size_y = y
    o = bpy.data.objects.new('a', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; bpy.context.scene.collection.objects.link(o); return o
def put(name, at, s=1.0, turn=0):
    before = set(bpy.context.scene.objects); PR[name](); made = set(bpy.context.scene.objects) - before
    M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(s, 4)
    bpy.context.view_layer.update()
    for o in made: o.matrix_world = M @ o.matrix_world
    return made
from mathutils import Matrix
# ── The shell ──
def opening(kind, x, z, w, h):
    """The outline of a window: arch, square, round or a pointed one."""
    if kind == 'round': return [(x + w * math.cos(a), z + h / 2 + w * math.sin(a)) for a in np.arange(40) * 2 * pi / 40]
    if kind == 'arch': r = w; return [(x - w, z), (x + w, z)] + [(x + r * math.cos(a), z + h - r + r * math.sin(a)) for a in np.linspace(0, pi, 21)]
    if kind == 'point': return [(x - w, z), (x + w, z), (x + w, z + h * .55)] + [(x + w * (1 - t) ** .8, z + h * (.55 + .45 * t ** .75)) for t in np.linspace(.12, 1, 9)] + [(x - w * (1 - t) ** .8, z + h * (.55 + .45 * t ** .75)) for t in np.linspace(.88, .12, 8)] + [(x - w, z + h * .55)]
    return [(x - w, z), (x + w, z), (x + w, z + h), (x - w, z + h)]
def wall_(tone, windows, bump=.22, scale=5, var=.06, top=9.4):
    M = m(tone, bump=bump, scale=scale, var=var, rough=.9); holes = [opening(*w) for w in windows]
    plate([(-13, -.2), (13, -.2), (13, top), (-13, top)], .3, M, 0, (0, .15, 0), holes=holes)
    [box((.3, 26, 10), (a * 12.6, -9, 4.6), m=M, bevel=.01) for a in (-1, 1)]
    for kind, x, z, w, h in windows:
        area((x, 2.2, z + h / 2 + .5), (x * .7, -7, .4), w * 2.1, HOURS[HOUR][0][0], HOURS[HOUR][0][1], h)
def even(P, gap=.12):
    out = []
    for a, b in zip(P, P[1:] + P[:1]): n = max(1, round(math.dist(a, b) / gap)); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return out
def frame(win, tone, bars=2, thick=.11, sill=True, cross=True):
    kind, x, z, w, h = win; F = wood(tone); P = even(opening(*win)); tube([(a, -.04, b) for a, b in P] , thick, F, steps=1, seg=14, closed=True)
    top = lambda a: h if kind == 'square' else (h - w + math.sqrt(max(0, w * w - a * a)) if kind == 'arch' else h * (1 - .42 * abs(a / w)) if kind == 'point' else 0)
    if kind == 'round':
        [tube([(x + w * math.cos(a), 0, z + h / 2 + w * math.sin(a)), (x - w * math.cos(a), 0, z + h / 2 - w * math.sin(a))], .045, F, steps=1) for a in np.arange(bars) * pi / bars + pi / 4 * (bars == 2) * 0]
    else:
        for i in range(1, bars): a = -w + 2 * w * i / bars; tube([(x + a, 0, z), (x + a, 0, z + top(a))], .04, F, steps=1)
        half = lambda b: w if kind != 'point' or b < h * .55 else w * (1 - ((b / h - .55) / .45) ** (1 / .75)) ** .8
        if cross: [tube([(x - half(b), 0, z + b), (x + half(b), 0, z + b)], .04, F, steps=1) for b in np.arange(.95, h - (w if kind == 'arch' else 0) + .02, .95)]
        if sill: box((w * 2 + .7, .62, .12), (x, -.26, z - .08), m=F, bevel=.04)
def curtain(win, tone, out=.34, long=.5):
    kind, x, z, w, h = win; C = m(tone, rough=.85, bump=.2, scale=30); tube([(x - w - .7, -.34, z + h + .3), (x + w + .7, -.34, z + h + .3)], .045, gold(), steps=1); [ball(.1, (x + s * (w + .72), -.34, z + h + .3), gold()) for s in (-1, 1)]
    for s in (-1, 1): [tube([(x + s * (w + .55 - i * .17), -.36 - .05 * (i % 2), z + h + .28), (x + s * (w + .5 - i * .12), -.36 - .05 * (i % 2), z + h * .55), (x + s * (w + .56 - i * .055), -.36, z + h * .36), (x + s * (w + .62 - i * .11), -.34 - .05 * (i % 2), z - long)], [.11, .1, .06, .12], C) for i in range(6)]; ring(.17, .045, (x + s * (w + .42), -.4, z + h * .36), (0, 0, 0), gold(), (1.35, .7, 1))
def boards_(a, b, wide=.42, seed=3, near=-17, coat=.3, y0=0, x=13):
    R.seed(seed); n = int((y0 - near) / wide)
    for i in range(n):
        q = -x - R.uniform(0, 3)
        while q < x: l = R.uniform(3.2, 5.4); box((l - .012, wide - .012, .1), (q + l / 2, y0 - (i + .5) * wide, -.05), m=wood_(R.choice((a, b))), bevel=.012); q += l
_w = {}
def wood_(tone, coat=.3):
    """A board with its own grain, running along it."""
    M = m(tone, rough=.62, coat=.08, bump=.05, scale=3, var=.0); k = ('g', tone)
    if k in scenes.CACHE: return scenes.CACHE[k]
    M = M.copy(); t = M.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); c = rgb(tone)
    tc = t.nodes.new('ShaderNodeTexCoord'); oi = t.nodes.new('ShaderNodeObjectInfo'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 7, 7); add = t.nodes.new('ShaderNodeVectorMath'); sc = t.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 60; cb = t.nodes.new('ShaderNodeCombineXYZ')
    t.links.new(oi.outputs['Random'], cb.inputs[0]); t.links.new(oi.outputs['Random'], cb.inputs[1]); t.links.new(cb.outputs[0], sc.inputs[0]); t.links.new(tc.outputs['Object'], add.inputs[0]); t.links.new(sc.outputs[0], add.inputs[1]); t.links.new(add.outputs[0], mp.inputs[0])
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = .8; t.links.new(mp.outputs[0], n.inputs['Vector']); r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .32, .72; e[0].color = (*[v * .66 for v in c], 1); e[1].color = (*[min(1, v * 1.18) for v in c], 1); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs['Base Color'])
    scenes.CACHE[k] = M; return M
def tiles(a, b, s=.84, y0=0, near=-17): [box((s - .02, s - .02, .1), ((i + .5 * (j % 2) * 0) * s, y0 - (j + .5) * s, -.05), m=m((a, b)[(i + j) % 2], rough=.3, coat=.5, bump=.06, var=.08), bevel=.02) for i in range(-16, 17) for j in range(int((y0 - near) / s))]
def flags_(tones, seed=2, s=1.1): # worn stone flags
    R.seed(seed)
    for j in range(16):
        q = -13.0
        while q < 13: l = R.uniform(.9, 1.7); box((l - .04, s - .04, .12), (q + l / 2, -(j + .5) * s, -.06 + R.uniform(-.01, .01)), m=m(R.choice(tones), rough=.7, bump=.5, scale=6, var=.14), bevel=.05); q += l
def skirting(tone, h=.34): box((26, .14, h), (0, -.06, h / 2), m=wood_(tone), bevel=.04); box((26, .2, .07), (0, -.08, h + .02), m=wood_(tone), bevel=.03)
def panelling(tone, h=1.35, step=.62):
    M, D = m(tone, rough=.55, bump=.12, scale=7, var=.05), m(tone, rough=.55, bump=.12, scale=7, var=.05); box((26, .08, h), (0, -.03, h / 2), m=M, bevel=.01); [box((.09, .12, h), (i * step, -.06, h / 2), m=D, bevel=.03) for i in range(-20, 21)]; box((26, .24, .1), (0, -.1, h + .03), m=D, bevel=.04); box((26, .16, .24), (0, -.08, .12), m=D, bevel=.04)
def beams(tone, z=6.6, n=5, deep=True):
    D = wood_(tone); box((26, .5, .5), (0, -.3, z), m=D, bevel=.08)
    if deep: [box((.42, 15, .42), (x, -7.6, z + .42), m=D, bevel=.07) for x in np.linspace(-9, 9, n)]
def rug_(x, y, rx, ry, tone, trim, inner=None):
    turned([(rx, .0), (rx * .985, .035), (.01, .04)], m(tone, rough=1, bump=.6, scale=30, var=.1), (x, y, 0), squash=ry / rx); [ring(rx * k, .045, (x, y, .042), m=m(trim, rough=.95, bump=.4, scale=30), scale=(1, ry / rx, .35)) for k in (.9, .8)]
    if inner: turned([(rx * .52, .04), (rx * .5, .05), (.01, .052)], m(inner, rough=1, bump=.6, scale=30, var=.1), (x, y, 0), squash=ry / rx); [plate([(p[0], p[1] * .8) for p in round_star(rx * .052, rx * .029)], .006, m(trim, rough=.95), .003, (x + rx * .66 * math.cos(a), y + ry * .66 * math.sin(a), .046), (0, 0, 0)) for a in np.arange(12) * pi / 6]
def fringe(x, y, rx, ry, tone): [tube([(x + rx * math.cos(a), y + ry * math.sin(a), .015), (x + (rx + .13) * math.cos(a), y + (ry + .1) * math.sin(a), .012)], .016, m(tone, rough=1), seg=6, steps=1) for a in np.linspace(0, 2 * pi, 150)]
def pot(x, y, z, r, tone, kind='bush', n=22, h=1.0, leaf=('#4f9a4a', '#6fb85a', '#3f8a52')):
    turned([(r * .7, 0), (r, r * 1.35), (r * 1.1, r * 1.4), (r * 1.1, r * 1.65), (r * .9, r * 1.62)], m(tone, rough=.55, coat=.2, bump=.12), (x, y, z), steps=1); ball(1, (x, y, z + r * 1.5), m('#5a3d2a', bump=1), (r * .92, r * .92, .06)); t = z + r * 1.5
    if kind == 'bush': [ball(1, (x + math.cos(i * 2.4) * r * (.25 + .9 * (i % 4) / 4), y + math.sin(i * 2.4) * r * (.25 + .7 * (i % 4) / 4), t + h * (.12 + .8 * i / n)), m(leaf[i % 3], bump=.3, var=.2), (r * .42, r * .12, r * .62), (R.uniform(-.7, .7), math.cos(i * 2.4) * .9, i * 2.4)) for i in range(n)]
    if kind == 'fern': [tube([(x, y, t), (x + math.cos(a) * r * 1.0, y + math.sin(a) * r * .7, t + h * R.uniform(.55, .95)), (x + math.cos(a) * r * 2.2, y + math.sin(a) * r * 1.5, t + h * R.uniform(.0, .5))], [.03, r * .26, .01], m(leaf[int(a * 3) % 3], var=.2), flat=.2) for a in np.arange(n) * 2 * pi / n]
    if kind == 'tall': [tube([(x, y, t), (x + math.cos(a) * r * .3, y, t + h * .6), (x + math.cos(a) * r * 1.3, y + math.sin(a) * r, t + h)], [r * .1, r * .3, .01], m(leaf[int(a * 3) % 3], var=.2), flat=.22) for a in np.arange(9) * 2 * pi / 9]
    if kind == 'flower': tones = (PIN, YEL, WHT, ORA); [(tube([(x, y, t), (x + math.cos(i * 2.4) * r * .8, y + math.sin(i * 2.4) * r * .5, t + h * (.5 + .4 * (i % 3) / 2))], .018, m('#5f9a45')), ball(r * .26, (x + math.cos(i * 2.4) * r * .8, y + math.sin(i * 2.4) * r * .5, t + h * (.5 + .4 * (i % 3) / 2)), m(tones[i % 4], rough=.6), (1, 1, .7))) for i in range(9)]; [ball(1, (x + math.cos(i * 2) * r * .5, y + math.sin(i * 2) * r * .5, t + .1), m(leaf[i % 3]), (r * .4, r * .3, r * .3)) for i in range(7)]
def vine(pts, n=40, leaf=('#4f9a4a', '#6fb85a', '#3f8a52'), size=.13, bloom=None):
    P = curve(pts, 10); tube(pts, .022, m('#5a7a3a'), steps=6, seg=8)
    for i in range(n): p = P[int(i / n * (len(P) - 1))]; ball(1, (p.x + R.uniform(-.16, .16), p.y - .04 + R.uniform(-.1, .05), p.z + R.uniform(-.16, .1)), m(bloom[i % len(bloom)] if bloom and i % 5 == 0 else leaf[i % 3], var=.2), (size * .8, size * .3, size * 1.15) if not (bloom and i % 5 == 0) else (size * .7,) * 3, (0, R.uniform(-.9, .9), 0))
def fairy(pts, n=16, tone='#ffd98a'):
    P = curve(pts, 12); tube(pts, .014, m('#6a4a34'), steps=8, seg=6); [ball(.062, (P[int((i + .5) / n * (len(P) - 1))].x, P[int((i + .5) / n * (len(P) - 1))].y - .02, P[int((i + .5) / n * (len(P) - 1))].z - .07), lit(tone, 1.4 + lampk() * 2.2)) for i in range(n)]
def sconce(x, z, y=-.35, tone='#ffdf9a'):
    G_ = gold(); tube([(x, -.02, z - .25), (x, y, z - .3), (x, y, z - .1)], .035, G_); cone(.13, .13, .04, (x, -.03, z - .25), (pi / 2, 0, 0), G_); turned([(.1, -.08), (.2, .05), (.22, .3), (.15, .42)], m(tone, emit=.5 + lampk() * .8, alpha=1), (x, y, z)); glow((x, y - .35, z + .2), '#ffc070', 26 * lampk(), .25)
def hanging(x, y, z, drop=2.4, tone='#ffdf9a', shade=None):
    tube([(x, y, z + drop), (x, y, z + .4)], .02, m('#5a4030'), steps=1); turned([(.52, 0), (.44, .2), (.12, .42)], m(shade or '#d9653f', rough=.35, coat=.5), (x, y, z), thick=.02); ball(.17, (x, y, z + .06), lit(tone, 1 + lampk() * 2)); glow((x, y, z - .25), '#ffc070', 60 * lampk(), .3)
def shelf(x, z, w, things, y=-.32, tone='#a9683a', step=None):
    box((w, .55, .09), (x, y + .02, z), m=wood_(tone), bevel=.03); [box((.08, .3, .24), (x + s * w * .4, y + .05, z - .15), m=wood_(tone), bevel=.03) for s in (-1, 1)]; k = step or w / len(things)
    for i, t in enumerate(things):
        px = x - w / 2 + k * (i + .5)
        if t == 'books': q = px - k * .42; R.seed(int(abs(px * 100))); 
        if t == 'books':
            while q < px + k * .4: b, h = R.uniform(.07, .13), R.uniform(.38, .56); box((b, .32, h), (q + b / 2, y, z + .05 + h / 2), (0, R.choice((0, 0, .06, -.04)), 0), m(R.choice(('#c9503c', '#4f7fd0', '#3da070', '#f0b13c', '#8a62c4', '#f6e6c2', '#3aa6b8')), rough=.55, coat=.15), .02); q += b + .012
        elif t == 'pot': pot(px, y, z + .04, .15, '#d9774c', 'bush', 12, .4)
        elif t == 'fern': pot(px, y, z + .04, .16, '#f0e2c8', 'fern', 10, .34)
        elif t: name, s = t; put(name, (px, y, z + .05), s)
def armchair(x, y, tone, turn=0, s=1):
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(s, 4); before = set(bpy.context.scene.objects); V = m(tone, rough=.8, bump=.18, scale=34, var=.06); L = m(tone, rough=.8, bump=.18, scale=34, var=.03)
    box((1.5, 1.1, .5), (0, 0, .42), m=V, bevel=.16); box((1.0, .95, .26), (0, -.1, .72), m=L, bevel=.12); box((1.5, .38, 1.35), (0, .42, 1.05), (-.12, 0, 0), V, .18); [box((.34, 1.1, .62), (a * .66, -.03, .72), m=V, bevel=.15) for a in (-1, 1)]; [cone(.05, .08, .18, (a * .6, b * .42, .09), m=wood('#7a4e32')) for a in (-1, 1) for b in (-1, 1)]; [ball(.035, (a, .24, 1.2 + b), gold()) for a, b in ((-.3, 0), (.3, 0), (0, .2), (0, -.18))]
    bpy.context.view_layer.update()
    for o in set(bpy.context.scene.objects) - before: o.matrix_world = M @ o.matrix_world
def table(x, y, r=.62, h=.72, tone='#b9773f'): cone(r, r, .09, (x, y, h), m=wood_(tone), bevel=.03); cone(.2, .1, h, (x, y, h / 2), m=wood_(tone)); cone(.42, .3, .08, (x, y, .05), m=wood_(tone), bevel=.03)
def pouf(x, y, tone, r=.42, trim=None): ball(1, (x, y, r * .55), m(tone, rough=.95, bump=.5, scale=30), (r, r, r * .62)); ring(r * .93, .03, (x, y, r * .55), m=m(trim or tone, rough=.9), scale=(1, 1, 1))
def fireplace(x, stone, mantel, w=2.6, h=2.5):
    S = lambda i: m(stone[i % len(stone)], bump=.7, scale=4, var=.14, rough=.85); R.seed(6); deep = -.75
    box((w * .62, .7, 1.7), (x, .1, .86), m=m('#2a1c1a', bump=.6), bevel=.05); ho = w * .31
    for s in (-1, 1):
        for i in range(6): box((w / 2 - ho + R.uniform(-.03, .03), .95, .36), (x + s * (ho + (w / 2 - ho) / 2), deep / 2, .2 + i * .37), m=S(i + (s > 0)), bevel=.09)
    for i in range(7): a = pi * (i + .5) / 7; box((.42, .95, .5), (x + math.cos(a) * ho * 1.12, deep / 2, 1.42 + math.sin(a) * .62), (0, pi / 2 - a, 0), S(i), .09)
    box((w, .9, .5), (x, deep / 2, h - .18), m=S(1), bevel=.1); [box((.5, .9, .4), (x + a, deep / 2, h - .55), m=S(i), bevel=.1) for i, a in enumerate((-w / 2 + .25, w / 2 - .25))]
    box((w + .6, 1.15, .2), (x, deep / 2 - .02, h + .16), m=wood_(mantel), bevel=.06); [box((w * .74 - k * .28, .7, .62), (x, -.18, h + .55 + k * .6), m=S(k), bevel=.1) for k in range(8)]
    box((w + .8, 1.5, .1), (x, -.95, .04), m=S(2), bevel=.05); [tube([(x - .5, -.45 + j * .16, .14 + j * .1), (x + .5, -.42 + j * .16, .16 + j * .1)], .09, m('#5a3522', bump=1, scale=6)) for j in range(3)]; [ball(.07, (x + a, -.42, .15), lit('#ff8a3a', 3)) for a in np.linspace(-.42, .42, 7)]
    glow((x, -.55, .75), '#ff8a3a', 70 + 50 * lampk(), .25); glow((x, -1.6, .8), '#ffa050', 26 + 60 * lampk(), .5)
def paper(x, z, w, h, tone, draw=None, tilt=0): box((w, .02, h), (x, -.12, z), (0, tilt, 0), m(tone, rough=.9), .008); ball(.03, (x, -.15, z + h * .43), m(RED, rough=.3))
def drawing(x, z, w, h, sky, land, sun=YEL, tone='#b9773f'): box((w, .1, h), (x, -.06, z), m=wood_(tone), bevel=.04); box((w - .16, .06, h - .16), (x, -.1, z), m=m(sky, rough=.9), bevel=.01); ball(1, (x - w * .1, -.13, z - h * .28), m(land, rough=.9), (w * .34, .03, h * .2)); ball(1, (x + w * .22, -.13, z + h * .16), m(sun, rough=.7), (h * .12, .03, h * .12))
RM = {}
def room(f): RM[f.__name__.strip('_')] = f; return f
FLOORS = {}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'roomset.py'), encoding='utf8').read())
# ── The pictures ──
def shot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print('SHOT', path, flush=True)
SPAN = dict(hearth=4.2, library=4.2, workshop=4.2, music=4.2, ship=4.08, treehouse=4.0, garden=3.36, observatory=4.4)
def floor_tile(name, rx=1440):
    """The floor seen from above, to lay under Home's cards: as wide as the lower edge of the room; its lower edge meets its upper one."""
    wide = FAR * EYE / ((1 - SKYLINE) * TALL * W) * W / FAR; begin_room(rx, round(rx * SPAN[name] / wide)); c = bpy.context.scene.camera; c.data.type = 'ORTHO'; c.data.shift_y = 0; c.data.ortho_scale = wide; c.location = (0, -4.2 - SPAN[name] / 2, 9); c.rotation_euler = (0, 0, 0); FLOORS[name](); box((40, 40, .05), (0, -8, -.12), m=m('#4a3022'), bevel=0)
DOORS = ('#d9534a', '#3f86d0', '#4a9a5a', '#e0a02e', '#8a5fd0', '#2f9a96')   # the class colours, in the order of features/questArt/classMedal.mjs
ARCH = (1.02, 3.05)                                                       # half the doorway's width, and its height
def porch(leaf=None):
    """The front of a cottage, close to: the doorway is left open. With `leaf` only the door itself, in one of the class colours."""
    begin_room(420 if leaf else 1800, 628 if leaf else 1125); c = bpy.context.scene.camera; c.data.type = 'ORTHO'; c.data.shift_y = 0; c.rotation_euler = (math.pi / 2, 0, 0); w, h = ARCH
    [setattr(o.data, 'energy', o.data.energy * 1.25) for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'AREA']
    if leaf:
        c.data.ortho_scale = h; c.location = (0, -17, h / 2); P = opening('arch', 0, 0, w, h); plate(P, .16, m(leaf, rough=.55, coat=.25, bump=.16, scale=6), .02, (0, 0, 0)); D = m(leaf, rough=.6, bump=.1, var=.02); D.node_tree.nodes; [box((.02, .03, h - .16 - (w - math.sqrt(max(0, w * w - x * x)))), (x, -.1, (h - .16 - (w - math.sqrt(max(0, w * w - x * x)))) / 2 + .04), m=m('#3a2a30', rough=.9), bevel=0) for x in np.linspace(-.72, .72, 5)]
        [(tube([(-w + .04, -.13, z), (-.1, -.13, z), (.5, -.13, z + .02)], [.055, .05, .02], m('#4a4350', metal=.7, rough=.45), flat=.6), [ball(.035, (x, -.17, z), gold()) for x in (-.8, -.45, -.1)]) for z in (.55, 1.95)]; ring(.13, .03, (.68, -.2, 1.25), (pi / 2, 0, 0), gold()); ball(.07, (.68, -.17, 1.38), gold()); return
    c.data.ortho_scale = 12.6; c.location = (0, -17, 2.55); W_ = m('#f3e3c3', rough=.95, bump=.3, scale=4, var=.06); T = wood_('#8a5836'); plate([(-9, -1.6), (9, -1.6), (9, 8), (-9, 8)], .3, W_, 0, (0, .15, 0), holes=[opening('arch', 0, 0, w, h)])
    S = lambda i: m(('#c4b6a6', '#ab9d90', '#d3c6b6', '#b8a99c')[i % 4], bump=.6, scale=4, var=.12, rough=.85); R.seed(5)
    for k in (-1, 1): [box((R.uniform(.42, .56), .5, .44), (k * (w + .25), -.12, .22 + i * .47), m=S(i + (k > 0)), bevel=.09) for i in range(4)]
    for i in range(9): a = pi * (i + .5) / 9; box((.52, .54 + .08 * (i == 4), .46), (math.cos(a) * (w + .27), -.12, h - w + math.sin(a) * (w + .27)), (0, pi / 2 - a, 0) if False else (0, -a, 0), S(i), .09)
    box((3.6, 1.1, .3), (0, -.55, -.16), m=S(2), bevel=.08); box((4.6, 1.7, .3), (0, -.85, -.46), m=S(1), bevel=.08); [box((1.0, .3, .5), (x, -.05, -.85), m=S(i), bevel=.1) for i, x in enumerate(np.arange(-7, 7.1, 1.03))]
    [box((.34, .26, 11), (x, -.08, 3), m=T, bevel=.06) for x in (-5.6, -2.35, 2.35, 5.6)]; box((18, .3, .38), (0, -.1, 4.55), m=T, bevel=.06); [box((.46, .8, .4), (x, -.3, 4.95), m=T, bevel=.07) for x in np.arange(-6, 6.1, 1.5)]; box((18, .34, .36), (0, -.34, 5.35), m=T, bevel=.06)
    for k in (-1, 1):
        q = ('square', k * 3.98, 1.15, .82, 1.75); box((1.7, .06, 1.8), (k * 3.98, -.02, 2.02), m=m('#ffd98a' if HOUR != 'day' else '#9cc6e6', emit=1.1 if HOUR != 'day' else .35, rough=.2)); frame(q, '#8a5836', 2, .1); [tube([(k * 3.98 + s * .8, -.1, 2.9), (k * 3.98 + s * .62, -.12, 2.2), (k * 3.98 + s * .8, -.1, 1.25)], [.13, .08, .15], m('#fff3e0', rough=.9), flat=.5) for s in (-1, 1)]; box((2.1, .5, .38), (k * 3.98, -.42, .86), m=T, bevel=.06)
        [ball(1, (k * 3.98 + R.uniform(-1, 1), -.45 + R.uniform(-.2, .1), 1.1 + R.uniform(-.05, .2)), m(('#4f9a4a', '#6fb85a')[i % 2], var=.2), (.17, .1, .13), (0, R.uniform(-1, 1), 0)) for i in range(26)]; [ball(.1, (k * 3.98 + R.uniform(-.95, .95), -.62, 1.17 + R.uniform(-.02, .24)), m((PIN, YEL, WHT, ORA)[i % 4], rough=.6), (1, .7, .9)) for i in range(16)]
        G_ = gold(); tube([(k * 1.92, -.05, 2.75), (k * 1.92, -.5, 2.85), (k * 1.92, -.62, 2.72)], .035, G_); put('lantern', (k * 1.92, -.62, 1.95), .5); glow((k * 1.92, -1.1, 2.2), '#ffc070', 30 * lampk(), .25); pot(k * 1.95, -1.0, -.02, .3, ('#d9774c', '#5a9ab0')[k > 0], 'flower', h=.75)
    vine([(-2.6, -.2, -.6), (-2.5, -.3, 1.4), (-2.3, -.3, 3.0), (-1.5, -.35, 4.15), (0, -.4, 4.45), (1.4, -.35, 4.2)], 170, bloom=('#f58fb0', '#fff0f4', '#f06a8c'), size=.16); vine([(2.6, -.2, -.6), (2.55, -.3, .8), (2.4, -.3, 2.2), (2.5, -.3, 3.6)], 70, bloom=('#f58fb0', '#fff0f4'), size=.15)
def eave():
    """The cut edge of the roof over the open room, under the app's header: tiles above, a beam below."""
    begin_room(2048, 168); c = bpy.context.scene.camera; c.data.type = 'ORTHO'; c.data.shift_y = 0; c.data.ortho_scale = 20.6; c.location = (0, -17, 0); c.rotation_euler = (math.pi / 2, 0, 0); R.seed(3); T = wood_('#8a5836')
    for row in range(3):
        for i in range(-20, 21): x = i * .56 + (row % 2) * .28; cone(.3, .3, .1, (x, -.3 + row * .16, .12 + row * .34), (pi / 2 - .16, 0, 0), m(('#b4583a', '#c2664a', '#a64c33', '#bb6040')[R.randrange(4)], rough=.6, bump=.35, scale=6, var=.12), seg=28); box((.56, .1, .5), (x, -.28 + row * .16, .36 + row * .34), m=m(('#b4583a', '#a64c33')[(i + row) % 2], rough=.6, bump=.35, scale=6, var=.12), bevel=.02)
    box((22, .5, .42), (0, .1, -.42), m=T, bevel=.07); [box((.34, .7, .3), (x, -.15, -.32), m=T, bevel=.06) for x in np.arange(-9.9, 10, 1.65)]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); names = arg('only', ','.join(RM)).split(','); w = int(arg('w', 2048))
    for view in arg('view', 'room').split(','):
        for n in names:
            for HOUR in arg('light', 'day').split(','):
                try:
                    R.seed(7)
                    if view == 'room': t0 = time.time(); begin_room(w, round(w * TALL)); FLOORS[n](); RM[n](); print('BUILT', n, round(time.time() - t0), 's', len(bpy.data.objects), flush=True)
                    if view == 'porch': porch()
                    if view == 'eave': eave()
                    if view == 'leaf': porch(DOORS[int(n)])
                    if view == 'floor': floor_tile(n)
                    if view == 'foot': foot(n)
                    shot(f'{OUT}/{view}-{n}-{HOUR}.png')
                except Exception: import traceback; traceback.print_exc()
