"""Cuts the Seal Book's four places and the pressing scene's far view out of a picture of the Team Quest map.

  python3 tools/seal-art/vignettes.py <map picture, 16:9, without parties or signs>
The picture is a screenshot of the map's stage (quest-world-preview.html?month=5&time=morning&weather=clear).
Each place fades into whatever paper it lies on. Needs numpy, scipy and Pillow 11.3+. Not part of the build.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'hero-seals'
land = Image.open(sys.argv[1]).convert('RGB')
K = land.width / 1400
# left, top, right, bottom on a map 1400 wide; the saved width.
PLACES = {'village': (0, 392, 580, 740, 560), 'citadel': (396, 6, 748, 300, 440), 'castle': (850, 130, 1180, 520, 400), 'portal': (1062, 34, 1340, 262, 400)}

for name, (x0, y0, x1, y1, width) in PLACES.items():
    im = land.crop([int(v * K) for v in (x0, y0, x1, y1)])
    im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
    h, w = im.height, im.width
    y, x = np.mgrid[0:h, 0:w]
    u, v = (x / w - 0.5) * 2, (y / h - 0.5) * 2
    rng = np.random.default_rng(len(name))
    rough = gaussian_filter(rng.standard_normal((h, w)), 16)
    d = (np.abs(u) ** 2.6 + np.abs(v) ** 2.6) ** (1 / 2.6) + rough / rough.std() * 0.045
    a = np.clip((0.97 - d) / 0.34, 0, 1)
    a = a * a * (3 - 2 * a)
    Image.fromarray(np.dstack([np.asarray(im), (a * 255).astype(np.uint8)]), 'RGBA').save(OUT / f'place-{name}.avif', quality=62, speed=2)

far = land.resize((960, 540), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
far.save(OUT / 'far-land.avif', quality=48, speed=2)
