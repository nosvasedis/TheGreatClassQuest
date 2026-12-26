"""What belongs to one kind of hero alone: other ears, horns, manes, crests, feelers and quills; tails for everyone;
the mermaids' fins; and the great wings. A coat, B markings, C inner ears and accents, as in beasts.py."""
from faces import *
import wardrobe as wr, gear as gr

W = {}
def trait(name): return lambda f: W.__setitem__('trait_' + name, f) or f
def bone(t='C', **k): return mat(**{**BONE, 'tint': t, **k})
def glass(t='C', **k): return mat(t, **{**dict(rough=.10, coat=1, emit=.18, vary=.12, scale=3), **k})
def lock(P, r, t='B', flat=.5, **k): return tube(P, r, mat(t, rough=.6, bump=.5, scale=9, stretch=(5, 5, .8), vary=.28, flow=True), flat=flat, up=(0, 1, 0), groove=.16, grooves=3, **k)
def petals_at(c, r, t='B', n=6, heart='#ffd257'): c = Vector(c); return [ball(1, tuple(c + Vector((math.cos(a) * r * .72, -.01, math.sin(a) * r * .72))), mat(t, rough=.5), (r * .52, r * .20, r * .36), (0, -a, 0), 20) for a in np.arange(n) * 2 * math.pi / n] + [ball(r * .38, tuple(c + Vector((0, -r * .18, 0))), mat(heart, rough=.5), seg=20)]
def coils(P, r, turn, n=5, thick=.03):
    """A line wound like a spring round a path: ringlets and curly horns."""
    C = curve(P, 10); out = []; N = len(C)
    for i in range(N * 3): k = i / 3; j = min(N - 2, int(k)); c = C[j].lerp(C[j + 1], k - j); a = i / (N * 3) * turn * 2 * math.pi; q = r * (1 - .35 * i / (N * 3)); out.append(c + Vector((math.cos(a) * q, math.sin(a) * q * .8, 0)))
    return out
def ram(s, R=.27, th=.13, at=(.56, .04, .40), turns=1.25, m=None):
    c = Vector((s * at[0], at[1], Z + at[2])); P = []
    for i in range(15): k = i / 14; a = math.pi * .62 - k * turns * 2 * math.pi; q = R * (1 - .62 * k); P.append(c + Vector((s * (.06 + q * math.cos(a) * -1 + .10), -.05 - k * .20, q * math.sin(a))))
    return tube(P, [th, th * .95, th * .7, th * .42, .008], m or bone(), seg=22, steps=6, groove=.10, grooves=2, twist=9)
def antlers(m=None, tall=1.0):
    m = m or bone(); return pair(lambda s: [tube([(s * .26, .06, Z + .52), (s * .46, .08, Z + .52 + .26 * tall), (s * .50, .10, Z + .52 + .52 * tall), (s * .72, .08, Z + .52 + .74 * tall)], [.085, .068, .055, .010], m, seg=18), tube([(s * .44, .08, Z + .52 + .24 * tall), (s * .66, .04, Z + .52 + .32 * tall), (s * .82, .02, Z + .52 + .48 * tall)], [.055, .044, .007], m, seg=16), tube([(s * .50, .10, Z + .52 + .50 * tall), (s * .38, .08, Z + .52 + .70 * tall), (s * .40, .06, Z + .52 + .86 * tall)], [.048, .036, .006], m, seg=16)])
def hooks(m, spread=.50): return pair(lambda s: horn([(s * .32, .04, Z + .48), (s * (.32 + spread * .7), .02, Z + .60), (s * (.32 + spread), -.04, Z + .90), (s * (.20 + spread), -.10, Z + 1.14)], [.12, .105, .07, .006], m))
def fan(n, r0, L, cols, spread=1.2, at=(0, .06, .42), w=.10, dot=None):
    out = []
    for i in range(n):
        a = (i / (n - 1) * 2 - 1) * spread; b = Vector(at) + Vector((math.sin(a) * r0, 0, Z + math.cos(a) * r0 * .6)); d = Vector((math.sin(a), .03 * (i % 2), math.cos(a))); l = L * (1 - .16 * abs(a)); out.append(feather([b, b + d * l * .55, b + d * l], [w * .5, w, .012], fm(cols[i % len(cols)])))
        if dot: out += [ball(1, tuple(b + d * l * .80 + Vector((0, -.045, 0))), mat(dot, rough=.3, coat=.6), (.045, .018, .055), seg=18)]
    return out
def spikes(pts, r, m, lean=.10): return [tube([p, Vector(p) + (Vector(p) - SKULL).normalized() * L * .5, Vector(p) + (Vector(p) - SKULL).normalized() * L + Vector((0, lean, 0))], [r, r * .72, .005], m, seg=8, steps=3) for p, L in pts]


# ─── Foxes, cats, dogs, bears ────────────────────────────────────────────────
trait('fox_fennec')(lambda: point_ears(.48, .86, .30, .30, 20000, .045, z=.36))
trait('fox_snow')(lambda: point_ears(.42, .66, .25, .12, 17000, .05, tips=True) + pair(lambda s: [lock([(s * .40, -.10, Z + .50), (s * .36, -.17, Z + .64), (s * .42, -.12, Z + .80)], [.05, .055, .004])]))
trait('fox_leaf')(lambda: point_ears(.42, .62, .24, .12) + [x for i, s in enumerate((-1, 1)) for x in petals_at((s * .52, -.16, Z + .60), .10, 'C', 5)])
trait('cat_lynx')(lambda: point_ears(.44, .54, .25, .14, 15000, .04, tips=True) + pair(lambda s: [lock([(s * .57, .05, Z + .94), (s * .62, .04, Z + 1.14), (s * .72, .02, Z + 1.32)], [.035, .035, .003], 'B') for _ in (0,)]))
trait('cat_folded')(lambda: ear_pair(lambda s: (tube([(s * .36, .02, Z + .54), (s * .54, -.06, Z + .66), (s * .62, -.24, Z + .52)], [.19, .17, .03], flat=.42, up=(0, 1, 0)), ball(.01, (s * .5, .4, Z))), 14000, .035))
trait('cat_moon')(lambda: point_ears(.44, .46, .24, .10, 14000, .035) + pair(lambda s: [ring(.055, .014, (s * .66, -.02, Z + .56), (math.pi / 2, 0, 0), gold()), *put_on(sign('moon', .07, [gold(), gold()]), Matrix.Translation((s * .68, -.05, Z + .43)))]))
trait('dog_pricked')(lambda: point_ears(.42, .52, .24, .10, 15000, .05))
trait('dog_one_up')(lambda: [o for o in point_ears(.42, .52, .24, .10, 15000, .05) if ob_left(o)] + [o for o in flop_ears() if not ob_left(o)])
trait('dog_curly')(lambda: pair(lambda s: [ring(.062, .048, (s * (.52 + .30 * k + .05 * math.sin(k * 9)), -.05 + .07 * math.sin(i * 2.1), Z + .46 - .85 * k * k), (1.2 + i, .5 * i, i), mat('A', rough=.7, bump=.8, scale=16, vary=.3), seg=20) for i in range(34) for k in [i / 33]]))
def ob_left(o): bpy.context.view_layer.update(); return (np.array([tuple(o.matrix_world @ Vector(p)) for p in o.bound_box])[:, 0].mean() if o.type != 'CURVES' else verts_of(o)[:, 0].mean()) < 0
def verts_of(o): a = np.empty(len(o.data.points) * 3, np.float32); o.data.attributes['position'].data.foreach_get('vector', a); return a.reshape(-1, 3)
def split(make, side):
    """Only one ear of a pair."""
    keep = []
    for o in make():
        if ob_left(o) == (side < 0): keep.append(o)
        else: bpy.data.objects.remove(o, do_unlink=True)
    return keep
