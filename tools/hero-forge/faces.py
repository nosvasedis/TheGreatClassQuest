"""Expressive faces. The white, the iris, the lid, the lashes, the brows and the mouth of a hero are separate pictures,
so every shape of eye goes with every iris, a hero can look round, and a feeling is a lid, a brow and a mouth.
In the iris and the lids, A is the eye on our left and B the one on our right: two colours are possible."""
from beasts import *

SHAPES = {'round': (.140, .172, 0, 1, 1), 'almond': (.156, .150, .22, 1, .86), 'soft': (.148, .160, 0, .88, 1), 'big': (.158, .196, 0, 1, 1), 'droop': (.150, .160, -.20, .92, 1), 'button': (.108, .128, 0, 1, 1)}


def eye_frame(s):
    az, el = s * EYE_AZ, EYE_EL; mid = skull_at(az, el); n = Vector((math.sin(az) * .82, -math.cos(az), .02)).normalized(); r = Vector((0, 0, 1)).cross(-n).normalized() * -1; r = r if r.x > 0 else -r; u = r.cross(-n).normalized(); u = u if u.z > 0 else -u; return mid, n, r, u


def lay(s, x, z, lift, shape=(.140, .172)):
    """Points of the eye's own bulging surface, x and z measured from its middle."""
    mid, n, r, u = eye_frame(s); m = np.sqrt((x / shape[0]) ** 2 + (z / shape[1]) ** 2); up = .062 * np.clip(1 - m ** 2, 0, 1) ** .75 - .006 + lift; P = np.array(mid)[None] + x[:, None] * np.array(r) + z[:, None] * np.array(u); d = P - np.array(SKULL); d /= np.linalg.norm(d, axis=1, keepdims=True); return skull_shape(d) + np.array(SKULL) + d * (up[:, None] + .002)


def outline(shape, u, t, s):
    w, h, tilt, top, low = SHAPES[shape]; x, z = u * w, t * h; z = np.where(t > 0, z * top, z * low); return x, z + tilt * x * s


def disc(n=130):
    g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); r = np.sqrt(u ** 2 + t ** 2); k = np.where(r > 1, 1 / np.maximum(r, 1e-6), 1); return (u * k).ravel(), (t * k).ravel(), [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]


def white(shape):
    out = []; u, t, f = disc()
    for s in (-1, 1):
        x, z = outline(shape, u, t, s); o = mesh(lay(s, x, z, 0, SHAPES[shape][:2]), f); alb = np.tile((.97, .955, .95), (len(x), 1)) * (1 - .42 * step(t, .10, .95))[:, None]; out.append(paint(o, lambda v: dict(alb=alb, fixed=np.ones(len(v))), mat(painted=True, rough=.10, coat=.55, spec=.35)))
    return out


def iris(style):
    """The coloured part with its pupil and its light. In 'sun' and 'galaxy' something in it is always gold or white."""
    out = []; u, t, f = disc(110); R = .128
    for s in (-1, 1):
        x, z = u * R - .0084, t * R * 1.18 + .004; o = mesh(lay(s, x, z, .004), f); r = np.sqrt(u ** 2 + t ** 2); a = np.arctan2(t, u); soft = lambda q, e=.035: 1 - step(q, -e, e)
        pupil = {'round': lambda: soft(r - .55), 'slit': lambda: soft(np.abs(u) - .22 * np.sqrt(np.clip(1 - (t / .88) ** 2, 0, 1)) + (np.abs(t) > .88)), 'star': lambda: soft(r - (.50 + .20 * np.cos(5 * (a - math.pi / 2))) * 1.02), 'heart': lambda: soft(((u / .60) ** 2 + ((t + .02) / .56 - .62 * np.sqrt(np.abs(u) / .60)) ** 2) - .82, .10), 'sparkle': lambda: soft(r - .66), 'galaxy': lambda: soft(r - .42), 'flower': lambda: soft(r - .28), 'sun': lambda: soft(r - .40), 'swirl': lambda: soft(np.abs(((a / (2 * math.pi) + r * 1.9) % 1) - .5) - .17, .05) * (r < .82) * (r > .06) + (r <= .1), 'deep': lambda: soft(r - .84), 'moon': lambda: np.clip(soft(r - .58) - soft(np.sqrt((u - .26) ** 2 + (t - .16) ** 2) - .44), 0, 1), 'dots': lambda: soft(r - .34) + sum(soft(np.sqrt((u - .64 * math.cos(q)) ** 2 + (t - .64 * math.sin(q)) ** 2) - .11) for q in np.arange(6) * math.pi / 3)}[style](); pupil = np.clip(pupil, 0, 1)
        gold_ = np.zeros_like(r); milk = np.zeros_like(r)
        if style == 'sun': gold_ = soft(r - (.54 + .17 * np.abs(np.cos(a * 5)))) * (1 - pupil)
        if style == 'galaxy':
            for q, (p, k) in enumerate(((.7, .72), (1.9, .58), (2.7, .8), (3.6, .62), (4.4, .76), (5.3, .6), (5.9, .82))): milk = np.maximum(milk, soft(np.sqrt((u - k * math.cos(p)) ** 2 + (t - k * math.sin(p)) ** 2) - (.045 + .03 * (q % 3 == 0)), .03))
        light = np.ones_like(r)
        if style == 'flower': light = .55 + .95 * soft(r - (.62 + .22 * np.cos(6 * a)), .06)
        limb = step(r, .80, 1); low = step(-t, -.55, .8); tone = (.40 + 1.05 * low) * (1 - .55 * limb) * (1 + .10 * np.sin(a * 17) + .06 * np.sin(a * 31 + 2)) * light
        def dab(cx, cz, w, h): return 1 - step(np.sqrt(((u - cx) / w) ** 2 + ((t - cz) / h) ** 2), .82, 1)
        glint = dab(-.28, .44, .27, .28) + .9 * dab(.33, -.38, .135, .135)
        if style in ('sparkle', 'deep'): glint = glint * 1 + dab(-.30, .40, .34, .34) + .85 * dab(.42, .30, .10, .10) + .8 * dab(-.10, -.55, .30, .14) * (style == 'sparkle')
        glint = np.clip(glint + milk * .95, 0, 1); own = (1 - pupil) * (1 - glint) * (1 - gold_); alb = np.repeat(np.clip(tone, 0, 1.5)[:, None], 3, 1) * own[:, None] + pupil[:, None] * np.array((.018, .012, .03)) * (1 - glint)[:, None] + gold_[:, None] * np.array((1, .68, .16)) * (1 - glint)[:, None] + glint[:, None] * 1.0
        m = np.zeros((len(u), 3)); m[:, 0 if s < 0 else 1] = own; out.append(paint(o, lambda v: dict(mask=m, alb=alb, fixed=(own < .5).astype(np.float32)), mat(painted=True, rough=.10, coat=.55, spec=.35)))
    return out


