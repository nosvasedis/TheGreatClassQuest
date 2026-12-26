"""Heads, ears, eyes, mouths, hands and tails: what a hero is made of before anyone dresses them."""
from kit import *

EYE_AZ, EYE_EL = .405, -.10


def skull_at(az, el, out=0.0):
    """A point of the skull. az 0 is the front, positive to our right; el up. out lifts it off the surface."""
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); return Vector(skull_shape(np.array([d]))[0]) + SKULL + d * out


def skull_shape(d):
    x, y, z = d[:, 0], d[:, 1], d[:, 2]; cheek = np.exp(-((z + .34) / .34) ** 2); chin = step(-z, .55, 1)
    return np.stack([x * SKULL_R[0] * (1 + .055 * cheek - .10 * chin), y * SKULL_R[1] * (1 + .03 * cheek - .05 * chin), z * SKULL_R[2] * (1 - .05 * chin)], 1)


def skull(m=None, grow=1.0, seg=160):
    o = ball(1, (0, 0, 0), m, seg=seg); v = verts(o); set_verts(o, skull_shape(v / np.linalg.norm(v, axis=1, keepdims=True)) * grow + np.array(SKULL)); return o


def at_skull(o, az, el, out=0, turn=0):
    """Lay a thing (built round 0,0,0 facing -y) on the skull."""
    p = skull_at(az, el, out); n = (skull_at(az, el, .1) - skull_at(az, el, 0)).normalized(); q = (-n).to_track_quat('Y', 'Z'); o.matrix_world = Matrix.Translation(p) @ q.to_matrix().to_4x4() @ Matrix.Rotation(turn, 4, 'Y') @ o.matrix_world; return o


def polar(p):
    """Azimuth and elevation of points round the skull."""
    d = p - np.array(SKULL); d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-6); return np.arctan2(d[:, 0], -d[:, 1]), np.arcsin(np.clip(d[:, 2], -1, 1))


def blush(az, el, amount=.3, at=(.62, -.36), size=.17):
    k = sum(np.exp(-(((az - s * at[0]) / size) ** 2 + ((el - at[1]) / (size * .72)) ** 2)) for s in (-1, 1)); return np.stack([1 - .02 * k, 1 - amount * k, 1 - amount * .92 * k], 1)


# ─── People ──────────────────────────────────────────────────────────────────
def human_ear(kind='round', s=1):
    at = Vector((s * .67, .03, Z - .07))
    if kind == 'round': parts = [ball(.125, at, scale=(.62, .8, 1.12), rot=(0, s * .18, 0))]; inner = ball(.075, at + Vector((s * .035, -.075, .005)), scale=(.6, .7, 1.15))
    elif kind == 'elf': parts = [tube([at + Vector((-s * .06, 0, -.04)), at + Vector((s * .09, .02, .03)), at + Vector((s * .25, .06, .14)), at + Vector((s * .40, .1, .30))], [.10, .125, .085, .012], flat=.55, up=(0, 1, 0))]; inner = tube([at + Vector((s * .03, -.07, 0)), at + Vector((s * .14, -.055, .07)), at + Vector((s * .27, .0, .17))], [.03, .055, .012], flat=.6, up=(0, 1, 0))
    else: parts = [tube([at + Vector((-s * .06, 0, -.02)), at + Vector((s * .14, .02, .06)), at + Vector((s * .36, .06, .12)), at + Vector((s * .58, .1, .08))], [.12, .17, .12, .012], flat=.5, up=(0, 1, 0))]; inner = tube([at + Vector((s * .04, -.08, .01)), at + Vector((s * .18, -.075, .075)), at + Vector((s * .38, -.005, .115))], [.04, .09, .012], flat=.5, up=(0, 1, 0))
    o = fuse(parts, .014, 6); return o, inner


def human(ears='round'):
    head = skull(); nose = ball(.062, skull_at(0, -.29, -.012), scale=(1.12, .9, .86)); lumps = [head, nose]; inner = []
    for s in (-1, 1): e, i = human_ear(ears, s); lumps.append(e); inner.append(i)
    o = fuse(lumps, .014, 5); warm = [verts(i) for i in inner]; centres = [(w.mean(0), np.ptp(w, axis=0) / 2 + .015) for w in warm]
    for i in inner: bpy.data.objects.remove(i, do_unlink=True)
    def look(v):
        az, el = polar(v); alb = blush(az, el, .30); alb *= blush(az, el, .13, (0, -.30), .09)
        for c, r in centres: k = np.exp(-(((v - c) / r) ** 2).sum(1) * 1.1); alb = alb * (1 - k[:, None] * np.array([.06, .34, .34]))
        return dict(alb=alb)
    return [paint(o, look, rough=.52, bump=.035, scale=50, sss=.3, spec=.35)]


