"""The wide places of the diary pages: the heroes' own scenes (tools/hero-forge/scenes.py) seen by a higher, wider camera, and ten more.
blender -b --factory-startup -P tools/page-art/places.py -- <outdir> [only=classroom,town] [view=a|b|c]   ->  1536 x 1024 each: <place>.png, <place>-b.png, <place>-c.png."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hero-forge'))
import scenes
from scenes import *
# a: from the front. b: low, from the side. c: from high up.
VIEWS = {'a': ((0, -10.2, 3.5), (0, 0, 1.75)), 'b': ((-3.0, -9.8, 1.7), (.25, 1.5, 2.15)), 'c': ((2.3, -8.8, 6.6), (-.25, 1.6, .75))}; VIEW = 'a'
plain = scenes.begin
def begin(*a, **k):
    k['blur'] = .035; plain(*a, **k); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = 1536, 1024; c = s.camera; c.data.lens = 34; c.location, at = VIEWS[VIEW]; c.rotation_euler = (Vector(at) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.dof.focus_distance = 9.5; s.cycles.samples = 80 if VIEW == 'a' else 60
scenes.begin = begin
# The ground reaches behind the camera, and the stars stand far behind every hill, across the whole sky.
flat_ = scenes.ground
def ground(fn, tone, near=-13, far=26, wide=26, n=190): return flat_(fn, tone, near, far, wide, n)
def stars_(n, z=(2.0, 10.5), x=11, y=23): [ball(R.uniform(.07, .19), (R.uniform(-62, 70), 76, R.uniform(-4, 48)), m('#fff6d8', emit=5)) for _ in range(int(n * 1.5))]
scenes.ground, scenes.stars_ = ground, stars_
RED, ORA, YEL, GRN, TEA, BLU, PUR, PIN = '#dc4540 #ee7d2c #ffcb45 #58ad4b #2a9a8c #3f7ad8 #8a5fd6 #ec7aa8'.split()
def wall(tone, y=6.4, h=13): box((26, .3, h), (0, y, h / 2 - .1), m=m(tone, bump=.18, scale=5, var=.06), bevel=.02)
def floor(a, b): [box((.86, 22, .08), (i * .88, 2, -.05), m=m((a, b)[i % 2], bump=.35, scale=7, rough=.45, coat=.25), bevel=.012) for i in range(-14, 15)]
def rug(tone, trim, r=3.0): turned([(r, .0), (r * .985, .03), (.01, .035)], m(tone, rough=1, bump=.5, scale=26), (0, -.6, .0)); ring(r * .88, .05, (0, -.6, .04), m=m(trim, rough=.9), scale=(1, 1, .4))
def swags(z, y, tones, n=13, w=8.0):
    for i in range(n): x = (i / (n - 1) - .5) * 2 * w; d = z - .55 * math.cos((x % 4 - 2) / 2 * 1.57); plate([(-.3, 0), (.3, 0), (0, -.62)], .03, m(tones[i % len(tones)], rough=.8), .02, (x, y, d))
def house(x, y, w, h, tone, roof, win='#ffe6a0'):
    box((w, 1.6, h), (x, y, h / 2), m=m(tone, bump=.25, scale=6), bevel=.05); plate([(-w * .64, 0), (w * .64, 0), (0, w * .62)], 1.9, m(roof, bump=.6, scale=8), .05, (x, y, h)); box((w * .26, .1, h * .42), (x, y - .84, h * .21), m=m('#7a4e32', bump=.4), bevel=.04); [box((w * .2, .1, w * .24), (x + a * w * .3, y - .83, h * .66), m=m(win, emit=.9), bevel=.03) for a in (-1, 1)]; ball(w * .09, (x, y - 1.02, h + w * .22), m(win, emit=.9), (1, .2, 1))
@scene
def classroom():
    begin('#cfe6fb', '#e8f3fc', '#fff6e2', '#fff0d2', 2.6, 1.0, (-4, -5, 6)); floor('#e0b27c', '#d6a56e'); wall('#fbe7c6'); box((26, .1, 1.1), (0, 6.2, .5), m=m('#8fc3b4', bump=.2), bevel=.04); box((26, .18, .12), (0, 6.18, 1.08), m=m('#fff8ea'), bevel=.03); rug('#7a9cf0', '#ffe28a', 3.3)
    box((5.2, .12, 2.3), (0, 6.15, 3.0), m=m('#2f6a58', rough=.85, bump=.08), bevel=.02); [box(s, p, m=m('#b07a48', bump=.3), bevel=.04) for s, p in (((5.5, .2, .16), (0, 6.1, 4.2)), ((5.5, .3, .16), (0, 6.05, 1.8)), ((.16, .2, 2.5), (-2.7, 6.1, 3)), ((.16, .2, 2.5), (2.7, 6.1, 3)))]; tube([(-2.0, 6.06, 2.5), (-1.3, 6.06, 3.5), (-.5, 6.06, 2.6), (.3, 6.06, 3.4)], [.03] * 3, m('#fffdf4', emit=.3)); [plate(round_star(.24, .13), .02, m('#ffe28a', emit=.4), .01, (x, 6.05, z)) for x, z in ((1.2, 3.5), (1.9, 2.7))]
    for s in (-1, 1): box((2.3, .14, 2.6), (s * 5.2, 6.15, 3.1), m=m('#bfe6ff', emit=1.0), bevel=.02); [box(q, p, m=m('#fff8ea'), bevel=.04) for q, p in (((2.6, .2, .16), (s * 5.2, 6.1, 4.45)), ((2.7, .4, .16), (s * 5.2, 6.0, 1.75)), ((.16, .2, 2.7), (s * 4.0, 6.1, 3.1)), ((.16, .2, 2.7), (s * 6.4, 6.1, 3.1)), ((.1, .18, 2.6), (s * 5.2, 6.1, 3.1)), ((2.4, .18, .1), (s * 5.2, 6.1, 3.1)))]
    [shelves(s * 7.6, 4.2, 2.6, 1.9, rows=2) for s in (-1, 1)]; swags(5.7, 5.9, (RED, YEL, BLU, PIN, GRN))
@scene
def library():
    begin('#3a2a3c', '#6a4a48', '#8a6048', '#ffdca4', 2.2, 1.0, (-3, -5, 5)); floor('#a5714a', '#93633f'); wall('#6a5168'); R.seed(4); [shelves(x, 5.9, 3.3, 6.4, rows=6) for x in (-7.4, -3.9, 3.9, 7.4)]; arch(0, 6.1, 1.5, 5.2, .6, '#ffe2a6', 1.5); rug('#2f6d7a', '#e8c06a', 3.3)
    for s in (-1, 1): cone(.05, .05, 2.3, (s * 5.2, 3.4, 1.15), m=m('#c9973f', metal=.8, rough=.3)); cone(.5, .25, .52, (s * 5.2, 3.4, 2.5), m=m('#ffdf9a', emit=1.6)); glow((s * 5.2, 2.6, 2.4), '#ffcf86', 220); tube([(s * 2.2, 5.3, 0), (s * 2.5, 5.5, 5.6)], .06, m('#c98a4b')); tube([(s * 2.75, 5.3, 0), (s * 3.0, 5.5, 5.6)], .06, m('#c98a4b')); [tube([(s * (2.22 + z * .054), 5.3 + z * .035, z), (s * (2.77 + z * .045), 5.3 + z * .035, z)], .04, m('#c98a4b')) for z in np.arange(.5, 5.4, .6)]
    glow((0, 4.5, 3.4), '#ffd9a0', 300, 1.6)
@scene
def stage():
    begin('#2a1838', '#3f2450', '#5a3566', '#ffe2b8', 2.0, 1.0, (-2, -6, 5)); floor('#c98f58', '#bd8350'); box((26, .2, 9), (0, 6.6, 4), m=m('#5a7cc8', bump=.1), bevel=.01); ball(1.0, (4.2, 6.4, 5.4), m('#fff0b8', emit=1.2), (1, .1, 1)); [plate(round_star(r, r * .55), .03, m('#ffe28a', emit=1), .02, (x, 6.4, z)) for x, z, r in ((-3.9, 5.6, .26), (-1.6, 6.2, .2), (1.4, 5.7, .24), (-2.6, 4.4, .16), (2.7, 4.3, .15))]; [ball(1, (x, 6.3, .2), m(c, bump=.2), (r, .15, h)) for x, r, h, c in ((-4, 4, 2.6, '#6fb87a'), (3.6, 4.6, 2.2, '#8fcf8a'), (0, 3.2, 1.5, '#58a56a'))]
    C_ = m('#b8324a', rough=.75, bump=.25, scale=30); [tube([(s * (3.9 + i * .52), 4.4 + .16 * (i % 2), 7.5), (s * (4.3 + i * .5), 4.4 + .16 * (i % 2), 3), (s * (4.7 + i * .5), 4.4 + .16 * (i % 2), -.05)], [.34, .3, .38], C_) for s in (-1, 1) for i in range(10)]; [tube([(-9 + i * 3, 3.9, 6.6), (-7.5 + i * 3, 3.6, 5.3), (-6 + i * 3, 3.9, 6.6)], [.5, .62, .5], C_) for i in range(6)]; [tube([(-9 + i * 3, 3.4, 6.0), (-7.5 + i * 3, 3.1, 4.72), (-6 + i * 3, 3.4, 6.0)], .07, m('#f0b83a', metal=.8, rough=.3)) for i in range(6)]
    [(ball(.16, (x, -4.0, .1), m('#fff0b0', emit=4)), glow((x, -3.5, .4), '#ffdf9a', 40, .2)) for x in np.linspace(-5, 5, 9)]
@scene
def town():
    begin('#62b2f0', '#b4e0fb', '#fff2d8', '#fff0cc', 3.1, .8, (-4, -5, 6)); ground(lambda x, y: 0, m('#e6d3b0', bump=.9, scale=5, var=.12)); hill(-8, 19, 9, 4.2, m('#8fd07a')); hill(7, 21, 10, 5, m('#a5d99a'))
    for x, y, w, h, a, b in ((-7.6, 6.5, 2.5, 2.6, '#fbe0b4', RED), (-4.4, 8.4, 2.2, 3.1, '#f7c8b0', TEA), (-1.7, 10.5, 2.0, 2.6, '#fff0d2', ORA), (1.5, 10.5, 2.1, 3.0, '#d8e4f4', PUR), (4.5, 8.4, 2.3, 2.6, '#fbe0b4', BLU), (7.8, 6.5, 2.6, 3.0, '#f3d0dc', RED)): house(x, y, w, h, a, b)
    [tree(x, y, 1.1, ('#6fb845', '#86cb52', '#5aa53f')) for x, y in ((-5.9, 5.2), (6.2, 5.2), (-2.9, 8.6), (3.1, 8.6))]; swags(4.6, 5.0, (RED, YEL, BLU, PIN, GRN), 17, 9.5); cloud(-3, 17, 7.4, 1.6, e=.3); cloud(4, 18, 8.4, 1.3, e=.3); [(tube([(s * 3.6, 3.5, 0), (s * 3.6, 3.5, 1.9)], .06, m('#4a4258')), ball(.2, (s * 3.6, 3.5, 2.05), m('#ffe6a0', emit=1.6))) for s in (-1, 1)]
@scene
def kitchen():
    begin('#cfe6fb', '#e8f3fc', '#fff6e2', '#fff0d2', 2.6, 1.0, (-4, -5, 6)); [box((1.36, 1.36, .1), (i * 1.4, j * 1.4, -.06), m=m('#fff4e2' if (i + j) % 2 else '#f2b98a', rough=.3, coat=.5, bump=.05), bevel=.02) for i in range(-8, 9) for j in range(-3, 6)]; wall('#fdebd0'); W = m('#5fae9c', bump=.2); T_ = m('#e8c79a', bump=.3, rough=.35, coat=.4)
    [(box((2.0, 1.3, 1.5), (x, 5.4, .75), m=W, bevel=.05), box((1.6, .06, 1.1), (x, 4.73, .75), m=m('#78c2b0'), bevel=.04), ball(.07, (x + .6, 4.66, .95), m('#f0b83a', metal=.8, rough=.3))) for x in (-8.2, -6.1, -4, 4, 6.1, 8.2)]; [box((6.4, 1.5, .16), (s * 6.1, 5.35, 1.58), m=T_, bevel=.05) for s in (-1, 1)]
    box((2.9, 1.5, 2.0), (0, 5.4, 1.0), m=m('#e06a5a', rough=.3, coat=.4), bevel=.12); box((1.9, .08, .95), (0, 4.62, .85), m=m('#ffb56a', emit=.8), bevel=.05); [ball(.09, (x, 4.6, 1.65), m('#fff8ea', rough=.3)) for x in (-1, -.5, 0, .5, 1)]; turned([(.5, 2.0), (.55, 2.6), (.5, 2.65)], m('#6a8fd0', rough=.25, coat=.6), (.5, 5.3, 0)); cone(1.5, .5, 1.5, (0, 5.6, 5.2), m=m('#f0c06a', rough=.3, metal=.5)); cone(.5, .5, 3, (0, 5.6, 7), m=m('#f0c06a', rough=.3, metal=.5))
    for s in (-1, 1): box((4.4, .6, .12), (s * 5.4, 6.0, 3.6), m=T_, bevel=.03); R.seed(3); [turned([(.2, 0), (.24, .1), (.24, .5), (.14, .6)], m(R.choice((RED, YEL, BLU, GRN, PIN, '#fff4e0')), rough=.3, coat=.5), (s * 5.4 + i * .62 - 1.85, 5.9, 3.66)) for i in range(7)]
@scene
def stadium():
    begin('#5fb0ee', '#a9dcfb', '#eaf8ff', '#fff4d8', 3.4, .8, (-4, -5, 6)); [box((26, 1.6, .06), (0, -4 + j * 1.6, -.03), m=m('#7cc858' if j % 2 else '#6cba4c', bump=.6, scale=24, rough=.8), bevel=.01) for j in range(9)]; L_ = m('#ffffff', rough=.8); ring(2.4, .05, (0, .4, .0), m=L_, scale=(1, .8, .3)); box((20, .1, .03), (0, .4, .0), m=L_, bevel=.01)
    for r in range(6): box((26, 1.0, .7 + r * .7), (0, 10.4 + r, .35 + r * .35), m=m('#c9d4ea' if r % 2 else '#b8c5e0', bump=.1), bevel=.03); R.seed(r); [ball(.24, (x + R.uniform(-.12, .12), 10.1 + r, 1.0 + r * .7), m(R.choice((RED, YEL, BLU, PIN, GRN, PUR, ORA, '#fff4e0')), rough=.8)) for x in np.arange(-10.5, 10.6, .62)]
    N = m('#ffffff', rough=.4); tube([(-2.2, 8.4, 0), (-2.2, 8.4, 2.1), (2.2, 8.4, 2.1), (2.2, 8.4, 0)], .08, N, steps=1); [tube([(x, 8.8, 0), (x, 8.5, 2.1)], .012, N) for x in np.arange(-2.1, 2.2, .3)]; [tube([(-2.2, 8.7, z), (2.2, 8.7, z)], .012, N) for z in np.arange(.3, 2.1, .3)]; [(tube([(s * 8.4, 11, 0), (s * 8.4, 11, 7.6)], .12, m('#8a94a8')), box((1.8, .2, .9), (s * 8.4, 10.8, 7.8), m=m('#fff8d8', emit=1.6), bevel=.05)) for s in (-1, 1)]; cloud(-2.6, 20, 9, 1.7, e=.3); cloud(4, 21, 10, 1.3, e=.3)
@scene
def farm():
    begin('#6cbcf2', '#b8e2fb', '#fff4d6', '#fff0c8', 3.3, .75, (-4, -4, 5)); ground(roll(1.0), m('#8ccb58', bump=.5, scale=14, var=.2)); [hill(x, y, r, h, m(c)) for x, y, r, h, c in ((-8, 18, 9, 4, '#a5d977'), (7, 20, 10, 4.6, '#c8de7a'), (0, 25, 10, 4.6, '#d9e8a0'))]; [tube([(-9 + 0 * i, 9 + i * .7, .55), (-3, 9.5 + i * .7, .5), (2, 9 + i * .7, .5)], .14, m('#e8c04a', bump=1, scale=9)) for i in range(5)]
    box((3.4, 2.6, 2.6), (-5.6, 7.6, 1.3), m=m('#c94a3e', bump=.4, scale=5), bevel=.04); plate([(-2.1, 0), (2.1, 0), (1.3, 1.3), (0, 1.9), (-1.3, 1.3)], 2.9, m('#8a4a42', bump=.5), .05, (-5.6, 7.6, 2.55)); box((1.3, .1, 1.6), (-5.6, 6.26, .8), m=m('#fff4e2'), bevel=.03); [tube([(-6.2, 6.18, z), (-5.0, 6.18, 1.6 - z)], .05, m('#c94a3e')) for z in (.05, 1.55)]; cone(.85, .85, 3.6, (-8.2, 8.2, 1.8), m=m('#dfe6ee', bump=.2)); ball(.86, (-8.2, 8.2, 3.6), m('#9fb4cc', metal=.4, rough=.4))
    F = m('#fff8ea', rough=.7); [box((.16, .12, 1.0), (x, 4.6, .5), m=F, bevel=.03) for x in np.arange(-9, 9.1, 1.0) if abs(x) > 1.4]; [box((7.4, .08, .14), (s * 5.4, 4.55, z), m=F, bevel=.02) for s in (-1, 1) for z in (.4, .78)]; tree(6.4, 7, 1.7, ('#6fb845', '#86cb52', '#5aa53f')); tree(8.6, 9, 1.7, ('#7cc24b', '#62ae42')); flowers(120, (YEL, PIN, '#ffffff'), (-7, 7), (1, 4.2)); grass(700, '#6fb041', (-8, 8), (1.4, 5)); cloud(-2.5, 17, 7, 1.6, e=.3); cloud(4.5, 18, 8, 1.2, e=.3)
@scene
def jungle():
    begin('#8fdcae', '#c8f0b8', '#f8ffd8', '#fff4c0', 3.4, .75, (3, -3, 6)); ground(roll(.8), m('#6aa84a', bump=.8, scale=12, var=.25)); R.seed(5)
    for i in range(16): x = R.uniform(3.4, 9.5) * (1 if i % 2 else -1); y = R.uniform(4, 14); tube([(x, y, -.1), (x + R.uniform(-.4, .4), y, 4), (x, y, 9)], [.42, .3, .34], m(('#7a5a3a', '#8a6844')[i % 2], bump=1, scale=5)); ball(1, (x, y, 7.6), m(('#3f9a4a', '#58b04c', '#7cc258')[i % 3], bump=1, scale=4, var=.3), (2.4, 1.6, 1.5))
    for i in range(26): x = R.uniform(2.6, 8.8) * (1 if i % 2 else -1); y = R.uniform(1.8, 7); s = R.uniform(.9, 1.7); [tube([(x, y, 0), (x + math.cos(a) * .5 * s, y + math.sin(a) * .4 * s, .8 * s), (x + math.cos(a) * 1.15 * s, y + math.sin(a) * .8 * s, .45 * s)], [.05, .22 * s, .02], m(('#3f9a4a', '#66bb52', '#2f8a58')[i % 3], bump=.3), flat=.22) for a in np.arange(7) * .9]
    [tube([(x, 5, 9), (x + .6, 5, 5.6), (x + 1.6, 5, 5.2), (x + 2.6, 5, 9)], .07, m('#4f8a3c')) for x in (-5.6, -2.2, 1.0, 3.6)]; [ball(.16, (R.uniform(-8, 8), R.uniform(3, 7), R.uniform(.5, 1.4)), m(R.choice((PIN, ORA, YEL, '#e23b78')), rough=.5)) for _ in range(40)]; box((3.0, .5, 6), (0, 15, 2.6), m=m('#bfeaf4', rough=.1, coat=1, emit=.35, bump=1.4, scale=2), bevel=.2); [ball(.8, (x, 13.8, .1), m('#ffffff', emit=.2)) for x in (-1.4, -.5, .5, 1.4)]; grass(700, '#4f9a3c', (-8, 8), (1.6, 5))
@scene
def camp():
    begin('#10184a', '#2a3a86', '#7a5ca8', '#a9b8ff', 1.2, .95, (-3, -2, 5)); ground(roll(.8), m('#3a5a72', bump=.6, scale=12, var=.2)); stars_(260, (3, 13), 16, 26); ball(1.0, (-5.6, 22, 9.4), m('#fff3cc', emit=1.6)); [hill(x, y, r, h, m(c)) for x, y, r, h, c in ((-8, 19, 9, 4.4, '#2c4482'), (8, 21, 10, 5.4, '#384f98'))]; turned([(2.6, .0), (2.5, .03), (.01, .035)], m('#8a6a5a', rough=1, bump=.7, scale=10), (0, .4, .0))
    for i in range(16): s_ = 1 if i % 2 else -1; tree(s_ * R.uniform(4.2, 9.5), R.uniform(4, 11), R.uniform(1.5, 2.5), ('#2a5a6c', '#34687a', '#24505f'), kind='pine')
    for x, y, c in ((-5.0, 3.8, '#e8863a'), (5.2, 4.0, '#5a8ae0')): turned([(1.3, 0), (.08, 2.2)], m(c, bump=.2, emit=.15), (x, y, 0), steps=1, seg=6); plate([(0, 1.5), (-.4, 0), (.4, 0)], .05, m('#ffd98a', emit=1.8), .02, (x * .985, y - 1.12, .02), (math.pi / 2 - .5, 0, 0)); glow((x, y - 1.6, .6), '#ffc56a', 60, .3)
    glow((0, .2, 1.2), '#ff9a3a', 520, .5); glow((0, -2.5, 2.6), '#ffb56a', 160, 1); [ball(.035, (R.uniform(-6, 6), R.uniform(1, 6), R.uniform(.4, 3.4)), m('#ffe88a', emit=8)) for _ in range(46)]; grass(600, '#4a7286', (-8, 8), (2.4, 5))
@scene
def desert():
    begin('#58b4ee', '#bfe4f4', '#fff0c8', '#ffe8b8', 3.6, .75, (-4, -4, 5)); ground(lambda x, y: max(0, y - 1.5) * .07 * (1.2 + math.sin(x * .4 + y * .5)) + .02 * math.sin(y * 7 + x), m('#f0cf8c', bump=.4, scale=16, var=.08)); [hill(x, y, r, h, m('#eec27a')) for x, y, r, h in ((-9, 17, 9, 3.4), (8, 19, 10, 3.8))]; [cone(r, .02, h, (x, y, h / 2 - .1), (0, 0, .5), m('#e0b064', bump=.7, scale=8, var=.12), 4, .02) for x, y, r, h in ((-3.4, 15, 4.4, 5), (3.8, 18, 5.2, 6))]
    for x, y, s in ((-6.4, 5.4, 1.3), (6.8, 5.8, 1.5)): T = Vector((x + .5, y, 2.4 * s)); tube([(x, y, -.1), (x + .3, y, 1.1 * s), T], [.18 * s, .13 * s, .11 * s], m('#a9764a', bump=1, scale=9)); [tube([T, T + Vector((math.cos(a) * .6, math.sin(a) * .4, .3)) * s, T + Vector((math.cos(a) * 1.3, math.sin(a) * .7, -.35)) * s], [.05, .2, .02], m('#4fa84a'), flat=.25) for a in np.arange(8) * math.pi / 4]
    ball(1, (6.0, 3.4, .0), m('#58c0dc', rough=.05, coat=1), (1.7, .8, .04)); cloud(4, 20, 9, 1.2, e=.3)
@scene
def market():
    begin('#4a4a9c', '#c88ab8', '#ffd9a0', '#ffd0a0', 2.6, .9, (3, -4, 5)); ground(lambda x, y: 0, m('#d9b896', bump=.9, scale=5, var=.12)); hill(-7, 19, 9, 4, m('#9a7ab8')); hill(8, 21, 10, 5, m('#b88ab0'))
    for x, y, a in ((-7.0, 5.4, RED), (-3.7, 7.4, TEA), (3.7, 7.4, PUR), (7.0, 5.4, ORA)):
        W = m('#a9764a', bump=.4); box((2.6, 1.0, .9), (x, y, .45), m=W, bevel=.05); [tube([(x + s * 1.25, y - .4, 0), (x + s * 1.25, y - .4, 2.4)], .07, W) for s in (-1, 1)]; [tube([(x - 1.4 + i * .35, y + .5, 3.0), (x - 1.4 + i * .35, y - .4, 2.7), (x - 1.4 + i * .35, y - 1.0, 2.15)], .19, m((a, '#fff4e2')[i % 2], rough=.8), flat=.35) for i in range(9)]; [ball(.17, (x - 1.0 + (i % 6) * .4, y - .2 + .3 * (i // 6), 1.0 + .1 * (i // 6)), m(R.choice((RED, YEL, GRN, ORA, PUR, PIN)), rough=.3, coat=.5)) for i in range(12)]; ball(.18, (x, y - .9, 1.9), m('#ffe6a0', emit=2.2)); glow((x, y - 1.4, 1.8), '#ffd08a', 70, .3)
    swags(5.2, 5.4, (RED, YEL, BLU, PIN, GRN), 17, 9.5); house(0, 11, 2.6, 3.0, '#f7e0c0', BLU); [ball(.09, (x, 5.2, 4.2 - .5 * math.cos((x % 3 - 1.5) / 1.5 * 1.57)), m('#fff0a8', emit=4)) for x in np.arange(-8, 8.1, .5)]
@scene
def studio():
    begin('#cfe6fb', '#e8f3fc', '#fff6e2', '#fff0d2', 2.6, 1.0, (4, -5, 6)); floor('#d9c3a4', '#cfb797'); wall('#d8e6ee'); rug('#fff0d4', '#ec7aa8', 3.1); arch(0, 6.15, 2.0, 5.0, .9, '#d8f0ff', 1.2, '#fff8ea'); R.seed(8)
    for x, z, w, h, a, b in ((-6.8, 3.6, 2.0, 1.6, '#9fd6f4', GRN), (-4.1, 4.2, 1.5, 1.9, '#ffe2a0', RED), (4.1, 3.6, 1.7, 1.5, '#f7c8dc', PUR), (6.8, 4.1, 2.1, 1.8, '#bfe8d0', ORA)): box((w, .12, h), (x, 6.2, z), m=m('#c98a4b', bump=.3), bevel=.05); box((w - .3, .14, h - .3), (x, 6.16, z), m=m(a), bevel=.01); ball(1, (x, 6.1, z - h * .2), m(b), (w * .32, .06, h * .16)); ball(1, (x + w * .18, 6.1, z + h * .15), m(YEL), (.2, .05, .2))
    [(box((3.6, .9, 1.0), (s * 6.4, 5.4, .5), m=m('#8fb8d8', bump=.15), bevel=.05), [cone(.18, .2, .42, (s * 6.4 - 1.4 + i * .55, 5.3, 1.22), m=m((RED, YEL, BLU, GRN, PIN, PUR)[i], rough=.3, coat=.5)) for i in range(6)]) for s in (-1, 1)]; [ball(1, (R.uniform(-5.6, 5.6), R.uniform(-1, 4.6), .02), m(R.choice((RED, YEL, BLU, GRN, PIN, PUR)), rough=.3), (R.uniform(.08, .22), R.uniform(.08, .2), .02)) for _ in range(26)]
def castle_more():
    box((30, .3, 12), (0, 7.45, 5.5), m=m('#dccbb8', bump=.25, scale=4), bevel=.02); [box((1.16, 1.16, .1), (i * 1.2, j * 1.2, -.06), m=m('#c98a86' if (i + j) % 2 else '#f3e2d2', rough=.28, coat=.5, bump=.05), bevel=.02) for i in range(-9, 10) for j in range(-4, 6) if abs(i) > 4]
    for s_ in (-1, 1): [(cone(.36, .33, 8, (s_ * 5.4, y, 4), m=m('#e6d6c4', bump=.3, scale=5)), cone(.46, .46, .16, (s_ * 5.4, y, .08), m=m('#f0b83a', rough=.3, metal=.8))) for y in (3, 6)]; plate([(-.5, 0), (.5, 0), (.5, -2.2), (0, -2.8), (-.5, -2.2)], .02, m(TEA if s_ < 0 else RED, rough=.85, bump=.4, scale=30), .012, (s_ * 4.0, 6.9, 5.0)); plate(round_star(.3, .16), .03, m('#f0b83a', rough=.3, metal=.8), .02, (s_ * 4.0, 6.82, 3.8))
def crystal_more():
    box((40, .4, 16), (0, 13.6, 5), m=m('#33297a', bump=1, scale=2, var=.3)); R.seed(9)
    for i in range(30): x = (1 if i % 2 else -1) * R.uniform(4.6, 9.6); y = R.uniform(4, 12); h = R.uniform(1, 3.4); tube([(x, y, -.1), (x + R.uniform(-.4, .4), y, h)], [h * .14, h * .02], m(('#7fe6ff', '#c79bff', '#ff9fd8', '#8fb4ff')[i % 4], rough=.08, coat=1, emit=.45, bump=0), seg=6, steps=1)
    [ball(1, (x, 11, 10.5), m('#2a2066', bump=1, scale=2, var=.3), (3, 2, 2.4)) for x in np.arange(-13, 14, 4)]
MORE = {'castle': castle_more, 'crystal': crystal_more, 'night': lambda: stars_(260, (1, 14), 22, 26), 'jungle': lambda: [ball(1, (x, 14.2, z), m('#7cc258' if k % 2 else '#58b04c', bump=1, scale=4, var=.3), (.9, .7, .7)) for k, (x, z) in enumerate(((-1.7, 1.2), (1.7, 1.6), (-1.6, 3.4), (1.6, 3.8), (-1.2, 5.6), (0, 6), (1.2, 5.7), (-1.8, 4.6), (1.8, 2.7)))]}
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; only = next((x[5:].split(',') for x in a if x.startswith('only=')), [n for n in SC if not n.startswith('gm_')]); os.makedirs(a[0], exist_ok=True); p, q = next(((int(v) for v in x[5:].split('/')) for x in a if x.startswith('part=')), (0, 1))
    for n, VIEW in [(n, v) for v in next((x[5:].split(',') for x in a if x.startswith('view=')), ['a']) for n in only][p::q]:
        try: R.seed(7); SC[n](); MORE.get(n, lambda: None)(); bpy.context.scene.render.filepath = f"{a[0]}/{n}{'' if VIEW == 'a' else '-' + VIEW}.png"; bpy.ops.render.render(write_still=True); print('PLACE', n, VIEW, flush=True)
        except Exception: import traceback; traceback.print_exc()
