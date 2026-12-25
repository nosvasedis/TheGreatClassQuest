"""Hero's Challenge, step 1: the marble steps, their velvet, the place medals and the familiars' cushion.
blender -b --factory-startup -P tools/hero-challenge-art/podium.py -- <outdir> [quick] [only=step-1,drape-1,medal-1,cushion]
Then pack.py makes the small pictures the app shows. A step is sliced in nine by the page (CSS border-image), so it
fits any width and height: keep its corners inside SLICE."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
from kit import *

ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)
FONT = next((a[5:] for a in ARGS if a.startswith('font=')), None)
want = lambda name: not ONLY or name in ONLY
# marble light, marble vein, metal, velvet light, velvet deep
PLACES = {
    1: dict(stone='#ffd27a', vein='#c9781c', metal='#ffc23d', velvet='#8a3fe0', deep='#4a1696'),
    2: dict(stone='#d9e3fb', vein='#7f95cf', metal='#d5deef', velvet='#3f74e6', deep='#1b3a94'),
    3: dict(stone='#f3b696', vein='#a9583a', metal='#e8925a', velvet='#d23a63', deep='#7c1436'),
}
TILT = math.radians(17)


def marble(name, light, vein):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = .46; p.inputs['Coat Weight'].default_value = .12; p.inputs['Coat Roughness'].default_value = .4
    tc = nt.nodes.new('ShaderNodeTexCoord'); big = nt.nodes.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = .34; big.inputs['Detail'].default_value = 5; big.inputs['Distortion'].default_value = .7
    ramp = nt.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    a, b = hexc(light), hexc(vein)
    e[0].position = .40; e[0].color = (*a, 1); e[1].position = .60; e[1].color = (*[x * .9 for x in a], 1)
    mid = e.new(.5); mid.color = (*[x * .7 + y * .3 for x, y in zip(a, b)], 1)
    for at in (.482, .518):
        s = e.new(at); s.color = (*[x * .9 + y * .1 for x, y in zip(a, b)], 1)
    nt.links.new(tc.outputs['Object'], big.inputs['Vector']); nt.links.new(big.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    return m


def velvet(name, light, deep):
    m = mat(name, light, rough=.85); nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Sheen Weight'].default_value = .7; p.inputs['Sheen Roughness'].default_value = .35; p.inputs['Sheen Tint'].default_value = (*hexc(light), 1)
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .45; mix = nt.nodes.new('ShaderNodeValToRGB')
    mix.color_ramp.elements[0].color = (*hexc(light), 1); mix.color_ramp.elements[1].color = (*hexc(deep), 1)
    nt.links.new(lw.outputs['Facing'], mix.inputs[0]); nt.links.new(mix.outputs[0], p.inputs['Base Color'])
    return m


def metal(name, c, rough=.24):
    return mat(name, c, rough=rough, metal=.92, bump=.03, scale=14)


def lights(k=1.0):
    set_world((.72, .68, .92), .62)
    area((-7, -9, 10), (0, 0, 2), 6, 1500 * k, (1, .93, .8)); area((8, -7, 7), (0, 0, 2), 6, 420 * k, (.78, .82, 1)); area((0, -12, -1), (0, 0, 2), 9, 260 * k, (1, .86, .9))
    area((0, 6, 9), (0, 0, 4), 7, 700 * k, (1, .95, .85))


def step_parts(pl, w=12.0, h=5.0, d=3.0):
    st, me, inner = marble('stone', pl['stone'], pl['vein']), metal('metal', pl['metal']), marble('panel', pl['stone'], pl['vein'])
    box((w, d, h), (0, 0, h / 2), m=st, bevel=.05)
    # foot
    box((w + .62, d + .62, .5), (0, 0, .25), m=st, bevel=.07); box((w + .38, d + .38, .16), (0, 0, .58), m=me, bevel=.075); box((w + .22, d + .22, .14), (0, 0, .73), m=st, bevel=.06)
    # cornice
    box((w + .2, d + .2, .16), (0, 0, h - .92), m=st, bevel=.07); box((w + .36, d + .36, .16), (0, 0, h - .76), m=me, bevel=.078)
    box((w + .56, d + .56, .2), (0, 0, h - .58), m=st, bevel=.08); box((w + .86, d + .86, .42), (0, 0, h - .26), m=st, bevel=.12); box((w + .92, d + .92, .1), (0, 0, h - .32), m=me, bevel=.045)
    # the panel in the face: a fine gilded frame, a raised field
    y = -d / 2; x0, z0, z1 = w / 2 - .62, 1.18, h - 1.36
    for r, dz in ((.055, 0),):
        pts = [(-x0, z0), (x0, z0), (x0, z1), (-x0, z1)]
        for (xa, za), (xb, zb) in zip(pts, pts[1:] + pts[:1]):
            L = abs(xb - xa) + abs(zb - za); horiz = za == zb
            box((L + .11 if horiz else .11, .1, .11 if horiz else L + .11), ((xa + xb) / 2, y - .02, (za + zb) / 2), m=me, bevel=.045)


def fit(z0, z1, width, px):
    """Straight on, a little from above: z0..z1 of the front face fills the picture's height."""
    r = 30; mid = (z0 + z1) / 2
    size = (px, round(px * (z1 - z0) / width))
    camera((0, -r * math.cos(TILT), mid + r * math.sin(TILT)), (0, 0, mid), ortho=max(width, width * size[1] / size[0]), size=size)