W['trait_dog_one_up'] = lambda: split(lambda: point_ears(.42, .52, .24, .10, 15000, .05), -1) + split(flop_ears, 1)
trait('panda_big')(lambda: round_ears(.56, .50, .27, 18000, .05))
trait('panda_bamboo')(lambda: round_ears(.52, .47, .20) + pair(lambda s: [tube([(s * .44, -.12, Z + .54), (s * (.56 + i * .08), -.18, Z + .78 - i * .12), (s * (.62 + i * .16), -.16, Z + .98 - i * .22)], [.02, .062, .003], mat('C', rough=.45), flat=.25, up=(0, 1, 0)) for i in range(3)]))
trait('panda_tufts')(lambda: round_ears(.52, .47, .19, 14000, .11))
def mane(kind):
    if kind == 'sunburst': return [lock([(c * .62, .06, Z + s_ * .60), (c * .92, .0, Z + s_ * .90), (c * L, .02, Z + s_ * L)], [.12, .13, .008], 'BC'[i % 2]) for i in range(26) for a in [i * 2 * math.pi / 26] for c, s_, L in [(math.cos(a), math.sin(a), (1.24 if i % 2 == 0 else 1.02) * (.90 if math.sin(a) < -.4 else 1))]]
    if kind == 'curls': return [ring(.085 * k, .062 * k, (c * r, y, Z + s_ * r), (math.pi / 2 + .5 * math.sin(i), .4 * math.cos(i * 2), 0), mat('B', rough=.6, bump=.6, scale=14, vary=.3), seg=22) for ro, (n, r, y, k) in enumerate(((20, .66, -.12, 1), (22, .80, .0, 1.1), (24, .95, .10, 1.15))) for i in range(n) for a in [(i + ro * .5) * 2 * math.pi / n] for c, s_ in [(math.cos(a), math.sin(a) * (.94 if math.sin(a) < 0 else 1))]]
    o = fuse([ball(.21, (math.cos(a) * .78, .06, Z + math.sin(a) * .76)) for a in np.arange(17) * 2 * math.pi / 17] + [ball(.74, (0, .14, Z), scale=(1.05, .5, 1.02))], .022, 4); paint(o, lambda v: dict(mask=np.tile((0., 1, 0), (len(v), 1)))); return [o, fur(o, 70000, .10, radius=.005)]
for k in ('sunburst', 'curls', 'cloud'): trait('lion_' + k)(lambda k=k: mane(k))
trait('bunny_one_floppy')(lambda: split(long_ears, -1) + split(lambda: lop(), 1))
def lop(): return ear_pair(lambda s: (tube([(s * .24, .04, Z + .50), (s * .48, .02, Z + .72), (s * .76, -.02, Z + .52), (s * .86, -.06, Z - .06), (s * .80, -.10, Z - .40)], [.12, .15, .165, .175, .05], flat=.42, up=(0, 1, 0)), ball(.01, (s * .5, .4, Z))), 24000, .045)
trait('bunny_lop')(lop)
trait('bunny_flowers')(lambda: long_ears() + petals_at((-.26, -.22, Z + .60), .15, 'C') + petals_at((-.02, -.26, Z + .64), .10, 'B') + petals_at((-.50, -.16, Z + .50), .10, 'B'))
trait('yeti_ram')(lambda: pair(lambda s: [ram(s)])); trait('yeti_antlers')(lambda: antlers()); trait('yeti_ice')(lambda: pair(lambda s: [tube([(s * (.24 + i * .17), .02, Z + .56 - i * i * .05), (s * (.32 + i * .26), .02, Z + (1.18, .96, .72)[i])], [.10, .002], glass(), seg=6, steps=3) for i in range(3)]))
# ─── Horses and unicorns ─────────────────────────────────────────────────────
def forelock(kind):
    t = mat('C', rough=.45, bump=.4, scale=9, stretch=(6, 6, .8), vary=.2, flow=True, coat=.15); o = []
    if kind == 'curls':
        for i, (a, e) in enumerate([(a, 1.35 - .22 * j) for j in range(4) for a in (-.36, -.12, .12, .36)] + [(1.38, 1.15 - i * .22) for i in range(8)] + [(1.62, 1.05 - i * .22) for i in range(8)]): o.append(ring(.075, .055, skull_at(a, e, .13), (1.2 + i, i * .7, 0), t, seg=22))
        return o
    if kind == 'braid':
        from hair import braid
        for i, a in enumerate((-.28, -.10, .10, .28)): o.append(tube([skull_at(a * .5, 1.45, .04), skull_at(a, 1.0, .12), skull_at(a * .6, .66, .10)], [.08, .10, .05], t, flat=.55, groove=.16, grooves=3))
        return o + braid([skull_at(1.30, 1.10, .10), skull_at(1.42, .50, .17), skull_at(1.42, -.10, .20), skull_at(1.30, -.62, .20)], .13, t) + braid([skull_at(.0, .72, .12), skull_at(-.10, .52, .13), skull_at(-.18, .36, .10)], .075, t, True, .08)
    for i, a in enumerate((-.42, -.24, -.06, .12, .30)): o.append(tube([skull_at(.45, 1.38, .05), skull_at(a + .1, 1.08, .20), skull_at(a - .35, .78, .16), skull_at(a - .72, .42 - .05 * i, .08)], [.09, .13, .11, .006], t, flat=.55, groove=.16, grooves=3))
    for i in range(7): e = 1.2 - i * .25; o.append(tube([skull_at(1.30, e + .12, .02), skull_at(1.44, e, .24), skull_at(1.50, e - .34, .30), skull_at(1.38, e - .70, .26)], [.10, .15, .12, .008], t, flat=.6, groove=.16, grooves=3))
    return o
