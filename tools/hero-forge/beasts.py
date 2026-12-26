"""The animals and otherworldly heroes: each has its own muzzle, cheeks, coat and ears on the one shared skull,
so every hat, pair of glasses and hairstyle fits all of them. A coat, B markings and muzzle, C inner ears and accents."""
from anatomy import *

F = SKULL_R[1]                                         # how far the face stands out


def two(fn): return [x for s in (-1, 1) for x in (fn(s) if isinstance(fn(0), list) else [fn(s)])]
def pair(fn):
    out = []
    for s in (-1, 1): r = fn(s); out += r if isinstance(r, list) else [r]
    return out
def spot(v, at, r, soft=(.75, 1)): return 1 - step(np.sqrt((((v - np.array(at)) / np.array(r)) ** 2).sum(1)), *soft)
def abc(b, c=None): c = np.zeros_like(b) if c is None else c; b = np.clip(b, 0, 1) * (1 - c); return np.stack([1 - b - c, b, c], 1)
def cheeks(v, amount=.16): az, el = polar(v); return blush(az, el, amount, (.66, -.36))
def eye_patch(v, w=.24, h=.27, up=.0): az, el = polar(v); return sum(1 - step(np.sqrt(((az - s * EYE_AZ) / w) ** 2 + ((el - EYE_EL - up) / h) ** 2), .86, 1.0) for s in (-1, 1))
def muzzle(w=.24, h=.16, out=.12, z=-.24): return [ball(1, (0, -F + .06, Z + z), None, (w, .1 + out, h))]
def button(z=-.17, y=-.73, r=.062, color='#2b2026', scale=(1.3, .8, .9)): return [nose_ball((0, y, Z + z), r, color, scale)]


# ─── Heads ───────────────────────────────────────────────────────────────────
def fox():
    lumps = [tube([(0, -.40, Z - .20), (0, -.60, Z - .23), (0, -.76, Z - .215)], [.25, .165, .075], flat=.74), ball(.12, (0, -.52, Z - .31), scale=(1.15, 1, .55))]
    lumps += pair(lambda s: [tube([(s * .46, -.12, Z - .07), (s * .66, -.13, Z - .24), (s * .86, -.06, Z - .33)], [.26, .16, .012], flat=.7, up=(0, 1, 0)), tube([(s * .42, -.1, Z - .22), (s * .58, -.1, Z - .40), (s * .72, -.04, Z - .50)], [.2, .12, .012], flat=.7, up=(0, 1, 0))])
    def look(v):
        x, y, z = v.T; az, el = polar(v); r = rag(v, .022); edge = Z - .235 + .52 * np.clip(np.abs(x) - .10, 0, 1) ** 1.25 - .10 * (np.abs(x) < .1) * 0; white = 1 - step(z - edge + r, -.01, .012); brow = sum(np.exp(-(((az - s * .33) / .10) ** 2 + ((el - .33) / .055) ** 2) * 1.6) for s in (-1, 1))
        return dict(mask=abc(np.maximum(white, step(brow, .42, .6))), alb=cheeks(v))
    return beast(lumps, look, button(-.165, -.785, .066), dict(count=110000, length=.048))


def cat():
    lumps = muzzle(.21, .13, .09, -.25) + pair(lambda s: ball(.12, (s * .085, -.62, Z - .25), scale=(1, .8, .82))) + pair(lambda s: tube([(s * .5, -.1, Z - .15), (s * .68, -.12, Z - .24), (s * .80, -.06, Z - .27)], [.2, .11, .012], flat=.7, up=(0, 1, 0)))
    def look(v):
        x, y, z = v.T; az, el = polar(v); r = rag(v, .02); b = np.maximum(spot(v, (0, -.62, Z - .30), (.27, .4, .17)), step(np.exp(-((az / .10) ** 2 + ((el - .02) / .34) ** 2)) + r, .42, .5) * (el < .3)); stripe = sum(step(np.cos((az - c) * 1.0) * 0 + np.exp(-((az - c + (el - .9) * c * .3) / .045) ** 2) * step(el, .62, .72) * (1 - step(el, 1.22, 1.32)), .5, .6) for c in (-.34, 0, .34)) + sum(step(np.exp(-((el + .12 + k * .17 + abs(0) + .10 * (np.abs(az) - 1.2)) / .040) ** 2) * step(np.abs(az), 1.02, 1.1) * (1 - step(np.abs(az), 1.5, 1.6)), .5, .6) for k in (0, 1))
        return dict(mask=abc(b, np.clip(stripe, 0, 1) * (1 - np.clip(b, 0, 1))), alb=cheeks(v))
    wh = mat('#fff7ea', rough=.4); whisk = pair(lambda s: [tube([(s * .17, -.70, Z - .25 + k * .035), (s * .38, -.70, Z - .24 + k * .055), (s * .60, -.62, Z - .27 + k * .085)], [.006, .005, .001], wh) for k in (-1, 0, 1)])
    return beast(lumps, look, button(-.185, -.735, .042, '#e98a94', (1.35, .7, .85)) + whisk, dict(count=110000, length=.038))


