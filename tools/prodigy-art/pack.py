"""tools/prodigy-art/pack.py: packs the pictures of gallery.py into assets/prodigy-hall/*.avif, and paints the small
month windows of the year row from the Home village's own pictures.

    python tools/prodigy-art/pack.py RENDERED_DIR
"""
import os
import sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'prodigy-hall')
SRC = sys.argv[1]
MONTHS = ['september', 'october', 'november', 'december', 'january', 'february', 'march', 'april', 'may', 'june', 'summer']
# The part of the bay a garland covers, as shares of its width and height (styles/prodigy_hall.css: .pgy-garland).
GARLAND = (.07, .02, .635, .78)
SKY = {'day': ((74, 156, 226), (206, 236, 252)), 'golden': ((232, 140, 110), (255, 224, 160)), 'night': ((18, 20, 66), (74, 72, 150))}
os.makedirs(OUT, exist_ok=True)


def save(im, name, quality):
    path = os.path.join(OUT, name + '.avif')
    im.save(path, quality=quality, speed=4)
    print(name, im.size, os.path.getsize(path) // 1024, 'kB')


for name in sorted(os.listdir(SRC)):
    kind = name.split('-')[0]
    if not name.endswith('.png') or kind not in ('bay', 'stand', 'pillar', 'garland'):
        continue
    im = Image.open(os.path.join(SRC, name)).convert('RGBA')
    if kind == 'garland':
        w, h = im.size
        im = im.crop((round(w * GARLAND[0]), round(h * GARLAND[1]), round(w * GARLAND[2]), round(h * GARLAND[3])))
    if kind == 'stand':
        im = im.resize((630, 929), Image.LANCZOS)
    save(im, name[:-4], {'bay': 58, 'stand': 62, 'pillar': 50, 'garland': 50}[kind])

# Eleven little views side by side: the land of each month under its sky.
for light, (top, foot) in SKY.items():
    row = Image.new('RGB', (150 * len(MONTHS), 180))
    for i, month in enumerate(MONTHS):
        sky = Image.new('RGB', (1, 180))
        for y in range(180):
            t = min(1, y / 110)
            sky.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, foot)))
        view = sky.resize((150, 180)).convert('RGBA')
        land = Image.open(os.path.join(ROOT, 'assets', 'home-village', f'realm-{month}-{light}.avif')).convert('RGBA')
        w, h = land.size
        land = land.crop((round(w * .235), 0, round(w * .235) + round(h * .72 * 150 / 145), round(h * .72))).resize((150, 145), Image.LANCZOS)
        view.alpha_composite(land, (0, 35))
        row.paste(view.convert('RGB'), (150 * i, 0))
    save(row, f'months-{light}', 55)
