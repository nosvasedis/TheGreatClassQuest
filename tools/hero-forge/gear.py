"""Hats, glasses, relics and what is worn on the back. A main, B second, C accent."""
from anatomy import *
from hair import flower, hm

HAT = {}; WEAR = {}; BACK = {}; PROP = {}
X, Y_, H_ = .60, -.40, .80                                      # the fist that holds things
def hat(f): HAT[f.__name__] = f; return f
def wear(f): WEAR[f.__name__] = f; return f
def back(f): BACK[f.__name__] = f; return f
def prop(over=False):
    def d(f): PROP[f.__name__] = (f, over); return f
    return d
def solid_cone(profile, seg=96): o = turned([(.001, profile[0][1]), *profile, (.001, profile[-1][1])], None, steps=1, seg=seg); return o
def dome(r, h, at, m, squash=.92, lift=0): return ball(1, at, m, (r, r * squash, h))
def round_hat(m, z=.24, r=.71, top=.50): return turned([(r, z), (r + .005, z + .10), (r - .05, z + .26), (r - .22, z + .40), (.24, z + top - .015), (.01, z + top)], m, (0, .03, Z), squash=.93)


@hat
def wizard():
    m = velvet('A'); z = Z + .36; o = [turned([(.97, -.075), (.89, -.01), (.76, .035), (.62, .055), (.56, .06)], m, (0, .03, z), ripple=.02, folds=3, squash=.92, thick=.034, sway=.05, trim=gold(), rows=2)]
    top = fuse([solid_cone([(.60, .0), (.585, .10), (.52, .24), (.42, .42), (.32, .56)]), tube([(0, 0, .34), (.02, .02, .55), (.12, .02, .78), (.32, -.01, .88), (.52, -.05, .78)], [.42, .31, .215, .135, .045], seg=28)], .02, 9, m); top.location = (0, .03, z)
    o += [top, turned([(.622, .03), (.615, .09), (.592, .16)], mat('B', rough=.6, bump=.2, scale=30, vary=.1), (0, .03, z), squash=.96, thick=.02), plate(round_star(.13, .072), .03, gold(), .025, (-.06, -.585, z + .11), (math.radians(84), 0, 0)), ball(.038, (-.06, -.64, z + .115), gem('#7fe3ff')), ball(.058, (.545, -.03, z + .755), gold())]
    for x, y, zz, r in ((.24, -.44, .30, .05), (-.24, -.41, .37, .042), (.06, -.37, .50, .036), (.15, -.215, .70, .028)): o.append(plate(star(r, r * .42, 5, .2), .008, gold(), .009, (x, y + .02, z + zz), (math.radians(66), 0, x * .9)))
    return o
@hat
def witch():
    m = velvet('A'); z = Z + .36; o = [turned([(1.0, .02), (.90, -.02), (.76, .02), (.62, .05), (.56, .06)], m, (0, .03, z), ripple=.03, folds=4, squash=.92, thick=.034, sway=.045, phase=1)]
    top = fuse([solid_cone([(.60, .0), (.55, .12), (.44, .32), (.33, .50)]), tube([(0, 0, .30), (-.03, .02, .54), (-.12, .03, .74), (-.06, .02, .90), (.12, -.02, 1.0), (.30, -.04, .94)], [.42, .29, .20, .14, .09, .03], seg=28)], .02, 7, m); top.location = (0, .03, z)
    return o + [top, turned([(.622, .03), (.60, .12), (.565, .20)], mat('B', rough=.5, bump=.2, vary=.1), (0, .03, z), squash=.96, thick=.02), box((.20, .05, .17), (0, -.585, z + .12), (math.radians(-10), 0, 0), gold(), .02), box((.11, .06, .085), (0, -.592, z + .12), (math.radians(-10), 0, 0), mat('B', rough=.5), .012)] + [ball(.036, (-.32, -.50, z + .16), gem('C'))]
@hat
def flowers():
    o = [tube([skull_at(a, .60 + .04 * math.sin(a * 5), .10) for a in [-math.pi + k * 2 * math.pi / 24 for k in range(24)]], .035, mat('#5f9a45', rough=.7, bump=.4), closed=True, groove=.2)]
    for i, a in enumerate((-1.25, -.88, -.50, -.12, .26, .62, .98, 1.32)): o += flower(skull_at(a, .62 + .03 * (i % 2), .17), (.115, .09, .125, .10)[i % 4], 'ABCA'[i % 4])
    for i in range(16): a = -1.45 + i * .19; p = skull_at(a, .54 + .20 * (i % 2), .13); q = skull_at(a + .10, .50 + .32 * (i % 2), .17); o.append(tube([p, (p + q) / 2, q], [.01, .035, .004], mat('#6fae4e', rough=.6), flat=.3))
    return o
@hat
def ranger():
    m = felt('A'); o = [round_hat(m, .33, .66, .50), turned([(.90, .34), (.80, .28), (.70, .315), (.64, .345)], m, (0, .0, Z), squash=1.05, thick=.03, sway=.05, ripple=.012, folds=2), turned([(.672, .35), (.67, .44)], leather('#6b3f25'), (0, .03, Z), squash=.94, thick=.018, steps=3)]
    return o + [tube([(.56, -.18, Z + .42), (.72, -.10, Z + .74), (.98, .02, Z + 1.04)], [.02, .085, .006], hm('C', rough=.55), flat=.25, up=(0, 1, 0), groove=.1, grooves=2), tube([(.60, -.14, Z + .42), (.72, -.13, Z + .74), (.94, -.02, Z + 1.0)], .010, mat('#fff3df', rough=.5))]
@hat
def helm():
    m = mat('A', rough=.26, bump=.05, scale=9, vary=.07, coat=.6, spec=.8); o = [round_hat(m, .20, .715, .54), turned([(.735, .19), (.74, .26), (.735, .33)], gold(), (0, .03, Z), squash=.94, thick=.03)]
    o += [tube([skull_at(0, .42, .14), skull_at(0, .8, .15), skull_at(0, 1.2, .15), skull_at(math.pi, 1.2, .15), skull_at(math.pi, .7, .15)], .035, gold(), flat=.7)]
    for s in (-1, 1): o += [tube([(s * .67, -.10, Z + .22), (s * .72, -.14, Z - .02), (s * .64, -.24, Z - .26)], [.14, .15, .06], m, flat=.35), cone(.075, .06, .05, (s * .755, -.06, Z + .20), (0, math.pi / 2, 0), gold())]
    o += [ball(.028, skull_at(a, .47, .165), mat('#fff6ee', rough=.15, coat=1), seg=16) for a in (-.9, -.6, -.3, .3, .6, .9)] + [ball(.05, skull_at(0, .47, .16), gem('B'))]
    return o + [tube([(0, -.05 + i * .02, Z + .72), (-.02, .06 + i * .10, Z + 1.02 - i * .05), (-.02 - i * .04, .30 + i * .10, Z + 1.05 - i * .10), (-.18 - i * .05, .50 + i * .06, Z + .80 - i * .14)], [.05, .11, .12, .006], hm('B', rough=.6), flat=.55, groove=.14) for i in range(4)] + [tube([(0, -.04, Z + .70), (.10, .02, Z + 1.02), (.34, .06, Z + 1.10), (.56, .04, Z + .92)], [.05, .11, .11, .006], hm('B', rough=.6), flat=.55, groove=.14)]
