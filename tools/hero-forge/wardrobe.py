"""Clothes. Every outfit is a body, a top (what lies over the shoulders and hides the arm joints), and arms in
their poses. A is the main colour, B the second, C the accent, D the skin or fur of whoever wears it."""
from anatomy import *

SQ = .84                                                       # bodies are a little flatter than round


def stand_in(head=True, body=False):
    """What throws its shadow on a piece without being in its picture."""
    if head: ghost(skull(mat('#8f6a55'), 1.0, 48))
    if body: ghost(turned([(.34, .3), (.37, .55), (.30, .9), (.16, 1.16)], mat('#8f8a95'), steps=4, seg=48, squash=.7))


def front(z, r, out=.0): return (0, -(r * SQ + out), z)
def torso(m, w=1.0, lo=.40): return turned([(.30 * w, lo - .04), (.375 * w, lo + .06), (.405 * w, .60), (.385 * w, .78), (.335 * w, .96), (.25, 1.10), (.15, 1.22)], m, squash=SQ)
def boots(m, cuff=None, h=.24, sole='#4b2f22', x=.185, toe=1.35):
    out = []
    for s in (-1, 1):
        out += [fuse([ball(.158, (s * x, -.085, .12), scale=(.94, toe, .72)), cone(.135, .145, h, (s * x, .01, .10 + h / 2), bevel=0)], .016, 8, m), box((.28, .42, .05), (s * x, -.075, .03), m=mat(sole, rough=.7), bevel=.024)]
        if cuff: out.append(ring(.143, .042, (s * x, .01, .10 + h), m=cuff))
    return out
def shoes(m, sole='#fff6e6', sock=None):
    out = []
    for s in (-1, 1):
        out += [ball(.165, (s * .185, -.095, .115), m, (.92, 1.36, .66)), box((.29, .44, .055), (s * .185, -.09, .035), m=mat(sole, rough=.6), bevel=.027)] + [tube([(s * .185 - .06, -.215 + i * .05, .20 + i * .018), (s * .185, -.235 + i * .05, .215 + i * .018), (s * .185 + .06, -.215 + i * .05, .20 + i * .018)], .011, mat('#fffaf0', rough=.7), steps=3) for i in range(2)]
        if sock: out.append(cone(.115, .12, .22, (s * .18, .0, .27), m=sock, bevel=.01))
    return out
def paws(m=None, r=.15): return [fuse([ball(r, (s * .185, -.09, .10), scale=(.98, 1.28, .70)), *[ball(.052, (s * .185 + i * .075, -.255 + abs(i) * .02, .09)) for i in (-1, 0, 1)], cone(.13, .15, .30, (s * .18, .0, .25), bevel=0)], .014, 7, m or mat('D', rough=.75, bump=.3, scale=60, vary=.1)) for s in (-1, 1)]
def trousers(m, w=.158, lo=.20): return [fuse([tube([(s * .15, 0, .60), (s * .18, .0, .40), (s * .188, .0, lo)], [w + .02, w, w - .012]) for s in (-1, 1)] + [ball(.36, (0, 0, .56), scale=(1, SQ, .52))], .018, 6, m)]
def knees(m=None): return [tube([(s * .17, 0, .50), (s * .183, 0, .14)], [.118, .108], m or skin('D')) for s in (-1, 1)]
def belt(z=.62, m=None, r=.408, buckle=True, h=1.2):
    out = [ring(r, .036, (0, 0, z), m=m or leather('#6b3f25'), scale=(1, SQ, h))]
    if buckle: out += [box((.13, .035, .10), front(z, r, .032), m=gold(), bevel=.014), box((.07, .04, .045), front(z, r, .036), m=leather('#4a2c1c'), bevel=.01)]
    return out
def buttons(zs, m=None, x=0, r=.026, curve_=True): return [ball(r, (x, -(math.sqrt(max(0, 1 - (x / body_r(z)) ** 2)) * body_r(z) * SQ + .012), z), m or gold(), (1, .55, 1), seg=16) for z in zs]
PROFILE = [(.36, .30), (.405, .60), (.385, .78), (.335, .96), (.25, 1.10), (.15, 1.22)]
def body_r(z):
    for (r0, z0), (r1, z1) in zip(PROFILE, PROFILE[1:]):
        if z0 <= z <= z1: k = (z - z0) / (z1 - z0); return r0 + (r1 - r0) * k
    return .37
def on_body(x, z, out=.012): r = body_r(z); return Vector((x, -(math.sqrt(max(.02, 1 - (x / r) ** 2)) * r * SQ + out), z))
def line_on(pts, r, m, out=.012, flat=.6): return tube([on_body(x, z, out) for x, z in pts], r, m, flat=flat)
def collar(m, r=.20, z=1.13, h=.05, w=1.35): return turned([(r * w, z - h), (r * w * .86, z + h * .4), (r * .82, z + h * 1.5)], m, squash=.92, thick=.026)
def capelet(m, trim=None, lo=.90, wide=.47, folds=10, ripple=.018, rows=2): return turned([(wide, lo), (wide - .05, lo + .10), (.32, lo + .24), (.19, 1.22)], m, ripple=ripple, folds=folds, squash=.88, thick=.022, trim=trim, rows=rows)
def shoulders(m, r=.150): return []