# ─── Animals: one skull, their own muzzle, cheeks and coat ───────────────────
def nose_ball(at, size=.07, color='#2b2026', scale=(1.25, .8, .85)): o = ball(size, at, mat(color, rough=.22, coat=.8, spec=.5), scale); return o


def beast(lumps, look, nose=None, hair=None, comb=None, voxel=.018, smooth=7):
    o = fuse([skull(), *lumps], voxel, smooth); paint(o, look, rough=.85); out = [o]
    if hair:
        def flow(p): d = p - np.array(SKULL); d[:, 2] = -.9; d[:, 1] += .55 * np.sign(d[:, 1]) * 0 + .35; return d
        out.append(fur(o, comb=comb or flow, **hair))
    return out + (nose or [])


def rag(v, k=.035, f=17): return k * np.sin(v[:, 0] * f * 1.7 + 3 * v[:, 2] * f) + k * .6 * np.sin(v[:, 0] * f * 4.1 + 1.3)


def ear_pair(shape, count=15000, length=.05, **k):
    """Ears are their own picture, so they can twitch. shape(s) -> outer lump, inner lump"""
    out = []
    for s in (-1, 1):
        outer, inner = shape(s); o = fuse([outer], .014, 5); c = verts(inner); mid, rad = c.mean(0), np.ptp(c, axis=0) / 2; bpy.data.objects.remove(inner, do_unlink=True); tip = verts(o)[:, 2].max()
        def look(v):
            k_ = np.exp(-(((v - mid) / (rad * 1.1)) ** 2).sum(1) * .9); pink = step(k_, .30, .42) * step(-(v[:, 1] - mid[1]), -.05, 0); top = step(v[:, 2], tip - .16, tip - .10) if k.get('tips') else 0 * pink
            return dict(mask=np.stack([(1 - pink) * (1 - top), top * (1 - pink), pink], 1), alb=1 - .12 * pink)
        paint(o, look, rough=.85); out += [o, fur(o, count, length, comb=(0, .1, 1), lay=.8)]
    return out


# ─── Eyes, brows, mouths: one set, laid on every face ────────────────────────
def eye(s, shape='round', gaze=(0, 0), wide=1.0, iris=1.0):
    n = 150; w, h = {'round': (.140, .172), 'almond': (.156, .150), 'soft': (.148, .160)}[shape]; h *= wide; c = Vector((0, 0, 0)); g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); r = np.sqrt(u ** 2 + t ** 2); k = np.where(r > 1, 1 / r, 1); u, t = u * k, t * k
    m2 = np.maximum(np.abs(u), np.abs(t)) if False else np.sqrt(u ** 2 + t ** 2); x = u * w; z = t * h
    if shape == 'almond': z = z + .22 * x * s * np.sign(1) + .0; z = np.where(t < 0, z * .86, z)
    if shape == 'soft': z = np.where(t > 0, z * .88, z)
    az, el = s * EYE_AZ, EYE_EL; mid = skull_at(az, el); nrm = Vector((math.sin(az) * .82, -math.cos(az), .02)).normalized(); right = Vector((0, 0, 1)).cross(-nrm).normalized() * -1; right = right if right.x > 0 else -right; up = right.cross(nrm); up = up if up.z > 0 else -up
    bulge = .062 * np.clip(1 - m2 ** 2, 0, 1) ** .75 - .006; P = np.array(mid)[None] + x.ravel()[:, None] * np.array(right) + z.ravel()[:, None] * np.array(up) + bulge.ravel()[:, None] * np.array(nrm)
    # the rim lies on the skull, the middle stands out
    d = P - np.array(SKULL); dn = d / np.linalg.norm(d, axis=1, keepdims=True); base = skull_shape(dn) + np.array(SKULL); P = base + dn * (bulge.ravel()[:, None] + .002)
    f = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]; o = mesh(P, f)
    gx, gz = -.06 * w + gaze[0] * w, gaze[1] * h + .004; X, Z = x.ravel() - gx, z.ravel() - gz; Zs = Z / 1.18; rr = np.sqrt(X ** 2 + Zs ** 2); ang = np.arctan2(Zs, X); R = .128 * iris; pu = .070 * iris
    iris_k = 1 - step(rr, R - .004, R + .004); pup = 1 - step(rr, pu - .004, pu + .004); limb = step(rr, R * .80, R); fibre = 1 + .10 * np.sin(ang * 17) + .06 * np.sin(ang * 31 + 2); low = step(-Zs, -.07, .10); tone = (.40 + 1.05 * low) * (1 - .35 * step(z.ravel(), h * .35, h)) * fibre * (1 - .55 * limb) * (.75 + .25 * step(rr, pu, R * .8))
    white = np.tile((.97, .955, .95), (len(X), 1)) * (1 - .42 * step(z.ravel(), h * .10, h * .95))[:, None]
    def spot(cx, cz, a, b): return 1 - step(np.sqrt(((x.ravel() - cx) / a) ** 2 + ((z.ravel() - cz) / b) ** 2), .82, 1.0)
    glint = np.clip(spot(gx - .036, gz + .066, .034, .042) + .9 * spot(gx + .042, gz - .058, .017, .020), 0, 1)
    own = iris_k * (1 - pup) * (1 - glint); alb = white * (1 - iris_k)[:, None] + (iris_k * (1 - pup))[:, None] * np.repeat(np.clip(tone, 0, 1.5)[:, None], 3, 1) + (iris_k * pup)[:, None] * np.array((.018, .012, .03)); alb = alb * (1 - glint)[:, None] + glint[:, None] * 1.25
    paint(o, lambda v: dict(mask=np.stack([own, 0 * own, 0 * own], 1), alb=alb, fixed=(own < .5).astype(np.float32)), mat(painted=True, rough=.10, coat=.55, spec=.35)); return o, right, up, (w, h, mid, nrm)