@hat
def horned():
    m = mat('A', rough=.32, bump=.12, scale=9, vary=.12, coat=.4, spec=.7); o = [round_hat(m, .24, .71, .52), turned([(.735, .22), (.74, .29), (.73, .36)], mat('B', rough=.4, bump=.2, vary=.1), (0, .03, Z), squash=.94, thick=.03)] + [tube([skull_at(a, .45, .15), skull_at(a, .85, .13), skull_at(a, 1.35, .12)], .032, mat('B', rough=.4), flat=.7) for a in (0, 1.57, -1.57, 3.14)] + [ball(.028, skull_at(a, .50, .165), gold(), seg=16) for a in (-1.1, -.75, -.4, .4, .75, 1.1)] + [ball(.055, skull_at(0, .50, .16), gem('#e8503c'))]
    for s in (-1, 1): o += [tube([(s * .60, .04, Z + .44), (s * .92, .04, Z + .50), (s * 1.06, .0, Z + .80), (s * .94, -.03, Z + 1.06)], [.135, .125, .08, .008], mat('#f6ecd6', rough=.4, bump=.3, scale=8, vary=.12, coat=.2), steps=12), ring(.135, .035, (s * .68, .04, Z + .455), (0, s * 1.35, 0), gold())]
    return o
@hat
def gnome():
    m = felt('A'); top = fuse([solid_cone([(.70, .18), (.70, .30), (.62, .46), (.50, .66)]), tube([(0, .02, .50), (.03, .06, .85), (.12, .10, 1.12), (.32, .10, 1.24), (.50, .04, 1.08)], [.54, .34, .21, .13, .05], seg=28)], .022, 9, m); top.location = (0, .03, Z); return [top, turned([(.725, .17), (.735, .24), (.725, .32)], mat('B', rough=.95, bump=.8, scale=26, sheen=.5), (0, .03, Z), squash=.95, thick=.05), ball(.095, (.51, .06, Z + 1.05), mat('B', rough=.95, bump=.8, scale=26, sheen=.5))]
@hat
def crown():
    z = Z + .40; n = 7; o = [turned([(.545, .0), (.555, .07), (.57, .15)], gold(), (0, .02, z), squash=.92, thick=.03, steps=4), ring(.56, .03, (0, .02, z + .01), m=gold(), scale=(1, .92, 1))]
    for i in range(n * 2): a = -math.pi / 2 + i * math.pi / n; big = i % 2 == 0; x, y = .575 * math.cos(a), .53 * math.sin(a) + .02; h = .34 if big else .20; o += [tube([(x * .97, y * .97, z + .10), (x * 1.03, y * 1.03, z + .10 + h * .5), (x * 1.10, y * 1.10, z + .10 + h)], [.115, .075, .012], gold(), flat=.28, up=(math.cos(a), math.sin(a), 0)), ball(.042 if big else .028, (x * 1.12, y * 1.12, z + .12 + h), gem('B') if big else mat('#fff6ee', rough=.15, coat=1), seg=20)]
    o += [ball(1, (.60 * math.cos(a), .555 * math.sin(a) + .02, z + .08), gem('A' if i % 2 else 'B'), (.042, .042, .05), seg=20) for i, a in enumerate([-math.pi / 2 + k * math.pi / 5 for k in range(-3, 4)])]; return o + [dome(.52, .22, (0, .03, z + .10), velvet('A'))]
@hat
def tiara():
    o = [tube([skull_at(a, .70 - .05 * abs(a), .10) for a in [-1.5 + k * .25 for k in range(13)]], .028, gold())]
    for i, a in enumerate((-.75, -.5, -.25, 0, .25, .5, .75)): h = .30 - .20 * abs(a); b = skull_at(a, .72, .10); t = b + Vector((a * .10, -.03, h)); o += [tube([skull_at(a - .12, .70, .10), b.lerp(t, .6) + Vector((-.05, 0, 0)), t], [.018, .018, .010], gold()), tube([skull_at(a + .12, .70, .10), b.lerp(t, .6) + Vector((.05, 0, 0)), t], [.018, .018, .010], gold()), ball(.034 + .016 * (a == 0), tuple(t), mat('#fff6ee', rough=.12, coat=1), seg=20), ball(1, tuple(b.lerp(t, .42)), gem('A' if i % 2 else 'B'), (.035, .03, .052), seg=20)]
    return o
@hat
def pirate():
    m = felt('A', sheen=.2); o = [round_hat(m, .33, .66, .46)]; v, f = [], []; n, rows = 160, 14
    for i in range(n):
        a = 2 * math.pi * i / n; c = math.cos(3 * (a + math.pi / 2)); 
        for j in range(rows): k = j / (rows - 1); up_ = (.5 + .5 * -c) ** .8; r = .62 + .34 * math.sin(k * math.pi / 2) * (1 - .52 * up_); z_ = .33 + k ** 1.3 * (.40 * up_ - .02 * (1 - up_)); v.append((r * math.cos(a) * 1.05, r * math.sin(a) * .95 + .03, Z + z_))
    for i in range(n):
        for j in range(rows - 1): a, b = i * rows, (i + 1) % n * rows; f.append((a + j, b + j, b + j + 1, a + j + 1))
    br = mesh(v, f, m); br.data.materials.append(gold())
    for q, p in enumerate(br.data.polygons): p.material_index = 1 if q % (rows - 1) >= rows - 2 else 0
    s = br.modifiers.new('t', 'SOLIDIFY'); s.thickness = .03; o.append(sub(br)); w = mat('#fff6e6', rough=.5); y, z = -.70, Z + .50
    return o + [ball(1, (0, y, z + .02), w, (.085, .035, .08)), box((.085, .045, .06), (0, y, z - .06), m=w, bevel=.02), *[ball(1, (s * .033, y - .032, z + .02), mat('#2a1f33', rough=.6), (.022, .012, .025), seg=16) for s in (-1, 1)], *[tube([(-s * .15, y + .02, z - .10), (s * .15, y + .02, z + .10 - .02)], .018, w) for s in (-1, 1)], tube([(.62, .02, Z + .55), (.86, .10, Z + .86), (1.02, .20, Z + .74)], [.03, .11, .02], hm('B', rough=.6), flat=.4, groove=.16)]
@hat
def safari():
    m = linen('A', weave=30); return [round_hat(m, .33, .66, .50), turned([(.98, .22), (.88, .28), (.74, .33), (.64, .35)], m, (0, .02, Z), squash=.98, thick=.03, ripple=.012, folds=3, sway=.02), turned([(.672, .36), (.668, .46)], leather('B', coat=.1), (0, .03, Z), squash=.94, thick=.02, steps=3), box((.10, .03, .11), (.22, -.60, Z + .41), (0, 0, .35), gold(), .014)] + [ball(1, (-.30 - i * .02, -.56 + i * .02, Z + .50 + i * .07), mat('C', rough=.6), (.03, .02, .07), (0, .4 - i * .3, 0), 16) for i in range(3)]
@hat
def deerstalker():
    m = linen('A', weave=22, vary=.2); o = [round_hat(m, .26, .70, .50)] + [turned([(.01, .0), (.20, .005), (.24, .0)], m, (0, -.62, Z + .30), squash=.8, thick=.02)]; o[-1].scale = (1.9, 1.4, 1)
    o += [tube([(s * .66, .0, Z + .28), (s * .73, .0, Z + .52), (s * .44, .02, Z + .74)], [.17, .17, .10], m, flat=.35) for s in (-1, 1)]; return o + [turned([(.712, .27), (.712, .36)], linen('B'), (0, .03, Z), squash=.94, thick=.014, steps=3)] + [ball(1, (s * .085, .0, Z + .80), linen('B'), (.10, .05, .065), (0, s * .3, 0)) for s in (-1, 1)] + [ball(.04, (0, -.01, Z + .80), linen('B'))]
