"""The ten places a hero can stand in: small sculpted stages, softly out of focus so the hero stays the star.
blender -b --factory-startup -P scenes.py -- <outdir> [only=a,b]   ->  <outdir>/<scene>.png (1080 square; the feet stand at 88%)"""
import bpy, math, random, sys, os
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import ball, cone, box, ring, tube, turned, plate, star, round_star, fuse, mesh, sub, curve
R = random.Random(7)

def rgb(h): h = h.lstrip('#'); return [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
CACHE = {}
def m(hex_, rough=.75, emit=0, metal=0, coat=0, bump=.15, scale=9, alpha=1, var=.12):
    k = (hex_, rough, emit, metal, coat, bump, scale, alpha, var)
    if k in CACHE: return CACHE[k]
    M = bpy.data.materials.new('m'); M.use_nodes = True; t = M.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); I = p.inputs; c = rgb(hex_)
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale * .4; r = t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = 1 - var; r.inputs['To Max'].default_value = 1 + var; t.links.new(n.outputs['Fac'], r.inputs['Value'])
    v = t.nodes.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs[0].default_value = c; t.links.new(r.outputs[0], v.inputs['Scale']); t.links.new(v.outputs[0], I['Base Color'])
    b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .04; nn = t.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = scale; t.links.new(nn.outputs['Fac'], b.inputs['Height']); t.links.new(b.outputs[0], I['Normal'])
    I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Alpha'].default_value = alpha
    if emit: I['Emission Color'].default_value = (*c, 1); I['Emission Strength'].default_value = emit
    CACHE[k] = M; return M

def begin(top, mid, low, sun='#fff0d0', power=3.2, fill=.55, sun_at=(-3, -4, 5), blur=.11):
    bpy.ops.wm.read_factory_settings(use_empty=True); CACHE.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
    try: pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; s.cycles.device = 'GPU'
    except Exception: pass
    s.cycles.samples = 96; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = 1080; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; bg = next(n for n in t.nodes if n.type == 'BACKGROUND'); g = t.nodes.new('ShaderNodeTexCoord'); x = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); mp = t.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value = -.06; mp.inputs['From Max'].default_value = .30
    t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs['Z'], mp.inputs[0]); t.links.new(mp.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (*rgb(low), 1); e[1].position = 1; e[1].color = (*rgb(top), 1); k = e.new(.42); k.color = (*rgb(mid), 1); r.color_ramp.interpolation = 'EASE'
    # the sky is seen as painted, and lights a little less
    lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMapRange'); mx.inputs['To Min'].default_value = fill; mx.inputs['To Max'].default_value = 1; t.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(mx.outputs[0], bg.inputs['Strength']); t.links.new(r.outputs[0], bg.inputs['Color'])
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.lens = 50; co.location = (0, -9.2, 1.95); co.rotation_euler = (Vector((0, 0, 1.72)) - co.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof = True; c.dof.focus_distance = 9.2; c.dof.aperture_fstop = 1 / (blur * 10)
    l = bpy.data.lights.new('s', 'SUN'); l.energy = power; l.angle = .12; l.color = rgb(sun); o = bpy.data.objects.new('s', l); s.collection.objects.link(o); o.rotation_euler = (-Vector(sun_at)).to_track_quat('-Z', 'Y').to_euler()
def glow(at, hex_, e, size=1.0): l = bpy.data.lights.new('g', 'POINT'); l.energy = e; l.color = rgb(hex_); l.shadow_soft_size = size; o = bpy.data.objects.new('g', l); o.location = at; bpy.context.scene.collection.objects.link(o)
def ground(fn, tone, near=-5, far=26, wide=22, n=150):
    v = [((i / (n - 1) - .5) * 2 * wide * (.35 + .65 * j / (n - 1)), near + (far - near) * (j / (n - 1)) ** 1.7, 0) for j in range(n) for i in range(n)]; v = [(x, y, fn(x, y)) for x, y, _ in v]
    return mesh(v, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)], tone)
roll = lambda k=1.0: (lambda x, y: k * max(0, (y - 1.2)) * .035 * (1.1 + math.sin(x * .55 + y * .3) + .5 * math.sin(x * 1.3 - y * .7)) + .03 * k * math.sin(x * 1.7 + y * 1.3) * (y > .6))
def hill(x, y, r, h, tone, sq=.6): return ball(1, (x, y, -.1), tone, (r, r * sq, h), seg=64)
def tree(x, y, s, leaf, trunk='#8a5a38', kind='round'):
    out = [tube([(x, y, -.05), (x + .04 * s, y, .55 * s), (x, y, 1.0 * s)], [.13 * s, .09 * s, .07 * s], m(trunk))]
    if kind == 'pine': out += [cone((.62 - i * .15) * s, .02, .75 * s, (x, y, (.75 + i * .42) * s), m=m(leaf[i % len(leaf)], bump=.6, scale=14), bevel=0) for i in range(3)]
    else: out += [ball(r * s, (x + a * s, y + b * s, c * s), m(leaf[i % len(leaf)], bump=.9, scale=7, var=.25)) for i, (a, b, c, r) in enumerate(((0, 0, 1.55, .58), (-.42, -.05, 1.30, .40), (.42, .0, 1.35, .42), (.12, -.3, 1.25, .38), (-.1, .1, 2.0, .38)))]
    return out
