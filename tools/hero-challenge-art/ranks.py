"""Hero's Challenge, step 2: the settings a Hero Class emblem is worn in, one per rank and class colour.
blender -b --factory-startup -P tools/hero-challenge-art/ranks.py -- <outdir> [quick] [only=guardian-3,...]
The rule a child can see: bronze, silver, gold with laurel, then silk and a jewel, then wings and a crown when the path
is finished. A fulfilled Legend has the sun behind it. The page lays the class's own emblem on the enamel (ui/heroRankBadge.mjs)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from podium import *

# enamel light, enamel deep: each class's own aura, as its trees and windows wear it
AURA = {'guardian': ('#2fbf6b', '#0d6b38'), 'sage': ('#a45cf0', '#5a1fa8'), 'paladin': ('#3f86ee', '#1a3fa0'), 'artificer': ('#f2982b', '#a84a0a'),
        'scholar': ('#28b1cd', '#0b6280'), 'vanguard': ('#1fb096', '#075a50'), 'nomad': ('#7a62ea', '#38249a'), 'patron': ('#f2527e', '#a3163f')}
METALS = {0: '#a98a6c', 1: '#d98548', 2: '#d3dcee', 3: '#ffc23d', 4: '#ffc23d', 5: '#ffc93f', 6: '#ffd257'}
ROT = (math.pi / 2, 0, 0)


def enamel(light, deep, dull=False):
    m = mat('enamel', light, rough=.5 if dull else .16, coat=0 if dull else .8); nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.12, -.18, 0); mp.inputs['Scale'].default_value = (.62, .62, .62)
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*hexc(deep), 1); ramp.color_ramp.elements[1].color = (*hexc(light), 1); ramp.color_ramp.elements[1].position = .62
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], g.inputs['Vector']); nt.links.new(g.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], p.inputs['Base Color'])
    return m


def feather(x, z, turn, L, wide, m, y):
    o = leaf(x, z, turn, L, wide, m, y); return o


def wings(m, shade, R=1.0):
    """Two wings opened wide behind the ring: a long row, a short row over it."""
    for side in (1, -1):
        for i in range(6): feather(side * (R * .62), -.35 + i * .17, side * math.radians(104 - i * 13), 1.75 - .02 * abs(i - 3) * 6 - (5 - i) * .11, .2, shade, .32 - i * .03)
        for i in range(5): feather(side * (R * .6), -.1 + i * .17, side * math.radians(94 - i * 13), 1.2 - (4 - i) * .09, .19, m, .1 - i * .03)


def crown(m, gem, z=1.36, s=1.0):
    pts = [(-.62, 0), (-.74, .62), (-.36, .3), (0, .84), (.36, .3), (.74, .62), (.62, 0)]
    extrude_shape([(x * s, y * s) for x, y in pts], .22, m, bevel=.05, loc=(0, -.12, z)); box((1.32 * s, .36, .2 * s), (0, -.14, z + .02), m=m, bevel=.08)
    for x, y in ((-.74, .66), (0, .9), (.74, .66)): ball(.115 * s, (x * s, -.12, z + y * s), m)
    ball(.13 * s, (0, -.36, z + .3 * s), gem, scale=(1, .6, 1.2))


def rays(m, n=16, r0=1.0, r1=1.72, y=.42):
    pts = []
    for i in range(n * 2): a = math.pi / 2 + i * math.pi / n; r = (r1 if i % 4 == 0 else r1 * .9) if i % 2 == 0 else r0 * 1.18; pts.append((r * math.cos(a), r * math.sin(a)))
    extrude_shape(pts, .04, m, bevel=.03, loc=(0, y, 0))


def tails(m, hem):
    """Two silk tails under the ring, in the class's own colour."""
    for side in (1, -1):
        turn = side * math.radians(24)
        pts = [(-.33, 0), (.33, 0), (.36, -1.42), (0, -1.12), (-.36, -1.42)]
        o = extrude_shape([(x, y) for x, y in pts], .03, m, bevel=.03, loc=(side * .34, .2, -.62), rot=(math.pi / 2, -turn, 0))
        for x in (-.27, .27): c, s_ = math.cos(turn), math.sin(turn); tube([(side * .34 + x * c + -y * s_, .13, -.62 + y * c + x * s_) for y in (0, -.4, -.8, -1.26)], .03, hem)