@hat
def toque():
    m = mat('A', rough=.85, bump=.1, scale=14, vary=.04, sheen=.3); o = [turned([(.64, .28), (.655, .40), (.65, .56)], m, (0, .03, Z), squash=.93, thick=.02), turned([(.668, .29), (.67, .36)], mat('B', rough=.7), (0, .03, Z), squash=.93, thick=.012, steps=3)]; lumps = [ball(.50, (0, .04, Z + .78), scale=(1.1, 1, .62))] + [ball(.27, (.50 * math.cos(a), .46 * math.sin(a) + .04, Z + .80 + .05 * math.sin(i * 2.2)), scale=(1, 1, 1.05)) for i, a in enumerate([k * 2 * math.pi / 8 + .2 for k in range(8)])] + [ball(.28, (-.10, -.06, Z + 1.02)), ball(.24, (.18, .12, Z + 1.0))]; return o + [fuse(lumps, .025, 8, m)]
@hat
def beret(): m = felt('A'); return [fuse([ball(1, (.12, .06, Z + .52), None, (.74, .66, .20), (0, .16, 0)), solid_shift([(.64, .30), (.64, .46)])], .022, 9, m), turned([(.655, .29), (.665, .37)], mat('B', rough=.7), (0, .03, Z), squash=.93, thick=.016, steps=3), tube([(.14, .06, Z + .70), (.18, .06, Z + .82)], [.03, .024], m), plate(round_star(.07, .038), .015, gold(), .012, (-.40, -.56, Z + .46), (math.radians(75), 0, -.5))]
def solid_shift(pr): o = solid_cone(pr); o.location = (0, .03, Z); o.scale = (1, .93, 1); return o
@hat
def scholar():
    m = felt('A', sheen=.2); return [turned([(.675, .24), (.68, .36), (.62, .50), (.3, .58), (.01, .60)], m, (0, .03, Z), squash=.93), box((1.26, 1.26, .055), (0, .03, Z + .62), (math.radians(4), math.radians(-5), math.radians(38)), m, .02), ball(.045, (0, .03, Z + .665), gold()), tube([(0, .03, Z + .665), (.35, -.20, Z + .67), (.60, -.38, Z + .60), (.63, -.40, Z + .36)], .014, mat('B', rough=.5)), ball(.035, (.63, -.40, Z + .35), gold()), tube([(.63, -.40, Z + .34), (.63, -.40, Z + .24), (.64, -.40, Z + .12)], [.03, .045, .055], hm('B'), groove=.25, grooves=6)]
@hat
def beanie():
    m = mat('A', rough=.95, bump=.25, scale=60, vary=.08, sheen=.4); o = round_hat(m, .28, .70, .52); v = verts(o); a = np.arctan2(v[:, 1], v[:, 0]); k = 1 + .016 * np.cos(a * 34); v[:, :2] *= k[:, None]; set_verts(o, v); b = turned([(.725, .22), (.745, .30), (.735, .40)], mat('B', rough=.95, bump=.25, scale=60, sheen=.4), (0, .03, Z), squash=.94, thick=.045); v = verts(b); a = np.arctan2(v[:, 1], v[:, 0]); v[:, :2] *= (1 + .014 * np.cos(a * 40))[:, None]; set_verts(b, v)
    p = ball(.15, (0, .03, Z + .88)); paint(p, lambda q: dict(mask=np.tile((0., 0, 1), (len(q), 1)))); return [o, b, p, fur(p, 14000, .10, .006, comb=(0, 0, .01), lay=.1, jitter=.3)]
@hat
def cap(): m = linen('A', weave=30); return [round_hat(m, .28, .70, .48), fuse([tube([(k * .50, -.50 + .12 * k * k, Z + .30 - .02 * abs(k)) for k in (-1, -.5, 0, .5, 1)], [.05, .10, .11, .10, .05], flat=.4), ball(1, (0, -.72, Z + .27), None, (.50, .30, .035))], .018, 6, linen('B')), ball(.045, (0, .03, Z + .78), linen('B')), plate(round_star(.12, .068), .015, mat('C', rough=.4), .014, (0, -.665, Z + .47), (math.radians(72), 0, 0))]
@hat
def sailor(): m = linen('A', weave=40, vary=.04); return [turned([(.665, .26), (.68, .33), (.685, .38)], mat('B', rough=.45, coat=.3), (0, .03, Z), squash=.93, thick=.025), turned([(.68, .37), (.79, .47), (.76, .56), (.5, .62), (.01, .63)], m, (0, .03, Z), squash=.95), turned([(.01, 0), (.20, 0), (.24, -.01)], mat('B', rough=.2, coat=.9), (0, -.64, Z + .28), squash=.6, thick=.02), tube([(k * .50, -.66 + .22 * k * k, Z + .345) for k in (-1, -.5, 0, .5, 1)], .022, gold()), ball(.055, (0, -.69, Z + .455), gold()), ring(.085, .014, (0, -.695, Z + .455), (math.pi / 2, 0, 0), gold())]
@hat
def bubble():
    g = mat('#cfeeff', rough=.03, coat=1, alpha=.10); o = ball(.90, (0, .0, Z + .05), g, (1, .98, .97), seg=96); o.visible_shadow = False; w = mat('#ffffff', rough=.3, emit=.9, alpha=.75); hl = [tube([Vector((0, 0, Z + .05)) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * .915 for a, e in p], r, w, flat=.3) for p, r in ((((-1.05, .75), (-1.12, .50), (-1.14, .22)), [.012, .05, .01]), (((-1.13, .08), (-1.12, .0)), [.022, .018]), (((1.0, -.35), (1.05, -.15)), [.008, .022]))]
    return [o, *hl, ring(.60, .06, (0, 0, Z - .575), m=mat('A', rough=.4, coat=.3), scale=(1, .95, 1)), ring(.875, .02, (0, 0, Z + .05), (math.pi / 2, 0, -YAW), mat('#e4f6ff', rough=.1, coat=1, alpha=.55))]
@hat
def headphones():
    o = [tube([(-.74, .02, Z + .05), (-.70, .02, Z + .48), (0, .02, Z + .76), (.70, .02, Z + .48), (.74, .02, Z + .05)], [.045, .06, .065, .06, .045], mat('A', rough=.35, coat=.5), flat=.6, up=(0, 1, 0))]
    for s in (-1, 1): o += [cone(.20, .20, .12, (s * .75, .0, Z - .03), (0, math.pi / 2, 0), mat('A', rough=.35, coat=.5), bevel=.05), cone(.21, .21, .07, (s * .69, .0, Z - .03), (0, math.pi / 2, 0), mat('B', rough=.8), bevel=.03), cone(.11, .11, .03, (s * .815, .0, Z - .03), (0, math.pi / 2, 0), mat('C', rough=.2, emit=.4, coat=.8))]
    return o
@hat
def bow(): m = velvet('A'); c = skull_at(.62, .82, .13); return [ball(1, tuple(c + Vector((s * .15, 0, .03 + s * -.05))), m, (.17, .075, .125), (0, s * .30 + .25, 0)) for s in (-1, 1)] + [ball(.062, tuple(c + Vector((0, -.05, 0))), mat('B', rough=.5)), *[tube([c, c + Vector((s * .07, -.02, -.12)), c + Vector((s * .13, .0, -.22))], [.03, .055, .05], m, flat=.3) for s in (-1, 1)]]
@hat
def laurel():
    o = []; lf = mat('#8fbf4a', rough=.45, coat=.2, vary=.15)
    for s in (-1, 1):
        for i in range(8): a = s * (.18 + i * .24); p = skull_at(a, .58 + .02 * i, .09); q = skull_at(a - s * .22, .72 + .03 * i, .19); o.append(tube([p, (p + q) / 2, q], [.012, .062, .004], lf, flat=.28)); r = skull_at(a - s * .20, .50 + .02 * i, .17); o.append(tube([p, (p + r) / 2, r], [.012, .055, .004], gold() if i % 3 == 1 else lf, flat=.28))
    return o + [ball(.05, skull_at(0, .60, .13), gem('A'))]
