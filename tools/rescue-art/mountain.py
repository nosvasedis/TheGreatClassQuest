"""The winter mountain: twelve places on three snowy terraces, joined by little bridges, up to the waterfall where Eldhorn is frozen.
Lost: fires out, windows dark, bridges broken. Saved: everything lit, and the water runs.
blender -b --factory-startup -P tools/rescue-art/mountain.py -- <outdir> [quick] [won|grey] | build step=n | fork"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import square as S
import ways as Y
from square import *
from mathutils import noise as N
BUILD, FORK = 'build' in ARGS, 'fork' in ARGS
S.LIVE = True
ROW = [(-9.6, 5.2), (-3.3, 4.2), (3.3, 4.2), (9.6, 5.2), (10.6, 12.2), (3.9, 11.4), (-3.9, 11.4), (-10.6, 12.2), (-11.4, 19.6), (-5.4, 18.9), (5.4, 18.9), (11.4, 19.6)]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))


def H_(x, y):
    yy = y + 1.2 * math.sin(x * .32) * .5; z = 3.1 * sm(6.9, 9.4, yy) + 3.1 * sm(14.0, 16.6, yy) + .035 * max(0, abs(x) - 13) ** 1.9
    z += max(0, (11.2 * (1 - .62 * sm(3.6, 15, abs(x))) + 1.6 * N.noise(V((x * .28, 9, 1)))) * sm(21.6, 24.4, y + .1 * abs(x)) + 1.2 * N.noise(V((x * .3, y * .2, 3))) * sm(22, 24, y))
    return z + .2 * N.noise(V((x * .5, y * .5, 0))) + .07 * N.noise(V((x * 1.7, y * 1.7, 5)))


def land(own=None, lift=0):
    nx, ny = 170, 150; X = lambda i: -30 + 60 * i / nx; Yy = lambda j: -9 + 37 * j / ny; v = [(X(i), Yy(j), H_(X(i), Yy(j)) + lift) for j in range(ny + 1) for i in range(nx + 1)]; sets = {}
    for j in range(ny):
        for i in range(nx):
            x, y = X(i + .5), Yy(j + .5); k = min(range(12), key=lambda q: (ROW[q][0] - x) ** 2 + ((ROW[q][1] - y) * 1.6) ** 2) if own else 0
            if own and y > 22 and abs(x) < 4: k = 12
            sets.setdefault(k, []).append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
    return [(mesh('land', v, f, own or None, True), k + 1) for k, f in sets.items()]


def snowland(live):
    """Snow where it is flat, rock where it is steep."""
    m = mat('snow%d' % live, '#f2f6ff' if live else '#c9d3ea', .75, bump=.35, scale=1.6, vary=.06, sss=.04); nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .42, .66; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    nt.links.new(g.outputs['Normal'], s.inputs[0]); nt.links.new(s.outputs[2], r.inputs[0]); nt.links.new(r.outputs[0], mx.inputs[0]); src = bs.inputs['Base Color']; mx.inputs[6].default_value = (*hexc('#8a7f9e' if live else '#76809c'), 1)
    if src.links: nt.links.new(src.links[0].from_socket, mx.inputs[7])
    else: mx.inputs[7].default_value = src.default_value
    nt.links.new(mx.outputs[2], src); o = land()[0][0]; o.data.materials.clear(); o.data.materials.append(m)


def planks(a, b, whole):
    a, b = V(a), V(b); d = b - a; L = math.hypot(d.x, d.y); an = math.atan2(d.y, d.x); n = max(5, int(L / .34)); wd, rp = Y.WOOD(), M('#d9b679', .9); s = V((-math.sin(an), math.cos(an), 0)); at = lambda t: a.lerp(b, t) + V((0, 0, .32 - .22 * 4 * t * (1 - t)))
    for i in range(n):
        if not whole and 1 < i < n - 2: continue
        p = at((i + .5) / n); box((L / n * .82, 1.15, .1), tuple(p), (R0.uniform(-.05, .05), -math.atan2(d.z, L), an), wd, .03)
    for q in (-.6, .6):
        for t in (0, 1): p = at(t) + s * q; cyl(.08, 1.1, (p.x, p.y, p.z + .3), m=wd, seg=12); ball(.12, (p.x, p.y, p.z + .88), Y.SNOW(), (1, 1, .7), seg=12)
        if whole: tube([at(i / 16) + s * q + V((0, 0, .72)) for i in range(17)], .035, rp)


def fall(frozen):
    """The waterfall in its cleft: ice with Eldhorn inside, or running water."""
    top, foot = 16.9, 5.9
    def f(u, v): x = -3.1 + 6.2 * u; r = .34 * abs(math.sin(u * 17)) + .2 * N.noise(V((u * 9, v * 5, 1))); return (x, 21.9 - r - .9 * math.sin(math.pi * u) + 1.1 * (1 - v) * 1.2, foot + (top - foot) * (1 - v))
    m = bpy.data.materials.new('ice'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*hexc('#a9dcf6' if frozen else '#58b8e8'), 1); b.inputs['Roughness'].default_value = .12 if frozen else .3; b.inputs['Alpha'].default_value = .64 if frozen else .94
    if not frozen: b.inputs['Emission Color'].default_value = (.35, .75, 1, 1); b.inputs['Emission Strength'].default_value = .22
    sheet(f, 120, 60, m, .05); r = random.Random(6)
    if frozen:
        for i in range(34): x = r.uniform(-3.3, 3.3); L = r.uniform(.8, 2.6); z = r.choice((foot + 10.6, foot + 8, foot + 5.4)) + r.uniform(-.5, .5); cyl(r.uniform(.1, .22), L, (x, 20.55 + .06 * abs(x) ** 1.5, z - L / 2), (math.pi, 0, 0), mat('icicle', '#d9f2ff', .08, coat=1), r2=.01, seg=12)
    else:
        for i in range(16): x = r.uniform(-2.8, 2.8); tube([V(f((x + 3.1) / 6.2 + .01 * math.sin(k + i), k / 14)) + V((0, -.12, 0)) for k in range(15)], r.uniform(.02, .06), M('#c4ecff', .3, emit=.2))
        for i in range(60): a = r.uniform(0, 6.3); k = r.uniform(0, 3.4); ball(r.uniform(.18, .5), (k * math.cos(a), 20.4 + .5 * math.sin(a), foot + r.uniform(-.1, .5)), M('#f4fcff', .6, emit=.2), seg=12)


def mountain(whole):
    S.LIVE = whole
    def corner(i):
        x, y = ROW[i]; z = H_(x, y); r = random.Random(i + 3)
        if i % 3 == 0: e = rot(group('hut', lambda: Y.chalet(whole)), -.05 * x, (x - .3, y + .5, z)); e.scale = (1.02,) * 3
        elif i % 3 == 1:
            e = rot(group('fire', lambda: Y.campfire(whole)), 0, (x, y - .3, z + .05)); e.scale = (1.15,) * 3
            for s in (-1, 1): cyl(.24, 1.7, (x + s * 1.65, y + .1, z + .26), (math.pi / 2, 0, s * .3), Y.WOOD(), seg=20)
            t = rot(group('p', lambda: Y.pine(3.4, True, i)), r.random() * 6, (x + .4, y + 2.1, H_(x + .4, y + 2.1) - .1)); t.scale = (1.15,) * 3
        else:
            for k, (dx, dy, s) in enumerate(((-1.1, .9, 1.1), (.6, 1.4, 1.35), (1.7, .5, .85))): t = rot(group('p', lambda: Y.pine(3.4, True, i + k)), r.random() * 6, (x + dx, y + dy, H_(x + dx, y + dy) - .1)); t.scale = (s,) * 3
            e = group('snowman', Y.snowman)[0]; e.location = (x - .1, y - .6, z); e.scale = (.7,) * 3
        q = V((x + 1.75 * (-1) ** i, y - .9)); q = (q.x, q.y); lamp_post_at(q, i)
        if whole: point((x, y - 1.1, z + 1.5), 170, (1, .66, .34), .5)
    def lamp_post_at(q, i):
        g, _ = group('lp', lambda: lamp_post(0, 0, '#ffd27a') if not whole else lamp_only()); g.location = (q[0], q[1], H_(*q) - .1); g.scale = (.8,) * 3
    def lamp_only():
        p = M('#4b3a5c', .5, metal=.6); cyl(.07, 2.9, (0, 0, 1.45), m=p, seg=16); ball(.27, (0, 0, 3.1), M('#ffd27a', .5, emit=1.6), seg=32); cyl(.15, .1, (0, 0, 3.38), m=p, seg=20); ball(.2, (0, 0, 3.46), Y.SNOW(), (1, 1, .5), seg=16)
    for i in range(12): owned(i + 1, lambda: corner(i))
    for i in range(11):
        (x0, y0), (x1, y1) = ROW[i], ROW[i + 1]; d = V((x1 - x0, y1 - y0)); n = d.normalized(); o = 1.9 if abs(d.x) > 4 else 1.7; a, b = V((x0, y0)) + n * o, V((x1, y1)) - n * o
        if i in (3, 7):   # steps up to the next terrace
            def steps():
                for k in range(11): t = k / 10; x, y = x0 + (x1 - x0) * t + 1.9 * (1 if x0 > 0 else -1) * math.sin(math.pi * t) * 0, y0 + 1.6 + (y1 - y0 - 3.0) * t; ox = x - 2.5 * (1 if x0 > 0 else -1); box((1.5, .5, .22), (ox, y, H_(ox, y) + .1), m=Y.WOOD(), bevel=.05) if whole or k in (0, 1, 9, 10) else None
            owned(i + 1, steps); continue
        if i == 9: a, b = V((-3.2, 18.6)), V((3.2, 18.6))
        owned(i + 1, lambda: planks((a.x, a.y - .7, H_(a.x, a.y - .7)), (b.x, b.y - .7, H_(b.x, b.y - .7)), whole))
    owned(13, lambda: fall(not whole)); r = random.Random(12)
    was = set(bpy.data.objects); Y.pine(3.6, True, 1); base = list(set(bpy.data.objects) - was); bpy.context.view_layer.update()
    for i in range(70):
        x = r.choice((-1, 1)) * r.uniform(13.6, 27); y = r.uniform(2, 21.5); s = r.uniform(.9, 1.7); a = r.random() * 6; z = H_(x, y) - .15; part = min(range(12), key=lambda q: (ROW[q][0] - x) ** 2 + ((ROW[q][1] - y) * 1.6) ** 2) + 1
        for o in base:
            c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = __import__('mathutils').Matrix.Translation((x, y, z)) @ __import__('mathutils').Matrix.Rotation(a, 4, 'Z') @ __import__('mathutils').Matrix.Scale(s, 4) @ o.matrix_world; c['part'] = part
    for o in base: o.hide_render = True


def peaks():
    for i, (x, y, a, b) in enumerate(((-34, 62, 26, 27), (30, 66, 30, 30), (-4, 80, 30, 34), (62, 70, 26, 22), (-70, 70, 28, 22))): lathe([(a, 0), (a * .72, b * .27), (a * .45, b * .55), (a * .2, b * .82), (0, b)], mat('pk%d' % i, '#aab0dc', .95, bump=1, scale=.5, vary=.2), (x, y, -7), 11)


def night(whole):
    set_world((.36, .42, .86) if whole else (.42, .5, .8), .7 if whole else .62)
    sun((math.radians(52), 0, math.radians(36)), 1.5 if whole else .9, (.8, .84, 1), .12); area((0, -11, 17), (0, 12, 3), 16, 1900 if whole else 1300, (.86, .84, 1) if whole else (.7, .8, 1))


if __name__ == '__main__':
    reset(170)
    if BUILD:
        k = int(next((a[5:] for a in ARGS if a.startswith('step=')), '0')); S.LIVE = True; night(True); n = 12
        def edge(s):
            r = random.Random(3 + s)
            for i in range(9): ball(r.uniform(1.6, 2.5), (s * r.uniform(8.6, 13), r.uniform(-1, 3), -2.6 - r.uniform(0, 2)), Y.STONE(), (1, 1, 1.1), (r.random(), r.random(), r.random()), seg=11)
            ball(1, (s * 11.2, 1, -1.5), Y.SNOW(), (5.6, 4.2, 1.55), seg=64); ball(1, (s * 15, 8, -2), Y.SNOW(), (9, 8, 3.6), seg=64)
        edge(-1); edge(1); e, _ = group('br', lambda: Y.rope_bridge(5.6, n, tuple(range(2 * k, n)), .75)); e.location = (0, 0, .05)
        for x, y, s in ((-9.2, 2.6, 1.5), (-11.6, 3.4, 1.9), (9.6, 3.0, 1.6), (12.6, 4, 2.1), (11.2, 6.4, 1.8), (-13.6, 6, 2.2)): t = rot(group('p', lambda: Y.pine(3.4, True, int(x))), x, (x, y, -.2)); t.scale = (s,) * 3
        c = group('f', lambda: Y.campfire(k == 6))[0]; c.location = (7.1, -.8, .02); c.scale = (1.1,) * 3
        if k == 6: point((7.1, -1.6, 1.4), 260, (1, .62, .3), .4)
        l = group('l', Y.lamp)[0]; l.location = (-6.9, -1.0, 0); point((-6.9, -1.9, 1.2), 90, (1, .75, .42), .3)
        for i, (x, y, a, b) in enumerate(((-17, 34, 15, 15), (9, 42, 20, 19), (30, 36, 15, 13))): lathe([(a, 0), (a * .7, b * .3), (a * .42, b * .6), (a * .2, b * .84), (0, b)], mat('pk%d' % i, '#c3c6e4', .95, bump=1, scale=.6, vary=.25), (x, y, -7), 9)
        camera((0, -17.5, 3.6), (0, 0, .3), fov=50, size=(1600, 762)); shoot('build-winter-%d' % k)
    elif FORK:
        S.LIVE = True; night(True); f = lambda x, y: .16 * N.noise(V((x * .5, y * .5, 0))) + .03 * max(0, abs(x) - 9) ** 1.8 + 1.8 * sm(13, 22, y)
        nx = 120; v = [(-26 + 52 * i / nx, -9 + 40 * j / nx, f(-26 + 52 * i / nx, -9 + 40 * j / nx)) for j in range(nx + 1) for i in range(nx + 1)]; mesh('sn', v, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nx) for i in range(nx)], Y.SNOW(), True); st = Y.STONE(); r = random.Random(4)
        lathe([(0, .3), (2.9, .3), (3.1, .2), (3.2, -.3)], st, (0, 1.2, 0), 60); torus(3.0, .16, (0, 1.2, .27), m=Y.SNOW())
        for a in (-46, 0, 46):
            t = math.radians(a); o = V((math.sin(t), math.cos(t), 0)); n = 6
            for i in range(n): p = V((0, 1.2, 0)) + o * (3.9 + i * .84); cyl(.5, .3, (p.x + r.uniform(-.08, .08), p.y, f(p.x, p.y) + .06), (0, 0, r.random()), st, seg=9, bevel=.06)
            p = V((0, 1.2, 0)) + o * (3.3 + 11 * .42 + .9); lathe([(0, .42), (1.35, .42), (1.5, .3), (1.6, -.4)], st, tuple(p), 60); torus(1.4, .12, (p.x, p.y, .38), m=Y.SNOW())
        for i in range(34): x = r.choice((-1, 1)) * r.uniform(8.6, 20) if i < 20 else r.uniform(-18, 18); y = r.uniform(4, 18) if i < 20 else r.uniform(13, 22); e = rot(group('p', lambda: Y.pine(3.4, True, i)), i, (x, y, f(x, y) - .1)); e.scale = (r.uniform(1, 1.7),) * 3
        for x, y in ((-4, 1.6), (4, 1.6)): g = group('l', Y.lamp)[0]; g.location = (x, y, f(x, y)); point((x, y - .8, 1.2), 60, (1, .72, .4), .3)
        camera((0, -9.6, 5.6), (0, 6.0, 1.0), fov=54, size=(1600, 762)); shoot('fork-winter')
    else:
        mountain(not GREY); snowland(not GREY); peaks(); night(not GREY)
        if GREY:
            import eldhorn; eldhorn.DRESS = 'winter'; q = set(bpy.data.objects); g, _ = group('deer', eldhorn.deer); g.location = (.1, 22.0, 6.8); g.scale = (1.42,) * 3
        camera((0, -20.5, 13.6), (0, 13, 6.5), fov=61, size=(1920, 914)); shoot('mountain-' + ('grey' if GREY else 'won'))
        if WON: idpass('mountain-id', lambda: land(own=mat('own', '#ffffff'), lift=.03))
