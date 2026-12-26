"""The twelve carnival guests of "Ask to discover". Each shows exactly what features/rescue/guests.mjs says.
blender -b --factory-startup -P tools/rescue-art/guests.py -- <outdir> [quick] [only=rabbit,owl]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from organic import *
# id: colour, dark tone, pale tone, iris, traits
G = dict(rabbit=('#f8f2ee', '#e9b8bd', '#ffffff', '#c2578a', 'ears hat balloon'), owl=('#a5683c', '#6e3f22', '#f0d2a4', '#f0a01c', 'wings glasses lollipop'),
    frog=('#5fbb4a', '#2f7f35', '#d8f0a2', '#e0a01c', 'crown spots drum'), fox=('#ee7a26', '#4a2a22', '#fff1df', '#5a9a3a', 'scarf flower hat'),
    bear=('#96582f', '#5f331a', '#e3b888', '#5a3216', 'hat drum scarf'), cat=('#9a9caa', '#666878', '#f2f1f4', '#58a84a', 'glasses balloon scarf'),
    goat=('#f4efe6', '#c9b9a6', '#ffffff', '#c98a24', 'horns glasses flower'), parrot=('#35ac50', '#1c7540', '#ffe27a', '#2f2a44', 'wings hat drum'),
    ladybird=('#e0342c', '#2b2430', '#f6d3b4', '#4a2a60', 'wings spots crown'), donkey=('#a3a3ae', '#6f6f7d', '#eceaee', '#5a3a2a', 'ears flower spots'),
    bull=('#8f5434', '#5a2f1c', '#efc9a6', '#3a2018', 'horns balloon crown'), mouse=('#b3b2bd', '#e6a5b2', '#efeef4', '#2f2a3a', 'scarf lollipop crown'))
SUIT = dict(rabbit='#2f8fa8', owl='#7a3fd0', frog='#d6246e', fox='#3558c8', bear='#1597a5', cat='#c2347f', goat='#7a35c4', parrot='#d6428e', ladybird='#3f55b8', donkey='#d6246e', bull='#3558c8', mouse='#7a3fd0')
ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)

SPOT = dict(frog='#1c5a2a', donkey='#3f3d4d')  # bold enough to be seen from the back row


def guest(k):
    C, D, P, I, tr = G[k]; tr = tr.split(); fuzzy = k not in ('frog', 'ladybird'); bird = k in ('owl', 'parrot'); long = {'goat': 1, 'donkey': 1.25, 'bull': 1.05, 'fox': .9}.get(k, 0)
    gold = mat('gold', '#f3b23a', .25, 1); vio = mat('vio', '#6b38c9', .6)
    hz = 1.62  # head centre
    def coat(p, n):
        c = C
        if 'spots' in tr and k != 'ladybird':
            for a, b, q in ((-.4, 1.86, .13), (.4, 1.84, .14), (-.47, 1.52, .12), (.27, 2.03, .1), (.47, 1.52, .11), (-.16, 2.04, .1), (0, 1.86, .085)):
                if p.y < .25: c = mix(c, SPOT[k], step(1.12, .94, math.hypot(p.x - a, p.z - b) / q))
        return c
    def hc(p, n):
        x, z = abs(p.x), p.z - hz; c = coat(p, n)
        if k == 'ladybird': return mix(D if p.y < .25 and any(math.hypot(p.x - a, z - b) < q for a, b, q in ((-.46, .2, .1), (.47, .16, .11), (-.17, .45, .09), (.24, .44, .08), (-.5, -.12, .08), (.52, -.16, .08))) else C, P, step(1.05, .97, math.hypot(x / .42, (z + .04) / .38)) * (p.y < 0))
        if k == 'owl': c = mix(c, P, step(1.08, .96, math.hypot((x - .21) / .24, (z - .05) / .27)) * (p.y < 0)); return mix(c, D, step(.3, .42, z) * .5)
        if k == 'parrot': return mix(mix(c, P, step(1.1, .95, math.hypot((x - .21) / .2, (z - .04) / .21)) * (p.y < 0)), '#2b72c4', step(.24, .36, z))
        if k == 'fox': return mix(c, P, step(.03, -.06, z - x * .38 + .06) * (p.y < .1))
        if k == 'frog': return mix(c, P, step(-.1, -.2, z))
        return mix(c, P, step(1.1, .86, math.hypot(x / .27, (z + .2) / .19)) * step(-.3, -.4, p.y))
    # ── body in a little carnival suit, with a belly of its own colour
    s = SUIT[k]
    B = limb((0, 0, .42, .4), (0, 0, .75, .4), (0, 0, 1.08, .29), n=18)
    body(B, lambda p, n: '#ffffff', .022, 8, stripes(s, mix_hex(s, '#ffffff', .72), 4.6))
    for z in (.62, .84, 1.04): ball(.042, (0, -.405 + abs(z - .7) * .2, z), gold, seg=20)
    for q in (-1, 1):
        body(limb((q * .2, 0, .3, .17), (q * .22, -.05, .1, .15), (q * .23, -.2, .08, .13), n=14), lambda p, n: D if k != 'rabbit' and k != 'mouse' else P, .02, 6)
    hold = next((t for t in tr if t in ('balloon', 'drum', 'flower', 'lollipop')), None)
    arm = lambda pts: body(limb(*pts), lambda p, n: mix(s, coat(p, n) if k != 'ladybird' else D, step(.02, -.02, ((p - V(pts[0][:3])).length) * -1 + .34)), .02, 6)
    R_hand = V((.62, -.36, 1.02)) if hold in ('balloon', 'flower', 'lollipop') else V((.36, -.52, .86)) if hold == 'drum' else V((.66, -.12, .72))
    arm([(.27, 0, 1.0, .12), (.52, -.12, .84, .115), (*R_hand, .125)])
    L_hand = V((-.36, -.52, .86)) if hold == 'drum' else V((-.6, -.24, .62)); arm([(-.27, 0, 1.0, .12), (-.5, -.1, .82, .115), (*L_hand, .125)])
    if 'wings' in tr:
        for q in (-1, 1):
            def wing(u, v, q=q, r=0):
                a = v; w = math.sin(math.pi * min(1, a * .9 + .1)) ** .7
                if k == 'ladybird': return (q * (.1 + .75 * u * w + .16 * a), .3 + .22 * math.sin(math.pi * u), 1.25 - 1.05 * a)
                return (q * (.24 + a * .82 * (.55 + .45 * u)), .22 + .1 * u, 1.12 + .62 * a - u * (.75 * w + .1 * abs(math.sin(a * 11))))
            for lay, (cc, off) in enumerate(((D if k != 'ladybird' else C, .03), (C, 0), (P if k != 'ladybird' else C, -.03))):
                if k == 'ladybird' and lay != 1: continue
                f = lambda u, v, off=off, lay=lay: V(wing(u * (1 - .26 * lay), v)) + V((0, off, .0))
                sheet(f, 40, 60, mat('wing', '#2f78cc' if k == 'parrot' and lay == 0 else cc, .45, coat=.5 if k == 'ladybird' else 0, vary=.12, scale=9), .03)
            if k == 'ladybird':
                for u, v, r in ((.7, .3, .09), (.45, .62, .1), (.85, .62, .07)): ball(r, V(wing(u, v)) - V((0, .035, 0)), mat('dot', '#221a26', .3), (1, .25, 1), seg=24)
    # ── head
    H = lump((0, 0, hz), .56, (1.06, .94, .94))
    if long: H += limb((0, -.32, hz - .1, .31), (0, -.42 - .24 * long, hz - .19, .23 if k == 'fox' else .27), n=12) if k != 'fox' else limb((0, -.4, hz - .1, .27), (0, -.82, hz - .19, .1), n=14)
    elif k in ('bear', 'cat', 'mouse', 'rabbit'): H += lump((0, -.44, hz - .18), .22, (1.15, .9, .8))
    if k == 'frog': H += lump((0, -.08, hz - .1), .56, (1.18, .9, .7)) + mirror(lump((.31, -.18, hz + .42), .22))
    if k in ('cat', 'fox', 'bear', 'mouse', 'rabbit'): H += mirror(lump((.24, -.3, hz - .15), .2))
    ears = []
    if k in ('rabbit', 'donkey'):
        up = 1.05 if k == 'rabbit' else .8
        for q in (-1, 1): e = limb((q * .24, .04, hz + .4, .13), (q * .32, .06, hz + .4 + up * .5, .155), (q * (.44 if k == 'rabbit' else .5), .0, hz + .4 + up, .05), n=26); ears += [(p, r, (1, .55, 1)) for p, r, _ in e]
    if k in ('cat', 'fox'):
        for q in (-1, 1): ears += [(p, r, (1, .6, 1)) for p, r, _ in limb((q * .33, .02, hz + .36, .2), (q * .43, .02, hz + .6, .11), (q * .48, .02, hz + .78, .02), n=20)]
    if k in ('bear', 'mouse'): ears = mirror(lump((.44, .06, hz + .42) if k == 'bear' else (.5, .08, hz + .4), .19 if k == 'bear' else .3, (1, .45, 1)))
    if k in ('goat', 'bull'):
        for q in (-1, 1): ears += [(p, r, (1, 1, .6)) for p, r, _ in limb((q * .5, .02, hz + .14, .13), (q * .82, -.02, hz + .02, .05), n=16)]
    if k == 'owl':
        for q in (-1, 1): ears += limb((q * .3, 0, hz + .4, .15), (q * .5, 0, hz + .74, .02), n=16)
    def full(p, n):
        if ears and p.z > hz + .3 and k in ('rabbit', 'donkey', 'cat', 'fox', 'bear', 'mouse', 'owl'):
            for e, r, sc in ears:
                pass
            inner = p.y < .02 and n.y < -.72 and p.z > hz + .44
            if k in ('rabbit', 'mouse', 'bear', 'cat', 'fox') and inner: return mix(hc(p, n), '#f0a5b4' if k != 'bear' else P, .85)
            if k == 'donkey': return mix(hc(p, n), D, step(hz + .8, hz + 1.1, p.z))
        return hc(p, n)
    h = body(H + ears, full, .016, 9, None if fuzzy else skin(.35, .1, .5))
    if fuzzy and not bird: fur(h, 90000, lambda p: .05 if p.y > -.42 else .02, lambda p, n: V((p.x * 1.6, .7, (p.z - hz) * .9 - .2)), .72, .0032)
    if bird: fur(h, 60000, lambda p: .075 if p.y > -.4 else .045, lambda p, n: V((p.x * 1.4, .8, (p.z - hz) - .3)), .78, .008)
    # ── faces
    nose = mat('nose', '#2a1822', .15, coat=1); lip = mat('lip', '#4a2230', .5)
    def smile(y, z, w=.13):
        tube([(-w, y + .05, z + .035), (-w * .5, y, z - .012), (0, y - .012, z + .012), (w * .5, y, z - .012), (w, y + .05, z + .035)], .013, lip)
    if k == 'frog':
        for q in (-1, 1): eye((q * .31, -.27, hz + .45), .17, I, (.05 * q, -1, -.05), size=.85, pupil=.5); ball(.02, (q * .07, -.6, hz + .02), nose, seg=12)
        tube([(.42 * math.sin(a), -.6 + .28 * abs(a / 1.1) ** 2.2, hz - .16 + .1 * abs(a) ** 2) for a in np.linspace(-1, 1, 24)], .016, lip)
    else:
        ex, ey, ez = (.21, -.49, hz + .06) if k not in ('goat', 'donkey', 'bull') else (.27, -.42, hz + .12); r = .155 if bird else .125
        for q in (-1, 1):
            eye((q * ex, ey + (.02 if not bird else .0), ez), r, I, (q * .08, -1, -.03), size=.9, pupil=.52)
        if bird: # beak
            m = mat('beak', '#f2a63a' if k == 'owl' else '#f3c53d', .35, coat=.4); body(limb((0, -.5, hz - .06, .12), (0, -.68, hz - .13, .085), (0, -.7, hz - .25, .02), n=16), lambda p, n: '#f2a63a' if k == 'owl' else '#e8b43a', .012, 5, m)
        elif k == 'ladybird':
            ball(.05, (0, -.55, hz - .08), mat('n', '#e88a8a', .4), (1.2, .7, .8)); smile(-.52, hz - .2)
            for q in (-1, 1): tube([(q * .16, -.05, hz + .5), (q * .24, -.1, hz + .78), (q * .4, -.14, hz + .92)], .022, nose); ball(.065, (q * .42, -.15, hz + .94), nose, seg=20)
        elif k in ('goat', 'donkey', 'bull'):
            f = -.42 - .24 * long - .25
            for q in (-1, 1): ball(.042, (q * .1, f + .015, hz - .12), nose, (1, .6, 1.2), seg=16)
            smile(f + .02, hz - .28, .12)
            if k == 'goat': body(limb((0, -.62, hz - .42, .09), (0, -.66, hz - .62, .06), (.03, -.7, hz - .78, .01), n=14), lambda p, n: '#ffffff', .012, 5)
            if k == 'bull': torus(.1, .02, (0, f + .0, hz - .23), (math.pi / 2, 0, 0), gold, 40)
            if k == 'donkey':
                for i in range(7): tube([(0, -.32 + i * .1, hz + .48), (.03 * (-1) ** i, -.36 + i * .1, hz + .66), (.08 * (-1) ** i, -.44 + i * .1, hz + .76)], .06, mat('mane', D, .8), radii=[1, .7, .1])
        else:
            ny, nz = {'fox': (-.92, hz - .17), 'bear': (-.64, hz - .11), 'cat': (-.63, hz - .13), 'mouse': (-.64, hz - .13), 'rabbit': (-.63, hz - .13)}[k]
            ball(.062 if k != 'bear' else .085, (0, ny, nz), nose if k in ('fox', 'bear') else mat('nose2', '#e2788f', .3, coat=.6), (1.25, .8, .85), seg=24)
            smile(ny + (.13 if k == 'fox' else .02), nz - .1, .1)
            if k in ('cat', 'mouse', 'rabbit'):
                w = mat('wh', '#fff8f0', .5)
                for q in (-1, 1):
                    for j in (-1, 0, 1): tube([(q * .2, -.6, hz - .17 + j * .03), (q * .52, -.62, hz - .16 + j * .09)], .006, w, radii=[1, .3])
            if k in ('rabbit', 'mouse'): box((.09, .03, .1), (0, ny + .05, nz - .15), m=mat('tooth', '#fffaf0', .3), bevel=.02)
    if 'horns' in tr:
        hm = mat('horn', '#efe0c0', .45, bump=.3, scale=8, vary=.15)
        for q in (-1, 1):
            pts = [(q * .2, .02, hz + .46), (q * .3, .1, hz + .76), (q * .5, .26, hz + .9), (q * .66, .3, hz + .72)] if k == 'goat' else [(q * .36, 0, hz + .36), (q * .68, -.02, hz + .46), (q * .86, -.06, hz + .74), (q * .76, -.08, hz + .96)]
            tube([tuple(x) for x in spline(pts, 22)], .105, hm, radii=list(np.linspace(1, .12, 22)))
    # ── things
    if 'hat' in tr:
        t = {'rabbit': (0, -.06, hz + .5), 'parrot': (0, 0, hz + .47)}.get(k, (.0, -.02, hz + .47)); e, _ = group('hat', lambda: (lathe([(0, 0), (.46, 0), (.47, .03), (.31, .05), (.29, .1), (.31, .5), (.29, .54), (0, .55)], vio, seg=64), lathe([(.305, .07), (.318, .09), (.32, .19), (.305, .2)], gold, seg=64), feather((.24, -.12, .16), (.5, .1, 1), .5, '#22b8c5')))
        e.location = t; e.scale = (.86,) * 3 if k == 'rabbit' else (1, 1, 1); e.rotation_euler = (-.06, .12, 0)
    if 'crown' in tr:
        z0 = hz + (.55 if k == 'frog' else .47); n = 7
        def cr(u, v): a = math.tau * u; f = abs((u * n) % 1 - .5) * 2; return ((.27 + .05 * v) * math.sin(a), -(.27 + .05 * v) * math.cos(a) - .02, z0 + v * (.16 + .2 * f))
        sheet(cr, n * 24, 8, gold, .025); torus(.275, .03, (0, -.02, z0 + .01), m=gold)
        for i in range(n): a = math.tau * i / n; ball(.04, (.325 * math.sin(a), -.325 * math.cos(a) - .02, z0 + .385), mat('j', ('#d63f9a', '#2fb7c4', '#8b5cf6')[i % 3], .15, coat=1), seg=20); ball(.035, (.29 * math.sin(a + .45), -.29 * math.cos(a + .45) - .02, z0 + .09), mat('j', '#8b5cf6', .15, coat=1), seg=16)
    if 'glasses' in tr:
        y = -.72 if bird else -.665 if k == 'cat' else -.6; x0, zc, R = (.215, hz + .06, .2) if k != 'goat' else (.27, hz + .12, .19); fr = mat('fr', '#8b2fc9', .25, coat=1)
        for q in (-1, 1): torus(R, .032, (q * x0, y, zc), (math.pi / 2, 0, 0), fr, 64); tube([(q * (x0 + R), y, zc + .04), (q * .57, y + .3, zc + .07), (q * .57, y + .7, zc + .05)], .022, fr)
        tube([(-x0 + R - .01, y - .0, zc + .04), (0, y - .03, zc + .08), (x0 - R + .01, y, zc + .04)], .026, fr)
    if 'scarf' in tr:
        sm = stripes('#17a2ae', '#ffe9b0', 6, axis=0); sm2 = stripes('#17a2ae', '#ffe9b0', 6, axis=2)
        for i, (R, z) in enumerate(((.37, 1.17), (.35, 1.27))): torus(R, .085, (0, -.02, z), (.06, .04, 0), sm, 96)
        sheet(lambda u, v: (-.2 + (u - .5) * .22 + .05 * math.sin(v * 3), -.44 - .05 * math.sin(v * 5) - .03 * math.sin(u * 9), 1.17 - .55 * v), 16, 30, sm2, .05)
    if hold == 'balloon':
        c = '#ff5da8' if k == 'cat' else '#4a8df0' if k == 'rabbit' else '#ffc93c'; b = R_hand + V((.2, .1, 1.42)); bm = mat('ball', c, .12, coat=1, sss=.2); body(lump(tuple(b), .36, (1, 1, 1.12)) + limb((*(b - V((0, 0, .34))), .16), (*(b - V((0, 0, .45))), .04), n=8), lambda p, n: c, .02, 8, bm)
        tube([tuple(R_hand + V((0, -.02, .05))), tuple(R_hand + V((.02, 0, .4))), tuple(R_hand + V((.16, .06, .7))), tuple(b - V((0, 0, .46)))], .01, mat('st', '#fff3df', .6))
    if hold == 'lollipop':
        a = R_hand + V((.03, -.08, .62)); cyl(.024, .85, tuple(R_hand + V((.01, -.07, .2))), m=mat('stick', '#fff3df', .5), seg=16)
        cyl(.25, .1, tuple(a), (math.pi / 2, 0, 0), mat('lol', '#ff8fc4', .15, coat=1), seg=64, bevel=.03); tube([(a.x + (.02 + .21 * t) * math.cos(t * 17), a.y - .055, a.z + (.02 + .21 * t) * math.sin(t * 17)) for t in np.linspace(0, 1, 90)], .024, mat('sw', '#ffffff', .15, coat=1))
    if hold == 'flower':
        a = R_hand + V((.02, -.1, .5)); tube([tuple(R_hand - V((0, .08, .25))), tuple(R_hand + V((.02, -.1, .15))), tuple(a)], .022, mat('stem', '#4a9a4a', .6))
        for i in range(8): t = math.tau * i / 8; ball(.12, (a.x + .17 * math.cos(t), a.y - .02, a.z + .17 * math.sin(t)), mat('pet', '#ffc6e2' if k != 'donkey' else '#ffe06a', .6, sss=.2), (1.25, .35, .8), (0, -t, 0), seg=24)
        ball(.105, (a.x, a.y - .06, a.z), mat('mid', '#f3a51f' if k != 'donkey' else '#b0601c', .8, bump=.8, scale=22), (1, .6, 1), seg=24)
    if hold == 'drum':
        c = V((0, -.6, .6)); cyl(.34, .36, tuple(c), m=mat('dr', '#3558c8', .4), seg=64); 
        for z in (-.18, .18): torus(.345, .032, (c.x, c.y, c.z + z), m=gold, seg=64)
        cyl(.33, .02, (c.x, c.y, c.z + .19), m=mat('skin2', '#fff1d8', .7), seg=64); tube([(.35 * math.sin(math.tau * i / 16), c.y - .35 * math.cos(math.tau * i / 16), c.z + (.15 if i % 2 else -.15)) for i in range(16)], .012, mat('cord', '#fff3df', .6), True)
        for q, p in ((-1, L_hand), (1, R_hand)): tube([tuple(p + V((q * .12, -.02, .12))), tuple(V((q * .1, -.66, .86)))], .022, mat('st', '#c98a4a', .6)); ball(.05, (q * .1, -.66, .87), mat('st2', '#fff3df', .5), seg=16)


def mix_hex(a, b, t): return '#' + ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))


def feather(at, aim, L, c):
    a = V(aim).normalized(); s = a.cross(V((0, 1, 0))).normalized()
    def f(u, v): w = .17 * L * math.sin(math.pi * min(1, v * .93 + .05)) ** .7; return V(at) + a * L * v + s * ((u - .5) * 2 * w + .22 * v * v * L) + V((0, -.03 * abs(u - .5), 0)) - a * .12 * L * abs(u - .5) * 2
    return sheet(f, 40, 30, mat('feather', c, .7, vary=.2, scale=14), .01)


if __name__ == '__main__':
    for k in ONLY or G:
        reset(150); set_world((.42, .4, .72), .6); guest(k)
        area((-3.2, -5, 5), (0, 0, 1.3), 2.6, 400, (1, .88, .7)); area((4, 2.4, 4), (0, 0, 1.3), 2.2, 520, (.62, .6, 1)); area((-3.5, 3, 2.5), (0, 0, 1.3), 2, 300, (1, .5, .75)); area((2.5, -5.5, 1), (0, 0, 1.2), 4, 110, (.85, .85, 1))
        camera((0, -9, 2.0), (.08, 0, 1.42), fov=22, size=(560, 640)); shoot('guest-' + k)
