"""Step 2 of 2: presses the Hero Seals in wax (assets/hero-seals/*.avif) from the emblem heights.

For each seal: <id>.avif, the pressed wax, lit from the upper left, its emblem raised out of the die (the
rare ones gilded, on a silk ribbon); and <id>-blind.avif, the same die pressed into bare paper without
wax, as light and shade only, so it sits on any page. Also stamp.avif, the brass seal stamp.
Needs numpy, scipy and Pillow 11.3+. Not part of the build.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

WORK = Path(sys.argv[1] if len(sys.argv) > 1 else 'seal-art-work')
OUT = Path(__file__).resolve().parents[2] / 'assets' / 'hero-seals'
N = 768          # drawn at
SIZE = 288       # saved at
LIGHT = np.array([-0.48, -0.62, 0.62])
LIGHT = LIGHT / np.linalg.norm(LIGHT)

yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)


def blur(a, s):
    return gaussian_filter(a, s, mode='nearest')


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(hexa):
    return np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def seed_of(text):
    h = 0x811C9DC5
    for c in text:
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    return h


# The die's own outline, one per family, as a radius for every angle (1 = the round die).
DIES = {
    'virtue': lambda a: 1 + 0.050 * np.cos(4 * a + np.pi),
    'milestone': lambda a: np.ones_like(a),
    'path': lambda a: 1.03 * np.cos(np.pi / 8) / np.cos((a + np.pi / 8) % (np.pi / 4) - np.pi / 8),
    'quill': lambda a: 1.05 * np.cos(np.pi / 6) / np.cos((a + np.pi / 2) % (np.pi / 3) - np.pi / 6) * (1 - 0.0) + 0.02,
    'hearth': lambda a: 0.97 + 0.045 * np.abs(np.cos(6 * a)),
    'guild': lambda a: 1 + 0.045 * np.cos(3 * a + np.pi / 2) + 0.02 * np.cos(6 * a),
    'wild': lambda a: 0.97 + 0.065 * (np.arccos(np.cos(8 * a)) / np.pi),
}


def field(spec):
    """Everything about one seal's shape: where the wax is, its height, the die floor, the emblem."""
    rng = np.random.default_rng(seed_of(spec['id']))
    cx, cy = N / 2, N * (0.455 if spec['rare'] else 0.487)
    R = N * (0.395 if spec['rare'] else 0.425)
    dx, dy = xx - cx, yy - cy
    r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
    # Wax that ran out from under the die: a slow swell, a few soft lobes, never two alike.
    edge = np.ones_like(a)
    for k, amp in ((2, 0.020), (3, 0.026), (5, 0.022), (7, 0.018), (9, 0.010), (13, 0.004)):
        edge += amp * rng.uniform(0.55, 1.1) * np.cos(k * a + rng.uniform(0, 2 * np.pi))
    edge = R * edge * 0.95
    inside = edge - r
    wax = smooth(inside, -1.2, 1.2)
    die = R * 0.735 * DIES[spec['family']](a)
    floor = die - r                                   # >0 inside the die
    # Heights in pixels: a fat rounded lip squeezed up round the die, then the flat floor.
    lip = np.sqrt(np.clip(1 - (1 - np.clip(inside / (N * 0.062), 0, 1)) ** 2, 0, 1))
    swell = 0.10 * np.sin(3 * a + rng.uniform(0, 6)) * smooth(r, R * 0.7, R) + 0.05 * np.sin(5 * a + rng.uniform(0, 6)) * smooth(r, R * 0.7, R)
    h = N * 0.050 * lip * (1 + swell)
    h += N * 0.012 * np.exp(-((floor + N * 0.016) / (N * 0.016)) ** 2)
    h -= N * 0.036 * smooth(floor, -N * 0.006, N * 0.012)
    # A fine raised thread inside the die's edge, beaded for the milestones.
    ring = np.exp(-((floor - N * 0.030) / (N * 0.0052)) ** 2)
    if spec['family'] in ('milestone', 'hearth'):
        ring = ring * (0.35 + 0.65 * smooth(np.cos(a * 44), -0.5, 0.4))
    h += N * 0.0085 * ring
    # The emblem, pillowed like a coin's.
    art = Image.open(WORK / f"{spec['id']}.png").convert('L')
    side = int(R * 1.27)
    small = np.asarray(art.resize((side, side), Image.LANCZOS), np.float32) / 255
    m = np.zeros((N, N), np.float32)
    x0, y0 = int(cx - side / 2), int(cy - side / 2)
    m[y0:y0 + side, x0:x0 + side] = small
    solid = m > 0.22
    d = distance_transform_edt(solid)
    pillow = np.sqrt(np.clip(1 - (1 - np.clip(d / (N * 0.017), 0, 1)) ** 2, 0, 1))
    level = blur(m, N * 0.0022)
    relief = pillow * (0.42 + 0.58 * level)
    h += N * 0.0225 * blur(relief, N * 0.0016)
    # Hand-poured: the faintest unevenness.
    noise = blur(rng.standard_normal((N, N)).astype(np.float32), N * 0.02)
    h += noise / (noise.std() + 1e-6) * N * 0.0007
    return dict(wax=wax, h=blur(h, N * 0.0013), relief=blur(relief, 1.2), ring=ring, floor=floor, inside=inside, r=r, R=R, cx=cx, cy=cy)