def flowers(n, tones, x=(-3.4, 3.4), y=(-1.6, 3.5), r=.055, clear=.95):
    for i in range(n):
        a, b = R.uniform(*x), R.uniform(*y)
        if abs(a) < clear and b < 1.6: continue
        ball(r * R.uniform(.7, 1.3), (a, b, .11 + .05 * R.random()), m(tones[i % len(tones)], rough=.5)); tube([(a, b, -.03), (a, b, .11)], .009, m('#5f9a45'))
def grass(n, tone, x=(-3.6, 3.6), y=(-1.9, 4), h=.17, clear=.7):
    M = m(tone, rough=.7, var=.3)
    for _ in range(n):
        a, b = R.uniform(*x), R.uniform(*y)
        if abs(a) < clear and b < 1.2: continue
        q = R.uniform(-.07, .07); tube([(a, b, -.04), (a + q * .5, b, h * .6), (a + q, b, h * R.uniform(.8, 1.4))], [.016, .012, .001], M, seg=5, steps=2)
def rock(x, y, r, tone, h=.7): o = ball(r, (x, y, r * h * .35), m(tone, bump=.9, scale=4, var=.2), (1, .85, h), seg=24); return o
def path(tone, w=1.15): turned([(w, .0), (w * .97, .035), (w * .7, .05), (.01, .055)], m(tone, bump=.4, scale=12), (0, .15, -.01), ripple=.03, folds=9)
def cloud(x, y, z, s, tone='#ffffff', e=.0): fuse([ball(.5 * s * r, (x + a * s, y, z + b * s)) for a, b, r in ((0, 0, 1), (-.5, -.1, .7), (.52, -.08, .75), (.2, .25, .7), (-.22, .2, .62), (.95, -.16, .42), (-.9, -.18, .4))], .06 * s, 8, m(tone, rough=1, bump=.1, emit=e))
def stars_(n, z=(2.0, 10.5), x=11, y=23): [ball(R.uniform(.02, .065), (R.uniform(-x, x), y, R.uniform(*z)), m('#fff6d8', emit=5)) for _ in range(n)]

SC = {}
def scene(f): SC[f.__name__] = f; return f
@scene
def meadow():
    begin('#5fb0ee', '#a9dcfb', '#eaf8ff'); ground(roll(), m('#86c653', bump=.5, scale=14, var=.2)); path('#e8cf9c'); hill(-6, 17, 7, 3.2, m('#8fd07a')); hill(6.5, 19, 8, 3.9, m('#a5d99a')); hill(0, 24, 9, 4.2, m('#bfe3cf'))
    tree(-3.1, 4.2, 1.35, ('#6fb845', '#86cb52', '#5aa53f')); tree(3.5, 6.2, 1.5, ('#7cc24b', '#62ae42')); tree(-4.6, 8.5, 1.4, ('#8fd05a', '#6fb845')); flowers(120, ('#ffd257', '#ff8fb4', '#ffffff', '#b08af0')); grass(700, '#6fb041'); cloud(-2.8, 15, 5.0, 1.5, e=.25); cloud(3.4, 16, 5.9, 1.1, e=.25)
@scene
def dawn():
    begin('#7a78d8', '#f6a6b4', '#ffe2a6', '#ffc58a', 3.2, .7, (3.5, 6, 2.2)); ground(roll(1.1), m('#a9b06a', bump=.5, scale=14, var=.2)); path('#f1cfa2'); ball(1.15, (1.9, 21, 2.7), m('#fff0b8', emit=3.2)); hill(-7, 17, 8, 3.4, m('#c98ab8')); hill(7, 18, 8, 3.0, m('#e09aa8')); hill(0, 24, 9, 3.4, m('#f0b4b0'))
    tree(-3.4, 5, 1.4, ('#f2a0b8', '#f7bccb', '#e88aa6')); tree(3.6, 6.5, 1.45, ('#f7bccb', '#f2a0b8')); flowers(90, ('#ffd257', '#ff9f7a', '#ffffff')); grass(600, '#98a052'); cloud(-3, 15, 4.9, 1.6, '#ffd3cf', .35); cloud(3.6, 17, 6, 1.2, '#ffe0c8', .35)
@scene
def night():
    begin('#141a4a', '#2c3a86', '#5a5cb4', '#9fb4ff', 1.3, .9, (-3, -2, 5)); ground(roll(), m('#35508a', bump=.5, scale=14, var=.2)); path('#7f8cc8'); stars_(150); ball(.85, (-2.5, 15, 5.5), m('#fff3cc', emit=1.7)); hill(-6, 16, 7, 3.2, m('#2f4486')); hill(6.5, 18, 8, 3.9, m('#3a4f98')); hill(0, 24, 9, 3.6, m('#4a5cb0'))
    tree(-3.2, 4.4, 1.4, ('#2f5a8c', '#3a6a9c')); tree(3.6, 6, 1.5, ('#35608f', '#2a4f80')); grass(600, '#3f64a0')
    for x, y in ((-2.0, 1.6), (2.1, 2.0)): tube([(x, y, 0), (x, y, 1.05)], .04, m('#4a3a5c')); ball(.17, (x, y, 1.2), m('#ffd98a', emit=5)); cone(.2, .02, .16, (x, y, 1.42), m=m('#4a3a5c')); glow((x, y, 1.2), '#ffc56a', 60, .2)
    [ball(.025, (R.uniform(-3, 3), R.uniform(1, 5), R.uniform(.3, 2.4)), m('#ffe88a', emit=9)) for _ in range(26)]
