"""One look at many pictures: python tools/page-art/sheet.py <folder> <out.jpg> [cell] [cols]"""
import sys, glob, os
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]; T = int(sys.argv[3]) if len(sys.argv) > 3 else 110; C = int(sys.argv[4]) if len(sys.argv) > 4 else 14
f = sorted(glob.glob(os.path.join(src, '*.png')) + glob.glob(os.path.join(src, '*.webp'))); im = Image.new('RGB', (T * C, (T + 12) * -(-len(f) // C)), '#e9e2d2'); d = ImageDraw.Draw(im)
for i, p in enumerate(f):
    q = Image.open(p).convert('RGBA'); q.thumbnail((T - 6, T - 6)); x, y = i % C * T, i // C * (T + 12); im.paste(q, (x + (T - q.width) // 2, y + T - 3 - q.height), q); d.text((x + 3, y + T), os.path.basename(p).rsplit('.', 1)[0], fill='#33284f')
im.save(out, quality=88)