def step(n):
    reset(110); step_parts(PLACES[n]); lights(.5); fit(-1.15, 5.95, 13.1, 1310); shoot(f'step-{n}')


def drape(n):
    """Velvet hung over the front edge: folds that open towards a pointed, fringed hem. pack.py adds its shadow."""
    reset(110); pl = PLACES[n]; lights(.6); w, d, h = 3.5, 3.0, 5.0; nx, nz = 90, 80; v, f = [], []
    front = -(d / 2 + .5); drop = lambda u: 3.55 + .72 * (1 - abs(u) ** 1.4)
    for j in range(nz + 1):
        t = j / nz
        for i in range(nx + 1):
            u = i / nx * 2 - 1; L = 1.0 + drop(u); s = t * L; fold = .5 + .5 * math.cos(u * math.pi * 3.0 + .3)
            x = u * w / 2 * (1 - .05 * t + .03 * math.sin(t * 3))
            if s < 1.0: y, z = front + 1.0 - s, h - .02 + .05
            else:
                g = s - 1.0; ease = min(1, g / .9); y = front - .09 - .22 * fold * ease - .05 * math.sin(g * 1.3); z = h + .03 - g if g > .05 else h + .03 - g * .6
            v.append((x, y, z))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + 1, a + nx + 2, a + nx + 1))
    cloth = mesh('cloth', v, f, velvet('velvet', pl['velvet'], pl['deep']), True); so = cloth.modifiers.new('s', 'SOLIDIFY'); so.thickness = .06
    gold = metal('trim', '#ffc94d', .3); last = nz * (nx + 1)
    tube([(x, y - .05, z + .16) for x, y, z in v[last:last + nx + 1:3]], .06, gold)
    for k in (0, nx): tube([(v[j * (nx + 1) + k][0] * .955, v[j * (nx + 1) + k][1] - .05, v[j * (nx + 1) + k][2]) for j in range(18, nz + 1, 4)], .04, gold)
    for i in range(1, nx, 2):
        x, y, z = v[last + i]; cyl(.032, .3, (x, y - .03, z - .1), m=gold, seg=8)
    fit(-.9, 5.75, 4.4, 660); shoot(f'drape-{n}')


def leaf(x, z, turn, L, wide, m, y=0.0):
    """One plump leaf from its stem at (x, z), pointing along `turn` (0 = up, clockwise)."""
    o = ball(1, m=m, seg=24)
    for v in o.data.vertices:
        t = (v.co.z + 1) / 2; k = math.sin(math.pi * min(1, t ** .8)) ** .75 if 0 < t < 1 else 0; flat = math.hypot(v.co.x, v.co.y) or 1
        v.co = (v.co.x / flat * wide * k * (abs(v.co.x) / flat) ** .4 if flat else 0, v.co.y / flat * .1 * k * (1 - .55 * abs(v.co.x) / flat), t * L)
    o.location = (x, y, z); o.rotation_euler = (0, turn, 0); return o


def laurel(R, m, n=9, L=.62, wide=.17, y=0.0, a0=-80, a1=52):
    """Two branches rising from the foot of a ring of radius R."""
    for side in (1, -1):
        stem = [(side * R * math.cos(a), y, R * math.sin(a)) for a in [math.radians(a0 + (a1 - a0) * k / 20) for k in range(21)]]; tube(stem, .035, m)
        for i in range(n):
            a = math.radians(a0 + 4 + (i + .3) * (a1 - a0) / n); grow = 1 - .03 * i; up = -a   # the branch climbs: its direction, clockwise from straight up
            for lean, k in ((.62, .92), (-.55, .86)): leaf(side * R * math.cos(a), R * math.sin(a), side * (up + lean), L * grow * k, wide * grow, m, y - .03 * (lean > 0))
        a = math.radians(a1); leaf(side * R * math.cos(a), R * math.sin(a), side * -a, L * .8, wide * .8, m, y)