def dog():
    lumps = [tube([(0, -.42, Z - .24), (0, -.62, Z - .26), (0, -.74, Z - .25)], [.25, .20, .14], flat=.8)] + pair(lambda s: ball(.13, (s * .10, -.66, Z - .30), scale=(1, .8, .9)))
    def look(v): x, y, z = v.T; az, el = polar(v); r = rag(v, .02); b = np.maximum(spot(v, (0, -.62, Z - .28), (.30, .42, .21)), step(np.exp(-((az / (.13 + .05 * np.clip(el, 0, 2))) ** 2)) * (el > -.4) + r, .42, .5)); c = 1 - step(np.sqrt(((az - EYE_AZ) / .33) ** 2 + ((el - EYE_EL - .03) / .40) ** 2) + r * 3, .92, 1.02); return dict(mask=abc(b * (1 - c), c * (1 - spot(v, (0, -.62, Z - .28), (.30, .42, .21)))), alb=cheeks(v, .1))
    return beast(lumps, look, button(-.165, -.80, .078), dict(count=100000, length=.046))


def panda():
    lumps = muzzle(.22, .15, .11, -.25)
    def look(v): az, el = polar(v); r = rag(v, .03); p = sum(1 - step(np.sqrt((((az - s * (EYE_AZ + .02)) * .86 + s * (el - EYE_EL) * .42) / .235) ** 2 + (((el - EYE_EL + .04) * .9 - s * (az - s * EYE_AZ) * .3) / .30) ** 2) + r, .92, 1.0) for s in (-1, 1)); return dict(mask=abc(p), alb=cheeks(v))
    return beast(lumps, look, button(-.175, -.745, .056), dict(count=110000, length=.046))


def lion():
    lumps = [tube([(0, -.42, Z - .22), (0, -.62, Z - .24), (0, -.72, Z - .235)], [.24, .17, .12], flat=.85)] + pair(lambda s: ball(.12, (s * .09, -.64, Z - .285), scale=(1, .8, .85)))
    def look(v): return dict(mask=abc(np.maximum(spot(v, (0, -.62, Z - .32), (.27, .4, .19)), .0 * v[:, 0])), alb=cheeks(v))
    return beast(lumps, look, button(-.165, -.765, .066, '#6b3a2c', (1.35, .75, .8)), dict(count=100000, length=.036))


def lion_mane():
    o = fuse([ball(.80, (0, .10, Z - .02), scale=(1.02, .62, 1.0))], .03, 3); paint(o, lambda v: dict(mask=np.tile((0., 1, 0), (len(v), 1)), alb=.8 + 0 * v[:, 0]))
    locks = []
    for ringn, (n, r0, r1, y) in enumerate(((17, .60, 1.05, .12), (15, .56, .93, -.06), (13, .52, .82, -.20))):
        for i in range(n):
            a = 2 * math.pi * (i + .5 * ringn) / n; c, s_ = math.cos(a), math.sin(a); k = .92 if s_ < -.4 else 1; locks.append(tube([(c * r0, y, Z + s_ * r0), (c * (r0 + .2) + .04 * s_, y - .05, Z + s_ * (r0 + .2)), (c * r1 * k + .11 * s_, y - .02, Z + s_ * r1 * k - .05 * c * 0)], [.13, .135, .01], mat('B', rough=.6, bump=.5, scale=9, stretch=(5, 5, .8), vary=.28, flow=True), flat=.5, up=(0, 1, 0), groove=.16, grooves=3))
    return [o] + locks


def bunny():
    lumps = muzzle(.17, .12, .08, -.24) + pair(lambda s: ball(.105, (s * .07, -.62, Z - .25), scale=(1, .8, .85)))
    def look(v): return dict(mask=abc(np.maximum(spot(v, (0, -.62, Z - .27), (.23, .4, .16)), 0)), alb=cheeks(v, .26))
    teeth = [box((.046, .02, .062), (s * .025, -.665, Z - .345), m=mat('#fffaf0', rough=.3), bevel=.01) for s in (-1, 1)]
    return beast(lumps, look, button(-.175, -.72, .038, '#e8808e', (1.35, .7, .85)) + teeth, dict(count=120000, length=.05))


def yeti():
    def look(v): az, el = polar(v); r = rag(v, .035); f = 1 - step(np.sqrt((az / .82) ** 2 + ((el + .16) / .50) ** 2) + r - .10 * np.abs(np.cos(az * 3.3)) * (el > 0), .9, .97); return dict(mask=abc(0 * az, f), alb=cheeks(v, .2))
    return beast(muzzle(.17, .09, .05, -.20), look, button(-.19, -.665, .04, '#4a6b93'), dict(count=70000, length=.13, lengths=lambda p: np.where(1 - step(np.sqrt((polar(p)[0] / .80) ** 2 + ((polar(p)[1] + .16) / .48) ** 2), .9, 1) > .5, .012, .15), radius=.0055))


