"""Hero's Challenge, step 3: the small pictures the app shows.
python tools/hero-challenge-art/pack.py <folder with the renders>
Writes assets/hero-challenge/*.avif and assets/hero-ranks/<class>.avif (one strip of seven: not ranked, ranks 1-5, Legend)."""
import os, sys
from PIL import Image, ImageFilter
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '..', '..', 'assets')
CLASSES = ['guardian', 'sage', 'paladin', 'artificer', 'scholar', 'vanguard', 'nomad', 'patron']
CELL = 168
pic = lambda name: Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')


def save(im, folder, name, q=66):
    os.makedirs(os.path.join(ASSETS, folder), exist_ok=True); to = os.path.join(ASSETS, folder, name + '.avif'); im.save(to, quality=q, speed=3); print(folder, name, im.size, os.path.getsize(to) // 1024, 'KiB')


def shaded(im, blur, drop, dark):
    """The picture with its own soft shadow under it."""
    a = Image.new('L', im.size); a.paste(im.getchannel('A'), (0, drop)); a = a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * dark))
    under = Image.new('RGBA', im.size, (34, 14, 74, 0)); under.putalpha(a); under.alpha_composite(im); return under


box = None
for n in (1, 2, 3):
    im = pic(f'step-{n}'); box = box or im.getbbox(); im = im.crop(box); print('step', box, im.size)
    save(im.resize((880, round(im.height * 880 / im.width)), Image.LANCZOS), 'hero-challenge', f'step-{n}', 70)
    im = pic(f'drape-{n}'); b = im.getbbox(); pad = 26; im2 = Image.new('RGBA', (b[2] - b[0] + pad * 2, b[3] - b[1] + pad * 2)); im2.paste(im.crop(b), (pad, pad)); im2 = shaded(im2, 13, 12, .55).crop((0, pad, im2.width, im2.height))
    save(im2.resize((280, round(im2.height * 280 / im2.width)), Image.LANCZOS), 'hero-challenge', f'drape-{n}', 68)
    im = pic(f'medal-{n}'); save(shaded(im, 7, 7, .5).resize((256, 256), Image.LANCZOS), 'hero-challenge', f'medal-{n}', 72)
im = pic('cushion'); save(shaded(im, 6, 5, .4).resize((210, 105), Image.LANCZOS), 'hero-challenge', 'cushion', 70)
# The arena behind the stage: the Ceremony's coliseum by torchlight, in the stage's violet dusk
from PIL import ImageChops, ImageOps
src = Image.open(os.path.join(ASSETS, 'ceremony', 'art', 'arena-arch-torch.webp')).convert('RGBA').resize((1400, 554), Image.LANCZOS); g = ImageOps.autocontrast(src.convert('L'), cutoff=1)
dusk = ImageOps.colorize(g, (30, 20, 78), (255, 226, 178), (126, 88, 190), midpoint=120); dusk = Image.blend(dusk, ImageChops.multiply(src.convert('RGB'), Image.new('RGB', src.size, (226, 190, 255))), .3).convert('RGBA'); dusk.putalpha(src.getchannel('A'))
save(dusk, 'hero-challenge', 'arena', 52)
for cls in CLASSES:
    strip = Image.new('RGBA', (CELL * 7, CELL))
    for t in range(7): strip.paste(shaded(pic(f'{cls}-{t}'), 5, 5, .38).resize((CELL, CELL), Image.LANCZOS), (CELL * t, 0))
    save(strip, 'hero-ranks', cls, 70)