CUP = [(.43, -.02, .90), (.55, -.16, .745), (.60, -.32, .70)]
def arm(s, pose, m, cuff=None, r=(.142, .128, .128), flare=0, hand_m=None, short=0, puff=0, extra=None, furry=False, cap=True):
    """An arm from the shoulder to the hand. short: where a short sleeve ends and the skin begins (0 = long).
    cup: the open hand under what it carries; grip: the same hand alone, to be laid over the thing in it."""
    grip = pose == 'grip'; pose = 'cup' if grip else pose
    a = Vector((s * .245, .01, 1.02)); up = {'rest': [a, (s * .41, .0, .93), (s * .52, -.05, .77), (s * .57, -.12, .64)], 'cup': [a, *[(s * x, y, z) for x, y, z in CUP]], 'hold': [a, (s * .43, -.02, .92), (s * .55, -.15, .80), (s * .60, -.32, .80)], 'up': [a, (s * .45, .0, 1.04), (s * .65, -.04, 1.15), (s * .79, -.08, 1.33)]}[pose]
    P = [Vector(p) for p in up]; C = curve(P, 12); out = []
    if short:
        k = int(len(C) * short); out.append(tube([C[max(0, k - 6)], *C[k::6], C[-1]], [.098, .100, .092], hand_m or skin('D'), seg=24, steps=4)); P2 = [C[0], C[k // 3], C[2 * k // 3], C[k]]; out.append(tube(P2, [r[0], r[0] + .004, r[1] + flare], m, seg=28, steps=6, groove=.03, grooves=5)); e, d = C[k], (C[k] - C[k - 2]).normalized(); rr = r[1] + flare
    else: out.append(tube(P, [r[0], r[1], r[2] + flare * .5, r[2] + flare], m, seg=28, steps=10, groove=.07 if flare else .03, grooves=5)); e, d = C[-1], (C[-1] - C[-3]).normalized(); rr = r[2] + flare
    if cap: out.append(ball(r[0] * 1.01, a, m, seg=192))                 # a round shoulder closes the sleeve
    if puff: out.append(ball(puff, a + (C[8] - a) * .75, m, (1, .92, 1)))
    if cuff: out.append(ring(rr - .012, .032, e, d.to_track_quat('Z', 'Y').to_euler(), cuff))
    h = C[-1] + (C[-1] - C[-3]).normalized() * .07; H = hand(h, s, 'fist' if pose == 'hold' else pose, hand_m, soft=furry, way=(C[-1] - C[-3]).normalized()); out.append(H)
    if extra: out += extra(s, pose, C, h)
    if grip and not furry: [hide_behind(o) for o in out if o is not H]
    return out
HAND_HOLD = (.60, -.40, .80)                                   # where a staff stands in the fist


OUT = {}
def outfit(name, body, top=None, sleeve=None, **k): OUT[name] = (body, top, dict(m=sleeve or (lambda: linen('A')), **k))


# ─── Robes, gowns and dresses ────────────────────────────────────────────────
def gown(m, hem=.58, lo=.09, folds=9, ripple=.04, trim=None, rows=3, waist=.37): return turned([(hem, lo), (hem - .05, lo + .13), (.455, .38), (waist + .005, .62), (.345, .80), (.30, .98), (.22, 1.12), (.14, 1.22)], m, ripple=ripple, folds=folds, squash=.86, trim=trim, rows=rows, sway=.012)
def robe():
    out = [gown(velvet('A'), trim=gold())] + boots(leather('#6a4028'), h=.10); out += [ring(.385, .040, (0, 0, .64), m=leather('#6b3f25'), scale=(1, .88, 1.1)), plate(round_star(.10, .056), .03, gold(), .022, (0, -.375, .64)), ball(.034, (0, -.412, .64), gem('#7fe3ff'))]
    for z, r in ((.49, .418), (.36, .462), (.235, .515)): out.append(plate(star(.047, .018, 4), .01, gold(), .011, (0, -(r * .86 + .014), z), (math.radians(78), 0, 0)))
    return out
outfit('robe', robe, lambda: [capelet(velvet('B'), gold()), ball(.05, (0, -.235, 1.13), gem('#7fe3ff')), ring(.052, .014, (0, -.24, 1.13), (math.pi / 2, 0, 0), gold())], lambda: velvet('A'), cuff=gold, flare=.055)

def witch():
    m = velvet('A'); o = gown(m, .56, .20, 11, .05); v = verts(o); lo = v[:, 2].min(); a = np.arctan2(v[:, 1], v[:, 0]); k = 1 - step(v[:, 2], lo, lo + .22); v[:, 2] -= k * .085 * (1 - 2 * np.abs((a * 11 / (2 * math.pi)) % 1 - .5)) * 1.6; set_verts(o, v)
    out = [o, turned([(.475, .10), (.46, .20), (.42, .34)], velvet('B'), ripple=.03, folds=13, squash=.86)] + boots(leather('#3b2a4a'), h=.14); out += [ring(.38, .055, (0, 0, .64), m=mat('C', rough=.6, bump=.15), scale=(1, .88, 1.2))]
    return out + [line_on([(-.09 * (1 if i % 2 else -1), .74 + i * .065), (.09 * (1 if i % 2 else -1), .79 + i * .065)], .013, mat('C', rough=.6)) for i in range(4)] + [plate([(p.x, p.y) for p in curve([(.09 * math.cos(t) - .03 * 0, .09 * math.sin(t), 0) for t in [math.radians(d) for d in range(50, 311, 26)]] + [(-.005, -.045, 0), (-.03, 0, 0), (-.005, .045, 0)], 3, True)], .02, gold(), .014, (0, -.40, .64))]
outfit('witch', witch, lambda: [turned([(.40, .99), (.37, 1.06), (.24, 1.15), (.17, 1.24)], velvet('B'), ripple=.04, folds=8, squash=.9, thick=.02), ball(.042, (0, -.27, 1.12), gem('#c86bff'))], lambda: velvet('A'), flare=.075, cuff=lambda: mat('C', rough=.6))

def petal(at, a, L, w, m, tip=.0, drop=1.0):
    d = Vector((math.cos(a), math.sin(a) * .88, 0)); p = Vector(at); return tube([p, p + d * L * .35 + Vector((0, 0, -L * .30 * drop)), p + d * L * .62 + Vector((0, 0, -L * .72 * drop)), p + d * (L * .80 + tip) + Vector((0, 0, -L * 1.0 * drop))], [w * .5, w, w * .9, w * .08], m, flat=.22, up=tuple(d), steps=8, groove=.05, grooves=2)
def petals():
    out = knees() + shoes(mat('B', rough=.5), '#fff3d6') + [torso(velvet('A'))]
    for ringn, (n, L, z, t) in enumerate(((11, .42, .54, 'B'), (10, .36, .60, 'A'), (9, .27, .655, 'C'))):
        for i in range(n): a = 2 * math.pi * (i + .5 * ringn) / n; out.append(petal((math.cos(a) * .30, math.sin(a) * .25, z), a, L, .155, velvet(t), .02))
    return out + [ring(.36, .035, (0, 0, .665), m=mat('#7bbf5a', rough=.6), scale=(1, SQ, 1)), *[ball(.03, on_body(x, .80 + abs(x) * .4, .012), gem('#ffe48a')) for x in (-.14, 0, .14)]]
def petal_top(): return [petal((math.cos(a) * .17, math.sin(a) * .15, 1.16), a, .26, .115, velvet('BC'[i % 2]), .01, .75) for i, a in enumerate([k * 2 * math.pi / 9 for k in range(9)])] + [ball(.05, (0, -.25, 1.10), gem('#ff8fb8'))]
outfit('petals', petals, petal_top, lambda: velvet('A'), short=.34, puff=.155, flare=.01)

def royal_gown():
    m = velvet('A'); out = [gown(m, .62, .09, 8, .035, gold(), 4, .345), *boots(mat('C', rough=.4), h=.06)]
    v, f = [], []
    out.append(turned([(.455, .30), (.44, .42), (.37, .62)], velvet('B'), ripple=.05, folds=8, squash=.88, thick=.02, trim=gold(), rows=2, phase=.4))
    for i in range(8): a = 2 * math.pi * i / 8 + .2; out.append(ball(.034, (math.cos(a) * .50, math.sin(a) * .44, .30), mat('#fff4ea', rough=.15, coat=1)))
    return out + [ring(.352, .034, (0, 0, .635), m=gold(), scale=(1, .88, 1)), *[plate([(p.x, p.y) for p in curve([(0, .07, 0), (.045, 0, 0), (0, -.07, 0), (-.045, 0, 0)], 3, True)], .02, gem('C'), .012, tuple(on_body(0, z, .012)), (math.radians(97), 0, 0)) for z in (.74, .87, 1.0)]]
outfit('gown', royal_gown, lambda: [turned([(.345, 1.02), (.30, 1.09), (.21, 1.17)], mat('#fff3e2', rough=.9, bump=.5, scale=40, sheen=.4), ripple=.012, folds=14, squash=.9, thick=.03), ball(.048, (0, -.285, 1.085), gem('C')), ring(.05, .014, (0, -.295, 1.085), (math.pi / 2, 0, 0), gold())], lambda: velvet('A'), puff=.185, short=.36, cuff=gold)

def tutu():
    out = knees(mat('#fbeef2', rough=.7)) + [ball(.15, (s * .185, -.08, .10), mat('A', rough=.35, coat=.3), (.9, 1.3, .62)) for s in (-1, 1)] + [ring(.112, .016, (s * .183, -.0, z), (x, 0, 0), mat('A', rough=.4)) for s in (-1, 1) for z, x in ((.24, .3), (.30, -.3), (.37, .3))] + [torso(velvet('A', sheen=.4))]
    for i, (R, z, t) in enumerate(((.66, .46, 'B'), (.70, .515, 'A'), (.64, .57, 'B'))): out.append(turned([(R, z - .05), (R - .10, z), (.36, z + .055), (.30, z + .06)], mat(t, rough=.9, sheen=.8, bump=.1, scale=50), ripple=.035, folds=17, squash=.90, thick=.008, phase=i, power=.8))
    return out + [ring(.385, .028, (0, 0, .635), m=mat('C', rough=.35, coat=.4), scale=(1, SQ, 1)), *[ball(.018, on_body(x, z, .008), gem('#ffffff')) for x, z in ((-.18, .92), (-.09, .86), (0, .83), (.09, .86), (.18, .92))]]
outfit('tutu', tutu, lambda: [turned([(.29, 1.05), (.25, 1.10), (.18, 1.17)], mat('B', rough=.9, sheen=.8), ripple=.03, folds=13, squash=.9, thick=.01), plate(round_star(.06, .033), .02, gem('C'), .014, (0, -.27, 1.08))], lambda: mat('B', rough=.9, sheen=.8), short=.30, puff=.16)

# ─── Adventurers ─────────────────────────────────────────────────────────────
def skirted(m, lo=.36, wide=.47, trim=None, ripple=.022, folds=7): return turned([(wide, lo), (.44, lo + .10), (.395, .62), (.38, .78), (.33, .96), (.25, 1.10), (.15, 1.22)], m, ripple=ripple, folds=folds, squash=SQ, trim=trim, rows=2)
def tunic(): return trousers(linen('B')) + boots(leather(), leather('#a9713f')) + [skirted(linen('A'), trim=mat('C', rough=.6))] + belt() + [line_on([(-.05, 1.08), (.05, 1.02)], .012, leather('#6b3f25')), line_on([(.05, 1.08), (-.05, 1.02)], .012, leather('#6b3f25')), box((.13, .08, .13), (.29, -.27, .56), (0, 0, .75), leather('#8a5530'), .03)]
outfit('tunic', tunic, lambda: [collar(linen('C'), .20, 1.13, .045, 1.35)], cuff=lambda: mat('C', rough=.6))
def ranger():
    out = trousers(leather('B', coat=0)) + boots(leather('#5b3a22'), mat('C', rough=.7), h=.27) + [skirted(felt('A'), .34, .48, None, .03, 9)] + belt(m=leather('#5b3a22'))
    leaves = [petal((math.cos(a) * .35, math.sin(a) * .30, .56), a, .22, .10, felt('C'), .03) for a in [k * 2 * math.pi / 10 for k in range(10)]]; return out + leaves + [tube([on_body(-.27, .98, .02), on_body(-.05, .82, .03), on_body(.20, .68, .03), on_body(.33, .62, .02)], .038, leather('#7b4b2c'), flat=.4)]
outfit('ranger', ranger, lambda: [capelet(felt('C'), None, .93, .43, 7, .02), plate([(p.x, p.y) for p in curve([(0, .10, 0), (.055, .02, 0), (.03, -.06, 0), (0, -.09, 0), (-.03, -.06, 0), (-.055, .02, 0)], 4, True)], .02, gold(), .014, (0, -.30, 1.08))], lambda: felt('A'), cuff=lambda: leather('#5b3a22'), r=(.142, .128, .118))
def explorer():
    m = linen('A', weave=34); out = knees() + boots(leather('#8a5a34'), mat('#f3e3c2', rough=.9, bump=.4, scale=50), h=.20) + trousers(linen('B'), .172, .34) + [skirted(m, .44, .425)] + belt(.60) + buttons((.72, .82, .92), mat('#7a4a2a', rough=.4)); out += [box((.14, .05, .12), tuple(on_body(s * .19, .86, .012)), (0, 0, s * .5), m, .02) for s in (-1, 1)] + [box((.15, .06, .05), tuple(on_body(s * .19, .925, .022)), (0, 0, s * .5), linen('B'), .018) for s in (-1, 1)]
    return out + [tube([on_body(.27, .98, .03), on_body(.05, .84, .035), on_body(-.20, .70, .035), on_body(-.34, .62, .02)], .028, leather('#7b4b2c'), flat=.45)]
outfit('explorer', explorer, lambda: [collar(linen('A', weave=34), .21, 1.13, .05, 1.4), tube([(-.20, -.16, 1.17), (0, -.29, 1.08), (.20, -.16, 1.17)], [.05, .085, .05], linen('C'), flat=.6, groove=.12), tube([(0, -.31, 1.08), (.03, -.35, .97), (.07, -.35, .87)], [.045, .075, .01], linen('C'), flat=.5, groove=.12)], lambda: linen('A', weave=34), short=.55, cuff=lambda: linen('A', weave=34), flare=.012)
def pirate():
    coat = velvet('A'); out = trousers(linen('C')) + boots(leather('#3a2a2a'), leather('#5a4038'), h=.28) + [torso(linen('#fff3dc'))]
    o = skirted(coat, .26, .52, gold(), .02, 7); v = verts(o); keep = ~((v[:, 1] < 0) & (np.abs(v[:, 0]) < .11 + .10 * step(.7 - v[:, 2], 0, .4) + .03)); open_front(o, keep); out.append(o)
    return out + belt(.60, leather('#3a2a2a')) + [tube([on_body(s * (.15), 1.02, .03), on_body(s * .135, .80, .035), on_body(s * .14, .64, .035)], .016, gold()) for s in (-1, 1)] + buttons((.72, .84, .96), None, .20, .024) + buttons((.72, .84, .96), None, -.20, .024) + [tube([on_body(-.10, .56, .05), on_body(-.02, .44, .05), on_body(-.05, .34, .08)], [.05, .075, .01], linen('B'), flat=.5, groove=.15)]
def open_front(o, keep):
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(~keep)[0]], context='VERTS'); bm.to_mesh(o.data); bm.free(); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .024; s.offset = 1; return o
outfit('pirate', pirate, lambda: [collar(velvet('B'), .24, 1.11, .055, 1.4), tube([(0, -.27, 1.15), (.0, -.35, 1.05), (.02, -.37, .93)], [.05, .10, .03], linen('#fff8ea'), flat=.45, groove=.2, grooves=4)], lambda: velvet('A'), flare=.035, cuff=gold, r=(.146, .134, .130))
def knight():
    pl = lambda t='A': mat(t, rough=.28, bump=.05, scale=10, vary=.06, coat=.6, spec=.8); out = trousers(mat('B', rough=.6, bump=.6, scale=70)) ; out += boots(pl(), gold(), h=.24, sole='#3a3f55') + [ball(.10, (s * .185, -.10, .42), pl(), (1.1, .8, 1.0)) for s in (-1, 1)]
    out += [torso(pl(), 1.03)] + [turned([(.47 + i * .012, .52 - i * .07), (.44 + i * .012, .585 - i * .07), (.40, .63 - i * .05)], pl(), squash=SQ, thick=.018, trim=gold(), rows=2) for i in (1, 0)] + [line_on([(0, 1.08), (0, .9), (0, .68)], .015, gold(), .03), plate(round_star(.115, .064), .03, gold(), .024, tuple(on_body(0, .87, .035)), (math.radians(96), 0, 0)), ball(.036, tuple(on_body(0, .87, .075)), gem('C'))] + belt(.625, mat('B', rough=.5), .41, False)
    return out
