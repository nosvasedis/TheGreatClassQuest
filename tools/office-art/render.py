# The School Office's little objects and materials, modelled and lit in Blender, saved as PNG.
# blender -b --factory-startup -P tools/office-art/render.py -- <out folder> [names...]
import bpy, math, sys, os
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = args[0], args[1:]
SIZE = int(os.environ.get('SIZE', '320'))
SAMPLES = int(os.environ.get('SAMPLES', '96'))
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA'):
            try:
                prefs.compute_device_type = kind
                prefs.get_devices()
                for d in prefs.devices:
                    d.use = d.type == kind
                s.cycles.device = 'GPU'
                break
            except TypeError:
                continue
    except Exception:
        pass
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = SIZE
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.86, 0.9, 1, 1)
    bg.inputs[1].default_value = 0.55


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def mat(color, rough=.45, metal=0, coat=0, emit=0, trans=0):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Transmission Weight'].default_value = trans
    if emit:
        b.inputs['Emission Color'].default_value = srgb(color)
        b.inputs['Emission Strength'].default_value = emit
    return m


def brass():
    return mat('#f0b43c', .24, .85)


def finish(o, m, bevel=.04, smooth=True, seg=4):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, seg, 'ANGLE'
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
        if bevel:
            n = o.modifiers.new('n', 'WEIGHTED_NORMAL')
            n.keep_sharp = False
    return o


def box(m, size, at=(0, 0, 0), rot=(0, 0, 0), bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel)


def cyl(m, r, h, at=(0, 0, 0), rot=(0, 0, 0), bevel=.03, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at, rotation=rot)
    return finish(bpy.context.object, m, bevel)


def ball(m, r, at=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=at)
    o = bpy.context.object
    o.scale = scale
    return finish(o, m, 0)


def ring(m, r, t, at=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=72, minor_segments=24, location=at, rotation=rot)
    return finish(bpy.context.object, m, 0)