for k in ('curls', 'braid', 'sweep'): trait('horse_' + k)(lambda k=k: forelock(k))
UH = [(0, -.36, Z + .46), (0, -.44, Z + .78), (0, -.52, Z + 1.10)]
trait('unicorn_rose')(lambda: [tube(UH, [.095, .06, .006], mat('B', rough=.2, coat=.8), seg=30, steps=16, groove=.16, grooves=2, twist=22)] + petals_at((-.13, -.50, Z + .47), .10, 'C') + petals_at((.15, -.50, Z + .45), .085, '#ffffff') + petals_at((.01, -.54, Z + .42), .10, 'C'))
trait('unicorn_crystal')(lambda: [tube([UH[0], UH[2]], [.10, .003], glass('B'), seg=6, steps=3)] + [tube([(s * .11, -.42, Z + .47), (s * .20, -.46, Z + z)], [.05, .002], glass('B'), seg=6, steps=3) for s, z in ((-1, .74), (1, .68))])
trait('unicorn_crown')(lambda: [tube(UH, [.085, .055, .006], gold(), seg=30, steps=16, groove=.16, grooves=2, twist=26), ring(.13, .03, (0, -.385, Z + .50), (.3, 0, 0), gold())] + [ball(.03, (.13 * math.sin(a), -.385 - .13 * math.cos(a), Z + .51 - .03 * math.cos(a)), gem('C'), seg=16) for a in (-.8, 0, .8)] + pair(lambda s: [feather([(s * .13, -.36, Z + .50), (s * (.26 + i * .06), -.34, Z + .60 - i * .04), (s * (.40 + i * .08), -.30, Z + .74 - i * .12)], [.03, .05, .004], fm('B')) for i in range(3)]))
# ─── Dinosaurs and dragons ───────────────────────────────────────────────────
def ridge(fn): return [x for i in range(4) for x in fn(i, Vector((0, -.24 + i * .20, Z + .55 - .035 * (i - 1) ** 2)))]
trait('dino_crystals')(lambda: ridge(lambda i, p: [tube([p, p + Vector((dx, .05, h))], [.085 - abs(dx) * .3, .002], glass(), seg=6, steps=3) for dx, h in ((0, .42), (-.16, .26), (.15, .30))]))
trait('dino_plates')(lambda: [x for i, (a, k) in enumerate(((-.95, .62), (.95, .62), (-.50, .84), (.50, .84), (0, 1.08))) for p in [Vector((math.sin(a) * .50, -.02 + .05 * abs(i - 4), Z + .06 + math.cos(a) * .50))] for x in put_on([plate(smooth([(0, .46 * k), (.20 * k, .24 * k), (.15 * k, -.06), (-.15 * k, -.06), (-.20 * k, .24 * k)]), .05, mat('BC'[i == 4 or i < 2], rough=.45, bump=.3, scale=20), .035, (0, 0, 0)), tube([(0, -.045, .02), (0, -.05, .34 * k)], [.02, .004], mat('CB'[i == 4 or i < 2], rough=.5))], Matrix.Translation(p) @ Matrix.Rotation(a, 4, 'Y'))])
trait('dino_frill')(lambda: [tube([(math.sin(a) * .55, .16, Z + math.cos(a) * .52), (math.sin(a) * .92, .10, Z + math.cos(a) * .84), (math.sin(a) * 1.10, .02, Z + math.cos(a) * 1.0)], [.17, .19, .03], mat('BC'[i % 2], rough=.5, bump=.35, scale=22), flat=.32, up=(0, 1, 0), side=(math.cos(a), 0, -math.sin(a))) for i, a in enumerate(np.linspace(-1.7, 1.7, 13))] + pair(lambda s: horn([(s * .28, -.30, Z + .46), (s * .32, -.44, Z + .64), (s * .30, -.52, Z + .84)], [.075, .055, .005], bone('B'))))
def cheek_fins(): return pair(lambda s: [tube([(s * .60, .06, Z + .10 - i * .20), (s * .86, .10, Z + .24 - i * .27), (s * (1.10 - i * .06), .14, Z + .34 - i * .36)], [.08, .06, .006], mat('B', rough=.45, bump=.3, scale=20), flat=.35, up=(0, 1, 0)) for i in range(3)])
trait('dragon_hooks')(lambda: hooks(mat('#2c2536', rough=.2, coat=.8, bump=.1), .52) + cheek_fins()); trait('dragon_antlers')(lambda: antlers(glass('C', emit=.10), 1.08) + cheek_fins()); trait('dragon_ram')(lambda: pair(lambda s: [ram(s, .29, .14)]) + cheek_fins()[:0])
# ─── Small wild ones ─────────────────────────────────────────────────────────
def quills(n, L, r, a, b, rnd=2, lean=.35):
    out = []; m, tip = mat(a, rough=.45, vary=.25, scale=5), mat(b, rough=.35, coat=.3); rn = random.Random(rnd)
    for i in range(n):
        el = math.asin(rn.uniform(-.75, .999)); az = rn.uniform(-math.pi, math.pi)
        if abs(az) < 1.12 and el < .80 - .12 * abs(az): continue
        p = skull_at(az, el, -.03); d = ((p - SKULL).normalized() + Vector((0, lean, .12))).normalized(); q = L * rn.uniform(.85, 1.15); out += [tube([p, p + d * q * .6, p + d * q], [r, r * .8, .002], m, seg=8, steps=3), tube([p + d * q * .60, p + d * q * 1.03], [r * .82, .001], tip, seg=8, steps=2)]
    return out
