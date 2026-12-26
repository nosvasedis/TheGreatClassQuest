"""uses.py <assets/heroes>: writes into book.json which of the colours A, B, C each picture really shows,
so the Forge never offers a colour that changes nothing. Run after pack.py."""
import sys, json, numpy as np; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
out = sys.argv[1]; book = json.load(open(out + '/book.json'))
def one(n):
    a = np.asarray(Image.open(f'{out}/{n}.webp').convert('RGBA'), np.float32) / 255; h = a.shape[0] // 3; k = a[:h, :, 3]; lum = a[:h, :, :3].max(-1) ** 2; m = a[h:2 * h, :, :3]; s = [(m[..., i] * k * np.minimum(lum * 3, 1)).sum() / max(k.sum(), 1) for i in range(3)]
    return n, ''.join(c for c, v in zip('ABC', s) if v > .012)
with ThreadPoolExecutor(12) as ex: book['uses'] = dict(ex.map(one, list(book['at'])))
json.dump(book, open(out + '/book.json', 'w'), separators=(',', ':'))
for p in ('hat', 'back', 'prop', 'face', 'hair', 'body'): print(p, {n[len(p) + 1:]: u for n, u in book['uses'].items() if n.startswith(p + '_')})