@scene
def sea():
    begin('#8fe6ee', '#2fa3c8', '#12679c', '#d8ffff', 2.6, 1.0, (-1, -2, 6)); ground(lambda x, y: .05 * math.sin(x * 2.1 + y * 3) + max(0, y - 2) * .05, m('#f0dcab', bump=.7, scale=10)); hill(-7, 15, 6, 4.0, m('#2f8fb8')); hill(7, 16, 7, 5.0, m('#3a9cc4'))
    for x, y, h, t in ((-2.5, 2.2, 1.5, '#ff8a9c'), (2.8, 3.0, 1.8, '#f7a83a'), (-3.6, 5.0, 2.3, '#b08af0'), (4.2, 6.0, 2.4, '#ff8a9c')):
        for i in range(6): a = i * 1.05; tube([(x, y, -.1), (x + .22 * math.cos(a), y + .15 * math.sin(a), h * .4), (x + .55 * math.cos(a), y + .2 * math.sin(a), h * (.7 + .3 * (i % 2)))], [.13, .10, .07], m(t, rough=.6, bump=.5))
    for x in (-4.6, -1.7, 1.8, 3.4, 5): [tube([(x + i * .16, 7, 0), (x + .25 + i * .16, 7, 1.4), (x - .1 + i * .2, 7, 2.6 + i * .5), (x + .2 + i * .16, 7, 3.8 + i * .4)], [.10, .15, .12, .01], m('#2fa07c', rough=.5), flat=.3) for i in range(2)]
    for i in range(34): ball(R.uniform(.03, .12), (R.uniform(-3.4, 3.4), R.uniform(1.5, 6), R.uniform(.4, 4.6)), m('#e8ffff', rough=.05, alpha=.28, coat=1, bump=0)); 
    for x, y, r in ((-1.7, .8, .16), (1.9, .5, .2)): plate(round_star(r, r * .5), .05, m('#ff9f5a', bump=.8, scale=30), .04, (x, y, .08), (.15, 0, .4))
    rock(3.0, 1.6, .5, '#7f9cb8'); rock(-3.2, 1.2, .42, '#8aa6c0')
@scene
def snow():
    begin('#6fa8e6', '#b8dcf8', '#f4faff', '#fff4e2', 3.0, .75); ground(roll(1.2), m('#f4f9ff', bump=.25, scale=7, var=.04)); 
    for x, y, r, h in ((-5.5, 15, 3.6, 5.6), (-1.6, 19, 3.8, 6.4), (4.6, 16, 4.2, 6.6), (8.5, 20, 4, 5)): cone(r, .02, h, (x, y, h / 2 - .4), m=m('#9fb8dc', bump=1, scale=2, var=.15), seg=9, bevel=0); cone(r * .42, .02, h * .42, (x, y - .04, h * .79 - .38), m=m('#ffffff', bump=.6, scale=3), seg=9, bevel=0)
    for x, y, s in ((-3.2, 4, 1.35), (3.4, 5, 1.5), (-4.6, 7.5, 1.6), (4.9, 8.5, 1.5)): tree(x, y, s, ('#4f8f86', '#5fa094', '#eaf4ff'), kind='pine')
    [ball(R.uniform(.02, .045), (R.uniform(-3.4, 3.4), R.uniform(1, 7), R.uniform(.3, 4.8)), m('#ffffff', emit=.8)) for _ in range(80)]; rock(2.4, 1.5, .4, '#dfeafa'); rock(-2.5, 1.2, .5, '#e8f1fc')
@scene
def fire():
    begin('#3a1f3c', '#a8422e', '#ffb45a', '#ffb070', 2.3, .8, (2, -3, 4)); ground(roll(1.1), m('#5a4048', bump=1, scale=6, var=.25)); path('#8a5f58')
    cone(5.0, .9, 5.2, (1.6, 17, 2.2), m=m('#6a3f44', bump=1.2, scale=2.5, var=.2), seg=14, bevel=0); ball(1, (1.6, 17, 4.9), m('#ffb52e', emit=6), (.95, .95, .35)); [tube([(1.6 + a, 16.2, 4.8), (1.6 + a * 2.2, 14.4, 2.8), (1.6 + a * 3.4, 12.4, .4)], [.16, .13, .22], m('#ff8a2a', emit=4), flat=.4) for a in (-.5, .15, .7)]; cone(3, .3, 3.2, (-6, 15, 1.2), m=m('#5f3a48', bump=1.2, scale=2.5), seg=11, bevel=0)
    [cloud(1.2 + i * .6, 19, 6.3 + i * .7, 1.0 + i * .2, '#8a5560', .12) for i in range(3)]
    for x, y, r in ((-2.4, 1.5, .5), (2.6, 1.9, .55), (-3.6, 3.6, .8), (4, 4.5, .9)): rock(x, y, r, '#6a4c56', 1.0)
    for s in (-1, 1): tube([(s * 1.5, 3.4, .0), (s * 2.4, 2.7, .02), (s * 3.6, 2.9, .0), (s * 5, 2.2, .0)], [.16, .22, .26, .3], m('#ff9a2e', emit=4), flat=.2); glow((s * 2.8, 2.6, .5), '#ff8a3a', 90, .4)
    [ball(R.uniform(.012, .035), (R.uniform(-3.2, 3.2), R.uniform(.5, 6), R.uniform(.2, 4.6)), m('#ffc56a', emit=9)) for _ in range(60)]