def eyelash(shape, long_=False):
    out = []
    for s in (-1, 1):
        a = np.radians(np.linspace(188, -8, 14) if s > 0 else np.linspace(-8, 188, 14)); x, z = outline(shape, np.cos(a) * 1.02, np.sin(a) * 1.02, s); P = [Vector(p) for p in lay(s, x, z, .012, SHAPES[shape][:2])]; mid, n, r, u = eye_frame(s); e = P[-1] + r * s * .03 + u * .02; P.append(on_skull(e, .012)); m = mat(LASH, rough=.6); out.append(tube(P, [.004, .012, .017, .0195, .017, .003], m, steps=4))
        if long_:
            for i, (k, L, w) in enumerate(((13, .10, 1.0), (11, .095, .75), (9, .075, .5))): b = P[k]; out.append(tube([b, b + r * s * L * w * .55 + u * L * .35 + n * .012, b + r * s * L * w + u * L * .95 + n * .015], [.011, .009, .001], m, steps=4, seg=10))
    return out


LIDS = {'sleepy': lambda u, s: .12 - .10 * u ** 2, 'brave': lambda u, s: .56 + .30 * u * s, 'gentle': lambda u, s: .66 - .22 * u * s, 'proud': lambda u, s: .52 + .0 * u}
def lid(shape, kind):
    """A lid lies over the eye in the colour of the face round it."""
    out = []; n, q = 60, 14; U = np.linspace(-1, 1, n)
    for s in (-1, 1):
        m = skin('A' if s < 0 else 'B', bump=.05, scale=46); w, h = SHAPES[shape][:2]
        def sheet(cut, upper=True):
            v = []; edge = np.sqrt(np.clip(1 - U ** 2, 0, 1)) * 1.05
            for k in range(q): f = k / (q - 1); lo = np.minimum(cut, edge) if upper else -edge; hi = edge if upper else np.maximum(cut, -edge); x, z = outline(shape, U * 1.045, lo + (hi - lo) * f, s); v.append(lay(s, x, z, .018 + .012 * math.sin(f * math.pi), (w * 1.05, h * 1.05)))
            V = np.stack(v, 1).reshape(-1, 3); return mesh(V, [(i * q + j, (i + 1) * q + j, (i + 1) * q + j + 1, i * q + j + 1) for i in range(n - 1) for j in range(q - 1)], m), [Vector(p) for p in (v[0] if upper else v[-1])]
        if kind == 'smile':   # the cheek pushes the lower lid up
            o, line = sheet(-.42 + .16 * (1 - U ** 2), False); out += [o, tube(line[4:-4:4], [.003, .006, .007, .006, .003], mat(LASH, rough=.7), steps=3, seg=8)]
        else:
            o, line = sheet(LIDS[kind](U, s) * np.sqrt(np.clip(1 - U ** 2, 0, 1)) ** .3); line = line if s > 0 else line[::-1]; mid, nn, r, u = eye_frame(s); line.append(line[-1] + r * s * .03 + u * .012); out += [o, tube(line[::4] + [line[-1]], [.006, .015, .019, .020, .016, .003], mat(LASH, rough=.6), steps=3, seg=12)]
    return out