@hat
def halo(): o = ring(.42, .045, (0, .02, Z + .86), (.12, 0, 0), mat('#ffe28a', rough=.3, emit=1.1, coat=.5)); return [o]
@hat
def party(): m = mat('A', rough=.5, coat=.2); o = turned([(.40, .46), (.24, .84), (.03, 1.22)], None, (0, .02, Z), steps=12); paint(o, lambda v: dict(mask=np.stack([1 - (s := step(np.sin(np.arctan2(v[:, 1], v[:, 0]) * 3 + v[:, 2] * 22), -.12, .12)), s, 0 * s], 1)), rough=.5, coat=.2); p = ball(.09, (0, .02, Z + 1.24)); paint(p, lambda q: dict(mask=np.tile((0., 0, 1), (len(q), 1)))); return [o, p, fur(p, 9000, .08, .006, lay=.1, jitter=.4), ring(.40, .045, (0, .02, Z + .475), m=mat('C', rough=.95, bump=.8, scale=30))]
@hat
def santa(): return gnome()[:1] + [turned([(.725, .15), (.755, .25), (.735, .35)], mat('B', rough=.98, bump=.9, scale=22, sheen=.8), (0, .03, Z), squash=.95, thick=.07), ball(.125, (.51, .06, Z + 1.04), mat('B', rough=.98, bump=.9, scale=22, sheen=.8))]
@hat
def pumpkin():
    o = [ball(1, (.0, .03, Z + .52), None, (.60, .56, .26))]; v = verts(o[0]); a = np.arctan2(v[:, 1], v[:, 0]); v[:, :2] *= (.88 + .12 * np.abs(np.cos(a * 5)) ** .5)[:, None]; set_verts(o[0], v); o[0].data.materials.append(mat('#f08a24', rough=.4, coat=.3, vary=.1)); return o + [tube([(0, .03, Z + .74), (.03, .03, Z + .90), (.13, .0, Z + .98)], [.07, .05, .04], mat('#6d9440', rough=.6), groove=.2, grooves=5)] + [tube([(.02, .0, Z + .78), (-.22, -.10, Z + .86), (-.42, -.16, Z + .74)], [.012, .10, .006], mat('#6d9440', rough=.6), flat=.25)]


# ─── On the face ─────────────────────────────────────────────────────────────
def lens(s, out=.055): p = skull_at(s * EYE_AZ, EYE_EL, 0); return Vector((p.x * 1.02, -.665 + out * -.4, p.z))
def specs(shape, m, tint=None, r=.215):
    o = []
    for s in (-1, 1):
        c = lens(s); pts = [c + Vector((x * r, abs(x * s + .5) * .02 + (.10 if x * s > 0 else 0) * x * x, z * r)) for x, z in shape]; o.append(tube(pts, .021, m, closed=True, steps=5 if len(shape) < 9 else 3))
        if tint: g = plate([(p[0] * r, p[1] * r) for p in [(q.x, q.y) for q in curve([(x, z, 0) for x, z in shape], 5, True)]], .008, mat(tint, rough=.05, coat=1, alpha=.55), .004, tuple(c + Vector((0, .01, 0))), (math.pi / 2, 0, s * .22)); o.append(g)
        e = c + Vector((s * r * 1.0, .09, .04)); o.append(tube([e, (s * .60, -.40, Z + .0), (s * .70, -.08, Z + .02)], .016, m))
    a, b = lens(-1) + Vector((r * .97, .01, .03)), lens(1) + Vector((-r * .97, .01, .03)); return o + [tube([a, (a + b) / 2 + Vector((0, -.02, .035)), b], .019, m)]
CIRC = [(math.cos(k * math.pi / 6), math.sin(k * math.pi / 6)) for k in range(12)]
@wear
def round_glasses(): return specs(CIRC, gold())
@wear
def square_glasses(): return specs([(-1, .72), (0, .82), (1, .72), (1.02, -.1), (.84, -.80), (0, -.86), (-.84, -.80), (-1.02, -.1)], mat('A', rough=.3, coat=.7))
@wear
def star_shades(): return specs([(x * 1.22, y * 1.22) for x, y in round_star(1, .62)][::2], mat('A', rough=.3, coat=.7), 'B', .20)
@wear
def goggles(): return [x for s in (-1, 1) for x in (ring(.20, .055, tuple(lens(s, .02)), (math.pi / 2, 0, s * .25), mat('A', rough=.35, coat=.3)), ring(.185, .022, tuple(lens(s, .12)), (math.pi / 2, 0, s * .25), gold()), tube([lens(s) + Vector((s * .20, .06, 0)), (s * .66, -.22, Z + .0), (s * .72, .05, Z + .02)], [.05, .06, .06], leather('#6b3f25'), flat=.4))] + [tube([lens(-1) + Vector((.2, .0, 0)), lens(1) + Vector((-.2, .0, 0))], .035, gold())]
@wear
def monocle(): c = lens(1); return [ring(.20, .022, tuple(c), (math.pi / 2, 0, .22), gold()), tube([c + Vector((.18, .04, -.06)), c + Vector((.20, .10, -.32)), (.50, -.38, 1.12)], .009, gold())]
@wear
def eye_patch_(): c = lens(1); return [ball(1, tuple(skull_at(EYE_AZ, EYE_EL, .035)), leather('#2b2430'), (.19, .06, .21), (0, 0, .36)), tube([skull_at(a, EYE_EL + .28 - .58 * (a - EYE_AZ) * -.5 if a < EYE_AZ else EYE_EL + .16 + .1 * (a - EYE_AZ), .03) for a in (-1.5, -1.0, -.5, 0, .4, .8, 1.2, 1.5)], .020, leather('#2b2430'))]
@wear
def hero_mask():
    n = 130; g = np.linspace(-1, 1, n); u, t = np.meshgrid(g, g); X = u * 1.02; T = t; hole = np.minimum(*[np.sqrt(((X - s * EYE_AZ) / .235) ** 2 + ((T * .36) / .29) ** 2) for s in (-1, 1)]); top = .32 + .05 * np.cos(X * 6) + .06 * np.abs(X); lo = -.27 + .10 * np.exp(-(X / .13) ** 2); el = EYE_EL + np.where(T > 0, T * top, -T * lo); d = np.stack([np.sin(X) * np.cos(el), -np.cos(X) * np.cos(el), np.sin(el)], -1).reshape(-1, 3); P = skull_shape(d) + np.array(SKULL) + d * .028
    ok = (np.sqrt(((X - EYE_AZ) / .22) ** 2 + ((el - EYE_EL) / .275) ** 2) > 1) & (np.sqrt(((X + EYE_AZ) / .22) ** 2 + ((el - EYE_EL) / .275) ** 2) > 1); ok = ok.ravel(); f = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]; f = [q for q in f if all(ok[k] for k in q)]; o = mesh(P, f, mat('A', rough=.5, coat=.2, bump=.1)); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .022; return [o]
@wear
def ninja_mask():
    n, rows = 120, 40; P = []; 
    for i in range(rows):
        for j in range(n): a = (j / (n - 1) * 2 - 1) * 1.75; e = -.30 - .10 * math.exp(-(a / .2) ** 2) * -1 - i / (rows - 1) * .85; q = skull_at(a, max(e, -1.35), .035 + .010 * math.sin(e * 22 + a * 2)); P.append(q)
    return [mesh(P, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(rows - 1) for j in range(n - 1)], linen('A'))]
