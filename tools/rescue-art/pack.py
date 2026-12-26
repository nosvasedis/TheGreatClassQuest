"""Turns the renders into the app's pictures (assets/rescue) and writes features/rescue/places.mjs.
python tools/rescue-art/pack.py <rendered-dir> <carnival|summer|winter|cast|guests|theatre|crowd|ways|keepsakes> ..."""
import sys, os, json, re, numpy as np
from PIL import Image, ImageFilter
A, KINDS = sys.argv[1], sys.argv[2:]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); O = os.path.join(ROOT, 'assets', 'rescue')
W, H = 1920, 914; g = np.random.default_rng(4)
SCENES = {'carnival': 'square', 'summer': 'harbour', 'winter': 'mountain'}
# sky: (stops for the lost place, stops for the saved place); a stop is (height, rgb)
SKY = {
    'carnival': ([(0, (34, 32, 66)), (.12, (66, 60, 104)), (.24, (112, 98, 138)), (.36, (150, 128, 156)), (1, (150, 128, 156))], [(0, (38, 30, 98)), (.1, (78, 52, 150)), (.18, (158, 88, 176)), (.26, (240, 138, 158)), (.34, (255, 190, 150)), (1, (255, 200, 150))]),
    'summer': ([(0, (120, 134, 158)), (.2, (164, 176, 192)), (.4, (206, 212, 218)), (1, (214, 218, 222))], [(0, (46, 132, 214)), (.16, (104, 182, 236)), (.3, (190, 228, 240)), (.4, (255, 232, 190)), (1, (255, 232, 190))]),
    'winter': ([(0, (26, 34, 78)), (.2, (58, 76, 130)), (.42, (128, 150, 192)), (1, (150, 170, 206))], [(0, (20, 24, 84)), (.14, (52, 54, 142)), (.28, (120, 96, 182)), (.42, (240, 160, 168)), (.55, (178, 136, 196)), (.72, (104, 96, 172)), (1, (62, 60, 126))]),
}


def sky(season, saved, w=W, h=H, moonlit=True):
    y = np.linspace(0, 1, h); s = SKY[season][saved]; im = np.stack([np.interp(y, [a for a, _ in s], [c[k] for _, c in s]) for k in range(3)], 1)[:, None, :].repeat(w, 1); im += g.normal(0, .8, im.shape)
    o = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).convert('RGBA'); day = season == 'summer'; r = np.random.default_rng(9)
    if not day:
        n = 140 if saved else 50; t = Image.new('RGBA', (w, h)); p = t.load()
        for _ in range(n): x, z = r.integers(w), int(r.random() ** 1.6 * h * .2); p[int(x), z] = (255, 246, 220, int(r.integers(90, 255) * (1 if saved else .5)))
        o.alpha_composite(t.filter(ImageFilter.GaussianBlur(1.1))); o.alpha_composite(t)
    cx, cy, rad, col = {'carnival': (1580 * w / W, 118 * h / H, 36 * h / H, (255, 243, 214)), 'summer': (1500 * w / W, 120 * h / H, 46 * h / H, (255, 250, 224)), 'winter': (1430 * w / W, 120 * h / H, 40 * h / H, (255, 243, 214))}[season]
    Y, X = np.mgrid[0:h * 2, 0:w * 2]; m = np.clip(rad * 2 - np.hypot(X - cx * 2, Y - cy * 2), 0, 1); q = np.zeros((h * 2, w * 2, 4), np.uint8); q[..., :3] = col; q[..., 3] = (m * (255 if saved else 120)).astype(np.uint8)
    if not moonlit or (season == 'carnival' and not saved): return o
    disc = Image.fromarray(q[..., 3]).resize((w, h), Image.LANCZOS)
    # The colour stays whole and only the alpha is blurred: blurring all four channels gave a black ring.
    def lit(alpha, c=col): im = Image.new('RGBA', (w, h), c + (0,)); im.putalpha(alpha); return im
    moon = lit(disc); glow = lit(disc.filter(ImageFilter.GaussianBlur(26 if not day else 44)), (255, 236, 170) if day else col); o.alpha_composite(glow); o.alpha_composite(moon)
    if saved: o.alpha_composite(glow)
    return o


