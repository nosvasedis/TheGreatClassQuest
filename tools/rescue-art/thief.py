"""The Mask Thief. blender -b --factory-startup -P tools/rescue-art/thief.py -- <outdir> [quick] [bare]   (bare = unmasked: a raccoon after all)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from organic import *
BARE = 'bare' in ARGS
FUR, PALE, DARK = '#8d8494', '#fbf0e2', '#3a3142'
LOOT = ['#d6246e', '#7a35c4', '#1597a5', '#f0912b', '#3558c8', '#e8c33c', '#c2347f', '#5b2a9d']


def bell(at, r=.1):
    g = mat('bell', '#f6b22e', .22, 1); ball(r, at, g, seg=32); torus(r * .98, r * .12, at, m=g, seg=40); ball(r * .3, (at[0], at[1] - r * .1, at[2] - r * .95), mat('clap', '#7c4312', .4, .8), seg=16)


def glove(at, aim, side, curl, m):
    """A four-fingered glove: palm at `at`, fingers along `aim`, thumb to `side`."""
    a, s = V(at), V(side).normalized(); f = V(aim).normalized(); n = f.cross(s).normalized(); b = limb((*(a - f * .1), .105), (*(a + f * .06), .125), n=8)
    for i, k in enumerate((-.09, 0, .09)):
        p = a + s * k + f * .1; q = p + f * .13 + s * k * .35; r = q + (f * (1 - curl) + n * curl).normalized() * .12
        b += limb((*p, .058), (*q, .054), (*r, .047), n=12)
    t = a + s * .1; b += limb((*t, .056), (*(t + s * .1 + f * .06), .052), (*(t + s * .12 + f * .15 + n * curl * .05), .045), n=10)
    return body(b, lambda p, n: '#fff3df', .014, 6, m)


def thief():
    lining = mat('lining', '#2a1550', .8, bump=.1, scale=9); gold = mat('gold', '#f3b23a', .25, 1); kid = skin(.5, .15, bump=.12)
    # boots on tiptoe, the front one crossing over
    for x, y, r in ((-.27, -.1, -.35), (.3, -.42, .3)):
        d = V((math.sin(r), -math.cos(r), 0)); o = V((x, y, 0))
        body(limb((*(o + V((0, .06, .62))), .13), (*(o + V((0, .06, .3))), .125), (*(o + d * .02 + V((0, 0, .14))), .15), (*(o + d * .3 + V((0, 0, .1))), .14), (*(o + d * .52 + V((0, 0, .2))), .08), (*(o + d * .56 + V((0, 0, .36))), .045), n=36), lambda p, n: '#5a2a86', .016, 8, skin(.35, 0, .4))
        bell(o + d * .56 + V((0, 0, .44)), .062); torus(.15, .035, o + V((0, .06, .5)), m=gold)
    # waistcoat
    body(limb((0, 0, .62, .36), (0, -.02, .95, .42), (0, -.02, 1.35, .33), (0, 0, 1.62, .22)), lambda p, n: '#ffffff', .02, 8, stripes('#d6246e', '#f4dfc0', 5.2))
    for s in (-1, 1): body(limb((s * .2, -.02, .82, .25), (s * .27, -.12, .6, .25), (s * .29, -.16, .42, .17), n=16), lambda p, n: '#2f7f93' if s > 0 else '#6a31ad', .02, 8, skin(.65, 0, sheen=.6))
    for z in (.85, 1.05, 1.25): ball(.042, (0, -.44 + abs(z - 1) * .12, z), gold, seg=20)

    # the cloak of stolen colours: open in front, folds that grow towards the hem
    def cloak(u, v):
        a = math.radians(38 + 284 * u); t = v; fold = math.sin(a * 11 + 1.2 * math.sin(a * 3)); r = .25 + .98 * t ** .8 + .1 * t * fold
        wind = .28 * t * t * max(0, math.sin(a)); z = 1.74 - 1.52 * t - .05 * math.sin(math.pi * t) + .06 * t * math.sin(a * 5 + 1)
        front = 1 if u < .5 else -1
        return (r * math.sin(a) * 1.02 + wind, -r * math.cos(a) * .86, z)
    sheet(cloak, 360, 90, harlequin(LOOT, 15, 5), 0, 'cloak')
    sheet(lambda u, v: (V(cloak(u, v)) * 1.0 - V((0, 0, 0))) * 1 - V((math.sin(math.radians(38 + 284 * u)), -math.cos(math.radians(38 + 284 * u)), 0)) * .035, 300, 60, lining, 0, 'lining')
    tube([cloak(u, 1) for u in np.linspace(0, 1, 260)], .034, gold)
    for e in (0, 1): tube([cloak(e, v) for v in np.linspace(0, 1, 30)], .032, gold)

    # a ruff of three pleated rings
    for k, (R, z, c) in enumerate(((.56, 1.66, '#fff3df'), (.47, 1.75, '#d6246e'), (.38, 1.83, '#fff3df'))):
        def ruff(u, v, R=R, z=z):
            a = math.tau * u; r = .16 + (R - .16) * v; return (r * math.sin(a), -r * math.cos(a) * .9 - .02, z - .1 * v + .062 * v * math.sin(a * 17 + k))
        sheet(ruff, 360, 14, mat('ruff%d' % k, c, .7, sss=.1), .018); 
    # arms
    sl = mat('sleeve', '#5b2a9d', .7)
    body(limb((.32, -.05, 1.5, .15), (.72, -.32, 1.28, .15), (1.05, -.55, 1.56, .13), n=30), lambda p, n: '#6a31ad', .02, 8, skin(.65, 0, sheen=.6))
    body(limb((-.32, -.05, 1.5, .15), (-.72, -.4, 1.12, .15), (-.92, -.78, 1.18, .13), n=30), lambda p, n: '#6a31ad', .02, 8, skin(.65, 0, sheen=.6))
    for c, d in (((1.08, -.57, 1.6), (.35, -.25, .9)), ((-.93, -.82, 1.19), (-.25, -.95, .15))):
        o = torus(.135, .05, c, m=gold); o.rotation_euler = V(d).to_track_quat('Z', 'Y').to_euler()
    glove((1.16, -.64, 1.76), (.25, -.15, 1), (-1, -.3, .2), .75, kid); glove((-.97, -.97, 1.2), (-.05, -1, .1), (1, 0, .35), .55, kid)
    # a stolen mask on its stick
    cyl(.026, 1.0, (1.28, -.76, 2.0), (.06, .2, 0), gold, seg=20)
    k = face_mask('#ffd35c', kind='o', accent='#1597a5'); k.scale = (.34,) * 3; k.location = (1.42, -.72, 2.5); k.rotation_euler = (.05, .14, .25)
    for s, c in ((-1, '#d6246e'), (0, '#1597a5'), (1, '#7a35c4')):
        p = V((1.42 + s * .12 + .05, -.68, 2.84)); feather(p, (s * .45 + .12, .1, 1), .62, c)
    # the jar where the colours are kept
    jar((-1.0, -1.1, 1.33))
    tail(); head(gold)


def feather(at, aim, L, c):
    a = V(aim).normalized(); s = a.cross(V((0, 1, 0))).normalized()
    def f(u, v):
        t = v; w = .17 * L * math.sin(math.pi * min(1, t * .93 + .05)) ** .7; bend = .22 * t * t
        return V(at) + a * L * t + s * ((u - .5) * 2 * w + bend * L) + V((0, -.03 * abs(u - .5) - .012 * math.sin(u * 60 + t * 30), 0)) - a * .12 * L * abs(u - .5) * 2
    sheet(f, 60, 40, mat('feather', c, .7, vary=.2, scale=14), .008); tube([f(.5, k) - V((0, .012, 0)) for k in np.linspace(0, .97, 12)], .008, mat('quill', '#fff3df', .5))


def jar(at):
    a = V(at); g = bpy.data.materials.new('glass'); g.use_nodes = True; p = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Transmission Weight'].default_value = 1; p.inputs['Roughness'].default_value = .02; p.inputs['IOR'].default_value = 1.12; p.inputs['Base Color'].default_value = (.93, .98, 1, 1)
    o = lathe([(0, 0), (.24, 0), (.31, .06), (.33, .2), (.32, .4), (.24, .53), (.2, .58), (.2, .64)], g, a, 96)
    cork = mat('cork', '#a8703c', .9, bump=.6, scale=14, vary=.3); cyl(.2, .13, a + V((0, 0, .68)), m=cork, bevel=.02); torus(.215, .026, a + V((0, 0, .6)), m=mat('gold', '#f3b23a', .25, 1))
    r = random.Random(5); cs = ['#ff3d8b', '#ffb21f', '#22d3c5', '#8b5cf6', '#3b82f6', '#ff6b3d', '#a3e635']
    for i in range(7): # ribbons of colour going round inside
        w = [(math.cos(k * .55 + i) * (.09 + .15 * abs(math.sin(k * .3 + i))), math.sin(k * .55 + i) * (.09 + .13 * abs(math.sin(k * .3 + i))), .07 + .46 * k / 15) for k in range(16)]
        t = tube(w, .034, mat('swirl', cs[i], .3, emit=1.5), radii=[.25 + math.sin(math.pi * k / 15) for k in range(16)]); t.location = a
    for i in range(16): ball(r.uniform(.012, .03), a + V((r.uniform(-.2, .2), r.uniform(-.2, .2), r.uniform(.06, .5))), mat('dot', cs[i % 7], .3, emit=4), seg=12)
    point(a + V((0, -.1, .3)), 9, (1, .6, .8), .2)


def tail():
    def c(p, n):
        t = math.sin((p.x * 1.1 + p.z * .75) * 9.5); return mix(DARK, '#a79cae', step(-.12, .12, t))
    b = body(limb((.3, .55, .45, .14), (.95, .62, .3, .22), (1.52, .4, .55, .27), (1.72, .3, 1.02, .24), (1.6, .3, 1.38, .1), n=50), c, .022, 6)
    fur(b, 90000, lambda p: .13, lambda p, n: V((.4, 0, .9)) if p.x > 1.4 else V((1, 0, .1)), .55)


def head(gold):
    c0 = V((0, -.06, 2.28))
    # jester's hood: two horns that fall to the sides, each half its own colour
    def hc(p, n): return mix('#7a35c4', '#1597a5', step(-.012, .012, p.x + .03 * math.sin(p.z * 9)))
    H = lump((0, .06, 2.32), .56, (1, .92, 1.02)) + limb((-.22, .06, 2.72, .34), (-.6, .04, 3.05, .24), (-.98, 0, 2.92, .15), (-1.15, -.05, 2.58, .07), n=40) + limb((.22, .06, 2.72, .34), (.62, .04, 3.1, .24), (.98, 0, 3.0, .15), (1.1, -.05, 2.7, .07), n=40)
    hood = body(H, hc, .02, 12, skin(.7, 0, sheen=.7, bump=.1, scale=16)); bell((-1.16, -.06, 2.47), .11); bell((1.11, -.06, 2.6), .11)
    cut = ball(.5, (0, -.42, 2.24), None, (.98, .8, 1.08)); cut.hide_render = True; b = hood.modifiers.new('c', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    rim = [(.47 * math.sin(a), -.41 - .06 * math.cos(2 * a), 2.24 + .52 * math.cos(a)) for a in np.linspace(0, math.tau, 40)[:-1]]; tube(rim, .045, gold, True)
    face(BARE)
    if not BARE:
        k = face_mask('#f6ead8', accent='#d6246e'); k.scale = (.48, .47, .45); k.location = (0, -.42, 2.24); k.rotation_euler = (.04, 0, 0)


def face(bare):
    if not bare: return muzzle(False)
    e, _ = group('face', lambda: muzzle(True)); e.scale = (1.13,) * 3; e.location = V((0, -.3, 2.24)) * -.13 + V((0, .05, 0))


def muzzle(bare):
    def c(p, n):
        x, z = abs(p.x), p.z - 2.24; e = math.hypot((x - .2) / .2, (z - .04 + (x - .2) * .5) / .15); col = FUR
        col = mix(col, PALE, step(1.75, 1.45, e) * (1 if z > -.1 else .5)); col = mix(col, DARK, step(1.12, .95, e))
        col = mix(col, PALE, step(.2, .13, math.hypot(x * .9, z + .17))); col = mix(col, DARK, step(.05, .03, x) * step(.02, .1, z)); return col
    B = lump((0, -.28, 2.26), .43, (1.05, .85, .93)) + limb((0, -.55, 2.13, .19), (0, -.74, 2.08, .115), n=10) + mirror(lump((.27, -.42, 2.1), .19))
    if not bare: B = lump((0, -.22, 2.26), .4, (1.05, .8, .95))   # flat under the mask
    b = body(B, c, .014, 9)
    eye_at = (.17, -.61, 2.3) if bare else (.195, -.6, 2.3)
    if bare:
        fur(b, 120000, lambda p: .075 if abs(p.x) > .3 else .035, lambda p, n: V((p.x * 2.2, .5, -.25 + (p.z - 2.25))), .72, .003)
        ball(.062, (0, -.86, 2.13), mat('nose', '#1c1320', .15, coat=1), (1.25, .8, .85)); tube([(-.15, -.72, 2.03), (-.08, -.8, 1.985), (0, -.825, 2.015), (.09, -.8, 1.98), (.2, -.69, 2.06)], .011, mat('lip', '#3a1c2c', .5))
    for s in (-1, 1): eye((s * eye_at[0], eye_at[1], eye_at[2]), .105 if bare else .125, '#f59a16', (.12 if bare else -.25, -1, -.02 if bare else -.05), size=.8 if bare else 1.0, pupil=.45 if bare else .42)


if __name__ == '__main__':
    reset(200); set_world((.42, .4, .72), .55); thief()
    area((-3.4, -5, 5.2), (0, 0, 1.6), 2.4, 430, (1, .86, .66)); area((4.2, 2.4, 4), (0, 0, 1.6), 2.2, 620, (.62, .6, 1)); area((-3.5, 3, 2.5), (0, 0, 1.6), 2, 380, (1, .45, .75)); area((2.5, -5.5, 1), (0, 0, 1.4), 4, 95, (.8, .8, 1))
    camera((-.35, -9, 2.25), (.12, 0, 1.68), fov=27, size=(1400, 1400)); shoot('thief-bare' if BARE else 'thief')