@wear
def headband(): return [tube([skull_at(a, .50, .035) for a in [-math.pi + k * math.pi / 12 for k in range(24)]], .075, linen('A'), flat=.35, closed=True), box((.30, .03, .12), tuple(skull_at(0, .50, .075)), (math.radians(-28), 0, 0), silver(), .02), plate(round_star(.045, .02), .01, mat('B', rough=.4), .006, tuple(skull_at(0, .50, .10)), (math.radians(62), 0, 0))]
@wear
def freckles(): return [ball(1, tuple(skull_at(s * a, e, .001)), mat('#a55a3a', rough=.6), (.014, .006, .012), (0, 0, s * a), 12) for s in (-1, 1) for a, e in ((.40, -.38), (.50, -.34), (.60, -.39), (.46, -.44), (.56, -.45))]
@wear
def star_cheek(): return [plate(round_star(.062, .034), .006, mat('A', rough=.4), .005, tuple(skull_at(s * .66, -.36, .008)), (math.radians(98), 0, s * .66)) for s in (-1, 1)]


# ─── On the back ─────────────────────────────────────────────────────────────
@back
def cape():
    return [turned([(.72, .12), (.68, .28), (.60, .54), (.49, .80), (.38, 1.02), (.27, 1.16)], velvet('A'), (0, .12, 0), ripple=.06, folds=9, squash=.72, thick=.022, trim=gold(), rows=3, sway=.015)]
@back
def royal_cape():
    o = turned([(.80, .08), (.74, .24), (.63, .52), (.50, .80), (.38, 1.02), (.27, 1.16)], velvet('A'), (0, .14, 0), ripple=.05, folds=7, squash=.72, thick=.03, sway=.015); return [o, turned([(.82, .06), (.80, .13), (.76, .20)], mat('#fff8ec', rough=.98, bump=.9, scale=24, sheen=.8), (0, .14, 0), ripple=.05, folds=7, squash=.72, thick=.06, sway=.015)]
def pane(s, pts, m, rim, veins, vm, depth=.012, y=.34):
    P = [(p.x, p.y) for p in curve([(s * a, b, 0) for a, b in pts], 8, True)]; o = [plate(P, depth, m, .010, (0, y, 0)), tube([(x, y - .015, z) for x, z in P[::4]], .018, rim, closed=True, steps=4)]
    return o + [tube([(s * a, y - .025, b) for a, b in v], [.015, .010, .004], vm) for v in veins]
@back
def fairy():
    m = mat('A', rough=.15, coat=.8, alpha=.62, vary=.15, scale=3); r = mat('B', rough=.3, emit=.25, coat=.5); o = []
    for s in (-1, 1):
        o += pane(s, [(.10, 1.00), (.45, 1.42), (.95, 1.86), (1.42, 1.98), (1.56, 1.66), (1.30, 1.22), (.72, .94)], m, r, [((.12, 1.0), (.7, 1.36), (1.36, 1.78)), ((.12, 1.0), (.75, 1.20), (1.40, 1.52)), ((.12, 1.0), (.6, 1.45), (1.05, 1.82))], r)
        o += pane(s, [(.10, .96), (.60, .92), (1.10, .84), (1.28, .52), (1.04, .24), (.66, .36), (.30, .70)], m, r, [((.12, .94), (.6, .76), (1.10, .54)), ((.12, .94), (.5, .66), (.92, .36))], r, y=.38)
        o += [ball(.03, (s * x, .30, z), gem('B'), seg=16) for x, z in ((1.30, 1.72), (1.16, 1.50), (1.05, .50))]
    return o
@back
def butterfly():
    o = []; dark = mat('B', rough=.5, sheen=.4); 
    for s in (-1, 1):
        o += pane(s, [(.10, 1.02), (.40, 1.52), (.92, 1.98), (1.44, 2.04), (1.54, 1.62), (1.26, 1.16), (.70, .94)], mat('A', rough=.5, sheen=.6, vary=.15, scale=3, coat=.15), dark, [((.12, 1.0), (.7, 1.40), (1.36, 1.86)), ((.12, 1.0), (.75, 1.20), (1.40, 1.50)), ((.12, 1.0), (.55, 1.48), (1.0, 1.92))], dark)
        o += pane(s, [(.10, .96), (.62, .94), (1.16, .84), (1.30, .46), (1.02, .16), (.64, .30), (.30, .68)], mat('C', rough=.5, sheen=.6, vary=.15, scale=3, coat=.15), dark, [((.12, .94), (.6, .74), (1.12, .48)), ((.12, .94), (.5, .62), (.92, .28))], dark, y=.38)
        o += [ball(1, (s * x, .31, z), mat(t, rough=.4, coat=.3), (r, .015, r * 1.1), seg=24) for x, z, r, t in ((1.26, 1.78, .11, 'C'), (1.12, 1.44, .075, 'C'), (1.38, 1.52, .055, '#fff6e6'), (1.06, .52, .10, 'A'), (.86, .34, .055, '#fff6e6'))]
    return o
@back
def feathers():
    o = []; fm = lambda t: mat(t, rough=.6, bump=.5, scale=8, stretch=(7, 7, .7), vary=.18, flow=True)
    for s in (-1, 1):
        for row, (n, L, w, t) in enumerate(((9, .86, .10, 'B'), (8, .60, .10, 'A'), (7, .36, .095, 'A'))):
            for i in range(n):
                k = i / (n - 1); b = Vector((s * (.16 + k * .82), .36 - row * .03, 1.0 + .62 * math.sin(k * 1.7))); a = -1.35 + k * 1.55; d = Vector((s * math.cos(a), 0, math.sin(a))); o.append(tube([b, b + d * L * .55 + Vector((0, 0, .03)), b + d * L], [w * .6, w, .012], fm(t), flat=.22, up=(0, 1, 0), groove=.1, grooves=2))
        o.append(tube([(s * .10, .30, .96), (s * .50, .27, 1.38), (s * .98, .28, 1.66), (s * 1.10, .30, 1.58)], [.10, .10, .085, .03], fm('A'), flat=.6))
    return o
@back
def dragon():
    o = []; sk = mat('B', rough=.5, bump=.35, scale=16, vary=.18, coat=.15); bone = mat('A', rough=.42, bump=.4, scale=26, coat=.2)
    for s in (-1, 1):
        J = Vector((s * .92, .36, 1.98)); tips = [Vector((s * 1.70, .38, 1.62)), Vector((s * 1.56, .38, 1.02)), Vector((s * 1.14, .38, .62)), Vector((s * .62, .38, .50))]; root = Vector((s * .14, .34, 1.0)); outline = [root, Vector((s * .50, .36, 1.52)), J]; edge = [(a.x, a.z) for a in outline]
        for a, b in zip([J] + tips, tips): pass
        ring_ = [(q.x, q.z) for q in curve([root, (s * .50, .36, 1.52), J], 6)] + [(q.x, q.z) for q in curve([J, (s * 1.36, .36, 1.92), tips[0]], 6)]
        for a, b in zip(tips, tips[1:] + [root + Vector((s * .08, 0, -.25))]): m_ = (a + b) / 2 + (J - (a + b) / 2) * .20; ring_ += [(q.x, q.z) for q in curve([a, m_, b], 6)][1:]
        o.append(plate(ring_, .012, sk, .008, (0, .38, 0))); o += [tube([root, (s * .50, .34, 1.52), J], [.085, .07, .055], bone), ball(.07, tuple(J), bone), tube([J, J + Vector((s * .02, -.02, .12)), J + Vector((s * .08, -.03, .20))], [.04, .03, .004], mat('C', rough=.4, coat=.3))]
        o += [tube([J, J.lerp(t, .5) + Vector((s * .08, -.02, .07)), t], [.045, .032, .010], bone) for t in tips]
    return o