trait('hedgehog_frost')(lambda: quills(260, .46, .034, 'A', '#e8f6ff')); trait('hedgehog_soft')(lambda: [lock([p, p + d * .16, p + d * .30 + Vector((0, 0, -.05))], [.07, .075, .01], 'AB'[i % 3 == 0]) for i in range(150) for el, az in [(math.asin(random.Random(i).uniform(-.75, .999)), random.Random(i + 900).uniform(-math.pi, math.pi))] if not (abs(az) < 1.12 and el < .80 - .12 * abs(az)) for p in [skull_at(az, el, -.02)] for d in [((p - SKULL).normalized() + Vector((0, .3, .1))).normalized()]])
trait('hedgehog_berries')(lambda: spines() + [x for a, e in ((-.7, 1.05), (.2, 1.25), (.9, .95), (1.5, .6), (-1.45, .55)) for p in [skull_at(a, e, .24)] for x in (ball(.075, tuple(p), mat('#d8404a', rough=.2, coat=.7), seg=24), tube([p + Vector((0, 0, .06)), p + Vector((.05, -.02, .15))], [.045, .004], mat('#6fae4e', rough=.5), flat=.3))])
trait('otter_tuft')(lambda: otter_ears_() + [lock([(k * .10, -.10, Z + .56), (k * .20 + .06, -.12, Z + .72), (k * .30 + .16, -.10, Z + .84 - abs(k) * .06)], [.06, .07, .006], 'A') for k in (-1.4, -.7, 0, .7, 1.4)])
def otter_ears_(): return round_ears(.56, .32, .13, 9000, .03)
trait('otter_shell')(lambda: otter_ears_() + put_on(sign('shell', .17, [mat('C', rough=.3, coat=.6), gold()], .03, .012), Matrix.Translation((-.34, -.34, Z + .56)) @ Matrix.Rotation(-.35, 4, 'Y')) + [ball(.032, (x, -.42, Z + z), mat('#fff6ee', rough=.12, coat=1), seg=18) for x, z in ((-.14, .55), (-.06, .57), (.02, .575))])
trait('otter_long')(lambda: point_ears(.50, .34, .17, .16, 11000, .035, z=.34))
trait('squirrel_tall')(lambda: ear_pair(lambda s: (tube([(s * .36, .04, Z + .44), (s * .44, .05, Z + .84), (s * .56, .05, Z + 1.32)], [.16, .13, .004], flat=.42, up=(0, 1, 0), side=(1, 0, 0)), tube([(s * .37, -.06, Z + .52), (s * .43, -.04, Z + .74), (s * .48, -.02, Z + .94)], [.085, .07, .01], flat=.3, side=(1, 0, 0))), 20000, .10))
trait('squirrel_round')(lambda: round_ears(.46, .50, .17, 12000, .07)); trait('squirrel_acorn')(lambda: tuft_ears() + [ball(.10, (.0, -.30, Z + .62), mat('#b9773c', rough=.35, coat=.4), (1, 1, 1.15)), ball(1, (.0, -.30, Z + .70), mat('#7a4a28', rough=.8, bump=.8, scale=40), (.125, .125, .065)), tube([(0, -.30, Z + .75), (.03, -.30, Z + .84)], [.02, .012], mat('#7a4a28')), *[tube([(s * .08, -.30, Z + .66), (s * .22, -.32, Z + .72), (s * .36, -.28, Z + .64)], [.03, .07, .004], mat('C', rough=.5), flat=.25, up=(0, 1, 0)) for s in (-1, 1)]])
# ─── Birds ───────────────────────────────────────────────────────────────────
trait('owl_horned')(lambda: pair(lambda s: [feather([(s * .30, .0, Z + .46), (s * (.50 + i * .04), .02, Z + .84 - i * .09), (s * (.62 + i * .16), .03, Z + 1.24 - i * .24)], [.12, .12, .006], fm('ACB'[i])) for i in range(3)]))
trait('owl_fan')(lambda: fan(9, .46, .52, 'BCA', 1.35, dot='#ffd257')); trait('owl_stars')(lambda: owl_tufts() + [x for a, e, r in ((-.42, .92, .085), (0, 1.0, .11), (.42, .92, .085)) for x in put_on(sign('star', r, [gold(), gold()], .02, .010), spot_at(a, e, .06))])
trait('penguin_gold')(lambda: pair(lambda s: [feather([(s * .22, -.42, Z + .40), (s * (.52 + i * .05), -.36, Z + .52 - i * .05), (s * (.86 + i * .06), -.16, Z + .52 - i * .16), (s * (1.0 + i * .03), .0, Z + .36 - i * .20)], [.035, .055, .05, .004], fm('C')) for i in range(3)]))
trait('penguin_fan')(lambda: fan(7, .44, .40, 'CBC', .95, dot='A')); trait('penguin_tuft')(lambda: [feather([(k * .06, -.04, Z + .56), (k * .14 + .05, -.02, Z + .76), (k * .26 + .16, .04, Z + .92 - abs(k) * .07)], [.05, .07, .006], fm('AC'[abs(int(k)) % 2])) for k in (-2, 2, -1, 1, 0)])
trait('phoenix_sun')(lambda: fan(13, .52, .56, 'CBA', 2.0, w=.11, dot='#fff2b0')); trait('phoenix_flame')(lambda: [tube([(k * .13, .04, Z + .50), (k * .24 + .10 * math.sin(k * 2), .05, Z + .86 - abs(k) * .06), (k * .20 - .04, .04, Z + 1.18 - abs(k) * .13), (k * .30 + .10, .02, Z + 1.44 - abs(k) * .18)], [.10, .14, .09, .004], mat(t, rough=.35, emit=.55, coat=.3), flat=.5, up=(0, 1, 0)) for k, t in ((-3, 'A'), (3, 'A'), (-2, 'B'), (2, 'B'), (-1, 'C'), (1, 'C'), (0, '#ffe58a'))])
trait('phoenix_curls')(lambda: [tube(coil_flat((k * .10, .02, Z + .54), (k * .42, .02, Z + 1.10 - abs(k) * .16), 1 if k >= 0 else -1), [.05, .075, .06, .035, .02], fm('ACB'[int(abs(k) * 2) % 3]), flat=.6, up=(0, 1, 0), steps=4) for k in (-1.5, -.8, 0, .8, 1.5)])
def coil_flat(a, b, s): a, b = Vector(a), Vector(b); return [a, a.lerp(b, .55) + Vector((-s * .06, 0, 0)), b] + [b + Vector((s * (.13 - .13 * (1 - k / 7 * .75) * math.cos(k * .9)), 0, .13 * (1 - k / 7 * .75) * math.sin(k * .9))) for k in range(1, 8)]
trait('griffin_fan')(lambda: griffin_ears()[:4] + fan(7, .46, .46, 'BCB', .9)); trait('griffin_storm')(lambda: pair(lambda s: [feather([(s * .30, .02, Z + .48), (s * (.62 + i * .06), .04, Z + .66 - i * .10), (s * (1.04 - i * .02), .06, Z + .92 - i * .26)], [.10, .12, .005], fm('ACB'[i])) for i in range(3)]) + [feather([(0, -.14, Z + .56), (.04, -.06, Z + .84), (.18, .08, Z + 1.02)], [.07, .09, .006], fm('C'))])
trait('griffin_royal')(lambda: griffin_ears()[:4] + [ring(.40, .035, (0, -.02, Z + .47), (-.12, 0, 0), gold(), (1, .92, 1))] + [x for i in range(7) for a in [-1.2 + i * .4] for p in [Vector((.40 * math.sin(a), -.02 - .37 * math.cos(a), Z + .52 - .045 * math.cos(a)))] for x in (tube([p, p + Vector((0, 0, .15 if i % 2 else .22))], [.045, .004], gold(), seg=12), ball(.022, tuple(p + Vector((0, -.03, .02))), gem('C'), seg=14))])
# ─── Sea, sky and stars ──────────────────────────────────────────────────────
def fin(P, r, t='A'): return fuse([tube(P, r, flat=.32, up=(1, 0, 0), side=(0, 1, 0))], .016, 6, mat(t, rough=.22, coat=.45))
trait('dolphin_sail')(lambda: [fin([(-.04, .0, Z + .46), (.02, .02, Z + .84), (.20, .10, Z + 1.24)], [.26, .20, .02])] + [tube([(-.02 + i * .05, -.16 + i * .10, Z + .52), (.03 + i * .05, -.12 + i * .08, Z + .80 + i * .03), (.14 + i * .03, .02 + i * .04, Z + 1.02 + i * .06)], [.022, .020, .003], mat('C', rough=.25, coat=.5)) for i in range(3)])
trait('dolphin_double')(lambda: [fin([(0, -.10, Z + .46), (.0, -.05, Z + .70), (.08, .06, Z + .90)], [.18, .13, .02]), fin([(0, .26, Z + .36), (.04, .34, Z + .66), (.16, .46, Z + .90)], [.2, .15, .02])])
trait('dolphin_pearls')(lambda: dolphin_fin() + [ball(.052 - .004 * abs(i), tuple(skull_at(-.9 + i * .22 + .24, .78 - .02 * i * i * .5, .035)), mat('#fff6ee', rough=.10, coat=1), seg=22) for i in range(-3, 4)] + put_on(sign('shell', .11, [mat('C', rough=.3, coat=.6), gold()], .02, .01), spot_at(-.66, .74, .08)))
trait('bug_curl')(lambda: pair(lambda s: [tube([(s * .18, -.05, Z + .55), (s * .26, -.08, Z + .92)] + [(s * (.42 - .16 * (1 - k / 8 * .8) * math.cos(k * .8)), -.10, Z + .96 + .16 * (1 - k / 8 * .8) * math.sin(k * .8)) for k in range(9)], [.034, .03, .024, .018], shiny('C'), steps=5)]))
trait('bug_pearl')(lambda: pair(lambda s: [tube([(s * .20, -.05, Z + .55), (s * .32, -.08, Z + .88), (s * .58, -.10, Z + 1.0)], [.030, .024, .018], mat('A', rough=.5))] + [ball(.085 - i * .02, (s * (.60 + i * .10), -.10, Z + 1.0 - i * .12), mat('#fff2f6', rough=.10, coat=1), seg=22) for i in range(3)]))
trait('bug_flower')(lambda: pair(lambda s: [tube([(s * .20, -.05, Z + .55), (s * .28, -.08, Z + .82), (s * .46, -.10, Z + 1.02)], [.030, .024, .02], mat('#6fae4e', rough=.5)), *petals_at((s * .50, -.12, Z + 1.10), .15, 'C')]))
trait('alien_pods')(lambda: [x for s in (-1, 1) for i in range(2) for x in (tube([(s * (.16 + i * .16), -.02, Z + .60 - i * .04), (s * (.22 + i * .26), -.04, Z + (1.0, .84)[i])], [.03, .024], mat('A', rough=.3)), ball(.13 - i * .03, (s * (.23 + i * .27), -.05, Z + (1.10, .90)[i]), glass('C'), seg=30), ball(.045 - i * .012, (s * (.23 + i * .27) - .04, -.14, Z + (1.13, .92)[i]), mat('#ffffff', emit=.8), seg=16))])
trait('alien_springs')(lambda: pair(lambda s: [tube(coils([(s * .24, -.02, Z + .58), (s * .30, -.02, Z + .80), (s * .40, -.02, Z + 1.02)], .065, 4), [.022, .022], silver(), steps=3, seg=10), ball(.13, (s * .42, -.05, Z + 1.12), mat('#fffaf2', rough=.1, coat=1)), ball(.065, (s * .40, -.155, Z + 1.12), mat('C', rough=.1, coat=1)), ball(.032, (s * .395, -.205, Z + 1.12), mat('#1a1422', rough=.1, coat=1), seg=16)]))
trait('alien_stars')(lambda: pair(lambda s: [tube([(s * .20, -.05, Z + .58), (s * .26, -.08, Z + .86), (s * .46, -.10, Z + 1.04)], [.030, .024, .022], mat('A', rough=.4)), plate(round_star(.15, .085), .04, mat('C', rough=.2, emit=.5, coat=.6), .03, (s * .50, -.11, Z + 1.12), (math.pi / 2, s * .2, 0))]))
def wispy(k=0, w=1.0, m=None): return tube([(k, .0, Z + .52), (k * 1.1 + .02, .02, Z + .74), (k * 1.3 + .16, .04, Z + .92), (k * 1.3 + .10, .06, Z + 1.12)], [.20 * w, .15 * w, .075 * w, .004], m or mat('A', rough=.4, sss=.55, coat=.15), seg=24)
trait('ghost_wisp')(lambda: [wispy()]); trait('ghost_twin')(lambda: [wispy(-.24, .8), wispy(.26, .8)]); trait('ghost_crown')(lambda: [tube([(math.sin(a) * .44, .02 - math.cos(a) * .40, Z + .42 + .03 * i % 2), (math.sin(a) * .50, .02 - math.cos(a) * .46, Z + .66), (math.sin(a) * .46 + .04, .02 - math.cos(a) * .42, Z + (.98 if i % 2 else .84))], [.10, .085, .004], mat('BC'[i % 2], rough=.3, emit=.6, coat=.3), flat=.6) for i, a in enumerate(np.linspace(-1.9, 1.9, 9))])
trait('robot_twin')(lambda: pair(lambda s: [cone(.07, .055, .06, (s * .34, .0, Z + .53), (0, s * .5, 0), silver()), tube([(s * .35, 0, Z + .54), (s * .52, 0, Z + .96)], [.022, .018], silver()), ball(.07, (s * .535, 0, Z + 1.0), mat('C', rough=.2, coat=.8, emit=.5), seg=24)]))
trait('robot_dish')(lambda: [cone(.10, .08, .07, (.10, .0, Z + .60), m=silver()), tube([(.10, 0, Z + .60), (.10, .02, Z + .82)], [.03, .026], silver()), turned([(.02, .0), (.14, .035), (.25, .13), (.285, .22)], mat('A', rough=.3, coat=.5), thick=.02, at=(0, 0, 0)), tube([(0, 0, .0), (0, 0, .24)], [.014, .012], silver()), ball(.045, (0, 0, .27), mat('C', rough=.2, emit=.7, coat=.6))])
def dish():
    o = W0(); bpy.context.view_layer.update(); return o[:2] + put_on(o[2:], Matrix.Translation((.10, -.02, Z + .86)) @ Matrix.Rotation(.95, 4, 'X') @ Matrix.Rotation(-.35, 4, 'Y'))
