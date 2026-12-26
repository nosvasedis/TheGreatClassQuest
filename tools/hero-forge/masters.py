"""The Quest Masters: the teachers' own figures. Grown-up proportions (three heads tall; the children's heroes are two),
slim, with long coats and cardigans. Pictures: gm_body_, gm_top_, gm_arm_<outfit>_<side>_<pose>, gm_grip_, gm_prop_.
The head is one of the heroes' own, laid smaller and higher by functions/livingHero/teacher.mjs. Colours: A coat, B second, C accent, D skin."""
from anatomy import *
import gear as gr, tailor as tl

SQ = .78; PROF = [(.29, .70), (.305, .90), (.262, 1.08), (.300, 1.32), (.275, 1.47), (.175, 1.58), (.105, 1.63)]
def r_at(z, P=PROF):
    if z <= P[0][1]: return P[0][0]
    for (r0, z0), (r1, z1) in zip(P, P[1:]):
        if z <= z1: k = (z - z0) / (z1 - z0); return r0 + (r1 - r0) * k
    return P[-1][0]
def on(x, z, out=.012, w=0): r = r_at(z) + w; return Vector((x, -(math.sqrt(max(.03, 1 - (x / r) ** 2)) * r * SQ + out), z))
def torso(m, lo=.74, w=0): return turned([(r + w, z) for r, z in [(r_at(lo), lo)] + [p for p in PROF if p[1] > lo + .05]], m, squash=SQ)
def neck(): return tube([(0, .02, 1.50), (0, .0, 1.62), (0, -.005, 1.80)], [.115, .100, .108], skin('D'))
def shoes(m, sole='#3a2a22', heel=.0):
    out = []
    for s in (-1, 1): out += [fuse([ball(.105, (s * .125, -.10, .085), scale=(.86, 1.55, .66)), cone(.080, .085, .16, (s * .125, .02, .14), bevel=0)], .012, 6, m), box((.165, .33, .035), (s * .125, -.085, .02), m=mat(sole, rough=.7), bevel=.016)]
    return out
def boots(m, h=.42, cuff=None):
    out = []
    for s in (-1, 1):
        out += [fuse([ball(.110, (s * .125, -.10, .09), scale=(.88, 1.5, .68)), tube([(s * .125, .02, .08), (s * .125, .02, h * .6), (s * .122, .01, h)], [.085, .092, .105])], .012, 6, m), box((.175, .33, .04), (s * .125, -.085, .02), m=mat('#3a2a22', rough=.7), bevel=.018)]
        if cuff: out.append(ring(.106, .022, (s * .122, .01, h), m=cuff))
    return out
def trousers(m, lo=.13): return [fuse([tube([(s * .115, 0, .84), (s * .122, -.005, .50), (s * .125, .01, lo)], [.150, .112, .100]) for s in (-1, 1)] + [ball(.285, (0, 0, .86), scale=(1, SQ, .55))], .014, 6, m)]
def line(pts, r, m, out=.012, w=0, flat=.6): return tube([on(x, z, out, w) for x, z in pts], r, m, flat=flat)
def dots(zs, m=None, x=0, r=.018, w=0): return [ball(r, tuple(on(x, z, .012, w)), m or gold(), (1, .55, 1), seg=16) for z in zs]
def belt(z=.98, m=None, w=.012): return [ring(r_at(z) + w, .026, (0, 0, z), m=m or leather('#6b3f25'), scale=(1, SQ, 1.25)), box((.095, .024, .075), tuple(on(0, z, .022, w)), m=gold(), bevel=.010), box((.05, .03, .034), tuple(on(0, z, .026, w)), m=leather('#4a2c1c'), bevel=.007)]
def lapels(m, lo=1.12, w=.03, wide=.10):
    """Two turned-back lapels from the neck to the first button."""
    return [tube([on(s * .085, 1.60, .02, w), on(s * (.10 + wide * .5), 1.45, .022, w), on(s * .055, 1.28, .022, w), on(s * .012, lo, .018, w)], [.030, .062, .046, .010], m, flat=.24, up=(0, -1, 0)) for s in (-1, 1)]