@back
def bat(): return dragon()
@back
def backpack(): m = linen('A', weave=26); return [fuse([box((.72, .34, .70), (0, .38, .86), bevel=.14), ball(1, (0, .38, 1.18), None, (.36, .18, .10))], .02, 8, m), tube([(-.42, .40, 1.32), (.42, .40, 1.32)], [.13, .13], linen('B')), *[ring(.135, .022, (s * .24, .40, 1.32), (0, math.pi / 2, 0), leather()) for s in (-1, 1)]]
@back
def jetpack(): m = mat('A', rough=.3, coat=.6); o = []; [o.extend([tube([(s * .40, .36, .52), (s * .42, .36, .92), (s * .40, .36, 1.30)], [.17, .20, .17], m), ball(.17, (s * .40, .36, 1.32), mat('B', rough=.3, coat=.6), (1, 1, 1.2)), cone(.18, .11, .14, (s * .40, .36, .42), m=silver()), tube([(s * .40, .36, .38), (s * .40, .36, .22), (s * .42, .36, .02)], [.10, .085, .006], mat('#ffb03a', rough=.6, emit=1.6)), ring(.20, .02, (s * .415, .36, .86), m=gold())]) for s in (-1, 1)]; return o + [box((.5, .12, .16), (0, .34, 1.0), m=silver())]
@back
def quiver(): o = [tube([(.10, .36, .50), (-.36, .38, 1.36)], [.13, .16], leather(), seg=30), ring(.165, .028, (-.355, .38, 1.35), (0, -.49, 0), gold())]; return o + [x for i in range(4) for x in (tube([(-.34 - i * .03, .36 + .04 * (i % 2), 1.32), (-.52 - i * .05 + .06 * i, .36, 1.72 - .04 * i)], .014, leather('#c79a5b')), tube([(-.46 - i * .02, .35, 1.60 - .04 * i), (-.50 - i * .01, .35, 1.70 - .04 * i), (-.545 + i * .01, .35, 1.80 - .04 * i)], [.01, .055, .03], mat('AB'[i % 2], rough=.6), flat=.25))]


# ─── Relics in the hand ──────────────────────────────────────────────────────
WOOD = dict(t='#7b4b2c', stretch=(4, 4, .5), scale=9)
def pole(lo, hi, r=.034, m=None): return tube([(X + .008, Y_, H_ + lo), (X - .008, Y_, H_ + lo * .4), (X + .008, Y_, H_ + hi * .5), (X, Y_, H_ + hi)], [r * .95, r, r, r * 1.1], m or leather(**WOOD), steps=10)
@prop()
def staff():
    top = H_ + .82; o = [pole(-.70, .72)]
    for a in (0, 2.1, 4.2): o.append(tube([(X + .03 * math.cos(a), Y_ + .03 * math.sin(a), top - .16), (X + .12 * math.cos(a), Y_ + .12 * math.sin(a), top - .03), (X + .14 * math.cos(a), Y_ + .13 * math.sin(a), top + .11), (X + .05 * math.cos(a), Y_ + .05 * math.sin(a), top + .24)], [.026, .024, .018, .006], leather(**WOOD)))
    return o + [ring(.048, .017, (X, Y_, top - .17), m=gold()), ring(.045, .015, (X, Y_, H_ - .26), m=gold()), plate(round_star(.125, .07), .04, mat('#ffcf4d', rough=.25, emit=.55, coat=.6), .03, (X, Y_ - .02, top + .09))]
@prop()
def wand(): return [tube([(X + .01, Y_, H_ - .14), (X, Y_, H_ + .10), (X + .04, Y_, H_ + .40)], [.034, .028, .018], leather(**WOOD)), ring(.036, .013, (X, Y_, H_ + .10), m=gold()), plate(round_star(.11, .06), .03, mat('A', rough=.25, emit=.5, coat=.6), .025, (X + .045, Y_ - .01, H_ + .48)), *[ball(.017, (X + .045 + .19 * math.cos(a), Y_, H_ + .48 + .19 * math.sin(a)), mat('#fff3b0', emit=1.2), seg=12) for a in (.3, 1.5, 2.6)]]
@prop()
def sword(): bl = [(-.07, 0), (-.062, .62), (0, .78), (.062, .62), (.07, 0)]; return [plate(bl, .02, mat('#dfeaf6', rough=.18, metal=.9), .014, (X, Y_, H_ + .16)), tube([(X, Y_ - .025, H_ + .18), (X, Y_ - .025, H_ + .74)], [.016, .008], mat('#a9c4e0', rough=.2, metal=.9)), tube([(X - .20, Y_, H_ + .17), (X, Y_, H_ + .13), (X + .20, Y_, H_ + .17)], [.03, .042, .03], gold()), ball(.036, (X, Y_ - .04, H_ + .14), gem('A')), tube([(X, Y_, H_ - .12), (X, Y_, H_ + .12)], .036, leather('#6b3f25')), ball(.05, (X, Y_, H_ - .15), gold())]
@prop(True)
def shield():
    c = (X - .02, Y_ - .16, H_ - .04); P = [(p.x, p.y) for p in curve([(0, .36, 0), (.20, .33, 0), (.33, .30, 0), (.33, .02, 0), (.22, -.24, 0), (0, -.42, 0), (-.22, -.24, 0), (-.33, .02, 0), (-.33, .30, 0), (-.20, .33, 0)], 5, True)]; return [plate(P, .05, mat('A', rough=.35, coat=.5, vary=.08, scale=5), .03, c), tube([(c[0] + a, c[1] - .035, c[2] + b) for a, b in P[::3]], .032, gold(), closed=True, steps=3), plate(round_star(.17, .095), .03, gold(), .035, (c[0], c[1] - .07, c[2])), *[ball(.022, (c[0] + a * .82, c[1] - .055, c[2] + b * .82), silver(), seg=14) for a, b in P[::10]]]
@prop()
def hammer(): return [pole(-.42, .46, .038), fuse([box((.40, .22, .22), (X, Y_, H_ + .50), bevel=.05)], .014, 3, mat('A', rough=.35, bump=.2, scale=8, vary=.12, coat=.4)), *[box((.055, .25, .25), (X + s * .15, Y_, H_ + .50), m=gold(), bevel=.02) for s in (-1, 1)], ball(.045, (X, Y_ - .12, H_ + .50), gem('B')), ball(.05, (X, Y_, H_ - .44), gold())]
@prop()
def trident(): g = gold(); return [pole(-.70, .52, .032, mat('A', rough=.3, coat=.5)), tube([(X - .19, Y_, H_ + .86), (X - .18, Y_, H_ + .62), (X, Y_, H_ + .52), (X + .18, Y_, H_ + .62), (X + .19, Y_, H_ + .86)], [.012, .036, .04, .036, .012], g), tube([(X, Y_, H_ + .5), (X, Y_, H_ + .92)], [.04, .010], g), ball(.05, (X, Y_ - .02, H_ + .53), gem('B'))]
@prop()
def spoon(): return [pole(-.26, .36, .030, leather('#b67b45', stretch=(4, 4, .5), scale=9)), ball(1, (X, Y_, H_ + .50), leather('#b67b45', stretch=(4, 4, .5), scale=9), (.125, .05, .17)), ball(1, (X, Y_ - .025, H_ + .505), leather('#8a5530'), (.09, .035, .13))]
@prop()
def paintbrush(): return [pole(-.34, .34, .036, mat('A', rough=.3, coat=.6)), tube([(X, Y_, H_ + .32), (X, Y_, H_ + .46)], [.046, .060], silver()), tube([(X, Y_, H_ + .44), (X, Y_, H_ + .60), (X + .03, Y_, H_ + .80)], [.062, .095, .006], hm('B', rough=.35, coat=.5), groove=.12, grooves=5)]
@prop()
def lantern():
    z = H_ - .30; o = [tube([(X - .11, Y_, z + .16), (X - .08, Y_, z + .28), (X, Y_, z + .32), (X + .08, Y_, z + .28), (X + .11, Y_, z + .16)], .014, gold()), cone(.17, .06, .09, (X, Y_, z + .17), m=gold()), cone(.15, .17, .06, (X, Y_, z - .19), m=gold()), ball(.13, (X, Y_, z - .02), mat('#ffd98a', rough=.2, emit=.35, coat=1, alpha=.6), (1, 1, 1.2)), tube([(X, Y_, z - .12), (X - .01, Y_, z - .0), (X + .005, Y_, z + .10)], [.05, .06, .004], mat('#ffb52e', emit=1.8))]
    return o + [tube([(X + r * math.cos(a), Y_ + r * math.sin(a), zz) for r, zz in ((.15, z - .17), (.165, z), (.14, z + .14))], .012, gold()) for a in (.4, 1.4, 2.4, 3.5, 4.4, 5.4)]
