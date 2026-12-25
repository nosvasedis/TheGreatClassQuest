"""The little cloaked hero of Starfall and the Sorting Ceremony, seen from behind so it can be any child,
in the cloak of each guild; and the stand of the Sorting orb.
blender -b --factory-startup -P tools/star-hero-art/hero.py -- <outdir> [quick] [only=lit-owl_wisdom,stand]
Then tools/star-hero-art/pack.py makes the small pictures the app shows."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
from kit import *
from mathutils import Vector

ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)
# cloak and trim
CLOAKS = {
    'traveller': ('#7d6fd0', '#ffd98a'),
    'dragon_flame': ('#d8352c', '#ffd257'),
    'grizzly_might': ('#cf7d1c', '#ffe08a'),
    'owl_wisdom': ('#2c67d8', '#ffd257'),
    'phoenix_rising': ('#d8347f', '#ffd257'),
}
POSES = ('wait', 'raise', 'lit', 'stand')


def cloth(profile, ripple, folds, m, trim=None, trim_rows=0, seg=220, phase=0.0, lean=0.0):
    """A turned cloth whose folds deepen towards the hem. profile runs from the hem (z low) up."""
    n = len(profile); lo, hi = profile[0][1], profile[-1][1]; v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in profile:
            t = 1 - (z - lo) / (hi - lo)
            w = ripple * t ** 1.5 * (math.sin(a * folds + phase) + .45 * math.sin(a * (folds * 2 - 3) + 1.7 + phase))
            v.append(((r + w) * math.cos(a), (r + w) * math.sin(a) * .9 - lean * t, z + .25 * ripple * t * math.cos(a * folds + phase)))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = mesh('cloth', v, f, m, True)
    if trim:
        o.data.materials.append(trim)
        for q, p in enumerate(o.data.polygons):
            if q % (n - 1) < trim_rows: p.material_index = 1
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .035; s.offset = 1
    b = o.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = 1
    return o


def smooth_profile(pts, steps):
    """A round line through the points (Catmull-Rom), so the cloth has no corners."""
    out = []; p = [pts[0], *pts, pts[-1]]
    for i in range(1, len(p) - 2):
        for s in range(steps):
            t = s / steps
            out.append(tuple(.5 * (2 * p[i][k] + (p[i + 1][k] - p[i - 1][k]) * t + (2 * p[i - 1][k] - 5 * p[i][k] + 4 * p[i + 1][k] - p[i + 2][k]) * t * t + (3 * p[i][k] - p[i - 1][k] - 3 * p[i + 1][k] + p[i + 2][k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def hood(m, trim):
    """A big round hood with a soft tail that flops over to one side: one piece of cloth, no seam."""
    parts = [ball(.66, (0, .02, 2.02), m, (1, .97, .95), (math.radians(-10), 0, 0))]
    parts.append(tube([(-.02, .04, 2.3), (.04, -.02, 2.62), (.2, -.16, 2.82), (.44, -.36, 2.76), (.58, -.52, 2.48), (.6, -.58, 2.2)], .3, m, radii=[1.7, 1.42, 1.0, .68, .42, .2]))
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[1]; bpy.ops.object.convert(target='MESH')
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .028; r.use_smooth_shade = True
    k = o.modifiers.new('k', 'SMOOTH'); k.factor = .6; k.iterations = 14
    ball(.095, (.6, -.59, 2.1), trim)
    return o


def star_pts(R, r):
    return [((R if k % 2 == 0 else r) * math.sin(k * math.pi / 5), (R if k % 2 == 0 else r) * math.cos(k * math.pi / 5)) for k in range(10)]


def lantern(at, lit, gold):
    """A glass lantern with a round belly, wide open at the top so a star can fall in."""
    x, y, z = at
    glass = bpy.data.materials.new('glass'); glass.use_nodes = True
    p = next(n for n in glass.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*hexc('#ffe9ac' if lit else '#cfe0ff'), 1); p.inputs['Roughness'].default_value = .08
    p.inputs['Alpha'].default_value = .3 if lit else .34; p.inputs['Coat Weight'].default_value = 1
    lathe(smooth_profile([(.15, -.24), (.235, -.12), (.245, .02), (.19, .17), (.15, .2)], 6), glass, (x, y, z))
    lathe([(0, -.33), (.13, -.33), (.18, -.29), (.17, -.23), (.12, -.21), (0, -.21)], gold, (x, y, z), sub=1)
    torus(.16, .026, (x, y, z + .2), m=gold)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        tube([(x + r * math.cos(a), y + r * math.sin(a), z + h) for r, h in ((.17, -.24), (.25, -.12), (.262, .02), (.205, .17), (.16, .2))], .014, gold)
    tube([(x - .16, y, z + .2), (x - .16, y, z + .4), (x, y, z + .5), (x + .16, y, z + .4), (x + .16, y, z + .2)], .017, gold)
    if lit:
        s = extrude_shape(star_pts(.145, .066), .05, mat('starlight', '#ffc93c', emit=1.7), .03, (x, y - .02, z - .02))
        s.visible_shadow = False
        point((x, y, z), 46, (1, .66, .24), .16)
        point((x, y - .45, z + .1), 16, (1, .7, .32), .25); point((x - .5, y - 1.5, z + .1), 42, (1, .72, .36), .3)


def hero(cloak, pose):
    base, trim = CLOAKS[cloak]
    felt = mat('felt', base, .82, bump=.12, scale=26, vary=.16); shoulder = mat('shoulder', base, .8, bump=.12, scale=26, vary=.1)
    gold = mat('gold', trim, .36, .55); boot = mat('boot', '#96603a', .5, bump=.1, vary=.2); mitt = mat('mitten', '#fff1d6', .85, bump=.2, scale=30)
    cloth(smooth_profile([(.66, .36), (.61, .5), (.52, .82), (.45, 1.12), (.38, 1.4), (.3, 1.56)], 9), .06, 8, felt, gold, 4, lean=.07)
    cloth(smooth_profile([(.58, 1.12), (.54, 1.24), (.45, 1.42), (.3, 1.6)], 9), .024, 11, shoulder, gold, 3, phase=.6)
    hood(shoulder, gold)
    for s in (-1, 1):
        ball(.19, (s * .24, .02, .15), boot, (.95, 1.25, .8)); cyl(.145, .4, (s * .22, .05, .34), m=boot); torus(.145, .035, (s * .22, .05, .4), m=mitt)
    e = extrude_shape(star_pts(.21, .1), .02, gold, .022, (0, -.6, .88), rot=(math.radians(76), 0, 0))
    e.name = 'badge'
    if pose in ('raise', 'lit'):
        tube([(.36, .06, 1.4), (.56, .04, 1.62), (.72, .02, 1.98), (.8, 0, 2.3)], .135, felt, radii=[1.25, 1.15, 1.05, 1.0])
        torus(.128, .035, (.805, 0, 2.31), (0, math.radians(14), 0), gold); ball(.135, (.83, 0, 2.44), mitt, (1, .95, 1.1))
        lantern((.98, -.1, 2.72), pose == 'lit', gold)
        tube([(.98 - .0, -.1, 2.4), (.92, -.07, 2.42), (.86, -.04, 2.45)], .03, gold)
    elif pose == 'wait':
        tube([(.36, .02, 1.36), (.56, -.04, 1.2), (.7, -.08, 1.0)], .13, felt, radii=[1.2, 1.1, 1])
        torus(.122, .034, (.715, -.085, .98), (0, math.radians(140), 0), gold); ball(.125, (.76, -.09, .9), mitt)
        lantern((.78, -.1, .4), False, gold)


def light(pose):
    if pose == 'stand':  # indoors: the glow of the orb before the hero, candles behind
        set_world((.42, .38, .62), .55)
        area((-3, -4, 5), (0, 0, 1.2), 3, 300, (1, .86, .68)); area((3.6, 2.5, 4), (0, 0, 1.4), 2, 420, (.75, .72, 1)); area((-3.4, 2.5, 3.4), (0, 0, 1.4), 2, 360, (1, .74, .86))
        return
    k = .62 if pose == 'lit' else 1  # out under the moon
    set_world((.3, .36, .72), .62 * (.85 if pose == 'lit' else 1))
    area((3.2, 3, 5.5), (0, 0, 1.5), 2, 620 * k, (.72, .82, 1)); area((-3.5, -4, 4), (0, 0, 1.2), 3, 230 * k, (.66, .72, 1)); area((-3.4, 2.4, 3), (0, 0, 1.3), 2, 240 * k, (.6, .66, 1))


def orb_stand():
    set_world((.42, .38, .62), .5); studio(1.0, power=.75)
    gold = mat('gold', '#e9b04a', .28, .85, bump=.05); stone = mat('stone', '#d9cfe6', .6, bump=.18, scale=9, vary=.1); gem = mat('gem', '#8d5cf0', .12, coat=1)
    lathe(smooth_profile([(.92, 0), (.92, .12), (.78, .16), (.76, .26), (.5, .34), (.3, .55), (.24, .95), (.3, 1.3), (.46, 1.46)], 8), stone)
    for R, z, r in ((.86, .14, .035), (.33, .5, .035), (.27, 1.2, .035), (.5, 1.47, .055)): torus(R, r, (0, 0, z), m=gold)
    for k in range(5):
        a = -math.pi / 2 + k * 2 * math.pi / 5
        tube([(r * math.cos(a), r * math.sin(a), z) for r, z in ((.46, 1.44), (.68, 1.52), (.8, 1.74), (.74, 1.98))], .05, gold, radii=[1.2, 1.1, .9, .5])
        ball(.06, (.74 * math.cos(a), .74 * math.sin(a), 2.0), gold)
    ball(.12, (0, -.27, .82), gem, (1, .5, 1.25)); torus(.13, .02, (0, -.29, .82), (math.pi / 2, 0, 0), gold)


for cloak in CLOAKS:
    for pose in POSES:
        name = f'{pose}-{cloak}'
        if ONLY and name not in ONLY: continue
        reset(140); hero(cloak, pose); light(pose)
        camera((.18, -9, 2.9), (.18, 0, 1.62), fov=22, size=(720, 960)); shoot(name)
if not ONLY or 'orb-stand' in ONLY:
    reset(140); orb_stand(); camera((0, -9, 2.6), (0, 0, 1.0), fov=15, size=(640, 640)); shoot('orb-stand')
