"""sheet.py <pngdir> <out.png> <pattern> [cols] [cell]: the pieces alone, in sample colours."""
import sys, glob, os, fnmatch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
from PIL import ImageDraw
d, out, pat = sys.argv[1:4]; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6; cell = int(sys.argv[5]) if len(sys.argv) > 5 else 260
T = {'head_human': ['#c98a62'], 'head': ['#e8752a', '#fff2df', '#7a3b2c'], 'ears': ['#e8752a', '#fff2df', '#f2a08a'], 'hair': ['#6b3d24', '#e84f6a'], 'default': ['#4a63c9', '#2b3a7a', '#e8a13c', '#c98a62']}
names = sorted(os.path.basename(p)[:-4] for p in glob.glob(d + '/*.png') if any(fnmatch.fnmatch(os.path.basename(p)[:-4], q) for q in pat.split(',')))
S = Image.new('RGB', (cols * cell, -(-len(names) // cols) * (cell + 16)), (176, 196, 222)); g = ImageDraw.Draw(S)
for i, n in enumerate(names):
    t = next((T[k] for k in T if n.startswith(k)), T['default']); im, _ = layer(d, n, t); im.thumbnail((cell - 8, cell - 8), Image.LANCZOS); x, y = i % cols * cell, i // cols * (cell + 16); S.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im); g.text((x + 4, y + cell), n, fill=(20, 20, 50))
S.save(out); print(len(names), S.size)
