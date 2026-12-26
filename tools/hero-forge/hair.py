"""Hair, sculpted lock by lock over the skull. A is the hair, B its ribbons and beads.
Each style has a front (over the face and ears) and may have a back (behind the shoulders)."""
from anatomy import *

R3 = random.Random
def hm(t='A', **k): return mat(t, **{**dict(rough=.40, bump=.42, scale=11, stretch=(1, 1, .10), vary=.30, spec=.5, coat=.10, flow=True), **k})
def coil(t='A'): return mat(t, rough=.7, bump=.9, scale=16, vary=.35, spec=.25)


def cap(line, grow=.05, m=None, n=120, rows=26):
    v, f, fl = [], [], []
    for i in range(n):
        az = -math.pi + 2 * math.pi * i / n; lo = line(az)
        for j in range(rows): t = j / (rows - 1); el = lo + (math.pi / 2 - lo) * t; v.append(skull_at(az, el, grow * min(1, .25 + t * 5) + .010 * math.sin(az * 16) * (1 - t))); fl += [math.sin(az) * 1.6, math.cos(az) * 1.6, el * .5]
    for i in range(n):
        k = (i + 1) % n
        for j in range(rows - 1): f.append((i * rows + j, k * rows + j, k * rows + j + 1, i * rows + j + 1))
    o = mesh(v, f, m or hm()); a = o.data.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', fl); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .03; s.offset = -1; return o


