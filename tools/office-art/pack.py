# Packs the rendered objects into one picture and paints the paper and leather grain.
# python tools/office-art/pack.py <objects folder> <scene folder> assets/office
import sys, os
from PIL import Image, ImageChops, ImageFilter
SRC, SCENE, OUT = sys.argv[1:4]
CELL, COLS = 160, 7
NAMES = 'bell book cabinet calendar cap chair coin desk door family folder gem home hourglass key lantern letter lock medkit megaphone mug pencil person phone pin printer question school scroll seal star suitcase tick tray weather'.split()
os.makedirs(OUT, exist_ok=True)
rows = -(-len(NAMES) // COLS)
sheet = Image.new('RGBA', (CELL * COLS, CELL * rows))
for i, n in enumerate(NAMES):
    im = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA').resize((CELL - 8, CELL - 8), Image.LANCZOS)
    sheet.paste(im, (i % COLS * CELL + 4, i // COLS * CELL + 4))
sheet.save(os.path.join(OUT, 'objects.webp'), quality=82, method=6, alpha_quality=88)
terrace = Image.open(os.path.join(SCENE, 'honey-terrace.png')).convert('RGBA')
terrace.save(os.path.join(OUT, 'terrace.webp'), quality=80, method=6, alpha_quality=85)
plank = Image.open(os.path.join(SCENE, 'honey-plank.png')).convert('RGB').crop((0, 0, 1024, 512)).resize((768, 384), Image.LANCZOS)
k = 128  # the left edge fades into the right one, so it repeats
mask = Image.linear_gradient('L').rotate(90).resize((k, plank.height))
w = plank.width - k
plank.paste(Image.composite(plank.crop((0, 0, k, plank.height)), plank.crop((w, 0, w + k, plank.height)), mask), (0, 0))
plank.crop((0, 0, w, plank.height)).save(os.path.join(OUT, 'honey.webp'), quality=70, method=6)


def grain(size, blur, amount, base):
    n = Image.effect_noise((size, size), 90)
    big = Image.new('L', (size * 3, size * 3))
    for i in range(9):
        big.paste(n, (i % 3 * size, i // 3 * size))
    big = big.filter(ImageFilter.GaussianBlur(blur))
    big = big.crop((size, size, size * 2, size * 2))
    e = ImageChops.subtract(big, ImageChops.offset(big, 1, 1), 1, 128)
    lo, hi = e.getextrema()
    e = e.point(lambda v: (v - 128) / max(1, hi - 128) * amount + 128)
    return Image.merge('RGB', [e.point(lambda v, c=c: max(0, min(255, int(c + v - 128)))) for c in base])


grain(160, 2, 90, (128, 128, 128)).save(os.path.join(OUT, 'leather.webp'), quality=60, method=6)
grain(200, 1.1, 7, (254, 249, 236)).save(os.path.join(OUT, 'paper.webp'), quality=70, method=6)
print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))}, COLS, rows)
