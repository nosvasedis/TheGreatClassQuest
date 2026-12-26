"""The hero workshop: shapes, materials, light and the two exposures every piece is photographed with.

Every piece of a hero (a head, a hat, a sleeve) is one picture in three bands, the same format as the Familiars:
  light  how much light falls on it, with the grain of fur and cloth      (render 1: everything white)
  mask   how much it takes of each of the child's four colours A B C D
  fixed  what never changes: gold, shine, noses, the white of an eye      (render 2: tinted things black)
features/familiarArt/paint.mjs turns the three into colour. Nothing here runs in the app."""
import bpy, json, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, noise

PX = 300                      # pixels to one unit
VIEW_W, VIEW_H = 3.6, 3.6    # what the camera sees, in units
SIZE = (int(VIEW_W * PX), int(VIEW_H * PX))
MID_Z = 1.60
YAW, TILT = math.radians(15), math.radians(6)   # the hero looks a little to our left, towards the Familiar
MASKS = {'A': (1, 0, 0), 'B': (0, 1, 0), 'C': (0, 0, 1), 'D': (0, 0, 0)}
MODES = []                    # value nodes that switch between the two exposures
SKULL = Vector((0, 0, 1.72)); SKULL_R = (.68, .61, .605); Z = SKULL.z


def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def reset(samples=72):
    bpy.ops.wm.read_factory_settings(use_empty=True); MODES.clear(); _cache.clear()
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    c = sc.cycles; c.device = 'GPU'; c.samples = samples; c.use_adaptive_sampling = False; c.use_denoising = True; c.denoiser = 'OPTIX'; c.max_bounces = 5; c.transparent_max_bounces = 12
    c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.4
    r = sc.render; r.film_transparent = True; r.use_persistent_data = True; r.resolution_x, r.resolution_y = SIZE; r.use_border = True; r.use_crop_to_border = True
    sc.view_settings.view_transform = 'Standard'
    try: r.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'
    a = sc.view_layers[0].aovs.add(); a.name = 'mask'; a.type = 'COLOR'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.80, .82, 1, 1); bg.inputs[1].default_value = .34
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(VIEW_W, VIEW_H); o = bpy.data.objects.new('cam', cam); sc.collection.objects.link(o); sc.camera = o
    d = Vector((-math.sin(YAW) * math.cos(TILT), -math.cos(YAW) * math.cos(TILT), math.sin(TILT)))
    d.x = -d.x if False else d.x
    o.location = Vector((0, 0, MID_Z)) + d * 12; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    lamp((-3.4, -4.2, 5.4), 2.6, 430, (1, .93, .82)); lamp((3.8, 2.6, 4.4), 2.2, 430, (.80, .86, 1)); lamp((-3.6, 2.6, 2.6), 2.0, 170, (1, .82, .86)); lamp((2.8, -5, .2), 4.5, 95, (1, .88, .80))


