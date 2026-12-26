"""What a Hero Class gives to wear, over the clothes: shoulders, collar and clasp in three grades, and a circlet.
A the class's cloth or enamel, B its second colour, C the metal, which goes from bronze to silver to gold."""
from faces import *

G = {}
def me(**k): return mat('C', **{**dict(rough=.26, metal=.55, coat=.5, vary=.05, bump=.05, scale=9), **k})
def enamel(t='A', **k): return mat(t, **{**dict(rough=.16, coat=1, vary=.05), **k})
def clasp_of(name, r=.118, z=1.035, y=-.385):
    c = Vector((0, y, z)); tilt = math.pi / 2 - .12
    return [cone(r, r, .036, tuple(c), (tilt, 0, 0), me(), bevel=.012), cone(r * .83, r * .83, .014, (0, y - .018, z), (tilt, 0, 0), enamel(), bevel=.004)] + put_on(sign(name, r * .64, [me(rough=.2), mat('#fff6df', rough=.3, coat=.4)], .012, .004), Matrix.Translation((0, y - .038, z)) @ Matrix.Rotation(-.12, 4, 'X'))
def shoulder(s, n=1, k=1.0, m=None):
    """Round plates that lie over each other, each with a metal edge."""
    out = []
    for i in reversed(range(n)):
        c = Vector((s * (.355 + i * .052), -.015, 1.055 - i * .066)); r = (.150 + .018 * i) * k; place = Matrix.Translation(c) @ Matrix.Rotation(s * (.55 + .16 * i), 4, 'Y')
        out += put_on([turned([(r, -.03), (r * .97, .02), (r * .78, .085), (r * .42, .125), (.001, .138)], m or enamel(), steps=8), ring(r, .015, (0, 0, -.028), m=me())], place)
    return out
def top_of(s, x=.0, up=.0): return Vector((s * (.415 + x), -.03, 1.155 + up))
def on_front(objs, s, size=1): return put_on(objs, Matrix.Translation((s * .425, -.170, 1.055)) @ Matrix.Rotation(s * .32, 4, 'Z') @ Matrix.Rotation(-.30, 4, 'X') @ Matrix.Scale(size, 4))
def collar(t='B', h=.075, r=.262): return [turned([(r + .045, 1.085), (r + .03, 1.125), (r - .012, 1.125 + h)], enamel(t), squash=.88, thick=.028, trim=me(), rows=2), ring(r + .045, .015, (0, 0, 1.085), m=me(), scale=(1, .88, 1))]
def capelet(low=.92, wide=.52, t='A', fold=9): return turned([(wide, low), (wide * .88, low + .08), (.40, 1.05), (.29, 1.14), (.21, 1.215)], velvet(t), ripple=.022, folds=fold, squash=.80, thick=.026, trim=me(), rows=2, phase=.6)
def quill(p, q, w=.05, t='B'): p, q = Vector(p), Vector(q); return tube([p, p.lerp(q, .45) + Vector((0, 0, .02)), q], [.010, w, .004], mat(t, rough=.5, bump=.4, scale=14, stretch=(5, 5, .7), sheen=.4), flat=.26, up=(0, 1, 0), groove=.14, grooves=3)
def beads(z, r, n, t='B', size=.022, sq=.86, y0=0): return [ball(size, (r * math.sin(a), y0 - r * sq * math.cos(a), z + .012 * math.cos(a * 2)), gem(t), seg=16) for a in np.linspace(-1.35, 1.35, n)]
def rose(c, r, t='B'):
    c = Vector(c); return [ball(r * .62, tuple(c), mat(t, rough=.55, sheen=.4), seg=20)] + [tube([c + Vector((math.cos(a) * r * k, -.012 - (1 - k) * .05, math.sin(a) * r * k)) for a in (b, b + .8, b + 1.6)], [.006, r * .40, .006], mat(t, rough=.55, sheen=.4), flat=.4, up=(0, 1, 0)) for k, off in ((.92, 0), (.55, .7)) for b in [off + j * 2 * math.pi / 4 for j in range(4)]]

def guardian(g):
    out = clasp_of('guardian', .11 + .012 * g)
    for s in (-1, 1):
        out += shoulder(s, g, 1.0 + .06 * g) + on_front(sign('guardian', .070 + .014 * g, [me(), enamel('B')], .016, .006), s)
        if g > 1: out += [cone(.030, .002, .11, tuple(top_of(s, -.03 + .075 * i, .045 - .035 * i)), (0, s * (.35 + .3 * i), 0), me(), bevel=.004) for i in range(g)]
    return out + (collar('B', .06 + .02 * g) if g > 1 else [])
