"""Puts sky, square and characters together for judging. python tools/rescue-art/compose.py <rendered-dir> <out-dir>"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
A, O = sys.argv[1:3]; W, H = 1920, 914; os.makedirs(O, exist_ok=True); g = np.random.default_rng(4)


def sky():
    y = np.linspace(0, 1, H)[:, None]; stops = [(0, (38, 30, 98)), (.1, (78, 52, 150)), (.18, (158, 88, 176)), (.26, (240, 138, 158)), (.34, (255, 190, 150)), (1, (255, 200, 150))]
    im = np.stack([np.interp(y[:, 0], [s[0] for s in stops], [s[1][k] for s in stops]) for k in range(3)], 1)[:, None, :].repeat(W, 1)
    im += g.normal(0, .8, im.shape); o = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).convert('RGBA')
    s = Image.new('RGBA', (W, H)); p = s.load()
    for _ in range(120): x, z = g.integers(W), int(g.random() ** 1.6 * H * .13); p[int(x), z] = (255, 246, 220, int(g.integers(90, 255)))
    o.alpha_composite(s.filter(ImageFilter.GaussianBlur(1.1))); o.alpha_composite(s); d = Image.new('RGBA', (W * 2, H * 2)); q = np.zeros((H * 2, W * 2, 4), np.uint8)
    Y, X = np.mgrid[0:H * 2, 0:W * 2]; m = np.clip(66 - np.hypot(X - 1180, Y - 130), 0, 1); q[..., :3] = (255, 243, 214); q[..., 3] = (m * 255).astype(np.uint8); moon = Image.fromarray(q).resize((W, H), Image.LANCZOS)
    glow = moon.filter(ImageFilter.GaussianBlur(26)); o.alpha_composite(glow); o.alpha_composite(glow); o.alpha_composite(moon); return o


def put(base, name, height, cx, foot, flip=False, dim=1.0):
    """Stands a figure on the stones, with a soft shadow under its feet."""
    i = Image.open(f'{A}/{name}.png').convert('RGBA'); i = i.crop(i.getbbox()); i = i.resize((round(i.width * height / i.height), height), Image.LANCZOS)
    if flip: i = i.transpose(Image.FLIP_LEFT_RIGHT)
    w = i.width; s = np.zeros((H, W, 4), np.uint8); Y, X = np.mgrid[0:H, 0:W]; r = np.hypot((X - cx) / (w * .40), (Y - foot + height * .028) / (height * .055)); s[..., :3] = (38, 16, 58); s[..., 3] = (np.clip(1 - r, 0, 1) ** .7 * 175).astype(np.uint8)
    base.alpha_composite(Image.fromarray(s).filter(ImageFilter.GaussianBlur(7))); base.alpha_composite(i, (round(cx - w / 2), foot - height))


def scene(square, cast, out):
    b = sky(); sq = Image.open(f'{A}/{square}.png').convert('RGBA'); b.alpha_composite(sq.resize((W, H), Image.LANCZOS))
    # light air between the far roofs and us
    for c in cast: put(b, *c)
    v = np.zeros((H, W, 4), np.uint8); Y, X = np.mgrid[0:H, 0:W]; v[..., :3] = (30, 12, 60); v[..., 3] = (np.clip(np.hypot((X - W / 2) / W * 1.5, (Y - H / 2) / H * 1.35) - .62, 0, 1) * 150).astype(np.uint8)
    b.alpha_composite(Image.fromarray(v)); b.convert('RGB').save(f'{O}/{out}.png')


if __name__ == '__main__':
    scene('square', [], '1-square-in-the-week'); scene('square-won', [], '2-square-won')
    scene('square', [('eldhorn', 700, 420, 890), ('thief', 560, 1500, 886)], '3-eldhorn-and-the-thief')
    scene('square-won', [('eldhorn', 700, 420, 890), ('thief-bare', 560, 1500, 886)], '4-unmasked')
    for n in ('thief', 'thief-bare', 'eldhorn'):
        i = Image.open(f'{A}/{n}.png').convert('RGBA'); Y, X = np.mgrid[0:i.height, 0:i.width]; t = np.clip(1 - np.hypot(X / i.width - .5, Y / i.height - .5) * 1.3, 0, 1)[..., None]
        b = Image.fromarray((np.array([52, 38, 104]) * (1 - t) + np.array([150, 96, 176]) * t).astype(np.uint8)).convert('RGBA'); b.alpha_composite(i); b.convert('RGB').save(f'{O}/{n}.png')