def shirt(m=None, tie=None, z0=1.05):
    m = m or mat('#fff8ec', rough=.8, bump=.1); out = [torso(m, z0)] + [tube([Vector((s * .02, -.150, 1.565)), Vector((s * .085, -.125, 1.615)), Vector((s * .125, -.02, 1.66))], [.030, .038, .030], m, flat=.35, up=(0, -.6, 1)) for s in (-1, 1)]
    if tie: out += [ball(.030, tuple(on(0, 1.555, .022)), tie, (1, .7, 1.05)), tube([on(0, 1.545, .020), on(0, 1.38, .022), on(0, 1.18, .020), on(0, 1.10, .014)], [.020, .034, .046, .006], tie, flat=.3, up=(0, -1, 0))]
    return out
def coat(m, lo=.36, hem=.40, waist=.29, trim=None, open_=.0, folds=7, ripple=.022, top=1.56, rows=2):
    """The skirts and back of a long coat; it stands open at the front."""
    o = turned([(hem, lo), (hem - .03, lo + .16), (.345, .80), (waist, 1.06), (.332, 1.30), (.300, 1.46), (.20, top)], m, ripple=ripple, folds=folds, squash=.82, trim=trim, rows=rows, sway=.008)
    v = verts(o); a = np.arctan2(v[:, 0], -v[:, 1]); k = open_ * (1 - step(v[:, 2], .92, 1.18)); front = np.abs(a) < .9; push = np.where(front, np.sign(a + 1e-6) * k * np.cos(np.clip(np.abs(a) / .9, 0, 1) * math.pi / 2), 0)
    a2 = a + push; r = np.hypot(v[:, 0], v[:, 1] / .82); v[:, 0] = r * np.sin(a2); v[:, 1] = -r * np.cos(a2) * .82; set_verts(o, v); return o
def tail_coat(m, lo=.36, gap=.42, trim=None, **k):
    """An open coat: the same shape without its front strip."""
    o = coat(m, lo, trim=trim, **k); bpy.context.view_layer.update(); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data)
    dead = []; half_at = lambda z: .035 + gap * max(0, min(1, (1.30 - z) / .75)) * .34 + max(0, z - 1.30) * .42
    for f in bm.faces:
        c = f.calc_center_median()
        if c.y < 0 and abs(c.x) < half_at(c.z): dead.append(f)
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    for v in bm.verts:   # the two edges fall in one clean line
        if v.co.y < 0 and v.is_boundary and abs(v.co.x) < half_at(v.co.z) + .06 and lo + .01 < v.co.z < 1.5: v.co.x = math.copysign(half_at(v.co.z), v.co.x)
    bm.to_mesh(o.data); bm.free(); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .030; s.offset = 1; return o
def ghosts(head=True, body=False):
    if head: ghost(ball(1, (0, 0, 2.10), mat('#8f6a55'), (.44, .40, .42)))
    if body: ghost(torso(mat('#8f8a95'), .5))

