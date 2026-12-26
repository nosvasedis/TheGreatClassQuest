"""pack.py <pngdir> <scenedir> <assets/heroes> : the shipped pictures.
<name>.webp = three bands under each other (light, colours, fixed); book.json = where each stands on the 1080 paper, at SCALE.
scene-<name>.webp ; thumbs-<slot>.webp = the choices of the Forge in a row of 144-pixel squares, listed in book.json."""
import sys, os, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ThreadPoolExecutor
from look import *
SCALE = .74; PAD = 1
def shrink(im, w, h): return im.resize((max(1, round(w * SCALE)), max(1, round(h * SCALE))), Image.LANCZOS)
def one(a):
    d, n, out = a; im = Image.open(f'{d}/{n}.png').convert('RGBA'); x, y, w, h = json.load(open(f'{d}/{n}.json')); light, mask, fix = [im.crop((0, h * i, w, h * i + h)) for i in range(3)]
    al = np.asarray(light.getchannel('A'), np.float32) / 255; k = shrink(Image.fromarray((al * 255).astype(np.uint8)), w, h); W0, H0 = k.size
    def band(b):   # colours are averaged by how solid they are, so edges never go dark
        c = np.asarray(b.convert('RGB'), np.float32); ch = [np.asarray(Image.fromarray(c[..., i] * al).resize((W0, H0), Image.LANCZOS), np.float32) for i in range(3)]; q = np.maximum(np.asarray(Image.fromarray(al).resize((W0, H0), Image.LANCZOS), np.float32), 1e-3); return np.clip(np.stack(ch, -1) / q[..., None], 0, 255)
    A = np.asarray(k); parts = []
    if n == 'gm_beard_stubble':
        # A soft undercoat with scattered bristles, baked once at the shipped pixel scale.
        rng = np.random.default_rng(42)
        grain = rng.random(A.shape)
        A = (A * np.where(grain > .81, 1, .36 + .23 * grain)).astype(np.uint8)
    for i, b in enumerate((light, mask, fix)):
        c = band(b); c[A < 3] = 0; parts.append(np.dstack([c, np.where(A < 3, 0, A) if i == 0 else np.where(A < 3, 0, 255)]).astype(np.uint8))
    s = Image.fromarray(np.vstack(parts)); s.save(f'{out}/{n}.webp', quality=86, alpha_quality=92, method=6); return n, [round(x, 1), round(y, 1), w, h, W0, H0]
if __name__ == '__main__':
    d, sc, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); names = sorted(os.path.basename(p)[:-4] for p in glob.glob(d + '/*.png'))
    if '--only' in sys.argv:   # new pictures beside the old ones: pack.py <png> <scenes> <out> --only gm_ (or several beginnings: hat_a,hat_b)
        pre = sys.argv[sys.argv.index('--only') + 1]; book = json.load(open(out + '/book.json')); new = [n for n in names if n.startswith(tuple(pre.split(',')))]
        with ThreadPoolExecutor(12) as ex: book['at'].update(ex.map(one, [(d, n, out) for n in new]))
        for p in glob.glob(f'{sc}/{pre}*.png'): Image.open(p).convert('RGB').resize((800, 800), Image.LANCZOS).save(f'{out}/scene-{os.path.basename(p)[:-4]}.webp', quality=80, method=6)
        json.dump(book, open(out + '/book.json', 'w'), separators=(',', ':')); print('added', len(new)); sys.exit()
    if '--thumbs' in sys.argv: at = json.load(open(out + '/book.json'))['at']   # only the small pictures again
    else:
        with ThreadPoolExecutor(12) as ex: at = dict(ex.map(one, [(d, n, out) for n in names]))
    for p in glob.glob(sc + '/*.png'): Image.open(p).convert('RGB').resize((800, 800), Image.LANCZOS).save(f'{out}/scene-{os.path.basename(p)[:-4]}.webp', quality=80, method=6)
    thumbs = {}; T = 144; tint = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'thumbs.json'))); own = tint.pop('own', {})
    for slot, c in tint.items():
        l = [n for n in names if n.startswith(slot + '_') and not n.startswith(('hairback', 'eyes_joy', 'eyes_blink')) and not n.endswith('_wide') and n != 'ears_mane' and not n.startswith('body_seashell_')]; S = Image.new('RGBA', (T * len(l), T), (0, 0, 0, 0))
        for i, n in enumerate(l):
            c = own.get(n, tint[slot]); im, xy = layer(d, n, c)
            back = 'hairback_' + n[5:]
            if slot == 'hair' and back in at: b, bxy = layer(d, back, c); x0, y0 = min(xy[0], bxy[0]), min(xy[1], bxy[1]); F = Image.new('RGBA', (max(xy[0] + im.width, bxy[0] + b.width) - x0, max(xy[1] + im.height, bxy[1] + b.height) - y0)); F.alpha_composite(b, (bxy[0] - x0, bxy[1] - y0)); F.alpha_composite(im, (xy[0] - x0, xy[1] - y0)); im = F
            if slot == 'body' and 'top_' + n[5:] in at: t, txy = layer(d, 'top_' + n[5:], c); x0, y0 = min(xy[0], txy[0]), min(xy[1], txy[1]); F = Image.new('RGBA', (max(xy[0] + im.width, txy[0] + t.width) - x0, max(xy[1] + im.height, txy[1] + t.height) - y0)); F.alpha_composite(im, (xy[0] - x0, xy[1] - y0)); F.alpha_composite(t, (txy[0] - x0, txy[1] - y0)); im = F
            im = im.convert('RGBa'); im.thumbnail((T - 12, T - 12), Image.LANCZOS); im = im.convert('RGBA'); S.alpha_composite(im, (i * T + (T - im.width) // 2, (T - im.height) // 2))
        S.save(f'{out}/thumbs-{slot}.webp', quality=84, method=6); thumbs[slot] = [n[len(slot) + 1:] for n in l]
    json.dump(dict(scale=SCALE, at=at, thumbs=thumbs), open(f'{out}/book.json', 'w'), separators=(',', ':')); print(len(at), sum(os.path.getsize(p) for p in glob.glob(out + '/*')) / 1e6, 'MB')