def knight_top():
    pl = mat('A', rough=.28, bump=.05, scale=10, vary=.06, coat=.6, spec=.8); out = [turned([(.30, 1.05), (.27, 1.13), (.20, 1.24)], pl, squash=.92, thick=.03, trim=gold(), rows=2)]
    for s in (-1, 1):
        for i in range(2): o = ball(1, (s * (.335 + i * .05), -.01, 1.03 - i * .075), pl, (.175 - i * .012, .175 - i * .01, .115)); out += [o, ring(.155 - i * .01, .014, (s * (.345 + i * .055), -.01, .985 - i * .075), (0, s * .35, 0), gold())]
    return out
outfit('armour', knight, knight_top, lambda: mat('A', rough=.28, bump=.05, scale=10, vary=.06, coat=.6, spec=.8), cuff=gold, r=(.128, .122, .125), hand_m=lambda: mat('B', rough=.55, bump=.3, scale=50))
def viking():
    fur_m = lambda: mat('C', rough=.95, bump=.9, scale=26, vary=.3, sheen=.3); out = trousers(linen('B')) + boots(leather('#6b4a2e'), None, h=.24) + [skirted(leather('A', coat=0), .36, .47, gold(), .02)] + belt(.61, leather('#4b2f22'), .41, False) + [cone(.10, .10, .035, front(.61, .41, .03), (math.pi / 2, 0, 0), gold()), ball(.04, front(.61, .41, .055), gem('#e8503c'))]
    out += [ring(.142, .06, (s * .185, .01, .35), m=fur_m()) for s in (-1, 1)]; return out + [ball(.022, on_body(x, z, .008), silver()) for z in (.75, .87) for x in (-.24, -.12, 0, .12, .24)]
