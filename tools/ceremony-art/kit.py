"""Shared Blender helpers for the ceremony pictures (run with: blender -b --factory-startup -P <scene>.py -- <outdir>).
Nothing here runs in the app: the scenes are sculpted and lit offline, the app only shows small webp pictures."""
import bpy, math, random, sys, os
import numpy as np

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else '.'
QUICK = 'quick' in ARGS


def reset(samples=160):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'OPTIX'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception:
        pass
    sc.cycles.samples = 40 if QUICK else samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w')
    sc.world = w
    set_world((0.5, 0.55, 0.7), 0.4)
    return sc


def set_world(color, strength):
    w = bpy.context.scene.world
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*color, 1)
    bg.inputs[1].default_value = strength


def hexc(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, color, rough=0.6, metal=0.0, bump=0.0, scale=6.0, vary=0.0, emit=0.0, sss=0.0, coat=0.0, ao=0.0):
    """A soft painted material: base colour with a cloudy variation and a little bump."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    col = hexc(color) if isinstance(color, str) else color
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if coat:
        p.inputs['Coat Weight'].default_value = coat
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Scale'].default_value = 0.1
    if emit:
        p.inputs['Emission Color'].default_value = (*col, 1)
        p.inputs['Emission Strength'].default_value = emit
    if vary or bump:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = scale
        nz.inputs['Detail'].default_value = 5
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        if vary:
            ramp = nt.nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].position = 0.32
            ramp.color_ramp.elements[1].position = 0.68
            ramp.color_ramp.elements[0].color = (*[c * (1 - vary) for c in col], 1)
            ramp.color_ramp.elements[1].color = (*[min(1, c * (1 + vary * 0.7)) for c in col], 1)
            nt.links.new(nz.outputs[0], ramp.inputs[0])
            nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
        if bump:
            b = nt.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = bump
            b.inputs['Distance'].default_value = 0.08
            nt.links.new(nz.outputs[0], b.inputs['Height'])
            nt.links.new(b.outputs[0], p.inputs['Normal'])
    return m


def random_mat(name, colors, rough=0.75):
    """Each object that wears it picks its own colour from the list."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = rough
    info = nt.nodes.new('ShaderNodeObjectInfo')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    n = len(colors)
    els = ramp.color_ramp.elements
    while len(els) < n:
        els.new(0.5)
    for i, c in enumerate(colors):
        els[i].position = i / n
        els[i].color = (*hexc(c), 1)
    nt.links.new(info.outputs['Random'], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    return m


def mesh(name, verts, faces, m=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def finish(o, m=None, bevel=0.0, smooth=True, sub=0, seg=3):
    if m:
        o.data.materials.clear()
        o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = seg
        b.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = sub
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def box(size, loc=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel, smooth=bevel > 0)


def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), m=None, r2=None, seg=64, bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    return finish(bpy.context.object, m, bevel)


def ball(r, loc=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = scale
    return finish(o, m)


def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), m=None, seg=96):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=20, location=loc, rotation=rot)
    return finish(bpy.context.object, m)


def lathe(profile, m=None, loc=(0, 0, 0), seg=96, sub=0, name='lathe'):
    """Turn a [(radius, z)...] outline round the z axis."""
    v, f = [], []
    n = len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in profile:
            v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = mesh(name, v, f, m, True)
    o.location = loc
    if sub:
        finish(o, None, sub=sub)
    return o


def extrude_shape(points, depth, m=None, bevel=0.04, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), smooth=True, name='shape'):
    """A flat outline with thickness and a rounded edge (for shields, crowns, leaves)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for i, (x, y) in enumerate(points):
        sp.points[i].co = (x, y, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude = depth / 2
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if m:
        cu.materials.append(m)
    return o


def tube(points, r, m=None, cyclic=False, radii=None, name='tube'):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('NURBS')
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = radii[i] if radii else 1
    sp.use_endpoint_u = True
    sp.use_cyclic_u = cyclic
    sp.order_u = 4
    cu.bevel_depth = r
    cu.bevel_resolution = 6
    cu.resolution_u = 8
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    if m:
        cu.materials.append(m)
    return o


def look(o, target):
    from mathutils import Vector
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def area(loc, target, size, power, color=(1, 1, 1), name='area'):
    l = bpy.data.lights.new(name, 'AREA')
    l.size = size
    l.energy = power
    l.color = color
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    look(o, target)
    return o


def point(loc, power, color=(1, 1, 1), r=0.4, name='point'):
    l = bpy.data.lights.new(name, 'POINT')
    l.energy = power
    l.color = color
    l.shadow_soft_size = r
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    return o


def sun(rot, power, color=(1, 1, 1), angle=0.1, name='sun'):
    l = bpy.data.lights.new(name, 'SUN')
    l.energy = power
    l.color = color
    l.angle = angle
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = rot
    return o


def camera(loc, target=None, ortho=None, fov=None, size=(512, 512), shift=(0, 0), rot=None):
    c = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', c)
    sc = bpy.context.scene
    sc.collection.objects.link(o)
    o.location = loc
    if target:
        look(o, target)
    if rot:
        o.rotation_euler = rot
    if ortho:
        c.type = 'ORTHO'
        c.ortho_scale = ortho
    if fov:
        c.sensor_fit = 'HORIZONTAL'
        c.angle = math.radians(fov)
    c.shift_x, c.shift_y = shift
    c.clip_end = 2000
    sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 50 if QUICK else 100
    return o


def studio(scale=1.0, key=(1.0, 0.93, 0.82), rim=(0.75, 0.82, 1.0), power=1.0):
    """The props' own light: one warm key from the upper left, a cool rim, a soft fill."""
    s = scale
    area((-3.2 * s, -4.5 * s, 5 * s), (0, 0, 0), 2.6 * s, 520 * s * s * power, key)
    area((4 * s, 2.2 * s, 3.5 * s), (0, 0, 0), 2.4 * s, 420 * s * s * power, rim)
    area((2.5 * s, -5 * s, -1.0 * s), (0, 0, 0), 4 * s, 90 * s * s * power, (1, 0.85, 0.8))


def shoot(name):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT', name, flush=True)
    return sc.render.filepath


def clear_objects():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
