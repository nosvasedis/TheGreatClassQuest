"""tools/hall-art/render.py: paints the Guild Hall (ui/tabs/guilds.js) in Blender's path tracer and packs the
pictures into assets/guild-hall/*.avif. The app only ever shows the finished pictures, so the light costs a
classroom laptop nothing.

    python -m venv .venv && .venv/bin/pip install bpy pillow
    .venv/bin/python tools/hall-art/render.py [--draft] [--out=DIR] [bay-dragon_flame banner-owl_wisdom floor lantern run rod …]

No name paints everything. One unit is a metre; a bay is 3 m wide, from the middle of one pillar to the next,
and mirror-symmetrical, so any number of them stand side by side without a seam.
"""
import math
import os
import random
import sys
import tempfile

import bpy
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ARGS = sys.argv[1:]
DRAFT = '--draft' in ARGS
OUT = next((a[6:] for a in ARGS if a.startswith('--out=')), os.path.join(ROOT, 'assets', 'guild-hall'))
NAMES = [a for a in ARGS if not a.startswith('--')]

# Window glass (light, mid, deep) and silk for each guild; the same hues as features/guilds.js.
GUILDS = {
    'dragon_flame': {'glass': ['#ffd27a', '#ff7a3c', '#e0262b'], 'silk': '#b3121c', 'light': '#ff8a5a'},
    'grizzly_might': {'glass': ['#fff0a8', '#ffb638', '#c96f12'], 'silk': '#8a4208', 'light': '#ffc065'},
    'owl_wisdom': {'glass': ['#cdf0ff', '#5fa8ff', '#2b53d8'], 'silk': '#16379f', 'light': '#86b8ff'},
    'phoenix_rising': {'glass': ['#ffe0f2', '#ff7cc0', '#c81f7c'], 'silk': '#a51055', 'light': '#ff9ad0'},
}
W = 3.0


def lin(hex_, a=1.0):
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


# ── Blender helpers ──────────────────────────────────────────────────────────

def reset(width, height, samples, transparent=False, world='#8f86c8', strength=0.5):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 20 if DRAFT else samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = width, height
    s.render.resolution_percentage = 50 if DRAFT else 100
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.world = bpy.data.worlds.new('w')
    bg = s.world.node_tree.nodes.get('Background') if s.world.node_tree else None
    if bg is None:
        s.world.use_nodes = True
        bg = s.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = lin(world)
    bg.inputs[1].default_value = strength
    return s


def camera(loc, target_y, width, height_px, width_px, ortho=False, shift_y=0.0, dist=None):
    cam = bpy.data.cameras.new('c')
    ob = bpy.data.objects.new('c', cam)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (math.pi / 2, 0, 0)
    cam.sensor_fit = 'HORIZONTAL'
    if ortho:
        cam.type = 'ORTHO'
        cam.ortho_scale = width
    else:
        cam.angle = 2 * math.atan(width / 2 / abs(target_y - loc[1]))
    cam.shift_y = shift_y
    bpy.context.scene.camera = ob
    return ob


def shoot(name):
    path = os.path.join(tempfile.gettempdir(), f'gcq-hall-{name}.png')
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = Image.open(path).convert('RGBA')
    im.load()
    os.remove(path)
    return im


def mat(name, color='#ffffff', rough=0.6, metal=0.0, emit=None, power=0.0, sheen=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit)
        b.inputs['Emission Strength'].default_value = power
    return m


def gilt(name='gold', color='#f4bd58', rough=0.3):
    """Gold leaf: a metal that keeps its own warmth even where it mirrors the violet hall."""
    return mat(name, color, rough, 0.82, emit='#d9862a', power=0.16)


