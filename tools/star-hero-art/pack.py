"""Makes the small pictures the app shows: python tools/star-hero-art/pack.py <folder with the PNGs>
All heroes keep one frame, so a pose can fade into the next. Writes assets/star-hero/*.avif."""
import os, sys, glob
from PIL import Image, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'assets', 'star-hero'); os.makedirs(OUT, exist_ok=True)
names = sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))); heroes = [n for n in names if 'orb-stand' not in n and 'knoll' not in n]
boxes = [Image.open(n).convert('RGBA').getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() for n in heroes]
box = (min(b[0] for b in boxes) - 4, min(b[1] for b in boxes) - 4, max(b[2] for b in boxes) + 4, max(b[3] for b in boxes) + 2)
for path in names:
    im = Image.open(path).convert('RGBA'); hero = path in heroes
    im = im.crop(box if hero else im.getchannel('A').getbbox())
    h = 480 if hero else 360 if 'orb' in path else 540; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    if 'knoll' in path:  # deeper into the night, like the village behind it
        tint = {'snow': (150, 176, 246), 'grass': (176, 200, 232), 'autumn': (190, 180, 214)}[os.path.basename(path)[6:-4]]
        im = Image.merge('RGBA', (*ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, tint)).split(), im.getchannel('A')))
    to = os.path.join(OUT, os.path.basename(path)[:-4] + '.avif'); im.save(to, quality=50 if 'knoll' in path else 62, speed=3); print(os.path.basename(to), im.size, os.path.getsize(to) // 1024, 'KiB')