W0 = W['trait_robot_dish']; W['trait_robot_dish'] = dish
trait('robot_coil')(lambda: [cone(.14, .11, .08, (0, .0, Z + .60), m=mat('B', rough=.3, coat=.4))] + [ring(.105 - i * .014, .024, (0, 0, Z + .68 + i * .07), m=gold()) for i in range(5)] + [tube([(0, 0, Z + .62), (0, 0, Z + 1.0)], [.05, .035], silver()), ball(.10, (0, 0, Z + 1.10), mat('C', rough=.1, coat=1, emit=.7)), *[tube([(0, -.02, Z + 1.12), (s * .13, -.03, Z + 1.20), (s * .10, -.03, Z + 1.27), (s * .26, -.03, Z + 1.34)], [.016, .014, .014, .002], mat('#e8fbff', emit=1.3), steps=2) for s in (-1, 1)]])


trait('people_fins')(lambda: pair(lambda s: [tube([(s * .66, .02, Z - .02 - i * .05), (s * .90, .06, Z + .16 - i * .15), (s * (1.12 - i * .05), .10, Z + .32 - i * .24)], [.05, .085, .006], mat('CBC'[i], rough=.3, coat=.4, bump=.3, scale=12), flat=.28, up=(0, 1, 0), groove=.12, grooves=2) for i in range(3)]))
# In front of the head: what lies on it is cut to its shape.
FRONT = set('fox_leaf bunny_flowers cat_moon otter_shell otter_tuft squirrel_acorn owl_horned owl_fan owl_stars penguin_gold penguin_fan penguin_tuft griffin_royal dolphin_pearls ghost_crown unicorn_rose unicorn_crystal unicorn_crown dino_frill dino_crystals panda_bamboo dog_curly dog_one_up horse_curls horse_braid horse_sweep'.split())