def horse(pony=True):
    lumps = [tube([(0, -.36, Z - .16), (0, -.62, Z - .29), (0, -.82, Z - .37)], [.29, .215, .165], flat=.92)] + pair(lambda s: ball(.10, (s * .075, -.83, Z - .335), scale=(.9, .8, .95)))
    def look(v): x, y, z = v.T; az, el = polar(v); r = rag(v, .012); m_ = step(-y + r, .60, .72) * (z < Z - .05); bl = step(np.exp(-((x / (.055 + .08 * np.clip(z - Z, 0, 1))) ** 2)) + r, .4, .55) * (y < 0) * (z > Z - .15) * (z < Z + .33); return dict(mask=abc(np.maximum(bl, m_), 0 * m_), alb=cheeks(v, .12) * (1 - .75 * sum(spot(v, (s * .088, -.93, Z - .315), (.022, .09, .030)) for s in (-1, 1)))[:, None])
    return beast(lumps, look, None, dict(count=100000, length=.028))


def dino():
    lumps = [tube([(0, -.36, Z - .22), (0, -.62, Z - .25), (0, -.80, Z - .25)], [.33, .28, .20], flat=.78)] + pair(lambda s: ball(.05, (s * .085, -.885, Z - .165), scale=(1, .8, .7)))
    def look(v): x, y, z = v.T; az, el = polar(v); jaw = 1 - step(z - (Z - .315 + .05 * np.abs(x)) , -.008, .008); sp = sum(spot(v, skull_at(a, e), (r,) * 3, (.85, 1)) for a, e, r in ((.75, .55, .10), (1.05, .32, .07), (-.85, .62, .09), (-1.1, .30, .075), (.55, .85, .06), (-.55, .9, .055))); return dict(mask=abc(jaw * (y < .2), np.clip(sp, 0, 1)), alb=cheeks(v, .18) * (1 - .6 * sum(spot(v, (s * .085, -.945, Z - .15), (.024, .06, .02)) for s in (-1, 1)))[:, None])
    o = fuse([skull(), *lumps], .017, 6); return [paint(o, look, rough=.5, bump=.45, scale=34, coat=.1)]


def dragon():
    lumps = [tube([(0, -.36, Z - .22), (0, -.62, Z - .25), (0, -.82, Z - .235)], [.31, .245, .165], flat=.76), *pair(lambda s: ball(.058, (s * .075, -.885, Z - .15), scale=(1, .8, .75))), *pair(lambda s: tube([(s * .48, -.12, Z - .16), (s * .70, -.08, Z - .26), (s * .88, .02, Z - .22)], [.15, .09, .008], flat=.6, up=(0, 1, 0))), *pair(lambda s: tube([skull_at(s * .20, .30, -.01), skull_at(s * .46, .40, .022), skull_at(s * .74, .26, -.01)], [.03, .058, .02]))]
    def look(v): x, y, z = v.T; az, el = polar(v); jaw = 1 - step(z - (Z - .30 + .06 * np.abs(x)), -.008, .008); sc = step(np.sin(az * 17 + np.round(el * 9) * 1.57) * np.cos(el * 27), .1, .5) * step(el, .35, .75); return dict(mask=abc(jaw * (y < .15)), alb=cheeks(v, .12) * (1 - .16 * sc)[:, None] * (1 - .65 * sum(spot(v, (s * .075, -.94, Z - .135), (.024, .06, .02)) for s in (-1, 1)))[:, None])
    o = fuse([skull(), *lumps], .016, 5); return [paint(o, look, rough=.42, bump=.5, scale=30, coat=.2)] + [tube([(0, -.02 + i * .0, 0), (0, .02, .06), (0, .06, .13)], [.05, .035, .004], mat('C', rough=.4)) for i in range(0)]


def hedgehog():
    lumps = [tube([(0, -.40, Z - .20), (0, -.62, Z - .24), (0, -.78, Z - .20)], [.24, .14, .06], flat=.85)]
    def look(v): x, y, z = v.T; az, el = polar(v); r = rag(v, .03); f = 1 - step(np.sqrt((az / .98) ** 2 + ((el + .22) / .66) ** 2) + r, .93, 1.0); return dict(mask=abc(f), alb=cheeks(v, .22))
    return beast(lumps, look, button(-.165, -.80, .058), dict(count=80000, length=.04))


def spines():
    out = []; m = mat('A', rough=.45, vary=.25, scale=5); tip = mat('B', rough=.45); rnd = random.Random(2)
    for i in range(330):
        el = math.asin(rnd.uniform(-.75, .999)); az = rnd.uniform(-math.pi, math.pi)
        if abs(az) < 1.12 + .0 * el and el < .80 - .12 * abs(az): continue
        a = skull_at(az, el, -.03); n = (a - SKULL).normalized(); d = (n + Vector((0, .35, .12))).normalized(); L = rnd.uniform(.24, .33); out.append(tube([a, a + d * L * .6, a + d * L], [.032, .025, .002], m, seg=8, steps=3)); out.append(tube([a + d * L * .74, a + d * L * 1.02], [.0185, .001], tip, seg=8, steps=2))
    return out


def otter():
    lumps = [ball(1, (0, -.56, Z - .22), None, (.27, .16, .15))] + pair(lambda s: ball(.125, (s * .10, -.65, Z - .235), scale=(1.05, .8, .82)))
    def look(v): x, y, z = v.T; r = rag(v, .02); return dict(mask=abc(1 - step(z - (Z - .16 + .10 * np.abs(x)) + r, -.012, .012)), alb=cheeks(v, .16))
    wh = mat('#fff7ea', rough=.4); whisk = pair(lambda s: [tube([(s * .2, -.70, Z - .24 + k * .035), (s * .38, -.70, Z - .25 + k * .05), (s * .54, -.62, Z - .30 + k * .07)], [.006, .005, .001], wh) for k in (-1, 0, 1)])
    return beast(lumps, look, button(-.145, -.735, .066, scale=(1.4, .8, .85)) + whisk, dict(count=120000, length=.034))