@scene
def forest():
    begin('#7fc8a0', '#c4ecb0', '#f6ffd8', '#fff2c0', 3.4, .6, (3, -2, 5)); ground(roll(1.0), m('#5f9a4a', bump=.8, scale=12, var=.25)); path('#c9a878')
    for i in range(18): x = R.uniform(1.9, 6.5) * (1 if i % 2 else -1); y = R.uniform(3, 14); s = R.uniform(1.5, 2.3); tube([(x, y, -.1), (x + .1, y, 2.2 * s), (x, y, 4 * s)], [.26 * s, .17 * s, .15 * s], m(('#7a5236', '#8a6242')[i % 2], bump=1, scale=5)); ball(1, (x, y, 3.1 * s), m(('#4f9a45', '#6fb84f', '#86c75a')[i % 3], bump=1, scale=5, var=.3), (1.1 * s, .9 * s, .95 * s))
    for x, y, s in ((-1.75, .9, 1.0), (-2.15, 1.3, .7), (2.0, 1.1, 1.15), (2.9, 2.2, .9)): tube([(x, y, -.02), (x, y, .3 * s)], [.09 * s, .07 * s], m('#fff0d8')); ball(1, (x, y, .32 * s), m(('#e8503c', '#f08a3c')[int(s * 10) % 2], rough=.35, coat=.4), (.26 * s, .26 * s, .19 * s)); [ball(.035 * s, (x + .2 * s * math.cos(a), y - .19 * s * abs(math.sin(a)) , .42 * s), m('#fff8ea')) for a in (.6, 1.6, 2.6)]
    grass(900, '#4f8a3c', h=.22); flowers(50, ('#ffffff', '#ffd257', '#b08af0')); [ball(.03, (R.uniform(-3, 3), R.uniform(1, 6), R.uniform(.4, 3.5)), m('#fff2a0', emit=5)) for _ in range(26)]
@scene
def castle():
    begin('#5a78c8', '#b8d0f8', '#fff0d8', '#ffe2b0', 2.6, .9, (-3, -4, 5)); n = 9; W_ = m('#e6d6c4', bump=.3, scale=5); box((14, .3, 9), (0, 7.2, 4), m=m('#dccbb8', bump=.25, scale=4), bevel=.02)
    for i in range(-4, 5):
        for j in range(-4, 6): box((1.16, 1.16, .1), (i * 1.2, j * 1.2, -.06), m=m('#c98a86' if (i + j) % 2 else '#f3e2d2', rough=.28, coat=.5, bump=.05), bevel=.02)
    box((1.9, 12, .05), (0, 2.5, .02), m=m('#b8354a', rough=.9, bump=.4, scale=30), bevel=.01); [box((.09, 12, .055), (s * .88, 2.5, .025), m=m('#f0b83a', rough=.3, metal=.8), bevel=.005) for s in (-1, 1)]
    for s in (-1, 1):
        for y in (2.4, 5.0): x = s * 2.7; cone(.36, .33, 5.8, (x, y, 2.9), m=W_, bevel=.02); [cone(r, r, h, (x, y, z), m=m('#f0b83a', rough=.3, metal=.8), bevel=.03) for r, h, z in ((.46, .16, .08), (.42, .10, 4.1))]
        plate([(-.42, 0), (.42, 0), (.42, -1.9), (0, -2.4), (-.42, -1.9)], .02, m('#3f62d6' if s < 0 else '#a24bb8', rough=.85, bump=.4, scale=30), .012, (s * 1.5, 6.9, 4.7)); plate(round_star(.26, .14), .03, m('#f0b83a', rough=.3, metal=.8), .02, (s * 1.5, 6.82, 3.7))
    plate([(p.x, p.y) for p in curve([(-.95, 0, 0), (-.95, 2.2, 0), (0, 3.4, 0), (.95, 2.2, 0), (.95, 0, 0)], 8)], .02, m('#cfe6ff', emit=1.5), .01, (0, 6.98, 1.0)); tube([(-1, 6.9, 1.0), (-1, 6.9, 3.2), (0, 6.9, 4.45), (1, 6.9, 3.2), (1, 6.9, 1.0)], .09, m('#f0b83a', rough=.3, metal=.8)); [tube([(x, 6.9, 1), (x, 6.9, 4.2 - abs(x))], .03, m('#f0b83a', rough=.3, metal=.8)) for x in (-.4, .4)]