BROW = {'natural': (1, 1), 'bold': (1.75, 1.05), 'thin': (.55, 1.0), 'short': (1.5, .55), 'bushy': (1.5, 1.05)}
TILT = {'calm': (0, 0, .035), 'brave': (-.16, -.05, .010), 'gentle': (.09, .02, .03), 'up': (0, .085, .055), 'worried': (.19, .035, .012), 'raised': (0, .02, .04)}
def brow(style, tilt):
    k, wide = BROW[style]; a, lift, bend = TILT[tilt]; out = []
    for s in (-1, 1):
        l, b, ti = (lift + .085, bend + .02, 0) if tilt == 'raised' and s > 0 else ((lift - .035, .02, -.08) if tilt == 'raised' else (lift, bend, a)); at = lambda q: skull_at(s * (EYE_AZ + .02) + s * q * .19 * wide, EYE_EL + .385 + l - ti * q * .9 + b * (1 - q * q) - .02 * q, .012); m = mat('A', rough=.7, bump=.4, scale=60)
        if style == 'bushy': out += [tube([at(q), at(q + .16) + Vector((0, 0, .035)), at(q + .34) + Vector((0, 0, .02))], [.016, .021, .002], m, seg=10, steps=3) for q in np.linspace(-1, .72, 12)]
        else: out.append(tube([at(q) for q in (-1, -.5, 0, .5, 1)], [.012 * k, .026 * k, .028 * k, .022 * k, .005], m, flat=.55))
    return out


# ─── Mouths ──────────────────────────────────────────────────────────────────
TONGUE = '#ee7f8c'
def lick(at, w=.05, h=.085, turn=.12): return ball(1, at, mat(TONGUE, rough=.35, coat=.3), (w, .022, h), (.15, turn, 0), 28)
def fang(at, r=.018, h=.05): return cone(0, r, h, at, m=mat('#fffaf0', rough=.25), bevel=0, seg=20)
def human_mouth(kind, y=-.52):
    line = mat('#6d2a2c', rough=.5); lip = lambda ww, dd, r=.013, up=0, x=0: tube([skull_at(x + q * ww, y + dd * q * q - dd * .5 + up, .006) for q in (-1, -.6, -.2, .2, .6, 1)], [.004, r * .85, r, r * .85, .004], line, steps=6)
    if kind == 'tongue': return [lip(.17, .075), lick(skull_at(.055, y - .10, .016))]
    if kind == 'fang': return [lip(.16, .07), fang(skull_at(.085, y - .045, .014))]
    if kind == 'pout': return [lip(.115, -.085)]
    if kind == 'line': return [lip(.12, .012)]
    if kind == 'cat': return [lip(.075, .085, x=-.075), lip(.075, .085, x=.075)]
    if kind == 'whistle': return [ring(.034, .015, (0, 0, 0), m=mat('#c9575f', rough=.4))]
    if kind == 'wobble': return [tube([skull_at(-.13 + .26 * k / 8, y + .022 * math.cos(k * math.pi / 1.33), .006) for k in range(9)], [.004, .012, .013, .012, .004], line, steps=5)]
    n = 60; g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); r = np.sqrt(u ** 2 + t ** 2); k = np.where(r > 1, 1 / np.maximum(r, 1e-6), 1); u, t = (u * k).ravel(), (t * k).ravel(); W, H = {'beam': (.215, .115), 'gap': (.19, .125)}[kind]; z = np.where(t > 0, t * H * .10, t * H * .85) + .16 * W * u ** 2 + .02; el = y + z; d = np.stack([np.sin(u * W) * np.cos(el), -np.cos(u * W) * np.cos(el), np.sin(el)], 1); o = mesh(skull_shape(d) + np.array(SKULL) + d * .007, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)])
    if kind == 'beam': alb = np.tile((.96, .95, .93), (len(u), 1)) * (1 - .30 * step(np.abs(np.abs((u * 4) % 1 - .5) - .5), .035, 0))[:, None] * (1 - .35 * (1 - step(np.abs(t + .42 - .12 * u ** 2), .02, .05)))[:, None]
    else: alb = np.tile((.16, .025, .04), (len(u), 1)); q = 1 - step(np.sqrt((u / .62) ** 2 + ((t + .95) / .62) ** 2), .85, 1); alb = alb * (1 - q[:, None]) + q[:, None] * np.array((.78, .20, .22)); q = step(t, -.20, -.12) * (1 - step(np.abs(u), .62, .70)) * step(np.abs(u), .07, .10); alb = alb * (1 - q[:, None]) + q[:, None] * .93
    alb *= (1 - .5 * step(np.sqrt(u ** 2 + t ** 2), .88, 1))[:, None]; paint(o, lambda v: dict(alb=alb, fixed=np.ones(len(v))), mat(painted=True, rough=.35, spec=.3)); return [o]
def whistle(): o = human_mouth('whistle')[0]; bpy.context.view_layer.update(); p = skull_at(0, -.52, .008); n = (p - SKULL).normalized(); o.matrix_world = Matrix.Translation(p) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4(); h = ball(.03, tuple(p), mat('#3a0d16', rough=.6), (1, .3, 1)); return [o, h]