def paladin(g):
    out = clasp_of('paladin', .11 + .012 * g)
    for s in (-1, 1):
        out += shoulder(s, g, 1.0 + .05 * g)
        out += [quill((s * .40, .03, 1.09), (s * (.52 + .11 * g - .055 * i), .05, 1.18 + (.05 + .035 * i) * (1 + g * .55)), .034 + .008 * g, '#fffaf0') for i in range(2 + g)]
        out += [ball(.040 + .006 * g, (s * .405, -.165, 1.085), gem('B')), ring(.046 + .006 * g, .012, (s * .405, -.162, 1.085), (math.pi / 2, 0, s * .3), me())]
    return out + (collar('A', .06 + .02 * g) if g > 1 else [])
def sage(g):
    out = [capelet(.98 - .045 * g, .47 + .045 * g)] + clasp_of('sage', .10 + .012 * g)
    for s in (-1, 1):
        for i in range(1 + g): a = -.10 + i * .11; h = (.10 + .045 * g) * (1 - .22 * abs(i - g / 2)); p = Vector((s * (.30 + a * .9), -.05 + .03 * i, 1.10 - .055 * i)); out += [cone(.034 + .005 * g, .003, h, tuple(p + Vector((s * .02, 0, h * .42))), (0, s * (.18 + .2 * i), 0), glass_('B'), seg=6, bevel=.003)]
        out += put_on(sign('moon', .052 + .008 * g, [me(), me()], .014, .005), Matrix.Translation((s * .26, -.35, 1.00)) @ Matrix.Rotation(s * .55, 4, 'Z') @ Matrix.Rotation(-.5, 4, 'X'))
    if g > 1: out += beads(1.16, .285, 5 + 2 * g)
    return out
def glass_(t='B'): return mat(t, rough=.08, coat=1, emit=.22, vary=.12, scale=3)
def artificer(g):
    out = clasp_of('artificer', .11 + .012 * g); lt = leather('A', coat=.3)
    for s in (-1, 1):
        out += shoulder(s, g, 1.0 + .05 * g, lt) + on_front(sign('artificer', .078 + .018 * g, [me(), enamel('B')], .026, .006), s)
        out += [tube([(s * .24, -.24, 1.12), (s * .29, -.33, 1.0), (s * .22, -.41, .92), (s * .10, -.415, 1.0)], [.020] * 4, me(), seg=14)]
        if g > 1: out += [cone(.040, .040, .10, tuple(top_of(s, -.01, .05)), (0, s * .3, 0), me(), bevel=.01), ball(1, tuple(top_of(s, .012, .135)), mat('#ffe08a', rough=.08, coat=1, emit=.9), (.045, .045, .058)), ring(.043, .010, tuple(top_of(s, .0, .092)), (0, s * .3, 0), me())]
        if g > 2: out += put_on(sign('artificer', .080, [me(), enamel('B')], .024, .006), Matrix.Translation((s * .565, -.10, 1.005)) @ Matrix.Rotation(s * .7, 4, 'Z'))
    return out + (collar('A', .06) if g > 1 else [])
def scholar(g):
    out = [capelet(1.0 - .04 * g, .46 + .04 * g)] + clasp_of('scholar', .11 + .012 * g)
    for s in (-1, 1):
        out += [tube([(s * .19, -.26, 1.16), (s * .235, -.40, 1.0), (s * .215, -.47, .84 - .06 * g), (s * .20, -.485, .72 - .06 * g)], [.062, .066, .070, .072], velvet('B'), flat=.22, up=(0, 1, 0))]
        out += put_on(sign('star' if g > 1 else 'leaf', .040, [me(), me()], .010, .003), Matrix.Translation((s * .205, -.505, .80 - .06 * g)))
        out += [quill((s * (.34 + .03 * i), .0, 1.09), (s * (.44 + .07 * i), .03, 1.27 + .035 * g - .05 * i), .036 + .005 * g, '#fffaf0' if i % 2 == 0 else 'B') for i in range(g)]
    return out + (beads(1.165, .285, 3 + 2 * g, 'C') if g > 1 else [])
def vanguard(g):
    out = clasp_of('vanguard', .11 + .012 * g)
    for s in (-1, 1):
        for i in reversed(range(1 + g)): out += put_on([box((.24 + .02 * i, .25 + .012 * i, .062), (0, 0, 0), m=enamel('A' if i % 2 == 0 else 'B'), bevel=.028), box((.246 + .02 * i, .256 + .012 * i, .018), (0, 0, -.026), m=me(), bevel=.008)], Matrix.Translation((s * (.375 + .046 * i), -.02, 1.085 - .058 * i)) @ Matrix.Rotation(s * (.36 + .12 * i), 4, 'Y'))
        out += [quill((s * .36, .02, 1.12), (s * (.40 + .075 * i), .05, 1.23 + .05 * g - .045 * i), .030 + .007 * g, 'B') for i in range(1 + g)] + ([ball(.036, (s * .40, -.17, 1.075), gem('B'))] if g > 1 else [])
    return out + [turned([(.33, 1.09), (.35, 1.14), (.30, 1.20), (.25, 1.205)], velvet('B'), ripple=.02, folds=7, squash=.90, thick=.05)]