def squirrel():
    lumps = muzzle(.19, .13, .11, -.24) + pair(lambda s: ball(.19, (s * .40, -.32, Z - .29), scale=(1, .9, .9)))
    def look(v): x, y, z = v.T; az, el = polar(v); r = rag(v, .02); b = np.maximum(1 - step(z - (Z - .27 + .22 * np.abs(x)) + r, -.01, .012), eye_patch(v, .215, .265)); return dict(mask=abc(b), alb=cheeks(v))
    teeth = [box((.042, .02, .05), (s * .022, -.69, Z - .345), m=mat('#fffaf0', rough=.3), bevel=.01) for s in (-1, 1)]
    return beast(lumps, look, button(-.165, -.735, .042), dict(count=110000, length=.042))


def feathered(b, c=None, count=52000, length=.055, **k):
    """A bird's soft down: short, broad, laid flat."""
    def look(v): return dict(mask=abc(b(v), c(v) if c else None), alb=cheeks(v, .16))
    o = fuse([skull(), *k.get('lumps', [])], .02, 6); paint(o, look, rough=.85); return [o, fur(o, count, length, radius=.0085, lay=1.7, jitter=.16, comb=lambda p: np.stack([(p[:, 0]) * .4, 0 * p[:, 0] + .45, -np.ones(len(p))], 1))]


def owl(): return feathered(lambda v: np.maximum(eye_patch(v, .335, .40, .0), spot(v, (0, -.6, Z - .42), (.3, .4, .16))), lambda v: np.clip(step(np.sin(polar(v)[0] * 16) * np.sin(polar(v)[1] * 17), .45, .6) * step(polar(v)[1], .42, .5), 0, 1))
def penguin(): return feathered(lambda v: np.maximum(eye_patch(v, .36, .42, .02), 1 - step(np.sqrt((polar(v)[0] / .72) ** 2 + ((polar(v)[1] + .42) / .42) ** 2), .92, 1.0)), length=.035)
def phoenix(): return feathered(lambda v: np.maximum(eye_patch(v, .33, .36, .0), spot(v, (0, -.6, Z - .42), (.34, .4, .18))))
def griffin(): return feathered(lambda v: step(.62 - polar(v)[1] * 0 - np.abs(polar(v)[0]) * .0 + rag(v, .03), 2, 3), lambda v: step(polar(v)[1] + rag(v, .05), .86, .92), length=.065)


def beak(kind='closed', color='#f5a623', hook=0):
    m = mat(color, rough=.32, coat=.35, vary=.08, scale=7); y0 = -F + .03
    top = tube([(0, y0 + .08, Z - .14), (0, y0 - .10, Z - .165), (0, y0 - .235, Z - .23 - hook)], [.125, .10, .012], m, flat=.72); out = [top]
    if kind == 'closed': out.append(tube([(0, y0 + .05, Z - .235), (0, y0 - .08, Z - .25), (0, y0 - .17, Z - .262)], [.09, .06, .01], m, flat=.5))
    else: out += [tube([(0, y0 + .05, Z - .27), (0, y0 - .07, Z - .315), (0, y0 - .15, Z - .33)], [.10, .07, .012], m, flat=.42), ball(1, (0, y0 + .0, Z - .245), mat('#8d2a35', rough=.5), (.085, .1, .055)), ball(1, (0, y0 - .05, Z - .275), mat('#f08a90', rough=.4), (.05, .07, .022))]
    return out


def dolphin():
    lumps = [ball(1, (0, -.30, Z + .12), None, (.42, .38, .34)), tube([(0, -.38, Z - .22), (0, -.64, Z - .25), (0, -.90, Z - .235)], [.25, .17, .095], flat=.62)]
    def look(v): x, y, z = v.T; return dict(mask=abc(1 - step(z - (Z - .245 + .10 * np.abs(x)), -.012, .012)), alb=cheeks(v, .26))
    o = fuse([skull(), *lumps], .016, 9); return [paint(o, look, rough=.22, bump=.02, coat=.45)]


def bug():
    def look(v): az, el = polar(v); f = 1 - step(np.sqrt((az / .86) ** 2 + ((el + .16) / .50) ** 2) - .12 * step(np.abs(az), .1, .5) * (el > 0), .97, 1.0); return dict(mask=abc(f), alb=cheeks(v, .34))
    return beast([], look, None, dict(count=100000, length=.026, where=lambda p: np.sqrt((polar(p)[0] / .9) ** 2 + ((polar(p)[1] + .16) / .52) ** 2) > 1.0))