def on_skull(p, out=.006): d = Vector(p) - SKULL; return skull_at(math.atan2(d.x, -d.y), math.asin(max(-1, min(1, d.normalized().z))), out)


LASH = '#2a1822'
def lash(s, w, h, mid, right, up, nrm, th=.017, wing=.03, shape='round'):
    pts = []
    for k in range(13):
        a = math.radians(188 - k * 16.4) if s > 0 else math.radians(-8 + k * 16.4); x, z = math.cos(a) * w * 1.02, math.sin(a) * h * 1.02
        if shape == 'almond': z = z + .22 * x * s
        if shape == 'soft' and z > 0: z *= .88
        pts.append(on_skull(mid + right * x + up * z, .014))
    e = pts[-1] + (right * s * wing) + up * wing * .7; pts.append(on_skull(e, .012)); return tube(pts, [.004, th * .7, th, th * 1.15, th, .003], mat(LASH, rough=.6), steps=4)


def eyes(shape='round', **k):
    out = []
    for s in (-1, 1): o, right, up, (w, h, mid, nrm) = eye(s, shape, **k); out += [o, lash(s, w, h, mid, right, up, nrm, shape=shape)]
    return out


def closed(kind='joy'):
    out = []
    for s in (-1, 1):
        pts = []
        for k in range(9):
            t = k / 8 * 2 - 1; bend = {'joy': .075 * (1 - t * t) - .02, 'blink': -.045 * (1 - t * t) - .03}[kind]; pts.append(on_skull(skull_at(s * EYE_AZ + t * .20, EYE_EL + bend * 1.6), .010))
        out.append(tube(pts, [.006, .019, .023, .019, .006], mat(LASH, rough=.6), steps=5))
    return out


def brows(kind='calm'):
    out = []; tilt, lift, bend = {'calm': (0, 0, .035), 'brave': (-.11, -.03, .012), 'gentle': (.09, .02, .03), 'up': (0, .07, .055)}[kind]
    for s in (-1, 1):
        pts = [skull_at(s * (EYE_AZ + .02) + s * t * .19, EYE_EL + .385 + lift - tilt * t * .9 * -1 * -1 + bend * (1 - t * t) - .02 * t, .012) for t in (-1, -.5, 0, .5, 1)]; out.append(tube(pts, [.012, .026, .028, .022, .005], mat('A', rough=.8, bump=.3, scale=60, alb=.8), flat=.6, steps=6))
    return out


def mouth(kind='smile', y=-.52):
    line = mat('#6d2a2c', rough=.5); w, d = .16, .055; lip = lambda ww, dd, r=.013, up=0: tube([skull_at(t * ww, y + dd * t * t - dd * .5 + up, .006) for t in (-1, -.6, -.2, .2, .6, 1)], [.004, r * .85, r, r * .85, .004], line, steps=6)
    if kind == 'smile': return [lip(.17, .075)]
    if kind == 'small': return [lip(.10, .05)]
    if kind == 'smirk': return [tube([skull_at(-.12 + .26 * k / 5, y + .10 * (k / 5) ** 2 - .035, .006) for k in range(6)], [.004, .012, .013, .012, .004], line, steps=6)]
    # open mouths: a dark hollow, a tongue, teeth
    W, H = {'grin': (.20, .135), 'laugh': (.215, .175), 'wow': (.085, .12)}[kind]; n = 60; g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); r = np.sqrt(u ** 2 + t ** 2); k = np.where(r > 1, 1 / r, 1); u, t = (u * k).ravel(), (t * k).ravel()
    X, Z = u * W, t * H * (.55 if kind != 'wow' else .5)
    if kind != 'wow': Z = np.where(t > 0, t * H * .10, t * H * .85) + .16 * W * u ** 2 + .02
    az, el = X, y + Z; dd = np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], 1); P = skull_shape(dd) + np.array(SKULL) + dd * .007; o = mesh(P, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)])
    edge = np.sqrt(u ** 2 + t ** 2); alb = np.tile((.16, .025, .04), (len(u), 1)); tong = (1 - step(np.sqrt((u / .62) ** 2 + ((t + .95) / .62) ** 2), .85, 1)); alb = alb * (1 - tong[:, None]) + tong[:, None] * np.array((.78, .20, .22))
    if kind != 'wow': teeth = step(t, -.12 + .1 * u ** 2, -.05 + .1 * u ** 2) * (1 - step(np.abs(u), .74, .82)); alb = alb * (1 - teeth[:, None]) + teeth[:, None] * .93
    alb *= (1 - .5 * step(edge, .88, 1))[:, None]; paint(o, lambda v: dict(alb=alb, fixed=np.ones(len(v))), mat(painted=True, rough=.35, spec=.3)); return [o]


