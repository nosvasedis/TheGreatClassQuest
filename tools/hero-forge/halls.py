"""The Guild Hall behind a hero: the window of the hero's own guild, from the pictures of the real Hall (assets/guild-hall).
python halls.py <folder of the scenes>  ->  hall_<guild>.png"""
import sys
from PIL import Image, ImageFilter, ImageChops
A = 'assets/guild-hall/'; N = 800
def pic(name): return Image.open(f'{A}{name}.avif').convert('RGBA')
for i, (g, glow) in enumerate({'dragon_flame': (255, 96, 60), 'grizzly_might': (255, 158, 60), 'owl_wisdom': (80, 140, 255), 'phoenix_rising': (255, 90, 170)}.items()):
    out = pic('run').resize((N, N), Image.LANCZOS); bay = pic('bay-' + g); w = 540; bay = bay.resize((w, round(bay.height * w / bay.width)), Image.LANCZOS)
    for x in (-1, 1, 0): out.alpha_composite(bay, (0, 0), (0, 0)) if False else out.paste(bay, ((N - w) // 2 + x * w, -16), bay)
    f = pic('floor'); c = (258, 613, 983, 1345)[i]; x = max(0, min(f.width - 520, c - 260)); f = f.crop((x, 0, x + 520, f.height)).resize((N, round(f.height * N / 520)), Image.LANCZOS); out.paste(f, (0, 470), f)
    out = out.convert('RGB').filter(ImageFilter.GaussianBlur(1.6))
    # the light of the window falls into the room
    light = Image.radial_gradient('L').resize((N * 2, N * 2)).crop((N // 2, N // 2 + 40, N // 2 + N, N // 2 + 40 + N)); light = ImageChops.invert(light).point(lambda v: int(max(0, v - 90) * .55)); out = Image.composite(ImageChops.screen(out, Image.new('RGB', out.size, glow)), out, light)
    out.save(f'{sys.argv[1]}/hall_{g}.png')