def setting(cls, tier):
    """tier 0 not ranked yet; 1-5 the ranks; 6 a fulfilled Legend."""
    reset(70); light, deep = AURA[cls]; me = metal('m', METALS[tier], .5 if tier == 0 else .2); dull = tier == 0
    if dull: light, deep = [mix_hex(c, '#9a92a8', .45) for c in (light, deep)]
    cyl(1.0, .2, (0, 0, 0), ROT, enamel(light, deep, dull)); torus(1.03, .1 if dull else .12, (0, -.1, 0), ROT, me)
    if tier == 1:
        for k in range(4): a = math.pi / 4 + k * math.pi / 2; ball(.13, (1.06 * math.cos(a), -.16, 1.06 * math.sin(a)), me)
    if tier == 2:      # silver with four points, like a compass
        for k in range(4): leaf(1.0 * math.cos(k * math.pi / 2), 1.0 * math.sin(k * math.pi / 2), math.pi / 2 - k * math.pi / 2, .5, .24, me, .02)
        for k in range(4): a = math.pi / 4 + k * math.pi / 2; ball(.115, (1.05 * math.cos(a), -.16, 1.05 * math.sin(a)), me)
    if tier == 3: laurel(1.28, me, n=6, L=.5, wide=.17, y=.12); ball(.13, (0, -.1, -1.28), me)
    if tier == 4:
        tails(velvet('v', light, deep), metal('hem', '#ffc93f', .28)); laurel(1.28, me, n=6, L=.5, wide=.17, y=.12); gem = mat('gem', light, rough=.06, coat=1, emit=.25)
        ball(.24, (0, -.2, 1.14), metal('claw', METALS[4], .2), scale=(1, .5, 1.12)); ball(.17, (0, -.34, 1.14), gem, scale=(1, .55, 1.2)); ball(.13, (0, -.1, -1.28), me)
    if tier >= 5:
        white = mat('feather', '#fff6e2', rough=.42, coat=.3) if tier == 5 else mat('feather', '#fffdf4', rough=.3, coat=.5, emit=.1); gold = metal('gf', '#ffcf5a', .28)
        tails(velvet('v', light, deep), metal('hem', '#ffc93f', .28)); wings(white, gold); crown(me, mat('gem', '#e8264f' if tier == 5 else '#4fd8ff', rough=.05, coat=1, emit=.3), z=1.08, s=.86)
        ball(.15, (0, -.14, -1.1), me)
        if tier == 6:
            rays(metal('ray', '#f0a02a', .34), r1=2.12, n=20)
            for k in range(8): a = math.pi / 8 + k * math.pi / 4; ball(.085, (1.02 * math.cos(a), -.24, 1.02 * math.sin(a)), mat(f'd{k}', '#8fe9ff', rough=.03, coat=1, emit=.35), scale=(1, .6, 1))
    set_world((.8, .78, .95), .75); area((-4, -6, 6), (0, 0, 0), 3.2, 430, (1, .95, .86)); area((5, -4, 1), (0, 0, 0), 3, 130, (.8, .84, 1)); area((0, -5, -6), (0, 0, 0), 5, 90, (1, .85, .8))
    front_camera(4.6, 384); shoot(f'{cls}-{tier}')


def mix_hex(a, b, k):
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02x}' for i in (1, 3, 5))


for cls in AURA:
    for tier in range(7):
        if want(f'{cls}-{tier}') or (ONLY and cls in ONLY): setting(cls, tier)