def beast_mouth(who, kind):
    """The muzzles' own ways to feel."""
    y, z, k = MUZZLES[who]; z += Z; line = mat('#3a2226', rough=.5); w = .115 * k; out = []; low, end = {'tongue': (-.035, .018), 'fang': (-.035, .018), 'pout': (-.018, -.062), 'line': (-.022, -.020), 'smirk': (-.032, .018), 'laugh': (-.030, .045)}[kind]
    for s in (-1, 1): e = end - (.030 if kind == 'smirk' and s < 0 else -.022 if kind == 'smirk' else 0); out.append(tube([(0, y - .030, z + .015), (s * w * .30, y - .026, z + low * k), (s * w * .8, y + .008, z + (low + e) * .5 * k if kind in ('pout', 'line') else z - .035 * k), (s * w * 1.2, y + .055, z + e)], [.010, .0135, .0125, .003], line, steps=6))
    if kind == 'tongue': out.append(lick((.02, y - .012, z - .085 * k), .044 * k, .062 * k))
    if kind == 'fang': out += [fang((s * w * .62, y - .022, z - .058 * k), .014 * k, .042 * k) for s in (-1, 1)]
    if kind == 'laugh':
        out.insert(0, maw((0, y + .014, z - .022 * k), .118 * k, .05, .150 * k))
    return out


def snout(who, kind):
    y, z, W = {'dragon': (-.80, -.335, .20), 'dino': (-.80, -.345, .25), 'horse': (-.89, -.462, .13), 'dolphin': (-.80, -.265, .17)}[who]; z += Z; line = mat('#3a2226', rough=.5); bow = {'pout': -.075, 'line': .008, 'laugh': .10}.get(kind, .085); lean = .035 if kind == 'smirk' else 0; F_ = lambda k: (y - .165 * max(0, 1 - k ** 2) ** .5 * (1 if who != 'horse' else .55) + .06 * abs(k), z + bow * k * k - .012 + lean * k); out = [tube([(W * k, *F_(k)) for k in (-1.12, -.8, -.4, 0, .4, .8, 1.12)], [.003, .012, .013, .013, .013, .012, .003], line, steps=6)]
    if kind == 'laugh':
        out.insert(0, maw((0, y - .108, z - .010), W * .84, .085, .160))
    if kind == 'tongue': out.append(lick((W * .25, y - .160 * (1 if who != 'horse' else .6), z - .07), .042, .062))
    if kind == 'fang' or who == 'dragon': out += [fang((s * W * .62, F_(.62)[0] - .008, z - .018 + (0 if kind != 'fang' else -.012)), .018, .05 if kind != 'fang' else .07) for s in (-1, 1)]
    return out


def visor(kind):
    """What a robot can say with light."""
    m = mat('A', rough=.4, emit=1.0); e = 3.0
    def at(az, el): d = np.array([[math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)]]); q = d / (np.array(SKULL_R) * (1, 1, .97)); return Vector((d * ((np.abs(q) ** e).sum(1) ** (-1 / e))[:, None] * .97 + np.array(SKULL) + d * .03)[0])
    L = lambda P, r=(.012, .017, .018, .017, .012), c=False: tube([at(*p) for p in P], list(r), m, flat=.5, steps=5, closed=c)
    def both(fn): return [x for s in (-1, 1) for x in fn(s * .34, s)]
    if kind == 'm_laugh': return [L([(-.17, -.355), (-.10, -.47), (0, -.50), (.10, -.47), (.17, -.355), (0, -.365)], (.016, .016), True)]
    if kind == 'm_pout': return [L([(-.13, -.47), (-.07, -.425), (0, -.41), (.07, -.425), (.13, -.47)])]
    if kind == 'm_line': return [L([(-.13, -.43), (0, -.43), (.13, -.43)], (.014, .016, .014))]
    if kind == 'm_smirk': return [L([(-.13, -.45), (-.04, -.46), (.06, -.44), (.15, -.375)])]
    if kind == 'm_tongue': return [L([(-.15, -.40), (0, -.455), (.15, -.40)], (.012, .017, .012)), L([(.0, -.45), (.01, -.51), (.05, -.52), (.075, -.50), (.075, -.44)], (.012, .012))]
    if kind == 'm_fang': return [L([(-.17, -.42)] + [(-.17 + .34 * i / 8, -.42 - .035 * (i % 2)) for i in range(1, 8)] + [(.17, -.42)], (.012, .012))]
    if kind == 'square': return both(lambda c, s: [plate([(-.07, -.10), (.07, -.10), (.07, .10), (-.07, .10)], .02, m, .022, tuple(at(c, -.09)), (math.pi / 2, 0, c * .8))])
    if kind == 'star': return both(lambda c, s: [plate(round_star(.125, .07), .02, m, .012, tuple(at(c, -.09)), (math.pi / 2, 0, c * .8))])
    if kind == 'heart': return both(lambda c, s: [plate([(x * .115, y * .115) for x, y in HEART[:18] + HEART[23:]], .02, m, .004, tuple(at(c, -.09)), (math.pi / 2, 0, c * .8))])
    if kind == 'ring': return both(lambda c, s: [L([(c + .085 * math.cos(a), -.09 + .115 * math.sin(a)) for a in np.arange(10) * math.pi / 5], (.017, .017), True)])
    if kind == 'bars': return both(lambda c, s: [L([(c - .10, -.09 + i * .06), (c + .10, -.09 + i * .06)], (.014, .014)) for i in (-1, 0, 1)])
    if kind == 'brave': return both(lambda c, s: [L([(c - s * .11, -.10), (c + s * .11, -.02), (c + s * .09, -.15), (c - s * .06, -.18)], (.017, .017), True)])
    if kind == 'gentle': return both(lambda c, s: [L([(c - s * .10, .0), (c + s * .11, -.08), (c + s * .07, -.17), (c - s * .08, -.16)], (.017, .017), True)])
    return both(lambda c, s: [L([(c - .11, -.08), (c + .11, -.08)], (.026, .026))])