def lamp(at, size, power, color):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = power; l.color = color; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o)
    q = Matrix.Rotation(-YAW, 4, 'Z'); o.location = q @ Vector(at); o.rotation_euler = (Vector((0, 0, 1.6)) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o


# ─── Materials ───────────────────────────────────────────────────────────────
_cache = {}


def mat(tint='A', rough=.6, metal=0, bump=0, scale=20, stretch=(1, 1, 1), vary=0, sss=0, coat=0, sheen=0, alb=1.0, emit=0, painted=False, weave=0, spec=.5, alpha=1, flow=False, picture=None):
    """tint: 'A'..'D' takes the child's colour; '#rrggbb' never changes. painted: mask, albedo and fixedness come from the mesh."""
    key = (tint, rough, metal, bump, scale, stretch, vary, sss, coat, sheen, alb, emit, painted, weave, spec, alpha, flow, picture)
    if key in _cache: return _cache[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    def val(v): n = N.new('ShaderNodeValue'); n.outputs[0].default_value = v; return n.outputs[0]
    def rgb(c): n = N.new('ShaderNodeRGB'); n.outputs[0].default_value = (*c, 1); return n.outputs[0]
    def math_(op, a, b):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    def mix(f, a, b, blend='MIX'):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend; n.clamp_factor = True
        ins = [i for i in n.inputs if i.enabled]
        for sock, x in zip(ins, (f, a, b)):
            if isinstance(x, (int, float)): sock.default_value = x
            else: L.new(x, sock)
        return next(o for o in n.outputs if o.enabled)
    def attr(name): n = N.new('ShaderNodeAttribute'); n.attribute_name = name; return n
    mode = val(0.0); MODES.append(mode)              # 0 the light, 1 what is fixed
    if painted:
        fixed = attr('fixed').outputs['Fac']; base = attr('alb').outputs['Color']; mask = attr('mask').outputs['Color']
    else:
        own = tint in MASKS; fixed = val(0.0 if own else 1.0); base = rgb((alb,) * 3 if own else hexc(tint)); mask = rgb(MASKS[tint] if own else (0, 0, 0))
    if picture:  # a flat picture on the piece, fixed in its own colours; its place comes from 'flow'
        im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(picture, check_existing=True); im.extension = 'CLIP'; L.new(attr('flow').outputs['Vector'], im.inputs[0]); fixed = val(1.0); base = im.outputs[0]; L.new(im.outputs[1], p.inputs['Alpha'])
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(attr('flow').outputs['Vector'] if flow else tc.outputs['Object'], mp.inputs[0])
    height = None
    if bump or vary:
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 4; L.new(mp.outputs[0], nz.inputs['Vector']); height = nz.outputs[0]
        if vary:
            mr = N.new('ShaderNodeMapRange'); L.new(height, mr.inputs[0]); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = 1 - vary; mr.inputs[4].default_value = 1 + vary * .35
            base = mix(1.0, base, mr.outputs[0], 'MULTIPLY')
    if weave:
        a = N.new('ShaderNodeTexWave'); a.inputs['Scale'].default_value = weave; a.bands_direction = 'X'; b = N.new('ShaderNodeTexWave'); b.inputs['Scale'].default_value = weave; b.bands_direction = 'Z'
        L.new(tc.outputs['Object'], a.inputs[0]); L.new(tc.outputs['Object'], b.inputs[0]); w = math_('MULTIPLY', a.outputs[1], b.outputs[1]); height = math_('ADD', math_('MULTIPLY', w, .6), height) if height else w
    if height and (bump or weave):
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump or .25; bp.inputs['Distance'].default_value = .03; L.new(height, bp.inputs['Height']); L.new(bp.outputs[0], p.inputs['Normal']); L.new(bp.outputs[0], p.inputs['Coat Normal']) if coat else None
    # light: tinted things show their albedo, fixed ones black. fixed: the other way round
    show = math_('ABSOLUTE', math_('SUBTRACT', math_('SUBTRACT', 1, mode), fixed), 0)
    L.new(mix(show, rgb((0, 0, 0)), base), p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    L.new(math_('MULTIPLY', mode, spec), p.inputs['Specular IOR Level'])
    if metal: L.new(math_('MULTIPLY', math_('MULTIPLY', mode, fixed), metal), p.inputs['Metallic'])
    if coat: L.new(math_('MULTIPLY', mode, coat), p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .12
    if sheen: L.new(math_('MULTIPLY', math_('SUBTRACT', 1, mode), sheen), p.inputs['Sheen Weight']); p.inputs['Sheen Roughness'].default_value = .45
    if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (1, .42, .3); p.inputs['Subsurface Scale'].default_value = .09
    if emit: L.new(base, p.inputs['Emission Color']); L.new(math_('MULTIPLY', show, emit), p.inputs['Emission Strength'])
    if alpha < 1: p.inputs['Alpha'].default_value = alpha
    a = N.new('ShaderNodeOutputAOV'); a.aov_name = 'mask'; L.new(mask, a.inputs['Color'])
    _cache[key] = m; return m


GOLD = dict(tint='#f0b23c', rough=.24, metal=.9, bump=.06, scale=9); SILVER = dict(tint='#cdd8e8', rough=.26, metal=.9, bump=.08, scale=7)
def gold(): return mat(**GOLD)
def silver(): return mat(**SILVER)
def felt(t='A', **k): return mat(t, **{**dict(rough=.9, bump=.35, scale=46, vary=.16, sheen=.35, spec=.2), **k})
def velvet(t='A', **k): return mat(t, **{**dict(rough=.75, bump=.16, scale=30, vary=.10, sheen=.7, spec=.25), **k})
def linen(t='A', **k): return mat(t, **{**dict(rough=.85, bump=.12, scale=24, vary=.10, weave=26, sheen=.2, spec=.2), **k})
def leather(t='#7a4a2a', **k): return mat(t, **{**dict(rough=.48, bump=.32, scale=26, vary=.2, coat=.12), **k})
def skin(t='A', **k): return mat(t, **{**dict(rough=.5, bump=.04, scale=40, sss=.35, spec=.35), **k})
def gem(t='#36c9b4', **k): return mat(t, **{**dict(rough=.08, coat=1, emit=.12), **k})
def shiny(t='A', **k): return mat(t, **{**dict(rough=.25, coat=.7, vary=.06, scale=8), **k})


# ─── Shapes ──────────────────────────────────────────────────────────────────
def link(o, m=None, smooth=True):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if smooth and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o


def mesh(v, f, m=None, smooth=True):
    me = bpy.data.meshes.new('x'); me.from_pydata([tuple(p) for p in v], [], f); me.update(); return link(bpy.data.objects.new('x', me), m, smooth)


def sub(o, n=1): s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = n; return o


def ball(r, at=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=at, rotation=rot); o = bpy.context.object; o.scale = scale; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m: o.data.materials.append(m)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o


def cone(r1, r2, h, at=(0, 0, 0), rot=(0, 0, 0), m=None, seg=48, bevel=.02):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=h, location=at, rotation=rot); o = bpy.context.object
    if m: o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o


def box(size, at=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m: o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; o.data.polygons.foreach_set('use_smooth', [True] * 6); return o


def ring(R, r, at=(0, 0, 0), rot=(0, 0, 0), m=None, scale=(1, 1, 1), seg=96):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=18, location=at, rotation=rot); o = bpy.context.object; o.scale = scale
    if m: o.data.materials.append(m)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o


def curve(pts, steps=8, closed=False):
    """A round line through the points (Catmull-Rom)."""
    P = [Vector(p) for p in pts]; n = len(P); out = []; rng = range(n if closed else n - 1)
    for i in rng:
        a, b, c, d = (P[(i - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]) if closed else (P[max(0, i - 1)], P[i], P[i + 1], P[min(n - 1, i + 2)])
        for s in range(steps):
            t = s / steps; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out if closed else out + [P[-1]]


def lerp_list(vals, k):
    x = k * (len(vals) - 1); i = min(len(vals) - 2, int(x)); f = x - i; f = f * f * (3 - 2 * f); return vals[i] * (1 - f) + vals[i + 1] * f


def tube(pts, radii, m=None, flat=1.0, up=(0, 0, 1), seg=18, steps=8, groove=0, grooves=5, closed=False, twist=0.0, side=None):
    """A sculpted strand: thickness along its length, flattened, with grooves like a lock of hair or a fold."""
    P = curve(pts, steps, closed); n = len(P); radii = radii if isinstance(radii, (list, tuple)) else [radii] * 2; v, f = [], []; last = None
    for i, p in enumerate(P):
        t = (P[(i + 1) % n] - P[i - 1]) if closed or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2]); t.normalize()
        if last is None: s = t.cross(Vector(side) if side else Vector(up)); s = s if s.length > 1e-4 else t.cross(Vector((1, 0, 0)))
        else: s = last - t * last.dot(t)
        s.normalize(); last = s; q = s.cross(t); k = i / (n - 1); r = lerp_list(list(radii), k)
        for j in range(seg):
            a = 2 * math.pi * j / seg + twist * k; g = 1 - groove * (.5 + .5 * math.cos(a * grooves)) if groove else 1
            v.append(p + s * (math.cos(a) * r * g) + q * (math.sin(a) * r * flat * g))
    for i in range(n if closed else n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; c = (i + 1) % n * seg; f.append((a, b, c + (j + 1) % seg, c + j))
    if not closed: f += [tuple(range(seg - 1, -1, -1)), tuple((n - 1) * seg + j for j in range(seg))]
    o = mesh(v, f, m); L = sum((P[i + 1] - P[i]).length for i in range(n - 1)); q = random.random() * 50; fl = [c for i in range(n) for j in range(seg) for c in (math.cos(2 * math.pi * j / seg) * .16 + q, math.sin(2 * math.pi * j / seg) * .16, i / n * L)]
    a = o.data.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', fl); return o


def turned(profile, m=None, at=(0, 0, 0), seg=128, steps=8, ripple=0, folds=8, phase=0, squash=1.0, thick=0, power=1.5, sway=0, trim=None, rows=0, lean=0):
    """A turned shape from [(radius, z)] (bottom first): cloth when it ripples towards the hem."""
    pr = [(p.x, p.y) for p in curve([(a, b, 0) for a, b in profile], steps)] if steps > 1 else profile; lo, hi = pr[0][1], pr[-1][1]; n = len(pr); v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in pr:
            t = max(0, min(1, (hi - z) / ((hi - lo) or 1))); w = ripple * t ** power * (math.sin(a * folds + phase) + .45 * math.sin(a * (folds * 2 - 3) + 1.7 + phase))
            v.append((at[0] + (r + w) * math.cos(a), at[1] + (r + w) * math.sin(a) * squash + lean * t, at[2] + z + sway * t * math.cos(a * folds + phase)))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = mesh(v, f, m)
    if trim:
        o.data.materials.append(trim)
        for q, p in enumerate(o.data.polygons):
            if q % (n - 1) < rows: p.material_index = 1
    if thick: s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = 1
    return sub(o)


def plate(points, depth, m=None, bevel=.03, at=(0, 0, 0), rot=(math.pi / 2, 0, 0), holes=(), scale=1):
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for ptset in (points, *holes):
        sp = cu.splines.new('POLY'); sp.points.add(len(ptset) - 1); sp.use_cyclic_u = True
        for i, p in enumerate(ptset): sp.points[i].co = (p[0] * scale, p[1] * scale, 0, 1)
    cu.extrude = depth / 2; cu.bevel_depth = bevel; cu.bevel_resolution = 4; o = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot
    if m: cu.materials.append(m)
    return o


def star(R=1, r=.48, n=5, turn=0): return [((R if k % 2 == 0 else r) * math.sin(k * math.pi / n + turn), (R if k % 2 == 0 else r) * math.cos(k * math.pi / n + turn)) for k in range(2 * n)]
def round_star(R=1, r=.55, n=5): return [(p.x, p.y) for p in curve([(x, y, 0) for x, y in star(R, r, n)], 5, True)]


def fuse(objs, voxel=.022, smooth=8, m=None, factor=.6):
    """Several lumps of clay pressed into one."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH'); objs = list(bpy.context.selected_objects); bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth: k = o.modifiers.new('k', 'SMOOTH'); k.factor = factor; k.iterations = smooth
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear()
    if m: o.data.materials.append(m)
    return o


def verts(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def normals(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def set_verts(o, v): o.data.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); o.data.update()


def step(x, a, b):
    """0 before a, 1 after b, soft between."""
    t = np.clip((x - a) / np.where(np.abs(np.subtract(b, a)) < 1e-9, 1e-6, np.subtract(b, a)), 0, 1); return t * t * (3 - 2 * t)


def paint(o, fn, m=None, **mk):
    """fn(points Nx3) -> dict(mask Nx3, alb Nx3 or N, fixed N). Painted on the clay itself."""
    v = verts(o); n = len(v); d = fn(v); alb = np.asarray(d.get('alb', np.ones(n)), np.float32); alb = np.repeat(alb[:, None], 3, 1) if alb.ndim == 1 else alb
    for name, val in (('mask', d.get('mask', np.tile((1., 0, 0), (n, 1)))), ('alb', alb)):
        a = o.data.attributes.new(name, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([val, np.ones((n, 1))], 1).astype(np.float32).ravel())
    a = o.data.attributes.new('fixed', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(d.get('fixed', np.zeros(n)), np.float32))
    o.data.materials.clear(); o.data.materials.append(m or mat(painted=True, **{**dict(rough=.8, bump=.12, scale=40, spec=.25), **mk})); return o


def fur(o, count=60000, length=.055, radius=.0042, comb=(0, 0, -1), lay=.9, jitter=.35, where=None, seed=3, lengths=None, clump=0):
    """A real coat on a painted mesh: every hair takes the colours painted under it."""
    rnd = np.random.default_rng(seed); me = o.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); tri = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
    v, nn = verts(o), normals(o); area = np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1); t = rnd.choice(nt, count, p=area / area.sum()); u = rnd.random((count, 2)); fl = u.sum(1) > 1; u[fl] = 1 - u[fl]; w = np.c_[1 - u.sum(1), u]
    def pick(a): return (a[tri[t]] * w[..., None]).sum(1)
    def get(name, k, dim): a = np.empty(len(v) * dim, np.float32); me.attributes[name].data.foreach_get(k, a); return a.reshape(-1, dim)
    root, no = pick(v), pick(nn); no /= np.linalg.norm(no, axis=1, keepdims=True); mask = pick(get('mask', 'color', 4)); alb = pick(get('alb', 'color', 4)); fx = pick(get('fixed', 'value', 1))[:, 0]; L = np.full(count, length) if lengths is None else lengths(root)
    keep = fx < .5
    if where is not None: keep &= where(root)
    root, no, mask, alb, L = root[keep], no[keep], mask[keep], alb[keep], L[keep]; n = len(root); L = L * rnd.uniform(.65, 1.15, n)
    c = np.asarray(comb(root) if callable(comb) else np.tile(comb, (n, 1)), np.float32); c = c - no * (c * no).sum(1, keepdims=True); c /= np.linalg.norm(c, axis=1, keepdims=True) + 1e-5; d = no + c * lay + rnd.normal(0, jitter, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    pts = np.stack([root - no * .004, root + (no * .6 + d * .5) * L[:, None] * .55, root + d * L[:, None] + c * L[:, None] * .25], 1)
    cu = bpy.data.hair_curves.new('fur'); cu.add_curves([3] * n); cu.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel())
    ra = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile((radius, radius * .8, radius * .15), n).astype(np.float32))
    for name, val in (('mask', mask), ('alb', np.c_[alb[:, :3] * rnd.uniform(.8, 1.12, (n, 1)), np.ones(n)])): a = cu.attributes.new(name, 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', val.astype(np.float32).ravel())
    a = cu.attributes.new('fixed', 'FLOAT', 'CURVE'); a.data.foreach_set('value', np.zeros(n, np.float32))
    h = bpy.data.objects.new('fur', cu); h.matrix_world = o.matrix_world; bpy.context.scene.collection.objects.link(h); cu.materials.append(mat(painted=True, rough=.7, spec=.12)); return h


def ghost(o):
    """Seen by the light, not by the camera: it only casts its shadow."""
    o.visible_camera = False; return o


def hide_behind(o): o.is_holdout = True; return o


# ─── The photograph ──────────────────────────────────────────────────────────
def shoot(path, samples=None):
    """Both exposures of what stands in the scene, in the part of the frame it fills. Writes path-l.exr and path-f.exr."""
    sc = bpy.context.scene; bpy.context.view_layer.update(); cam = sc.camera; inv = cam.matrix_world.inverted(); xs, ys = [], []; dg = bpy.context.evaluated_depsgraph_get()
    for o in sc.objects:
        if o.type in ('LIGHT', 'CAMERA') or not o.visible_camera or o.is_holdout: continue
        if o.type == 'CURVES': pts = np.empty(len(o.data.points) * 3, np.float32); o.data.attributes['position'].data.foreach_get('vector', pts); pts = pts.reshape(-1, 3)
        else:
            e = o.evaluated_get(dg); me = e.to_mesh(); pts = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', pts); pts = pts.reshape(-1, 3); e.to_mesh_clear()
        if not len(pts): continue
        M = np.array(inv @ o.matrix_world); q = pts @ M[:3, :3].T + M[:3, 3]; xs += [q[:, 0].min(), q[:, 0].max()]; ys += [q[:, 1].min(), q[:, 1].max()]
    r = sc.render; pad = 8; W, H = SIZE
    x0 = max(0, int((min(xs) / VIEW_W + .5) * W) - pad); x1 = min(W, int((max(xs) / VIEW_W + .5) * W) + pad); y0 = max(0, int((min(ys) / VIEW_H + .5) * H) - pad); y1 = min(H, int((max(ys) / VIEW_H + .5) * H) + pad)
    r.border_min_x = (x0 + .01) / W; r.border_max_x = (x1 + .01) / W; r.border_min_y = (y0 + .01) / H; r.border_max_y = (y1 + .01) / H
    json.dump([x0, H - y1, x1 - x0, y1 - y0], open(path + '.json', 'w'))
    if samples: sc.cycles.samples = samples
    for mode, tag in ((0, 'l'), (1, 'f')):
        for n in MODES: n.node.outputs[0].default_value = mode
        r.filepath = f'{path}-{tag}.exr'; bpy.ops.render.render(write_still=True)
    print('SHOT', os.path.basename(path), flush=True)


def clear():
    for o in list(bpy.data.objects):
        if o.type not in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o, do_unlink=True)
    for pool in (bpy.data.meshes, bpy.data.curves, bpy.data.hair_curves):
        for d in list(pool):
            if not d.users: pool.remove(d)