# ─── Tails for everyone ──────────────────────────────────────────────────────
T = {}
T['twin'] = lambda: tail([(-.20, .34, .52), (-.50, .46, .36), (-.94, .46, .40), (-1.22, .42, .76)], [.09, .19, .25, .02], tip=.36, count=46000, length=.06) + tail([(-.18, .36, .54), (-.44, .50, .60), (-.70, .50, .96), (-.98, .46, 1.36)], [.09, .19, .25, .02], tip=.36, count=46000, length=.06)
T['flame'] = lambda: [tube([(-.12, .36, .52), (-.50, .46, .36 + i * .10), (-.92 + i * .06, .46, .46 + i * .20), (-1.16 + i * .16, .44, .86 + i * .20 + .1 * (i % 2)), (-1.02 + i * .16, .42, 1.14 + i * .20)], [.06, .13, .16, .09, .004], mat(t, rough=.35, emit=.5, coat=.3), flat=.5, up=(0, 1, 0)) for i, t in enumerate('ABC')]
T['peacock'] = lambda: [x for i in range(7) for a in [math.radians(88 + i * 18)] for b in [Vector((-.12, .40, .52))] for d in [Vector((math.cos(a), .02 * i, math.sin(a)))] for x in (feather([b, b + d * .55, b + d * 1.08], [.03, .10, .08], fm('AB'[i % 2])), ball(1, tuple(b + d * 1.02 + Vector((0, -.05, 0))), mat('C', rough=.3, coat=.6), (.095, .02, .11), seg=24), ball(1, tuple(b + d * 1.02 + Vector((0, -.07, 0))), mat('A', rough=.3, coat=.6), (.05, .02, .06), seg=20))]
T['ringed'] = lambda: tail([(-.18, .34, .46), (-.58, .44, .30), (-1.0, .44, .46), (-1.08, .42, .92), (-1.26, .40, 1.24)], [.09, .13, .155, .14, .03], look=lambda v: dict(mask=abc(step(np.sin(np.hypot(v[:, 0] + .1, v[:, 2] - .5) * 24), -.15, .15))), count=60000, length=.055)
T['crystal'] = lambda: scaled_tail(False)[:1] + [tube([p, p + Vector((dx, 0, h))], [.06, .002], glass(), seg=6, steps=3) for p, h in ((Vector((-.55, .40, .40)), .28), (Vector((-.92, .40, .42)), .28), (Vector((-1.18, .38, .70)), .26)) for dx in (-.05, .06)] + [tube([(-1.12, .38, .92), (-1.12 + math.cos(a) * .3, .38, .98 + math.sin(a) * .3)], [.075, .002], glass(), seg=6, steps=3) for a in (.5, 1.2, 1.9, 2.6)]
T['leaf'] = lambda: [tube([(-.12, .36, .50), (-.52, .46, .30), (-.94, .46, .48), (-1.16, .42, .92)], [.05, .05, .042, .02], mat('A', rough=.6, bump=.4))] + [tube([p, p + Vector((dx * .6, -.03, dz * .7)), p + Vector((dx, 0, dz))], [.02, .10, .004], mat('BC'[i % 2], rough=.5, vary=.15), flat=.22, up=(0, 1, 0), groove=.1, grooves=2) for i, (p, dx, dz) in enumerate(((Vector((-.48, .42, .34)), -.12, -.26), (Vector((-.60, .42, .32)), .04, .34), (Vector((-.88, .42, .43)), -.24, -.18), (Vector((-.98, .42, .54)), .06, .34), (Vector((-1.12, .40, .80)), -.30, .06), (Vector((-1.16, .40, .92)), .10, .34), (Vector((-1.16, .40, .92)), -.16, .32)))]
T['plug'] = lambda: [tube([(-.14, .36, .56), (-.50, .46, .22), (-.90, .46, .40), (-.84, .42, .84), (-1.14, .40, 1.04)], [.04, .04], mat('B', rough=.5)), cone(.11, .10, .18, (-1.22, .40, 1.09), (0, -1.05, 0), mat('A', rough=.3, coat=.5)), *[tube([(-1.31, .36 + .08 * k, 1.14 + .0), (-1.43, .36 + .08 * k, 1.21)], [.018, .018], silver()) for k in (0, 1)]]
T['comet'] = lambda: [tube([(-.14, .38, .50 + i * .03), (-.60, .46, .34 + i * .10), (-1.0 + i * .03, .44, .58 + i * .15), (-1.20 + i * .07, .42, 1.0 + i * .12)], [.03, .06, .05, .002], mat('AABBC'[i], rough=.3, emit=.5, coat=.4), flat=.4, up=(0, 1, 0)) for i in range(5)] + [plate(round_star(r, r * .56), .03, mat('C', rough=.25, emit=.5, coat=.6), .02, (x, .36, z)) for x, z, r in ((-1.02, 1.38, .15), (-1.30, 1.08, .09), (-.66, .86, .07), (-.86, .30, .06))]
for k, f in T.items(): W['tail_' + k] = f