# ─── Small signs: painted on the cheeks, cut in gold on a pendant ────────────
HEART = [(16 * math.sin(a) ** 3 / 16, (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a) + 2) / 16) for a in np.arange(40) * math.pi / 20]
def oval(cx, cy, a, b, turn=0, n=20): return [(cx + math.cos(q) * a * math.cos(turn) - math.sin(q) * b * math.sin(turn), cy + math.cos(q) * a * math.sin(turn) + math.sin(q) * b * math.cos(turn)) for q in np.arange(n) * 2 * math.pi / n]
def smooth(P, k=4): return [(p.x, p.y) for p in curve([(a, b, 0) for a, b in P], k, True)]
def polar_(n, r0, r1, size, w): return [oval(math.cos(a) * r0, math.sin(a) * r0, size, w, a) for a in np.arange(n) * 2 * math.pi / n + math.pi / 2]
def bar(x0, y0, x1, y1, w): d = math.hypot(x1 - x0, y1 - y0); a, b = -(y1 - y0) / d * w, (x1 - x0) / d * w; return [(x0 + a, y0 + b), (x1 + a, y1 + b), (x1 - a, y1 - b), (x0 - a, y0 - b)]
def moved(P, x, y, k=1, a=0): return [(x + k * (p * math.cos(a) - q * math.sin(a)), y + k * (p * math.sin(a) + q * math.cos(a))) for p, q in P]
SIGNS = {
    'heart': [(HEART, 0)], 'star': [(round_star(1, .56), 0)], 'daisy': [*[(p, 0) for p in polar_(8, .60, 1, .38, .20)], (oval(0, 0, .30, .30), 1)], 'comet': [(moved(round_star(.62, .34), .38, .34), 0), *[(bar(.12 + i * .16, .06 - i * .16, -.72 + i * .22, -.62 - i * .16, .075), 1) for i in (-1, 0, 1)]],
    'clover': [*[(moved(HEART, .46 * math.cos(a), .46 * math.sin(a) + .1, .42, a - math.pi / 2), 0) for a in np.arange(4) * math.pi / 2 + math.pi / 4], (bar(.02, .0, .22, -.95, .07), 0)], 'snowflake': [(bar(0, 0, math.cos(a), math.sin(a), .07), 0) for a in np.arange(6) * math.pi / 3 + math.pi / 6] + [(bar(.55 * math.cos(a), .55 * math.sin(a), .55 * math.cos(a) + .34 * math.cos(a + q), .55 * math.sin(a) + .34 * math.sin(a + q), .06), 0) for a in np.arange(6) * math.pi / 3 + math.pi / 6 for q in (-.9, .9)],
    'butterfly': [(oval(s * .50, .34, .52, .36, s * .7), 0) for s in (-1, 1)] + [(oval(s * .38, -.38, .36, .28, -s * .7), 0) for s in (-1, 1)] + [(oval(0, 0, .09, .62), 1)], 'paw': [(smooth([(0, .12), (.42, -.22), (.40, -.62), (0, -.50), (-.40, -.62), (-.42, -.22)]), 0)] + [(oval(x, y, .19, .26, -x * .5), 0) for x, y in ((-.72, .12), (-.27, .56), (.27, .56), (.72, .12))],
    'sun': [(oval(0, 0, .50, .50), 1)] + [(moved([(-.15, 0), (.15, 0), (0, .36)], .62 * math.cos(a), .62 * math.sin(a), 1, a - math.pi / 2), 0) for a in np.arange(8) * math.pi / 4], 'planet': [(oval(0, 0, .56, .56), 0), (oval(0, 0, 1.05, .19, .36), 1)], 'shell': [(moved(oval(0, .5, .19, .62), .0, -.45, 1, a), 0) for a in np.linspace(-1.0, 1.0, 5)] + [(bar(-.30, -.55, .30, -.55, .12), 1)], 'berry': [(oval(-.40, -.38, .36, .36), 0), (oval(.42, -.46, .36, .36), 0), (bar(-.36, -.1, .12, .72, .05), 1), (bar(.40, -.15, .12, .72, .05), 1), (oval(.46, .70, .36, .17, .2), 1)],
    'moon': [(smooth([(.35, .92), (-.38, .82), (-.88, .18), (-.76, -.55), (-.10, -.95), (.58, -.78), (.0, -.50), (-.28, .05), (-.08, .58)]), 0)], 'bolt': [([(.20, 1.0), (-.62, -.12), (-.06, -.12), (-.26, -1.0), (.62, .20), (.08, .20)], 0)], 'leaf': [(smooth([(0, 1), (.52, .35), (.46, -.40), (0, -.82), (-.46, -.40), (-.52, .35)]), 0), (bar(0, .6, 0, -1.05, .05), 1)], 'note': [(oval(-.36, -.62, .36, .27, .3), 0), (bar(-.06, -.6, -.06, .85, .08), 0), (smooth([(-.10, .92), (.55, .60), (.62, .10), (.38, .34), (-.10, .48)]), 0)],
    # the four guilds and the eight Hero Classes
    'dragon_flame': [(smooth([(.05, 1.05), (.50, .35), (.66, -.30), (.32, -.88), (-.32, -.88), (-.66, -.30), (-.42, .12), (-.20, -.05), (-.14, .50)]), 0), (smooth([(.02, .10), (.26, -.38), (.12, -.74), (-.20, -.72), (-.26, -.36)]), 1)], 'owl_wisdom': [(smooth([(-.78, .92), (-.30, .66), (.30, .66), (.78, .92), (.76, 0), (.40, -.76), (0, -.95), (-.40, -.76), (-.76, 0)]), 0), (oval(-.33, .20, .27, .27), 1), (oval(.33, .20, .27, .27), 1), ([(-.12, -.06), (.12, -.06), (0, -.38)], 1)], 'phoenix_rising': [(smooth([(s_ * x, y) for x, y in ((.06, -.05), (.34, .22), (.50, .86), (.66, .52), (.84, .74), (.86, .38), (1.02, .44), (.84, .02), (.52, -.26), (.12, -.38))]), 0) for s_ in (-1, 1)] + [(smooth([(0, .98), (.17, .76), (.12, .48), (.24, .10), (.14, -.36), (.0, -.5), (-.14, -.36), (-.24, .10), (-.12, .48), (-.17, .76)]), 1)] + [(smooth([(q * .10, -.40), (q * .42 + .07, -1.02), (q * .42 - .09, -.98), (q * .02 - .05, -.42)]), 0) for q in (-1, 0, 1)],
    'guardian': [(smooth([(0, 1), (.42, .82), (.82, .74), (.78, -.05), (.48, -.62), (0, -1), (-.48, -.62), (-.78, -.05), (-.82, .74), (-.42, .82)]), 0), (moved(HEART, 0, .02, .42), 1)], 'sage': [(oval(0, .22, .66, .66), 0), ([(-.62, -.62), (.62, -.62), (.76, -1), (-.76, -1)], 1), (moved(round_star(.32, .16), -.1, .3), 1)], 'paladin': [([(-.11, -.35), (-.11, .72), (0, 1), (.11, .72), (.11, -.35)], 0), (bar(-.42, -.36, .42, -.36, .10), 1), (bar(0, -.36, 0, -.95, .09), 1)] + [(oval(s * (.52 + i * .10), .30 - i * .20, .42 - i * .08, .11, s * .5), 0) for s in (-1, 1) for i in range(3)],
    'artificer': [(smooth([((.92 if k % 4 in (0, 1) else .66) * math.cos(k * math.pi / 16), (.92 if k % 4 in (0, 1) else .66) * math.sin(k * math.pi / 16)) for k in range(32)], 2), 0), (oval(0, 0, .30, .30), 1)], 'scholar': [([(-1, .52), (-.5, .70), (0, .50), (.5, .70), (1, .52), (1, -.60), (.5, -.44), (0, -.66), (-.5, -.44), (-1, -.60)], 0), (bar(0, .5, 0, -.64, .06), 1)], 'vanguard': [(bar(-.62, 1, -.62, -1, .08), 1), (smooth([(-.52, .82), (.10, .92), (.92, .66), (.58, .30), (.92, -.12), (.10, .06), (-.52, -.06)], 3), 0)], 'nomad': [([(0, 1), (.20, .20), (1, 0), (.20, -.20), (0, -1), (-.20, -.20), (-1, 0), (-.20, .20)], 0), (oval(0, 0, .16, .16), 1)], 'patron': [(moved(HEART, 0, .34, .60), 0), (smooth([(-.95, -.30), (-.40, -.50), (.40, -.50), (.95, -.30), (.62, -.86), (-.62, -.86)]), 1)]
}
SIGNS['grizzly_might'] = [(moved(p, 0, 0, 1), k) for p, k in SIGNS['paw']]
def sign(name, r, mats, thick=.012, bevel=.006): return [plate([(a * r, b * r) for a, b in P], thick, mats[k], bevel, (0, -k * thick * .8, 0)) for P, k in SIGNS[name]]
def emblem(guild, r):
    """The real emblem of a guild (assets/<guild>.webp) as a gently domed medal that looks at -Y."""
    import os
    path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', guild.replace('_', '') + '.webp')); n = 41; g = np.linspace(-1, 1, n); v = [(x * r, -(1 - (x * x + z * z) / 2) * r * .16, z * r) for z in g for x in g]
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]; o = mesh(v, f, mat('#ffffff', picture=path, rough=.4, spec=.2)); a = o.data.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [c for z in g for x in g for c in ((x + 1) / 2, (z + 1) / 2, 0)]); return o
def put_on(objs, place): bpy.context.view_layer.update(); [setattr(o, 'matrix_world', place @ o.matrix_world) for o in objs]; return objs


