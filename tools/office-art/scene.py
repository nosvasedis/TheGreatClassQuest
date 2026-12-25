# The reception wall behind Home and the wood the Office is built from.
# blender -b --factory-startup -P tools/office-art/scene.py -- <out folder> <oak|study> [names...]
import bpy, math, os, sys, random
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
_argv = sys.argv[:]
sys.argv = sys.argv[:sys.argv.index('--') + 1] + ['', '__none__']
src = open(os.path.join(HERE, 'render.py'), encoding='utf8').read().split('for n in (ONLY or ITEMS)')[0].replace('os.makedirs(OUT, exist_ok=True)', '')
exec(src)
a = _argv[_argv.index('--') + 1:]
OUT, LOOK, NAMES = a[0], a[1], a[2:] or ['terrace', 'plank']
os.makedirs(OUT, exist_ok=True)
P = dict(
    oak=dict(wood=('#d79a55', '#a8652c'), dark=('#a8652c', '#7b431b'), wall='#f3dfb8', sky='#bfe4fb', sun=(1, .93, .8), key=1500, world=.75, books=['#c9503c', '#4f8fd0', '#3d9a5f', '#e8a93a', '#8a62c4', '#f1dcb0']),
    honey=dict(wood=('#eabf78', '#cf9447'), dark=('#c98d45', '#a3682a'), wall='#f3dfb8', sky='#bfe4fb', sun=(1, .95, .86), key=1500, world=.75, books=['#d9594f', '#4f7fe0', '#3da070', '#f0b13c', '#8a62d4', '#f6e6c2', '#3aa6b8']),
    study=dict(wood=('#7d4a28', '#4d2914'), dark=('#5d3219', '#351a0c'), wall='#1f5548', sky='#22406e', sun=(1, .8, .55), key=650, world=.3, books=['#8d2f34', '#2c5a86', '#c98f34', '#54407e', '#d9c497', '#2f7a5c']),
)[LOOK]


