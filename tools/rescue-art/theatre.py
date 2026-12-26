"""The little carnival theatre of "Act and guess", and the view for "Ask to discover".
blender -b --factory-startup -P tools/rescue-art/theatre.py -- <outdir> [quick] stage|left|right|crowd"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import square as S
from square import *


def drape(x0, x1, z0, z1, y, m, folds, gather=0):
    def f(u, v):
        x = x0 + (x1 - x0) * u; return (x + gather * math.sin(math.pi * v) * (1 - u if gather < 0 else u), y + .11 * math.sin(u * folds * math.tau) * (.5 + .5 * v) + .03 * math.sin(u * folds * 2.7 * math.tau), z1 - (z1 - z0) * v)
    return sheet(f, 260, 40, m, .02)


def velvet(): return mat('velvet', '#b01e58', .8, vary=.1, scale=3)


def curtain(side):
    """One half of the closed curtain."""
    m = velvet(); g = mat('gold', '#f3b23a', .28, 1); q = -1 if side == 'left' else 1
    drape(q * 3.62, q * -.06, .5, 4.15, -.1, m, 9); tube([(q * 3.62 - q * 3.68 * u, -.1 + .11 * math.sin(u * 9 * math.tau), .56) for u in np.linspace(0, 1, 200)], .05, g)
    for i in range(11): u = (i + .5) / 11; ball(.05, (q * 3.62 - q * 3.68 * u, -.22, .47), g, seg=14)


def stage():
    wd = M('#8a5230', .7, bump=.5, scale=5, vary=.2); g = mat('gold', '#f3b23a', .28, 1); cream = M('#ffefd2', .6); pink = M('#d6246e', .6); vio = M('#5b2a9d', .6); tq = M('#1597a5', .6)
    for i in range(16): box((.52, 3.2, .1), (-4.0 + i * .535, .9, .45), m=wd, bevel=.02)
    box((8.8, .16, .55), (0, -.72, .24), m=vio, bevel=.03)
    for i in range(23): # scallops along the front, footlights above
        x = -4.2 + i * 8.4 / 22; o = extrude_shape([(-.2, .0)] + [(.2 * math.cos(math.pi + math.pi * k / 10), .2 * math.sin(math.pi + math.pi * k / 10)) for k in range(1, 10)] + [(.2, 0)], .05, (pink, cream, tq)[i % 3], .01); o.location = (x, -.83, .5)
        if i % 2 == 0: ball(.085, (x, -.76, .6), M('#ffd27a', .4, emit=1.7), seg=20)
    for q in (-1, 1): # columns with a spiral
        cyl(.3, 4.3, (q * 4.0, -.35, 2.5), m=cream, seg=48); tube([(q * 4.0 + .31 * math.cos(t), -.35 + .31 * math.sin(t), .5 + t * .105) for t in np.linspace(0, 38, 300)], .06, pink)
        for z in (.62, 4.5): torus(.33, .08, (q * 4.0, -.35, z), m=g)
        ball(.27, (q * 4.0, -.35, 4.95), g, seg=32)
    top = [(-4.4, 0), (4.4, 0)] + [(4.4 * math.cos(math.pi * k / 40), .28 + 1.12 * math.sin(math.pi * k / 40)) for k in range(41)]; o = extrude_shape(top, .3, vio, .05); o.location = (0, -.4, 4.35); tube([(x, -.62, 4.35 + z) for x, z in top], .06, g, True)
    for i in range(17): a = math.pi * (i + .5) / 17; ball(.08, (4.12 * math.cos(a), -.63, 4.6 + .98 * math.sin(a)), M('#ffe09a', .4, emit=1.8), seg=16)
    k = face_mask('#fff3df', accent='#d6246e', n=110); k.scale = (.62,) * 3; k.location = (0, -.72, 5.0)
    for q in (-1, 1):
        k = face_mask(('#ffd35c', '#8fe0ea')[q > 0], kind='o' if q < 0 else 'smile', accent='#7a35c4', n=80); k.scale = (.38,) * 3; k.location = (q * 1.55, -.7, 4.86); k.rotation_euler = (0, q * .2, 0)
    sheet(lambda u, v: (-3.8 + 7.6 * u, -.42 + .07 * math.sin(u * 60), 4.42 - v * (.42 + .16 * abs(math.sin(u * math.pi * 6)))), 260, 12, velvet(), .02)
    # painted backdrop: a night with a big moon and paper hills
    sheet(lambda u, v: (-4.2 + 8.4 * u, 2.4, 4.6 - 4.2 * v), 2, 2, mat('night', '#3a2c86', .9, vary=.15, scale=1.2), 0)
    ball(.62, (1.7, 2.3, 3.2), mat('moon', '#ffe9b0', .8, emit=.7), (1, .1, 1)); r = random.Random(4)
    for _ in range(46): x, z = r.uniform(-3.8, 3.8), r.uniform(1.9, 4.3); ball(r.uniform(.02, .05), (x, 2.33, z), M('#ffe9b0', .5, emit=1.5), (1, .3, 1), seg=12)
    for j, (c, y, z, a, b) in enumerate((('#6a52b8', 2.2, 1.75, .3, 1.1), ('#a45cb4', 1.95, 1.4, .24, 1.7), ('#e07aa6', 1.7, 1.0, .2, 2.3))):
        P = [(-4.2 + 8.4 * i / 60, z - .5 + a * math.sin(i / 60 * b * math.tau + j * 1.7)) for i in range(61)]; o = extrude_shape([(-4.2, -1)] + P + [(4.2, -1)], .06, M(c, .85), .01); o.location = (0, y, .5)
    m = velvet()
    for q in (-1, 1):
        def f(u, v, q=q): w = 1.05 * (1 - .62 * math.exp(-((v - .62) / .2) ** 2)) ; return (q * (3.78 - w * u), -.12 + .1 * math.sin(u * 5 * math.tau), 4.35 - 3.8 * v)
        sheet(f, 120, 60, m, .02); torus(.3, .06, (q * 3.55, -.14, 2.0), (0, .2 * q, 0), g, 40)
    point((0, .2, 3.9), 170, (1, .82, .55), .4); point((-2.4, -.5, .8), 40, (1, .7, .5), .3); point((2.4, -.5, .8), 40, (1, .7, .5), .3)


if __name__ == '__main__':
    kind = next(a for a in ARGS if a in ('stage', 'left', 'right', 'crowd')); reset(170); set_world((.30, .27, .62), .62)
    if kind == 'crowd':
        S.WON = True; whole = S.cobbles; S.cobbles = lambda: whole(.25); square(); castle(); sun((math.radians(58), 0, math.radians(-42)), 1.15, (1, .72, .62), .12); area((0, -8, 16), (0, 12, 0), 14, 1500, (.62, .62, 1))
        camera((0, 5.6, 2.7), (0, 20, 2.3), fov=62, size=(1920, 914)); c = bpy.context.scene.camera.data; c.dof.use_dof = True; c.dof.focus_distance = 3; c.dof.aperture_fstop = .9
        for o in list(bpy.data.objects):
            if o.get('part') == 13: o.hide_render = True
        shoot('crowd')
    else:
        stage() if kind == 'stage' else curtain(kind)
        area((-4, -8, 7), (0, 0, 2.5), 4, 900, (1, .86, .68)); area((5, -7, 5), (0, 0, 2.5), 4, 420, (.7, .7, 1)); camera((0, -11, 3.0), (0, 0, 2.95), fov=48, size=(1700, 1080)); shoot('theatre-' + kind)
