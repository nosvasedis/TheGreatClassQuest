"""The things that can stand on a diary page (features/livingPage): about 150 small sculptures, one picture each.
blender -b --factory-startup -P tools/page-art/props.py -- <outdir> [only=cat,dog] [part=0/2] [px=440]
Then tools/page-art/pack.py writes assets/pages/. Fronts look at -y, about 2 units tall. Never used in the app itself."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hero-forge'))
from scenes import *
pi = math.pi; A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; opt = dict(a.split('=', 1) for a in A[1:] if '=' in a); PX = int(opt.get('px', 440))
RED, ORA, YEL, GRN, TEA, BLU, PUR, PIN, WHT, CRE, WOO, DWO, GRY, DRK, GOL, SKY, LEAF, BRN = '#dc4540 #ee7d2c #ffcb45 #58ad4b #2a9a8c #3f7ad8 #8a5fd6 #ec7aa8 #fbf7ef #f5e3c0 #b07a48 #7a4e32 #a6b0c2 #3b3850 #f0b23a #7cc6f0 #6fb84f #94603a'.split()
gold = lambda: m(GOL, rough=.25, metal=.75, bump=.03); shine = lambda c: m(c, rough=.2, coat=.7, bump=.02); clay = lambda c: m(c, rough=.62, bump=.12, scale=16, var=.06); fur = lambda c: m(c, rough=.85, bump=.5, scale=34, var=.12); wood = lambda c=WOO: m(c, rough=.6, bump=.35, scale=9, var=.2); glass = lambda c='#dff4ff', a=.35: m(c, rough=.05, alpha=a, coat=1, bump=0); lit = lambda c, e=1.6: m(c, emit=e)
PR = {}
def prop(f): PR[f.__name__.strip('_')] = f; return f
def eyes(x, y, z, r=.07, s=1):
    for a in (-1, 1): ball(r, (a * x, y, z), m('#2a2433', rough=.08, coat=1, bump=0), (1, .6, 1.15 * s)); ball(r * .33, (a * x - r * .3, y - r * .55, z + r * .42), lit('#ffffff', 1.2))
def legs(x, y, h, r, M, foot=None):
    for a in (-1, 1):
        for b in (-1, 1): cone(r * .9, r * 1.05, h, (a * x, b * y, h / 2), m=M, bevel=.05); ball(r * 1.08, (a * x, b * y - r * .2, r * .55), foot or M, (1, 1.15, .6))
def smile(y, z, w=.1, tone='#7a3b3b'): tube([(-w, y + .02, z + .03), (0, y - .01, z - .035), (w, y + .02, z + .03)], [.012, .018, .012], m(tone))
def beast(c, belly=None, ear='round', earc=None, snout=(.24, .2, .17), nose='#4a2f36', tail='long', body=(.46, .62, .44), head=.47, hz=1.32, leg=.42, inner='#f3b7b7', cheek=True, spots=None, neck=0):
    """A small round animal that stands and looks at us."""
    F = fur(c); E = fur(earc or c); W = fur(belly or c); bz = leg + body[2] * .75; hy = -.42
    ball(1, (0, .12, bz), F, body); ball(1, (0, -.06, bz - .05), W, (body[0] * .72, body[1] * .72, body[2] * .8)); legs(body[0] * .58, .3, leg + .15, .15, F)
    if neck: tube([(0, -.2, bz + .1), (0, -.34, (bz + hz) / 2 + .1), (0, hy, hz)], [.26, .19, .2], F)
    ball(head, (0, hy, hz), F, (1.06, .94, .95)); ball(1, (0, hy - head * .72, hz - .12), W, snout); ball(.065, (0, hy - head * .72 - snout[1] * .93, hz - .05), m(nose, rough=.15, coat=1), (1.35, .8, .95)); smile(hy - head * .72 - snout[1] * .9, hz - .19)
    eyes(.2, hy - head * .84, hz + .07, .075)
    if cheek: [ball(.07, (s * .33, hy - head * .72, hz - .1), m('#f49a9a', rough=.9), (1, .4, .75)) for s in (-1, 1)]
    for s in (-1, 1):
        if ear == 'round': ball(.17, (s * .36, hy + .05, hz + .38), E, (1, .55, 1)); ball(.11, (s * .36, hy - .03, hz + .38), m(inner, rough=.8), (1, .5, 1))
        if ear == 'point': cone(.19, .02, .4, (s * .3, hy + .03, hz + .5), (0, s * .28, 0), E, bevel=.05); cone(.11, .01, .28, (s * .3, hy - .07, hz + .47), (.08, s * .28, 0), m(inner, rough=.8), bevel=.03)
        if ear == 'flop': tube([(s * .34, hy, hz + .34), (s * .56, hy - .04, hz + .22), (s * .58, hy - .06, hz - .2)], [.08, .16, .13], E, flat=.45)
        if ear == 'long': tube([(s * .17, hy + .04, hz + .36), (s * .22, hy + .06, hz + .75), (s * .3, hy + .02, hz + 1.12)], [.1, .15, .05], E, flat=.5); tube([(s * .17, hy - .03, hz + .42), (s * .22, hy - .02, hz + .75), (s * .29, hy - .05, hz + 1.03)], [.05, .085, .02], m(inner, rough=.8), flat=.4)
        if ear == 'big': ball(1, (s * .66, hy + .1, hz + .05), E, (.4, .09, .45), (0, 0, s * .3)); ball(1, (s * .66, hy + .02, hz + .03), m(inner, rough=.8), (.28, .06, .32), (0, 0, s * .3))
        if ear == 'side': ball(1, (s * .5, hy + .06, hz + .2), E, (.24, .1, .11), (0, s * .35, 0))
    if tail == 'long': tube([(0, .6, bz), (.35, .85, bz + .1), (.62, .75, bz + .5), (.55, .7, bz + .85)], [.1, .09, .085, .07], F)
    if tail == 'puff': ball(.19, (.2, .7, bz + .1), W)
    if tail == 'thin': tube([(0, .6, bz), (.4, .8, bz + .1), (.6, .8, bz - .2)], [.05, .04, .035], F); ball(.1, (.61, .8, bz - .26), fur(earc or c))
    if tail == 'bush': tube([(0, .6, bz - .1), (.45, .8, bz), (.72, .75, bz + .5), (.62, .7, bz + 1)], [.1, .22, .27, .05], F); ball(.15, (.62, .7, bz + .92), W)
    for x, y, z, r in spots or (): ball(r, (x, y, z), fur(earc or DRK), (1, .5, .85))
@prop
def cat(): beast('#f0a04b', CRE, 'point', tail='long', nose='#d8737a'); [tube([(s * .2, -.95, 1.2 + d), (s * .55, -.9, 1.22 + d * 2.2)], .008, m(WHT)) for s in (-1, 1) for d in (-.04, .03)]
@prop
def dog(): beast('#d9a066', CRE, 'flop', '#8a5636'); ring(.3, .05, (0, -.3, .95), (.4, 0, 0), m(RED)); ball(.08, (0, -.66, .84), gold())
@prop
def rabbit(): beast('#e9e2dc', WHT, 'long', tail='puff', nose='#e58a99')
@prop
def mouse(): beast('#a9adc0', '#e8e6ee', 'round', tail='thin', body=(.38, .5, .36), nose='#e58a99'); [ball(.25, (s * .42, -.36, 1.76), fur('#a9adc0'), (1, .4, 1)) for s in (-1, 1)]
@prop
def bear(): beast('#9a6440', '#e0b98c', 'round', tail='puff', body=(.54, .62, .5))
@prop
def lion():
    M = fur('#b5632a'); [ball(.23, (math.cos(a) * .5, -.26, 1.34 + math.sin(a) * .5), M) for a in np.arange(12) * pi / 6]; beast('#f0b652', '#ffe2a8', 'round', tail='thin', earc='#b5632a')
@prop
def tiger(): beast('#f0913a', WHT, 'round', tail='long'); [tube([(s * .47, -.6, 1.2 + z), (s * .34, -.78, 1.2 + z)], [.01, .035], m(DRK)) for s in (-1, 1) for z in (0, .16)]; [tube([(x, -.72, 1.75), (x * .7, -.84, 1.58)], [.03, .01], m(DRK)) for x in (-.14, 0, .14)]
@prop
def cow(): beast(WHT, '#fbeee4', 'side', '#4b4250', snout=(.31, .2, .19), nose='#c97a80', tail='thin', body=(.52, .66, .46), spots=((.36, -.4, .98, .2), (-.4, .1, 1.0, .24), (.25, -.72, 1.62, .15))); [cone(.07, .015, .24, (s * .24, -.36, 1.84), (0, s * .4, 0), m(CRE)) for s in (-1, 1)]
@prop
def horse(): beast('#b87843', '#d9a878', 'point', snout=(.22, .32, .2), tail='bush', body=(.44, .66, .44), hz=1.5, leg=.55, neck=1); [ball(.14, (0, -.32 + i * .1, 1.98 - i * .14), fur('#5e3823'), (.7, 1, 1)) for i in range(6)]
@prop
def pig(): beast('#f5a9b4', '#fbc4cb', 'point', snout=(.19, .2, .14), nose='#e58a99', tail='', leg=.3, inner='#e58a99'); [ball(.03, (s * .07, -1.02, 1.2), m('#b8566a')) for s in (-1, 1)]; tube([(0, .7, .8), (.12, .8, .9), (0, .86, .98), (.1, .9, 1.06)], .03, m('#f5a9b4'))
@prop
def sheep():
    W = fur('#fbf5ea'); [ball(.23, (.42 * math.cos(a) * math.cos(b), .15 + .52 * math.sin(a) * math.cos(b), .85 + .36 * math.sin(b)), W) for a in np.arange(10) * pi / 5 for b in (-.5, .3, 1.1)]; beast('#5a4a55', '#6e5c66', 'side', body=(.36, .5, .36), tail='', head=.4, cheek=False); [ball(.17, (math.cos(a) * .24, -.36 + math.sin(a) * .16, 1.68), W) for a in np.arange(6) * pi / 3]
@prop
def elephant(): beast('#9fb0c8', '#b8c6d8', 'big', tail='thin', body=(.6, .68, .54), leg=.45, hz=1.42, snout=(.2, .15, .15), inner='#e8b4c0'); tube([(0, -.85, 1.34), (0, -1.12, 1.1), (0, -1.16, .74), (.1, -1.34, .56), (.2, -1.42, .72)], [.17, .15, .12, .1, .09], fur('#9fb0c8')); [tube([(s * .2, -.84, 1.22), (s * .26, -1.05, 1.05), (s * .24, -1.2, 1.12)], [.055, .045, .01], m(WHT)) for s in (-1, 1)]
@prop
def giraffe(): beast('#f3c25a', '#fbe3a6', 'side', '#b5743a', tail='thin', hz=2.35, leg=.8, body=(.4, .52, .4), neck=1, head=.36, snout=(.2, .25, .16), spots=((.3, -.2, 1.25, .13), (-.32, .05, 1.1, .15), (.14, -.44, 1.75, .09), (-.12, -.42, 1.98, .08), (.05, -.42, 1.5, .1))); [(tube([(s * .13, -.4, 2.64), (s * .15, -.4, 2.88)], .03, fur('#f3c25a')), ball(.06, (s * .15, -.4, 2.9), fur('#7a4e32'))) for s in (-1, 1)]
@prop
def monkey(): beast('#8a5a3c', '#f0c8a0', 'round', tail='long', body=(.38, .46, .42)); [ball(.19, (s * .16, -.77, 1.4), fur('#f0c8a0'), (1, .45, 1.05)) for s in (-1, 1)]; eyes(.17, -.88, 1.42); [ball(.2, (s * .5, -.4, 1.36), fur('#f0c8a0'), (.7, .5, 1)) for s in (-1, 1)]
@prop
def fox_(): beast('#e8752a', WHT, 'point', tail='bush', earc='#c95a1c')
@prop
def frog():
    F = shine('#6fc04a'); ball(1, (0, 0, .5), F, (.62, .55, .48)); ball(1, (0, -.12, .42), shine('#e6f2b4'), (.46, .46, .36)); ball(1, (0, -.15, 1.0), F, (.56, .46, .36)); [ball(.2, (s * .3, -.2, 1.32), F) for s in (-1, 1)]; eyes(.3, -.37, 1.35, .11); tube([(-.34, -.52, .98), (0, -.66, .9), (.34, -.52, .98)], .018, m('#3f7a35')); [(ball(1, (s * .6, .05, .3), F, (.26, .42, .26)), ball(1, (s * .55, -.45, .08), F, (.22, .26, .07))) for s in (-1, 1)]
@prop
def turtle():
    S = clay('#4f9a5c'); ball(1, (0, .15, .55), S, (.78, .85, .55)); ring(.76, .1, (0, .15, .42), m=clay('#c9a35c'), scale=(1, 1.08, .8)); [plate([(.19 * math.cos(a), .19 * math.sin(a)) for a in np.arange(6) * pi / 3], .03, clay('#7cc27a'), .03, (x, y, z), rot) for x, y, z, rot in ((0, -.42, .92, (.65, 0, 0)), (-.45, -.2, .9, (.45, -.6, 0)), (.45, -.2, .9, (.45, .6, 0)), (0, .1, 1.11, (0, 0, 0)))]
    G = clay('#a9d070'); ball(.36, (0, -.85, .72), G); eyes(.17, -1.13, .8); smile(-1.2, .62); [ball(1, (s * .62, y, .15), G, (.2, .26, .15)) for s in (-1, 1) for y in (-.5, .65)]
@prop
def snake(): F = shine('#66b84a'); [ring(.62 - i * .13, .15, (0, .1, .15 + i * .24), m=F) for i in range(3)]; tube([(.36, .1, .62), (.3, -.1, 1.0), (0, -.2, 1.3), (0, -.42, 1.55)], [.14, .14, .13, .14], F); ball(.26, (0, -.52, 1.6), F, (1, 1.15, .8)); eyes(.15, -.72, 1.7, .06); tube([(0, -.8, 1.54), (0, -1.0, 1.5)], .015, m(RED)); [ball(.06, (.62 * math.cos(a), .1 + .62 * math.sin(a), .29), m(YEL)) for a in np.arange(12) * pi / 6 + pi]
def birdy(c, belly, beak=ORA, r=.5, hz=1.25, wing=None, crest=0):
    F = fur(c); ball(1, (0, .05, .62), F, (r, r * 1.05, r * 1.05)); ball(1, (0, -.14, .56), fur(belly), (r * .76, r * .88, r * .86)); ball(r * .78, (0, -.12, hz), F); eyes(.17, -.12 - r * .69, hz + .06, .075); cone(.11, .01, .28, (0, -.12 - r * .95, hz - .05), (pi / 2, 0, 0), shine(beak), bevel=.02)
    [tube([(s * r * .8, 0, .92), (s * r * 1.18, .05, .6), (s * r * .95, .25, .22)], [.08, .2, .03], fur(wing or c), flat=.35) for s in (-1, 1)]; [ball(1, (s * .18, -.25, .05), shine(beak), (.13, .2, .05)) for s in (-1, 1)]; [tube([(0, -.05, hz + r * .7), (x, 0, hz + r * .7 + .26)], [.05, .015], F) for x in (-.12, 0, .12) if crest]
@prop
def bird(): birdy('#4f9be0', '#ffe2b0', YEL, crest=1)
@prop
def chick(): birdy('#ffd257', '#ffe9a0', ORA, .46, 1.12)
@prop
def duck(): birdy(WHT, WHT, ORA, .5); ball(1, (0, -.62, 1.2), shine(ORA), (.2, .2, .06))
@prop
def hen(): birdy(WHT, '#fbeee0', YEL, .55, 1.32, '#e8d9c6'); [ball(.1, (0, -.3 + i * .13, 1.78 + .04 * (i == 1)), shine(RED), (.6, 1, 1.2)) for i in range(3)]; ball(.08, (0, -.62, 1.1), shine(RED), (.7, .6, 1.3))
@prop
def penguin(): birdy('#33405e', WHT, ORA, .56, 1.35); ball(1, (0, -.3, 1.32), fur(WHT), (.36, .3, .32)); eyes(.16, -.58, 1.42, .08); cone(.12, .01, .26, (0, -.7, 1.28), (pi / 2, 0, 0), shine(ORA), bevel=.02)
@prop
def owl(): birdy('#a9764a', '#f0d6a8', YEL, .56, 1.32); [(ball(.2, (s * .18, -.42, 1.4), fur('#fff0d0'), (1, .5, 1)), cone(.1, .01, .26, (s * .28, -.1, 1.76), (0, s * .4, 0), fur('#a9764a'))) for s in (-1, 1)]; eyes(.18, -.54, 1.4, .1)
@prop
def parrot(): birdy('#e04a3f', '#ffd257', '#4a4250', .48, 1.3, '#3f7ad8'); tube([(0, .4, .5), (0, .75, .2), (0, .95, -.25)], [.16, .13, .03], fur('#3f7ad8'), flat=.4)
@prop
def magpie(): birdy('#2f3350', WHT, '#4a4250', .46, 1.2, '#3f62d6'); tube([(0, .4, .5), (.1, .9, .5), (.15, 1.3, .7)], [.14, .1, .04], fur('#2f3350'), flat=.4); [ball(.13, (s * .17, -.36, 1.27), fur(WHT), (1, .6, 1)) for s in (-1, 1)]; eyes(.17, -.46, 1.27, .075); ball(.09, (0, -.8, 1.1), shine('#63e0d0'))
def fishy(c, f, L=.75):
    ball(1, (0, 0, .75), shine(c), (L, .36, .5)); plate([(0, 0), (.5, .42), (.36, 0), (.5, -.42)], .06, shine(f), .05, (L * .88, 0, .75)); plate([(-.3, 0), (.3, 0), (.24, .34), (-.05, .3)], .05, shine(f), .05, (.05, 0, 1.18)); ball(.1, (-L * .55, -.3, .86), m('#2a2433', rough=.05, coat=1)); ball(.035, (-L * .58, -.39, .9), lit(WHT)); tube([(-L * .92, -.16, .62), (-L * .72, -.3, .58)], .015, m('#8a3a3a'))
@prop
def fish(): fishy('#ff9a3c', '#ffcb45'); [ball(1, (x, 0, .75), shine(WHT), (.09, .365, .48)) for x in (-.18, .3)]
@prop
def dolphin(): F = shine('#6fa8dc'); tube([(-1.0, 0, .55), (-.6, 0, .95), (0, 0, 1.15), (.6, 0, .9), (.95, 0, .4)], [.08, .34, .38, .24, .06], F); plate([(0, 0), (.42, 0), (.44, .42)], .05, F, .05, (-.1, 0, 1.42)); [tube([(.92, 0, .42), (1.15, y, .22)], [.08, .12, .02], F, flat=.35) for y in (-.35, .35)]; tube([(-.95, -.02, .62), (-1.28, -.02, .56)], [.13, .05], F); ball(.055, (-.68, -.29, .95), m('#2a2433', rough=.05, coat=1)); tube([(-.3, -.3, .85), (-.35, -.55, .55)], [.14, .03], F, flat=.35); ball(1, (-.15, -.1, .92), shine('#e6f2fb'), (.6, .3, .2))
@prop
def whale(): F = shine('#4f86c6'); ball(1, (-.1, 0, .72), F, (.92, .6, .62)); ball(1, (-.15, -.08, .52), shine('#dcebf7'), (.84, .56, .44)); tube([(.6, 0, .75), (1.05, 0, .95), (1.2, 0, 1.3)], [.36, .18, .1], F); [ball(1, (1.22 + s * .2, 0, 1.42), F, (.27, .12, .1), (0, -s * .5, 0)) for s in (-1, 1)]; ball(.06, (-.72, -.46, .82), m('#2a2433', rough=.05, coat=1)); [tube([(-.2, 0, 1.3), (-.2 + s * .1, 0, 1.65), (-.2 + s * .35, 0, 1.6)], [.05, .06, .03], shine('#bfe6ff')) for s in (-1, 1)]
@prop
def octopus(): F = shine('#c26fd0'); ball(1, (0, 0, 1.15), F, (.56, .52, .6)); eyes(.19, -.5, 1.12, .1); smile(-.55, .92); [tube([(.35 * math.cos(a), .3 * math.sin(a), .75), (.75 * math.cos(a), .6 * math.sin(a), .3), (1.05 * math.cos(a), .85 * math.sin(a), .12), (1.2 * math.cos(a + .25), .95 * math.sin(a + .25), .38)], [.18, .15, .11, .04], F) for a in np.arange(8) * pi / 4 + .2]
@prop
def crab(): F = shine('#ee6a3c'); ball(1, (0, 0, .5), F, (.68, .46, .36)); [(tube([(s * .2, -.2, .78), (s * .24, -.25, 1.02)], .035, F), ball(.1, (s * .24, -.27, 1.08), shine(WHT)), ball(.055, (s * .24, -.36, 1.09), m('#2a2433', rough=.05, coat=1)), tube([(s * .6, -.15, .55), (s * .95, -.3, .7), (s * .95, -.35, 1.0)], [.09, .08, .09], F), ball(1, (s * .85, -.36, 1.2), F, (.13, .13, .25), (0, -s * .5, 0)), ball(1, (s * 1.08, -.36, 1.18), F, (.11, .12, .22), (0, s * .4, 0))) for s in (-1, 1)]; [tube([(s * .5, y, .4), (s * .95, y, .42), (s * 1.08, y, .05)], [.07, .06, .02], F) for s in (-1, 1) for y in (-.1, .12, .32)]; smile(-.46, .45, .14)
@prop
def butterfly(): [(ball(1, (s * .5, 0, 1.15), shine('#8a5fd6'), (.52, .06, .46), (0, -s * .5, 0)), ball(1, (s * .4, 0, .55), shine('#ec7aa8'), (.38, .06, .36), (0, s * .6, 0)), ball(1, (s * .56, -.05, 1.2), shine('#ffcb45'), (.22, .04, .2)), ball(.12, (s * .43, -.06, .55), shine(WHT), (1, .3, 1)), tube([(0, -.05, 1.35), (s * .12, -.08, 1.65), (s * .26, -.08, 1.75)], .018, m(DRK))) for s in (-1, 1)]; tube([(0, -.02, .4), (0, -.04, 1.0), (0, -.05, 1.3)], [.05, .1, .08], fur(DRK)); ball(.14, (0, -.08, 1.38), fur(DRK))
@prop
def bee(): ball(1, (0, 0, .85), fur(YEL), (.7, .5, .5)); [ring(.44 + .06 * (x == 0), .085, (x, 0, .85), (0, pi / 2, 0), fur(DRK), (1, 1.05, 1)) for x in (-.02, .34)]; [ball(1, (.1, s * .3, 1.45), glass('#e8f6ff', .55), (.3, .12, .42), (s * .5, .35, 0)) for s in (-1, 1)]; ball(.36, (-.62, 0, .92), fur(YEL)); [ball(.07, (-.8, -.27 + a, .98), m('#2a2433', rough=.05, coat=1)) for a in (0, .24)]; [tube([(-.7, y, 1.2), (-.88, y, 1.5)], .02, m(DRK)) for y in (-.12, .1)]; cone(.09, .005, .2, (.76, 0, .85), (0, pi / 2, 0), m(DRK))
@prop
def spider(): ball(.42, (0, .15, .75), fur('#6a5a86')); ball(.32, (0, -.32, .72), fur('#7d6c9c')); eyes(.13, -.6, .8, .08); smile(-.63, .62); [tube([(s * .2, -.1 + i * .12, .75), (s * .75, -.3 + i * .25, 1.15), (s * 1.05, -.4 + i * .33, .03)], [.06, .05, .025], fur('#6a5a86')) for s in (-1, 1) for i in range(4)]
@prop
def dinosaur(): F = clay('#5fae6a'); tube([(.95, .5, .25), (.5, .3, .5), (0, .05, .75), (0, -.12, 1.2), (0, -.3, 1.62)], [.05, .3, .5, .33, .3], F); ball(1, (0, -.45, 1.75), F, (.36, .46, .32)); ball(1, (0, -.2, .75), clay('#d9ecb0'), (.34, .36, .44)); eyes(.2, -.78, 1.88, .07); smile(-.9, 1.66, .15); [ball(1, (s * .32, -.12, .18), F, (.22, .32, .2)) for s in (-1, 1)]; [tube([(s * .3, -.3, 1.1), (s * .42, -.55, 1.0)], [.1, .06], F) for s in (-1, 1)]; [cone(.13, .01, .28, (x, y, z), (a, .5 if x else 0, 0), clay(ORA), seg=4) for x, y, z, a in ((0, .0, 2.0, -.6), (0, .2, 1.62, -1), (0, .5, 1.25, -1.1), (.4, .45, .92, -.8), (.7, .5, .62, -.6))]
@prop
def dragon(): F = clay('#d8563f'); tube([(1.0, .4, .2), (.5, .3, .45), (0, .05, .72), (0, -.1, 1.15), (0, -.28, 1.55)], [.04, .26, .47, .29, .25], F); ball(1, (0, -.42, 1.7), F, (.36, .42, .32)); ball(1, (0, -.2, .74), clay('#ffd98a'), (.33, .35, .43)); eyes(.19, -.74, 1.82, .08); smile(-.83, 1.58, .13); [(tube([(s * .16, -.3, 1.94), (s * .28, -.15, 2.25)], [.07, .01], m(CRE)), tube([(s * .2, .15, 1.2), (s * .75, .3, 1.75), (s * 1.15, .3, 1.5)], [.06, .05, .02], F), plate([(0, 0), (s * .55, .55), (s * .95, .3), (s * .7, .05), (s * .5, .08), (s * .3, -.2)], .02, clay('#ffa94d'), .02, (s * .2, .3, 1.2)), ball(1, (s * .3, -.12, .17), F, (.21, .3, .19))) for s in (-1, 1)]; plate([(0, .22), (.17, 0), (0, -.1), (-.17, 0)], .04, clay('#ffa94d'), .03, (1.03, .4, .28))
# ── food ──
@prop
def apple(): turned([(.05, .12), (.4, .05), (.72, .5), (.68, .95), (.35, 1.2), (.02, 1.05)], shine('#dd3f3a')); tube([(0, 0, 1.05), (.06, 0, 1.4)], .035, wood(DWO)); ball(1, (.25, -.02, 1.38), shine(LEAF), (.25, .1, .06), (0, -.35, 0))
@prop
def banana(): [tube([(-.75 + i * .06, i * .16, .95 + i * .1), (-.35, i * .16, .32), (.35, i * .16, .28), (.8, i * .16, .9 + i * .08)], [.05, .22, .22, .06], shine('#ffd43f')) for i in (0, 1)]; [ball(.07, (.81, i * .16, .93 + i * .08), m(BRN)) for i in (0, 1)]
@prop
def orange(): ball(.6, (0, 0, .6), m('#f7922e', rough=.4, coat=.4, bump=.5, scale=40)); ball(1, (.18, 0, 1.2), shine(LEAF), (.24, .1, .05), (0, -.3, 0)); ball(1, (.62, -.35, .3), m('#f7922e', rough=.4, coat=.4, bump=.5), (.34, .34, .3)); cone(.3, .3, .04, (.62, -.66, .32), (pi / 2, 0, 0), m('#ffc56a', coat=.8))
@prop
def strawberry(): turned([(.02, 0), (.3, .22), (.62, .8), (.5, 1.15), (.02, 1.2)], shine('#e23b48')); [ball(.03, (math.cos(a) * r, math.sin(a) * r, z), m('#ffe08a')) for z, r in ((.45, .48), (.75, .61), (1.0, .6)) for a in np.arange(9) * 2 * pi / 9 + z]; [ball(1, (.25 * math.cos(a), .25 * math.sin(a), 1.22), clay('#58ad4b'), (.26, .11, .05), (0, 0, a)) for a in np.arange(6) * pi / 3]
@prop
def grapes(): [ball(.2, (x, y, z), shine('#8a4fc0')) for z, n, r in ((1.2, 6, .4), (.92, 6, .36), (.62, 5, .27), (.36, 3, .15), (.14, 1, 0)) for x, y in [(r * math.cos(a), r * math.sin(a)) for a in np.arange(n) * 2 * pi / n + z]]; tube([(0, 0, 1.2), (.05, 0, 1.65)], .04, wood()); ball(1, (.25, 0, 1.5), clay(LEAF), (.3, .1, .2), (0, .3, 0))
@prop
def watermelon(): P = [(math.cos(a), -math.sin(a)) for a in np.linspace(0, pi, 24)]; plate(P, .3, shine('#4f9a45'), .03, (0, 0, 1.05), scale=1.02); plate(P, .33, m('#eef7d0'), .02, (0, 0, 1.05), scale=.93); plate(P, .36, shine('#ee4f55'), .02, (0, 0, 1.05), scale=.86); [ball(1, (x, -.21, z), m(DRK, rough=.2), (.035, .02, .06)) for x, z in ((-.5, .85), (-.2, .65), (.15, .82), (.45, .65), (0, .42), (.6, .92), (-.33, .93))]
@prop
def carrot(): turned([(.02, 0), (.2, .5), (.36, 1.15), (.28, 1.35), (.02, 1.36)], m('#f58a2e', rough=.5, bump=.4, scale=6)); [tube([(0, 0, 1.3), (x * .5, y, 1.65), (x, y, 1.95)], [.05, .09, .02], clay(LEAF)) for x, y in ((-.3, 0), (0, .1), (.3, 0), (.12, -.15), (-.14, -.12))]
@prop
def tomato(): turned([(.05, .06), (.5, .08), (.7, .45), (.52, .88), (.03, .82)], shine('#e2452f'), ripple=0); [ball(1, (.2 * math.cos(a), .2 * math.sin(a), .92), clay(GRN), (.22, .06, .03), (0, 0, a)) for a in np.arange(5) * 2 * pi / 5]
@prop
def bread(): ball(1, (0, 0, .45), m('#d9954a', rough=.6, bump=.4, scale=12, var=.25), (.95, .48, .42)); [ball(1, (x, -.12, .78), m('#f7dca6', bump=.4), (.07, .32, .08), (0, .2, .5)) for x in (-.45, 0, .45)]
@prop
def cheese(): plate([(-.9, 0), (.8, 0), (.8, .75), (-.9, .12)], .8, shine('#ffcb45'), .05, (0, 0, .1)); [ball(r, (x, -.43, z), m('#e8a92c'), (1, .25, 1)) for x, z, r in ((.4, .45, .15), (.0, .28, .1), (.6, .2, .08), (-.35, .25, .07))]
@prop
def egg(): turned([(.6, 0), (.55, .06), (.34, .12), (.3, .3), (.42, .5), (.5, .52)], shine('#6fb8e8')); ball(1, (0, 0, .85), m('#fdf1e0', rough=.35), (.4, .4, .54))
@prop
def pizza(): P = [(0, 0), (-.62, 1.25), (.62, 1.25)]; plate(P, .1, m('#ffc54a', rough=.5, bump=.5), .04, (0, 0, .1)); tube([(-.68, 0, 1.4), (0, 0, 1.52), (.68, 0, 1.4)], .13, m('#d08a45', bump=.5)); [cone(.15, .15, .06, (x, -.1, z), (pi / 2, 0, 0), shine('#d8463a')) for x, z in ((-.25, 1.1), (.24, .95), (0, .6))]; [ball(1, (x, -.1, z), clay(GRN), (.08, .03, .04), (0, .5, 0)) for x, z in ((.03, 1.2), (-.12, .8), (.1, .4))]
@prop
def burger(): turned([(.62, 0), (.68, .12), (.62, .24), (0, .25)], m('#dd9a50')); cone(.72, .72, .16, (0, 0, .36), m=m('#7a4630', bump=.8), bevel=.06); turned([(.8, .46), (.72, .5), (0, .5)], shine('#7cc24b'), ripple=.06, folds=11); box((1.1, 1.1, .05), (0, 0, .54), (0, 0, .78), shine('#ffcb45'), .02); cone(.66, .66, .1, (0, 0, .6), m=shine('#e2452f'), bevel=.04); ball(1, (0, 0, .66), m('#e3a055', rough=.4, coat=.3), (.72, .72, .5)); [ball(1, (.5 * math.cos(a) * k, .5 * math.sin(a) * k, .66 + .48 * math.sqrt(1 - (.5 * k / .72) ** 2)), m(CRE), (.04, .025, .02), (0, 0, a)) for k in (.4, .85, 1.15) for a in np.arange(7) * .9 + k * 3]
@prop
def cake():
    cone(.9, .9, .06, (0, 0, .03), m=shine(WHT)); cone(.74, .74, .55, (0, 0, .33), m=clay('#f7b8cc'), bevel=.05); cone(.5, .5, .45, (0, 0, .82), m=clay('#fff2dc'), bevel=.05); [ball(.09, (.72 * math.cos(a), .72 * math.sin(a), .6), clay(WHT)) for a in np.arange(18) * pi / 9]; [ball(.07, (.49 * math.cos(a), .49 * math.sin(a), 1.04), clay(PIN)) for a in np.arange(14) * pi / 7]
    [(cone(.035, .035, .3, (x, y, 1.18), m=m(c)), ball(1, (x, y, 1.42), lit('#ffc23d', 3), (.045, .045, .09))) for x, y, c in ((0, -.25, BLU), (-.24, 0, YEL), (.24, 0, GRN), (0, .22, PIN))]
@prop
def icecream(): turned([(.02, 0), (.36, 1.0)], m('#dba05a', rough=.6, bump=.9, scale=14), steps=1); [ball(r, (x, y, z), m(c, rough=.5, bump=.3)) for x, y, z, r, c in ((-.2, 0, 1.15, .33, '#f7a8c4'), (.2, 0, 1.15, .33, '#a9dff0'), (0, -.02, 1.52, .33, '#fff0cc'))]; ball(.1, (0, -.05, 1.9), shine(RED))
@prop
def cookie(): cone(.75, .75, .2, (0, 0, .78), (pi / 2, 0, 0), m('#d9a05a', bump=.6, scale=8), bevel=.09); [ball(r, (x, -.12, .78 + z), m('#5e3823', rough=.3), (1, .5, 1)) for x, z, r in ((-.35, .25, .1), (.1, .42, .08), (.4, .1, .1), (-.1, -.05, .11), (.2, -.38, .09), (-.42, -.25, .08))]
@prop
def milk(): turned([(.4, 0), (.42, .1), (.42, 1.0), (.2, 1.35), (.2, 1.6), (.25, 1.65)], glass('#ffffff', .5)); cone(.37, .37, .95, (0, 0, .55), m=m(WHT, rough=.3)); cone(.24, .24, .1, (0, 0, 1.68), m=shine(BLU))
@prop
def juice(): cone(.32, .42, .9, (0, 0, .5), m=m('#ffa13a', rough=.15, coat=1)); turned([(.36, 0), (.36, .06), (.48, 1.15)], glass(), steps=1); tube([(.05, 0, .5), (.25, 0, 1.6), (.5, 0, 1.68)], .04, shine(RED)); cone(.25, .25, .06, (-.42, -.1, 1.12), (pi / 2, 0, .3), shine('#ffc94a'))
@prop
def soup(): turned([(.32, 0), (.36, .1), (.75, .5), (.82, .72)], shine('#4f9be0'), thick=.05); cone(.74, .74, .04, (0, 0, .62), m=shine('#ee8a3c')); [ball(.09, (x, y, .66), clay(c)) for x, y, c in ((-.3, -.2, GRN), (.2, -.3, YEL), (.1, .1, GRN), (-.1, -.45, RED))]; [tube([(x, 0, .8), (x + .1, 0, 1.05), (x - .05, 0, 1.3), (x + .05, 0, 1.5)], [.03, .05, .04, .005], m(WHT, alpha=.5)) for x in (-.25, .2)]
@prop
def chocolate(): box((1.0, .16, 1.4), (0, 0, .8), m=m('#6a3f28', rough=.3, coat=.4), bevel=.04); [box((.4, .1, .36), (x, -.1, z), m=m('#7a4a30', rough=.25, coat=.5), bevel=.05) for x in (-.23, .23) for z in (1.28, .88)]; box((1.08, .24, .7), (0, 0, .4), m=shine('#8a5fd6'), bevel=.03); box((1.09, .25, .09), (0, 0, .68), m=gold(), bevel=.01)
@prop
def teapot(): turned([(.35, 0), (.62, .3), (.6, .7), (.3, .98), (.02, 1.0)], shine('#f7efe2')); ball(.09, (0, 0, 1.1), gold()); tube([(-.5, 0, .4), (-.85, 0, .6), (-.95, 0, 1.0)], [.15, .1, .07], shine('#f7efe2')); tube([(.5, 0, .82), (.95, 0, .85), (.9, 0, .4), (.55, 0, .3)], .06, gold()); [ball(.11, (x, -.58, z), shine(c), (1, .3, 1)) for x, z, c in ((0, .5, PIN), (-.24, .62, BLU), (.24, .62, BLU))]
# ── school ──
def openbook(c=PUR, z=0): [(box((.86, 1.1, .1), (s * .43, 0, z + .16), (0, s * -.18, 0), shine(c), .03), box((.78, 1.0, .14), (s * .4, -.02, z + .27), (0, s * -.2, 0), m(CRE, bump=.05), .05), [box((.52, .03, .012), (s * .41, -.32 + i * .17, z + .35 + 0), (0, s * -.2, 0), m('#c9b89a'), .004) for i in range(5)]) for s in (-1, 1)]
@prop
def book(): openbook(); tube([(.12, -.1, .4), (.12, -.62, .3), (.13, -.68, .02)], [.03, .04, .03], m(RED), flat=.3)
@prop
def books(): [(box((1.3 - i * .08, .9, .24), (x, 0, .14 + i * .27), (0, 0, r), shine(c), .05), box((1.24 - i * .08, .86, .17), (x + .04, -.05, .14 + i * .27), (0, 0, r), m(CRE), .02)) for i, (x, r, c) in enumerate(((0, .05, BLU), (.05, -.12, ORA), (-.04, .1, TEA), (.02, -.06, RED)))]
@prop
def pencil(): L = Vector((.45, 0, .9)).normalized(); a = math.atan2(.45, .9); q = lambda t: tuple(Vector((-.4, 0, .05)) + L * t); cone(.17, .17, 1.4, q(1.05), (0, a, 0), shine(YEL), 6, .02); cone(.02, .17, .36, q(.18), (0, a, 0), m('#f0cfa0'), 24, 0); cone(.005, .07, .13, q(.06), (0, a, 0), m(DRK)); cone(.175, .175, .14, q(1.8), (0, a, 0), m(GRY, metal=.8, rough=.3)); cone(.17, .17, .22, q(1.96), (0, a, 0), clay(PIN), bevel=.06)
@prop
def ruler(): box((.4, .08, 1.9), (0, 0, 1.0), (0, .3, 0), shine('#ffd98a'), .03); [box((.12 + .08 * (i % 5 == 0), .02, .02), (-.1 + .04 * (i % 5 == 0) + (i - 8) * .034, -.05, 1.03 + (i - 8) * .108), (0, .3, 0), m(BRN), .003) for i in range(17)]
@prop
def bag(): ball(1, (0, 0, .75), clay(BLU), (.62, .42, .74)); box((.8, .3, .55), (0, -.3, .45), m=clay('#5f97ea'), bevel=.12); plate(round_star(.16, .09), .04, shine(YEL), .03, (0, -.48, .45)); tube([(-.18, 0, 1.4), (-.14, 0, 1.68), (.14, 0, 1.68), (.18, 0, 1.4)], .05, m(DRK)); tube([(-.45, -.3, .95), (0, -.44, 1.05), (.45, -.3, .95)], .025, gold())
@prop
def globe(): ball(.62, (0, 0, 1.15), shine('#4fa4e0')); [ball(1, (x, y, z), clay('#7cc24b'), s, r) for x, y, z, s, r in ((-.25, -.48, 1.4, (.22, .13, .17), (0, .3, 0)), (-.12, -.53, 1.0, (.13, .1, .22), (0, .2, 0)), (.33, -.44, 1.25, (.19, .12, .27), (0, -.2, .5)), (.1, -.38, 1.62, (.2, .14, .09), (0, 0, 0)))]; tube([(.1, 0, 1.92), (.72, 0, 1.6), (.78, 0, .85), (.1, 0, .42)], .05, gold()); turned([(.45, 0), (.4, .1), (.1, .18), (.07, .42)], wood())
@prop
def board(): box((2.0, .08, 1.15), (0, 0, 1.35), m=m('#2f6a58', rough=.8, bump=.1), bevel=.01); [box(s, p, m=wood(), bevel=.03) for s, p in (((2.2, .14, .12), (0, 0, 1.96)), ((2.2, .2, .12), (0, -.03, .74)), ((.12, .14, 1.3), (-1.04, 0, 1.35)), ((.12, .14, 1.3), (1.04, 0, 1.35)))]; [tube([(s * .7, .05, .75), (s * .95, .1, 0)], .05, wood()) for s in (-1, 1)]; tube([(-.7, -.06, 1.2), (-.4, -.06, 1.6), (-.1, -.06, 1.25), (.2, -.06, 1.6), (.4, -.06, 1.35)], .022, m(WHT)); plate(round_star(.2, .11), .02, m('#ffe28a'), .01, (.7, -.05, 1.5))
@prop
def paints(): plate([(p.x, p.y) for p in curve([(-.9, .1, 0), (-.5, .62, 0), (.4, .65, 0), (.92, .2, 0), (.5, -.1, 0), (.55, -.5, 0), (-.3, -.55, 0)], 8, True)], .08, wood('#d9a868'), .03, (0, 0, .75), (1.25, 0, 0)); [ball(1, (x, -.12 + z * .3, .75 + z), shine(c), (.15, .07, .12)) for x, z, c in ((-.55, .12, RED), (-.3, .38, ORA), (.05, .45, YEL), (.4, .38, GRN), (.62, .14, BLU), (-.45, -.2, PUR))]; tube([(.1, -.4, .3), (.7, -.35, 1.7)], [.035, .05, .03], wood(DWO)); ball(1, (.77, -.35, 1.85), shine(BLU), (.07, .07, .16), (0, .4, 0))
@prop
def blocks(): [(box((.62, .62, .62), (x, 0, z), (0, 0, r), shine(c), .07), plate(round_star(.18, .1) if k == 0 else [(.16 * math.cos(a), .16 * math.sin(a)) for a in np.linspace(0, 2 * pi, 24)[:-1]] if k == 1 else [(-.16, -.14), (.16, -.14), (0, .18)], .03, m(WHT), .02, (x + .33 * math.sin(r), -.33 * math.cos(r), z), (pi / 2, 0, r))) for x, z, r, c, k in ((-.36, .31, .12, RED, 0), (.36, .31, -.1, BLU, 1), (.02, .94, .06, YEL, 2))]
@prop
def clock(): cone(.72, .72, .2, (0, 0, .95), (pi / 2, 0, 0), shine(RED), bevel=.07); cone(.6, .6, .05, (0, -.1, .95), (pi / 2, 0, 0), m(WHT, rough=.3)); [ball(.045, (.48 * math.cos(a), -.14, .95 + .48 * math.sin(a)), m(DRK)) for a in np.arange(12) * pi / 6]; tube([(0, -.15, .95), (0, -.15, 1.32)], .03, m(DRK)); tube([(0, -.15, .95), (.24, -.15, .85)], .035, m(DRK)); [(ball(.25, (s * .42, 0, 1.68), gold(), (1, .8, .75), (0, s * .5, 0)), tube([(s * .4, 0, .4), (s * .55, 0, .02)], .06, gold())) for s in (-1, 1)]
@prop
def calendar(): box((1.3, .14, 1.3), (0, 0, .75), (-.12, 0, 0), m(WHT), .04); box((1.32, .16, .34), (0, .05, 1.26), (-.12, 0, 0), shine(RED), .04); [box((.17, .03, .15), (-.44 + i * .22, -.12 + j * .02, .3 + j * .23), (-.12, 0, 0), clay('#ffcb45' if (i, j) == (3, 1) else '#cfe0f2'), .02) for i in range(5) for j in range(4)]; [ring(.09, .025, (x, .03, 1.45), (0, pi / 2, 0), m(GRY, metal=.8, rough=.3)) for x in (-.4, 0, .4)]
@prop
def magnifier(): ring(.55, .09, (0, 0, 1.3), (pi / 2, 0, 0), gold()); cone(.52, .52, .04, (0, 0, 1.3), (pi / 2, 0, 0), glass('#bfe8ff', .4)); tube([(.36, 0, .86), (.75, 0, .1)], [.08, .12, .1], shine(RED))
@prop
def microscope(): box((.9, .7, .14), (0, 0, .08), m=shine(DRK), bevel=.05); tube([(.3, .1, .1), (.5, .1, .8), (.15, .1, 1.35)], .11, shine(BLU)); cone(.13, .17, .95, (-.05, 0, 1.25), (0, -.35, 0), shine(WHT)); cone(.12, .12, .16, (.17, 0, 1.78), (0, .35 - .7, 0), shine(DRK)); box((.6, .5, .07), (-.12, 0, .5), m=shine(GRY)); cone(.07, .1, .25, (-.22, 0, .72), (0, -.35, 0), m(GRY, metal=.8, rough=.3))
@prop
def quill(): openbook(TEA); tube([(.2, -.35, .42), (.45, -.2, 1.0), (.85, 0, 1.9)], [.02, .03, .01], m(WHT)); tube([(.36, -.25, .85), (.6, -.12, 1.3), (.95, .02, 2.0)], [.05, .19, .02], clay('#8fc4ff'), flat=.2)
@prop
def scroll(): box((1.1, .05, 1.35), (0, 0, .95), m=m('#f3dfb4', bump=.3), bevel=.02); [(cone(.13, .13, 1.2, (0, -.03, z), (0, pi / 2, 0), m('#e8cb92', bump=.3)), [ball(.12, (s * .72, -.03, z), wood()) for s in (-1, 1)]) for z in (.25, 1.65)]; [box((w, .02, .04), (x, -.04, z), m=m('#b08a58'), bevel=.01) for w, x, z in ((.7, 0, 1.35), (.8, 0, 1.15), (.6, -.1, .95), (.75, 0, .75))]; ball(.1, (.33, -.06, .52), shine(RED), (1, .4, 1))
@prop
def letters(): box((1.4, .1, .95), (0, 0, .65), (0, .08, 0), m('#fff4de'), .04); tube([(-.66, -.07, 1.12), (0, -.09, .6), (.68, -.07, 1.02)], .022, m('#d9b98a')); ball(.14, (0, -.1, .62), shine(RED), (1, .4, 1))
# ── on the move ──
def wheel(x, y, z, r, c=DRK, h=GRY): cone(r, r, .18, (x, y, z), (pi / 2, 0, 0), m(c, rough=.7), bevel=.06); cone(r * .5, r * .5, .2, (x, y, z), (pi / 2, 0, 0), shine(h), bevel=.03)
@prop
def car(): box((2.0, .9, .5), (0, 0, .55), m=shine(RED), bevel=.2); box((1.1, .8, .5), (.08, 0, .98), m=shine(RED), bevel=.2); [box((.42, .84, .3), (x, 0, 1.0), m=m('#bfe6ff', rough=.1, coat=1), bevel=.08) for x in (-.18, .34)]; [wheel(x, y, .3, .28) for x in (-.6, .6) for y in (-.42, .42)]; [ball(.1, (-.98, y, .6), lit('#fff0b0', 1.2)) for y in (-.28, .28)]
@prop
def bus(): box((2.3, .95, 1.1), (0, 0, .85), m=shine('#ffb52e'), bevel=.15); [box((.36, .98, .36), (x, 0, 1.08), m=m('#bfe6ff', rough=.1, coat=1), bevel=.05) for x in (-.85, -.4, .05, .5)]; box((.34, .98, .8), (.94, 0, .8), m=m('#bfe6ff', rough=.1, coat=1), bevel=.05); box((2.32, .97, .09), (0, 0, .7), m=m(DRK), bevel=.02); [wheel(x, y, .3, .28) for x in (-.7, .65) for y in (-.44, .44)]
@prop
def train(): cone(.38, .38, 1.2, (-.3, 0, .85), (0, pi / 2, 0), shine(BLU), bevel=.06); box((.7, .9, 1.15), (.62, 0, .95), m=shine(RED), bevel=.08); box((.85, 1.02, .12), (.62, 0, 1.56), m=shine(DRK), bevel=.05); box((.36, .94, .4), (.62, 0, 1.15), m=m('#ffe9a8', emit=.5), bevel=.05); cone(.12, .2, .45, (-.6, 0, 1.35), m=shine(DRK)); ring(.38, .04, (-.3, 0, .85), (0, pi / 2, 0), gold()); ball(.14, (-.95, 0, .9), lit('#ffeaa0', 1.4)); box((2.0, .8, .16), (0, 0, .38), m=shine(DRK), bevel=.05); [wheel(x, y, .24, .24, RED, GOL) for x in (-.6, -.05, .65) for y in (-.42, .42)]; [ball(r, (x, 0, z), m(WHT, alpha=.85)) for x, z, r in ((-.55, 1.78, .17), (-.4, 2.05, .22), (-.12, 2.3, .16))]
@prop
def plane(): tube([(-1.1, 0, .9), (-.5, 0, .95), (.4, 0, .98), (1.1, 0, 1.2)], [.1, .33, .28, .06], shine(WHT)); [tube([(-.1, s * .2, .9), (.25, s * 1.3, .95)], [.3, .16], shine(BLU), flat=.16) for s in (-1, 1)]; plate([(0, 0), (.4, 0), (.45, .5), (.25, .5)], .05, shine(RED), .03, (.65, 0, 1.15)); [ball(.06, (x, -.31, 1.05), m('#5aa9e6', rough=.1, coat=1)) for x in (-.5, -.28, -.06, .16)]; ball(1, (-.86, -.05, 1.05), m('#5aa9e6', rough=.1, coat=1), (.16, .18, .1))
@prop
def boat(): tube([(-1.0, 0, .55), (-.5, 0, .28), (.5, 0, .28), (1.0, 0, .55)], [.03, .33, .33, .06], shine(RED), flat=1.1); box((1.5, .6, .08), (0, 0, .52), m=wood(), bevel=.04); tube([(0, 0, .5), (0, 0, 2.2)], .05, wood(DWO)); plate([(.08, .1), (.85, .15), (.08, 1.5)], .03, m(WHT), .02, (0, 0, .6)); plate([(-.08, .2), (-.65, .2), (-.08, 1.25)], .03, m('#ffd98a'), .02, (0, 0, .6)); plate([(0, 0), (.35, .1), (0, .2)], .02, m(RED), .01, (0, 0, 2.1))
@prop
def bicycle(): [(ring(.46, .05, (x, 0, .5), (pi / 2, 0, 0), m(DRK)), [tube([(x, 0, .5), (x + .44 * math.cos(a), 0, .5 + .44 * math.sin(a))], .01, m(GRY)) for a in np.arange(8) * pi / 4]) for x in (-.68, .68)]; T = shine(TEA); [tube(p, .05, T) for p in ([(-.68, 0, .5), (-.45, 0, 1.2)], [(-.5, 0, 1.05), (.25, 0, 1.0)], [(-.5, 0, 1.0), (.02, 0, .45)], [(.25, 0, 1.05), (.02, 0, .45)], [(.02, 0, .45), (.68, 0, .5)], [(.25, 0, 1.0), (.68, 0, .5)])]; tube([(.22, 0, 1.0), (.2, 0, 1.2)], .04, m(GRY)); ball(1, (.2, 0, 1.26), clay(BRN), (.24, .12, .07)); tube([(-.45, -.3, 1.28), (-.45, 0, 1.22), (-.45, .3, 1.28)], .045, m(DRK))
@prop
def rocket(): turned([(.32, .35), (.5, .8), (.46, 1.5), (.2, 2.1), (.01, 2.35)], shine(WHT)); turned([(.36, 1.72), (.2, 2.1), (.01, 2.36)], shine(RED), at=(0, 0, .01)); [plate([(0, 0), (.42, -.42), (.42, .05), (.05, .55)], .07, shine(RED), .03, (.42 * math.cos(a), .42 * math.sin(a), .55), (pi / 2, 0, a)) for a in (0, pi, -pi / 2)]; ring(.2, .05, (0, -.46, 1.35), (pi / 2 - .05, 0, 0), gold()); ball(.19, (0, -.4, 1.35), m('#5aa9e6', rough=.1, coat=1), (1, .5, 1)); [ball(1, (x, 0, z), lit(c, 2.4), (r, r, r * 1.8)) for x, z, r, c in ((0, .1, .2, '#ff8a2a'), (0, .18, .12, '#ffe066'))]
@prop
def balloon(): C_ = (RED, YEL); [tube([(0, 0, 2.5), (.62 * math.cos(a), .62 * math.sin(a), 2.15), (.76 * math.cos(a), .76 * math.sin(a), 1.6), (.3 * math.cos(a), .3 * math.sin(a), .95)], [.06, .27, .33, .1], shine(C_[i % 2])) for i, a in enumerate(np.arange(12) * pi / 6)]; ball(.62, (0, 0, 1.65), shine(RED)); box((.42, .42, .32), (0, 0, .3), m=wood('#c98a4b'), bevel=.05); [tube([(s * .2, t * .2, .4), (s * .24, t * .24, .95)], .015, wood(DWO)) for s in (-1, 1) for t in (-1, 1)]
@prop
def helicopter(): ball(1, (-.25, 0, .85), shine(ORA), (.65, .5, .5)); ball(1, (-.5, -.05, .95), m('#bfe6ff', rough=.08, coat=1), (.43, .46, .36)); tube([(.2, 0, .95), (1.2, 0, 1.15)], [.2, .06], shine(ORA)); plate([(0, -.2), (.2, .3), (.05, .3), (-.15, -.1)], .05, shine(DRK), .02, (1.2, 0, 1.2)); tube([(-.2, 0, 1.3), (-.2, 0, 1.55)], .05, m(DRK)); [box((2.2, .13, .04), (-.2, 0, 1.56), (0, 0, a), m(GRY), .02) for a in (.35, 1.9)]; [(tube([(-.8, y, .12), (.35, y, .12)], .04, m(DRK)), [tube([(x, y, .12), (x, y * .7, .5)], .03, m(DRK)) for x in (-.5, .1)]) for y in (-.35, .35)]
@prop
def truck(): box((1.5, .95, .9), (.35, 0, .95), m=shine(RED), bevel=.06); box((.65, .9, .75), (-.8, 0, .8), m=shine(RED), bevel=.12); box((.4, .94, .32), (-.88, 0, .98), m=m('#bfe6ff', rough=.1, coat=1), bevel=.05); [tube([(-.3, y, 1.5), (1.15, y, 1.72)], .035, m(GRY, metal=.6)) for y in (-.3, 0)]; [tube([(-.1 + i * .25, -.3, 1.53 + i * .037), (-.1 + i * .25, 0, 1.53 + i * .037)], .025, m(GRY)) for i in range(5)]; [wheel(x, y, .3, .28) for x in (-.75, .2, .85) for y in (-.44, .44)]; ball(.1, (-.8, 0, 1.24), lit('#5ab8ff', 2)); box((1.52, .97, .1), (.35, 0, .8), m=shine(YEL), bevel=.02)
@prop
def submarine(): ball(1, (0, 0, .75), shine(YEL), (1.0, .5, .5)); box((.45, .4, .4), (.05, 0, 1.28), m=shine(YEL), bevel=.12); tube([(.1, 0, 1.4), (.1, 0, 1.85), (-.15, 0, 1.88)], .05, shine(RED)); [(ring(.15, .04, (x, -.47 + abs(x) * .16, .8), (pi / 2, 0, 0), gold()), ball(.13, (x, -.44 + abs(x) * .16, .8), m('#7cc6f0', rough=.05, coat=1), (1, .5, 1))) for x in (-.5, 0, .5)]; [ball(1, (1.02, 0, .75), shine(RED), (.04, .1, .3), (a, 0, 0)) for a in (0, pi / 2)]
# ── home and things ──
@prop
def house(): box((1.4, 1.1, 1.0), (0, 0, .5), m=clay('#fbe6c4'), bevel=.03); plate([(-.95, 0), (.95, 0), (0, .85)], 1.3, clay('#d8593f'), .04, (0, 0, 1.0)); box((.36, .06, .62), (0, -.56, .32), m=shine(BLU), bevel=.03); ball(.03, (.1, -.61, .32), gold()); [(box((.3, .05, .3), (x, -.56, .6), m=lit('#ffe6a0', .7), bevel=.02), box((.38, .08, .05), (x, -.58, .43), m=m(WHT))) for x in (-.44, .44)]; box((.2, .2, .5), (.5, .1, 1.6), m=clay('#b5654a')); ball(.14, (0, -.66, 1.3), lit('#ffe6a0', .7), (1, .2, 1))
@prop
def bed(): box((1.2, 1.9, .3), (0, 0, .35), m=wood(), bevel=.05); box((1.1, 1.8, .22), (0, 0, .58), m=m(WHT), bevel=.1); box((1.2, 1.2, .2), (0, -.35, .68), m=clay('#7a9cf0'), bevel=.09); box((.75, .4, .2), (0, .62, .78), m=m('#fff4e2'), bevel=.1); box((1.3, .12, 1.1), (0, .98, .55), m=wood(), bevel=.06); [plate(round_star(.13, .07), .02, m('#ffe28a'), .01, (x, y, .785), (0, 0, 0)) for x, y in ((-.3, -.1), (.25, -.35), (-.15, -.7))]
@prop
def chair(): W = wood('#c98a4b'); box((.85, .8, .12), (0, 0, .75), m=clay(TEA), bevel=.05); [cone(.05, .06, .72, (x, y, .36), m=W) for x in (-.34, .34) for y in (-.32, .32)]; [tube([(x, .34, .75), (x, .42, 1.65)], .055, W) for x in (-.34, .34)]; [box((.7, .07, .16), (0, .4, z), m=W, bevel=.03) for z in (1.15, 1.5)]
@prop
def lamp(): turned([(.38, 0), (.36, .08), (.08, .14), (.06, .95)], gold()); turned([(.62, .85), (.32, 1.5)], m('#ffdf9a', emit=.9), steps=1); ball(.05, (0, 0, 1.55), gold())
@prop
def door(): plate([(p.x, p.y) for p in curve([(-.55, 0, 0), (-.55, 1.3, 0), (0, 1.95, 0), (.55, 1.3, 0), (.55, 0, 0)], 6)], .1, wood('#a9683a'), .03); tube([(-.62, -.02, 0), (-.62, -.02, 1.3), (0, -.02, 2.05), (.62, -.02, 1.3), (.62, -.02, 0)], .09, clay('#c9bfd0')); [tube([(x, -.09, .05), (x, -.09, 1.55 - abs(x))], .012, m(DWO)) for x in (-.27, 0, .27)]; ring(.08, .025, (.33, -.13, .85), (pi / 2, 0, 0), gold()); [box((.5, .03, .07), (-.28, -.09, z), m=m(DRK, metal=.5), bevel=.02) for z in (.4, 1.3)]
@prop
def key(): ring(.34, .09, (0, 0, 1.55), (pi / 2, 0, 0), gold()); tube([(0, 0, 1.22), (0, 0, .15)], .08, gold()); [box((w, .12, .12), (w / 2, 0, z), m=gold(), bevel=.03) for w, z in ((.38, .2), (.28, .45))]; plate(round_star(.13, .07), .05, shine(PIN), .03, (0, 0, 1.55))
@prop
def computer(): box((1.5, .1, 1.0), (0, 0, 1.0), m=shine(DRK), bevel=.05); box((1.36, .06, .85), (0, -.04, 1.0), m=m('#7cc6f0', emit=.4, bump=0), bevel=.02); plate(round_star(.24, .13), .02, lit('#ffe28a', .8), .01, (0, -.09, 1.0)); cone(.1, .14, .35, (0, 0, .4), m=shine(GRY)); box((.7, .45, .06), (0, 0, .2), m=shine(GRY)); box((1.2, .4, .07), (0, -.6, .06), m=shine(WHT), bevel=.03); [box((.09, .07, .03), (-.5 + i * .11, -.72 + j * .11, .11), m=m(GRY), bevel=.01) for i in range(10) for j in range(3)]
@prop
def phone(): box((.72, .1, 1.35), (0, 0, .75), (0, .1, 0), shine(DRK), .08); box((.62, .06, 1.12), (0, -.04, .77), (0, .1, 0), m('#8fd0f8', emit=.35, bump=0), .04); [box((.15, .03, .15), (-.18 + i * .19 + j * .02, -.09, .5 + j * .22), (0, .1, 0), shine((RED, YEL, GRN, BLU, PUR, PIN)[(i + j * 2) % 6]), .03) for i in range(3) for j in range(3)]
@prop
def camera_(): box((1.4, .5, .85), (0, 0, .55), m=shine(DRK), bevel=.1); box((1.42, .52, .34), (0, 0, .5), m=clay(BRN), bevel=.03); cone(.33, .36, .4, (0, -.4, .55), (pi / 2, 0, 0), m(GRY, metal=.7, rough=.3)); ball(.27, (0, -.55, .55), m('#3f7ad8', rough=.03, coat=1), (1, .4, 1)); box((.45, .4, .2), (0, 0, 1.06), m=shine(DRK), bevel=.06); cone(.09, .09, .1, (.5, 0, 1.03), m=shine(RED)); box((.22, .04, .14), (-.48, -.27, .85), m=lit('#fff4c8', .8))
@prop
def umbrella(): [tube([(0, 0, 1.95), (.5 * math.cos(a), .5 * math.sin(a), 1.78), (.95 * math.cos(a), .95 * math.sin(a), 1.25)], [.05, .22, .3], shine((RED, WHT)[i % 2]), flat=.12, side=(-math.sin(a), math.cos(a), 0)) for i, a in enumerate(np.arange(10) * pi / 5)]; tube([(0, 0, 2.1), (0, 0, .25), (.12, 0, .08), (.28, 0, .2)], .04, wood(DWO))
@prop
def tshirt(): plate([(-.35, 1.5), (-.9, 1.25), (-.75, .85), (-.48, 1.0), (-.48, .1), (.48, .1), (.48, 1.0), (.75, .85), (.9, 1.25), (.35, 1.5), (.15, 1.38), (-.15, 1.38)], .16, clay(BLU), .07); plate(round_star(.24, .13), .03, m(YEL), .02, (0, -.16, .75))
@prop
def shoes(): [(ball(1, (x, -.15, .28), clay(c), (.26, .5, .24)), box((.44, .95, .1), (x, -.15, .07), m=m(WHT), bevel=.05), cone(.21, .23, .35, (x, .15, .48), m=clay(c), bevel=.05), [tube([(x - .13, -.3 + i * .13, .47 + i * .05), (x + .13, -.3 + i * .13, .47 + i * .05)], .025, m(WHT)) for i in range(3)]) for x, c in ((-.32, RED), (.32, RED))]
@prop
def hat(): turned([(.95, 0), (.9, .05), (.5, .1), (.46, .55), (.38, .72), (.02, .7)], m('#f0cf86', bump=.7, scale=30)); ring(.49, .06, (0, 0, .2), m=clay(RED))
@prop
def gift(): box((1.0, 1.0, .8), (0, 0, .42), m=shine(PUR), bevel=.05); box((1.1, 1.1, .2), (0, 0, .9), m=shine('#9f78e4'), bevel=.05); [box(s, p, m=shine(YEL), bevel=.02) for s, p in (((.2, 1.03, .82), (0, 0, .42)), ((1.03, .2, .82), (0, 0, .42)), ((.2, 1.12, .22), (0, 0, .9)), ((1.12, .2, .22), (0, 0, .9)))]; [ring(.2, .065, (s * .2, 0, 1.18), (pi / 2, s * .5, 0), shine(YEL), (1.2, .8, 1)) for s in (-1, 1)]; ball(.1, (0, 0, 1.08), shine(YEL))
@prop
def robot(): box((.8, .6, .75), (0, 0, .75), m=shine('#8fb4dc'), bevel=.1); box((.7, .55, .55), (0, 0, 1.45), m=shine('#b8cfe8'), bevel=.12); [ball(.1, (s * .17, -.28, 1.5), lit('#7ff0ff', 1.6), (1, .5, 1)) for s in (-1, 1)]; box((.3, .03, .06), (0, -.29, 1.28), m=m(DRK)); tube([(0, 0, 1.7), (0, 0, 1.95)], .025, m(GRY)); ball(.08, (0, 0, 2.0), lit(RED, .8)); [(tube([(s * .42, 0, 1.0), (s * .66, -.05, .8), (s * .62, -.25, .55)], .08, m(GRY, metal=.6)), ball(.12, (s * .62, -.28, .5), shine(RED)), cone(.13, .16, .4, (s * .2, 0, .2), m=shine(DRK), bevel=.04)) for s in (-1, 1)]; [ball(.05, (x, -.31, .85), shine(c)) for x, c in ((-.18, RED), (0, YEL), (.18, GRN))]
@prop
def teddy(): F = fur('#c98a4b'); ball(1, (0, 0, .55), F, (.46, .4, .5)); ball(.42, (0, -.05, 1.25), F); ball(1, (0, -.38, 1.15), fur(CRE), (.2, .14, .16)); ball(.05, (0, -.52, 1.2), m(DRK)); eyes(.15, -.42, 1.34, .05); [(ball(.15, (s * .3, 0, 1.58), F, (1, .6, 1)), ball(1, (s * .45, -.15, .7), F, (.14, .16, .3), (0, s * -.6, 0)), ball(1, (s * .3, -.4, .2), F, (.19, .28, .19)), ball(.1, (s * .3, -.66, .2), fur(CRE), (1, .3, 1))) for s in (-1, 1)]; ball(1, (0, -.24, .55), fur(CRE), (.3, .22, .33)); [ball(1, (s * .13, -.4, .92), shine(RED), (.13, .06, .09), (0, s * .3, 0)) for s in (-1, 1)]
@prop
def football(): ball(.6, (0, 0, .6), shine(WHT)); [plate([(.19 * math.cos(a), .19 * math.sin(a)) for a in np.arange(5) * 2 * pi / 5 + .3], .02, m(DRK, rough=.3), .02, tuple(Vector((0, 0, .6)) + d * .59), d.to_track_quat('Z', 'Y').to_euler()) for d in [Vector(v).normalized() for v in ((0, -1, .1), (.8, -.6, .5), (-.8, -.6, .5), (.55, -.6, -.75), (-.55, -.6, -.75), (0, -.45, 1))]]
@prop
def basketball(): ball(.6, (0, 0, .6), m('#ee7d2c', rough=.6, bump=.7, scale=50)); [ring(.601, .014, (0, 0, .6), r, m(DRK)) for r in ((pi / 2, 0, 0), (0, 0, 0), (0, pi / 2, 0.2))]
@prop
def kite(): plate([(0, 1.0), (.62, .3), (0, -.8), (-.62, .3)], .05, shine(RED), .03, (0, 0, 1.3), (pi / 2, .25, 0)); plate([(0, .93), (.55, .3), (0, .3)], .05, shine(YEL), .02, (0, -.06, 1.3), (pi / 2, .25, 0)); plate([(0, -.72), (-.55, .3), (0, .3)], .05, shine(BLU), .02, (0, -.06, 1.3), (pi / 2, .25, 0)); tube([(-.2, 0, .52), (.1, 0, .3), (-.15, 0, .1), (.1, 0, -.15)], .015, m(DRK)); [plate([(0, 0), (.13, .09), (.13, -.09), (0, 0), (-.13, .09), (-.13, -.09)], .02, shine(c), .015, p) for p, c in (((.06, 0, .32), PUR), ((-.12, 0, .1), ORA), ((.08, 0, -.12), GRN))]
@prop
def drum(): cone(.65, .65, .7, (0, 0, .45), m=shine(RED), bevel=.03); [ring(.66, .06, (0, 0, z), m=gold()) for z in (.12, .78)]; cone(.62, .62, .06, (0, 0, .8), m=m('#fff4dc')); [tube([(.66 * math.cos(a), .66 * math.sin(a), .75), (.66 * math.cos(a + .26), .66 * math.sin(a + .26), .15), (.66 * math.cos(a + .52), .66 * math.sin(a + .52), .75)], .02, m(WHT), steps=2) for a in np.arange(12) * pi / 6]; [(tube([(s * .5, -.3, 1.4), (s * .1, -.1, .88)], .04, wood()), ball(.08, (s * .1, -.1, .9), wood())) for s in (-1, 1)]
@prop
def guitar(): fuse([ball(1, (0, 0, .5), None, (.52, .18, .48)), ball(1, (0, 0, 1.05), None, (.38, .17, .36))], .03, 6, wood('#d98a3c')); cone(.15, .15, .04, (0, -.17, .85), (pi / 2, 0, 0), m(DRK)); box((.13, .09, 1.1), (0, -.12, 1.65), m=wood(DWO), bevel=.02); box((.22, .1, .3), (0, -.1, 2.3), m=wood(DWO), bevel=.04); [tube([(x, -.2, .42), (x, -.19, 2.3)], .006, m(WHT, metal=.5)) for x in (-.045, -.015, .015, .045)]; box((.3, .07, .06), (0, -.19, .42), m=wood(DWO))
@prop
def piano(): box((1.8, .6, 1.2), (0, .15, .65), m=shine('#5b4a86'), bevel=.05); box((1.8, .45, .1), (0, -.3, .72), m=shine('#5b4a86'), bevel=.03); box((1.6, .34, .07), (0, -.32, .79), m=m(WHT, rough=.2), bevel=.01); [box((.06, .2, .07), (-.68 + i * .115, -.25, .84), m=m(DRK, rough=.2), bevel=.01) for i in range(13) if i % 7 not in (2, 6)]; box((1.9, .7, .08), (0, .15, 1.28), m=shine('#6d5a9c')); box((.6, .04, .4), (0, -.1, 1.52), (-.2, 0, 0), m(CRE)); [box((.1, .1, .65), (s * .8, -.4, .34), m=shine('#5b4a86')) for s in (-1, 1)]
@prop
def notes(): [(ball(1, (x, 0, z), shine(c), (.2, .15, .15), (0, -.4, 0)), tube([(x + .17, 0, z + .05), (x + .17, 0, z + .85)], .035, shine(c))) for x, z, c in ((-.45, .3, BLU), (.25, .45, BLU), (.75, 1.1, PIN))]; box((.74, .1, .14), (.07, 0, 1.23), (0, -.21, 0), shine(BLU), .03); tube([(.92, 0, 1.93), (1.15, 0, 1.75), (1.1, 0, 1.55)], [.05, .06, .01], shine(PIN))
@prop
def medkit(): box((1.3, .5, .9), (0, 0, .5), m=shine(WHT), bevel=.1); [box(s, (0, -.27, .5), m=shine(RED), bevel=.03) for s in ((.5, .05, .17), (.17, .05, .5))]; tube([(-.25, 0, .95), (-.22, 0, 1.2), (.22, 0, 1.2), (.25, 0, .95)], .05, shine(RED))
@prop
def tools_(): box((1.4, .6, .55), (0, 0, .3), m=shine(RED), bevel=.06); tube([(-.6, 0, .55), (-.5, 0, 1.05), (.5, 0, 1.05), (.6, 0, .55)], .05, m(GRY, metal=.7, rough=.3)); tube([(-.3, -.1, .4), (-.45, -.1, 1.5)], .05, wood()); box((.55, .16, .18), (-.47, -.1, 1.52), (0, -.1, 0), m(GRY, metal=.7, rough=.3), .04); tube([(.3, -.05, .4), (.5, -.05, 1.35)], .07, shine(YEL)); ring(.15, .06, (.53, -.05, 1.5), (pi / 2, 0, 0), m(GRY, metal=.7, rough=.3))
# ── nature and sky ──
@prop
def tree_(): tree(0, 0, 1.0, ('#6fb845', '#86cb52', '#5aa53f'))
@prop
def pine(): tree(0, 0, 1.0, ('#3f8f6a', '#4fa07a', '#5fb08a'), kind='pine')
@prop
def flower(): tube([(0, 0, 0), (.05, 0, .6), (0, 0, 1.2)], .05, clay(GRN)); [ball(1, (.34 * math.cos(a), -.03, 1.35 + .34 * math.sin(a)), clay(PIN), (.25, .09, .17), (0, -a, 0)) for a in np.arange(7) * 2 * pi / 7]; ball(.2, (0, -.08, 1.35), clay(YEL), (1, .6, 1)); [ball(1, (s * .28, 0, .5 + s * .1), clay(GRN), (.28, .1, .07), (0, -s * .5, 0)) for s in (-1, 1)]
@prop
def sunflower(): tube([(0, 0, 0), (-.05, 0, .7), (0, 0, 1.4)], .06, clay(GRN)); [ball(1, (.45 * math.cos(a), 0, 1.6 + .45 * math.sin(a)), clay('#ffc12e'), (.25, .06, .1), (0, -a, 0)) for a in np.arange(14) * pi / 7]; ball(.34, (0, -.04, 1.6), m('#7a4a28', bump=1.2, scale=30), (1, .4, 1)); [ball(1, (s * .32, 0, .6 + s * .12), clay(GRN), (.33, .1, .13), (0, -s * .5, 0)) for s in (-1, 1)]
@prop
def mushroom(): [(tube([(x, 0, 0), (x, 0, h * .7)], [.18 * h, .13 * h], m('#fff0d8')), ball(1, (x, 0, h * .72), shine(RED), (.55 * h, .55 * h, .4 * h)), [ball(.08 * h, (x + .4 * h * math.sin(a), -.4 * h * math.cos(a), h * .95), m(WHT), (1, .6, 1)) for a in (-.9, 0, .9)]) for x, h in ((-.2, 1.1), (.55, .6))]
@prop
def cactus(): C_ = m('#5fa85a', rough=.6, bump=.5, scale=8); tube([(0, 0, .3), (0, 0, 1.1), (0, 0, 1.75)], [.28, .32, .2], C_, groove=.15, grooves=9); [tube([(s * .2, 0, z), (s * .62, 0, z), (s * .64, 0, z + .5)], [.14, .15, .12], C_, groove=.15, grooves=7) for s, z in ((-1, .8), (1, 1.05))]; turned([(.32, 0), (.42, .42), (.46, .45)], clay('#c9724a'), steps=1); ball(.11, (0, -.05, 1.95), clay(PIN))
@prop
def palm(): tube([(0, 0, 0), (.2, 0, .8), (.1, 0, 1.6)], [.15, .12, .1], m('#a9764a', bump=1, scale=9)); [tube([(.1, 0, 1.6), (.1 + math.cos(a) * .5, math.sin(a) * .4, 1.85), (.1 + math.cos(a) * 1.05, math.sin(a) * .8, 1.45)], [.05, .19, .02], clay('#4fa84a'), flat=.25) for a in np.arange(8) * pi / 4]; [ball(.12, (.1 + x, -.12, 1.5), wood(DWO)) for x in (-.12, .12)]
@prop
def leaf(): [(plate([(p.x, p.y) for p in curve([(0, -.6, 0), (.42, -.1, 0), (.3, .4, 0), (0, .8, 0), (-.3, .4, 0), (-.42, -.1, 0)], 6, True)], .04, clay(c), .04, (x, y, z), (pi / 2, r, 0)), tube([(x + .75 * math.sin(-r), y - .05, z - .75 * math.cos(r)), (x + .6 * math.sin(r), y - .06, z + .6 * math.cos(r))], [.03, .01], m('#a8562a'))) for x, y, z, r, c in ((-.35, 0, .85, -.45, '#e8762c'), (.35, .12, .95, .5, '#f0a92e'))]
@prop
def cloud_(): cloud(0, 0, .8, 1.5, '#ffffff', .12)
@prop
def sun_(): ball(.55, (0, 0, 1.0), m('#ffcf45', rough=.5, emit=.35)); [cone(.13, .01, .34, (.8 * math.cos(a), 0, 1.0 + .8 * math.sin(a)), (0, pi / 2 - a, 0), m('#ffb52e', emit=.3), bevel=.04) for a in np.arange(12) * pi / 6]; eyes(.17, -.5, 1.08, .06); smile(-.54, .9, .14, '#b5632a'); [ball(.08, (s * .32, -.42, .92), m('#ff9f6a'), (1, .4, .7)) for s in (-1, 1)]
@prop
def moon(): a0 = np.linspace(.9, 2 * pi - .9, 26); P = [(math.cos(a) * .85, math.sin(a) * .85) for a in a0]; Q = [(math.cos(a) * .72 + .42, math.sin(a) * .69) for a in np.linspace(2 * pi - 1.25, 1.25, 24)]; plate(P + Q, .2, m('#ffe9a8', emit=.25, bump=.3), .08, (0, 0, 1.0), (pi / 2, -.3, 0)); ball(.05, (-.45, -.2, 1.05), m(DRK), (1.5, .5, .5))
@prop
def star_(): plate(round_star(.95, .52), .22, m('#ffc93c', rough=.3, coat=.6, emit=.2, bump=.02), .14, (0, 0, 1.0)); eyes(.17, -.26, 1.05, .07); smile(-.27, .88, .1)
@prop
def rainbow_(): [tube([(r * math.cos(a), 0, .15 + r * math.sin(a)) for a in np.linspace(0, pi, 14)], .085, m(c, rough=.5, emit=.12)) for r, c in zip(np.arange(6) * -.15 + 1.2, ('#ff6f6f', '#ffa64d', '#ffe066', '#7ed77e', '#5cb8f0', '#b983ea'))]; [cloud(s * .85, -.1, .2, .6, '#ffffff', .15) for s in (-1, 1)]
@prop
def snowman(): S = m('#f8fbff', rough=.7, bump=.15); [ball(r, (0, 0, z), S) for r, z in ((.62, .52), (.45, 1.25), (.34, 1.85))]; cone(.07, .005, .38, (0, -.5, 1.85), (pi / 2, 0, 0), clay(ORA)); eyes(.13, -.31, 1.95, .05); [ball(.05, (0, -.44, z), m(DRK)) for z in (1.1, 1.3, 1.48)]; ring(.33, .09, (0, 0, 1.58), m=clay(RED)); tube([(.2, -.32, 1.55), (.25, -.45, 1.15)], .08, clay(RED), flat=.5); cone(.36, .36, .06, (0, 0, 2.15), m=clay(DRK)); cone(.25, .25, .38, (0, 0, 2.33), m=clay(DRK)); [tube([(s * .4, 0, 1.35), (s * .95, -.05, 1.65)], [.04, .025], wood(DWO)) for s in (-1, 1)]
@prop
def snowflake(): I = m('#c8ecff', rough=.1, coat=1, emit=.15, bump=0); [(tube([(0, 0, 1), (.88 * math.cos(a), 0, 1 + .88 * math.sin(a))], .06, I), [tube([(k * math.cos(a), 0, 1 + k * math.sin(a)), (k * math.cos(a) + .26 * math.cos(a + s * .9), 0, 1 + k * math.sin(a) + .26 * math.sin(a + s * .9))], .045, I) for k in (.4, .62) for s in (-1, 1)]) for a in np.arange(6) * pi / 3 + pi / 6]
@prop
def bolt(): plate([(.15, 1.9), (-.55, .95), (-.1, .95), (-.3, .1), (.55, 1.15), (.1, 1.15), (.5, 1.9)], .16, m('#ffcb35', rough=.25, coat=.7, emit=.25, bump=0), .08)
@prop
def volcano(): cone(1.05, .32, 1.4, (0, 0, .7), m=m('#8a5a50', bump=1.1, scale=4, var=.25), seg=18, bevel=.03); ball(1, (0, 0, 1.4), lit('#ffb52e', 2), (.3, .3, .1)); [tube([(x * .3, -.28, 1.4), (x * .55, -.62, .95), (x * .8, -.8, .5)], [.09, .1, .12], lit('#ff7a2a', 1.6), flat=.5) for x in (-.6, .2, .9)]; [ball(r, (x, 0, z), m('#cbbfca', alpha=.9)) for x, z, r in ((.05, 1.75, .2), (.25, 2.05, .27), (0, 2.35, .2))]
@prop
def mountain(): [(cone(r, .02, h, (x, y, h / 2), m=m('#8fa6c8', bump=1, scale=3, var=.15), seg=9, bevel=0), cone(r * .4, .01, h * .4, (x, y - .03, h * .805), m=m(WHT, bump=.4), seg=9, bevel=0)) for x, y, r, h in ((-.2, 0, 1.0, 1.9), (.75, -.1, .7, 1.25))]
@prop
def planet(): ball(.62, (0, 0, 1), m('#f29a6a', var=.3, scale=4, bump=.05)); ring(.98, .07, (0, 0, 1), (.35, .4, 0), shine('#ffe2a8'), (1, 1, .4)); ball(.16, (.95, -.1, 1.65), m('#8fd0e8'))
@prop
def earth(): globe_ = ball(.8, (0, 0, .85), shine('#4fa4e0')); [ball(1, (x, y, z), clay('#7cc24b'), s, r) for x, y, z, s, r in ((-.3, -.62, 1.15, (.3, .17, .22), (0, .3, 0)), (-.1, -.7, .6, (.16, .12, .27), (0, .2, 0)), (.42, -.55, 1.0, (.23, .16, .35), (0, -.2, .5)))]; [cloud(x, -.75, z, .3, '#ffffff', .1) for x, z in ((.1, 1.4), (-.45, .8), (.45, .45))]
@prop
def recycle(): cone(.45, .56, 1.1, (0, 0, .6), m=shine(GRN), bevel=.05); cone(.62, .62, .12, (0, 0, 1.2), m=shine('#7cc27a')); [plate([(-.13, -.08), (.09, -.08), (.09, -.17), (.24, .02), (.09, .2), (.09, .1), (-.13, .1)], .03, m(WHT), .015, (.22 * math.cos(a), -.55, .68 + .22 * math.sin(a)), (pi / 2 + .08, -a - pi / 2, 0)) for a in (pi / 2, pi / 2 + 2.09, pi / 2 + 4.19)]
# ── places ──
@prop
def castle_():
    S = clay('#e3d8ea'); box((1.3, .7, .9), (0, 0, .45), m=S, bevel=.02); [box((.16, .72, .16), (x, 0, .97), m=S, bevel=.02) for x in (-.5, -.17, .17, .5)]
    for x, h in ((-.78, 1.35), (.78, 1.35), (0, 1.75)): cone(.3, .27, h, (x, .1 if x == 0 else -.05, h / 2), m=S); cone(.4, .01, .65, (x, .1 if x == 0 else -.05, h + .32), m=clay(BLU if x else PUR), bevel=.01); plate([(0, 0), (.25, .08), (0, .16)], .02, m(RED), .01, (x, 0, h + .6)); ball(1, (x, -.36 if x else -.2, h - .32), lit('#ffe39a', .8), (.07, .03, .13))
    plate([(p.x, p.y) for p in curve([(-.2, 0, 0), (-.2, .35, 0), (0, .55, 0), (.2, .35, 0), (.2, 0, 0)], 5)], .04, wood(DWO), .02, (0, -.38, 0))
@prop
def lighthouse(): [cone(.45 - i * .055, .45 - (i + 1) * .055, .4, (0, 0, .35 + i * .4), m=shine((RED, WHT)[i % 2]), bevel=.01) for i in range(4)]; ball(1, (0, 0, .08), clay('#9fb0a8'), (.85, .7, .2)); cone(.36, .36, .06, (0, 0, 1.78), m=m(DRK)); cone(.2, .2, .34, (0, 0, 1.97), m=lit('#fff0a8', 2)); cone(.32, .02, .32, (0, 0, 2.28), m=shine(RED))
@prop
def tent(): turned([(.95, 0), (.1, 1.6)], clay('#f0a04b'), steps=1, seg=6); plate([(0, 1.05), (-.32, 0), (.32, 0)], .05, m('#5a3a2c'), .02, (0, -.78, .02), (pi / 2 - .5, 0, 0)); [plate([(0, 1.1), (s * .34, 0), (s * .52, .02)], .04, clay('#ffd98a'), .02, (0, -.84, .02), (pi / 2 - .5, 0, 0)) for s in (-1, 1)]; tube([(0, 0, 1.55), (0, 0, 1.95)], .03, wood()); plate([(0, 0), (.32, .1), (0, .2)], .02, m(RED), .01, (0, 0, 1.75))
@prop
def shop(): box((1.7, .9, 1.1), (0, .1, .55), m=clay('#fff0d2'), bevel=.03); box((1.75, 1.0, .12), (0, .1, 1.62), m=clay(TEA)); [tube([(-.8 + i * .2, -.36, 1.5), (-.8 + i * .2, -.62, 1.35), (-.8 + i * .2, -.86, 1.12)], .1, shine((RED, WHT)[i % 2]), flat=.35) for i in range(9)]; box((1.7, .9, .45), (0, .1, 1.35), m=clay('#fff0d2')); box((.75, .05, .55), (-.32, -.36, .65), m=m('#bfe6ff', emit=.3), bevel=.02); box((.38, .05, .8), (.5, -.36, .42), m=shine(BLU), bevel=.03); [ball(.08, (x, -.45, .42), shine(c)) for x, c in ((-.55, RED), (-.35, YEL), (-.12, GRN))]
@prop
def school(): box((2.1, .8, .9), (0, 0, .45), m=clay('#f3b27a'), bevel=.03); box((.75, 1.0, 1.35), (0, -.02, .68), m=clay('#fbd9a4'), bevel=.03); plate([(-.55, 0), (.55, 0), (0, .45)], 1.1, clay(RED), .03, (0, 0, 1.35)); [box((.75, .95, .1), (s * .75, 0, .95), m=clay(RED)) for s in (-1, 1)]; cone(.17, .17, .04, (0, -.55, 1.1), (pi / 2, 0, 0), m(WHT)); tube([(0, -.58, 1.1), (0, -.58, 1.22)], .015, m(DRK)); tube([(0, -.58, 1.1), (.07, -.58, 1.08)], .015, m(DRK)); box((.34, .05, .6), (0, -.53, .3), m=wood(DWO), bevel=.03); [box((.24, .05, .3), (x, -.41, .5), m=m('#bfe6ff', emit=.3), bevel=.02) for x in (-.85, -.55, .55, .85)]; ball(.1, (0, -.3, 1.95), gold())
@prop
def bridge(): [tube([(-1.1, y, .1), (-.5, y, .62), (0, y, .78), (.5, y, .62), (1.1, y, .1)], .1, clay('#c9bfd0')) for y in (-.35, .35)]; [box((.26, .8, .08), (x, 0, .08 + .68 * math.cos(x * 1.35)), (0, x * .75, 0), wood(), .02) for x in np.linspace(-1.0, 1.0, 9)]; [tube([(x, -.36, .15 + .6 * math.cos(x * 1.3)), (x, -.36, .55 + .6 * math.cos(x * 1.3))], .04, wood(DWO)) for x in (-.9, -.45, 0, .45, .9)]; tube([(-.9, -.36, .78), (0, -.36, 1.15), (.9, -.36, .78)], .045, wood(DWO))
@prop
def pyramid(): cone(1.2, .01, 1.45, (0, 0, .72), (0, 0, pi / 4 + .25), m('#e8c27a', bump=.6, scale=10, var=.12), 4, .02); [box((1.7 - i * .33, 1.7 - i * .33, .03), (0, 0, .12 + i * .28), (0, 0, .25), m('#c99a55'), .005) for i in range(4)]
@prop
def windmill(): cone(.5, .32, 1.35, (0, 0, .68), m=clay('#fff2dc')); cone(.4, .02, .4, (0, 0, 1.55), m=clay('#d8593f')); [box((.24, .03, .85), (.55 * math.sin(a), -.5, 1.3 + .55 * math.cos(a)), (0, a, 0), m(WHT), .02) for a in np.arange(4) * pi / 2 + .5]; [tube([(0, -.48, 1.3), (math.sin(a) * .98, -.48, 1.3 + math.cos(a) * .98)], .03, wood(DWO)) for a in np.arange(4) * pi / 2 + .5]; ball(.08, (0, -.52, 1.3), gold()); box((.26, .06, .5), (0, -.47, .27), m=wood(DWO), bevel=.03)
@prop
def fountain(): turned([(.95, 0), (1.0, .3), (.86, .34), (.8, .16), (0, .16)], clay('#d5cbe0')); cone(.84, .84, .05, (0, 0, .26), m=m('#7cc6f0', rough=.05, coat=1)); turned([(.2, .1), (.12, .5), (.14, .85), (.5, 1.0), (.52, 1.06)], clay('#d5cbe0')); [tube([(0, 0, 1.05), (.25 * math.cos(a), .25 * math.sin(a), 1.55), (.62 * math.cos(a), .62 * math.sin(a), .9), (.7 * math.cos(a), .7 * math.sin(a), .3)], [.05, .045, .04, .03], m('#bfe8ff', rough=.05, coat=1, alpha=.75)) for a in np.arange(8) * pi / 4]
@prop
def signpost(): tube([(0, 0, 0), (.03, 0, 1.9)], .08, wood(DWO)); [plate([(-.55, -.15), (.5, -.15), (.7, 0), (.5, .15), (-.55, .15)] if s > 0 else [(.55, -.15), (-.5, -.15), (-.7, 0), (-.5, .15), (.55, .15)], .08, wood(c), .03, (s * .1, -.1, z), (pi / 2, r, 0)) for s, z, r, c in ((1, 1.6, .08, '#e0b070'), (-1, 1.2, -.06, '#c98a4b'), (1, .8, -.05, '#d9a05a'))]
# ── the quest ──
@prop
def crown(): turned([(.62, 0), (.66, .1), (.66, .35)], gold(), thick=.05, steps=1); [(cone(.17, .02, .5, (.63 * math.cos(a), .63 * math.sin(a), .55), (.25 * math.sin(a) * -1, .25 * math.cos(a), 0), gold(), bevel=.02), ball(.08, (.7 * math.cos(a), .7 * math.sin(a), .85), shine((RED, BLU)[i % 2]))) for i, a in enumerate(np.arange(8) * pi / 4 - pi / 2)]; [ball(.07, (.68 * math.cos(a), .68 * math.sin(a), .2), shine((TEA, PIN)[i % 2]), (1, 1, 1.3)) for i, a in enumerate(np.arange(8) * pi / 4 - pi / 2 + .39)]; ball(1, (0, 0, .35), clay('#a8324a'), (.58, .58, .4))
@prop
def trophy(): turned([(.42, 0), (.42, .16), (.12, .28), (.09, .62), (.42, .9), (.58, 1.55), (.62, 1.6)], gold()); [tube([(s * .52, 0, 1.45), (s * .92, 0, 1.35), (s * .75, 0, .98), (s * .35, 0, .88)], .055, gold()) for s in (-1, 1)]; plate(round_star(.24, .13), .05, shine(RED), .03, (0, -.55, 1.25)); box((.95, .95, .18), (0, 0, -.05), m=wood(DWO), bevel=.04)
@prop
def medal(): plate([(-.45, 1.9), (-.12, 1.9), (.12, 1.1), (-.05, 1.0)], .05, shine(BLU), .02); plate([(.45, 1.9), (.12, 1.9), (-.12, 1.1), (.05, 1.0)], .05, shine(RED), .02, (0, -.04, 0)); cone(.52, .52, .14, (0, -.05, .62), (pi / 2, 0, 0), gold(), bevel=.05); plate(round_star(.32, .18), .06, m('#fff0b0', rough=.2, metal=.6), .03, (0, -.14, .62))
@prop
def starjar(): turned([(.45, 0), (.56, .12), (.56, 1.0), (.4, 1.2), (.4, 1.3)], glass('#cfeaff', .33)); cone(.44, .44, .16, (0, 0, 1.38), m=wood()); [plate(round_star(.17, .09), .07, lit('#ffc93c', .9), .04, (x, y, z), (pi / 2 + a, b, 0)) for x, y, z, a, b in ((-.2, -.1, .2, .3, .4), (.2, -.15, .22, -.2, 0), (0, -.2, .45, .1, .8), (-.25, 0, .6, .4, .2), (.25, -.05, .62, 0, .5), (.02, -.05, .85, .3, .1))]
@prop
def wheel_(): cone(.95, .95, .12, (0, 0, 1.2), (pi / 2, 0, 0), gold(), bevel=.03); [plate([(0, 0)] + [(.85 * math.cos(b), .85 * math.sin(b)) for b in np.linspace(a, a + pi / 4, 6)], .03, shine(c), .01, (0, -.09, 1.2)) for a, c in zip(np.arange(8) * pi / 4, (RED, YEL, BLU, GRN, PUR, ORA, TEA, PIN))]; [ball(.055, (.9 * math.cos(a), -.1, 1.2 + .9 * math.sin(a)), lit('#fff0b0', 1)) for a in np.arange(16) * pi / 8]; ball(.16, (0, -.12, 1.2), gold()); [tube([(s * .15, .1, 1.1), (s * .75, .15, 0)], .08, wood(DWO)) for s in (-1, 1)]; cone(.12, .01, .28, (0, -.14, 2.12), (pi, 0, 0), shine(RED))
@prop
def campfire(): [tube([(.62 * math.cos(a), .62 * math.sin(a), .06), (-.1 * math.cos(a), -.1 * math.sin(a), .42)], [.12, .1], wood(DWO)) for a in np.arange(6) * pi / 3 + .3]; [rock(.85 * math.cos(a), .75 * math.sin(a), .2, '#a59fb4') for a in np.arange(9) * 2 * pi / 9]; [tube([(x, y, .25), (x * 1.5, y, .25 + h * .5), (x * .3, y, .25 + h)], [r, r * 1.15, .01], lit(c, e)) for x, y, h, r, c, e in ((-.22, .05, .95, .2, '#ff6a24', 1.6), (.24, .05, 1.05, .2, '#ff7a2a', 1.6), (0, .02, 1.4, .26, '#ff9a2e', 1.8), (0, -.18, .85, .17, '#ffd84a', 2.4))]
@prop
def lantern(): G_ = gold(); cone(.4, .36, .12, (0, 0, .08), m=G_); cone(.3, .3, .85, (0, 0, .57), m=glass('#fff0c0', .3)); ball(1, (0, 0, .5), lit('#ffbf3d', 3), (.13, .13, .27)); [tube([(.33 * math.cos(a), .33 * math.sin(a), .1), (.33 * math.cos(a), .33 * math.sin(a), 1.0)], .03, G_) for a in np.arange(4) * pi / 2 + pi / 4]; cone(.42, .12, .3, (0, 0, 1.13), m=G_); ring(.18, .035, (0, 0, 1.42), (pi / 2, 0, 0), G_)
@prop
def chest(): W = wood('#a9683a'); box((1.4, .85, .65), (0, 0, .35), m=W, bevel=.05); o = cone(.43, .43, 1.4, (0, .32, .95), (0, pi / 2, 0), W, bevel=.03); [box((.12, .9, .7), (x, 0, .35), m=gold(), bevel=.02) for x in (-.55, .55)]; [ball(.13, (R.uniform(-.55, .55), R.uniform(-.28, .1), R.uniform(.68, .82)), (gold(), shine(RED), shine(BLU), gold(), shine(GRN))[i % 5]) for i in range(24)]; [cone(.14, .14, .04, (x, -.62, .04 + z), (.2, 0, 0), gold()) for x, z in ((-.5, 0), (-.3, 0), (.6, 0))]; box((.22, .08, .26), (0, -.45, .5), m=gold(), bevel=.03)
@prop
def map_(): plate([(p.x, p.y) for p in curve([(-.95, .1, 0), (-.5, .04, 0), (0, .12, 0), (.5, .03, 0), (.95, .1, 0), (.98, 1.2, 0), (.4, 1.26, 0), (0, 1.17, 0), (-.5, 1.27, 0), (-.96, 1.18, 0)], 5, True)], .05, m('#f0d9a4', bump=.4, scale=8, var=.12), .02, (0, 0, .15), (pi / 2 - .15, 0, 0)); tube([(-.6, -.07, .45), (-.25, -.08, .75), (.1, -.07, .6), (.4, -.1, 1.0)], .022, m('#b5562a')); [tube([(.5 - s * .1, -.12, .98), (.5 + s * .1, -.13, 1.18)], .03, m(RED)) for s in (-1, 1)]; [cone(.12, .01, .2, (x, -.09, z), m=m('#7aa06a'), seg=5) for x, z in ((-.55, .95), (-.35, 1.02), (.62, .5))]; ring(.12, .02, (-.65, -.05, .7), (pi / 2, 0, 0), m(BLU))
@prop
def shield(): P = [(p.x, p.y) for p in curve([(-.75, 1.0, 0), (0, 1.12, 0), (.75, 1.0, 0), (.7, .2, 0), (0, -.75, 0), (-.7, .2, 0)], 6, True)]; plate(P, .12, gold(), .05, (0, 0, .85)); plate(P, .16, shine(BLU), .04, (0, 0, .87), scale=.85); plate(round_star(.38, .21), .08, gold(), .04, (0, -.13, 1.02))
@prop
def roundtable(): cone(1.15, 1.15, .14, (0, 0, .75), m=wood('#c98a4b'), bevel=.04); ring(1.15, .05, (0, 0, .77), m=gold()); cone(.4, .22, .7, (0, 0, .35), m=wood(DWO)); ball(1, (0, -.1, .9), m('#7fd0e8', rough=.15, coat=1, emit=.25), (.24, .2, .14)); [box((.34, .24, .02), (.75 * math.cos(a), .7 * math.sin(a), .84), (0, 0, a + 1.57), m(CRE), .005) for a in np.arange(5) * 2 * pi / 5 + .7]
@prop
def seal(): turned([(.72, .0), (.78, .08), (.66, .2), (.02, .22)], shine('#c0394a'), ripple=.05, folds=9); o = plate(round_star(.38, .2), .05, shine('#e0606a'), .04, (0, 0, .24), (0, 0, 0)); [plate([(-.12, 0), (.12, 0), (.2, -.7), (.05, -.6), (-.1, -.72)], .03, shine(BLU), .02, (x, -.55, .03), (0, 0, r)) for x, r in ((-.25, -.3), (.25, .3))]
@prop
def podium(): [box((.75, .75, h), (x, 0, h / 2), m=shine(c), bevel=.04) for x, h, c in ((-.78, .55, '#c9d4e4'), (0, .85, '#ffcb45'), (.78, .38, '#d99a63'))]; plate(round_star(.2, .11), .04, m(WHT), .02, (0, -.4, .5))
@prop
def banner(): tube([(0, 0, 0), (0, 0, 2.4)], .045, gold()); ball(.09, (0, 0, 2.45), gold()); tube([(0, 0, 2.2), (.95, 0, 2.2)], .03, gold()); plate([(.05, 0), (.9, 0), (.9, -1.1), (.475, -1.45), (.05, -1.1)], .04, clay(PUR), .02, (0, -.02, 2.18)); plate(round_star(.25, .14), .04, gold(), .02, (.475, -.07, 1.6))
@prop
def telescope(): d = Vector((-.6, 0, .45)).normalized(); c = Vector((0, 0, 1.3)); a = -math.atan2(.6, .45); [cone(r1, r2, h, tuple(c + d * t), (0, a, 0), M, bevel=.03) for r1, r2, h, t, M in ((.2, .23, .8, .35, shine(BLU)), (.15, .16, .5, -.25, gold()), (.27, .27, .12, .78, gold()))]; [tube([tuple(c), (x, y, 0)], .05, wood()) for x, y in ((-.55, -.3), (.55, -.3), (0, .5))]
@prop
def hourglass(): [cone(.5, .5, .1, (0, 0, z), m=wood(DWO), bevel=.03) for z in (.05, 1.6)]; turned([(.38, .12), (.42, .4), (.07, .82), (.42, 1.25), (.38, 1.53)], glass(a=.35)); turned([(.36, .12), (.3, .35), (.02, .5)], m('#ffcb6a')); turned([(.02, .85), (.32, 1.15), (.32, 1.18), (0, 1.2)], m('#ffcb6a')); [tube([(.44 * math.cos(a), .44 * math.sin(a), .05), (.44 * math.cos(a), .44 * math.sin(a), 1.6)], .035, gold()) for a in (.5, 2.6, 4.7)]
@prop
def potion(): turned([(.3, 0), (.62, .25), (.6, .65), (.2, 1.0), (.18, 1.3), (.26, 1.34)], glass('#e8d8ff', .35)); turned([(.28, .03), (.56, .27), (.55, .6), (.02, .64)], m('#c25fe0', rough=.1, coat=1, emit=.3)); cone(.15, .18, .22, (0, 0, 1.42), m=wood()); [ball(r, (x, -.1, z), lit('#f0c0ff', .8)) for x, z, r in ((-.2, .4, .06), (.15, .5, .08), (0, .3, .05))]
@prop
def heart(): plate([(p.x, p.y) for p in curve([(0, -.75, 0), (.7, 0, 0), (.72, .5, 0), (.36, .72, 0), (0, .42, 0), (-.36, .72, 0), (-.72, .5, 0), (-.7, 0, 0)], 7, True)], .2, shine('#ee5470'), .15, (0, 0, .95))
@prop
def bulb(): ball(.52, (0, 0, 1.25), m('#ffe58a', rough=.1, coat=1, emit=.75, bump=0)); cone(.24, .38, .3, (0, 0, .78), m=m('#ffe58a', rough=.1, coat=1, emit=.6, bump=0)); [ring(.23, .05, (0, 0, z), m=m(GRY, metal=.8, rough=.3)) for z in (.36, .48, .6)]; ball(.18, (0, 0, .28), m(DRK)); [tube([(.75 * math.cos(a), 0, 1.3 + .75 * math.sin(a)), (.98 * math.cos(a), 0, 1.3 + .98 * math.sin(a))], [.04, .05], lit('#ffcb45', .8)) for a in np.linspace(-.3, pi + .3, 7)]
@prop
def puzzle(): [(box((.72, .16, .72), (x, 0, z), m=shine(c), bevel=.06), cone(.15, .15, .17, (x + a, 0, z + b), (pi / 2, 0, 0), shine(c), bevel=.03)) for x, z, c, a, b in ((-.38, .4, RED, .42, 0), (.38, .4, BLU, 0, .42), (.42, 1.2, YEL, -.42, .05), (-.38, 1.16, GRN, 0, -.42))]
@prop
def bubble(): ball(1, (0, 0, 1.0), shine(WHT), (.95, .22, .6)); cone(.18, .01, .45, (-.5, 0, .42), (pi, -.5, 0), shine(WHT)); [ball(.1, (x, -.24, 1.0), shine(c)) for x, c in ((-.35, BLU), (0, PIN), (.35, YEL))]
@prop
def mask(): P = [(p.x, p.y) for p in curve([(-.6, .5, 0), (0, .62, 0), (.6, .5, 0), (.55, -.2, 0), (0, -.7, 0), (-.55, -.2, 0)], 6, True)]; [(plate(P, .06, shine(c), .06, (x, y, z), (pi / 2, r, 0)), [ball(1, (x + s * .22 * math.cos(r), y - .1, z + .15 - s * .22 * math.sin(r)), m(DRK), (.11, .03, .07)) for s in (-1, 1)], tube([(x - .22, y - .11, z - .2 - k), (x, y - .12, z - .2 + k), (x + .22, y - .11, z - .2 - k)], .035, m(DRK))) for x, y, z, r, c, k in ((.42, .15, 1.25, .2, BLU, .1), (-.35, -.1, .85, -.15, YEL, -.12))]
@prop
def flag(): tube([(-.6, 0, 0), (-.6, 0, 1.9)], .05, gold()); [tube([(-.55, 0, 1.68 - i * .16), (-.1, -.1, 1.75 - i * .16), (.35, .08, 1.62 - i * .16), (.8, 0, 1.7 - i * .16)], .095, shine(c), flat=.4, side=(0, 0, 1)) for i, c in enumerate((RED, WHT, BLU, WHT, RED))]
@prop
def bunting(): tube([(-1.3, 0, 1.3), (-.6, 0, .95), (0, 0, .85), (.6, 0, .95), (1.3, 0, 1.3)], .03, m(WHT)); [plate([(-.18, 0), (.18, 0), (0, -.42)], .03, shine(c), .015, (x, -.03, .85 + .27 * x * x), (pi / 2, -x * .35, 0)) for x, c in zip(np.linspace(-1.1, 1.1, 6), (RED, YEL, BLU, PIN, GRN, PUR))]
@prop
def easel(): [tube([(s * .15, 0, 2.0), (s * .65, -.1, 0)], .05, wood()) for s in (-1, 1)]; tube([(0, .05, 1.9), (0, .6, 0)], .05, wood()); box((1.3, .07, 1.0), (0, -.1, 1.25), (-.1, 0, 0), m(WHT), .02); box((1.4, .2, .08), (0, -.14, .72), m=wood()); [ball(1, (x, -.16, z), clay(c), s) for x, z, c, s in ((0, .92, '#8fd07a', (.55, .02, .14)), (.3, 1.5, YEL, (.13, .02, .13)), (-.25, 1.15, RED, (.17, .02, .17)), (-.25, 1.0, BRN, (.04, .02, .12)))]
@prop
def hoop(): tube([(0, .2, 0), (0, .2, 2.1)], .06, m(GRY)); box((1.1, .06, .75), (0, .1, 2.2), m=shine(WHT)); ring(.28, .035, (0, -.24, 1.98), m=shine(ORA)); [tube([(.28 * math.cos(a), -.24 + .28 * math.sin(a), 1.97), (.17 * math.cos(a + .3), -.24 + .17 * math.sin(a + .3), 1.55)], .012, m(WHT)) for a in np.arange(12) * pi / 6]; box((.42, .02, .3), (0, .06, 2.12), m=m(ORA), bevel=.01)

def light():
    for at, size, e, c in (((-3.4, -4.6, 5.4), 2.8, 430, (1, .94, .84)), ((3.8, 2.6, 4.2), 2.2, 400, (.80, .87, 1)), ((-3.4, 2.8, 2.6), 2, 150, (1, .84, .88)), ((2.8, -5, .4), 4.5, 110, (1, .9, .82))):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = e; l.color = c; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler()
def render(name):
    from bpy_extras.object_utils import world_to_camera_view
    CACHE.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; c = s.cycles; c.device = 'GPU'; c.samples = 64; c.use_denoising = True; c.denoiser = 'OPTIX'; c.max_bounces = 6; c.transparent_max_bounces = 10
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.resolution_x = s.render.resolution_y = PX
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.82, .85, 1, 1); bg.inputs[1].default_value = .42; light(); R.seed(name); random.seed(name); PR[name]()
    yaw, tilt = math.radians(-16), math.radians(11); d = Vector((math.sin(yaw) * math.cos(tilt), -math.cos(yaw) * math.cos(tilt), math.sin(tilt))); cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = 10; co.location = Vector((0, 0, 1)) + d * 14; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); q = []
    for o in list(s.objects):
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)[::3]; M = np.array(o.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]; q.append(v); e.to_mesh_clear()
    v = np.concatenate(q); X_ = np.array(co.matrix_world.inverted()); v = v @ X_[:3, :3].T + X_[:3, 3]; lo, hi = v[:, :2].min(0), v[:, :2].max(0); mid = (lo + hi) / 2; cam.ortho_scale = float(max(hi - lo)) * 1.06; co.location += co.matrix_world.to_3x3() @ Vector((float(mid[0]), float(mid[1]), 0)); s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); only = opt['only'].split(',') if 'only' in opt else list(PR); a, b = (int(x) for x in opt.get('part', '0/1').split('/')); bad = []
    for n in only[a::b]:
        try: render(n)
        except Exception as e: import traceback; traceback.print_exc(); bad.append(n)
    print('DONE', len(only[a::b]), 'of', len(PR), 'failed', bad, flush=True)