def numeral(n, m, size):
    cu = bpy.data.curves.new('n', 'FONT'); cu.body = str(n); cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = size; cu.extrude = .1; cu.offset = .035; cu.bevel_depth = .05; cu.bevel_resolution = 5
    if FONT: cu.font = bpy.data.fonts.load(FONT)
    o = bpy.data.objects.new('n', cu); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); cu.materials.append(m)
    bpy.context.view_layer.update(); b = [o.matrix_world @ __import__('mathutils').Vector(c) for c in o.bound_box]; cx = (min(p.x for p in b) + max(p.x for p in b)) / 2; cz = (min(p.z for p in b) + max(p.z for p in b)) / 2
    o.location = (-cx, -.34, -cz); return o


def front_camera(width, px):
    camera((0, -20, 0), (0, 0, 0), ortho=width, size=(px, px))


def medal_lights():
    set_world((.8, .76, .95), .7); area((-4, -6, 6), (0, 0, 0), 3.2, 620, (1, .95, .84)); area((5, -4, 1), (0, 0, 0), 3, 170, (.8, .84, 1)); area((0, -5, -6), (0, 0, 0), 5, 120, (1, .85, .8))


def medal(n):
    reset(130); pl = PLACES[n]; me, deep = metal('m', pl['metal'], .22), mat('field', {1: '#c97a08', 2: '#5f73ad', 3: '#96421f'}[n], rough=.42, metal=.7)
    rot = (math.pi / 2, 0, 0); cyl(1.36, .2, (0, 0, 0), rot, deep); torus(1.42, .16, (0, -.08, 0), rot, me); torus(1.14, .035, (0, -.13, 0), rot, me)
    laurel(1.95, me, n=8, L=.6, wide=.19, y=.05)
    ball(.17, (0, -.12, -1.98), metal('knot', pl['metal'], .18))
    numeral(n, mat('num', {1: '#fffbe8', 2: '#ffffff', 3: '#fff3e8'}[n], rough=.3, emit=.35, coat=.6), 2.55)
    medal_lights(); front_camera(5.3, 420); shoot(f'medal-{n}')


def cushion():
    """A small velvet cushion with gold cord and tassels: where a familiar stands."""
    reset(130); ve = velvet('v', '#8d55e6', '#3f1a8c'); go = metal('g', '#ffc94d', .3)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=1); o = bpy.context.object
    for p in o.data.vertices:
        x, y, z = p.co; sup = lambda c: math.copysign(abs(c) ** .62, c)
        r = max(abs(x), abs(y)); pinch = 1 - .1 * (1 - abs(abs(x) - abs(y)))
        p.co = (sup(x) * 2.0 * pinch, sup(y) * 1.25 * pinch, z * .5 * (1 - .32 * max(0, 1 - (x * x + y * y) * 1.7) * (z > 0)))
    finish(o, ve)
    ring = [(math.copysign(abs(math.cos(a)) ** .62, math.cos(a)) * 1.96, math.copysign(abs(math.sin(a)) ** .62, math.sin(a)) * 1.2, 0) for a in [k * math.tau / 72 for k in range(72)]]
    ring = [(x * (1 - .1 * (1 - abs(abs(x / 1.96) - abs(y / 1.2)))), y * (1 - .1 * (1 - abs(abs(x / 1.96) - abs(y / 1.2)))), z) for x, y, z in ring]; tube(ring, .075, go, cyclic=True)
    for s in (-1, 1): ball(.15, (s * 1.8, -1.0, -.02), go); cyl(.17, .34, (s * 1.9, -1.12, -.26), m=go, r2=.09, seg=24)
    lights(.5); camera((0, -20, 7.6), (0, 0, 0), ortho=4.7, size=(420, 210)); shoot('cushion')


JOBS = {**{f'step-{n}': (lambda n=n: step(n)) for n in PLACES}, **{f'drape-{n}': (lambda n=n: drape(n)) for n in PLACES}, **{f'medal-{n}': (lambda n=n: medal(n)) for n in PLACES}, 'cushion': cushion}
if __name__ == '__main__':
    for name, job in JOBS.items():
        if want(name): job()
