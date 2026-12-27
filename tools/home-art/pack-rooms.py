"""Writes assets/home-house/ and features/homeHouse/floors.data.mjs from the renders of rooms.py: python tools/home-art/pack-rooms.py <renders>
The floor under the cards is one picture per room; how dark it lies in each light comes from the room's own front edge."""
import glob, json, os, sys
from PIL import Image, ImageStat
SRC = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'assets', 'home-house'); os.makedirs(OUT, exist_ok=True); tones = {}
Q = dict(room=58, floor=50, foot=60, porch=58, leaf=62, eave=60)
for p in sorted(glob.glob(os.path.join(SRC, '*.png'))):
    kind, name, light = os.path.basename(p)[:-4].split('-'); im = Image.open(p).convert('RGBA')
    if kind in ('floor',): im = im.convert('RGB')
    if kind in ('floor', 'foot', 'leaf', 'eave') and light != 'day': continue
    if kind == 'foot': im = im.crop((0, im.getchannel('A').getbbox()[1], im.width, int(im.height * .8)))
    im.save(os.path.join(OUT, f"{kind}-{name}{'' if kind in ('floor', 'foot', 'leaf', 'eave') else '-' + light}.avif"), quality=Q[kind], speed=4)
mean = lambda im: ImageStat.Stat(im.convert('RGB')).mean
for p in sorted(glob.glob(os.path.join(SRC, 'floor-*-day.png'))):
    n = os.path.basename(p).split('-')[1]; base = mean(Image.open(p)); tones[n] = {}
    for light in ('day', 'golden', 'night'):
        r = Image.open(os.path.join(SRC, f'room-{n}-{light}.png')); edge = mean(r.crop((int(r.width * .1), int(r.height * .965), int(r.width * .9), r.height))); tones[n][light] = 'rgb(' + ' '.join(str(min(255, round(255 * e / b))) for e, b in zip(edge, base)) + ')'
with open(os.path.join(ROOT, 'features', 'homeHouse', 'floors.data.mjs'), 'w', encoding='utf8', newline='\n') as f: f.write('// Written by tools/home-art/pack-rooms.py: how the light of the hour lies on each floor.\nexport const FLOOR_LIGHT = ' + json.dumps(tones, indent=4) + ';\n')
print(sum(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT)) // 1024, 'KiB in', len(os.listdir(OUT)), 'files'); [print(n, os.path.getsize(os.path.join(OUT, n)) // 1024) for n in sorted(os.listdir(OUT))]