def viking_top():
    o = turned([(.44, .95), (.40, 1.05), (.28, 1.16), (.19, 1.23)], None, squash=.90, thick=.05, ripple=.02, folds=9); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; paint(o, lambda v: dict(mask=np.tile((0., 0, 1), (len(v), 1)))); return [o, fur(o, 60000, .085, .005, comb=lambda p: np.c_[p[:, 0], p[:, 1], -np.ones(len(p)) * .5], lay=.9), plate(round_star(.07, .04), .03, silver(), .02, (0, -.42, 1.04))]
outfit('viking', viking, viking_top, lambda: linen('B'), cuff=lambda: leather('#4b2f22'), extra=lambda s, p, C, h: [ring(.128, .022, C[-9], (C[-7] - C[-10]).to_track_quat('Z', 'Y').to_euler(), leather('#4b2f22'))])
def ninja():
    m = linen('A'); out = trousers(m, .165) + boots(mat('B', rough=.8), None, h=.10) + [ring(.128, .02, (s * .186, 0, z), m=mat('B', rough=.8)) for s in (-1, 1) for z in (.22, .265, .31)] + [skirted(m, .40, .45, mat('B', rough=.7), .015)]
    return out + [ring(.41, .060, (0, 0, .62), m=mat('C', rough=.7, bump=.2), scale=(1, SQ, 1.2)), ball(.065, front(.62, .41, .045), mat('C', rough=.7)), *[tube([Vector(front(.60, .41, .04)), Vector((s * .08 + .03, -.42, .48)), Vector((s * .11 + .05, -.43, .34 + s * .03))], [.03, .055, .05], mat('C', rough=.7), flat=.3) for s in (-1, 1)], line_on([(-.24, 1.03), (.02, .84), (.13, .66)], .022, mat('B', rough=.7), .012), line_on([(.24, 1.03), (.08, .90)], .022, mat('B', rough=.7), .01)]
outfit('ninja', ninja, lambda: [tube([skull_at(a, -.62, .05) for a in [-1.6 + i * .4 for i in range(9)]], [.02, .085, .10, .085, .02], mat('C', rough=.75, bump=.15), flat=.7, groove=.15, grooves=4)], cuff=lambda: mat('B', rough=.7), r=(.142, .132, .115))
# ─── Courts, stages and workshops ────────────────────────────────────────────
def doublet():
    out = trousers(velvet('B'), .18, .34) + [cone(.115, .12, .3, (s * .185, 0, .28), m=mat('#fdf6ea', rough=.7), bevel=.01) for s in (-1, 1)] + shoes(mat('B', rough=.35, coat=.3), '#5a3a2a') + [skirted(velvet('A'), .47, .43, gold(), .014, 12)] + belt(.60, gold(), .40, False)
    return out + buttons((.70, .80, .90, 1.0)) + [line_on([(s * .10, 1.04), (s * .115, .85), (s * .10, .66)], .013, gold()) for s in (-1, 1)] + [tube([on_body(.27, .99, .02), on_body(.06, .84, .025), on_body(-.18, .70, .025), on_body(-.33, .62, .015)], .045, velvet('C'), flat=.35)]