def alien():
    o = skull(); v = verts(o); p = v - np.array(SKULL); p[:, 0] *= 1 + .10 * step(p[:, 2], -.1, .4); p[:, 2] *= 1 + .07 * step(p[:, 2], 0, .4); set_verts(o, p + np.array(SKULL))
    def look(v): az, el = polar(v); sp = sum(spot(v, skull_at(a, e), (r,) * 3, (.8, 1)) for a, e, r in ((.95, .55, .09), (.70, .80, .06), (1.15, .30, .05), (-.95, .60, .08), (-.68, .85, .055))); return dict(mask=abc(np.clip(sp, 0, 1)), alb=cheeks(v, .26))
    return [paint(o, look, rough=.28, bump=.03, sss=.25, coat=.3)]


def ghost_head():
    o = skull(); return [paint(o, lambda v: dict(alb=cheeks(v, .30)), rough=.4, sss=.55, bump=.05, scale=6, coat=.15)]


def robot():
    m = shiny('A', metal=0, bump=.03); o = skull(); v = verts(o) - np.array(SKULL); r = np.array(SKULL_R) * (1.0, 1.0, .97); e = 3.0; q = v / r; k = (np.abs(q) ** e).sum(1) ** (-1 / e); set_verts(o, q * k[:, None] * r * .97 + np.array(SKULL)); o.data.materials.append(m)
    def visor(grow, tone):
        n = 90; g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); f = np.maximum(np.abs(u), np.abs(t)); rr = (np.abs(u) ** 3.4 + np.abs(t) ** 3.4) ** (1 / 3.4); s = np.where(rr > 0, f / np.maximum(rr, 1e-6), 1); u, t = (u * s).ravel(), (t * s).ravel(); az, el = u * .86 * grow, -.12 + t * .52 * grow; d = np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], 1); q = d / (np.array(SKULL_R) * (1, 1, .97)); kk = (np.abs(q) ** e).sum(1) ** (-1 / e)
        return mesh(d * kk[:, None] * .97 + np.array(SKULL) + d * (.022 if grow < 1.05 else .012), [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)], tone)
    out = [o, visor(1.10, mat('B', rough=.3, coat=.4)), visor(1.0, mat('#101c33', rough=.42, spec=.35))]
    out += pair(lambda s: [cone(.17, .15, .10, (s * .70, .02, Z - .04), (0, math.pi / 2, 0), mat('B', rough=.3, coat=.4)), cone(.09, .07, .06, (s * .765, .02, Z - .04), (0, math.pi / 2, 0), silver())]); out += [ball(.022, skull_at(a, .78, -.005), silver()) for a in (-.9, -.3, .3, .9)]
    return out


def led(kind='open', mouth=False):
    """A robot's eyes and mouth are light on its visor."""
    m = mat('A', rough=.4, emit=1.0); e = 3.0
    def at(az, el): d = np.array([[math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)]]); q = d / (np.array(SKULL_R) * (1, 1, .97)); return Vector((d * ((np.abs(q) ** e).sum(1) ** (-1 / e))[:, None] * .97 + np.array(SKULL) + d * .03)[0])
    line = lambda pts, r: tube([at(*p) for p in pts], r, m, flat=.5, steps=6)
    if mouth:
        if kind == 'smile': return [line([(-.15, -.40), (-.08, -.45), (0, -.465), (.08, -.45), (.15, -.40)], [.012, .017, .018, .017, .012])]
        if kind == 'grin': return [line([(-.19, -.36), (-.11, -.45), (0, -.48), (.11, -.45), (.19, -.36)], [.014, .02, .022, .02, .014]), line([(-.19, -.36), (0, -.375), (.19, -.36)], [.014, .016, .014])]
        return [line([(.055 * math.cos(a), -.42 + .07 * math.sin(a)) for a in [k * math.pi / 5 for k in range(11)]], [.015, .015])]
    out = []
    for s in (-1, 1):
        c = s * .34
        if kind == 'open': o = ball(1, (0, 0, 0), m, (.072, .02, .115)); q = at(c, -.09); o.location = q; o.rotation_euler = (0, 0, c * .8); out.append(o)
        elif kind == 'joy': out.append(line([(c - .13, -.13), (c - .07, -.045), (c, -.015), (c + .07, -.045), (c + .13, -.13)], [.014, .024, .027, .024, .014]))
        else: out.append(line([(c - .12, -.09), (c, -.10), (c + .12, -.09)], [.012, .022, .012]))
    return out


# ─── Muzzles speak ───────────────────────────────────────────────────────────
MUZZLES = {'fox': (-.735, -.255, .8), 'cat': (-.715, -.235, .9), 'dog': (-.775, -.25, 1.1), 'panda': (-.725, -.245, .85), 'lion': (-.745, -.235, 1.0), 'bunny': (-.705, -.225, .72), 'yeti': (-.63, -.265, .9), 'hedgehog': (-.655, -.275, .7), 'otter': (-.725, -.22, .95), 'squirrel': (-.71, -.225, .75)}
def maw(c, W, D, H, teeth=False):
    """An open mouth: flat under the lip, round below, dark inside with a pink tongue."""
    o = ball(1, (0, 0, 0), None, (1, 1, 1), seg=40); n = len(o.data.vertices); a = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3); a /= np.abs(a).max(); u = a.copy(); a[:, 2] = np.where(a[:, 2] > 0, a[:, 2] * .30, a[:, 2] * (1 - .16 * a[:, 0] ** 2)); a = a * (W, D, H) + np.array(c); o.data.vertices.foreach_set('co', a.ravel()); o.data.update(); o.matrix_world = Matrix.Identity(4)
    def look(v): x, z = (v[:, 0] - c[0]) / W, (v[:, 2] - c[2]) / H; q = 1 - step(np.sqrt((x / .74) ** 2 + ((z + .98) / .62) ** 2), .84, 1.0); k = 1 - .55 * step(z, -.5, .25); alb = np.array((.30, .035, .06)) * k[:, None]; return dict(alb=alb * (1 - q[:, None]) + q[:, None] * np.array((.93, .34, .37)), fixed=np.ones(len(v)))
    return paint(o, look, rough=.45)