def nomad(g):
    out = [turned([(.40 + .03 * g, 1.0 - .03 * g), (.38, 1.08), (.31, 1.17), (.24, 1.20)], linen('A'), ripple=.030, folds=6, squash=.86, thick=.05, trim=me(), rows=2, sway=.02), turned([(.35, 1.07), (.37, 1.12), (.31, 1.19), (.25, 1.20)], linen('B'), ripple=.024, folds=5, squash=.90, thick=.055, phase=1.4)] + clasp_of('nomad', .10 + .014 * g)
    out += beads(.975 - .02 * g, .405, 5 + 2 * g, 'C', .021)
    for s in (-1, 1): out += [quill((s * (.33 + .035 * i), -.10, 1.06 - .02 * i), (s * (.47 + .055 * i), -.13, .93 - .035 * g + .055 * i), .034 + .005 * g, ('B', '#fffaf0', 'A')[i % 3]) for i in range(1 + g)] + ([cone(.026, .002, .10, tuple(top_of(s, -.05, .02)), (0, s * .5, 0), bone_(), bevel=.004)] if g > 2 else [])
    return out
def bone_(): return mat('#fff4dc', rough=.35, coat=.3)
def patron(g):
    out = [capelet(1.02 - .05 * g, .46 + .045 * g)] + clasp_of('patron', .11 + .012 * g)
    for s in (-1, 1):
        out += on_front(sign('heart', .058 + .012 * g, [enamel('B'), me()], .030, .012), s, 1) if g < 2 else rose((s * .40, -.19, 1.07), .062 + .010 * g) + rose((s * .305, -.29, 1.02), .046 + .006 * g, '#fff1f4')
        if g > 1: out += [quill((s * .43, -.17, 1.04), (s * .53, -.18, .97), .032, '#7cb45a'), quill((s * .37, -.20, 1.11), (s * .43, -.17, 1.19), .028, '#7cb45a')]
    if g > 2: out += rose((.0, -.30, 1.175), .040) + [tube([(s * .05, -.43, .96), (s * .11, -.50, .82), (s * .08, -.52, .68), (s * .15, -.535, .56)], [.030, .038, .040, .034], velvet('B'), flat=.2, up=(0, 1, 0)) for s in (-1, 1)]
    return out + beads(1.165, .285, 3 + 2 * g, 'C', .020)
MADE = dict(guardian=guardian, sage=sage, paladin=paladin, artificer=artificer, scholar=scholar, vanguard=vanguard, nomad=nomad, patron=patron)
for n, f in MADE.items():
    for g in (1, 2, 3): G[f'regalia_{n}_{g}'] = lambda f=f, g=g: f(g)

def crest(name):
    """A circlet with the sign of the class over the brow."""
    E = lambda a: .70 - .05 * abs(a); band = [skull_at(a, E(a), .10) for a in [-1.5 + k * .25 for k in range(13)]]; out = [tube(band, .034, me())]
    p = skull_at(0, .74, .135); n = (skull_at(0, .74, .2) - skull_at(0, .74, .1)).normalized(); base = Matrix.Translation(p) @ Matrix.Rotation(-.50, 4, 'X')
    out += put_on([cone(.150, .150, .044, (0, 0, 0), (math.pi / 2, 0, 0), me(), bevel=.014), cone(.124, .124, .016, (0, -.022, 0), (math.pi / 2, 0, 0), enamel(), bevel=.005)] + put_on(sign(name, .098, [me(rough=.2), mat('#fff6df', rough=.3, coat=.4)], .014, .004), Matrix.Translation((0, -.044, 0))), base)
    for s in (-1, 1):
        for i in range(3):
            a = s * (.36 + .28 * i); b = skull_at(a, E(a) + .02, .115); h = .19 - .045 * i; q = b + Vector((s * (.06 + .03 * i), .02, h))
            if name in ('paladin', 'nomad', 'scholar'): out.append(quill(b, q + Vector((s * .05, 0, .03)), .046, '#fffaf0' if name != 'nomad' or i % 2 else 'B'))
            elif name == 'sage': out.append(cone(.036, .002, h * 1.1, tuple(b.lerp(q, .5)), (0, s * .25, 0), glass_('B'), seg=6, bevel=.003))
            elif name == 'patron': out += rose(skull_at(a, E(a) + .03, .145), .062 - .008 * i, 'B' if i % 2 == 0 else '#fff1f4')
            elif name == 'artificer': out += put_on(sign('artificer', .075 - .010 * i, [me(), enamel('B')], .024, .006), spot_at(a, E(a) + .06, .13))
            else: out.append(tube([b, b.lerp(q, .55) + Vector((s * .03, 0, 0)), q], [.034, .026, .003], me(), flat=.5))
            out.append(ball(.026, tuple(skull_at(a, E(a), .145)), gem('B'), seg=16))
    return out
for n in MADE: G[f'crest_{n}'] = lambda n=n: crest(n)