@scene
def space():
    begin('#0e1138', '#2b2168', '#6a3f9c', '#d8dcff', 2.8, .9, (-3, -4, 4)); ground(lambda x, y: .06 * math.sin(x * 1.3 + y) + max(0, y - 2) * -.03, m('#b6a8d8', bump=.6, scale=5, var=.12)); stars_(260, (-.2, 11))
    for x, y, r in ((-2.1, 1.4, .45), (2.4, 2.4, .7), (-3.6, 4.4, .9), (1.6, .3, .2), (.6, 5, .6)): ring(r, r * .2, (x, y, .02), m=m('#c6b8e6', bump=.5), scale=(1, .8, .6)); ball(1, (x, y, .0), m('#9a8cc4', bump=.4), (r * .95, r * .75, .03))
    ball(1.35, (2.6, 15, 5.0), m('#f7a86a', bump=.1, var=.25, scale=3)); ring(2.1, .13, (2.6, 15, 5.0), (.5, .35, 0), m('#ffe2a8', emit=.4), scale=(1, 1, .3)); ball(.7, (-3.1, 16, 5.6), m('#6fd0e0', var=.3, scale=4, bump=.2)); ball(.3, (-1.9, 16, 3.6), m('#e88ab8'))
@scene
def candy():
    begin('#a99cf4', '#f7b8dc', '#fff0dc', '#fff4e0', 2.9, .8); ground(roll(1.2), m('#fbd3e6', rough=.6, bump=.2)); path('#fff6e8'); hill(-6, 16, 7, 3.4, m('#c8b0f4')); hill(6.5, 18, 8, 3.8, m('#a9e0ea')); hill(0, 24, 9, 4, m('#ffd9b8'))
    for x, y, h, a, b in ((-2.6, 2.6, 1.9, '#ff7aa8', '#fff6ee'), (2.9, 3.4, 2.2, '#63cfe0', '#fff6ee'), (-4, 6.5, 2.7, '#ffd257', '#ff9f7a'), (4.4, 7.5, 2.7, '#b08af0', '#fff6ee')):
        tube([(x, y, 0), (x, y, h)], .055, m('#ffffff', rough=.3)); cone(.55, .55, .18, (x, y, h + .4), (math.pi / 2, 0, 0), m(a, rough=.2, coat=.8, bump=0), bevel=.06); tube([(x + r * .115 * math.cos(r * 1.1), y - .1, h + .4 + r * .115 * math.sin(r * 1.1)) for r in [k * .45 for k in range(1, 10)]], .05, m(b, rough=.2, coat=.8, bump=0))
    for i in range(26): x = R.uniform(1.3, 3.6) * (1 if i % 2 else -1); ball(.13 * R.uniform(.7, 1.5), (x, R.uniform(.2, 3.5), .08), m(('#ff8fb4', '#8fdcf0', '#ffd98a', '#b8e08a', '#c8a8f8')[i % 5], rough=.3, coat=.5, bump=.1), (1, 1, .8))
    cloud(-2.8, 15, 4.9, 1.5, '#ffe6f2', .35); cloud(3.4, 16, 5.8, 1.2, '#ffe6f2', .35); cloud(.4, 19, 6.8, 1.0, '#fff2e2', .35)
@scene
def beach():
    begin('#4fb4ee', '#a4e2f8', '#fff3d2', '#fff0cc', 3.4, .75); ground(lambda x, y: .05 * math.sin(x * 1.3 + y) - .06 * max(0, y - 3.4), m('#f6deaa', bump=.6, scale=16, var=.08)); box((60, 24, .1), (0, 16.4, -.02), m=m('#3cc0d6', rough=.12, coat=.8, bump=.5, scale=3)); [tube([(x, y + .12 * math.sin(x * 2 + y), .05) for x in np.linspace(-9, 9, 40)], [.05, .09, .05], m('#ffffff', rough=.6), flat=.4) for y in (4.5, 6.2, 9.0)]
    for x, y, s, l in ((-3.3, 3.2, 1.3, .55), (3.7, 5.0, 1.5, -.6)):
        T = Vector((x + l, y, 2.3 * s)); tube([(x, y, -.1), (x + l * .35, y, 1.1 * s), T], [.16 * s, .12 * s, .10 * s], m('#a9764a', bump=1, scale=9)); [tube([T, T + Vector((math.cos(a) * .55, math.sin(a) * .3, .32)) * s, T + Vector((math.cos(a) * 1.15, math.sin(a) * .5, -.12)) * s, T + Vector((math.cos(a) * 1.35, math.sin(a) * .6, -.62)) * s], [.05, .17, .14, .01], m(('#4fa84a', '#6fc25a')[i % 2], bump=.5), flat=.25, groove=.2, grooves=4) for i, a in enumerate(np.arange(8) * math.pi / 4 + .2)]; [ball(.12 * s, tuple(T + Vector((dx, -.1, -.1))), m('#8a5a38')) for dx in (-.1, .1)]
    for i in range(8): a = i * math.pi / 4; plate([(0, 0), (1.05 * math.cos(a), 1.05 * math.sin(a)), (1.05 * math.cos(a + math.pi / 4), 1.05 * math.sin(a + math.pi / 4))], .02, m(('#ff7a6b', '#fff8ec')[i % 2], rough=.7), .01, (2.35, 2.2, 1.95), (.5, .2, 0))
    tube([(2.45, 2.35, 0), (2.3, 2.15, 2.1)], .04, m('#fff8ec')); [plate(round_star(r, r * .5), .05, m('#ff9f5a', bump=.8, scale=30), .04, (x, y, .08), (.15, 0, .4)) for x, y, r in ((-1.6, .5, .17), (1.7, .2, .13))]; ball(.34, (-2.2, 1.4, .32), m('#ffd257', rough=.35, coat=.5)); ring(.342, .035, (-2.2, 1.4, .32), (.5, .4, 0), m('#ff7a6b', rough=.35)); cloud(-2.4, 22, 6.0, 1.6, e=.3); cloud(4, 23, 7.2, 1.2, e=.3)