def cheek(name):
    out = []
    if name == 'freckles': return [ball(1, tuple(skull_at(s * a, e, .001)), mat('#a55a3a', rough=.6), (.014, .006, .012), (0, 0, s * a), 12) for s in (-1, 1) for a, e in ((.40, -.38), (.50, -.34), (.60, -.39), (.46, -.44), (.56, -.45))]
    if name == 'rosy': m = mat('A', rough=.8, alpha=.5); return [x for s in (-1, 1) for x in put_on([ball(1, (0, 0, 0), m, (.115, .012, .080))], spot_at(s * .66, -.36, .004))]
    if name == 'stripes': return [tube([skull_at(s * .58, -.24 - i * .085, .008), skull_at(s * .74, -.25 - i * .075, .010), skull_at(s * .92, -.22 - i * .065, .006)], [.006, .018, .003], mat('A', rough=.5), flat=.4) for s in (-1, 1) for i in range(3)]
    if name == 'warrior': return [tube([skull_at(s * (.50 + i * .10), -.20 - i * .02, .008), skull_at(s * (.50 + i * .10), -.44 + i * .02, .008)], [.022, .022], mat('A', rough=.5), flat=.35) for s in (-1, 1) for i in range(2)]
    m = [mat('A', rough=.45, coat=.3), mat('#fff4d8', rough=.45, coat=.3)]
    for s in (-1, 1): out += put_on(sign(name, .066, m, .006, .003), spot_at(s * .66, -.36, .010))
    return out