outfit('doublet', doublet, lambda: [turned([(.29, 1.09), (.27, 1.15), (.19, 1.22)], mat('#fffaf0', rough=.85), ripple=.03, folds=15, squash=.92, thick=.02), ball(.045, (0, -.29, 1.11), gem('#e8503c'))] + [x for s in (-1, 1) for x in (ball(1, (s * .35, 0, 1.02), gold(), (.14, .14, .055)), *[tube([(s * (.35 + .10 * math.cos(a)), .12 * math.sin(a), 1.01), (s * (.38 + .13 * math.cos(a)), .15 * math.sin(a), .92)], .013, gold(), steps=3) for a in (-2.2, -1.6, -1.0, -.4, .2)])], lambda: velvet('A'), cuff=gold, r=(.146, .13, .122))
def suit():
    m = mat('A', rough=.42, bump=.06, scale=60, vary=.05, coat=.15); out = trousers(m, .15) + boots(mat('B', rough=.35, coat=.4), mat('C', rough=.35, coat=.3), h=.26) + [torso(m, 1.0)] + [turned([(.385, .44), (.405, .54), (.405, .60)], mat('B', rough=.42, coat=.2), squash=SQ, thick=.01)] + belt(.61, mat('C', rough=.35, coat=.4), .405, False); return out + [cone(.075, .075, .03, front(.61, .405, .03), (math.pi / 2, 0, 0), gold()), plate([(0, .13), (.15, .10), (.13, -.03), (0, -.14), (-.13, -.03), (-.15, .10)], .02, mat('C', rough=.35, coat=.4), .02, tuple(on_body(0, .90, .012)), (math.radians(98), 0, 0)), plate(round_star(.078, .043), .02, mat('B', rough=.35, coat=.4), .014, tuple(on_body(0, .90, .045)), (math.radians(98), 0, 0))]
outfit('suit', suit, lambda: [ring(.215, .045, (0, 0, 1.13), m=mat('B', rough=.45), scale=(1, .9, 1))], lambda: mat('A', rough=.42, bump=.06, scale=60, vary=.05, coat=.15), cuff=lambda: mat('C', rough=.35, coat=.3), hand_m=lambda: mat('B', rough=.4, coat=.2), r=(.132, .122, .118))
def space():
    m = mat('A', rough=.6, bump=.12, scale=14, vary=.05); out = trousers(m, .178) + boots(mat('A', rough=.45), mat('B', rough=.4, coat=.3), h=.22, sole='#7c88a8') + [torso(m, 1.08)] + [ring(.17, .018, (s * .182, 0, z), m=mat('B', rough=.5)) for s in (-1, 1) for z in (.44,)] + belt(.585, mat('B', rough=.4, coat=.3), .43, False)
    return out + [box((.31, .08, .20), tuple(on_body(0, .84, .035)), (math.radians(7), 0, 0), mat('B', rough=.35, coat=.4), .035)] + [ball(.028, tuple(on_body(x, .87, .085)), gem(c), seg=16) for x, c in ((-.09, '#ff6b5e'), (0, '#ffd257'), (.09, '#6fe0a4'))] + [box((.20, .02, .035), tuple(on_body(0, .79, .085)), (math.radians(7), 0, 0), gem('#8fe6ff'), .012)]