def lock(path, r, flat=.5, m=None, groove=.13, grooves=3):
    """A lock along points (az, el, lift) of the skull, or loose Vectors in space."""
    P = [p if isinstance(p, Vector) else skull_at(*p) for p in path]; n = (P[len(P) // 2] - SKULL).normalized(); return tube(P, r, m or hm(), flat=flat, seg=24, steps=7, groove=groove, grooves=grooves, up=tuple(n))


def short(az): a = abs(az); return .64 - .06 * math.cos(az * 2) if a < .75 else (.60 - (a - .75) * .95 if a < 1.35 else (.03 - (a - 1.35) * 1.5 if a < 1.8 else -.65))
def full(az): a = abs(az); return .62 if a < .7 else (.62 - (a - .7) * 1.4 if a < 1.2 else (-.08 - (a - 1.2) * .9 if a < 1.7 else -.62))


def crown(rnd, n=13, lift=.12, size=.12, fall=.42, twist=.22):
    out = []
    for i in range(n): az = -math.pi + i * 2 * math.pi / n + rnd.uniform(-.06, .06); out.append(lock([(az, 1.46, .06), (az + twist * .4, 1.12, lift + .01), (az + twist * .8, .80, lift), (az + twist * 1.2, fall if abs(az) < 1.25 else .15, .07)], [.05, size + .01, size, .012]))
    return out
def sides(lo=-.12, n=4, size=.095, a0=1.16, step_=.22, curl=.0): return [lock([(s * (a0 + i * step_), .85, .08), (s * (a0 + .02 + i * step_), .45, .10), (s * (a0 + .02 + i * step_), .10, .075), (s * (a0 - .05 - curl + i * step_), lo - .08 * (i > 0), .035)], [.05, size, size * .9, .010]) for s in (-1, 1) for i in range(n)]


def tousled():
    rnd = R3(4); out = [cap(short, .05)] + crown(rnd, 12, .125, .125) + sides()
    for i, (az, tip, el) in enumerate(((-.86, -.98, .26), (-.62, -.78, .38), (-.36, -.56, .30), (-.10, -.30, .40), (.18, -.02, .33), (.44, .26, .43), (.70, .60, .32), (.92, .90, .24))): out.append(lock([(az * .5 + .25, 1.20, .08), (az * .8 + .10, .88, .13), (az, .60, .115), (tip, el, .045)], [.05, .125, .105, .006]))
    return out + [lock([(.2, 1.35, .10), (.0, 1.52, .20), (-.7, 1.42, .29)], [.08, .065, .004]), lock([(-.6, 1.3, .10), (-1.1, 1.36, .21), (-1.6, 1.20, .27)], [.08, .06, .004]), lock([(1.0, 1.25, .10), (1.2, 1.30, .20), (1.7, 1.18, .25)], [.08, .055, .004])]


def parted():
    out = [cap(short, .05)] + sides(-.05, 4, .09)
    for i in range(9): k = i / 8; out.append(lock([(.42, 1.12 - k * .16, .07), (.10 - k * .35, 1.02 - k * .10, .15), (-.45 - k * .55, .78 - k * .06, .13), (-.95 - k * .5, .42 - k * .16, .06)], [.045, .115, .115, .012]))
    for i in range(6): k = i / 5; out.append(lock([(.44, 1.12 - k * .12, .07), (.72 + k * .2, .92, .12), (1.02 + k * .3, .55, .10), (1.12 + k * .3, .22, .05)], [.045, .10, .095, .012]))
    return out + [lock([(a, 1.2, .08), (a, .8, .11), (a, .3, .09), (a, -.4, .05)], [.06, .13, .12, .02]) for a in (1.9, 2.4, 2.9, 3.4, 3.9, 4.4)]


def quiff():
    out = [cap(short, .045)] + sides(-.10, 4, .085)
    for i in range(9): k = i / 8 * 2 - 1; out.append(lock([(k * .72, .62, .05), (k * .70, .84, .20 + .06 * (1 - k * k)), (k * .85 + .25, 1.16, .27 + .06 * (1 - k * k)), (k * 1.6 + .9, 1.28, .13)], [.07, .135, .13, .02]))
    return out + crown(R3(2), 9, .10, .12)


def spikes():
    rnd = R3(9); out = [cap(short, .05)] + sides(-.02, 4, .085)
    for ringn, (n, el, L) in enumerate(((13, .68, .30), (11, 1.0, .38), (6, 1.32, .42))):
        for i in range(n):
            az = -math.pi + 2 * math.pi * (i + .5 * ringn) / n + rnd.uniform(-.08, .08); b = skull_at(az, el, .0); d = ((b - SKULL).normalized() + Vector((.10, -.0, .55))).normalized(); q = L * rnd.uniform(.85, 1.15); out.append(tube([b, b + d * q * .5, b + d * q + Vector((.04, 0, .02))], [.13, .10, .004], hm(), flat=.7, seg=22, groove=.13, grooves=3))
    return out


def curls(vol=.10, r=.095, line=short, lo=-.25, n=330, seed=5, m=None):
    """Springy curls: many small balls of clay, each with its own twist."""
    rnd = R3(seed); out = [cap(line, .06, coil())]; mm = m or coil(); done = []
    for i in range(n * 3):
        el = math.asin(rnd.uniform(-.6, 1)); az = rnd.uniform(-math.pi, math.pi)
        if el < max(line(az) + .06, lo if abs(az) > 1.2 else -9): continue
        p = skull_at(az, el, vol * rnd.uniform(.75, 1.1))
        if any((p - q).length < r * .74 for q in done): continue
        done.append(p); q = r * rnd.uniform(.85, 1.15); k = ring(q * .56, q * .44, p, (rnd.uniform(-1, 1) + math.pi / 2, rnd.uniform(-.6, .6), rnd.uniform(0, 3)), mm, seg=20); out.append(k)
        if len(done) > n: break
    return out
def coils(): return curls(.055, .078, lambda a: short(a) + .02, -.1, 260)
def afro(): return curls(.235, .125, lambda a: short(a) + (.02 if abs(a) < 1 else -.06), -.42, 330, 7) + [ball(1, tuple(SKULL + Vector((0, .10, .16))), coil(), (.80, .66, .70))]
def puffs():
    out = [cap(short, .045)]; rnd = R3(3)
    for i in range(16): az = -1.3 + i * 2.6 / 15; s = 1 if az > 0 else -1; out.append(lock([(az * .75, .66, .04), (az * .8 + s * .1, .95, .06), (s * .9, 1.02, .08)], [.05, .075, .05], flat=.35))
    for s in (-1, 1):
        c = SKULL + Vector((s * .56, .06, .56)); out += [ball(.25, c, coil()), ring(.13, .045, c + Vector((-s * .15, 0, -.16)), (0, s * -.75, 0), mat('B', rough=.5))]
        for i in range(90): d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); q = .072 * rnd.uniform(.85, 1.2); out.append(ring(q * .56, q * .44, c + d * .25, (rnd.uniform(0, 3), rnd.uniform(0, 3), 0), coil(), seg=16))
    return out


def fringe(el=.30, n=9, size=.105, sweep=0): return [lock([(k * .45, 1.22, .07), (k * .72, .95, .115), (k * .86 + sweep, .62, .105), (k * .92 + sweep * 1.6, el + .10 * abs(k) * 0 - .06 * abs(k), .05)], [.05, size + .015, size, .018]) for k in [i / (n - 1) * 2 - 1 for i in range(n)]]
def curtain(lo, n=6, a0=1.05, size=.12, out_=.0, wave=0):
    """Long hair falling over the ears, in front of the shoulders' line."""
    r = []
    for s in (-1, 1):
        for i in range(n):
            a = s * (a0 + i * .24); top = skull_at(a, .75, .09); mid = skull_at(a, .05, .12); e = Vector((mid.x * (1.0 + out_), mid.y + .02 * i, lo + .05 * math.sin(i * 1.8))); q = mid.lerp(e, .5) + Vector((s * wave * math.sin(i + 1), -wave * .3, 0)); r.append(lock([(s * a0 * .35 if i == 0 else a, 1.25, .07), top, mid, q, e], [.05, size, size * 1.1, size * 1.05, .02 if not out_ else .05]))
    return r
def back_fall(lo, wide=.52, n=9, wave=0, size=.15):
    """The hair behind the shoulders."""
    r = []
    for i in range(n): k = i / (n - 1) * 2 - 1; x = k * wide; r.append(tube([(x * .85, .30, Z + .1), (x * 1.05, .36, Z - .35), (x * 1.12 + wave * math.sin(i * 1.3), .36, (Z + lo) / 2 - .2), (x * 1.05 - wave * math.sin(i * 1.3), .32, lo + .06 * math.sin(i * 2.2))], [size, size * 1.1, size, .02], hm(), flat=.55, groove=.13, grooves=3))
    return r


def bob(): return [cap(full, .05)] + crown(R3(1), 11, .10, .13, .5, .05) + fringe(.31, 10) + curtain(Z - .42, 6, 1.02, .125)
def bob_back(): return back_fall(1.18, .50, 9, 0, .15)
def long(): return [cap(full, .05)] + crown(R3(1), 9, .10, .12, .5, 0) + [x for s in (-1, 1) for x in [lock([(s * .04, 1.35, .07), (s * (.26 + i * .14), 1.02, .12), (s * (.62 + i * .16), .66, .13), (s * (1.02 + i * .10), .15, .10)], [.05, .11, .12, .03]) for i in range(5)]] + curtain(1.02, 5, 1.12, .115)
def long_back(): return back_fall(.62, .54, 10, 0, .15)
def wavy(): return long()[:1] + crown(R3(6), 9, .12, .13, .5, .2) + fringe(.36, 8, .11, .16) + curtain(1.0, 5, 1.12, .13, .10, .07)
def wavy_back(): return back_fall(.66, .60, 10, .09, .17)


def braid(P, r=.10, m=None, tie=True, tail_=.16):
    """Three strands woven along a line."""
    C = curve(P, 14); n = len(C); out = []
    for s in range(3):
        pts = []
        for i, c in enumerate(C): a = i / n * 2 * math.pi * (sum((C[k + 1] - C[k]).length for k in range(n - 1)) / .30) + s * 2 * math.pi / 3; pts.append(c + Vector((math.sin(a) * r * .62, -math.sin(2 * a) * r * .34, 0)))
        out.append(tube(pts[::2], [r * .5, r * .66, r * .6, r * .42], m or hm(), seg=14, steps=4, flat=.8, groove=.1))
    if tie: e, d = C[-1], (C[-1] - C[-3]).normalized(); out += [ring(r * .50, r * .24, e, d.to_track_quat('Z', 'Y').to_euler(), mat('B', rough=.45)), tube([e, e + d * tail_ * .5, e + d * tail_], [r * .45, r * .75, .006], m or hm(), groove=.2)]
    return out
def center_part(): return [lock([(s * .03, 1.3 - i * .0, .06), (s * (.30 + i * .10), 1.05 - i * .07, .105), (s * (.66 + i * .10), .72 - i * .08, .11), (s * (1.12 + i * .05), .22 - i * .06, .07)], [.045, .11, .115, .03]) for s in (-1, 1) for i in range(5)]
def braids(): return [cap(full, .05)] + center_part() + crown(R3(1), 9, .09, .12, .5, 0) + [x for s in (-1, 1) for x in braid([skull_at(s * 1.30, -.12, .08), Vector((s * .74, -.20, Z - .46)), Vector((s * .66, -.36, .92)), Vector((s * .60, -.38, .70))], .115)]
def pigtails(): return [cap(full, .05)] + center_part() + fringe(.36, 7, .09) + [x for s in (-1, 1) for x in [ring(.10, .045, tuple(SKULL + Vector((s * .70, .04, .22))), (0, s * 1.1, 0), mat('B', rough=.45))] + [tube([SKULL + Vector((s * .66, .04, .24)), SKULL + Vector((s * (.88 + i * .05), .0 + .05 * i, .20 - .05 * i)), SKULL + Vector((s * (.98 + .03 * i), -.02 + .06 * i, -.16)), SKULL + Vector((s * (.86 + .05 * i), -.04 + .07 * i, -.52 + .05 * i))], [.07, .125, .13, .008], hm(), flat=.6, groove=.14, grooves=3) for i in range(4)]]
def ponytail(): return [cap(short, .05)] + [lock([(k * .9, .62, .045), (k * 1.0, .90, .085), (k * 1.4, 1.22, .10), (3.1, 1.2, .12)], [.05, .10, .10, .05], flat=.4) for k in [i / 10 * 2 - 1 for i in range(11)]] + sides(-.05, 2, .07) + [lock([(-.5, .7, .06), (-.72, .52, .10), (-.86, .22, .08), (-.90, -.08, .05)], [.03, .06, .05, .005])] + [ring(.12, .05, (0.10, .22, Z + .60), (.5, .2, 0), mat('B', rough=.45))]
def ponytail_back(): return [tube([(.08, .24, Z + .58), (.34 + i * .05, .40, Z + .74 - i * .05), (.80 + i * .04, .44, Z + .42 - i * .08), (.92 - i * .04, .42, Z - .22 - i * .03), (.74 - i * .03, .40, Z - .66 + i * .05)], [.09, .15, .17, .14, .008], hm(), flat=.6, groove=.14, grooves=3) for i in range(5)]
def bun():
    c = SKULL + Vector((.02, .10, .74)); return ponytail()[:-1] + [ball(.215, c, hm())] + [tube([c + Vector((math.cos(a + t * 1.6) * .20 * math.cos(b), math.sin(a + t * 1.6) * .20 * math.cos(b), math.sin(b) * .20)) for t, b in ((0, -.9), (.33, -.3), (.66, .3), (1, 1.0))], [.05, .085, .085, .03], hm(), flat=.6, groove=.12) for a in [i * math.pi / 4 for i in range(8)]] + [ring(.17, .045, c + Vector((0, 0, -.17)), m=mat('B', rough=.45))]
def space_buns(): 
    out = [cap(full, .05)] + center_part() + fringe(.38, 7, .085)
    for s in (-1, 1):
        c = SKULL + Vector((s * .46, .04, .56)); out += [ball(.20, c, hm())] + [tube([c + Vector((math.cos(a + t * 1.6) * .185 * math.cos(b), math.sin(a + t * 1.6) * .185 * math.cos(b), math.sin(b) * .185)) for t, b in ((0, -.9), (.33, -.3), (.66, .3), (1, 1.0))], [.05, .08, .08, .03], hm(), flat=.6, groove=.12) for a in [i * math.pi / 3.5 for i in range(7)]] + [ring(.15, .04, c + Vector((-s * .06, 0, -.15)), (0, -s * .5, 0), mat('B', rough=.45))]
    return out
def crown_braid():
    P = [skull_at(a, .74 - .10 * math.cos(a * 2) * .5, .10) for a in [-math.pi + i * 2 * math.pi / 12 for i in range(13)]]; out = [cap(short, .05)] + sides(-.10, 3, .08) + crown(R3(1), 9, .07, .11, .7, 0) + braid(P, .125, tie=False)
    for a, e in ((-.62, .74), (-.30, .80), (.75, .74)): out += flower(skull_at(a, e, .20), .065, 'B')
    return out
def flower(c, r, t='B', heart='#ffd257'):
    n = (Vector(c) - SKULL).normalized(); q = n.to_track_quat('Z', 'Y'); out = [ball(r * .42, tuple(Vector(c) + n * r * .25), mat(heart, rough=.5))]
    for i in range(5): a = i * 2 * math.pi / 5; out.append(ball(1, tuple(Vector(c) + q @ Vector((math.cos(a) * r * .72, math.sin(a) * r * .72, 0))), mat(t, rough=.55), (r * .5, r * .42, r * .26), (q @ Matrix.Rotation(a, 3, 'Z').to_quaternion()).to_euler(), 20))
    return out
def beads(P, r, m, tips): 
    C = curve(P, 9); out = []; d = 0; last = C[0]; k = 0
    for c in C[1:]:
        d += (c - last).length; last = c
        if d >= r * 1.05: d = 0; k += 1; out.append(ball(r * (1 - .25 * k / len(C)), tuple(c), m, (1, .92, .85), seg=14))
    for i in range(tips): out.append(ball(r * 1.12, tuple(C[-1] - Vector((0, 0, i * r * 1.8))), mat('B' if i % 2 == 0 else '#ffcf4d', rough=.3, coat=.6), seg=16))
    return out
def locs(lo=1.12):
    out = [cap(full, .045, coil())]; m = coil(); 
    for i in range(22): a = -math.pi * .98 + i * math.pi * 1.96 / 21; k = abs(a); s = 1 if a > 0 else -1; e = skull_at(a, .30, .11) if k < .62 else (skull_at(a, -.35, .10) if k < 1.05 else Vector((skull_at(a, 0, .12).x * 1.05, skull_at(a, 0, .1).y, lo + .1 * math.sin(i * 2)))); out += beads([skull_at(a * .4, 1.35, .05), skull_at(a * .8, .95, .11), skull_at(a, .55, .12), e], .052, m, 0 if k < 1.05 else 2)
    for i in range(14): a = -math.pi + i * math.pi / 7; out += beads([skull_at(a, 1.5, .05), skull_at(a, 1.1, .10), skull_at(a, .70, .10)], .055, m, 0)
    return out
def mohawk():
    out = [cap(short, .025, coil())]
    for i in range(9): k = i / 8; a, e = (0, .70 + k * .87) if k < .95 else (math.pi, 1.4); y = -.44 + k * .92; z = Z + .60 * math.sqrt(max(.05, 1 - (y / .72) ** 2)); out.append(tube([(0, y, z - .06), (.0, y + .02, z + .22), (.05, y + .12, z + .40 - .10 * abs(k - .45))], [.13, .12, .006], hm(), flat=.75, groove=.14, grooves=3))
    return out
def scarf():
    """A headscarf, softly folded, pinned at the side."""
    m = mat('B', rough=.8, bump=.12, scale=24, vary=.08, sheen=.5, spec=.2); face = lambda a: math.sqrt(max(0, 1 - (a / 1.02) ** 2))
    v, f, n, rows = [], [], 160, 30
    for i in range(n):
        t = 2 * math.pi * i / n; ax, ez = .98 * math.sin(t), -.10 + .70 * math.cos(t)
        for j in range(rows):
            k = j / (rows - 1); az = ax + (math.copysign(1, ax) * 0) ; d0 = Vector((math.sin(ax) * math.cos(ez), -math.cos(ax) * math.cos(ez), math.sin(ez))); d1 = Vector((0, 1, -.05)); d = d0.slerp(d1, k * .98) if d0.length else d0; q = skull_shape(np.array([d.normalized()]))[0]; fold = .012 * math.sin(k * 26 + math.sin(t * 2) * 1.5) * (1 - k); v.append(Vector(q) * 1.075 + d.normalized() * (.025 * math.sin(min(1, k * 8) * math.pi / 2) + fold) + SKULL)
    for i in range(n):
        for j in range(rows - 1): a, b = i * rows, (i + 1) % n * rows; f.append((a + j, b + j, b + j + 1, a + j + 1))
    o = mesh(v, f, m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .03; sub(o); out = [o]
    out += [turned([(.60, .93), (.56, 1.04), (.47, 1.16), (.40, 1.30)], m, ripple=.022, folds=7, squash=.86, thick=.02), tube([(-.50, -.18, 1.38), (-.20, -.52, 1.17), (.25, -.50, 1.13), (.52, -.16, 1.30)], [.05, .10, .10, .05], m, flat=.6, groove=.2, grooves=3), tube([(-.46, -.20, 1.28), (-.10, -.53, 1.07), (.32, -.44, 1.06), (.52, -.12, 1.20)], [.04, .09, .09, .04], m, flat=.6, groove=.2, grooves=3)]
    return out + [ball(.045, (.36, -.50, 1.18), gem('#ffd257'))]


# ─── Beards ──────────────────────────────────────────────────────────────────
def beard(lo=.86, n=11, size=.11, curl=0, with_moustache=True):
    out = []
    for i in range(n): k = i / (n - 1) * 2 - 1; a = k * 1.02; b = skull_at(a, -.60 + .34 * abs(k) ** 1.6, .02); c = skull_at(a * .92, -.92 + .30 * abs(k), .06); e = Vector((k * .30, -.50 + .10 * abs(k), lo + .34 * abs(k) ** 1.5)); out.append(tube([b, c, c.lerp(e, .55) + Vector((k * .05, -.03, 0)), e + Vector((curl * k, 0, 0))], [.055, size, size, .008], hm(), flat=.6, groove=.14, grooves=3))
    return out + (moustache() if with_moustache else [])
def moustache(): return [x for s in (-1, 1) for x in [tube([skull_at(s * .02, -.41, .02), skull_at(s * .17, -.435, .055), skull_at(s * .34, -.45, .045), skull_at(s * .48, -.36, .05)], [.045, .062, .045, .005], hm(), flat=.7, groove=.12, grooves=3)]]
def beard_short(): return [tube([skull_at(k * 1.0, -.60 + .40 * abs(k) ** 1.6, .015), skull_at(k * .92, -.86 + .34 * abs(k), .045), skull_at(k * .8, -1.05 + .3 * abs(k), .05)], [.05, .09, .01], hm(), flat=.6, groove=.13, grooves=3) for k in [i / 10 * 2 - 1 for i in range(11)]]
def beard_long(): return beard(.62, 11, .125)
def beard_braided(): return beard(.92, 11, .11) + [x for s in (-1, 1) for x in braid([Vector((s * .15, -.52, 1.0)), Vector((s * .18, -.54, .84)), Vector((s * .17, -.52, .68))], .085)]