@scene
def rainbow():
    begin('#6cb6f4', '#c6e4ff', '#fff4e6', '#fff4dc', 3.0, .85); [cloud(R.uniform(-5, 5), R.uniform(.9, 9), R.uniform(-.55, -.2), R.uniform(1.2, 2.0), '#ffffff', .25) for _ in range(26)]; ground(lambda x, y: -.22, m('#eef6ff', rough=1)); cone(1.35, 1.25, .16, (0, .15, -.07), m=m('#ffffff', rough=1, emit=.2), bevel=.07)
    [tube([(math.cos(a) * (4.7 - i * .30), 11, .3 + math.sin(a) * (5.4 - i * .30)) for a in np.linspace(0, math.pi, 24)], [.17], m(c, rough=.5, emit=.55)) for i, c in enumerate(('#ff6f6f', '#ffa64d', '#ffe066', '#7ed77e', '#5cb8f0', '#7f86ea', '#b983ea'))]; [cloud(s * 4.0, 9.6, .7, 1.5, '#ffffff', .4) for s in (-1, 1)]; [plate(star(r, r * .42, 5, .2), .02, m('#fff2b0', emit=1.6), .02, (x, 7, z)) for x, z, r in ((-2.4, 3.6, .14), (2.7, 4.2, .17), (-3.4, 5.2, .11), (1.0, 6.1, .12), (-.9, 5.4, .09))]
@scene
def autumn():
    begin('#f2b96a', '#ffdf9e', '#fff4d6', '#ffdca0', 3.2, .7, (3, -3, 4.5)); ground(roll(1.1), m('#c9a24e', bump=.8, scale=12, var=.3)); path('#d9b488'); hill(-6, 17, 7, 3.4, m('#e0914e')); hill(6.5, 19, 8, 3.8, m('#e8b05a')); hill(0, 24, 9, 4, m('#f3cf8e'))
    for x, y, s in ((-3.2, 3.8, 1.4), (3.5, 5.2, 1.6), (-4.8, 8, 1.6), (5.2, 9, 1.6)): tree(x, y, s, ('#e8762c', '#f0a236', '#d8503a', '#f4c24a'))
    for i in range(170): x, y = R.uniform(-3.6, 3.6), R.uniform(-1.8, 5); ball(1, (x, y, .05 if i < 130 else R.uniform(.5, 4)), m(('#e8762c', '#f0a236', '#d8503a', '#f4c24a')[i % 4], rough=.6), (.075, .05, .012), (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 3)), 12)
    for x, y, r in ((-1.75, .9, .36), (-2.35, 1.5, .27), (2.1, 1.1, .42), (2.8, 1.7, .28)): [ball(1, (x + math.sin(a) * r * .5, y - math.cos(a) * r * .5, r * .7), m('#ee7d2c', rough=.45, coat=.3, bump=.1), (r * .55, r * .55, r * .75)) for a in np.arange(8) * math.pi / 4]; tube([(x, y, r * 1.3), (x + .05, y, r * 1.8)], [.05, .035], m('#6f8a3c'))
@scene
def crystal():
    begin('#241c5c', '#4a3a9c', '#8a6ad8', '#d8c8ff', 1.7, 1.0, (-2, -3, 5)); ground(roll(1.2), m('#4b3f8f', bump=.9, scale=7, var=.25)); path('#8f7fd0'); box((16, .4, 12), (0, 13, 4), m=m('#33297a', bump=1, scale=2, var=.3))
    for i in range(46):
        s_ = 1 if i % 2 else -1; x = s_ * R.uniform(1.7, 5.6); y = R.uniform(.9, 11); h = R.uniform(.5, 1.6) * (1 + y * .12); c = ('#7fe6ff', '#c79bff', '#ff9fd8', '#8fb4ff')[i % 4]; tube([(x, y, -.1), (x + R.uniform(-.35, .35), y, h)], [h * .16, h * .02], m(c, rough=.08, coat=1, emit=.55, bump=0), seg=6, steps=1)
    [tube([(x, R.uniform(6, 11), 9), (x + R.uniform(-.2, .2), 9, R.uniform(5.2, 6.6))], [.32, .02], m('#8f7fe8', rough=.1, coat=1, emit=.35, bump=0), seg=6, steps=1) for x in np.linspace(-4.5, 4.5, 11)]; glow((-2.6, 2.5, 1.4), '#7fe6ff', 120); glow((2.8, 3.0, 1.6), '#ff9fd8', 120); [ball(.025, (R.uniform(-3, 3), R.uniform(1, 6), R.uniform(.3, 4)), m('#e8f8ff', emit=7)) for _ in range(40)]