outfit('space', space, lambda: [ring(.30, .055, (0, 0, 1.10), m=silver(), scale=(1, .92, 1)), ring(.27, .05, (0, 0, 1.16), m=mat('B', rough=.4, coat=.3), scale=(1, .92, 1))], lambda: mat('A', rough=.6, bump=.12, scale=14, vary=.05), cuff=lambda: mat('B', rough=.4, coat=.3), r=(.16, .15, .142), hand_m=lambda: mat('C', rough=.5, coat=.1), extra=lambda s, p, C, h: [ring(.150, .016, C[len(C) // 2], (C[len(C) // 2 + 1] - C[len(C) // 2 - 1]).to_track_quat('Z', 'Y').to_euler(), mat('B', rough=.5))])
def lab():
    out = trousers(linen('B')) + shoes(leather('#7a4a2a'), '#4b2f22') + [torso(linen('C'))]; o = skirted(linen('A', weave=40, vary=.04), .27, .50, None, .02, 6); v = verts(o); open_front(o, ~((v[:, 1] < 0) & (np.abs(v[:, 0]) < .055 + .16 * step(v[:, 2], .74, 1.05)))); out.append(o)
    return out + buttons((.66, .56, .46), mat('B', rough=.4), .10, .022) + [box((.14, .03, .13), tuple(on_body(.215, .80, .022)), (0, 0, .5), linen('A', weave=40, vary=.04), .02)] + [tube([on_body(.19 + i * .035, .84, .045), on_body(.19 + i * .035, .93, .045)], .012, mat(c, rough=.4)) for i, c in enumerate(('#e8503c', '#3c8fe8'))]
outfit('lab', lab, lambda: [collar(linen('A', weave=40, vary=.04), .22, 1.12, .055, 1.4)] + [ball(.058, (s * .07, -.29, 1.12), mat('B', rough=.5), (1.2, .5, .8)) for s in (-1, 1)] + [ball(.03, (0, -.305, 1.12), mat('B', rough=.5))], lambda: linen('A', weave=40, vary=.04), flare=.01, cuff=lambda: linen('A', weave=40))
def football():
    m = mat('A', rough=.7, bump=.08, scale=60); o = skirted(m, .42, .43, None, .012); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    def look(v): a = np.arctan2(v[:, 0], -v[:, 1]); s = step(np.cos(a * 11), -.12, .12); return dict(mask=np.stack([1 - s, s, 0 * s], 1))
    paint(o, look, rough=.7, bump=.08, scale=60); return knees() + trousers(mat('C', rough=.7, bump=.08, scale=60), .178, .33) + shoes(mat('C', rough=.35, coat=.3), '#fff6e6', mat('B', rough=.85, bump=.4, scale=60)) + [o] + [plate(p, .008, mat('C', rough=.6), .006, tuple(on_body(0, .86, .012)), (math.radians(98), 0, 0), scale=.9) for p in ([(-.07, .10), (.09, .10), (.09, .045), (.0, -.11), (-.065, -.11), (.02, .045), (-.07, .045)],)]
outfit('football', football, lambda: [ring(.20, .032, (0, -.0, 1.145), m=mat('C', rough=.7, bump=.3, scale=60), scale=(1, .9, 1))], lambda: mat('A', rough=.7, bump=.08, scale=60), short=.50, cuff=lambda: mat('B', rough=.7), flare=.008)
def rocker():
    lth = lambda: leather('A', coat=.35, rough=.36, bump=.2); out = trousers(mat('B', rough=.8, bump=.2, scale=60, weave=30)) + boots(leather('#2b2430'), silver(), h=.20) + [torso(mat('C', rough=.7))]; o = skirted(lth(), .50, .43, silver(), .01); v = verts(o); open_front(o, ~((v[:, 1] < 0) & (np.abs(v[:, 0]) < .10 + .10 * step(v[:, 2], .6, 1.05)))); out.append(o)
    return out + belt(.54, leather('#2b2430'), .425) + [plate([(.02, .13), (.075, .02), (.025, .02), (.05, -.12), (-.065, .03), (-.01, .03), (-.03, .13)], .012, gold(), .008, tuple(on_body(0, .86, .014)), (math.radians(98), 0, 0))] + [ball(.018, on_body(s * x, z, .032), silver(), seg=12) for s in (-1, 1) for x, z in ((.24, .95), (.265, .88), (.28, .81))]
outfit('rocker', rocker, lambda: [turned([(.31, 1.05), (.32, 1.13), (.25, 1.21)], leather('A', coat=.35, rough=.36), squash=.92, thick=.03)], lambda: leather('A', coat=.35, rough=.36, bump=.2), cuff=silver, r=(.146, .13, .122))
def trench():
    m = lambda: linen('A', weave=30); out = trousers(linen('B')) + boots(leather('#5b3a22'), None, h=.14) + [skirted(m(), .20, .52, None, .022, 6)] + belt(.62, linen('A', weave=30, alb=.8), .405) + [line_on([(.03, .56), (.04, .40), (.05, .24)], .012, linen('A', alb=.75), .07)]; return out + buttons((.74, .86, .98), mat('#5b3a22', rough=.4), .11, .026) + buttons((.74, .86, .98), mat('#5b3a22', rough=.4), -.11, .026)
outfit('trench', trench, lambda: [capelet(linen('A', weave=30), None, .92, .45, 6, .012), collar(linen('C'), .215, 1.13, .055, 1.45)], lambda: linen('A', weave=30), flare=.012, cuff=lambda: linen('A', weave=30, alb=.8))
def chef():
    m = lambda: linen('A', weave=0, vary=.04); out = trousers(mat('B', rough=.8, bump=.1)) + shoes(leather('#3a3340'), '#241f2b') + [skirted(m(), .46, .43, None, .015)] + [turned([(.45, .30), (.43, .42), (.41, .60)], linen('C'), ripple=.012, folds=6, squash=SQ, thick=.014)] + [ring(.412, .024, (0, 0, .60), m=linen('C'), scale=(1, SQ, 1))]; return out + buttons((.70, .81, .92), mat('B', rough=.35), .10, .027) + buttons((.70, .81, .92), mat('B', rough=.35), -.10, .027)
outfit('chef', chef, lambda: [tube([(-.21, -.15, 1.18), (0, -.28, 1.10), (.21, -.15, 1.18)], [.05, .075, .05], linen('B'), flat=.6, groove=.12), ball(.052, (0, -.31, 1.09), linen('B')), *[tube([(0, -.31, 1.08), (s * .06, -.35, 1.0), (s * .10, -.36, .93)], [.03, .055, .008], linen('B'), flat=.5) for s in (-1, 1)]], lambda: linen('A', weave=0, vary=.04), cuff=lambda: linen('B'), flare=.01)
def hoodie():
    k = lambda t='A': mat(t, rough=.92, bump=.35, scale=70, vary=.08, sheen=.4, spec=.15); return trousers(mat('B', rough=.85, weave=34, bump=.2, vary=.1)) + shoes(mat('C', rough=.45, coat=.2)) + [turned([(.38, .42), (.435, .46), (.44, .60), (.405, .80), (.35, .97), (.25, 1.12), (.15, 1.22)], k(), squash=SQ), ring(.40, .045, (0, 0, .44), m=k('A'), scale=(1, SQ, 1)), box((.36, .05, .17), tuple(on_body(0, .64, .035)), (math.radians(-3), 0, 0), k(), .04), plate(round_star(.10, .055), .012, k('C'), .010, tuple(on_body(0, .90, .014)), (math.radians(98), 0, 0))]
outfit('hoodie', hoodie, lambda: [tube([(.30 * math.sin(a), -.27 * math.cos(a) + .04, 1.135 + .035 * (1 - math.cos(a))) for a in [k * 2 * math.pi / 14 for k in range(14)]], [.085, .10, .115, .10, .085], mat('A', rough=.92, bump=.35, scale=70, vary=.08, sheen=.4, spec=.15), closed=True, flat=.75)] + [x for s in (-1, 1) for x in (tube([(s * .07, -.33, 1.12), (s * .085, -.36, 1.0), (s * .075, -.36, .92)], .014, mat('#fff8ea', rough=.8)), ball(.022, (s * .075, -.36, .91), mat('C', rough=.4)))], lambda: mat('A', rough=.92, bump=.35, scale=70, vary=.08, sheen=.4, spec=.15), cuff=lambda: mat('A', rough=.92, bump=.5, scale=70, alb=.85), r=(.152, .142, .132))
# ─── No clothes to speak of: fur and feathers, a shell, a wisp ───────────────
def own_mask(v): return np.stack([1 - (b := spot_(v)), b, 0 * b], 1)
def spot_(v): return (1 - step(np.sqrt((v[:, 0] / .27) ** 2 + ((v[:, 2] - .66) / .36) ** 2) + .03 * np.sin(v[:, 0] * 60 + v[:, 2] * 23), .88, 1.0)) * (v[:, 1] < 0)
def own_body(fluffy=True):
    o = fuse([ball(1, (0, 0, .66), None, (.40, .34, .40)), tube([(0, 0, .8), (0, 0, 1.2)], [.30, .17])] + [x for s in (-1, 1) for x in (tube([(s * .17, 0, .45), (s * .185, 0, .12)], [.17, .145]), ball(.16, (s * .185, -.09, .105), scale=(1, 1.3, .72)), *[ball(.055, (s * .185 + i * .078, -.27 + abs(i) * .02, .09)) for i in (-1, 0, 1)])], .018, 7); paint(o, lambda v: dict(mask=own_mask(v)), rough=.55 if not fluffy else .85, bump=.35 if not fluffy else .1, scale=34); return [o] + ([fur(o, 110000, .042)] if fluffy else [])
def neck_scarf(): m = mat('C', rough=.85, bump=.3, scale=60, sheen=.3); return [tube([(.29 * math.sin(a), -.26 * math.cos(a), 1.10 + .02 * math.cos(a)) for a in [k * 2 * math.pi / 12 for k in range(12)]], [.075, .085, .09, .085, .075], m, closed=True, groove=.12, grooves=4), tube([(.12, -.27, 1.08), (.17, -.37, .94), (.20, -.40, .76)], [.05, .085, .075], m, flat=.4, groove=.12)]
def fur_arm(fluffy):
    def make(s, pose):
        parts = arm(s, pose, None, None, (.13, .115, .105), furry=True)
        if pose == 'grip': H = parts.pop(); o = hide_behind(fuse(parts, .015, 5)); parts = [H]
        o = fuse(parts, .0105, 3); paint(o, lambda v: dict(), rough=.55 if not fluffy else .85, bump=.35 if not fluffy else .1, scale=34); return [o] + ([fur(o, 30000, .036, comb=(s * .6, 0, -.8 if pose != 'up' else .6))] if fluffy else [])
    return make
OUT['own'] = (own_body, neck_scarf, fur_arm(True)); OUT['scales'] = (lambda: own_body(False), neck_scarf, fur_arm(False))
def bird_body():
    o = fuse([ball(1, (0, 0, .64), None, (.43, .37, .45)), tube([(0, 0, .8), (0, 0, 1.2)], [.32, .18])], .018, 7); paint(o, lambda v: dict(mask=own_mask(v)), rough=.85); m = mat('#f5a623', rough=.4, coat=.2); feet = [tube([(s * .17, -.02, .16), (s * .17 + i * .10, -.20, .045), (s * .17 + i * .13, -.29, .035)], [.05, .055, .035], m) for s in (-1, 1) for i in (-1, 0, 1)]; return [o, fur(o, 60000, .055, .0085, lay=1.7, jitter=.16)] + feet + [tube([(s * .17, 0, .28), (s * .17, -.02, .08)], .05, m) for s in (-1, 1)]
def wing_arm(s, pose):
    if pose in ('cup', 'grip'):                                   # the wing passes under and its last feathers come up in front
        fm = lambda t: mat(t, rough=.6, bump=.5, scale=8, stretch=(7, 7, .7), vary=.22, flow=True); tips = [tube([(s * (.46 + i * .075), -.42, .60), (s * (.45 + i * .085), -.60, .62), (s * (.44 + i * .092), -.63, .76 - abs(i - 1.5) * .02)], [.035, .062, .012], fm('AB'[i % 2]), flat=.4, up=(0, 1, 0), groove=.1, grooves=2) for i in range(4)]
        rest = [tube([(s * .27, 0, 1.03), (s * .44, -.10, .82), (s * .60, -.40, .62)], [.13, .13, .10], fm('A'), flat=.5, up=(0, 1, 0))] + [tube([(s * (.36 + i * .06), -.06 - i * .05, .84 - i * .045), (s * (.36 + i * .065), -.09 - i * .05, .68 - i * .035), (s * (.38 + i * .07), -.09 - i * .05, .56 - i * .02)], [.05, .07, .01], fm('B'), flat=.25, up=(0, 1, 0), groove=.1, grooves=2) for i in range(4)]
        if pose == 'grip': [hide_behind(o) for o in rest]
        return rest + tips
    end = {'rest': (.60, -.06, .52), 'hold': (.62, -.36, .80), 'up': (.92, -.04, 1.38)}[pose]; a, e = Vector((s * .27, .0, 1.03)), Vector((s * end[0], end[1], end[2])); d = e - a; q = Vector((-d.z, 0, d.x)).normalized() * (-s if pose != 'up' else s) * (1 if pose != 'up' else 1); fm = lambda t: mat(t, rough=.6, bump=.5, scale=8, stretch=(7, 7, .7), vary=.22, flow=True); out = [tube([a, a + d * .5, e], [.13, .13, .06], fm('A'), flat=.5, up=(0, 1, 0))]
    for row, (t, L, w) in enumerate((('B', .34, .075), ('A', .24, .08))):
        for i in range(6): k = .22 + i * .145; p = a + d * k; dirn = (d.normalized() * (.35 + .13 * i) + Vector((0, 0, -1 if pose != 'up' else -.75))).normalized(); out.append(tube([p, p + dirn * L * .5 + Vector((0, -.012 * row, 0)), p + dirn * L], [w * .8, w, .010], fm(t), flat=.25, up=(0, 1, 0), groove=.1, grooves=2))
    return out
OUT['plumage'] = (bird_body, neck_scarf, wing_arm)
def fluke(m_scale, tail_look=True):
    P = [(0, .0, .78), (.02, .02, .54), (.10, .03, .30), (.32, .02, .14), (.60, .0, .20), (.78, -.02, .42)]; o = fuse([tube(P, [.375, .37, .30, .22, .145, .075], seg=36, steps=10, flat=.86)], .016, 5); C = np.array([tuple(p) for p in curve(P, 14)]); out = [o]
    def look(v):
        i = np.argmin(((v[:, None] - C[None]) ** 2).sum(2), 1); t = np.gradient(C, axis=0)[i]; t /= np.linalg.norm(t, axis=1, keepdims=True); d = v - C[i]; side = np.cross(t, (0, 1, 0)); side /= np.linalg.norm(side, axis=1, keepdims=True); ang = np.arctan2((d * side).sum(1), -d[:, 1]); run = i / len(C) * 24; row = np.floor(run); f = run - row; u = (ang / (2 * math.pi) * 18 + .5 * (row % 2)) % 1; edge = np.sqrt((2 * (u - .5)) ** 2 + (1 - f) ** 2 * 1.0); s = step(np.abs(edge - .98), .02, .16); return dict(mask=np.stack([1 - (q := np.clip((row % 3 == 0) * .55, 0, 1)), q, 0 * q], 1), alb=(.55 + .45 * s) * (.85 + .3 * f))
    if m_scale: paint(o, look, rough=.25, coat=.6)
    else: paint(o, lambda v: dict(mask=own_mask(v)), rough=.22, coat=.45)
    fin = mat('C' if m_scale else 'A', rough=.35, bump=.5, scale=8, stretch=(7, 7, .7), vary=.25, flow=True, coat=.3)
    for a, L in ((1.95, .44), (1.55, .30), (.35, .42), (.75, .30)): e = Vector(P[-1]); d = Vector((math.cos(a), -.05, math.sin(a))); out.append(tube([e - Vector((.05, 0, .06)), e + d * L * .5, e + d * L + Vector((.05, 0, -.03))], [.06, .125, .008], fin, flat=.22, up=(0, 1, 0), groove=.14, grooves=3))
    return out
def seashell():
    m = velvet('B', sheen=.5); out = fluke(True) + [torso(skin('D'), .93, .66), turned([(.40, .74), (.385, .83), (.34, .97), (.30, 1.02)], m, squash=SQ, thick=.012)] + [turned([(.45, .69), (.42, .76), (.37, .80)], mat('C', rough=.4, coat=.3), ripple=.03, folds=12, squash=SQ, thick=.014)]
    for s in (-1, 1): out += [tube([on_body(s * .125, .84, .02), on_body(s * .125 + (i - 2) * .034, .91 + .03 * (2 - abs(i - 2)) * .6, .05), on_body(s * .125 + (i - 2) * .055, .97 + .02 * (2 - abs(i - 2)), .025)], [.014, .034, .022], mat('C', rough=.3, coat=.6)) for i in range(5)]
    return out + [ball(.03, on_body(0, .85, .03), mat('#fff6ee', rough=.12, coat=1))]
outfit('seashell', seashell, lambda: [ball(.026, (.235 * math.sin(a), -.225 * math.cos(a) - .02, 1.115 + .035 * abs(math.sin(a))), mat('#fff6ee', rough=.12, coat=1), seg=16) for a in [-1.3 + k * .2 for k in range(14)]], lambda: skin('D'), r=(.108, .100, .094), extra=lambda s, p, C, h: [ring(.103, .017, C[-4], (C[-3] - C[-5]).to_track_quat('Z', 'Y').to_euler(), gold())])
def flipper_cup(s, pose):
    look = lambda o: paint(o, lambda v: dict(), rough=.22, coat=.45); rest = look(fuse([ball(.105, (s * .25, 0, 1.0)), tube([(s * .25, 0, 1.0), (s * .43, -.08, .84), (s * .60, -.42, .63)], [.12, .125, .09], flat=.6, up=(0, 1, 0))], .013, 4)); tip = look(fuse([tube([(s * .50, -.40, .62), (s * .58, -.62, .60), (s * .64, -.70, .76)], [.10, .125, .05], flat=.45, up=(0, 1, 0))], .011, 3))
    if pose == 'grip': hide_behind(rest)
    return [rest, tip]
OUT['dolphin'] = (lambda: fluke(False) + [paint(fuse([ball(1, (0, 0, .82), None, (.37, .32, .30)), tube([(0, 0, .85), (0, 0, 1.2)], [.30, .17])], .018, 7), lambda v: dict(mask=own_mask(v)), rough=.22, coat=.45)], neck_scarf, lambda s, pose: flipper_cup(s, pose) if pose in ('cup', 'grip') else [paint(fuse([ball(.105, (s * .25, 0, 1.0)), tube([Vector((s * .25, 0, 1.0)), Vector((s * .45, -.03, .9 if pose != 'up' else 1.06)), Vector({'rest': (s * .66, -.08, .58), 'hold': (s * .62, -.36, .80), 'up': (s * .86, -.06, 1.38)}[pose])], [.12, .125, .05], flat=.5, up=(0, 1, 0)), *([ball(.085, (s * .61, -.38, .80))] if pose == 'hold' else [])], .015, 5), lambda v: dict(), rough=.22, coat=.45)])
def wisp():
    m = mat('A', rough=.4, sss=.55, bump=.05, scale=6, coat=.15); o = turned([(.40, .16), (.44, .30), (.43, .55), (.36, .85), (.25, 1.08), (.14, 1.22)], m, ripple=.075, folds=6, squash=.86, sway=.05, power=1.1); return [o]
OUT['wisp'] = (wisp, lambda: [tube([(-.17, -.17, 1.13), (0, -.27, 1.09), (.17, -.17, 1.13)], .02, mat('C', rough=.5))] + [ball(1, (s * .085, -.29, 1.08), mat('C', rough=.6), (.085, .035, .06), (0, s * .3, 0)) for s in (-1, 1)] + [ball(.034, (0, -.31, 1.08), gem('#ffd257'))], lambda s, pose: arm(s, pose, mat('A', rough=.4, sss=.55, coat=.15), None, (.125, .115, .10), hand_m=mat('A', rough=.4, sss=.55, coat=.15)))
def bot():
    m = lambda t='A': shiny(t, bump=.03); jo = mat('B', rough=.4, coat=.3); out = [fuse([ball(.40, (0, 0, .74), scale=(1, .84, .98)), box((.62, .50, .44), (0, 0, .74), bevel=.14)], .02, 12, m())] + [ring(.17, .05, (0, 0, 1.12 + i * .045), m=jo) for i in range(2)]
    for s in (-1, 1): out += [ring(.105, .032, (s * .18, 0, .42 - i * .06), m=jo) for i in range(4)] + [fuse([ball(.165, (s * .19, -.07, .14), scale=(.98, 1.35, .82))], .016, 4, m()), box((.30, .44, .06), (s * .19, -.07, .035), m=jo, bevel=.025)]
    return out + [cone(.145, .145, .05, (0, -.345, .80), (math.pi / 2, 0, 0), jo), cone(.115, .115, .05, (0, -.362, .80), (math.pi / 2, 0, 0), mat('C', rough=.15, coat=1, emit=.5)), *[ball(.022, (x, -.335, .60), gem(c), seg=14) for x, c in ((-.08, '#ff6b5e'), (0, '#ffd257'), (.08, '#6fe0a4'))]]
def bot_arm(s, pose):
    jo = mat('B', rough=.4, coat=.3); parts = arm(s, pose, None, None, (.09, .09, .09), hand_m=shiny('A', bump=.03), cap=False); grip = pose == 'grip'; pose = 'cup' if grip else pose; H = parts[-1]; C = curve([Vector(p) for p in {'cup': [(s * .245, .01, 1.02), *[(s * x, y, z) for x, y, z in CUP]], 'rest': [(s * .245, .01, 1.02), (s * .41, .0, .93), (s * .52, -.05, .77), (s * .57, -.12, .64)], 'hold': [(s * .245, .01, 1.02), (s * .43, -.02, .92), (s * .55, -.15, .80), (s * .60, -.32, .80)], 'up': [(s * .245, .01, 1.02), (s * .45, .0, 1.04), (s * .65, -.04, 1.15), (s * .79, -.08, 1.33)]}[pose]], 12); bpy.data.objects.remove(parts[0], do_unlink=True); out = [ring(.075, .028, C[i], (C[min(i + 1, len(C) - 1)] - C[i - 1]).to_track_quat('Z', 'Y').to_euler(), jo) for i in range(9, len(C), 3)]
    out += [ball(.145, (s * .33, .0, .985), shiny('A', bump=.03)), ring(.10, .035, C[-1], (C[-1] - C[-3]).to_track_quat('Z', 'Y').to_euler(), shiny('A', bump=.03))]
    if grip: [hide_behind(o) for o in out]
    return out + [H]
OUT['chassis'] = (bot, lambda: [ball(.001, (0, 0, .9), mat('B'))], bot_arm)


def make_arm(name, s, pose):
    spec = OUT[name][2]
    if callable(spec): return spec(s, pose)
    k = dict(spec); m = k.pop('m')(); k = {a: (b() if a in ('cuff', 'hand_m') and callable(b) else b) for a, b in k.items()}; return arm(s, pose, m, **k)
