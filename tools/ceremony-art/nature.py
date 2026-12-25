"""Trees, grass and flowers shared by the garden and the festival castle."""
from kit import *


def leaf_blob_tree(name, blobs, leaf_mats, trunk_mat, n=2600, size=0.17, seed=1, trunk=(0.28, 3.0)):
    """A tree whose crown is built from real little leaves on a few round puffs. Returns its objects (hidden originals)."""
    rnd = random.Random(seed)
    objs = []
    for mi, lm in enumerate(leaf_mats):
        v, f = [], []
        for (bx, by, bz, br) in blobs:
            for _ in range(int(n * br * br / len(leaf_mats))):
                u, w = rnd.random() * 2 - 1, rnd.random() * 6.283
                s = math.sqrt(1 - u * u)
                nx, ny, nz = s * math.cos(w), s * math.sin(w), u
                r = br * (0.86 + 0.2 * rnd.random())
                p = np.array((bx + nx * r, by + ny * r, bz + nz * r * .9))
                nrm = np.array((nx + rnd.uniform(-.5, .5), ny + rnd.uniform(-.5, .5), nz + rnd.uniform(-.2, .7)))
                nrm /= np.linalg.norm(nrm)
                t = np.cross(nrm, (rnd.random() - .5, rnd.random() - .5, rnd.random() - .5)); t /= np.linalg.norm(t)
                b = np.cross(nrm, t)
                sz = size * rnd.uniform(.7, 1.3)
                q = len(v)
                v += [tuple(p - t * sz), tuple(p + b * sz * .55 + nrm * .05), tuple(p + t * sz), tuple(p - b * sz * .55 + nrm * .05)]
                f.append((q, q + 1, q + 2, q + 3))
        objs.append(mesh(name + str(mi), v, f, lm, False))
        me = objs[-1].data
    core = leaf_mats[0]
    for (bx, by, bz, br) in blobs:
        objs.append(ball(br * .88, (bx, by, bz), core, (1, 1, .9), seg=20))
    r, h = trunk
    objs.append(tube([(0, 0, -.3), (.06, 0, h * .4), (-.05, .05, h * .8), (0, 0, h * 1.2)], r, trunk_mat, radii=[1.5, 1, .85, .6]))
    for o in objs:
        o.hide_render = True
    return objs


def plant(objs, loc, s=1.0, rot=0.0):
    for o in objs:
        c = bpy.data.objects.new(o.name + 'c', o.data)
        for m in o.modifiers:
            pass
        bpy.context.scene.collection.objects.link(c)
        from mathutils import Matrix
        c.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(s, 4) @ o.matrix_world


def foliage(name, a, b):
    """Leaf paint that lets a little light through."""
    m = mat(name, a, .7)
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*hexc(a), 1)
    ramp.color_ramp.elements[1].color = (*hexc(b), 1)
    nt.links.new(geo.outputs['Random Per Island'], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    p.inputs['Subsurface Weight'].default_value = .25
    p.inputs['Subsurface Scale'].default_value = .2
    return m


def tuft(m, blades=9, h=.5, seed=2):
    rnd = random.Random(seed)
    v, f = [], []
    for _ in range(blades):
        a = rnd.random() * 6.283; r = rnd.random() * .14; lean = rnd.uniform(.05, .3); hh = h * rnd.uniform(.6, 1.15)
        x, y = r * math.cos(a), r * math.sin(a); c, s = math.cos(a), math.sin(a); w = .028
        q = len(v)
        v += [(x - s * w, y + c * w, 0), (x + s * w, y - c * w, 0), (x + c * lean * .5 + s * w * .7, y + s * lean * .5 - c * w * .7, hh * .6), (x + c * lean * .5 - s * w * .7, y + s * lean * .5 + c * w * .7, hh * .6), (x + c * lean, y + s * lean, hh)]
        f += [(q, q + 1, q + 2, q + 3), (q + 3, q + 2, q + 4)]
    o = mesh('tuft', v, f, m, True); o.hide_render = True
    return o


def flower(petal, heart, stem, petals=7, r=.17, h=.45):
    v, f = [], []
    for i in range(petals):
        a = 6.283 * i / petals; c, s = math.cos(a), math.sin(a)
        q = len(v)
        for d, w, z in ((.25, .1, 0), (.6, .3, .04), (.9, .24, .07), (1.05, 0, .05)):
            v += [((c * d - s * w) * r, (s * d + c * w) * r, h + z * r * 3), ((c * d + s * w) * r, (s * d - c * w) * r, h + z * r * 3)]
        for k in range(3):
            f.append((q + 2 * k, q + 2 * k + 1, q + 2 * k + 3, q + 2 * k + 2))
    a = mesh('petals', v, f, petal, True)
    b = ball(r * .34, (0, 0, h + .02), heart, (1, 1, .6), seg=12)
    c = cyl(.012, h, (0, 0, h / 2), m=stem, seg=6)
    for o in (a, b, c):
        o.hide_render = True
    return [a, b, c]


def ground(fn, x0, x1, y0, y1, nx, ny, m):
    v = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    v = [(x, y, fn(x, y)) for x, y in v]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return mesh('ground', v, f, m, True)