def muzzle_mouth(who, kind='smile'):
    y, z, k = MUZZLES[who]; z += Z; line = mat('#3a2226', rough=.5); out = []; w = .115 * k
    for s in (-1, 1): out.append(tube([(0, y - .030, z + .015), (s * w * .30, y - .026, z - .035 * k), (s * w * .8, y + .008, z - .035 * k), (s * w * 1.2, y + .055, z + .018)], [.010, .0135, .0125, .003], line, steps=6))
    if kind != 'smile':
        W, H = (.098, .105) if kind == 'grin' else (.060, .100); out.insert(0, maw((0, y + .012, z - .026 * k), W * k, .045, H * k))
    return out


def snout_mouth(who, kind='smile'):
    y, z, W = {'dragon': (-.80, -.335, .20), 'dino': (-.80, -.345, .25), 'horse': (-.89, -.462, .13), 'dolphin': (-.80, -.265, .17)}[who]; z += Z; line = mat('#3a2226', rough=.5); out = [tube([(s * W * k, y - .165 * max(0, 1 - k ** 2) ** .5 * (1 if who != 'horse' else .55) + .06 * abs(k), z + .085 * k * k - .012) for k in (-1.12, -.8, -.4, 0, .4, .8, 1.12)], [.003, .012, .013, .013, .013, .012, .003], line, steps=6) for s in (1,)]
    if kind != 'smile':
        out.insert(0, maw((0, y - .108, z - .014), W * (.66 if kind == 'grin' else .42), .078, .115 if kind == 'grin' else .105))
    if who == 'dragon' and kind != 'wow': out += [cone(.0, .018, .05, (s * W * .62, y - .125, z - .008), m=mat('#fff8ea', rough=.3), bevel=0) for s in (-1, 1)]
    return out


# ─── Ears, horns, crests: their own pictures, so they can twitch ─────────────
def point_ears(x=.42, h=.62, w=.24, lean=.12, count=16000, length=.045, tips=False, z=.44, inner=.62): 
    def shape(s): b = Vector((s * x, .05, Z + z)); t = Vector((s * (x + lean), .06, Z + z + h)); return tube([b, b.lerp(t, .45) + Vector((s * .02, 0, 0)), t], [w, w * .80, .012], flat=.40, up=(0, 1, 0), side=(1, 0, 0)), tube([b.lerp(t, .12) + Vector((0, -.11, 0)), b.lerp(t, .45) + Vector((s * .01, -.085, 0)), b.lerp(t, .80) + Vector((0, -.03, 0))], [w * inner, w * inner * .8, .01], flat=.3, side=(1, 0, 0))
    return ear_pair(shape, count, length, tips=tips)
def round_ears(x=.52, z=.44, r=.20, count=14000, length=.045): return ear_pair(lambda s: (ball(r, (s * x, .04, Z + z), scale=(1, .5, 1)), ball(r * .62, (s * (x - .01), -.07, Z + z + .0), scale=(1, .5, 1))), count, length)
def long_ears(): return ear_pair(lambda s: (tube([(s * .20, .04, Z + .48), (s * .25, .05, Z + .82), (s * .29, .04, Z + 1.14), (s * .33, .02, Z + 1.36)], [.13, .165, .15, .03], flat=.42, up=(0, 1, 0), side=(1, 0, 0)), tube([(s * .215, -.055, Z + .58), (s * .25, -.05, Z + .84), (s * .29, -.045, Z + 1.10), (s * .315, -.03, Z + 1.24)], [.07, .10, .085, .012], flat=.3, side=(1, 0, 0))), 22000, .04)
def flop_ears(): return ear_pair(lambda s: (tube([(s * .46, .02, Z + .47), (s * .70, .0, Z + .42), (s * .86, -.04, Z + .16), (s * .88, -.06, Z - .16)], [.11, .16, .185, .09], flat=.42, up=(0, 1, 0)), ball(.01, (s * .5, .3, Z))), 20000, .05)
def tuft_ears(): return ear_pair(lambda s: (tube([(s * .40, .04, Z + .42), (s * .46, .05, Z + .66), (s * .52, .05, Z + .95)], [.17, .15, .006], flat=.42, up=(0, 1, 0), side=(1, 0, 0)), tube([(s * .41, -.06, Z + .50), (s * .455, -.04, Z + .64), (s * .49, -.02, Z + .78)], [.09, .075, .01], flat=.3, side=(1, 0, 0))), 16000, .075)
def horse_ears(): return point_ears(.34, .52, .155, .10, 12000, .025, z=.46)
def horn(path, r, m, rings=0): o = tube(path, r, m, seg=24, steps=10); return [o]
BONE = dict(tint='C', rough=.38, bump=.25, scale=8, vary=.12, coat=.2)
def yeti_horns(): return pair(lambda s: horn([(s * .40, .02, Z + .44), (s * .66, .02, Z + .52), (s * .78, .0, Z + .78)], [.115, .095, .008], mat(**BONE)))
def dragon_horns():
    out = pair(lambda s: horn([(s * .34, .06, Z + .48), (s * .52, .12, Z + .74), (s * .50, .16, Z + 1.02), (s * .62, .14, Z + 1.18)], [.115, .088, .055, .006], mat(**BONE)))
    out += pair(lambda s: [tube([(s * .60, .06, Z + .10 - i * .20), (s * .86, .10, Z + .24 - i * .27), (s * (1.10 - i * .06), .14, Z + .34 - i * .36)], [.08, .06, .006], mat('B', rough=.45, bump=.3, scale=20), flat=.35, up=(0, 1, 0)) for i in range(3)]); return out + [tube([(0, -.12 + i * .16, Z + .57 - .02 * i * i), (0, -.09 + i * .16, Z + .70 - .02 * i * i), (0, -.0 + i * .16, Z + .80 - .02 * i * i)], [.07, .05, .005], mat('B', rough=.45), flat=.5) for i in range(3)]
