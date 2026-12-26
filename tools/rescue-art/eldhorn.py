"""Eldhorn, the great stag who helps the school. blender -b --factory-startup -P tools/rescue-art/eldhorn.py -- <outdir> [quick]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from organic import *
DRESS = next((a for a in sys.argv if a in ('winter', 'summer')), 'carnival')  # what he wears; mountain.py sets it to 'winter'
COAT, DEEP, CREAM = '#a8622f', '#6d3a1f', '#f6e3c4'
# He looks towards -y. The head is turned a little to the class with `face`.


def coat(p, n):
    c = mix(COAT, DEEP, step(2.2, 2.75, p.z) * step(-.2, .3, p.y) * .75)
    c = mix(c, DEEP, step(1.0, .45, p.z) * .85)
    c = mix(c, CREAM, step(-.25, -.8, n.z) * step(1.2, 1.5, p.z) * .9)
    c = mix(c, CREAM, step(-.45, -.8, p.y + (abs(p.x) / .5) ** 2 * .35) * step(1.35, 1.7, p.z) * step(3.6, 3.1, p.z))   # chest
    c = mix(c, CREAM, step(1.35, 1.5, p.y) * step(1.6, 1.9, p.z) * .8)
    for x, y, z, r in SPOTS: c = mix(c, '#ffe9b8', step(r, r * .55, math.sqrt((abs(p.x) - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2)))
    return c


SPOTS = [(.40, .1, 2.42, .085), (.46, .42, 2.36, .075), (.37, .72, 2.44, .085), (.48, .98, 2.28, .075), (.5, .22, 2.16, .07), (.53, .66, 2.14, .075), (.33, 1.1, 2.46, .06), (.33, .38, 2.56, .06), (.47, 1.2, 2.06, .06)]


def leg(x, y, front, lift=0):
    s = 1 if x > 0 else -1
    if front: L = limb((x * .8, y, 1.95, .3), (x, y - .03, 1.5, .2), (x, y - .06 - lift * .5, 1.0 + lift * .35, .135), (x, y - .02 - lift * .2, .5 + lift * .55, .095), (x, y - .06 + lift * .1, .2 + lift * .6, .105), n=44)
    else: L = limb((x * .8, y, 1.95, .4), (x, y - .06, 1.5, .27), (x, y + .16, 1.02, .145), (x, y + .13, .55, .1), (x, y + .03, .2, .105), n=44)
    h = V((x, y - .1 + lift * .12, .1 + lift * .6)) if front else V((x, y - .01, .1))
    for k in (-1, 1): body(limb((*(h + V((k * .052, .03, .1))), .075), (*(h + V((k * .058, -.06, .0))), .085), n=10), lambda p, n: '#3a2430', .014, 4, skin(.25, 0, .5))
    return L


def deer():
    B = limb((0, 1.25, 2.12, .5), (0, .75, 2.12, .54), (0, .1, 2.08, .56), (0, -.42, 2.14, .55), n=30) + limb((0, -.4, 2.3, .5), (0, -.72, 2.85, .37), (0, -.98, 3.42, .3), n=30)
    B += leg(.3, -.42, True) + leg(-.3, -.42, True, .55) + leg(.31, 1.25, False) + leg(-.31, 1.12, False) + limb((0, 1.68, 2.3, .13), (0, 1.88, 2.2, .1), (0, 1.94, 2.02, .04), n=12)
    b = body(B, coat, .026, 12)
    def L(p):
        k = .05 if p.z < 1.1 else .085
        if p.z < .3: k = .02
        chest = step(-.35, -.85, p.y) * step(1.55, 2.5, p.z) * (1 + .5 * noise.noise(p * 5)) * step(3.5, 3.0, p.z)
        return k + .24 * chest + (.12 if p.y > 1.72 else 0)
    fur(b, 330000, L, lambda p, n: V((0, .75, -.45)) if p.z > 1.6 and p.y > -.4 else V((0, .12, -1)), .72, .0052)
    head, _ = group('head', face); head.location = (0, -1.05, 3.66); head.rotation_euler = (.05, -.05, -.42); head.scale = (1.16,) * 3
    {'carnival': ruff, 'winter': scarf, 'summer': garland}[DRESS]()


def face():
    """Built round its own middle, looking to -y."""
    def c(p, n):
        x = abs(p.x); k = mix(COAT, DEEP, step(.25, .5, p.z) * step(.3, .1, x) * .7)
        k = mix(k, CREAM, step(-.2, -.32, p.z + .14 * step(-.55, -.95, p.y)) * .95)
        k = mix(k, CREAM, step(-.78, -1.0, p.y) * .8); k = mix(k, CREAM, step(.255, .19, math.hypot((x - .29) * .95, p.z - .13)) * step(.0, -.2, p.y) * .55)
        D = abs(p.x) / .11 + abs(p.z - .36) / .19
        return mix(k, '#ffe9b8', step(1.12, .92, D) * step(0, -.2, p.y))
    B = lump((0, 0, .06), .47, (.98, .95, .95)) + limb((0, -.3, -.04, .33), (0, -.62, -.13, .235), (0, -.9, -.16, .2), n=16) + mirror(lump((.25, -.22, -.1), .2)) + limb((0, .1, -.1, .36), (0, .25, -.35, .3), n=8)
    b = body(B, c, .018, 9)
    fur(b, 120000, lambda p: .032 if p.y < -.45 else .055 if p.y < 0 else .09, lambda p, n: V((p.x * .6, 1, -.25)), .8, .0036)
    ball(.12, (0, -1.07, -.08), mat('nose', '#2c1a24', .12, coat=1), (1.25, .75, .85))
    tube([(-.2, -.88, -.25), (-.1, -1.0, -.285), (0, -1.04, -.255), (.1, -1.0, -.285), (.2, -.88, -.25)], .012, mat('lip', '#5a2c26', .5))
    for s in (-1, 1):
        eye((s * .28, -.345, .13), .152, '#c06a16', (s * .4 - .05, -1, .02), size=1.08, pupil=.58)
        # a calm upper lid and lashes
        tube([(s * .135, -.47, .22), (s * .22, -.5, .318), (s * .34, -.455, .318), (s * .455, -.31, .19)], .026, mat('lid', DEEP, .6), radii=[.4, 1, 1, .5])
        # ears
        def ear(u, v, s=s):
            w = .19 * math.sin(math.pi * min(1, .1 + v * .9)) ** .8; k = (u - .5) * 2; return V((s * (.36 + .62 * v), .08 + .1 * k * k - .14 * (1 - k * k) * math.sin(math.pi * v) * -1, .24 + .12 * v + k * w + .05 * v * v))
        o = sheet(ear, 40, 40, skin(.6, .2), .05, 'ear'); paint(o, lambda p, n: '#f3b9a0'); 
        q = sheet(lambda u, v: V(ear(u, v)) + V((0, .045, 0)), 40, 40, skin(.6, 0), .03, 'earback'); paint(q, lambda p, n: COAT)
        fur(q, 16000, lambda p: .07, lambda p, n: V((s, 0, .1)), .7, .004, 3)
        antler(s)


TIPS = []


def antler(s):
    """Amber that glows towards the tips."""
    m = bpy.data.materials.new('antler'); m.use_nodes = True; nt = m.node_tree; N, Lk = nt.nodes.new, nt.links.new; p = next(k for k in nt.nodes if k.type == 'BSDF_PRINCIPLED')
    t = N('ShaderNodeTexCoord'); x = N('ShaderNodeSeparateXYZ'); Lk(t.outputs['Object'], x.inputs[0]); mr = N('ShaderNodeMapRange'); Lk(x.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = .4; mr.inputs[2].default_value = 2.2
    r = N('ShaderNodeValToRGB'); Lk(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (*hexc('#7a4522'), 1); e[1].color = (*hexc('#ffd676'), 1); q = e.new(.45); q.color = (*hexc('#d98a2b'), 1)
    Lk(r.outputs[0], p.inputs['Base Color']); Lk(r.outputs[0], p.inputs['Emission Color']); em = N('ShaderNodeMath'); em.operation = 'MULTIPLY'; Lk(mr.outputs[0], em.inputs[0]); em.inputs[1].default_value = .55; Lk(em.outputs[0], p.inputs['Emission Strength'])
    p.inputs['Roughness'].default_value = .32; p.inputs['Coat Weight'].default_value = .5; nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 16; b = N('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .03; Lk(nz.outputs[0], b.inputs['Height']); Lk(b.outputs[0], p.inputs['Normal'])
    beam = [(.17, .05, .42), (.42, .18, .82), (.95, .26, 1.12), (1.3, .16, 1.6), (1.18, -.04, 2.15)]; J = spline(beam, 60)
    def branch(pts, r0, r1=.012):
        q = spline(pts, 18); tube([(s * a, b, c) for a, b, c in q], r0, m, radii=[(1 + (r1 / r0 - 1) * (i / 17) ** 1.15) for i in range(18)]); TIPS.append((s * q[-1][0], q[-1][1], q[-1][2])); ball(r1 * 1.05, (s * q[-1][0], q[-1][1], q[-1][2]), mat('tip', '#ffcf5e', .3, emit=1.1), seg=16)
    branch(beam, .108, .016); torus(.105, .035, (s * .175, .05, .47), (0, s * .35, 0), m)
    at = lambda t: tuple(J[int(t * 59)])
    for t, d, r in ((.1, ((.06, -.3, .2), (.02, -.52, .52)), .07), (.42, ((-.1, -.22, .36), (-.22, -.28, .9)), .07), (.56, ((.34, .02, .16), (.7, -.1, .62)), .068), (.76, ((.22, -.02, .2), (.5, -.14, .62)), .055), (.8, ((-.18, -.1, .22), (-.36, -.16, .62)), .052)):
        a = V(at(t)); branch([a, a + V(d[0]), a + V(d[1])], r)
    # little things that hang from the antlers: carnival lanterns, snow stars, flowers
    for t, c, L in ((.46, '#ff4f8b', .24), (.66, '#22c7b8', .3)):
        a = V(at(t)); hang = a + V((0, 0, -L - .1)); at_ = (s * hang.x, hang.y, hang.z)
        if DRESS == 'carnival': lantern(at_, c if s > 0 else {'#ff4f8b': '#8b5cf6', '#22c7b8': '#ff9d2e'}[c], L)
        elif DRESS == 'winter': snow_star(at_, L)
        else: flower(V((s * a.x, a.y - .08, a.z)), V((.3 * s, -1, .15)), '#ff6fa3' if t < .5 else '#fff3e0', .15)


def snow_star(at, L, r=.15):
    a = V(at); m = mat('snowstar', '#dff3ff', .15, emit=.9); tube([a, a + V((0, 0, r + L))], .007, mat('silver', '#dfe8f5', .25, 1)); ball(.035, a, m)
    for k in range(6):
        d = V((math.sin(k * math.pi / 3), 0, math.cos(k * math.pi / 3))); tube([a, a + d * r], .016, m); ball(.026, a + d * r, m)
        for q in (-1, 1): e = V((math.sin(k * math.pi / 3 + q * .8), 0, math.cos(k * math.pi / 3 + q * .8))); tube([a + d * r * .55, a + d * r * .55 + e * r * .3], .012, m)


def flower(at, facing, col, r=.13):
    """Five soft petals and a golden heart, looking where `facing` points."""
    n = V(facing).normalized(); a = V((0, 0, 1)).cross(n).normalized(); b = n.cross(a); c = V(at)
    for k in range(5):
        w = math.tau * k / 5; d = a * math.cos(w) + b * math.sin(w); o = ball(r * .52, c + d * r * .62, mat('petal' + col, col, .55, sss=.2), (1, 1, .34), seg=20); o.rotation_euler = (n + d * .35).to_track_quat('Z', 'Y').to_euler()
    ball(r * .3, c + n * r * .16, mat('heart', '#ffc83d', .5), seg=16)


def neck():
    ax = V((0, -.5, .86)).normalized(); sx = V((1, 0, 0)); return ax, V((0, -.72, 2.98)), sx, ax.cross(sx)


def scarf():
    """A long woollen scarf in fat stripes, for the snow."""
    ax, c, sx, sy = neck(); cols = [mat('wool0', '#d8303f', .95, sss=.12), mat('wool1', '#fff1dc', .95, sss=.12)]
    ring = lambda u, R, h: c + sx * R * math.sin(math.tau * u) + sy * R * math.cos(math.tau * u) + ax * (h + .05 * math.sin(math.tau * u * 2))
    for R, h, n in ((.53, -.06, 22), (.49, .16, 20)):
        for k in range(n): tube([ring((k + t / 6) / n, R, h) for t in range(7)], .15, cols[k % 2])
    knot = c + V((.2, -.72, -.2)); ball(.2, knot, cols[0], (1, .8, .95))
    for dx, L in ((-.1, 1.0), (.2, .78)):
        for k in range(7):
            a, b = (knot + V((dx * t, -.08 + .05 * math.sin(t * 3), -L * t)) for t in (k / 7, (k + 1.02) / 7)); o = tube([a, b], .125, cols[k % 2])
        for q in range(-2, 3): e = knot + V((dx + q * .045, -.05, -L)); tube([e, e + V((q * .01, 0, -.15))], .017, cols[0])


def garland():
    """Summer: a thick wreath of flowers and leaves."""
    ax, c, sx, sy = neck(); r = random.Random(5); green = mat('leaf', '#4fa84f', .6, sss=.1)
    tube([c + sx * .56 * math.sin(math.tau * i / 60) + sy * .56 * math.cos(math.tau * i / 60) for i in range(60)], .07, green, True)
    for k in range(44):
        w = math.tau * k / 44; out = sx * math.sin(w) + sy * math.cos(w); h = (-.13, .02, .13)[k % 3]; at = c + out * (.62 + .05 * (k % 2)) + ax * h
        flower(at + out * .05, out + ax * h * 2.2 + V((0, -.2, 0)), ('#ff6fa3', '#fff3e0', '#ffb03a', '#f0506e', '#b79bff')[r.randrange(5)], r.uniform(.13, .17))
        if k % 2: o = ball(.12, c + out * .66 - ax * .2 + sx * .04, green, (.45, 1, .16), seg=16); o.rotation_euler = (out - ax * .8).to_track_quat('Y', 'Z').to_euler()


def lantern(at, c, L=.2, r=.12):
    a = V(at); g = mat('lgold', '#f3b23a', .25, 1); tube([a + V((0, 0, r)), a + V((0, 0, r + L * .5)), a + V((0, 0, r + L))], .008, g)
    ball(r, a, mat('paper', c, .6, emit=1.1, sss=.2), (1, 1, .92), seg=32); 
    for z in (-1, 1): cyl(r * .42, r * .22, a + V((0, 0, z * r * .92)), m=g, seg=24, bevel=.006)
    for i in range(8): o = torus(r * 1.0, r * .035, a, (math.pi / 2, 0, i * math.pi / 8), g, 48); o.scale = (1, .92, 1)


def ruff():
    """The carnival collar, tied round the neck, with one bell."""
    ax = V((0, -.5, .86)).normalized(); c = V((0, -.72, 2.98)); sx = V((1, 0, 0)); sy = ax.cross(sx)
    for k, (R, d, col) in enumerate(((.86, -.12, '#7a35c4'), (.74, -.03, '#f0a62b'), (.62, .06, '#d6246e'))):
        def f(u, v, R=R, d=d):
            a = math.tau * u; r = .36 + (R - .36) * v; return c + sx * r * math.sin(a) + sy * r * math.cos(a) + ax * (d - .16 * v + .075 * v * math.sin(a * 15 + k * 2))
        sheet(f, 330, 16, mat('col%d' % k, col, .65, sss=.1), .022)
        tube([V(f(i / 300, 1)) for i in range(300)], .014, mat('hem', '#ffd77a', .3, 1), True)
    torus(.375, .055, c + ax * .06, V(ax).to_track_quat('Z', 'Y').to_euler(), mat('band', '#f3b23a', .25, 1))
    b = c + V((0, -.62, -.28)); ball(.12, b, mat('bell', '#f6b22e', .2, 1)); o = torus(.12, .015, b, m=mat('bell2', '#f6b22e', .2, 1)); ball(.035, b + V((0, -.03, -.115)), mat('clap', '#7c4312', .4, .8))


if __name__ == '__main__':
    reset(200); set_world((.42, .4, .72), .6); deer()
    area((-3.6, -6, 6.5), (0, -.3, 2.6), 3, 620, (1, .88, .68)); area((4.6, 3, 5.5), (0, 0, 2.6), 2.6, 900, (.62, .6, 1)); area((-4.5, 3.4, 3.5), (0, 0, 2.6), 2.4, 600, (1, .5, .75)); area((3.5, -6.5, 1.4), (0, -.4, 2.2), 5, 170, (.85, .82, 1))
    camera((-6.4, -11.2, 3.1), (.0, -.1, 3.05), fov=30.5, size=(1400, 1600)); shoot('eldhorn' + ('' if DRESS == 'carnival' else '-' + DRESS))