# ─── Hands ───────────────────────────────────────────────────────────────────
def finger(P, r, a, k): return tube([a + Vector(p) * k for p in P], [q * k for q in r], seg=20, steps=6)


def hand(at, s, pose='rest', m=None, size=1.0, soft=False, way=None):
    """A toy hand: a small palm, three plump fingers with their creases, and a thumb. s: -1 on our left, 1 on our right.
    rest: hanging and a little curled · up: open, waving · fist: closed round a pole · cup: open under what it carries, the fingers coming up in front."""
    k = 1.22 * size; a = Vector(at); V = lambda *p: Vector(p) * k; out = []
    if pose == 'rest':
        out = [ball(.092 * k, a + V(0, 0, -.004), scale=(1.02, .80, 1.0))]
        for i in (-1, 0, 1): out.append(finger([(i * .050, .0, -.03), (i * .064 + s * .004, -.018, -.100), (i * .062, -.040, -.160 + abs(i) * .016), (i * .058, -.066, -.182 + abs(i) * .018)], [.034, .037, .036, .028], a, k))
        out.append(finger([(-s * .045, -.035, .015), (-s * .098, -.070, -.030), (-s * .108, -.096, -.082)], [.036, .038, .029], a, k))
    elif pose == 'up':
        out = [ball(.094 * k, a, scale=(1.04, .72, 1.0))]
        for i in (-1, 0, 1): out.append(finger([(i * .048, .0, .03), (i * .078, -.010, .110), (i * .106, -.020, .188 - abs(i) * .022)], [.036, .039, .033], a, k))
        out.append(finger([(-s * .045, -.01, -.02), (-s * .115, -.03, .015), (-s * .158, -.04, .068)], [.038, .038, .030], a, k))
    elif pose == 'cup':
        out = [ball(.112 * k, a, scale=(1.22, .95, .62))]
        for i in (-1, 0, 1): out.append(finger([(i * .066, -.05, -.022), (i * .080, -.150, -.020), (i * .084, -.186, .046), (i * .078, -.176, .104 - abs(i) * .012)], [.038, .042, .040, .031], a, k))
        out.append(finger([(s * .085, -.02, .0), (s * .150, -.075, .030), (s * .160, -.095, .100)], [.040, .039, .030], a, k))
    else:
        out = [ball(.100 * k, a + V(s * .012, .012, 0), scale=(.98, .82, 1.02))]
        for i in (-1, 0, 1): out.append(finger([(s * .080, .0, i * .060), (s * .062, -.092, i * .063), (-s * .020, -.122, i * .061), (-s * .078, -.076, i * .056)], [.032, .038, .040, .033], a, k))
        out.append(finger([(-s * .035, .02, .070), (-s * .088, -.045, .088), (-s * .046, -.122, .070), (s * .004, -.146, .052)], [.036, .037, .035, .028], a, k))
    if way: out.append(tube([a - way * .15, a - way * .06, a], [.080, .101, .101]))   # the wrist belongs to the hand
    return fuse(out, .013 if soft else .0075, 3 if soft else 2, m or skin('D'), .5)


def tail(path, radii, look=None, count=60000, length=.07, tip=.32):
    o = fuse([tube(path, radii, seg=28)], .018, 5); P = np.array([tuple(p) for p in curve(path, 10)])
    def paint_(v): k = np.argmin(((v[:, None] - P[None]) ** 2).sum(2), 1) / (len(P) - 1); t = step(k + rag(v, .02), 1 - tip - .01, 1 - tip + .01); return dict(mask=np.stack([1 - t, t, 0 * t], 1))
    paint(o, look or paint_, rough=.85); g = np.gradient(P, axis=0)
    def flow(p): return g[np.argmin(((p[:, None] - P[None]) ** 2).sum(2), 1)]
    return [o, fur(o, count, length, comb=flow, lay=1.1)]