# ─── The Quest Masters' own places (assets: scene-gm_*.webp) ───
def shelves(x, y, w, h, rot=0, rows=5):
    W = m('#7a4e32', bump=.5, scale=6); box((w, .5, h), (x, y + .12, h / 2), (0, 0, rot), W, .03); tones = ('#a8433f', '#2f6d7a', '#d9a441', '#5a7a4a', '#5b4a86', '#e8d5b0', '#b5654a', '#34507e')
    for r in range(rows):
        z = .18 + r * (h - .25) / rows; box((w - .1, .62, .06), (x, y - .02, z), (0, 0, rot), m('#9a6844', bump=.4, scale=6), .015); a = -w / 2 + .15
        while a < w / 2 - .2:
            b = R.uniform(.07, .15); t = R.uniform(.55, .82) * (h - .25) / rows
            if R.random() < .1: ball(.12, (x + a + .12, y - .22, z + .16), m(R.choice(('#d9a441', '#6fc3c8', '#e7a07a')), rough=.3, coat=.6)); a += .32; continue
            box((b, .34, t), (x + a + b / 2, y - .16, z + .03 + t / 2), (0, R.uniform(-.05, .05), rot), m(R.choice(tones), rough=.7), .012); a += b + .012
def arch(x, y, w, h, z=0, light='#ffe9b8', e=1.6, frame='#8a5a3a'):
    P = [(p.x, p.y) for p in curve([(-w, 0, 0), (-w, h * .66, 0), (-w * .72, h * .9, 0), (0, h, 0), (w * .72, h * .9, 0), (w, h * .66, 0), (w, 0, 0)], 6)]; plate(P, .02, m(light, emit=e), .01, (x, y, z)); M = m(frame, bump=.4, scale=6)
    tube([(x + a, y - .06, z + b) for a, b in P[::3]] + [(x + w, y - .06, z)], .10, M); [tube([(x + a, y - .05, z), (x + a, y - .05, z + h * (1 - .3 * abs(a / w)))], .035, M) for a in (-w * .33, w * .33)]; [tube([(x - w, y - .05, z + b), (x + w, y - .05, z + b)], .035, M) for b in (h * .3, h * .62)]
def boards(a, b):
    for i in range(-9, 10): box((.56, 16, .08), (i * .58, 3, -.05), m=m((a, b)[i % 2], bump=.4, scale=7, rough=.45, coat=.25), bevel=.012)
@scene
def gm_study():
    begin('#3a2a3c', '#6a4a48', '#8a6048', '#ffd9a0', 1.9, .85, (-3, -5, 5)); boards('#a5714a', '#93633f'); box((16, .3, 9), (0, 7.4, 4), m=m('#5c4a5e', bump=.25, scale=5), bevel=.02); arch(0, 7.1, 1.25, 4.3, 1.0, '#ffe2a6', 1.5); [shelves(s * 3.15, 6.6, 2.9, 5.6) for s in (-1, 1)]
    turned([(1.75, .0), (1.72, .03), (.01, .035)], m('#2f6d7a', rough=1, bump=.5, scale=26), (0, .5, .0)); ring(1.5, .035, (0, .5, .04), m=m('#e8c06a', rough=.9), scale=(1, 1, .4)); box((1.7, .8, .1), (-2.9, 3.0, 1.0), m=m('#7a4e32', rough=.4, coat=.3), bevel=.03); [cone(.07, .06, 1.0, (-2.9 + s * .7, 3.0 + t * .3, .5), m=m('#6a4229')) for s in (-1, 1) for t in (-1, 1)]
    ball(.30, (-3.2, 3.0, 1.52), m('#3f9aa8', rough=.3, coat=.5, var=.5, scale=5)); ring(.36, .025, (-3.2, 3.0, 1.52), (1.3, .3, 0), m('#e8c06a', metal=.8, rough=.3)); [box((.42, .3, .08), (-2.45, 2.95, 1.09 + i * .085), (0, 0, .2 * i), m(c), .015) for i, c in enumerate(('#a8433f', '#d9a441', '#5a7a4a'))]
    cone(.05, .05, 2.2, (2.75, 3.0, 1.1), m=m('#c9973f', metal=.8, rough=.3)); cone(.44, .22, .46, (2.75, 3.0, 2.35), m=m('#ffdf9a', emit=1.5)); cone(.26, .22, .07, (2.75, 3.0, .03), m=m('#c9973f', metal=.8, rough=.3)); glow((2.75, 2.2, 2.2), '#ffcf86', 160); glow((0, 5.6, 3.2), '#ffd9a0', 220, 1.6)