def spot_at(az, el, out=0): p = skull_at(az, el, out); n = (skull_at(az, el, .1) - skull_at(az, el, 0)).normalized(); x = Vector((0, 0, 1)).cross(-n).normalized() * -1; x = x if x.x * math.cos(az) >= 0 else -x; z = x.cross(-n); z = z if z.z > 0 else -z; return Matrix.Translation(p) @ Matrix((x, -n, z)).transposed().to_4x4()


def charm(name):
    """A pendant: chain, gold rim, enamel in A, the sign in gold."""
    c = Vector((0, -.45, .90)); chain = [tube([(s * .20, -.16, 1.17), (s * .16, -.30, 1.10), (s * .085, -.40, 1.01), (s * .02, -.445, .965)], [.013, .013], gold(), steps=8, seg=10) for s in (-1, 1)]; big = name in ('guardian', 'sage', 'paladin', 'artificer', 'scholar', 'vanguard', 'nomad', 'patron'); R = .098 if big else .086
    face = [cone(R, R, .030, tuple(c), (math.pi / 2, 0, 0), gold(), bevel=.010), cone(R - .016, R - .016, .012, (0, c.y - .014, c.z), (math.pi / 2, 0, 0), mat('A', rough=.18, coat=1), bevel=.004), ring(.020, .007, (0, c.y + .004, c.z + R + .010), (0, math.pi / 2, 0), gold())]
    if name in ('dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'): return chain + put_on([cone(.106, .106, .026, (0, .008, 0), (math.pi / 2, 0, 0), gold(), bevel=.008), emblem(name, .135)], Matrix.Translation((0, -.462, .885)))
    if big: face += [ball(.013, (R * 1.08 * math.sin(a), c.y, c.z + R * 1.08 * math.cos(a)), mat('B', rough=.15, coat=1), seg=14) for a in np.arange(8) * math.pi / 4 + math.pi / 8]
    s = sign(name, (R - .028), [mat('#ffd976', rough=.26, metal=.6, coat=.4), mat('#fff6df', rough=.3, coat=.4)], .010, .003); return chain + face + put_on(s, Matrix.Translation((0, c.y - .030, c.z)))


def glass_cloth(o, n=20, high=.105, up=(1.22, .80)):
    """Diamonds of the guild's own window: A with panes of a lighter A and a few of B, and gold lines between them."""
    def look(v):
        a = np.arctan2(v[:, 1] / .80, v[:, 0]) / (2 * math.pi) * n; z = (v[:, 2] - up[1]) / high; p, q = a + z, a - z; ip, iq = np.floor(p), np.floor(q); fp, fq = p - ip, q - iq; line = np.minimum(np.minimum(fp, 1 - fp), np.minimum(fq, 1 - fq)); g = 1 - step(line, .045, .085); pick_ = (ip * 7 + iq * 3) % 5; b = (pick_ == 1) * (1 - g)
        return dict(mask=np.stack([1 - g - b, b, g], 1))
    paint(o, look, rough=.48, coat=.18, sheen=.3)
