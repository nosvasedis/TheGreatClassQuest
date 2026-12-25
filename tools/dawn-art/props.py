"""The lantern, the sun medal, the turning crown and the first ray of Hero of the Day.
Usage: blender -b --factory-startup -P tools/dawn-art/props.py -- <outdir> [quick] [lantern medal crown ray]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ceremony-art'))
from kit import *
from mathutils import Matrix

GOLD, GEMS = '#f3a521', ('#d11f3a', '#1f7ae0', '#12a56b')


def gold(rough=.22):
    return mat('gold', GOLD, rough, .94, bump=.04, scale=5)


def stage(size, ortho, elev=0, world=.55, power=1.0, shift=(0, 0)):
    set_world((.72, .74, .95), world)
    e = math.radians(elev)
    camera((0, -20 * math.cos(e), 20 * math.sin(e)), (0, 0, 0), ortho=ortho, size=size, shift=shift)
    studio(1.0, power=power)
    card = mat('card', (1, .93, .8), emit=2.2)
    for loc, s in (((-7, -6, 5), (3, .1, 5)), ((8, -5, 2), (1.2, .1, 6))):
        o = box(s, loc, (0, 0, math.atan2(loc[0], -loc[1])), card, 0); o.visible_camera = False


def flat_ring(profile, m, seg=160):
    """A ring that faces us: [(radius, how far it comes forward)...]."""
    o = lathe(profile, m, seg=seg); o.rotation_euler = (math.pi / 2, 0, 0)
    return o


def lantern():
    """A round lantern with an open window: the child's portrait shines behind it."""
    sc = reset(260); g = gold()
    flat_ring([(1.50, .1), (1.52, .3), (1.6, .42), (1.72, .46), (1.84, .42), (1.94, .28), (1.98, 0), (1.9, -.2), (1.5, -.2), (1.50, .1)], g)
    flat_ring([(1.46, .1), (1.5, .2), (1.54, .1), (1.5, 0), (1.46, .1)], mat('rose', '#ffdf8f', .15, .95))
    for i in range(24):
        a = 2 * math.pi * i / 24; ball(.062, (1.73 * math.cos(a), -.45, 1.73 * math.sin(a)), g, seg=16)
    roof = mat('roof', '#4a3fae', .3, .35, coat=.8)
    lathe([(1.05, 0), (1.1, .05), (1.02, .14), (.8, .3), (.5, .62), (.3, .8), (.0, .86)], roof, (0, 0, 1.74), sub=1)
    lathe([(1.02, -.07), (1.16, -.05), (1.2, .03), (1.14, .1), (1.02, .1)], g, (0, 0, 1.74))
    for i in range(9):
        a = math.pi + math.pi * i / 8; ball(.085, (1.14 * math.cos(a), 1.14 * math.sin(a), 1.68), g, seg=16)
    ball(.17, (0, 0, 2.66), g); torus(.2, .055, (0, 0, 2.98), (math.pi / 2, 0, 0), g)
    lathe([(.75, .08), (.8, .02), (.62, -.12), (.3, -.24), (.16, -.4), (0, -.46)], g, (0, 0, -1.84), sub=1)
    ball(.13, (0, 0, -2.4), mat('gem', GEMS[0], .06, coat=1, emit=.3), (1, 1, 1.25))
    for s in (-1, 1):
        tube([(s * 1.96, 0, .35), (s * 2.2, 0, .1), (s * 2.08, 0, -.28), (s * 2.3, 0, -.45)], .065, g, radii=[1, 1, .9, .5])
        ball(.1, (s * 2.32, 0, -.47), g, seg=16)
    stage((440, 520), 6.1, shift=(0, .045)); shoot('lantern')


def medal():
    """The medal of the day: a golden sun with an open heart, wide enough for a portrait."""
    sc = reset(280); g = gold(); deep = mat('deep', '#c9771a', .3, .92, bump=.05, scale=6)
    for i in range(32):
        a = 2 * math.pi * i / 32; big = i % 2 == 0
        if big: pts = [(-.3, 1.9), (-.2, 2.55), (0, 3.35), (.2, 2.55), (.3, 1.9)]
        else: pts = [(-.17, 1.9), (-.13, 2.4), (.05, 2.82), (.13, 2.35), (.17, 1.9)]
        o = extrude_shape(pts, .1, g if big else deep, .06, rot=(math.pi / 2, 0, 0)); o.location = (0, .1 if big else .22, 0)
        o.matrix_world = Matrix.Translation((0, .1 if big else .22, 0)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    flat_ring([(1.62, .1), (1.64, .34), (1.72, .5), (1.86, .56), (2.02, .52), (2.12, .38), (2.2, .34), (2.28, .24), (2.3, 0), (2.2, -.1), (1.62, -.1), (1.62, .1)], g)
    flat_ring([(1.57, .12), (1.62, .24), (1.67, .12), (1.62, 0), (1.57, .12)], mat('rose', '#fff0b8', .12, .95))
    for i in range(48):
        a = 2 * math.pi * i / 48; ball(.05, (2.17 * math.cos(a), -.37, 2.17 * math.sin(a)), g, seg=14)
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8; ball(.115, (1.88 * math.cos(a), -.55, 1.88 * math.sin(a)), mat('gem', GEMS[i % 2], .06, coat=1, emit=.35), (1, .7, 1), seg=24)
    stage((820, 820), 7.0); shoot('medal')


def crown():
    """Twelve steps of one third of a turn: the crown looks the same every 120 degrees, so it can spin for ever."""
    for step in range(12):
        sc = reset(120); g = gold(.2); turn = math.radians(120) * step / 12
        lathe([(1.5, -.95), (1.68, -.95), (1.76, -.85), (1.72, -.72), (1.64, -.66), (1.66, -.42), (1.74, -.34), (1.78, -.24), (1.68, -.16), (1.5, -.16), (1.5, -.95)], g)
        ball(1.42, (0, 0, -.12), mat('velvet', '#4535a8', .75, bump=.1, scale=9, vary=.2), (1, 1, .72))
        N = 12
        for i in range(N):
            a = 2 * math.pi * i / N + turn; kind = i % 4; big = kind == 0; mid = kind == 2
            h = 1.75 if big else 1.2 if mid else .72; w = .46
            o = extrude_shape([(-w, 0), (-w * .62, h * .4), (-w * .3, h * .78), (0, h), (w * .3, h * .78), (w * .62, h * .4), (w, 0)], .06, g, .045)
            o.location = (1.62 * math.cos(a), 1.62 * math.sin(a), -.26); o.rotation_euler = (math.pi / 2 + .14, 0, a + math.pi / 2)
            r = 1.62 + (h + .1) * .14
            if big: ball(.21, (r * math.cos(a), r * math.sin(a), h - .1), mat('pearl', '#fff6e2', .1, coat=1, sss=.3, emit=.25))
            else: ball(.15 if mid else .1, (r * math.cos(a), r * math.sin(a), h - .14), g)
            gem = mat('gem', GEMS[(0, 1, 2, 1)[kind]], .05, coat=1, emit=.35)
            ball(.17 if big else .12, (1.73 * math.cos(a), 1.73 * math.sin(a), -.54), gem, (1, 1, 1.15))
            if big: ball(.15, (1.76 * math.cos(a), 1.76 * math.sin(a), .4), gem, (1, 1, 1.4))
        stage((360, 330), 4.9, elev=9, shift=(0, .075)); shoot('crown-%02d' % step)


todo = [a for a in ARGS[1:] if a != 'quick'] or ['lantern', 'medal', 'crown']
for n in todo: globals()[n]()