def fog(im, k=.62):
    """The Forgetting Fog: long soft banks of mist, thickest over the water and the far houses."""
    w, h = im.size; r = np.random.default_rng(21); m = np.zeros((h, w))
    for step, a in ((9, 1), (18, .5), (36, .25)): m += a * np.array(Image.fromarray((r.random((step, step)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float) / 255
    m = (m - m.min()) / (m.max() - m.min()); y = np.linspace(0, 1, h)[:, None]; a = np.clip((.35 + .8 * m) * (.5 + .75 * np.exp(-((y - .46) / .2) ** 2)) * k, 0, .88)
    o = np.zeros((h, w, 4), np.uint8); o[..., :3] = (226, 231, 238); o[..., 3] = (a * 255).astype(np.uint8); im.alpha_composite(Image.fromarray(o, 'RGBA').filter(ImageFilter.GaussianBlur(9)))


def load(n): return Image.open(f'{A}/{n}.png').convert('RGBA')
def save(im, path, q=82, **k): p = os.path.join(O, path); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, 'WEBP', quality=q, method=6, **k); print(path, im.size, os.path.getsize(p) // 1024, 'KB')


def scene(season):
    base = SCENES[season]; lost = sky(season, 0); s = load(base + '-grey').resize((W, H), Image.LANCZOS); lost.alpha_composite(s); fog(lost) if season == 'summer' else None; won = sky(season, 1); land = load(base + '-won').resize((W, H), Image.LANCZOS); won.alpha_composite(land)
    save(lost.convert('RGB'), f'{season}/lost.webp', 80); save(won.convert('RGB'), f'{season}/saved.webp', 80)
    ids = np.array(load(base + '-id').resize((W, H), Image.NEAREST)); part = np.where(ids[..., 3] > 128, np.round(ids[..., 0] / 16), 0).astype(int); ground = (ids[..., 2] > 128) & (ids[..., 3] > 128); rgb = np.array(won.convert('RGB')); places = []
    for i in list(range(1, 13)) + [13]:
        solid = Image.fromarray(((part == i) & ~ground).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)); a = np.array(solid).astype(float)
        soft = np.array(Image.fromarray(((part == i) & ground).astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(26))).astype(float) * 1.25; soft[~ground] = 0; a = np.clip(np.maximum(a, soft), 0, 255)
        ys, xs = np.nonzero(a > 5)
        if not len(ys): places.append(None); continue
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; im = np.dstack([rgb, a.astype(np.uint8)])[y0:y1, x0:x1]; save(Image.fromarray(im, 'RGBA'), f'{season}/' + ('heart' if i == 13 else f'part-{i:02d}') + '.webp', 78, alpha_quality=80)
        by, bx = np.nonzero((part == i) & ~ground); 
        if len(by) < 50: by, bx = np.nonzero(part == i)
        places.append(dict(x=round(x0 / W * 100, 2), y=round(y0 / H * 100, 2), w=round((x1 - x0) / W * 100, 2), h=round((y1 - y0) / H * 100, 2), tx=round(float(np.median(bx)) / W * 100, 2), ty=round(float(np.percentile(by, 34)) / H * 100, 2)))
    write_places(season, places)


def write_places(season, places):
    p = os.path.join(ROOT, 'features', 'rescue', 'places.mjs'); old = {}
    if os.path.exists(p): old = json.loads(re.search(r'PLACES = (\{.*\});', open(p, encoding='utf8').read(), re.S).group(1))
    old[season] = dict(corners=places[:12], heart=places[12])
    body = json.dumps(old, separators=(', ', ': ')).replace('"corners"', '\n    "corners"').replace('{"x"', '\n      {"x"').replace('"heart"', '\n    "heart"')
    open(p, 'w', encoding='utf8', newline='\n').write('// Generated by tools/rescue-art/pack.py. Where each class\'s part stands in its season\'s picture, in percent of 1920 x 914:\n// x y w h = the cut-out picture, tx ty = where its name hangs.\nexport const PLACES = ' + body + ';\n')


def cut(im, pad=6): b = im.getbbox(); return im.crop((max(0, b[0] - pad), max(0, b[1] - pad), min(im.width, b[2] + pad), min(im.height, b[3] + pad)))


def figure(name, out, h):
    i = cut(load(name)); save(i.resize((round(i.width * h / i.height), h), Image.LANCZOS), out, 86)


def frame(name, season, out, q=78):
    s = sky(season, 1, 1600, 762); s.alpha_composite(load(name).resize((1600, 762), Image.LANCZOS)); save(s.convert('RGB'), out, q)


for k in KINDS:
    if k in SCENES: scene(k)
    if k in ('summer', 'winter'):
        frame(f'fork-{k}', k, f'{k}/fork.webp', 74)
        for n in range(7): frame(f'build-{k}-{n}', k, f'{k}/build-{n}.webp')
    if k == 'keepsakes':
        for f in sorted(os.listdir(A)):
            if f.startswith('keep-'): i = cut(load(f[:-4]), 2); save(i.resize((260, round(i.height * 260 / i.width)), Image.LANCZOS), f'keepsakes/{f[5:-4]}.webp', 86)
    if k == 'ways':
        for f in sorted(os.listdir(A)):
            if f.startswith('way-'):
                i = cut(load(f[:-4]), 4); z = 340 / max(i.size); i = i.resize((round(i.width * z), round(i.height * z)), Image.LANCZOS); o = Image.new('RGBA', (360, 360)); o.alpha_composite(i, ((360 - i.width) // 2, 350 - i.height)); save(o, f'ways/{f[4:-4]}.webp', 84)
    if k == 'cast':
        for n in ('thief', 'thief-bare', 'eldhorn', 'eldhorn-winter', 'eldhorn-summer'): figure(n, f'cast/{n}.webp', 900)
    if k == 'guests':
        for f in sorted(os.listdir(A)):
            if f.startswith('guest-'): i = load(f[:-4]).crop((60, 20, 530, 610)); save(i.resize((351, 440), Image.LANCZOS), f'guests/{f[6:-4]}.webp', 84)
    if k == 'theatre':
        st = load('theatre-stage'); b = st.getbbox(); st = st.crop(b); save(st.resize((1500, round(st.height * 1500 / st.width)), Image.LANCZOS), 'carnival/theatre.webp', 84)
        for n in ('left', 'right'):
            c = load('theatre-' + n).crop(b); q = c.getbbox(); print(n, [round(v, 2) for v in (q[0] / c.width * 100, q[1] / c.height * 100, (q[2] - q[0]) / c.width * 100, (q[3] - q[1]) / c.height * 100)]); c = c.crop(q); save(c.resize((round(c.width * 1500 / st.width * .7), round(c.height * 1500 / st.width * .7)), Image.LANCZOS), f'carnival/curtain-{n}.webp', 80)
    if k == 'crowd':
        s = sky('carnival', 1, moonlit=False); s.alpha_composite(load('crowd').resize((W, H), Image.LANCZOS)); save(s.convert('RGB').resize((1600, 762), Image.LANCZOS), 'carnival/crowd.webp', 74)