def stone(name, a, b, blocks=True):
    """Soft pale stone: two close tones clouded together, a fine grain and wide, worn joints."""
    m = mat(name, a, 0.72)
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    bsdf = n['Principled BSDF']
    pos = n.new('ShaderNodeNewGeometry')
    cloud = n.new('ShaderNodeTexNoise')
    cloud.inputs['Scale'].default_value = 1.7
    cloud.inputs['Detail'].default_value = 5
    l.new(pos.outputs['Position'], cloud.inputs['Vector'])
    mix = n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = lin(a)
    mix.inputs[7].default_value = lin(b)
    l.new(cloud.outputs['Fac'], mix.inputs[0])
    l.new(mix.outputs[2], bsdf.inputs['Base Color'])
    grain = n.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 26
    grain.inputs['Detail'].default_value = 6
    l.new(pos.outputs['Position'], grain.inputs['Vector'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.16
    bump.inputs['Distance'].default_value = 0.03
    l.new(grain.outputs['Fac'], bump.inputs['Height'])
    if blocks:
        sep = n.new('ShaderNodeSeparateXYZ')
        l.new(pos.outputs['Position'], sep.inputs[0])
        com = n.new('ShaderNodeCombineXYZ')
        l.new(sep.outputs['X'], com.inputs['X'])
        l.new(sep.outputs['Z'], com.inputs['Y'])
        brick = n.new('ShaderNodeTexBrick')
        brick.offset = 0.5
        for k, v in {'Scale': 1.0, 'Mortar Size': 0.012, 'Mortar Smooth': 0.9, 'Brick Width': 1.0, 'Row Height': 0.5}.items():
            brick.inputs[k].default_value = v
        brick.inputs['Color1'].default_value = brick.inputs['Color2'].default_value = (1, 1, 1, 1)
        brick.inputs['Mortar'].default_value = (0, 0, 0, 1)
        l.new(com.outputs[0], brick.inputs['Vector'])
        joint = n.new('ShaderNodeBump')
        joint.inputs['Strength'].default_value = 0.45
        joint.inputs['Distance'].default_value = 0.02
        l.new(brick.outputs['Color'], joint.inputs['Height'])
        l.new(bump.outputs[0], joint.inputs['Normal'])
        bump = joint
    l.new(bump.outputs[0], bsdf.inputs['Normal'])
    return m


def link(ob, *mats):
    bpy.context.collection.objects.link(ob)
    for m in mats:
        ob.data.materials.append(m)
    return ob


def plate(outlines, y, depth, bevel, material):
    """A flat shape (first outline) with holes (the others) in the XZ plane, `depth` thick from y backwards."""
    cu = bpy.data.curves.new('plate', 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = max(0.001, depth / 2 - bevel)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    for pts in outlines:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for p, (x, z) in zip(sp.points, pts):
            p.co = (x, z, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new('plate', cu)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.location = (0, y + depth / 2, 0)
    return link(ob, material)


def tube(points, y, radius, material, cyclic=False):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 5
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, (x, z) in zip(sp.points, points):
        p.co = (x, y, z, 1)
    sp.use_cyclic_u = cyclic
    return link(bpy.data.objects.new('tube', cu), material)


def lathe(profile, loc, material, steps=48):
    """A turned shape: [(radius, height), …] spun round a standing axis."""
    verts, faces = [], []
    for r, z in profile:
        for i in range(steps):
            a = 2 * math.pi * i / steps
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(len(profile) - 1):
        for i in range(steps):
            j = (i + 1) % steps
            faces.append((k * steps + i, k * steps + j, (k + 1) * steps + j, (k + 1) * steps + i))
    me = bpy.data.meshes.new('lathe')
    me.from_pydata(verts, [], faces)
    me.shade_smooth()
    ob = bpy.data.objects.new('lathe', me)
    ob.location = loc
    return link(ob, material)


def ball(loc, r, material):
    pts = [(max(0.0001, r * math.sin(math.pi * i / 16)), -r * math.cos(math.pi * i / 16)) for i in range(17)]
    return lathe(pts, loc, material, 32)


def area(loc, rot, size, power, color, size_y=None):
    li = bpy.data.lights.new('a', 'AREA')
    li.energy = power
    li.color = lin(color)[:3]
    li.size = size
    if size_y:
        li.shape = 'RECTANGLE'
        li.size_y = size_y
    ob = bpy.data.objects.new('a', li)
    ob.location = loc
    ob.rotation_euler = rot
    ob.visible_camera = False
    bpy.context.collection.objects.link(ob)


def point(loc, power, color, radius=0.15):
    li = bpy.data.lights.new('p', 'POINT')
    li.energy = power
    li.color = lin(color)[:3]
    li.shadow_soft_size = radius
    ob = bpy.data.objects.new('p', li)
    ob.location = loc
    ob.visible_camera = False
    bpy.context.collection.objects.link(ob)


# ── The hall's shapes ────────────────────────────────────────────────────────

def arch(half, spring, rise, foot, n=40):
    """A soft pointed arch: round at the shoulders, drawn up to a point. Runs from the left foot over to the right."""
    pts = [(-half, foot)]
    for i in range(n + 1):
        t = i / n
        a = t * math.pi / 2
        x = -half * math.cos(a) ** 0.92
        z = spring + rise * (0.86 * math.sin(a) + 0.14 * t ** 3)
        pts.append((x, z))
    right = [(-x, z) for x, z in reversed(pts[:-1])]
    return pts + right


def bloom(im, amount, radius, floor=150):
    """Light that spills: the brightest parts, blurred at quarter size and screened back on."""
    rgb = im.convert('RGB')
    small = rgb.resize((max(1, im.width // 4), max(1, im.height // 4)), Image.BOX)
    bright = small.point(lambda v: max(0, v - floor) * 255 // (255 - floor)).filter(ImageFilter.GaussianBlur(radius / 4))
    bright = bright.resize(im.size, Image.BICUBIC).point(lambda v: int(v * amount))
    out = ImageChops.screen(rgb, bright)
    out.putalpha(im.getchannel('A'))
    return out


def fade(im, top=0.0, bottom=0.0):
    a = im.getchannel('A')
    ramp = Image.new('L', (1, im.height))
    for y in range(im.height):
        t = (y + 0.5) / im.height
        k = 1.0
        if top and t < top:
            k = t / top
        if bottom and t > 1 - bottom:
            k = (1 - t) / bottom
        k = k * k * (3 - 2 * k)
        ramp.putpixel((0, y), int(255 * k))
    im.putalpha(ImageChops.multiply(a, ramp.resize(im.size)))
    return im


BAY = (640, 1240)          # the bay's picture, 3 m x 5.8125 m
TOP = W * BAY[1] / BAY[0]
SPRING = TOP - 1.42        # where the arch leaves the pillars


def pillar(x, stone_m, gold, foot):
    y = 0.02
    for dx, r in ((0, 0.165), (-0.15, 0.085), (0.15, 0.085)):
        z = SPRING - 0.06
        lathe([(r, foot), (r, z)], (x + dx, y + (0 if dx == 0 else 0.07), 0), stone_m, 40)
    # capital: gilt ring, a swelling bell and a square-shouldered top
    lathe([(0.17, 0), (0.205, 0.02), (0.205, 0.05), (0.17, 0.07)], (x, y, SPRING - 0.3), gold)
    lathe([(0.165, 0), (0.18, 0.06), (0.225, 0.13), (0.29, 0.18), (0.3, 0.2), (0.3, 0.25), (0.27, 0.27), (0.0001, 0.27)], (x, y, SPRING - 0.24), stone_m)
    lathe([(0.29, 0), (0.315, 0.012), (0.315, 0.034), (0.29, 0.046)], (x, y, SPRING - 0.045), gold)


def window(g, y, foot):
    """Stained glass: a rising sun of panes in the guild's colours, held in thin gilt tracery."""
    rng = random.Random(7)
    lead = gilt('lead', '#c08a3a', 0.4)
    glass = []
    for i, (c, p) in enumerate(zip(g['glass'], (1.5, 0.8, 0.5))):
        glass.append([mat(f'g{i}{k}', c, 0.2, emit=c, power=p * s) for k, s in enumerate((0.6, 1.0, 1.45))])
    cz, half, spring, rise = SPRING - 0.1, 1.02, SPRING, 0.98
    edge = arch(half, spring, rise, foot)

    def border(a):
        dx, dz = math.cos(a), math.sin(a)
        lo, hi = 0.0, 3.0
        for _ in range(26):
            r = (lo + hi) / 2
            x, z = abs(dx * r), cz + dz * r
            if z <= spring:
                inside = x < half
            else:
                t = 0
                inside = False
                for (x1, z1), (x2, z2) in zip(edge[1:41], edge[2:42]):
                    if z1 <= z <= z2:
                        t = (z - z1) / max(1e-6, z2 - z1)
                        inside = x < -(x1 + (x2 - x1) * t)
                        break
            lo, hi = (r, hi) if inside else (lo, r)
        return lo
    sectors, rings = 14, [0.0, 0.3, 0.52, 0.76, 1.0]
    for s in range(sectors):
        a0, a1 = math.pi * s / sectors, math.pi * (s + 1) / sectors
        for k in range(len(rings) - 1):
            pts = []
            for a in (a0, (a0 + a1) / 2, a1):
                pts.append((math.cos(a) * border(a) * rings[k + 1], cz + math.sin(a) * border(a) * rings[k + 1]))
            for a in (a1, (a0 + a1) / 2, a0):
                pts.append((math.cos(a) * border(a) * rings[k], cz + math.sin(a) * border(a) * rings[k]))
            me = bpy.data.meshes.new('pane')
            me.from_pydata([(x, y, z) for x, z in pts], [], [tuple(range(6))] if k else [(0, 1, 2, 3)])
            mirror = min(s, sectors - 1 - s)
            tone = min(2, max(0, k - (mirror + k) % 2)) if k else 0
            link(bpy.data.objects.new('pane', me), glass[tone][random.Random(mirror * 10 + k).randrange(3)])
        tube([(math.cos(a0) * border(a0) * r, cz + math.sin(a0) * border(a0) * r) for r in (0.3, 1.0)], y - 0.012, 0.011, lead)
    for k, r in enumerate(rings[1:-1]):
        pts = [(math.cos(math.pi * i / 56) * border(math.pi * i / 56) * r, cz + math.sin(math.pi * i / 56) * border(math.pi * i / 56) * r) for i in range(57)]
        tube(pts, y - 0.014, 0.019 if not k else 0.012, lead)
    # quarry glazing under the sun: small diamonds, mostly behind the banner
    dx, dz = 2 * half / 6, 0.42
    for r in range(-1, 26):
        for c in range(-1, 8):
            mx, mz = -half + dx * (c + (r % 2) * 0.5), cz - dz / 2 * r
            pts = [(max(-half, min(half, px)), max(foot, min(cz, pz))) for px, pz in ((mx - dx / 2, mz), (mx, mz - dz / 2), (mx + dx / 2, mz), (mx, mz + dz / 2))]
            if max(p[0] for p in pts) - min(p[0] for p in pts) < 0.01 or max(p[1] for p in pts) - min(p[1] for p in pts) < 0.01:
                continue
            me = bpy.data.meshes.new('pane')
            me.from_pydata([(x, y, z) for x, z in pts], [], [(0, 1, 2, 3)])
            far = round(abs(mx) / dx * 2)
            link(bpy.data.objects.new('pane', me), glass[2 if (far + r // 2) % 4 else 1][random.Random(far * 31 + r).randrange(3)])
            tube(pts, y - 0.012, 0.009, lead, True)
    tube([(-half, cz), (half, cz)], y - 0.014, 0.022, lead)


def bay(guild):
    g = GUILDS[guild]
    w, h = BAY
    reset(w, h, 56, world='#9a90d6', strength=0.32)
    pale = stone('pale', '#ddcfd4', '#c3b3cb')
    trim = stone('trim', '#ecdfdc', '#d3c4d3', blocks=False)
    gold = gilt('gold')
    foot = -0.4
    outer = [(-W / 2 - 0.6, foot - 0.1), (W / 2 + 0.6, foot - 0.1), (W / 2 + 0.6, TOP + 0.8), (-W / 2 - 0.6, TOP + 0.8)]
    # the wall, then three orders of moulding stepping back to the glass
    plate([outer, arch(1.27, SPRING, 1.13, foot)], 0.16, 0.2, 0.03, pale)
    plate([outer, arch(1.2, SPRING, 1.08, foot)], 0.34, 0.2, 0.035, trim)
    plate([outer, arch(1.12, SPRING, 1.03, foot)], 0.52, 0.2, 0.035, trim)
    plate([outer, arch(1.04, SPRING, 0.99, foot)], 0.7, 0.24, 0.04, pale)
    tube(arch(1.285, SPRING, 1.145, SPRING - 0.02), 0.14, 0.026, gold)
    tube(arch(1.16, SPRING, 1.055, foot), 0.47, 0.05, trim)
    tube(arch(1.08, SPRING, 1.01, foot), 0.66, 0.018, gold)
    window(g, 0.98, foot)
    # hood moulding
    tube(arch(1.4, SPRING - 0.02, 1.235, SPRING - 0.02), 0.1, 0.055, trim)
    for sx in (-1, 1):
        pillar(sx * W / 2, trim, gold, foot)
        # a slender shaft rises from every capital to the ceiling
        lathe([(0.1, 0), (0.1, 3)], (sx * W / 2, 0.08, SPRING), trim, 32)
    # light: the evening sky overhead, lantern light at both pillars, the window's own glow
    area((0, -4.2, TOP + 2.2), (math.radians(52), 0, 0), 3.5, 350, '#ffe6cf')
    for sx in (-1, 1):
        point((sx * W / 2, -0.75, SPRING - 0.95), 20, '#ff9a3d', 0.2)
    area((0, 0.9, SPRING + 0.1), (math.radians(-90), 0, 0), 1.7, 34, g['light'], 1.5)
    camera((0, -9.2, TOP / 2), -0.145, W, h, w)
    im = bloom(shoot('bay'), 0.6, 34)
    return fade(im, top=0.075, bottom=0.2)


def run():
    """The wall below a bay, one metre that repeats for as long as a banner and its stats are."""
    reset(640, 1280, 48, world='#9a90d6', strength=0.32)
    pale = stone('pale', '#ddcfd4', '#c3b3cb')
    trim = stone('trim', '#ecdfdc', '#d3c4d3', blocks=False)
    lo, hi = -9, 9
    for half, y, m in ((1.27, 0.16, pale), (1.2, 0.34, trim), (1.12, 0.52, trim)):
        for s in (-1, 1):
            a, b = sorted((s * half, s * (W / 2 + 0.6)))
            plate([[(a, lo), (b, lo), (b, hi), (a, hi)]], y, 0.2, 0.03, m)
    plate([[(-2, lo), (2, lo), (2, hi), (-2, hi)]], 0.7, 0.2, 0.01, pale)
    for sx in (-1, 1):
        for dx, r in ((0, 0.165), (-0.15, 0.085), (0.15, 0.085)):
            lathe([(r, lo), (r, hi)], (sx * W / 2 + dx, 0.02 + (0 if dx == 0 else 0.07), 0), trim, 40)
    area((0, -4.4, 2.5), (math.radians(62), 0, 0), 12, 655, '#ffe6cf')
    camera((0, -9.2, 0), -0.145, W, 1280, 640)
    im = shoot('run').convert('RGB')
    # Evened out along its height and cross-faded with itself, so it repeats without a line.
    return tile(im, im.height // 3)


def tile(im, period):
    base = im.crop((0, period, im.width, 2 * period))
    other = im.crop((0, 0, im.width, period))
    ramp = Image.new('L', (1, period))
    for y in range(period):
        ramp.putpixel((0, y), max(0, min(255, int(255 * (y / period - 0.6) / 0.4))))
    return Image.composite(other, base, ramp.resize(base.size))


def banner(guild):
    """Silk on a rod: folds run straight down, so the app can stretch the middle to any length."""
    g = GUILDS[guild]
    w, h = 560, 960
    reset(w, h, 48, transparent=True, world='#cfc6ff', strength=0.55)
    width, height = 2.0, 2.0 * h / w
    pad = 0.05
    half = width / 2 - pad
    tail = 0.3
    nx, nz = 220, 150

    def fold(x):
        u = x / half
        edge = 0.35 + 0.65 * abs(u) ** 1.6   # quiet in the middle where the words are, fuller at the sides
        return edge * (0.085 * math.sin(u * 8.2 + 0.5) + 0.03 * math.sin(u * 15.3 + 1.9) + 0.014 * math.sin(u * 25 + 0.4))

    def cloth(grow, y, material, thick):
        verts, faces = [], []
        for j in range(nz + 1):
            for i in range(nx + 1):
                x = -half + 2 * half * i / nx
                bottom = pad + tail * (1 - (1 - abs(x) / half) ** 1.0) if True else pad
                z = height + 0.05 - (height + 0.05 - (bottom + grow)) * j / nz
                sx = x * (half - grow) / half
                verts.append((sx, y + fold(sx), z))
        for j in range(nz):
            for i in range(nx):
                a = j * (nx + 1) + i
                faces.append((a, a + 1, a + nx + 2, a + nx + 1))
        me = bpy.data.meshes.new('cloth')
        me.from_pydata(verts, [], faces)
        me.shade_smooth()
        ob = link(bpy.data.objects.new('cloth', me), material)
        mod = ob.modifiers.new('s', 'SOLIDIFY')
        mod.thickness = thick
        return ob
    silk = mat('silk', g['silk'], 0.46, sheen=0.25)
    b = silk.node_tree.nodes['Principled BSDF']
    b.inputs['Sheen Tint'].default_value = lin(g['light'])
    gold = gilt('hem')
    cloth(0.0, 0.0, gold, 0.012)
    cloth(0.055, -0.02, silk, 0.008)
    # a fine gold thread inside the hem
    inset = 0.115
    line = []
    for i in range(121):
        x = -half + 2 * half * i / 120
        sx = x * (half - inset) / half
        line.append((sx, pad + tail * (abs(x) / half) + inset * 1.15, fold(sx)))
    for pts in (line, [(-(half - inset), z, fold(inset - half)) for z in (line[0][1], height + 0.1)], [((half - inset), z, fold(half - inset)) for z in (line[-1][1], height + 0.1)]):
        cu = bpy.data.curves.new('thread', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 0.006
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for p, (x, z, y) in zip(sp.points, pts):
            p.co = (x, y - 0.036, z, 1)
        link(bpy.data.objects.new('thread', cu), gold)
    area((-1.6, -3.2, height + 1.4), (math.radians(58), 0, math.radians(-26)), 2.2, 165, '#fff1dc')
    area((2.6, -2.2, height * 0.5), (math.radians(90), 0, math.radians(50)), 2.4, 30, '#ffe3d0')
    camera((0, -8, height / 2), 0, width, h, w, ortho=True)
    return shoot('banner')


def rod():
    w, h = 900, 120
    reset(w, h, 48, transparent=True, world='#cfc6ff', strength=0.7)
    gold = gilt('gold')
    gem = mat('gem', '#7b5cff', 0.08, 0.0, emit='#8f7bff', power=0.5, coat=1.0)
    k = 9.0 / w
    H = h * k
    bar = lathe([(0.15, -3.75), (0.15, 3.75)], (0, 0, H / 2), gold)
    bar.rotation_euler = (0, math.pi / 2, 0)
    for s in (-1, 1):
        cap = lathe([(0.15, 0), (0.23, 0.03), (0.23, 0.12), (0.16, 0.16), (0.16, 0.2), (0.3, 0.3), (0.34, 0.42), (0.3, 0.54), (0.17, 0.62), (0.0001, 0.7)], (s * 3.62, 0, H / 2), gold)
        cap.rotation_euler = (0, s * math.pi / 2, 0)
        ball((s * 4.3, 0, H / 2), 0.12, gem)
    area((-1, -3, 4), (math.radians(38), 0, 0), 6, 420, '#fff0d8')
    area((0, -3, -3), (math.radians(130), 0, 0), 6, 60, '#b9a8ff')
    camera((0, -8, H / 2), 0, 9.0, h, w, ortho=True)
    return shoot('rod')


def lantern():
    """A hanging lantern with a small star for a flame; the app adds its breathing glow."""
    w, h = 300, 480
    reset(w, h, 96, transparent=True, world='#b6abf0', strength=0.5)
    gold = gilt('gold')
    glow = mat('glow', '#fff0c0', 0.4, emit='#ffd27a', power=7)
    pane = mat('pane', '#ffd98c', 0.25, emit='#ffb347', power=1.05)
    lathe([(0.0001, 0.0), (0.05, 0.03), (0.07, 0.08), (0.03, 0.13), (0.05, 0.17), (0.2, 0.22), (0.34, 0.3), (0.36, 0.34), (0.36, 0.38), (0.3, 0.4)], (0, 0, 0.12), gold, 6).data.shade_flat()
    lathe([(0.27, 0.4), (0.33, 1.06)], (0, 0, 0.12), pane, 6).data.shade_flat()
    for i in range(6):
        a = math.pi / 3 * i
        cu = bpy.data.curves.new('rib', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 0.026
        sp = cu.splines.new('POLY')
        sp.points.add(1)
        sp.points[0].co = (0.285 * math.cos(a), 0.285 * math.sin(a), 0.51, 1)
        sp.points[1].co = (0.345 * math.cos(a), 0.345 * math.sin(a), 1.19, 1)
        link(bpy.data.objects.new('rib', cu), gold)
    lathe([(0.34, 0), (0.41, 0.02), (0.41, 0.07), (0.3, 0.13), (0.19, 0.25), (0.13, 0.33), (0.07, 0.36), (0.07, 0.42), (0.0001, 0.44)], (0, 0, 1.17), gold, 6).data.shade_flat()
    ring = [(0.075 * math.cos(math.pi * i / 16), 1.69 + 0.075 * math.sin(math.pi * i / 16)) for i in range(32)]
    tube(ring, 0, 0.02, gold, True)
    star = [((0.17 if i % 2 == 0 else 0.07) * math.sin(math.pi * i / 4), 0.86 + (0.22 if i % 4 == 0 else 0.15 if i % 2 == 0 else 0.06) * math.cos(math.pi * i / 4)) for i in range(8)]
    plate([star], -0.42, 0.03, 0.01, glow)
    area((-1.6, -2.6, 3), (math.radians(45), 0, math.radians(-30)), 1.6, 70, '#fff0dc')
    area((2, -1.6, 0.6), (math.radians(90), 0, math.radians(50)), 1.4, 16, '#a99cff')
    camera((0, -8, 0.92), 0, 1.15, h, w, ortho=True)
    return bloom(shoot('lantern'), 0.4, 16, 190)


def floor():
    """Polished marble under the Crown Race, with the four windows shining in it."""
    w, h = 1600, 760
    reset(w, h, 64, world='#8f86cf', strength=0.4)
    m = mat('marble', '#6d62a6', 0.16, coat=0.6)
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    pos = n.new('ShaderNodeNewGeometry')
    turn = n.new('ShaderNodeVectorRotate')
    turn.rotation_type = 'Z_AXIS'
    turn.inputs['Angle'].default_value = math.pi / 4
    l.new(pos.outputs['Position'], turn.inputs['Vector'])
    chk = n.new('ShaderNodeTexChecker')
    chk.inputs['Scale'].default_value = 0.95
    chk.inputs['Color1'].default_value = lin('#8478ba')
    chk.inputs['Color2'].default_value = lin('#594d92')
    l.new(turn.outputs[0], chk.inputs['Vector'])
    vein = n.new('ShaderNodeTexNoise')
    vein.inputs['Scale'].default_value = 1.4
    vein.inputs['Detail'].default_value = 9
    vein.inputs['Distortion'].default_value = 1.6
    l.new(pos.outputs['Position'], vein.inputs['Vector'])
    mix = n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'SOFT_LIGHT'
    mix.inputs[0].default_value = 0.75
    l.new(chk.outputs['Color'], mix.inputs[6])
    l.new(vein.outputs['Color'], mix.inputs[7])
    l.new(mix.outputs[2], n['Principled BSDF'].inputs['Base Color'])
    pale = stone('pale', '#ddcfd4', '#c3b3cb')
    trim = stone('trim', '#ecdfdc', '#d3c4d3', blocks=False)
    gold = gilt('gold')
    me = bpy.data.meshes.new('f')
    me.from_pydata([(-12, -14, 0), (12, -14, 0), (12, 0.6, 0), (-12, 0.6, 0)], [], [(0, 1, 2, 3)])
    link(bpy.data.objects.new('f', me), m)
    plate([[(-12, 0), (12, 0), (12, 6), (-12, 6)]], 0.5, 0.2, 0.01, pale)
    for y, z, r, mm in ((0.36, 0.0, 0.0, trim),):
        plate([[(-12, 0), (12, 0), (12, 0.34), (-12, 0.34)]], y, 0.2, 0.05, mm)
    tube([(-12, 0.36), (12, 0.36)], 0.37, 0.03, gold)
    for i, g in enumerate(GUILDS.values()):
        x = (i - 1.5) * W
        c = g['glass'][1]
        me = bpy.data.meshes.new('glow')
        me.from_pydata([(x - 0.95, 0.28, 1.3), (x + 0.95, 0.28, 1.3), (x + 0.95, 0.28, 5.2), (x - 0.95, 0.28, 5.2)], [], [(0, 1, 2, 3)])
        link(bpy.data.objects.new('glow', me), mat(f'glow{i}', c, 0.5, emit=c, power=2.6))
    for i in range(5):
        x = (i - 2) * W
        lathe([(0.27, 0), (0.27, 0.1), (0.22, 0.16), (0.24, 0.22), (0.18, 0.3), (0.165, 0.34), (0.165, 6)], (x, 0.1, 0), trim)
        lathe([(0.2, 0), (0.225, 0.02), (0.2, 0.04)], (x, 0.1, 0.3), gold)
        point((x, -0.6, 2.6), 26, '#ffb765', 0.12)
    area((0, -5, 7), (math.radians(35), 0, 0), 9, 620, '#ffe6d2')
    # Looking down along the floor: the wall's foot near the top edge, the marble coming towards us.
    cam = camera((0, -9.6, 5.1), 0, 1, h, w)
    cam.rotation_euler = (math.radians(61), 0, 0)
    cam.data.angle = math.radians(57)
    im = bloom(shoot('floor'), 0.35, 40, 170)
    im = im.crop((0, int(im.height * 0.3), im.width, im.height))
    return fade(im, top=0.1)


JOBS = {**{f'bay-{g}': (lambda g=g: bay(g), 58) for g in GUILDS}, **{f'banner-{g}': (lambda g=g: banner(g), 62) for g in GUILDS}, 'run': (run, 52), 'rod': (rod, 70), 'lantern': (lantern, 66), 'floor': (floor, 52)}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in NAMES or JOBS:
        make, quality = JOBS[name]
        im = make()
        if DRAFT:
            im.save(os.path.join(OUT, f'{name}.png'))
        else:
            im.save(os.path.join(OUT, f'{name}.avif'), quality=quality, speed=3)
        print('painted', name, im.size, flush=True)