def wood(pair, scale=1.0, along='X', rough=.42, coat=.25):
    m = mat('#ffffff', rough, 0, coat)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    s = [9 * scale] * 3
    s['XYZ'.index(along)] = .7 * scale
    mp.inputs['Scale'].default_value = s
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    add = nt.nodes.new('ShaderNodeVectorMath')
    no = nt.nodes.new('ShaderNodeTexNoise')
    no.inputs['Detail'].default_value = 7
    no.inputs['Distortion'].default_value = .7
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .34, .7
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = srgb(pair[1]), srgb(pair[0])
    mix = nt.nodes.new('ShaderNodeVectorMath')
    mix.operation = 'SCALE'
    mix.inputs['Scale'].default_value = 40
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(oi.outputs['Random'], comb.inputs[0]); nt.links.new(oi.outputs['Random'], comb.inputs[1])
    nt.links.new(comb.outputs[0], mix.inputs[0])
    nt.links.new(tc.outputs['Object'], add.inputs[0]); nt.links.new(mix.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], no.inputs['Vector'])
    nt.links.new(no.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    bu = nt.nodes.new('ShaderNodeBump')
    bu.inputs['Strength'].default_value = .12
    nt.links.new(no.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m


def place(name, at, scale=.5, turn=0):
    before = set(bpy.context.scene.objects)
    ITEMS[name]()
    e = bpy.data.objects.new('g', None)
    bpy.context.collection.objects.link(e)
    for o in set(bpy.context.scene.objects) - before - {e}:
        o.parent = e
    e.location, e.scale, e.rotation_euler = at, [scale] * 3, (0, 0, turn)


def camera(w, x, z, rx, ry, tilt=0):
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = w
    o = bpy.data.objects.new('c', cam)
    o.location, o.rotation_euler = (x, -20, z + 20 * math.tan(tilt)), (math.pi / 2 - tilt, 0, 0)
    bpy.context.collection.objects.link(o)
    s = bpy.context.scene
    s.camera, s.render.resolution_x, s.render.resolution_y = o, rx, ry


def save(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, f'{LOOK}-{name}.png')
    bpy.ops.render.render(write_still=True)


def terrace():
    """The office high in the clouds: a honey-wood counter, two posts, a beam and a bookshelf. The sky is see-through."""
    reset(); random.seed(11)
    bg = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[1].default_value = .85
    W, D, V = wood(P['wood']), wood(P['dark']), wood(P['wood'], along='Z')
    box(W, (40, 2.6, .3), (0, -.3, -1.25), bevel=.12)
    box(D, (40, .3, .5), (0, .9, -1.5), bevel=.05)
    # the beam and its posts
    box(D, (17, .5, .34), (7.2, .9, 3.72), bevel=.1)
    for x in (-.9, 7.55):
        box(V, (.4, .4, 5.4), (x, .9, 1.2), bevel=.09)
        for z in (-.92, 3.3):
            box(D, (.62, .62, .3), (x, .9, z), bevel=.08)
    for x, k in ((-.45, 1), (7.1, -1)):
        box(D, (.95, .22, .2), (x, .9, 3.2), (0, k * -.8, 0), .05)
    # shelves
    for z, y0 in ((.95, 0), (2.25, 1)):
        box(D, (4.1, .85, .14), (1.75, .75, z), bevel=.05)
        px = -.15
        while px < 3.45:
            w, h = random.uniform(.15, .28), random.uniform(.68, .98)
            if random.random() < .1:
                px += .2; continue
            box(mat(random.choice(P['books']), .55, 0, .2), (w, .5, h), (px + w / 2, .7, z + .07 + h / 2), (0, random.choice((0, 0, 0, .05)), 0), .03)
            for q in (.8, .2):
                box(brass(), (w * .82, .02, .035), (px + w / 2, .44, z + .07 + h * q), bevel=.005)
            px += w + .015
    for x in (-.2, 3.7):
        box(D, (.12, .7, 2.9), (x, .75, 2.15), bevel=.04)
    # hanging lantern and pots
    cyl(brass(), .02, .7, (5.65, .6, 3.3)); place('lantern', (5.65, .6, 1.72), .66)
    leaf, leaf2 = mat('#4da35c', .6), mat('#7cc46a', .6)
    def pot(x, y, z, r, n, tall):
        cyl(mat('#d9774c', .6), r * .8, r * 1.5, (x, y, z + r * .75), bevel=.04, r2=r)
        for i in range(n):
            t = i * 2.4
            o = ball(leaf if i % 3 else leaf2, r * .72, (x + r * 1.0 * math.cos(t) * (i % 3 + 1) / 3, y + r * .5 * math.sin(t), z + r * 1.8 + (i % 5) * r * tall), (.55, .35, 1.2))
            o.rotation_euler = (0, math.cos(t) * .8, 0)
    pot(6.6, .3, -1.1, .34, 18, .42); pot(-3.1 + 14, .3, -1.1, .4, 18, .4)
    # leaves along the beam
    for i in range(70):
        x = random.uniform(-1.4, 9.4)
        o = ball(leaf if i % 3 else leaf2, random.uniform(.12, .2), (x, .62, 3.72 + random.uniform(-.28, .2) - (.5 * random.random() if i % 6 == 0 else 0)), (.6, .35, 1.1))
        o.rotation_euler = (0, random.uniform(-1.4, 1.4), 0)
    place('bell', (.35, -.55, -1.1), .5); place('book', (1.75, -.1, -1.1), .42, -.1); place('hourglass', (4.95, -.25, -1.1), .52, .2)
    place('tray', (3.25, -.3, -1.1), .52, .06)
    d = bpy.data.lights.new('s', 'AREA'); d.energy, d.size, d.color = 1250, 3, P['sun']
    o = bpy.data.objects.new('s', d); o.location = (-4, -8, 9)
    o.rotation_euler = (Vector((2, .5, .8)) - o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    camera(24, -2.1, 1.08, 2400, 540, .1)
    save('terrace')


def plank():
    reset()
    bpy.context.scene.render.film_transparent = False
    for i in range(4):
        box(wood(P['wood'], .8), (24, .3, 1.0), (0, 0, i - 1.5), bevel=.025)
    light('AREA', (-2, -8, 7), 900, 6, (1, .95, .86))
    camera(8, 0, 0, 1024, 512)
    save('plank')


for n in NAMES:
    globals()[n]()
