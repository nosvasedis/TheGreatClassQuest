"""What a finished Rescue leaves in the Home village: the little carousel, the lighthouse, Eldhorn himself;
or, when it was lost, the same thing grey (and Eldhorn still in his ice).
blender -b --factory-startup -P tools/rescue-art/keepsake.py -- <outdir> [quick]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import square as S
import harbour as H
import eldhorn; eldhorn.DRESS = 'winter'
from square import *


def ice(w=2.5, d=2.2, h=4.6):
    m = bpy.data.materials.new('ice'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*hexc('#9fd6f4'), 1); b.inputs['Roughness'].default_value = .1; b.inputs['Alpha'].default_value = .42; r = random.Random(4)
    for x, y, a, k in ((0, 0, 0, 1), (-1.0, .3, -.12, .72), (1.05, .25, .14, .62), (.2, .9, .05, .85)): o = box((w * (.62 if x else 1), d * .8, h * k), (x, y, h * k / 2), (0, a, r.uniform(-.2, .2)), m, .34)
    for x in (-1.4, 0, 1.3): ball(.55, (x, -.7, .02), M('#f4f9ff', .7), (1.3, .8, .4), seg=32)


def shoot_one(name, fn, mid, k, live):
    reset(130); CACHE.clear(); S.CACHE.clear(); S.LIVE = live; fn(); set_world((.62, .74, 1), .8); area((-5 * k, -6 * k, mid + 7 * k), (0, 0, mid), 3 * k, 1000 * k * k, (1, .92, .78)); area((5 * k, -5 * k, mid + 2 * k), (0, 0, mid), 5 * k, 300 * k * k, (.8, .88, 1)); area((2 * k, 6 * k, mid + 5 * k), (0, 0, mid), 3 * k, 520 * k * k, (.8, .86, 1))
    camera((-3.2 * k, -12 * k, mid + 3.8 * k), (0, 0, mid), fov=22, size=(520, 600)); shoot(name)


def frozen(): S.LIVE = True; eldhorn.deer(); e, _ = group('ice', lambda: ice(2.9, 3.4, 5.4)); e.location = (0, -.5, 0)


if __name__ == '__main__':
    shoot_one('keep-carnival-won', lambda: carousel((0, 0, 0)), 2.9, 1.75, True); shoot_one('keep-carnival-lost', lambda: carousel((0, 0, 0)), 2.9, 1.75, False)
    shoot_one('keep-summer-won', lambda: H.lighthouse(6, True), 4.0, 2.2, True); shoot_one('keep-summer-lost', lambda: H.lighthouse(6, False), 4.0, 2.2, False)
    shoot_one('keep-winter-won', eldhorn.deer, 2.55, 1.42, True); shoot_one('keep-winter-lost', frozen, 2.75, 1.6, True)