def dino_crest(): return [tube([(0, -.22 + i * .19, Z + .54 - .035 * (i - 1) ** 2), (0, -.18 + i * .19, Z + .70 - .035 * (i - 1) ** 2), (0, -.10 + i * .19, Z + .84 - .045 * (i - 1) ** 2)], [.13, .10, .02], mat('C', rough=.45, bump=.3, scale=20), flat=.34, up=(1, 0, 0), side=(0, 1, 0)) for i in range(4)] + pair(lambda s: [tube([(s * (.24 + i * .2), .10, Z + .52 - i * .13), (s * (.30 + i * .25), .12, Z + .68 - i * .13)], [.09, .015], mat('C', rough=.45), flat=.4) for i in range(2)])
def unicorn_horn():
    o = tube([(0, -.36, Z + .46), (0, -.44, Z + .78), (0, -.52, Z + 1.10)], [.095, .06, .006], mat('#ffd98a', rough=.22, coat=.6, metal=.35), seg=30, steps=16, groove=.16, grooves=2, twist=22); return [o]
def feather(path, r, m, flat=.22, up=(0, 1, 0)): return tube(path, r, m, flat=flat, up=up, groove=.12, grooves=2)
def fm(t='A'): return mat(t, rough=.6, bump=.5, scale=8, stretch=(7, 7, .7), vary=.22, flow=True)
def owl_tufts(): return pair(lambda s: [feather([(s * .38, .0, Z + .42), (s * (.54 + i * .05), .02, Z + .60 - i * .04), (s * (.70 + i * .09), .03, Z + .84 - i * .12)], [.12, .11, .006], fm('AAC'[i] if i < 2 else 'B')) for i in range(3)])
def phoenix_crest(): return [feather([(i * .09, .02, Z + .52), (i * .20 + .04, .03, Z + .80 - abs(i) * .03), (i * .30 + .16, .03, Z + 1.10 - abs(i) * .10), (i * .33 + .30, .0, Z + 1.18 - abs(i) * .13)], [.06, .085, .07, .01], fm('ACBCA'[i + 2])) for i in (-2, 2, -1, 1, 0)] + pair(lambda s: [feather([(s * .58, .06, Z + .05 - i * .16), (s * .80, .08, Z + .10 - i * .22), (s * (1.0 - i * .05), .10, Z + .22 - i * .30)], [.07, .08, .006], fm('AB'[i])) for i in range(2)])
def griffin_ears(): return point_ears(.42, .50, .17, .20, 9000, .06) + [feather([(i * .07, -.12, Z + .55), (i * .14, .02, Z + .74), (i * .20, .16, Z + .84)], [.05, .07, .006], fm('C')) for i in (-1, 1, 0)]
def dolphin_fin(): return [fuse([tube([(0, .10, Z + .42), (.0, .16, Z + .70), (.10, .28, Z + .96)], [.24, .17, .02], flat=.32, up=(1, 0, 0), side=(0, 1, 0))], .016, 6, mat('A', rough=.22, coat=.45))]
def antennae(ball_t='C', stem='A'): return pair(lambda s: [tube([(s * .20, -.05, Z + .55), (s * .28, -.08, Z + .82), (s * .46, -.10, Z + 1.02)], [.030, .024, .022], mat(stem, rough=.5)), ball(.085, (s * .48, -.10, Z + 1.06), shiny(ball_t))])
def robot_aerial(): return [cone(.10, .08, .07, (0, .0, Z + .60), m=silver()), tube([(0, 0, Z + .60), (0, 0, Z + .86)], [.028, .024], silver()), ball(.085, (0, 0, Z + .92), mat('C', rough=.2, coat=.8, emit=.45))]


