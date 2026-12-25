"""Soft light drawn with numpy: spotlight cones, sun rays and round glows, as PNG strips.
blender -b --factory-startup -P tools/ceremony-art/light.py -- outdir   (or any Python with numpy + ffmpeg)"""
import os, sys, subprocess
import numpy as np
out = sys.argv[sys.argv.index('--') + 1]


def save(name, rgb, a):
    h, w = a.shape; im = np.zeros((h, w, 4), np.uint8); noise = np.random.default_rng(4).random((h, w)) - .5
    im[..., :3] = rgb; im[..., 3] = np.clip(a * 255 + noise, 0, 255)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-i', '-', os.path.join(out, name + '.png')], input=im.tobytes(), check=True)


def beam(w=420, h=900):
    y, x = np.mgrid[0:h, 0:w]; t = y / h; half = (.06 + .36 * t) * w; d = np.abs(x - w / 2) / half
    core = np.exp(-(d * 1.35) ** 2.6); fall = (1 - t) ** .5 * .55 + .28; head = np.clip(t / .12, 0, 1) ** 1.5; foot = np.clip((1 - t) / .22, 0, 1)
    edge = np.clip((w / 2 - np.abs(x - w / 2)) / 30, 0, 1)
    return core * fall * head * foot * edge


def rays(n=640, k=14):
    y, x = np.mgrid[0:n, 0:n] - (n - 1) / 2; r = np.hypot(x, y) / (n / 2); a = np.arctan2(y, x); g = np.random.default_rng(9); v = np.zeros((n, n))
    for i in range(k):
        c = 2 * np.pi * i / k + g.uniform(-.09, .09); w = g.uniform(.055, .12); reach = g.uniform(.75, 1.0)
        d = np.angle(np.exp(1j * (a - c))); v += np.exp(-(d / w) ** 2) * np.clip(1 - r / reach, 0, 1) ** 1.25 * g.uniform(.6, 1)
    return np.clip(v * np.clip(r / .12, 0, 1) + np.exp(-(r / .3) ** 2) * .55, 0, 1)


save('light-beam', (255, 246, 220), beam()); save('light-beam-violet', (222, 210, 255), beam())
R = rays()
for name, c in (('gold', (255, 226, 130)), ('silver', (226, 236, 255)), ('bronze', (255, 190, 130)), ('violet', (214, 196, 255))): save('light-rays-' + name, c, R * .8)