def mantle(guild):
    """What a guild gives its heroes: a short mantle of the glass of its window, with the guild's sign as its clasp."""
    o = turned([(.60, .80), (.55, .90), (.43, 1.03), (.30, 1.13), (.21, 1.22)], None, seg=420, steps=22, ripple=.028, folds=9, squash=.80, thick=.026, phase=.6); glass_cloth(o)
    out = [o, tube([(math.cos(a) * (.605 + .028 * (math.sin(a * 9 + .6) + .45 * math.sin(a * 15 + 2.3))), math.sin(a) * .80 * (.605 + .028 * (math.sin(a * 9 + .6) + .45 * math.sin(a * 15 + 2.3))), .80) for a in np.arange(120) * math.pi / 60], .017, gold(), closed=True, steps=2), turned([(.285, 1.10), (.30, 1.16), (.255, 1.225)], mat('#fff6ea', rough=.95, bump=.8, scale=26, sheen=.7), ripple=.012, folds=13, squash=.92, thick=.05)]
    for s in (-1, 1): out += [ball(.036, (s * .205, -.335, 1.08), gem('A')), ring(.040, .012, (s * .205, -.342, 1.08), (math.pi / 2, 0, 0), gold())]
    return out + put_on([cone(.142, .142, .030, (0, .008, 0), (math.pi / 2, 0, 0), gold(), bevel=.010), emblem(guild, .180)], Matrix.Translation((0, -.475, 1.03)) @ Matrix.Rotation(-.20, 4, 'X'))


def badge(guild):
    """The badge every member wears on the chest: enamel in the guild's colour, its sign, and two ribbons."""
    face = Matrix.Translation((-.262, -.445, .815)) @ Matrix.Rotation(-.50, 4, 'Z') @ Matrix.Rotation(-.10, 4, 'X'); r = .150
    bits = [tube([(s * .035, .012, -.06), (s * .068, .004, -.17), (s * .078, .006, -.255)], [.042, .046, .048], velvet('A' if s < 0 else 'B'), flat=.2, up=(0, 1, 0)) for s in (-1, 1)]
    return put_on(bits + [cone(r * .80, r * .80, .022, (0, .004, 0), (math.pi / 2, 0, 0), gold(), bevel=.008), emblem(guild, r)], face)


def tear():
    return [ball(1, tuple(skull_at(-.52, -.36, .03)), mat('#bfe6ff', rough=.05, coat=1, alpha=.75), (.026, .02, .036), seg=24)]
def sweat(): return [fuse([ball(.040, tuple(skull_at(.86, .34, .05))), tube([skull_at(.86, .36, .05), skull_at(.84, .50, .05)], [.034, .003])], .008, 3, mat('#cfeeff', rough=.05, coat=1))]


FACES_ = {}
for k in SHAPES: FACES_[f'white_{k}'] = lambda k=k: white(k); FACES_[f'lash_{k}'] = lambda k=k: eyelash(k); FACES_[f'lash_{k}_long'] = lambda k=k: eyelash(k, True)
for k in ('round', 'slit', 'star', 'heart', 'sparkle', 'galaxy', 'flower', 'sun', 'swirl', 'deep', 'moon', 'dots'): FACES_[f'iris_{k}'] = lambda k=k: iris(k)
for k in SHAPES:
    for l in (*LIDS, 'smile'): FACES_[f'lid_{k}_{l}'] = lambda k=k, l=l: lid(k, l)
for k in BROW:
    for t in TILT: FACES_[f'brow_{k}_{t}'] = lambda k=k, t=t: brow(k, t)
for k in ('tongue', 'fang', 'pout', 'line', 'cat', 'wobble', 'beam', 'gap'): FACES_[f'mouth_human_{k}'] = lambda k=k: human_mouth(k)
FACES_['mouth_human_whistle'] = whistle
for k in ('tongue', 'fang', 'pout', 'line', 'smirk', 'laugh'):
    for b in MUZZLES: FACES_[f'mouth_{b}_{k}'] = lambda b=b, k=k: beast_mouth(b, k)
    for b in ('dragon', 'dino', 'horse', 'dolphin'): FACES_[f'mouth_{b}_{k}'] = lambda b=b, k=k: snout(b, k)
    FACES_[f'mouth_robot_{k}'] = lambda k=k: visor('m_' + k)
for k in ('square', 'star', 'heart', 'ring', 'bars', 'brave', 'gentle', 'sleepy'): FACES_[f'led_{k}'] = lambda k=k: visor(k)
for k in ('heart', 'star', 'daisy', 'comet', 'clover', 'snowflake', 'butterfly', 'paw', 'sun', 'planet', 'shell', 'berry', 'moon', 'bolt', 'leaf', 'note', 'freckles', 'rosy', 'stripes', 'warrior'): FACES_[f'cheek_{k}'] = lambda k=k: cheek(k)
for k in SIGNS: FACES_[f'charm_{k}'] = lambda k=k: charm(k)
for k in ('dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'): FACES_[f'mantle_{k}'] = lambda k=k: mantle(k); FACES_[f'badge_{k}'] = lambda k=k: badge(k)
FACES_['feel_tear'] = tear; FACES_['feel_sweat'] = sweat
