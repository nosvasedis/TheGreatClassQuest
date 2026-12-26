"""parade.py <pngdir> <recipes.json> <out.png> [cols] [cell] : whole heroes side by side."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
from concurrent.futures import ProcessPoolExecutor
SH = {'head': .5, 'ears': .15, 'top': .3, 'hold': .35, 'armL': .35, 'armR': .35}
def hero(a):
    d, r, cell = a; st = []
    for part, l in r['parts']:
        for i, (n, t, *o) in enumerate(l):
            o = o[0] if o else {}; k = dict(shade=o.get('shade', SH.get(part, 0) if i == 0 else 0)); c = o.get('cut')
            if c: k['cut'] = lambda W, H, c=c: (lambda x, y: np.where(np.abs(x - c['cx']) < c['rx'], y > c['cy'] + c['ry'] * np.sqrt(np.clip(1 - ((x - c['cx']) / c['rx']) ** 2, 0, 1)), y > c['cy']))(*np.meshgrid(np.arange(W), np.arange(H)))
            st.append((n, t, k))
    return compose(d, st, (190, 210, 234, 255)).convert('RGB').resize((cell, cell), Image.LANCZOS)
if __name__ == '__main__':
    d, rec, out = sys.argv[1:4]; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6; cell = int(sys.argv[5]) if len(sys.argv) > 5 else 270; R = json.load(open(rec, encoding='utf8'))
    S = Image.new('RGB', (cols * cell, -(-len(R) // cols) * cell))
    with ProcessPoolExecutor(8) as ex:
        for i, im in enumerate(ex.map(hero, [(d, r, cell) for r in R])): S.paste(im, (i % cols * cell, i // cols * cell))
    S.save(out)