@scene
def gm_tower():
    begin('#0f1640', '#28306e', '#5a56a8', '#cfd8ff', 1.5, 1.0, (-3, -4, 5)); boards('#5d6a9a', '#535f8e'); stars_(230, (1.2, 11)); ball(.85, (2.5, 21, 7.2), m('#fff2cc', emit=1.5)); W = m('#8f9ccc', bump=.5, scale=5)
    for x in (-4.4, -2.75, 2.75, 4.4): cone(.24, .20, 5.2, (x, 5.4, 2.6), m=W, bevel=.03); cone(.36, .30, .2, (x, 5.4, .1), m=W); cone(.24, .36, .2, (x, 5.4, 5.2), m=W)
    tube([(-6, 5.4, 5.45), (6, 5.4, 5.45)], .20, W); box((13, .22, .16), (0, 5.4, 1.02), m=W, bevel=.03); [cone(.07, .07, .95, (x, 5.4, .5), m=W, bevel=.02) for x in np.arange(-5.8, 5.9, .42)]
    d = Vector((-.45, .5, .72)).normalized(); c = Vector((2.55, 2.7, 1.75)); [tube([c + d * a, c + d * b], r, m(t, metal=.6 if t != '#6b3f25' else 0, rough=.3)) for a, b, r, t in ((-.6, -.1, .10, '#d9a441'), (-.1, .7, .15, '#6b3f25'), (.7, 1.2, .20, '#d9a441'))]; [tube([c, (c.x + a, c.y + b, 0)], .04, m('#6b3f25')) for a, b in ((-.5, -.3), (.5, -.3), (0, .5))]
    [ring(r, .03, (-2.7, 2.9, 1.55), q, m('#e8c06a', metal=.85, rough=.25)) for r, q in ((.55, (1.57, 0, 0)), (.50, (1.0, .5, 0)), (.45, (.3, 1.1, 0)))]; ball(.15, (-2.7, 2.9, 1.55), m('#ffd98a', emit=1.3)); cone(.25, .06, 1.0, (-2.7, 2.9, .5), m=m('#7a4e32')); glow((-2.4, 2, 2.0), '#ffd08a', 120); glow((2.4, 1.6, 2.6), '#a9b8ff', 130); turned([(1.6, .0), (1.57, .03), (.01, .035)], m('#3b3a7e', rough=1, bump=.5, scale=26), (0, .5, .0)); ring(1.38, .032, (0, .5, .04), m=m('#e8c06a', rough=.9), scale=(1, 1, .4))
@scene
def gm_garden():
    begin('#8fd0ee', '#d6f0ea', '#fff6dc', '#fff0c8', 3.0, .75, (3, -3, 5)); [box((1.16, 1.16, .1), (i * 1.2, j * 1.2, -.06), m=m(('#e3cba4', '#d8bd94')[(i + j) % 2], bump=.5, scale=8), bevel=.03) for i in range(-5, 6) for j in range(-4, 7)]; hill(-6, 19, 8, 3.6, m('#86bf72', bump=.8, scale=5)); hill(6.5, 21, 9, 4.2, m('#9acb80', bump=.8, scale=5))
    F = m('#f7f3e6', rough=.5); [tube([(x, 7, 0), (x, 7, 3.2), (x * .72, 7, 4.9), (0, 7, 5.8)], .07, F) for x in (-4.4, -2.9, -1.45, 1.45, 2.9, 4.4)]; [tube([(-4.4, 7, z), (4.4, 7, z)], .05, F) for z in (1.0, 3.2)]
    for i in range(26): x = R.uniform(1.65, 4.6) * (1 if i % 2 else -1); y = R.uniform(2.0, 6.4); k = R.uniform(.35, .75); cone(.17 * k / .5, .24 * k / .5, .4 * k / .5, (x, y, .2 * k / .5), m=m('#c9724a', bump=.4)); ball(1, (x, y, .75 * k / .5), m(('#5f9a45', '#7bb55a', '#4f8f5a')[i % 3], bump=1, scale=8, var=.3), (.36 * k / .5, .34 * k / .5, .40 * k / .5)); [ball(.055, (x + R.uniform(-.3, .3) * k / .5, y - .30 * k / .5, (.75 + R.uniform(-.25, .3)) * k / .5), m(('#ff8fb4', '#ffd257', '#ffffff', '#b08af0')[i % 4], rough=.5)) for _ in range(6)]
    for x in (-3.6, 3.6): [ball(.13, (x + R.uniform(-.7, .7), 6.8, R.uniform(3.2, 4.7)), m('#e88ab8' if x < 0 else '#ffc86a')) for _ in range(22)]
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; only = next((x[5:].split(',') for x in a if x.startswith('only=')), list(SC)); os.makedirs(a[0], exist_ok=True)
    for n in only: R.seed(7); SC[n](); bpy.context.scene.render.filepath = f'{a[0]}/{n}.png'; bpy.ops.render.render(write_still=True); print('SCENE', n)