# ─── Tails ───────────────────────────────────────────────────────────────────
def fox_tail(): return tail([(-.20, .34, .52), (-.50, .46, .40), (-.90, .46, .50), (-1.10, .42, .92), (-.96, .40, 1.34)], [.09, .21, .29, .26, .02], tip=.36, length=.06)
def cat_tail(): return tail([(-.18, .34, .48), (-.55, .44, .34), (-.88, .44, .52), (-.86, .42, .92), (-1.10, .40, 1.18)], [.075, .085, .09, .085, .045], tip=.16, count=36000, length=.035)
def dog_tail(): return tail([(-.18, .34, .52), (-.50, .44, .60), (-.78, .42, .86), (-.82, .40, 1.12)], [.09, .115, .10, .015], tip=.30, count=30000, length=.06)
def squirrel_tail(): return tail([(-.18, .36, .40), (-.62, .48, .34), (-.98, .48, .78), (-.88, .46, 1.34), (-1.16, .44, 1.66), (-1.34, .42, 1.42)], [.10, .24, .30, .32, .24, .05], tip=.28, count=90000, length=.085)
def lion_tail(): return tail([(-.18, .34, .48), (-.56, .44, .32), (-.90, .44, .48), (-.96, .42, .90)], [.065, .06, .055, .05], tip=.0, count=20000, length=.022) + tail([(-.95, .42, .86), (-.98, .42, 1.02), (-1.04, .40, 1.20)], [.07, .135, .01], look=lambda v: dict(mask=np.tile((0., 1, 0), (len(v), 1))), count=16000, length=.09)
def otter_tail(): return tail([(-.18, .34, .44), (-.60, .46, .22), (-1.02, .46, .24), (-1.26, .42, .48)], [.16, .17, .13, .02], tip=.0, count=50000, length=.032)
def horse_tail(): m = mat('C', rough=.45, bump=.5, scale=9, stretch=(6, 6, .8), vary=.28, flow=True, coat=.1); return [tube([(-.16, .36, .68), (-.46 - i * .05, .46, .78 - i * .06), (-.74 - i * .06, .46, .50 - i * .07), (-.72 - i * .09 + .10 * math.sin(i * 2), .42, .10 + .05 * i)], [.05, .10, .11, .008], m, flat=.55, groove=.18, grooves=3) for i in range(5)]
def scaled_tail(spade=True):
    o = fuse([tube([(-.14, .34, .44), (-.55, .46, .24), (-.98, .46, .30), (-1.20, .42, .66), (-1.10, .40, .96)], [.20, .20, .15, .095, .04], seg=28)], .018, 5); P = np.array([tuple(p) for p in curve([(-.14, .34, .44), (-.55, .46, .24), (-.98, .46, .30), (-1.20, .42, .66), (-1.10, .40, .96)], 10)])
    paint(o, lambda v: dict(mask=abc(step(-(v[:, 2] - P[np.argmin(((v[:, None] - P[None]) ** 2).sum(2), 1)][:, 2]), .03, .05))), rough=.42, bump=.5, scale=30, coat=.2); out = [o]
    if spade: out.append(plate([(p.x, p.y) for p in curve([(0, .30, 0), (.17, .04, 0), (.07, -.02, 0), (0, -.1, 0), (-.07, -.02, 0), (-.17, .04, 0)], 6, True)], .03, mat('B', rough=.45), .03, (-1.08, .40, .98), (math.pi / 2, 0, -.2)))
    for i, k in enumerate((.18, .36, .52, .68)): p = P[int(k * (len(P) - 1))]; r = .19 - .1 * k; out.append(tube([p + np.array((0, 0, r * .8)), p + np.array((-.05, 0, r + .11))], [.055, .006], mat('B' if spade else 'C', rough=.45), flat=.5))
    return out
def phoenix_tail(): return [feather([(-.10, .36, .50), (-.44 - i * .05, .46, .44 + i * .08), (-.84 - i * .02, .46, .40 + i * .22), (-1.14 + i * .06, .42, .56 + i * .30)], [.05, .10, .13, .012], fm('ABCBA'[i])) for i in range(5)]
def bun_tail(): return tail([(-.30, .42, .42), (-.44, .48, .46), (-.56, .48, .52)], [.15, .19, .12], tip=.0, count=26000, length=.075)


def horse_mane():
    """The forelock between the ears and the mane falling behind one cheek."""
    m = mat('C', rough=.45, bump=.4, scale=9, stretch=(6, 6, .8), vary=.2, flow=True, coat=.15); o = []
    for i, a in enumerate((-.30, -.16, .0, .15, .30, .44)): o.append(tube([skull_at(a * .5, 1.45, .04), skull_at(a * .9, 1.02, .13), skull_at(a * 1.25 + .05, .70, .10), skull_at(a * 1.5 + .10, .46 - .07 * (i % 2), .05)], [.10, .125, .09, .008], m, flat=.55, groove=.16, grooves=3))
    for i in range(6): e = 1.15 - i * .26; o.append(tube([skull_at(1.35, e + .12, .02), skull_at(1.42, e - .06, .16), skull_at(1.40, e - .34, .15), skull_at(1.30, e - .58, .10)], [.09, .13, .10, .008], m, flat=.6, groove=.16, grooves=3))
    return o