def spin(m, pts, at=(0, 0, 0)):
    """A turned shape from (radius, height) points."""
    n, verts, faces = 72, [], []
    for r, z in pts:
        for i in range(n):
            a = i / n * math.tau
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(len(pts) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    me = bpy.data.meshes.new('s')
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('s', me)
    o.location = at
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    return finish(o, m, 0)


def slab(m, pts, depth, at=(0, 0, 0), rot=(0, 0, 0), bevel=.03):
    """A flat outline (x, z) pulled to a depth along y."""
    n = len(pts)
    v = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('p')
    me.from_pydata(v, [], f)
    me.update()
    o = bpy.data.objects.new('p', me)
    o.location, o.rotation_euler = at, rot
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    return finish(o, m, bevel)


def star(m, r, depth, at, rot=(0, 0, 0), bevel=.05):
    pts = [((r if i % 2 == 0 else r * .5) * math.sin(i * math.pi / 5), (r if i % 2 == 0 else r * .5) * math.cos(i * math.pi / 5)) for i in range(10)]
    return slab(m, pts, depth, at, rot, bevel)


PAPER, CREAM, INK = '#fff6df', '#f7e3b5', '#7a4a1e'


def bell():
    base = mat('#7b4322', .35, 0, .5)
    cyl(base, 1.12, .24, (0, 0, .12), bevel=.09)
    spin(brass(), [(.98, .27), (1.0, .32), (.97, .42), (.9, .66), (.74, .94), (.48, 1.14), (.2, 1.22), (0, 1.23)])
    ring(brass(), .98, .045, (0, 0, .3))
    cyl(brass(), .09, .22, (0, 0, 1.3))
    ball(brass(), .17, (0, 0, 1.45), (1, 1, .75))


def key():
    b = brass()
    ring(b, .46, .13, (-.62, 0, .72), (math.pi / 2, 0, 0))
    cyl(b, .1, 1.5, (.5, 0, .72), (0, math.pi / 2, 0))
    ring(b, .12, .06, (-.08, 0, .72), (0, math.pi / 2, 0))
    box(b, (.16, .16, .42), (1.12, 0, .48))
    box(b, (.16, .16, .3), (.82, 0, .54))
    t = slab(mat(CREAM, .7), [(-.3, -.5), (.3, -.5), (.3, .3), (.12, .48), (-.12, .48), (-.3, .3)], .06, (-.78, -.12, -.25), (0, .16, 0))
    ring(b, .1, .03, (-.72, -.16, .08), (math.pi / 2, 0, 0))


def letter():
    p = mat('#fff1cf', .6)
    box(p, (2.3, .16, 1.55), (0, 0, .8), bevel=.05)
    slab(mat('#ffe2a4', .6), [(-1.13, .76), (1.13, .76), (.1, -.2), (-.1, -.2)], .07, (0, -.12, .8), bevel=.03)
    w = mat('#cf3a3f', .28, 0, .6)
    cyl(w, .32, .13, (0, -.2, .64), (math.pi / 2, 0, 0), .06)
    star(mat('#ee6a62', .3, 0, .5), .19, .06, (0, -.28, .64), bevel=.015)


def folder():
    box(mat('#4f8fd0', .5), (2.1, .1, 1.5), (.02, .18, .84), bevel=.05)
    slab(mat('#4f8fd0', .5), [(-1.0, 1.5), (-.95, 1.78), (-.28, 1.78), (-.16, 1.5)], .1, (0, .18, 0), bevel=.03)
    box(mat(PAPER, .7), (1.86, .06, 1.5), (.03, .06, .96), (0, .02, 0), .02)
    box(mat('#ffffff', .7), (1.86, .05, 1.5), (-.02, 0, .9), (0, -.03, 0), .02)
    box(mat('#6fb0ec', .45, 0, .2), (2.2, .12, 1.28), (0, -.16, .68), (-.13, 0, 0), .06)
    box(mat(CREAM, .6), (.9, .04, .32), (0, -.27, .84), (-.13, 0, 0), .02)


def hourglass():
    w = brass()
    for z in (.1, 2.0):
        cyl(w, .78, .18, (0, 0, z), bevel=.07)
    for a in range(3):
        t = a / 3 * math.tau + .5
        cyl(w, .055, 1.8, (.64 * math.cos(t), .64 * math.sin(t), 1.05))
    prof = [(.5, .2), (.54, .4), (.46, .72), (.2, .97), (.09, 1.05), (.2, 1.13), (.46, 1.38), (.54, 1.7), (.5, 1.9)]
    g = spin(mat('#dff3ff', .04, 0, 0, 0, .95), prof)
    s = mat('#f59b2d', .6)
    spin(s, [(.0, .2), (.47, .2), (.49, .38), (.28, .56), (0, .7)])
    spin(s, [(.04, 1.07), (.2, 1.18), (.42, 1.42), (.44, 1.5), (0, 1.47)])


def calendar():
    box(mat(PAPER, .65), (1.9, .3, 1.75), (0, 0, .92), bevel=.09)
    box(mat('#d9473f', .35, 0, .4), (1.94, .34, .55), (0, 0, 1.56), bevel=.1)
    for x in (-.52, .52):
        ring(brass(), .15, .05, (x, -.08, 1.86), (0, math.pi / 2, 0))
    c = [mat('#cfd9e8', .6), mat('#f4a62a', .35, 0, .4)]
    for r in range(3):
        for k in range(4):
            box(c[1 if (r, k) == (1, 2) else 0], (.28, .06, .22), (-.6 + k * .4, -.16, 1.04 - r * .33), bevel=.03)


def chair():
    w = mat('#b9743a', .4, 0, .3)
    for x in (-.52, .52):
        for y in (-.42, .42):
            cyl(w, .075, .85, (x, y, .42))
        cyl(w, .075, 1.2, (x, .46, 1.4))
        ball(brass(), .11, (x, .46, 2.03))
    box(w, (1.3, 1.1, .14), (0, 0, .86), bevel=.06)
    box(mat('#4aa56c', .8), (1.12, .95, .2), (0, -.02, 1.0), bevel=.1)
    box(mat('#4aa56c', .8), (.92, .16, .72), (0, .42, 1.5), bevel=.08)
    box(w, (1.05, .12, .14), (0, .46, 1.92), bevel=.05)


def lantern():
    m = mat('#c98a2c', .3, .8)
    cyl(m, .66, .16, (0, 0, .1), bevel=.06)
    cyl(m, .5, .12, (0, 0, .24))
    cyl(mat('#ffe9b0', .1, 0, 0, .25, .5), .46, 1.0, (0, 0, .8), bevel=.05)
    ball(mat('#ffab2e', .5, 0, 0, 5), .2, (0, 0, .72), (1, 1, 1.5))
    for a in range(4):
        t = a / 4 * math.tau + .785
        cyl(m, .045, 1.05, (.5 * math.cos(t), .5 * math.sin(t), .8))
    cyl(m, .64, .12, (0, 0, 1.35))
    cyl(m, .58, .4, (0, 0, 1.6), r2=.14)
    ring(m, .24, .05, (0, 0, 1.98), (math.pi / 2, 0, 0))


def scroll():
    p = mat('#fff0cb', .7)
    box(p, (1.45, .06, 1.7), (0, 0, 1.05), bevel=.02)
    for z in (.18, 1.92):
        cyl(p, .19, 1.55, (0, -.06, z), (0, math.pi / 2, 0), .02)
        for x in (-.88, .88):
            ball(brass(), .14, (x, -.06, z))
    l = mat('#c9a566', .8)
    for i in range(3):
        box(l, (.95 - (i == 2) * .35, .03, .07), (-(i == 2) * .17, -.05, 1.55 - i * .24), bevel=.012)
    cyl(mat('#3d9a5f', .3, 0, .5), .3, .1, (.38, -.1, .62), (math.pi / 2, 0, 0), .04)
    star(mat('#ffe9a8', .3, .2), .18, .06, (.38, -.18, .62), bevel=.012)


def school():
    w = mat('#fbe7c2', .7)
    r = mat('#c9503c', .45, 0, .2)
    box(w, (2.2, .9, .95), (0, .1, .5), bevel=.04)
    box(w, (.8, 1.1, 1.25), (0, 0, .65), bevel=.04)
    slab(r, [(-1.25, 0), (1.25, 0), (.95, .5), (-.95, .5)], 1.1, (0, .1, .96), bevel=.05)
    slab(r, [(-.56, 0), (.56, 0), (0, .62)], 1.25, (0, 0, 1.24), bevel=.05)
    box(mat('#7b4322', .5), (.34, .08, .55), (0, -.56, .3), bevel=.04)
    g = mat('#8fd0f2', .15, 0, .5)
    for x in (-.75, .75):
        box(g, (.38, .08, .4), (x, -.36, .55), bevel=.05)
    cyl(mat('#fffaf0', .5), .19, .08, (0, -.6, 1.4), (math.pi / 2, 0, 0))
    cyl(brass(), .03, .5, (0, 0, 2.02))
    slab(mat('#2f86cf', .5), [(0, 0), (.5, -.13), (0, -.28)], .04, (.02, 0, 2.24), bevel=.01)


def cabinet():
    w = mat('#a9632f', .4, 0, .3)
    box(w, (1.6, 1.0, 2.1), (0, 0, 1.05), bevel=.07)
    for i in range(3):
        d = -.14 if i == 1 else 0
        y = -.55 + d
        box(mat('#c98348', .4, 0, .3), (1.34, .14 - d * 2, .54), (0, y, .42 + i * .63), bevel=.05)
        fy = y - .08 + d
        box(mat(PAPER, .7), (.5, .03, .18), (0, fy, .52 + i * .63), bevel=.012)
        ball(brass(), .085, (0, fy - .05, .3 + i * .63))


def cap():
    n = mat('#31508f', .55)
    cyl(n, .62, .5, (0, 0, .62), r2=.68)
    b = box(n, (1.75, 1.75, .11), (0, 0, .95), (0, 0, math.pi / 4), .04)
    ball(brass(), .1, (0, 0, 1.03), (1, 1, .6))
    g = mat('#f2ab2c', .6)
    cyl(g, .035, .95, (-.45, -.42, 1.03), (math.pi / 2, 0, -.82))
    cyl(g, .035, .5, (-.8, -.74, .78))
    cyl(g, .1, .32, (-.8, -.74, .45), r2=.05)


def desk():
    w = mat('#c5803f', .4, 0, .3)
    f = mat('#8a5328', .35, 0, .3)
    cy = 1.36
    box(f, (2.3, .14, 1.6), (0, .2, cy), bevel=.06)
    box(mat('#2f7a5c', .75), (2.0, .08, 1.3), (0, .1, cy), bevel=.03)
    c = mat('#eafff2', .9)
    for i, (a, l) in enumerate(((.42, 1.1), (.12, .8), (-.18, .95))):
        box(c, (l, .02, .06), (-.72 + l / 2, .05, cy + a), bevel=.01)
    box(w, (2.4, .4, .1), (0, 0, .52), bevel=.04)
    for x in (-.8, .8):
        box(f, (.12, .12, .5), (x, .2, .25), bevel=.03)
    cyl(mat('#ffffff', .8), .05, .34, (.55, -.05, .61), (0, math.pi / 2, 0))


def pencil():
    r = (0, .7, 0)
    def at(d):
        return (math.sin(.7) * d, 0, 1.05 + math.cos(.7) * d)
    cyl(mat('#f4ae2e', .35, 0, .5), .2, 1.55, at(.1), r, .05)
    cyl(mat('#f6dcae', .6), .02, .4, at(-.86), r, 0, r2=.2)
    cyl(mat('#3b4a6b', .5), .001, .14, at(-1.0), r, 0, r2=.07)
    cyl(mat('#d5dbe5', .25, .9), .215, .2, at(.95), r)
    cyl(mat('#ec7a86', .6), .2, .28, at(1.16), r, .08)


def printer():
    b = mat('#eef3fb', .4, 0, .4)
    box(mat(PAPER, .7), (1.2, .06, 1.0), (0, .25, 1.45), (-.2, 0, 0), .02)
    box(b, (2.0, 1.2, .8), (0, 0, .62), bevel=.14)
    box(mat('#6d86ad', .4), (1.5, .5, .1), (0, -.45, .78), bevel=.04)
    box(mat('#ffffff', .7), (1.2, .7, .05), (0, -.75, .5), (.16, 0, 0), .02)
    ball(mat('#46bf74', .3, 0, .5, .6), .07, (.75, -.6, .82))


def suitcase():
    l = mat('#c06a35', .45, 0, .3)
    box(l, (2.1, .7, 1.4), (0, 0, .78), bevel=.16)
    for x in (-.62, .62):
        box(mat('#8a4420', .5), (.2, .74, 1.44), (x, 0, .78), bevel=.05)
        box(brass(), (.26, .08, .2), (x, -.38, .98), bevel=.03)
    ring(mat('#8a4420', .5), .3, .07, (0, 0, 1.5), (math.pi / 2, 0, 0))


def lock():
    b = brass()
    ring(mat('#cfd8e6', .2, .9), .46, .12, (0, 0, 1.25), (math.pi / 2, 0, 0))
    box(b, (1.5, .6, 1.15), (0, 0, .62), bevel=.18)
    d = mat('#6b3d12', .5)
    cyl(d, .15, .06, (0, -.3, .74), (math.pi / 2, 0, 0))
    box(d, (.12, .06, .34), (0, -.3, .54), bevel=.03)


def weather():
    ball(mat('#ffb52b', .4, 0, .2, .35), .72, (.42, .35, 1.25))
    c = mat('#ffffff', .8)
    for x, z, r in ((-.72, .55, .46), (-.2, .82, .62), (.42, .62, .52), (.85, .48, .36), (.05, .45, .45)):
        ball(c, r, (x, -.2, z))


def seal():
    w = mat('#c8323b', .28, 0, .7)
    cyl(w, .95, .26, (0, 0, 1.05), (math.pi / 2, 0, 0), .12)
    for a in range(11):
        t = a / 11 * math.tau
        ball(w, .22 + .05 * math.sin(a * 2.3), (.88 * math.cos(t), 0, 1.05 + .88 * math.sin(t)), (1, .6, 1))
    ring(mat('#e55d5c', .3, 0, .6), .62, .06, (0, -.15, 1.05), (math.pi / 2, 0, 0))
    m = mat('#ffe3d8', .4, 0, .4)
    box(m, (.15, .1, .56), (0, -.17, 1.14), bevel=.05)
    ball(m, .1, (0, -.17, .7))


def pin():
    r = mat('#e4473f', .25, 0, .7)
    ball(r, .5, (0, 0, 1.35))
    cyl(r, .24, .5, (0, 0, .95), r2=.36)
    cyl(mat('#d5dbe5', .2, .95), .05, .8, (0, 0, .45), r2=.05)


def gold_star():
    star(mat('#ffc02e', .28, .15, .6), 1.1, .42, (0, 0, 1.1), (0, 0, .25), .13)


def coin():
    g = mat('#f6b52c', .25, .6, .3)
    cyl(g, 1, .28, (0, 0, 1), (math.pi / 2, 0, .35), .08)
    ring(g, .8, .07, (-.05, -.13, 1), (math.pi / 2, 0, .35))
    star(mat('#fff0a8', .3, .3), .5, .14, (-.06, -.16, 1), (0, 0, .35), .04)


def book():
    c = mat('#3f63c0', .5, 0, .3)
    box(c, (1.7, .5, 2.1), (0, 0, 1.05), (0, -.08, 0), .1)
    box(mat(PAPER, .7), (1.6, .36, 2.0), (.09, 0, 1.06), (0, -.08, 0), .02)
    box(c, (1.7, .1, 2.12), (0, -.24, 1.05), (0, -.08, 0), .05)
    for z in (.35, 1.75):
        box(brass(), (1.62, .03, .06), (0, -.3, z), (0, -.08, 0), .01)
    star(brass(), .4, .06, (0, -.32, 1.05), (0, -.08, 0), .015)
    box(mat('#d9473f', .6), (.2, .06, .5), (.42, -.1, -.1), bevel=.01)


def megaphone():
    r = (0, math.pi / 2 - .32, 0)
    cyl(mat('#e8504a', .3, 0, .6), .3, 1.4, (0, 0, 1.0), r, .03, r2=.92)
    cyl(mat('#fff1cf', .4), .9, .1, (.7, 0, 1.23), r, .04)
    cyl(mat('#ffd9a0', .5), .72, .06, (.74, 0, 1.25), r, .02)
    cyl(mat('#fff1cf', .4), .32, .4, (-.82, 0, .72), r, .08)
    box(mat('#b03a38', .4), (.22, .2, .7), (-.35, 0, .4), (0, .2, 0), .06)


def question():
    b = mat('#5b8fe8', .3, 0, .6)
    ball(b, 1.05, (0, .1, 1.2), (1.1, .5, .92))
    cyl(b, .34, .8, (-.55, .1, .35), (0, .6, 0), .02, r2=.02) if False else ball(b, .28, (-.72, .1, .22), (1, .6, 1))
    w = mat('#ffffff', .4)
    for i in range(9):
        t = math.radians(200 - i * 32)
        ball(w, .13, (.34 * math.cos(t), -.5, 1.42 + .34 * math.sin(t)), (1, .6, 1))
    ball(w, .13, (.05, -.52, 1.02), (1, .6, 1.3)); ball(w, .14, (.03, -.5, .72), (1, .6, 1))


def medkit():
    w = mat('#f7f3ea', .35, 0, .4)
    box(w, (2.1, .8, 1.45), (0, 0, .76), bevel=.2)
    ring(mat('#e05a55', .4), .34, .08, (0, 0, 1.5), (math.pi / 2, 0, 0))
    r = mat('#e4524e', .3, 0, .5)
    box(r, (.8, .1, .28), (0, -.42, .78), bevel=.06); box(r, (.28, .1, .8), (0, -.42, .78), bevel=.06)


def home():
    box(mat('#fff0d2', .6), (1.6, 1.0, 1.15), (0, .1, .6), bevel=.05)
    r = mat('#4a8ed8', .4, 0, .4)
    slab(r, [(-1.15, 0), (1.15, 0), (0, 1.05)], 1.35, (0, .05, 1.08), bevel=.08)
    box(mat('#b9743a', .4), (.42, .08, .68), (0, -.42, .38), bevel=.05)
    for x in (-.13, .13):
        ball(mat('#ef5b6b', .3, 0, .6), .18, (x, -.62, 1.52), (1, .5, 1))
    slab(mat('#ef5b6b', .3, 0, .6), [(-.3, .02), (.3, .02), (0, -.36)], .16, (0, -.62, 1.46), bevel=.04)


def person():
    ball(mat('#ffd9b8', .6), .52, (0, 0, 1.62))
    ball(mat('#7a4422', .7), .55, (0, .1, 1.74), (1.02, .95, .86))
    ball(mat('#ffd9b8', .6), .46, (0, -.16, 1.55), (.95, .9, .95))
    spin(mat('#4f7fe0', .6, 0, .2), [(0, .12), (.86, .12), (.88, .4), (.76, .8), (.5, 1.08), (.2, 1.18), (0, 1.2)])
    e = mat('#3b2414', .3)
    for x in (-.17, .17):
        ball(e, .055, (x, -.57, 1.58))


def family():
    skin = mat('#ffd9b8', .6)
    for x, y, k, hair, top in ((-.62, .25, 1, '#5b3416', '#4f7fe0'), (.62, .2, .96, '#c98a35', '#e8674f'), (0, -.55, .66, '#7a4422', '#f2b233')):
        ball(skin, .5 * k, (x, y, 1.6 * k))
        ball(mat(hair, .7), .53 * k, (x, y + .09 * k, 1.72 * k), (1.02, .95, .86))
        ball(skin, .44 * k, (x, y - .16 * k, 1.52 * k), (.95, .9, .95))
        spin(mat(top, .6, 0, .2), [(0, .02), (.74 * k, .02), (.76 * k, .4 * k), (.64 * k, .8 * k), (.42 * k, 1.06 * k), (0, 1.18 * k)], (x, y, 0))


def gem():
    m = mat('#9b6df0', .12, .1, .9)
    spin(m, [(0, .15), (.98, 1.25), (.72, 1.75), (0, 1.78)])
    for p in bpy.context.scene.objects:
        if p.type == 'MESH':
            for f in p.data.polygons: f.use_smooth = True


def mug():
    c = mat('#e8674f', .3, 0, .6)
    cyl(c, .72, 1.3, (0, 0, .7), bevel=.1)
    ring(c, .38, .1, (.82, 0, .74), (math.pi / 2, 0, 0))
    cyl(mat('#6b3a1c', .3), .6, .04, (0, 0, 1.36))
    star(mat('#ffe9b8', .4), .34, .1, (0, -.7, .72), bevel=.03)
    s = mat('#ffffff', .9)
    for x, z in ((-.2, 1.75), (.18, 1.95)):
        ball(s, .12, (x, 0, z), (.8, .8, 1.9))


def tick():
    g = mat('#3fae6a', .3, 0, .6)
    cyl(g, 1, .3, (0, 0, 1), (math.pi / 2, 0, 0), .1)
    w = mat('#ffffff', .35, 0, .4)
    box(w, (.24, .16, .62), (-.32, -.2, .9), (0, -.75, 0), .06)
    box(w, (.24, .16, 1.08), (.2, -.2, 1.06), (0, .68, 0), .06)


def tray():
    w = mat('#c98348', .4, 0, .3)
    box(w, (2.2, 1.3, .14), (0, 0, .1), bevel=.05)
    box(w, (2.2, .12, .6), (0, .6, .34), bevel=.05)
    for x in (-1.05, 1.05):
        box(w, (.12, 1.3, .5), (x, 0, .3), bevel=.05)
    box(w, (2.2, .12, .3), (0, -.6, .2), bevel=.05)
    for i, c in enumerate(('#ffffff', '#fff1cf', '#e6f1ff')):
        box(mat(c, .7), (1.75, .95, .05), (0, .02, .26 + i * .1), (0, 0, (-.08, .06, -.02)[i]), .015)


def phone():
    box(mat('#33467d', .3, 0, .6), (1.2, .2, 2.2), (0, 0, 1.12), bevel=.16)
    box(mat('#dff1ff', .25, 0, .4, .25), (1.02, .05, 1.8), (0, -.09, 1.14), bevel=.05)
    d = mat('#33467d', .5)
    for x, z in ((-.24, 1.56), (.24, 1.56), (-.24, 1.08)):
        box(d, (.34, .04, .34), (x, -.12, z), bevel=.03)
        box(mat('#ffffff', .5), (.16, .04, .16), (x, -.14, z), bevel=.01)
    for x, z in ((.14, 1.18), (.32, 1.02), (.14, .92)):
        box(d, (.13, .04, .13), (x, -.12, z), bevel=.01)
    cyl(mat('#f4ae2e', .4), .12, .05, (0, -.12, .5), (math.pi / 2, 0, 0))


def door():
    f = mat('#8a5328', .4, 0, .3)
    box(f, (1.5, .2, 2.3), (0, .1, 1.15), bevel=.05)
    box(mat('#bfe6ff', .5, 0, 0, .5), (1.2, .06, 2.05), (0, 0, 1.1), bevel=.01)
    d = box(mat('#d98d4e', .4, 0, .3), (1.15, .12, 2.02), (-.22, -.5, 1.08), (0, 0, -.95), .05)
    ball(brass(), .09, (.02, -.98, 1.05))


ITEMS = dict(star=gold_star, coin=coin, book=book, megaphone=megaphone, question=question, medkit=medkit, home=home, person=person, gem=gem, family=family, mug=mug, tick=tick, tray=tray, phone=phone, door=door, bell=bell, key=key, letter=letter, folder=folder, hourglass=hourglass, calendar=calendar, chair=chair, lantern=lantern, scroll=scroll,
             school=school, cabinet=cabinet, cap=cap, desk=desk, pencil=pencil, printer=printer, suitcase=suitcase, lock=lock, weather=weather, seal=seal, pin=pin)


def light(kind, at, energy, size, color):
    d = bpy.data.lights.new('l', kind)
    d.energy, d.color = energy, color
    d.size = size
    o = bpy.data.objects.new('l', d)
    o.location = at
    o.rotation_euler = (Vector((0, 0, .8)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)


def shoot(name):
    reset()
    ITEMS[name]()
    bpy.context.view_layer.update()
    pts = []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            e = o.evaluated_get(dg)
            pts += [e.matrix_world @ v.co for v in e.data.vertices]
    light('AREA', (-3.2, -3.6, 5.2), 400, 2.4, (1, .93, .82))
    light('AREA', (4, -2.5, 2.2), 130, 3, (.75, .86, 1))
    light('AREA', (1.5, 4, 4), 260, 2, (1, .86, .62))
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    co = bpy.data.objects.new('c', cam)
    bpy.context.collection.objects.link(co)
    d = Vector((-.42, -1, .42)).normalized()
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    inv = co.rotation_euler.to_matrix().inverted()
    loc = [inv @ p for p in pts]
    x0, x1 = min(p.x for p in loc), max(p.x for p in loc)
    y0, y1 = min(p.y for p in loc), max(p.y for p in loc)
    cam.ortho_scale = max(x1 - x0, y1 - y0) * 1.05
    co.location = co.rotation_euler.to_matrix() @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 20))
    bpy.context.scene.camera = co
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)


for n in (ONLY or ITEMS):
    shoot(n)