@prop()
def balloon(): b = (X + .10, Y_, H_ + .98); return [tube([(X, Y_, H_ - .16), (X + .02, Y_, H_ + .3), (X + .10, Y_, H_ + .66)], .008, mat('#fff6e6', rough=.7)), ball(.27, b, mat('A', rough=.12, coat=1, vary=.05, scale=4), (1, 1, 1.18)), cone(.045, .01, .05, (X + .10, Y_, H_ + .645), m=mat('A', rough=.2))]
@prop()
def microphone(): return [tube([(X, Y_, H_ - .16), (X, Y_, H_ + .18)], [.036, .055], mat('A', rough=.35, coat=.5)), ring(.062, .018, (X, Y_, H_ + .19), m=gold()), ball(.105, (X, Y_, H_ + .29), mat('#c4cfdf', rough=.35, metal=.7, bump=.9, scale=60))]
@prop()
def telescope(): d = Vector((.42, -.28, .62)).normalized(); c = Vector((X, Y_, H_)); return [tube([c + d * a, c + d * b], r, m) for a, b, r, m in ((-.22, .06, .05, leather('#6b3f25')), (.04, .30, .062, gold()), (.28, .54, .078, leather('#6b3f25')))] + [ring(r, .016, tuple(c + d * a), d.to_track_quat('Z', 'Y').to_euler(), gold()) for a, r in ((-.22, .052), (.05, .062), (.29, .078), (.54, .084))]
@prop()
def flower_(): c = Vector((X + .02, Y_ - .02, H_ + .46)); o = [tube([(X, Y_, H_ - .22), (X - .02, Y_, H_ + .1), (X + .02, Y_, H_ + .44)], .022, mat('#5f9a45', rough=.6)), tube([(X, Y_, H_ + .12), (X - .12, Y_, H_ + .22), (X - .22, Y_, H_ + .20)], [.01, .055, .004], mat('#6fae4e', rough=.6), flat=.3)]; return o + [ball(1, tuple(c + Vector((math.cos(a) * .125, -.01, math.sin(a) * .125))), mat('A', rough=.5, sheen=.4), (.085, .035, .055), (0, -a, 0), 24) for a in [k * 2 * math.pi / 8 for k in range(8)]] + [ball(1, tuple(c + Vector((0, -.03, 0))), mat('B', rough=.7, bump=.8, scale=40), (.075, .05, .075))]
@prop(True)
def book(): c = Vector((X - .02, Y_ - .13, H_ + .02)); r = (math.radians(-12), 0, math.radians(-14)); q = Matrix.Rotation(r[2], 3, 'Z') @ Matrix.Rotation(r[0], 3, 'X'); at = lambda x, y, z: tuple(c + q @ Vector((x, y, z))); return [box((.42, .03, .54), at(0, -.075, 0), r, leather('A', coat=.3), .015), box((.42, .03, .54), at(0, .075, 0), r, leather('A', coat=.3), .015), box((.05, .17, .54), at(-.20, 0, 0), r, leather('A', coat=.3), .02), box((.37, .13, .49), at(.0, 0, 0), r, mat('#fff3d9', rough=.8, bump=.6, scale=40, stretch=(1, 14, 1)), .01), ring(.105, .014, at(0, -.095, .02), (math.pi / 2 + r[0], 0, r[2]), gold()), plate(round_star(.078, .043), .012, gem('B'), .010, at(0, -.10, .02), (math.pi / 2 + r[0], 0, r[2]))] + [box((.07, .036, .07), at(x, -.078, z), r, gold(), .012) for x in (.18,) for z in (-.24, .24)]
@prop(True)
def potion():
    c = (X, Y_ - .10, H_ - .02); g = mat('A', rough=.05, coat=1, emit=.35, vary=.2, scale=6); return [ball(.17, c, g, (1, 1, .95)), tube([(c[0], c[1], c[2] + .12), (c[0], c[1], c[2] + .27)], [.058, .055], mat('#dff3ff', rough=.05, coat=1, alpha=.6)), ring(.062, .018, (c[0], c[1], c[2] + .27), m=gold()), tube([(c[0], c[1], c[2] + .27), (c[0], c[1], c[2] + .34)], [.048, .056], leather('#c79a5b')), *[ball(r, (c[0] + x, c[1] - .15, c[2] + z), mat('#ffffff', rough=.1, emit=.7, alpha=.75), seg=14) for x, z, r in ((-.06, .05, .024), (.05, -.03, .017), (.01, .08, .013))], plate(round_star(.055, .03), .01, gold(), .008, (c[0] + .02, c[1] - .165, c[2] - .03))]
@prop(True)
def ball_foot():
    o = ball(.20, (X, Y_ - .10, H_ - .04), seg=96); c = np.array((X, Y_ - .10, H_ - .04)); g = (1 + 5 ** .5) / 2; D = np.array([(0, a, b * g) for a in (-1, 1) for b in (-1, 1)] + [(a, b * g, 0) for a in (-1, 1) for b in (-1, 1)] + [(b * g, 0, a) for a in (-1, 1) for b in (-1, 1)], float); D /= np.linalg.norm(D, axis=1, keepdims=True)
    def look(v): d = v / .20; q = np.sort(d @ D.T, 1); m = step(q[:, -1], .915, .93); return dict(alb=np.where(m[:, None] > .5, np.array((.05, .05, .09)), np.array((.95, .94, .92))) * 1.0, fixed=np.ones(len(v)))
    return [paint(o, look, rough=.4, coat=.3)]
@prop(True)
def ball_basket():
    o = ball(.21, (X, Y_ - .10, H_ - .04), seg=96); c = np.array((X, Y_ - .10, H_ - .04))
    def look(v): d = v / .21; l = np.minimum.reduce([np.abs(d[:, 0]), np.abs(d[:, 2]), np.abs(np.abs(d[:, 0]) - .58 - .12 * d[:, 2] ** 2)]); m = 1 - step(l, .025, .04); return dict(alb=np.where(m[:, None] > .5, np.array((.08, .05, .05)), np.array((.85, .27, .05))), fixed=np.ones(len(v)))
    return [paint(o, look, rough=.6, bump=.5, scale=90)]
