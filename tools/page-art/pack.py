"""Writes assets/pages/ from the renders: python tools/page-art/pack.py <props folder> <places folder>
Things are cropped to themselves (their feet are the lower edge); features/livingPage/things.data.mjs holds their shapes.
wash.webp is the torn watercolour edge every page picture has."""
import glob, os, random, sys
from PIL import Image, ImageChops, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'assets', 'pages'); os.makedirs(OUT, exist_ok=True); shape = {}
for p in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    im = Image.open(p).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()); im.thumbnail((340, 340), Image.LANCZOS); n = os.path.basename(p)[:-4]; shape[n] = round(im.width / im.height, 3); im.save(os.path.join(OUT, f'{n}.webp'), quality=84, method=6)
for p in sorted(glob.glob(os.path.join(sys.argv[2], '*.png'))): Image.open(p).convert('RGB').resize((1320, 880), Image.LANCZOS).save(os.path.join(OUT, f'at-{os.path.basename(p)[:-4]}.webp'), quality=80, method=6)
random.seed(4); W, H = 900, 600; field = Image.new('L', (W, H), 0)
def cloudy(c): q = Image.new('L', (W // c + 2, H // c + 2)); q.putdata([random.randrange(256) for _ in range(q.width * q.height)]); return q.resize((W, H), Image.BICUBIC)
noise = ImageChops.add(ImageChops.add(cloudy(90).point(lambda v: v * .5), cloudy(34).point(lambda v: v * .27)), ImageChops.add(cloudy(12).point(lambda v: v * .14), cloudy(4).point(lambda v: v * .07)))
near = Image.new('L', (W, H)); near.putdata([min(255, min(x, W - 1 - x, y, H - 1 - y) * 4) for y in range(H) for x in range(W)])
edge = ImageChops.subtract(near, noise.point(lambda v: v * .62), 1, 10).point(lambda v: min(255, int(v * 7))); inner = ImageChops.subtract(near, noise.point(lambda v: v * .9), 1, 0).point(lambda v: 214 + min(41, int(v * .6)))
m = Image.new('RGBA', (W, H)); m.putalpha(ImageChops.multiply(edge, inner).filter(ImageFilter.GaussianBlur(.8))); m.save(os.path.join(OUT, 'wash.webp'), quality=80)
with open(os.path.join(ROOT, 'features', 'livingPage', 'things.data.mjs'), 'w', encoding='utf8', newline='\n') as f: f.write('// Written by tools/page-art/pack.py: width / height of every picture in assets/pages/.\nexport const SHAPES = ' + str(shape).replace("'", '').replace(' ', '') .replace(',', ', ') + ';\n')
print(len(shape), 'things', sum(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT)) // 1024, 'KiB')