def normals(h, k=1.0):
    gy, gx = np.gradient(h)
    n = np.stack([-gx * k, -gy * k, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def specular(n, power, light=LIGHT):
    half = light + np.array([0, 0, 1.0])
    half = half / np.linalg.norm(half)
    return np.clip(n @ half, 0, 1) ** power


def ribbon(spec, F):
    """Two silk tails under a rare seal."""
    col = rgb(spec['tint'])
    if col[0] > 0.6 and col[2] < 0.25 and col[1] > 0.5:
        col = rgb('#b3203f')                           # crimson silk under golden wax
    img, alpha = np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32)
    for sgn, tone in ((-1, 0.80), (1, 1.0)):
        t = (yy - F['cy']) / (N * 0.52)                # 0 at the seal, 1 at the tail's end
        mid = F['cx'] + sgn * N * (0.085 + 0.17 * t + 0.012 * np.sin(t * 7))
        half = N * 0.062
        u = (xx - mid) / half
        cut = 0.985 - 0.085 * (1 - np.abs(u))          # swallowtail
        a = smooth(1 - np.abs(u), 0, 0.05) * smooth(cut - t, 0, 0.012) * (t > 0)
        fold = 0.62 + 0.30 * np.sin(u * 1.5 - sgn * 0.5 + t * 5.5) + 0.16 * np.exp(-((u + 0.35 * sgn) / 0.22) ** 2)
        gilt = np.exp(-((np.abs(u) - 0.80) / 0.075) ** 2)
        c = (col * 0.92 + 0.08)[None, None] * (fold * tone)[..., None]
        c = c * (1 - 0.85 * gilt[..., None]) + np.array([0.98, 0.80, 0.42]) * (gilt * (0.55 + 0.5 * fold))[..., None] * 0.85
        c = c * (0.58 + 0.42 * smooth(t, 0.60, 0.80))[..., None]   # in the wax's shade at the top
        img = img * (1 - a[..., None]) + c * a[..., None]
        alpha = alpha + a * (1 - alpha)
    return img, alpha


def pressed(spec):
    F = field(spec)
    n = normals(F['h'], 1.05)
    tint = rgb(spec['tint'])
    grey = tint.mean()
    vivid = np.clip(grey + (tint - grey) * 1.22, 0, 1)
    deep, light = vivid ** 1.35 * 0.40, np.clip(vivid * 0.72 + np.array([1.0, 0.90, 0.80]) * 0.40, 0, 1)
    diff = n @ LIGHT
    wrap = np.clip((diff + 0.35) / 1.35, 0, 1)
    ao = np.clip(1 - np.clip(blur(F['h'], N * 0.012) - F['h'], 0, None) / (N * 0.013), 0.42, 1)
    t = np.clip((wrap - 0.38) / 0.56, 0, 1)[..., None]
    mid = vivid[None, None]
    c = np.where(t < 0.55, deep + (mid - deep) * (t / 0.55), mid + (light - mid) * ((t - 0.55) / 0.45) * 0.85)
    c = c * (0.55 + 0.45 * ao[..., None])
    # Light that travels through the thin edge of the wax, and the sky it mirrors.
    thin = np.exp(-np.clip(F['inside'], 0, None) / (N * 0.022)) * np.clip(n @ np.array([0.5, 0.6, 0.35]), 0, 1)
    c = c + (vivid * 0.75 + 0.12) * (thin * 0.55)[..., None]
    golden_wax = tint[0] > 0.6 and tint[2] < 0.25 and tint[1] > 0.5
    if not spec['rare'] or golden_wax:
        # The raised emblem was brushed with pearl, so it reads from the back of a classroom.
        g = (np.clip(F['relief'] * 1.5, 0, 1) * smooth(F['floor'], 0, N * 0.02))[..., None]
        pearl = np.clip(vivid * 0.34 + np.array([1.0, 0.95, 0.86]) * 0.66, 0, 1)
        c = c * (1 - 0.62 * g) + pearl * np.clip(0.38 + 0.72 * wrap, 0, 1.05)[..., None] * 0.62 * g
    if spec['rare']:
        # Gold leaf on the emblem and the thread (on golden wax the emblem stays pearl).
        g = np.clip(F['relief'] * 1.7, 0, 1) * smooth(F['floor'], 0, N * 0.02) * (0 if golden_wax else 1)
        g = np.maximum(g, F['ring'] * 0.95)[..., None]
        gt = np.clip((n @ LIGHT - 0.10) / 0.86, 0, 1)
        band = 0.5 + 0.5 * np.sin(n[..., 1] * 7.5 + n[..., 0] * 4)
        gold = np.array([0.42, 0.22, 0.03]) + np.array([0.56, 0.55, 0.30]) * gt[..., None] + np.array([0.12, 0.14, 0.16]) * (band * gt)[..., None]
        c = c * (1 - g) + gold * g
    s1, s2 = specular(n, 16), specular(n, 120)
    gloss = specular(n, 46, np.array([0.55, 0.50, 0.45]) / 0.87)
    c = c + (np.array([1.0, 0.95, 0.88]) * 0.20) * (s1 * (0.4 + 0.6 * ao))[..., None] + s2[..., None] * 0.62 + gloss[..., None] * vivid * 0.18
    c = np.clip(c, 0, 1)

    alpha = F['wax']
    img = c
    if spec['rare']:
        rib, ra = ribbon(spec, F)
        shade = 1 - 0.55 * blur(np.roll(np.roll(F['wax'], int(N * 0.018), 0), int(N * 0.008), 1), N * 0.012)[..., None]
        img = rib * shade * (1 - alpha[..., None]) + c * alpha[..., None]
        total = alpha + ra * (1 - alpha)
        img = np.where(total[..., None] > 1e-4, (rib * shade * (ra * (1 - alpha))[..., None] + c * alpha[..., None]) / np.maximum(total, 1e-4)[..., None], 0)
        alpha = total
    # Its soft shadow on whatever it lies on: a close dark one and a wide faint one.
    sh = 0.42 * blur(np.roll(np.roll(alpha, int(N * 0.012), 0), int(N * 0.006), 1), N * 0.008) + 0.26 * blur(np.roll(np.roll(alpha, int(N * 0.026), 0), int(N * 0.012), 1), N * 0.020)
    dark = deep * 0.28
    a = alpha + sh * (1 - alpha)
    out = (img * alpha[..., None] + dark * (sh * (1 - alpha))[..., None]) / np.maximum(a, 1e-4)[..., None]
    save(out, a, OUT / f"{spec['id']}.avif", 74)


def blind(spec):
    """The die pressed into bare paper: only light and shade."""
    F = field(dict(spec, rare=False))
    h = -N * 0.016 * smooth(F['floor'], -N * 0.004, N * 0.014) + N * 0.0075 * F['ring'] + N * 0.0145 * F['relief']
    n = normals(blur(h, N * 0.0016), 1.0)
    s = n @ LIGHT - LIGHT[2]
    warm, lit = np.array([0.36, 0.22, 0.08]), np.array([1.0, 0.995, 0.96])
    a = np.where(s < 0, np.clip(-s * 1.05, 0, 0.62), np.clip(s * 2.1, 0, 0.95))
    a = np.maximum(a, 0)
    floor = 0.065 * smooth(F['floor'], 0, N * 0.01) * (1 - np.clip(F['relief'] * 1.2, 0, 1))
    c = np.where((s < 0)[..., None], warm, lit)
    total = a + floor * (1 - a)
    c = (c * a[..., None] + warm * (floor * (1 - a))[..., None]) / np.maximum(total, 1e-4)[..., None]
    save(c, total, OUT / f"{spec['id']}-blind.avif", 60)


def save(c, a, path, quality, size=(SIZE, SIZE)):
    # Shrunk with its alpha folded in, so no dark fringe creeps into the edge.
    pm = np.dstack([np.clip(c, 0, 1) * a[..., None], a]).astype(np.float32)
    bands = [np.asarray(Image.fromarray(pm[..., i]).resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(bands[3], 0, 1)
    rgb8 = [np.where(al > 0.003, np.clip(b / np.maximum(al, 0.003), 0, 1), 0) for b in bands[:3]]
    im = Image.fromarray((np.dstack(rgb8 + [al]) * 255 + 0.5).astype(np.uint8), 'RGBA')
    im.save(path, quality=quality, speed=2)


def stamp():
    """The seal stamp, turned on a lathe: rosewood grip, gilt collar, brass die. Seen from the side, a little above."""
    H, W = 900, 560
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    t = y / H
    knots = np.array([  # height down the stamp, radius (share of width)
        (0.020, 0.00), (0.024, 0.09), (0.050, 0.185), (0.120, 0.225), (0.190, 0.232), (0.270, 0.195), (0.350, 0.135),
        (0.420, 0.105), (0.480, 0.108), (0.540, 0.140), (0.575, 0.165), (0.580, 0.205), (0.600, 0.222), (0.622, 0.205),
        (0.628, 0.160), (0.650, 0.150), (0.690, 0.170), (0.740, 0.240), (0.775, 0.330), (0.790, 0.372), (0.800, 0.385),
        (0.850, 0.385), (0.862, 0.372), (0.870, 0.36)])
    prof = np.interp(t[:, 0], knots[:, 0], knots[:, 1], left=0, right=0.36)
    prof = np.where(t[:, 0] < 0.55, gaussian_filter(prof, 14), gaussian_filter(prof, 3.2)) * W
    bottom = 0.866 * H
    u = (x - W / 2) / np.maximum(prof[:, None], 1e-3)
    body = smooth(1 - np.abs(u), 0, 0.012) * (y < bottom + 0.075 * W * np.sqrt(np.clip(1 - ((x - W / 2) / (0.36 * W)) ** 2, 0, 1)))
    body = body * (t > 0.022)
    slope = np.gradient(prof)[:, None]
    nx = np.clip(u, -1, 1)
    nz = np.sqrt(np.clip(1 - nx ** 2, 0, 1))
    n = np.stack([nx, -slope * np.ones_like(nx) * 0.9, nz], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    d = np.clip((n @ LIGHT + 0.3) / 1.3, 0, 1)
    grain = 0.5 + 0.5 * np.sin((np.arcsin(nx) * 9 + np.sin(t * 9) * 1.6 + np.sin(t * 31 + nx * 3) * 0.25) * 2.3)
    wood = np.array([0.20, 0.05, 0.045]) + np.array([0.62, 0.24, 0.17]) * d[..., None] - np.array([0.10, 0.05, 0.03]) * (grain * 0.55)[..., None]
    wood += specular(n, 34)[..., None] * 0.55 + specular(n, 7)[..., None] * np.array([0.16, 0.08, 0.06])
    mirror = np.clip(0.5 + 0.5 * np.sin(nx * 5.2 + n[..., 1] * 3.2 + 0.9), 0, 1)
    brass = np.array([0.36, 0.19, 0.03]) + np.array([0.62, 0.54, 0.30]) * (0.62 * d + 0.38 * mirror)[..., None] + specular(n, 40)[..., None] * 0.6
    edge = np.exp(-((1 - np.abs(nx)) / 0.05) ** 2)[..., None]
    brass = brass * (1 - 0.35 * edge)
    lines = sum(np.exp(-((t - k) / 0.0035) ** 2) for k in (0.812, 0.838, 0.690, 0.655))
    brass = brass * (1 - 0.38 * lines[..., None])
    c = np.where((t > 0.572)[..., None], brass, wood)
    c = c * (1 - 0.45 * np.exp(-((t - 0.566) / 0.010) ** 2))[..., None]
    save(np.clip(c, 0, 1), body, OUT / 'stamp.avif', 78, (280, 450))


def one(spec):
    pressed(spec)
    blind(spec)
    return spec['id']


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    specs = json.loads((WORK / 'seals.json').read_text())
    only = set(sys.argv[2:])
    if only:
        specs = [s for s in specs if s['id'] in only]
    if not only or 'stamp' in only:
        stamp()
    with ProcessPoolExecutor(4) as pool:
        for done in pool.map(one, specs):
            print(done, flush=True)