# ─── Fins ────────────────────────────────────────────────────────────────────
def mer(kind):
    keep = wr.fluke
    def fluke(m_scale, tail_look=True):
        n = len(bpy.context.scene.objects); out = keep(m_scale, tail_look); body, fins = out[:-4], out[-4:]; [bpy.data.objects.remove(o, do_unlink=True) for o in fins]; e = Vector((.78, -.02, .42)); f = lambda t='C': mat(t, rough=.35, bump=.5, scale=8, stretch=(7, 7, .7), vary=.25, flow=True, coat=.3); d = lambda a: Vector((math.cos(a), -.05, math.sin(a))); T = lambda P, r, t='C', fl=.22: tube(P, r, f(t), flat=fl, up=(0, 1, 0), groove=.14, grooves=3); b = e - Vector((.05, 0, .06))
        if kind == 'koi': return body + [T([b, e + d(a) * L * .45, e + d(a + bend * .5) * L * .85, e + d(a + bend) * L * 1.12], [.05, .15, .12, .006], t) for a, L, bend, t in ((2.0, .50, .5, 'C'), (1.65, .42, .3, 'B'), (.35, .52, -.55, 'C'), (.75, .40, -.3, 'B'), (1.2, .30, 0, 'C'))]
        if kind == 'ribbon': return body + [T([b, e + d(a) * .24, e + d(a) * .42 + Vector((.10 * s, 0, .05)), e + d(a) * .62 + Vector((-.06 * s, 0, .04)), e + d(a) * .80 + Vector((.08 * s, 0, 0))], [.04, .075, .07, .06, .004], t) for a, s, t in ((2.15, 1, 'C'), (1.75, -1, 'B'), (1.35, 1, 'C'), (.95, -1, 'B'), (.45, 1, 'C'))]
        if kind == 'crescent': return body + [T([b + Vector((0, 0, .0)), e + d(a) * .30, e + d(a) * .48 + Vector((.02, 0, .10)), e + d(a) * .52 + Vector((.02 - s * .02, 0, .32))], [.09, .14, .10, .004]) for a, s in ((2.25, 1), (.25, -1))]
        return body + [T([b, e + d(a) * .30, e + d(a) * L], [.06, .11, .003], t, .3) for a, L, t in ((2.3, .42, 'B'), (1.85, .58, 'C'), (1.32, .74, 'C'), (.82, .58, 'C'), (.36, .42, 'B'))]
    wr.fluke = fluke
    try: return wr.OUT['seashell'][0]()
    finally: wr.fluke = keep
for k in ('koi', 'ribbon', 'crescent', 'spear'): W['fin_' + k] = lambda k=k: mer(k)


# ─── Wings ───────────────────────────────────────────────────────────────────
B = {}
def wing(f): B[f.__name__] = f; return f
def thin(t, **k): return mat(t, **{**dict(rough=.15, coat=.8, alpha=.62, vary=.15, scale=3), **k})
@wing
def dewglass():
    o = []; r = mat('B', rough=.2, emit=.3, coat=.6)
    for s in (-1, 1):
        for a, L, wd, y in ((1.02, 1.52, .20, .33), (.62, 1.46, .20, .36), (.12, 1.06, .17, .39), (-.35, .86, .15, .42)):
            d = Vector((math.cos(a), 0, math.sin(a))); n = Vector((-d.z, 0, d.x)); P = [(.10 + (d * L * k + n * w_).x, 1.0 + (d * L * k + n * w_).z) for k, w_ in ((0, 0), (.35, wd * .55), (.75, wd), (1, 0), (.75, -wd * .7), (.35, -wd * .4))]; o += gr.pane(s, P, thin('A'), r, [((.12, 1.0), (.10 + d.x * L * .5, 1.0 + d.z * L * .5), (.10 + d.x * L * .92, 1.0 + d.z * L * .92))], r, y=y); o += [ball(.03 + .008 * q, (s * (.10 + d.x * L * (.55 + q * .16) + n.x * .05), y - .04, 1.0 + d.z * L * (.55 + q * .16) + n.z * .05), mat('#f4fdff', rough=.02, coat=1, alpha=.8), seg=18) for q in range(3)]
    return o
@wing
def swallowtail():
    o = []; dark = mat('B', rough=.5, sheen=.4); f = lambda t: mat(t, rough=.5, sheen=.6, vary=.15, scale=3, coat=.15)
    for s in (-1, 1):
        o += gr.pane(s, [(.10, 1.02), (.46, 1.60), (1.06, 2.02), (1.62, 1.98), (1.44, 1.54), (1.20, 1.18), (.66, .96)], f('A'), dark, [((.12, 1.0), (.8, 1.56), (1.50, 1.92)), ((.12, 1.0), (.75, 1.26), (1.34, 1.50)), ((.12, 1.0), (.6, 1.6), (1.08, 1.96))], dark); o += gr.pane(s, [(.10, .98), (.62, .98), (1.14, .98), (1.22, .62), (.98, .42), (1.10, .02), (.92, -.02), (.80, .34), (.44, .52)], f('C'), dark, [((.12, .94), (.6, .74), (1.02, .06)), ((.12, .94), (.7, .86), (1.14, .74))], dark, y=.38)
        o += [ball(1, (s * x, .31, z), mat(t, rough=.4, coat=.3), (r, .015, r), seg=22) for x, z, r, t in ((1.46, 1.84, .05, '#fff6e6'), (1.32, 1.92, .04, '#fff6e6'), (1.36, 1.64, .05, 'C'), (1.02, .80, .08, 'A'), (.92, .56, .055, '#fff6e6'))]
    return o
@wing
def petal(): return [tube([(s * .12, .34, 1.0), (s * (.12 + math.cos(a) * L * .5), .34 + i * .02, 1.0 + math.sin(a) * L * .5), (s * (.12 + math.cos(a) * L), .32 + i * .02, 1.0 + math.sin(a) * L)], [.05, w_, .05], velvet(t), flat=.16, up=(0, 1, 0), groove=.06, grooves=2) for s in (-1, 1) for i, (a, L, w_, t) in enumerate(((1.10, 1.22, .28, 'A'), (.55, 1.32, .30, 'B'), (.02, 1.10, .27, 'A'), (-.55, .92, .23, 'B')))] + [x for s in (-1, 1) for x in petals_at((s * .52, .22, 1.18), .13, 'C')]
@wing
def nightsail():
    o = []; sk = mat('A', rough=.55, sheen=.5, vary=.12, scale=4); bn = mat('B', rough=.4, coat=.3)
    for s in (-1, 1):
        J = (s * .80, .36, 1.86); tips = [(s * 1.66, .38, 1.90), (s * 1.62, .38, 1.24), (s * 1.24, .38, .76), (s * .72, .38, .62)]; R = Vector((s * .12, .34, 1.02)); C = Vector(J); P = [(q.x, q.z) for q in curve([R, (s * .42, .36, 1.56), C], 6)] + [(q.x, q.z) for q in curve([C, (s * 1.24, .36, 2.0), tips[0]], 6)][1:]
        for a, b in zip([Vector(t) for t in tips], [Vector(t) for t in tips[1:]] + [R + Vector((s * .06, 0, -.22))]): P += [(q.x, q.z) for q in curve([a, (a + b) / 2 + (C - (a + b) / 2) * .30, b], 6)][1:]
        o += [plate(P, .010, sk, .007, (0, .38, 0)), tube([R, (s * .42, .34, 1.56), C], [.07, .055, .045], bn)] + [tube([C, C.lerp(Vector(t), .5) + Vector((s * .06, -.02, .06)), t], [.034, .024, .006], bn) for t in tips]; o += put_on(sign('moon', .15, [gold(), gold()], .015, .008), Matrix.Translation((s * 1.10, .33, 1.48))) + [plate(star(.05, .02, 4), .01, gold(), .006, (s * x, .34, z)) for x, z in ((1.36, 1.70), (1.40, 1.36), (.86, 1.20), (.70, 1.46), (1.10, 1.06))]
    return o
