"""Living shapes for The Great Rescue: soft bodies grown from limbs, real short fur, masks.
Used by thief.py, eldhorn.py and square.py on top of tools/ceremony-art/kit.py. Nothing here runs in the app."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ceremony-art'))
from kit import *
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
V = Vector


def spline(points, n):
    """n points on a smooth line through `points` (any number of values each)."""
    P = np.array(points, float); k = len(P) - 1; out = []
    for t in np.linspace(0, k, n):
        i = min(int(t), k - 1); f = t - i
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, k)]
        out.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)


def _sphere():
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1)
    v = np.array([p.co[:] for p in b.verts]); f = np.array([[q.index for q in t.verts] for t in b.faces]); b.free(); return v, f


SPHERE = None


def limb(*points, n=26):
    """A limb: points (x, y, z, r). Returns the balls it is made of."""
    return [(p[:3], p[3], (1, 1, 1)) for p in spline(points, n if len(points) > 1 else 1)] if len(points) > 1 else [(points[0][:3], points[0][3], (1, 1, 1))]


def lump(at, r, scale=(1, 1, 1)):
    return [(at, r, scale)]


def mirror(balls):
    return balls + [((-p[0], p[1], p[2]), r, s) for p, r, s in balls]


def body(balls, colour, voxel=.022, smooth=14, m=None, name='body'):
    """Melts balls into one skin and paints every point with colour(co, normal) -> '#hex' or rgb."""
    global SPHERE
    SPHERE = SPHERE or _sphere(); sv, sf = SPHERE; vs, fs = [], []
    for i, (p, r, s) in enumerate(balls):
        vs.append(sv * r * np.array(s) + np.array(p)); fs.append(sf + i * len(sv))
    o = mesh(name, np.concatenate(vs).tolist(), np.concatenate(fs).tolist(), None, True)
    a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel * (1.6 if QUICK else 1); a.use_smooth_shade = True
    b = o.modifiers.new('s', 'SMOOTH'); b.factor = .5; b.iterations = max(1, int(smooth / (2.2 if QUICK else 1)))
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    paint(o, colour); me.materials.clear(); me.materials.append(m or skin())
    for p in me.polygons: p.use_smooth = True
    return o


def rgb(c): return hexc(c) if isinstance(c, str) else c


def mix(a, b, t):
    t = max(0, min(1, t)); a, b = rgb(a), rgb(b); return tuple(x + (y - x) * t for x, y in zip(a, b))


def step(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def paint(o, colour):
    me = o.data; at = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.array([(*rgb(colour(v.co, v.normal)), 1) for v in me.vertices], np.float32).ravel())


def skin(rough=.55, sss=.08, coat=0, bump=0, scale=40, attr='col', metal=0, sheen=0):
    m = bpy.data.materials.new('skin'); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = attr
    nt.links.new(a.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Scale'].default_value = .05; p.inputs['Coat Weight'].default_value = coat
    p.inputs['Sheen Weight'].default_value = sheen
    if bump:
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .02
        nt.links.new(nz.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
    return m


def fur(o, count, length, flow=lambda p, n: V((0, 0, -1)), lean=.6, thick=.0042, seed=1, keep=lambda p: True):
    """Real short fur on a painted body. length(p) in units, flow(p, n) = the way it lies."""
    g = np.random.default_rng(seed); me = o.data; me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    C = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['col'].data.foreach_get('color', C); C = C.reshape(-1, 4)
    A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); n = int(count * (.35 if QUICK else 1))
    t = g.choice(len(T), n, p=A / A.sum()); u = np.sqrt(g.random(n)); w = g.random(n); W = np.stack([1 - u, u * (1 - w), u * w], 1)
    at = lambda X: (X[T[t]] * W[..., None]).sum(1)
    p, nn, c = at(P), at(N), at(C); K = 5; pts, cols, rad = [], [], []
    for i in range(n):
        q = V(p[i]); no = V(nn[i]).normalized()
        if not keep(q): continue
        L = length(q)
        if L <= 0: continue
        L *= g.uniform(.7, 1.15); f = flow(q, no); f = f - no * f.dot(no); f = f.normalized() if f.length > 1e-4 else V((0, 0, -1))
        # locks: neighbouring hairs lean the same way
        lock = noise.noise_vector(q * 7) * .55 + noise.noise_vector(q * 24) * .3; d = (no * (1 - lean) + f * lean + lock * .42).normalized()
        for k in range(K):
            s = k / (K - 1); pts.append(q - no * .004 + d * L * s + f * L * .35 * s * s - V((0, 0, .12 * L * s * s))); rad.append(thick * (1 - s * .88))
        cols.append(np.clip(c[i, :3] * g.uniform(.72, 1.25), 0, 1))
    m = len(cols); h = bpy.data.hair_curves.new('fur'); h.add_curves([K] * m); h.attributes['position'].data.foreach_set('vector', np.array(pts, np.float32).ravel())
    r = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.array(rad, np.float32))
    a = h.attributes.new('hcol', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.concatenate([np.array(cols), np.ones((m, 1))], 1).astype(np.float32).ravel())
    h.materials.append(skin(.62, 0, attr='hcol', sheen=.15)); ob = bpy.data.objects.new('fur', h); bpy.context.scene.collection.objects.link(ob); ob.matrix_world = o.matrix_world; ob.parent = o.parent; return ob


def group(name, fn):
    """Everything fn() makes hangs on one empty, so it can be moved as one."""
    before = set(bpy.data.objects); r = fn(); e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects) - before - {e}:
        if not o.parent: o.parent = e
    return e, r


def eye(at, r, iris='#b86a1e', look=(0, -1, 0), white='#fff8ee', size=.68, pupil=.36, glint=True):
    """A big glossy painted eye looking along `look`."""
    L = V(look).normalized(); o = ball(r, at, seg=96 if QUICK else 420)
    def c(p, n):
        d = math.acos(max(-1, min(1, n.dot(L)))); 
        if d < pupil: return '#120a10'
        if d < size: return mix(mix(iris, '#ffffff', .35 if n.z < 0 else 0), '#2a130c', step(size * .8, size, d) * .8 + (.35 if n.z > .1 else 0))
        return white
    paint(o, c); o.data.materials.clear(); o.data.materials.append(skin(.05, 0, 1))
    if glint:
        w = mat('glint', '#ffffff', .2, emit=2.2); a = V(at)
        s = L.cross(V((0, 0, 1))).normalized(); up = s.cross(L)
        for x, z, k in ((-.34, .38, .2), (.3, -.28, .1)):
            d = (L + s * x + up * z).normalized(); ball(r * k, a + d * r * .95, w, seg=16)
    return o


# ─── Masks ──────────────────────────────────────────────────────────────────
def almond(x, y, w, h, tilt=0):
    c, s = math.cos(tilt), math.sin(tilt); x, y = x * c + y * s, -x * s + y * c
    return abs(y) - h * max(0, 1 - (x / w) ** 2) if abs(x) < w else math.hypot(abs(x) - w, y) # < 0 inside


def face_mask(colour, trim='#f3b23a', kind='smile', w=1.0, h=1.28, n=150, accent='#d6336c', half=False):
    """A carnival mask: x right, z up, looking to -y, about 2w wide. Eyes are real holes."""
    def depth(X, Z):
        z = Z / h; x = X / (w * (1 - .17 * max(0, -z) ** 1.6)); r = min(1, math.hypot(x, z)); ax = abs(X); y = -.62 * w * math.sqrt(max(0, 1 - r * r * .93))
        y -= .09 * math.exp(-(X / .085) ** 2) * step(.3, -.2, Z) * step(-.36, -.22, Z)            # nose
        y -= .07 * math.exp(-((ax - .5) / .24) ** 2 - ((Z + .27) / .2) ** 2)                      # cheeks
        brow = Z - (.5 + .12 * math.sin(ax * 3)); return y - .06 * math.exp(-(brow / .07) ** 2) * step(.05, .2, ax) * step(.86, .6, ax)
    n = 110 if QUICK else n; v, f, col, met = [], [], [], []; N = n * 2 + 1; ok = {}
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            # square to disc, so the rim is one clean line
            a, b = i / n, j / n; x, z = a * math.sqrt(1 - b * b / 2), b * math.sqrt(1 - a * a / 2)
            X = x * w * (1 - .17 * max(0, -z) ** 1.6); Z = z * h; y = depth(X, Z); ax = abs(X)
            e = almond(ax - .41, Z - .13, .3, .215, .3); c = colour; g = 0
            c = mix(c, accent, .75 * math.exp(-(((ax - .55) / .2) ** 2 + ((Z + .24) / .17) ** 2) ** 1.5))   # painted cheeks
            if kind == 'o' and math.hypot(X / 1.25, Z + .62) < .09: c = '#43122e'; y += .06
            D = abs(X) / .13 + abs(Z - .78) / .2
            if D < 1.1: c = accent; y -= .02
            ok[(i, j)] = e > 0 and not (half and Z < -.2 + .12 * math.cos(X * 5)); v.append((X, y, Z)); col.append((*rgb(c), 1)); met.append(g)
    at = lambda i, j: (j + n) * N + i + n
    for j in range(-n, n):
        for i in range(-n, n):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if all(ok[k] for k in q): f.append([at(*k) for k in q])
    o = mesh('mask', v, f, None, True); a = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(col, np.float32).ravel())
    g = o.data.attributes.new('gild', 'FLOAT', 'POINT'); g.data.foreach_set('value', np.array(met, np.float32))
    m = skin(.28, .06, .5); nt = m.node_tree; p = next(k for k in nt.nodes if k.type == 'BSDF_PRINCIPLED'); q = nt.nodes.new('ShaderNodeAttribute'); q.attribute_name = 'gild'; nt.links.new(q.outputs['Fac'], p.inputs['Metallic'])
    o.data.materials.append(m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .05; s.offset = 1
    piping(o, depth, trim, accent, kind, w, h); return o


def piping(o, depth, trim, accent, kind, w, h):
    """Gold cord round the rim, the eyes and the jewel, and one clean line for the smile."""
    g = mat('trim', trim, .25, 1); ink = mat('ink', '#4a1840', .45)
    def cord(pts, r, m, cyc=True, radii=None):
        t = tube([(x, depth(x, z) - .05 - r * .3, z) for x, z in pts], r, m, cyc, radii); t.parent = o
    A = [math.tau * i / 90 for i in range(90)]
    cord([(w * math.cos(a) * .985 * (1 - .17 * max(0, -math.sin(a)) ** 1.6), h * math.sin(a) * .985) for a in A], .055, g)
    for s in (-1, 1):
        c, q = math.cos(.3), math.sin(.3); E = []
        for i in range(60):
            t = i / 59 * 2 - 1; E.append((t * .315, .235 * (1 - t * t)))
        E += [(-x, -y) for x, y in E[1:-1]]
        cord([(s * (.41 + x * c - y * q), .13 + x * q + y * c) for x, y in E], .034, g)
    cord([(0, .99), (.05, .885), (.14, .78), (.05, .675), (0, .57), (-.05, .675), (-.14, .78), (-.05, .885)], .022, g)
    if kind == 'smile': # sly: higher on one side, ending in two small curls
        P = [(-.47, -.30), (-.53, -.37), (-.45, -.44)] + [(x, -.66 + .95 * (x - .04) ** 2 + .1 * x) for x in np.linspace(-.38, .44, 16)] + [(.56, -.35), (.6, -.25), (.52, -.21)]
        cord(P, .034, ink, False, [.3, .6, .8] + [.8 + .5 * math.sin(math.pi * i / 15) for i in range(16)] + [.8, .6, .3])
    else: cord([(.125 * math.cos(a), -.62 + .1 * math.sin(a)) for a in A], .034, mat('lips', accent, .35))


def stripes(a, b, scale, rough=.6, sheen=.4, axis=0):
    """Even stripes across an object, with clean edges."""
    m = bpy.data.materials.new('stripes'); m.use_nodes = True; nt = m.node_tree; N, Lk = nt.nodes.new, nt.links.new; p = next(k for k in nt.nodes if k.type == 'BSDF_PRINCIPLED')
    t = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); Lk(t.outputs['Object'], s.inputs[0]); k = N('ShaderNodeMath'); k.operation = 'MULTIPLY_ADD'; Lk(s.outputs[axis], k.inputs[0]); k.inputs[1].default_value = scale; k.inputs[2].default_value = 100.25
    f = N('ShaderNodeMath'); f.operation = 'FRACT'; Lk(k.outputs[0], f.inputs[0]); r = N('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; r.color_ramp.elements[0].color = (*hexc(a), 1); r.color_ramp.elements[1].position = .5; r.color_ramp.elements[1].color = (*hexc(b), 1)
    Lk(f.outputs[0], r.inputs[0]); Lk(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Sheen Weight'].default_value = sheen; return m


def harlequin(colours, nu, nv, seam='#f3b23a', rough=.6, sheen=.5, name='harlequin'):
    """Diamonds of many colours with a fine gold seam, laid by the UV map."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, Lk = nt.nodes.new, nt.links.new
    p = next(k for k in nt.nodes if k.type == 'BSDF_PRINCIPLED'); uv = N('ShaderNodeUVMap'); s = N('ShaderNodeSeparateXYZ'); Lk(uv.outputs[0], s.inputs[0])
    def M(op, a, b=None):
        k = N('ShaderNodeMath'); k.operation = op
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): k.inputs[i].default_value = x
            else: Lk(x, k.inputs[i])
        return k.outputs[0]
    u, w = M('MULTIPLY', s.outputs[0], nu), M('MULTIPLY', s.outputs[1], nv); a, b = M('ADD', u, w), M('SUBTRACT', u, w)
    c = N('ShaderNodeCombineXYZ'); Lk(M('FLOOR', a), c.inputs[0]); Lk(M('FLOOR', b), c.inputs[1]); wn = N('ShaderNodeTexWhiteNoise'); Lk(c.outputs[0], wn.inputs['Vector'])
    r = N('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
    while len(e) < len(colours): e.new(.5)
    for i, x in enumerate(colours): e[i].position = i / len(colours); e[i].color = (*hexc(x), 1)
    Lk(wn.outputs['Value'], r.inputs[0])
    edge = M('MINIMUM', M('PINGPONG', a, .5), M('PINGPONG', b, .5)); line = M('LESS_THAN', edge, .035)
    x = N('ShaderNodeMix'); x.data_type = 'RGBA'; Lk(line, x.inputs[0]); Lk(r.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*hexc(seam), 1); Lk(x.outputs[2], p.inputs['Base Color']); Lk(M('MULTIPLY', line, .8), p.inputs['Metallic'])
    bm = N('ShaderNodeBump'); bm.inputs['Strength'].default_value = .5; bm.inputs['Distance'].default_value = .02; Lk(M('SMOOTH_MIN', edge, .12), bm.inputs['Height']); Lk(bm.outputs[0], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough; p.inputs['Sheen Weight'].default_value = sheen; return m


def sheet(fn, nu, nv, m, thick=.03, name='sheet'):
    """A cloth surface fn(u, v) -> xyz with a UV map, u and v from 0 to 1."""
    v = [tuple(fn(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    o = mesh(name, v, f, m, True); uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: i = l.vertex_index; uv.data[l.index].uv = ((i % (nu + 1)) / nu, (i // (nu + 1)) / nv)
    if thick: s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    return o


# ─── Who owns which pixel ───────────────────────────────────────────────────
def owned(i, fn):
    """Everything fn() makes belongs to part i (1..15)."""
    before = set(bpy.data.objects); r = fn()
    for o in set(bpy.data.objects) - before: o['part'] = i
    return r


def idpass(name, ground):
    """A flat picture of the parts: red = part * 16, blue = 255 on the ground. ground(): makes the ground pieces, returns [(object, part)]."""
    sc = bpy.context.scene; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; mats = {}
    def flat(i, g):
        if (i, g) not in mats:
            m = bpy.data.materials.new('id'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
            e.inputs[0].default_value = (*hexc('#%02x00%s' % (i * 16, 'ff' if g else '00')), 1); nt.links.new(e.outputs[0], o.inputs[0]); mats[i, g] = m
        return mats[i, g]
    for o in list(bpy.data.objects):
        if o.type in ('EMPTY', 'CAMERA'): continue
        p = o.get('part')
        if not p: bpy.data.objects.remove(o); continue
        if hasattr(o.data, 'materials'):
            for k in range(max(1, len(o.data.materials))):
                if k < len(o.data.materials): o.data.materials[k] = flat(p, False)
                else: o.data.materials.append(flat(p, False))
    for o, p in ground(): o.data.materials.clear(); o.data.materials.append(flat(p, True))
    set_world((0, 0, 0), 0); shoot(name)
