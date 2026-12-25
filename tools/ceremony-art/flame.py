"""A looping flame as one strip of frames: plain heat values (0-1), so the app can paint it in the month's own fire colours."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
FR, W, H = 20, 120, 200
rng = np.random.default_rng(5)


def noise(px, py, pt, x, y, t):
    """Smooth value noise, looping in y (period py) and t (period pt)."""
    g = np.random.default_rng(px * 97 + py * 31 + pt).random((pt, py, px + 2))
    xi, yi, ti = np.floor(x).astype(int), np.floor(y).astype(int), np.floor(t).astype(int)
    fx, fy, ft = x - xi, y - yi, t - ti
    s = lambda a: a * a * (3 - 2 * a)
    fx, fy, ft = s(fx), s(fy), s(ft)
    out = 0
    for dt in (0, 1):
        for dy in (0, 1):
            for dx in (0, 1):
                out = out + g[(ti + dt) % pt, (yi + dy) % py, np.clip(xi + dx, 0, px + 1)] * (fx if dx else 1 - fx) * (fy if dy else 1 - fy) * (ft if dt else 1 - ft)
    return out


SS = 2
yy, xx = np.mgrid[0:H * SS, 0:W * SS]
u = xx / (W * SS) * 2 - 1
v = 1 - yy / (H * SS)                     # 0 at the coals, 1 at the tip
strip = np.zeros((H, W * FR), np.float32)
for k in range(FR):
    p = k / FR
    n1 = noise(4, 4, 3, (u + 1) * 2, (v * 2.0 - p * 4) % 4, np.full_like(u, p * 3))
    n2 = noise(9, 8, 4, (u + 1) * 4.4, (v * 4.6 - p * 8) % 8, np.full_like(u, p * 4))
    sway = (n1 - .5) * 1.15 * v ** 1.1 + (n2 - .5) * .42 * v + .08 * math.sin(2 * math.pi * p) * v
    x = u + sway
    width = .62 * np.clip(v / .16, 0, 1) ** .5 * np.clip(1 - v, 0, 1) ** .85 + .02
    body = 1 - np.abs(x) / width
    lick = body + (n2 - .5) * 1.2 * v + (n1 - .5) * .7 * v - .55 * v ** 2.2
    heat = np.clip(lick * 1.25 + .06, 0, 1) * np.clip(v / .05, 0, 1) * np.clip((1 - v) / .1, 0, 1) * np.clip((1 - np.abs(u)) / .08, 0, 1)
    heat = heat * heat * (3 - 2 * heat)
    strip[:, k * W:(k + 1) * W] = heat.reshape(H, SS, W, SS).mean((1, 3))
im = bpy.data.images.new('f', W * FR, H, alpha=False)
px = np.ones((H, W * FR, 4), np.float32)
px[..., :3] = strip[::-1, :, None]
im.colorspace_settings.name = 'Non-Color'
im.pixels = px.ravel(); im.filepath_raw = os.path.join(OUT, 'flame.png'); im.file_format = 'PNG'; im.save(); print('SHOT flame')