def plumes(rows, J=((.10, .96), (.50, 1.38), (.98, 1.66), (1.10, 1.58)), lead='A', glow=0, spread=1.55, start=-1.35, y=.36):
    o = []; m = lambda t: fm(t) if not glow else mat(t, rough=.4, emit=glow, coat=.2)
    for s in (-1, 1):
        for row, (n, L, w_, t) in enumerate(rows):
            for i in range(n): k = i / (n - 1); b = Vector((s * (J[0][0] + .06 + k * (J[2][0] - J[0][0] - .06)), y - row * .03, J[0][1] + .04 + (J[2][1] - J[0][1]) * math.sin(k * 1.7) * .92)); a = start + k * spread; d = Vector((s * math.cos(a), 0, math.sin(a))); o.append(tube([b, b + d * L * .55 + Vector((0, 0, .03)), b + d * L], [w_ * .6, w_, .010], m(t), flat=.22, up=(0, 1, 0), groove=.1, grooves=2))
        o.append(tube([(s * x, .29, z) for x, z in J], [.10, .10, .085, .03], m(lead), flat=.6))
    return o
@wing
def raven(): return plumes(((10, 1.02, .10, 'B'), (9, .72, .10, 'A'), (7, .42, .095, 'C')), spread=1.75)
@wing
def starmoth():
    o = []; f = lambda t: mat(t, rough=.7, sheen=.9, vary=.18, scale=5, bump=.2)
    for s in (-1, 1):
        o += gr.pane(s, [(.10, 1.04), (.50, 1.66), (1.10, 1.84), (1.66, 1.62), (1.50, 1.22), (.90, .96)], f('A'), f('B'), [], f('B')); o += gr.pane(s, [(.10, .98), (.80, 1.02), (1.28, .86), (1.24, .44), (.80, .28), (.34, .54)], f('B'), f('A'), [], f('A'), y=.40)
        for x, z, r in ((1.12, 1.42, .17), (.86, .66, .14)): o += [ball(1, (s * x, .31, z), mat(t, rough=.4, coat=.3), (r * k, .014 + .008 * q, r * k), seg=26) for q, (k, t) in enumerate(((1, 'C'), (.72, '#2c2440'), (.40, '#ffe9a8')))]
        o += [plate(star(.045, .018, 4), .008, mat('#fff3c8', emit=.8), .005, (s * x, .31, z)) for x, z in ((1.42, 1.60), (1.26, 1.70), (.80, 1.56), (.62, 1.34), (1.08, .92), (.58, .84))]
    return o
@wing
def fire(): return [tube([(s * .10, .36, 1.0), (s * (.40 + .10 * i), .36, 1.32 - i * .10), (s * (.98 + .04 * (i % 2)), .36 + .01 * i, 1.72 - i * .24), (s * (1.36 - i * .05), .36, 2.02 - i * .32), (s * (1.54 - i * .10), .36, 2.20 - i * .38 + .08 * (i % 2))], [.05, .13, .16, .09, .003], mat(t, rough=.35, emit=.55, coat=.3), flat=.35, up=(0, 1, 0)) for s in (-1, 1) for i, t in enumerate(('A', 'B', 'A', 'B', 'A'))] + [tube([(s * .12, .30, 1.0), (s * .56, .28, 1.30 - i * .12), (s * (1.02 - i * .08), .29, 1.62 - i * .32)], [.05, .095, .003], mat('C', rough=.35, emit=.7, coat=.3), flat=.35, up=(0, 1, 0)) for s in (-1, 1) for i in range(3)]
@wing
def ice(): return [tube([(s * .10, .36, 1.0), (s * (.10 + math.cos(a) * L), .36, 1.0 + math.sin(a) * L)], [r, .003], mat(t, rough=.06, coat=1, emit=.12, alpha=.82), seg=6, steps=2, flat=.45, up=(0, 1, 0)) for s in (-1, 1) for a, L, r, t in ((1.20, 1.10, .10, 'B'), (.92, 1.55, .13, 'A'), (.62, 1.62, .14, 'C'), (.32, 1.40, .12, 'A'), (.02, 1.12, .11, 'B'), (-.32, .84, .10, 'A'), (.78, .95, .07, 'C'), (.18, .80, .07, 'C'))] + [ball(.07, (s * .16, .28, 1.0), glass('B')) for s in (-1, 1)]
@wing
def seraph(): return plumes(((8, .92, .10, 'B'), (7, .60, .10, 'A')), ((.10, 1.06), (.48, 1.62), (.92, 1.98), (1.06, 1.94))) + plumes(((7, .66, .09, 'B'), (6, .42, .09, 'A')), ((.10, .86), (.40, .98), (.74, 1.06), (.84, .98)), spread=1.3, start=-1.5, y=.42) + [ring(.10, .02, (s * .92, .24, 1.96), (math.pi / 2, 0, 0), gold()) for s in (-1, 1)]
@wing
def firebird(): return plumes(((9, 1.05, .11, 'B'), (9, .74, .10, 'A'), (7, .44, .10, 'C')), glow=.32, spread=1.9, start=-1.25) + [ball(1, (s * (.16 + k * .82 + math.cos(a) * .88), .27, 1.0 + .62 * math.sin(k * 1.7) + math.sin(a) * .88), mat('#ffe9a8', emit=.9), (.035, .012, .05), seg=14) for s in (-1, 1) for k in (.35, .55, .75, .95) for a in [-1.25 + k * 1.9]]
@wing
def gears(): return [x for s in (-1, 1) for x in [tube([(s * .10, .36, 1.0), (s * .54, .34, 1.52), (s * 1.0, .34, 1.78)], [.05, .045, .035], gold())] + [plate(bar(0, 0, math.cos(a) * s * L, math.sin(a) * L, .07), .02, mat('AB'[i % 2], rough=.3, metal=0, coat=.5), .015, (s * (.36 + i * .13), .36 + .01 * i, 1.32 + i * .09)) for i, (a, L) in enumerate(((-1.1, .62), (-.75, .74), (-.42, .82), (-.10, .84), (.25, .74)))] + put_on(sign('artificer', .17, [gold(), mat('C', rough=.2, coat=1)], .04, .015), Matrix.Translation((s * .54, .28, 1.52))) + put_on(sign('artificer', .11, [silver(), mat('C', rough=.2, coat=1)], .04, .012), Matrix.Translation((s * 1.0, .28, 1.78)))]
for k, f in B.items(): W['back_' + k] = f