@prop(True)
def apple(): c = (X, Y_ - .10, H_ - .02); o = ball(.17, c, None, (1.05, 1.05, .95)); v = verts(o); d = v; r = np.sqrt(d[:, 0] ** 2 + d[:, 1] ** 2); v[:, 2] -= np.where(d[:, 2] > 0, .06 * np.exp(-(r / .06) ** 2), -.04 * np.exp(-(r / .06) ** 2)); set_verts(o, v); o.data.materials.append(mat('A', rough=.15, coat=.9, vary=.12, scale=5)); return [o, tube([(c[0], c[1], c[2] + .10), (c[0] + .03, c[1], c[2] + .22)], .014, leather('#6b3f25')), tube([(c[0] + .02, c[1], c[2] + .18), (c[0] + .10, c[1] - .02, c[2] + .25), (c[0] + .18, c[1] - .03, c[2] + .21)], [.008, .05, .004], mat('#6fae4e', rough=.4), flat=.3)]
@prop(True)
def gift(): c = (X - .01, Y_ - .12, H_ - .02); return [box((.36, .30, .30), c, (0, 0, -.25), mat('A', rough=.45, coat=.2), .02), box((.39, .33, .08), (c[0], c[1], c[2] + .15), (0, 0, -.25), mat('A', rough=.45, coat=.2, alb=.92), .02), box((.07, .34, .39), (c[0], c[1], c[2] + .005), (0, 0, -.25), mat('B', rough=.35, coat=.4), .008), *[ball(1, (c[0] + s * .08, c[1] - .02, c[2] + .25), mat('B', rough=.35, coat=.4), (.095, .045, .06), (0, s * .5, 0)) for s in (-1, 1)], ball(.035, (c[0], c[1] - .03, c[2] + .225), mat('B', rough=.35))]
@prop(True)
def crystal(): c = (X, Y_ - .08, H_ + .06); return [ball(.20, c, mat('A', rough=.03, coat=1, emit=.30, vary=.5, scale=4), seg=64), turned([(.16, -.25), (.13, -.20), (.10, -.165), (.13, -.13)], gold(), c, steps=5), *[plate(star(r, r * .35, 4), .004, mat('#ffffff', emit=1.2), .004, (c[0] + x, c[1] - .195, c[2] + z)) for x, z, r in ((-.05, .05, .045), (.06, -.04, .028), (.04, .08, .02))]]
@prop(True)
def compass(): c = Vector((X, Y_ - .13, H_ + .0)); return [cone(.19, .19, .06, tuple(c), (math.pi / 2, 0, 0), gold(), bevel=.02), cone(.155, .155, .02, tuple(c + Vector((0, -.035, 0))), (math.pi / 2, 0, 0), mat('#fff6e0', rough=.4)), ring(.165, .018, tuple(c + Vector((0, -.04, 0))), (math.pi / 2, 0, 0), gold()), plate([(0, .125), (.03, 0), (-.03, 0)], .008, mat('A', rough=.3, coat=.5), .004, tuple(c + Vector((0, -.055, 0))), (math.pi / 2, .5, 0)), plate([(0, -.125), (.03, 0), (-.03, 0)], .008, mat('B', rough=.3, coat=.5), .004, tuple(c + Vector((0, -.055, 0))), (math.pi / 2, .5, 0)), ball(.02, tuple(c + Vector((0, -.065, 0))), gold(), seg=14), ring(.045, .014, tuple(c + Vector((0, 0, .235))), (math.pi / 2, 0, 0), gold())]
@prop()
def magnifier(): return [tube([(X, Y_, H_ - .18), (X + .02, Y_, H_ + .16)], [.042, .034], leather('#6b3f25')), ring(.045, .016, (X + .02, Y_, H_ + .15), m=gold()), ring(.17, .026, (X + .05, Y_, H_ + .36), (math.pi / 2, 0, 0), gold()), cone(.16, .16, .012, (X + .05, Y_, H_ + .36), (math.pi / 2, 0, 0), mat('#c9ecff', rough=.03, coat=1, alpha=.35)), tube([(X - .04, Y_ - .03, H_ + .40), (X - .0, Y_ - .03, H_ + .46), (X + .06, Y_ - .03, H_ + .475)], [.006, .014, .004], mat('#ffffff', emit=1.2))]
@prop(True)
def guitar():
    c = Vector((X - .34, -.52, H_ - .16)); d = Vector((.86, -.02, .51)).normalized(); n = Vector((0, -1, 0)); m = mat('A', rough=.2, coat=.9, vary=.08, scale=5); body = fuse([ball(1, tuple(c), None, (.25, .075, .24)), ball(1, tuple(c + d * .22), None, (.18, .07, .175))], .014, 5, m); a = math.atan2(d.z, d.x)
    return [body, cone(.075, .075, .02, tuple(c + d * .12 + n * .075), (math.pi / 2, 0, 0), mat('#2b1f26', rough=.5)), ring(.082, .012, tuple(c + d * .12 + n * .078), (math.pi / 2, 0, 0), gold()), box((.62, .035, .075), tuple(c + d * .62 + n * .06), (0, -a, 0), leather('#5b3a22'), .012), box((.17, .04, .12), tuple(c + d * .98 + n * .055), (0, -a, 0), leather('#5b3a22'), .02), box((.04, .03, .15), tuple(c - d * .10 + n * .08), (0, -a, 0), leather('#3a2622'), .01), *[tube([c - d * .10 + n * .10 + Vector((-d.z, 0, d.x)) * k, c + d * .94 + n * .09 + Vector((-d.z, 0, d.x)) * k * .7], .004, silver(), steps=2) for k in (-.03, -.01, .01, .03)], *[ball(.02, tuple(c + d * (.93 + i * .05) + n * .055 + Vector((-d.z, 0, d.x)) * s * .075), gold(), seg=12) for i in range(3) for s in (-1, 1)]]
@prop(True)
def trophy(): c = (X, Y_ - .10, H_ + .10); return [turned([(.05, -.20), (.06, -.12), (.15, -.04), (.19, .10), (.20, .20), (.17, .20), (.02, .02)], gold(), c, steps=6), box((.20, .20, .07), (c[0], c[1], c[2] - .24), m=leather('#6b3f25')), *[tube([(c[0] + s * .18, c[1], c[2] + .15), (c[0] + s * .30, c[1], c[2] + .12), (c[0] + s * .27, c[1], c[2] - .0), (c[0] + s * .14, c[1], c[2] - .02)], .018, gold()) for s in (-1, 1)], plate(round_star(.075, .042), .012, gem('A'), .010, (c[0], c[1] - .185, c[2] + .08))]
@prop(True)
def cookie(): c = np.array((X, Y_ - .12, H_ + .0)); o = [ball(1, tuple(c), leather('#c98a4b', bump=.6), (.18, .05, .18))]; rnd = random.Random(1); return o + [ball(1, tuple(c + np.array((rnd.uniform(-.12, .12), -.045, rnd.uniform(-.12, .12)))), mat('#4a2a1c', rough=.3, coat=.4), (.026, .016, .024), seg=14) for _ in range(9)]
@prop(True)
def snowglobe(): c = (X, Y_ - .10, H_ + .06); return [ball(.20, c, mat('#d9f1ff', rough=.03, coat=1, alpha=.28), seg=64), turned([(.19, -.24), (.18, -.17), (.15, -.12)], mat('A', rough=.35, coat=.4), c, steps=4), ball(1, (c[0], c[1], c[2] - .12), mat('#ffffff', rough=.8), (.15, .15, .05)), *[cone(.075 - i * .02, .0, .09, (c[0], c[1], c[2] - .07 + i * .06), m=mat('#4f9a5b', rough=.7), bevel=0) for i in range(3)], *[ball(.010, (c[0] + .13 * math.sin(i * 2.4), c[1] - .10, c[2] + .13 * math.cos(i * 1.7)), mat('#ffffff', emit=1), seg=8) for i in range(9)]]


# ─── Clasps: a guild or a Hero Class on the collar ───────────────────────────
def clasp(shape='star'):
    y, z = -.335, 1.03; o = [cone(.095, .095, .035, (0, y, z), (math.radians(82), 0, 0), gold(), bevel=.012), ring(.092, .014, (0, y - .02, z), (math.radians(82), 0, 0), gold()), cone(.075, .075, .014, (0, y - .022, z), (math.radians(82), 0, 0), mat('A', rough=.15, coat=1), bevel=.005)]; return o