CUPQ = [(.36, -.02, 1.24), (.43, -.17, 1.06), (.455, -.32, 1.03)]
def arm(s, pose, m, cuff=None, r=(.098, .082, .072), flare=0, hand_m=None, short=0, patch=None, under=None):
    grip = pose == 'grip'; pose = 'cup' if grip else pose; a = Vector((s * .245, .01, 1.455))
    P = [Vector(p) for p in {'rest': [a, (s * .345, .015, 1.25), (s * .375, -.02, 1.05), (s * .385, -.09, .88)], 'cup': [a, *[(s * x, y, z) for x, y, z in CUPQ]], 'hold': [a, (s * .37, -.02, 1.25), (s * .44, -.15, 1.10), (s * .47, -.32, 1.12)], 'up': [a, (s * .41, .0, 1.47), (s * .535, -.05, 1.62), (s * .60, -.08, 1.80)]}[pose]]; C = curve(P, 12); out = []
    if short:
        k = int(len(C) * short); out.append(tube([C[max(0, k - 6)], *C[k::6], C[-1]], [.070, .070, .060], hand_m or skin('D'), seg=24, steps=4)); out.append(tube([C[0], C[k // 3], C[2 * k // 3], C[k]], [r[0], r[0], r[1] + .006 + flare], m, seg=28, steps=6, groove=.03, grooves=5)); out.append(ring(r[1] + .008 + flare, .020, C[k], (C[k] - C[k - 2]).normalized().to_track_quat('Z', 'Y').to_euler(), m))
    else:
        out.append(tube(P, [r[0], r[1], r[2] + flare * .5, r[2] + flare], m, seg=28, steps=10, groove=.05 if flare else .03, grooves=5)); d = (C[-1] - C[-3]).normalized()
        if under: out.append(tube([C[-1] - d * .05, C[-1] + d * .03], [r[2] - .006, r[2] - .008], under, seg=24, steps=3))
        if cuff: out.append(ring(r[2] + flare - .004, .019, C[-1], d.to_track_quat('Z', 'Y').to_euler(), cuff))
    out.append(ball(r[0] * 1.02, a, m, seg=128))
    if patch: e = C[len(C) // 2]; out.append(ball(1, tuple(e + Vector((s * .040, .012, -.01))), patch, (.050, .062, .085), seg=32))
    d = (C[-1] - C[-3]).normalized(); h = C[-1] + d * .055; H = hand(h, s, 'fist' if pose == 'hold' else pose, hand_m, .70, way=d); out.append(H)
    if grip: [hide_behind(o) for o in out if o is not H]
    return out

OUT = {}
def outfit(n, body, top, sleeve, **k): OUT[n] = (body, top, dict(m=sleeve, **k))
brass = lambda: gold()
def star_pin(at, r=.045, t=None): return [plate(round_star(r, r * .56), .012, t or gold(), .012, tuple(at))]

# The guide: a long travelling coat over a buttoned waistcoat, a star clasp at the throat.
def guide(): return trousers(linen(DARK), .34) + boots(leather('#5e3a26'), .46, leather('#7a4c30')) + [neck(), torso(velvet('B'), .84, .012)] + dots((1.36, 1.26, 1.16, 1.06), r=.019, w=.012) + [line([(-.12, 1.10), (-.05, 1.05), (0, 1.075)], .007, gold(), .02, .012)] + belt(.96, w=.018) + [tail_coat(velvet('A'), .30, .50, gold(), hem=.42, waist=.302)]
DARK = '#3f3a4e'
def guide_top(): return [turned([(.345, 1.36), (.315, 1.45), (.215, 1.56), (.150, 1.61)], velvet('A'), squash=.86, thick=.022, trim=gold(), rows=1), turned([(.150, 1.555), (.172, 1.63), (.182, 1.70)], velvet('C'), squash=.92, thick=.018)] + star_pin((0, -.268, 1.505), .062) + [ball(.017, (0, -.300, 1.505), gem('#7fe3ff'))]
outfit('guide', guide, guide_top, lambda: velvet('A'), cuff=lambda: velvet('C'), flare=.014)

# The scholar: a tweed jacket with elbow patches, shirt and tie.
def tweed(): return mat('A', rough=.92, bump=.5, scale=70, vary=.28, weave=34, sheen=.35, spec=.15)
def scholar(): return trousers(linen('B')) + shoes(leather('#6b3f25', coat=.5)) + [neck()] + shirt(None, mat('C', rough=.5, sheen=.4), .92) + [tail_coat(tweed(), .72, .30, None, hem=.345, waist=.296, ripple=.006), *lapels(tweed(), 1.10, .034), *dots((1.05, .95), leather('#6b3f25'), .03, .020, .04)] + [plate([(-.045, 0), (0, .05), (.045, 0), (.03, -.02), (-.03, -.02)], .010, mat('C', rough=.6), .006, tuple(on(.165, 1.33, .030, .034)), (math.pi / 2, 0, .35))]
outfit('scholar', scholar, None, tweed, patch=lambda: leather('#8a5a38'), under=lambda: mat('#fff8ec', rough=.8))

# The storyteller: a chunky cardigan over a long skirt.
def knit(t='A'): return mat(t, rough=.95, bump=1, scale=30, stretch=(3, 3, .5), vary=.2, weave=22, sheen=.5, spec=.12)
def story(): return shoes(leather('#7a4a2a', coat=.3)) + [neck(), turned([(.375, .22), (.355, .36), (.315, .72), (.285, .92), (.262, 1.06)], linen('B'), ripple=.030, folds=9, squash=.84, sway=.008, trim=mat('C', rough=.7), rows=4), torso(mat('#fff4e4', rough=.8, bump=.1), 1.02, .004)] + [tail_coat(knit(), .66, .34, None, hem=.350, waist=.300, ripple=.010)] + dots((1.12, 1.02, .92), leather('#8a5636'), .055, .022, .04)
def story_top(): return [tube([(-.20, -.10, 1.52), (-.155, -.215, 1.40), (-.075, -.29, 1.20)], [.040, .048, .036], knit(), flat=.5), tube([(.20, -.10, 1.52), (.155, -.215, 1.40), (.075, -.29, 1.20)], [.040, .048, .036], knit(), flat=.5), turned([(.20, 1.50), (.176, 1.58), (.150, 1.64), (.135, 1.69)], knit('C'), squash=.92, thick=.030, ripple=.008, folds=9)]
outfit('story', story, story_top, knit, r=(.108, .094, .086), cuff=knit, flare=.006)

# The gala: a long evening dress with a shawl of stars.
def gala():
    out = [neck(), turned([(.455, .035), (.42, .16), (.345, .52), (.302, .82), (.245, 1.04), (.262, 1.18), (.288, 1.32), (.262, 1.45), (.17, 1.56)], velvet('A'), ripple=.036, folds=8, squash=.84, sway=.010, trim=gold(), rows=2)]
    for i, (x, z) in enumerate(((-.12, .30), (.10, .42), (.22, .24), (-.22, .48), (.0, .20), (-.04, .58), (.16, .66), (-.14, .74))): r = .345 + (.52 - z) * .19; out.append(plate(star(.030, .010, 4), .006, gold(), .006, (x, -(math.sqrt(max(.02, 1 - (x / r) ** 2)) * r * .84 + .022), z), (math.radians(78), 0, 0)))
    return out + [ring(.252, .024, (0, 0, 1.04), m=gold(), scale=(1, .82, 1.3))]
def gala_top(): return [turned([(.375, 1.20), (.36, 1.30), (.305, 1.44), (.20, 1.54)], mat('B', rough=.55, sheen=.8, bump=.12, scale=40), ripple=.026, folds=9, squash=.88, thick=.016, trim=mat('C', rough=.35, coat=.3), rows=2)] + star_pin((0, -.300, 1.43), .055) + [ball(.018, (0, -.325, 1.43), gem('C'))]
outfit('gala', gala, gala_top, lambda: mat('A', rough=.7, sheen=.7, bump=.1), r=(.088, .070, .060), flare=.020, cuff=brass)

# The explorer: rolled sleeves, a pocketed waistcoat and a satchel.
def explorer():
    out = trousers(linen('C'), .32) + boots(leather('#7a4a2a'), .40, leather('#5e3a26')) + [neck()] + shirt(linen('B'), None, .84) + [tail_coat(leather('A', coat=.15), .80, .18, None, hem=.330, waist=.298, ripple=.004)] + belt(.90, w=.03)
    for s in (-1, 1): out += [box((.115, .028, .10), tuple(on(s * .165, 1.13, .030, .036)), (0, 0, s * .32), leather('A', coat=.15), .014), box((.125, .034, .035), tuple(on(s * .165, 1.18, .034, .036)), (0, 0, s * .32), leather('A', coat=.15), .010), ball(.012, tuple(on(s * .165, 1.17, .060, .036)), gold())]
    return out
def explorer_top(): p = [on(x, z, .035, .045) for x, z in ((.235, 1.50), (.14, 1.36), (.0, 1.20), (-.14, 1.03), (-.24, .90))]; return [tube([Vector((.20, .06, 1.575)), *p, Vector((-.33, -.10, .80))], .022, leather('#6b3f25'), flat=.45, up=(0, -1, 0)), box((.22, .13, .22), (-.335, -.12, .72), (0, 0, -.35), leather('#8a5636', coat=.2), .03), box((.23, .145, .10), (-.337, -.125, .79), (0, 0, -.35), leather('#6b3f25', coat=.2), .025), ball(.02, (-.31, -.205, .745), gold()), tube([(-.19, -.13, 1.555), (0, -.225, 1.50), (.19, -.13, 1.555)], [.045, .055, .045], velvet('C')), ball(1, (0, -.245, 1.475), velvet('C'), (.045, .03, .04))]
outfit('explorer', explorer, explorer_top, lambda: linen('B'), short=.52)

# The star keeper: a hooded robe, a sash and a long stole with constellations.
def keeper():
    out = shoes(leather('#5e3a26')) + [neck(), turned([(.43, .07), (.40, .22), (.345, .62), (.300, .92), (.275, 1.05), (.305, 1.30), (.275, 1.47), (.17, 1.58)], velvet('A'), ripple=.030, folds=7, squash=.84, sway=.008, trim=mat('C', rough=.6), rows=3), ring(.284, .040, (0, 0, 1.02), m=velvet('C'), scale=(1, .84, 1.3))]
    for s in (-1, 1):
        q = [Vector((s * .145, -.225, 1.46)), Vector((s * .125, -.285, 1.22)), Vector((s * .115, -.290, .96)), Vector((s * .125, -.325, .60)), Vector((s * .135, -.355, .36))]; out.append(tube(q, [.058, .062, .062, .066, .066], velvet('B'), flat=.16, up=(0, -1, 0)))
        out += [plate(star(.034, .011, 4), .006, gold(), .006, (s * x, y, z), (math.radians(82), 0, 0)) for x, y, z in ((.122, -.305, .84), (.128, -.335, .62), (.135, -.362, .44))] + [ball(.012, (s * x, y, z), gold(), seg=12) for x, y, z in ((.10, -.31, .74), (.15, -.35, .53))]
    return out
def keeper_top(): return [turned([(.350, 1.33), (.325, 1.42), (.235, 1.54), (.185, 1.60), (.215, 1.66)], velvet('B'), squash=.90, thick=.026, ripple=.010, folds=6, trim=gold(), rows=1)] + star_pin((0, -.300, 1.46), .058)
outfit('keeper', keeper, keeper_top, lambda: velvet('A'), r=(.100, .092, .090), flare=.050, cuff=lambda: mat('C', rough=.6))

def campus():
    return trousers(linen('B')) + shoes(leather('#593b32')) + [neck()] + shirt(linen('A'), velvet('C'), .86) + belt(.90)
def campus_top():
    return [box((.117,.027,.105), tuple(on(.145,1.31,.016)), (0,0,.37), linen('A'), .012)] + star_pin(on(.14,1.32,.04),.026)
outfit('campus', campus, campus_top, lambda: linen('A'), short=.53)

def pullover():
    return trousers(linen('B')) + shoes(leather('#45384c')) + [neck(), torso(knit(), .80, .018),
        ring(.178,.048,(0,0,1.595),m=knit('C'),scale=(1,.90,1.45)),
        ring(.312,.027,(0,0,.82),m=knit('A'),scale=(1,.78,1.6))]
def pullover_top():
    return [tube([on(x,1.28+.17*abs(x),.008,.02) for x in (-.26,-.19,-.10,0,.10,.19,.26)],.026,knit('C'),flat=.45,up=(0,-1,0))] + star_pin(on(0,1.28,.05),.042)
outfit('pullover', pullover, pullover_top, knit, r=(.108,.094,.086), cuff=lambda: knit('C'))

def make_arm(n, s, pose):
    k = dict(OUT[n][2]); m = k.pop('m')(); return arm(s, pose, m, **{a: (b() if callable(b) else b) for a, b in k.items()})

# ─── What they carry: the heroes' own things, a little smaller, in a grown-up hand ───
def moved(f, to, k=.80, by=(0, 0, 0)):
    def g():
        before = set(bpy.data.objects); f(); bpy.context.view_layer.update(); M = Matrix.Translation(Vector(to) + Vector(by)) @ Matrix.Scale(k, 4) @ Matrix.Translation(-Vector((gr.X, gr.Y_, gr.H_)))
        for o in set(bpy.data.objects) - before: o.matrix_world = M @ o.matrix_world
    return g
FIST = (.485, -.385, 1.135); PALM = (.475, -.375, 1.075)
def mug():
    c = Vector((gr.X, gr.Y_, gr.H_)); m = shiny('A'); return [turned([(.10, -.13), (.135, -.10), (.140, .10), (.145, .13)], m, tuple(c), thick=.022), ball(1, tuple(c + Vector((0, 0, .095))), mat('#7a4526', rough=.2, coat=.6), (.128, .128, .012)), tube([c + Vector((.13, -.02, .07)), c + Vector((.225, -.03, .06)), c + Vector((.225, -.03, -.05)), c + Vector((.13, -.02, -.07))], .022, m), plate(round_star(.055, .030), .008, mat('B', rough=.4), .007, tuple(c + Vector((-.015, -.150, .0))))]
def pointer(): X, Y, H = gr.X, gr.Y_, gr.H_; return [tube([(X + .01, Y, H - .20), (X, Y, H + .10), (X + .05, Y, H + .62)], [.026, .022, .012], leather('#6b3f25')), ring(.028, .011, (X, Y, H + .12), m=gold()), plate(round_star(.085, .048), .03, mat('A', rough=.25, coat=.7, emit=.35), .022, (X + .055, Y, H + .70))]
PROP = dict(book=moved(gr.PROP['book'][0], PALM, .78, (0, 0, .13)), mug=moved(mug, PALM, .84, (0, 0, .115)), lantern=moved(gr.PROP['lantern'][0], FIST, .95), quill=moved(tl.PROP2['quill'][0], FIST, .78), pointer=moved(pointer, FIST, .9))
for name in ('paintbrush','magnifier','microphone','staff','wand','flask','trophy','apple','snowglobe'):
    palm = name in ('apple','snowglobe','flask','trophy')
    lift = -.063 if name == 'flask' else .115 if palm else 0
    PROP[name] = moved({**gr.PROP, **tl.PROP2}[name][0], PALM if palm else FIST, .75, (0, 0, lift))
G = {}
for n, (body, top, _) in OUT.items():
    G[f'gm_body_{n}'] = (body, [ghosts])
    if top: G[f'gm_top_{n}'] = (top, [ghosts])
    for s, side in ((-1, 'l'), (1, 'r')):
        for pose in ('rest', 'up') + (('hold', 'cup', 'grip') if s == 1 else ()): G[f'gm_grip_{n}' if pose == 'grip' else f'gm_arm_{n}_{side}_{pose}'] = ((lambda n=n, s=s, pose=pose: make_arm(n, s, pose)), [lambda pose=pose: ghosts(pose != 'up')])
for n, f in PROP.items(): G[f'gm_prop_{n}'] = (f, [])

def trimmed():
    """A trimmed beard: one soft shell on the jaw, thin at its edges."""
    import hair as hr; nu, nv = 90, 26; V = []; F = []
    for i in range(nu):
        az = -1.42 + 2.84 * i / (nu - 1); a = abs(az); top = -.70 + (.0 if a < .26 else .95 * min(1, (a - .26) / 1.16) ** 1.25) + .012 * math.sin(az * 31); low = -1.30
        for j in range(nv):
            t = j / (nv - 1); el = low + (top - low) * t; edge = min(1, (1 - t) / .22) ** .6; side = min(1, (1.42 - a) / .25) ** .7; V.append(skull_at(az, el, .004 + .052 * edge * side + .006 * math.sin(az * 46 + el * 9)))
    F = [(i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1) for i in range(nu - 1) for j in range(nv - 1)]; return [mesh(V, F, hr.hm())]
G['gm_beard_trim'] = (trimmed, [])

# Separate jaw and lip sculptures. The lower edge rolls under the chin, while
# the centre of the cheek line dips below even the open laughing mouth.
def jaw(style):
    import hair as hr
    width, lift, drop, edge = {
        'stubble': (1.42, .011, .0, -.67),
        'boxed': (1.40, .061, .041, -.64),
        'full': (1.42, .090, .113, -.64),
        'goatee': (.43, .052, .031, -.65),
        'strap': (1.42, .032, .01, -.91),
    }[style]
    nu, nv = 133, 34
    vertices = []
    for i in range(nu):
        az = width * (2 * i / (nu - 1) - 1)
        a = abs(az)
        side = min(1, (width - a) / min(.22, width * .4)) ** .6
        top = edge + (.16 * (a / width) ** 2 if style == 'goatee' else
                      (.84 if style == 'strap' else .59) * max(0, (a - .19) / (width - .19)) ** 1.4)
        if style in ('boxed', 'full'):
            top += .19 * math.exp(-((a - .34) / .145) ** 2)
        if style == 'goatee':
            top -= .27 * (a / width) ** 5
        for j in range(nv):
            t = j / (nv - 1)
            el = -1.42 + (top + 1.42) * t
            taper = min(1, (1 - t) / .19, t / .22) ** .65 * side
            grain = .047 * math.sin(az * 59 + 4 * el) + .032 * math.sin(az * 97 - 5 * el)
            if style == 'stubble': grain = random.uniform(-.45, .45)
            angle = az * (1.45 - .45 * t) if style == 'goatee' else az
            p = skull_at(angle, el, .003 + lift * taper * (1 + grain))
            p.z -= drop * taper * (1 - t) ** .7
            vertices.append(p)
    faces = [(i*nv+j, (i+1)*nv+j, (i+1)*nv+j+1, i*nv+j+1)
             for i in range(nu-1) for j in range(nv-1)]
    return [mesh(vertices, faces, hr.hm(rough=.61 if style == 'stubble' else .44))]

def lip(style):
    import hair as hr
    # azimuth, elevation, lift, radius. Taper at the smile corners.
    path = {
        'neat': [(0,-.398,.014,.017),(.105,-.392,.026,.032),(.21,-.415,.022,.028),(.29,-.45,.013,.006)],
        'pencil': [(0,-.41,.012,.008),(.09,-.405,.018,.016),(.205,-.421,.015,.013),(.32,-.44,.012,.003)],
        'chevron': [(0,-.40,.018,.03),(.11,-.397,.03,.046),(.23,-.431,.032,.049),(.345,-.53,.014,.009)],
        'horseshoe': [(0,-.394,.014,.025),(.147,-.40,.025,.039),(.254,-.455,.029,.036),(.29,-.574,.023,.032),(.32,-.714,.01,.009)],
    }[style]
    return [tube([skull_at(s*a, el, lift) for a, el, lift, r in path],
                 [r for a, el, lift, r in path], hr.hm(), flat=.78, groove=.09, grooves=4)
            for s in (-1, 1)]

def long_jaw():
    import hair as hr
    return hr.beard(.62, 11, .125, with_moustache=False)

G['gm_beard_long'] = (long_jaw, [])
for style in ('stubble', 'boxed', 'full', 'goatee', 'strap'):
    G['gm_beard_' + style] = (lambda style=style: jaw(style), [])
for style in ('neat', 'pencil', 'chevron', 'horseshoe'):
    G['gm_beard_' + style] = (lambda style=style: lip(style), [])

def grown_hair(style):
    import hair as hr
    if style == 'buzz': return [hr.cap(hr.short,.026,hr.coil())]
    if style == 'receding':
        def line(a):
            return hr.short(a) + .36 * math.exp(-((abs(a)-.56)/.38)**2) + .09 * math.exp(-(a/.7)**2)
        return [hr.cap(line,.04)] + hr.sides(.01,4,.063)
    if style == 'fringe':
        return [hr.cap(lambda a: min(1.54, hr.short(a) + 1.24 * max(0,min(1,(1.27-abs(a))/.52))),.025)] + hr.sides(.02,4,.055,1.21)
    return [hr.cap(hr.short,.056)] + hr.sides(-.07,4,.064) + [
        hr.lock([(a,.59+.06*abs(a),.018),(a+.09,.88,.133),(a+.20,1.24,.15),(a+.32,1.53,.10),(a+.40,1.85,.055)],
                [.025,.096,.105,.065,.012]) for a in np.linspace(-.9,.9,11)]
for style in ('buzz','receding','fringe','slick'):
    G['gm_hair_' + style] = (lambda style=style: grown_hair(style), [])

def frames(style):
    m = mat('A',rough=.28,coat=.7)
    if style == 'round_glasses': return gr.specs(gr.CIRC,m)
    if style == 'oval': return gr.specs([(x,z*.72) for x,z in gr.CIRC],m,r=.23)
    if style == 'circle': return gr.specs(gr.CIRC,m,r=.245)
    if style == 'reader': return gr.specs([(-1,.34),(0,.39),(1,.34),(.92,-.42),(0,-.59),(-.92,-.42)],m)
    if style == 'hex': return gr.specs([(-1,.05),(-.57,.82),(.57,.82),(1,.05),(.57,-.8),(-.57,-.8)],m,r=.23)
    out = []
    for s in (-1,1):
        c = gr.lens(s)
        shape = [(-.98,.2),(-.66,.61),(.12,.77),(1.18,.99),(.91,-.16),(.38,-.69),(-.39,-.68)]
        out += [tube([c+Vector((s*x*.22,.08*max(0,x)**2,z*.22)) for x,z in shape],.023,m,closed=True),
                tube([c+Vector((s*.23,.085,.12)),(s*.60,-.40,Z+.04),(s*.70,-.08,Z+.02)],.016,m)]
    return out+[tube([gr.lens(-1)+Vector((.21,0,.04)),(0,-.70,Z+.016),gr.lens(1)+Vector((-.21,0,.04))],.018,m)]
for style in ('round_glasses','oval','circle','reader','hex','cat'):
    G['gm_specs_' + style] = (lambda style=style: frames(style), [])
