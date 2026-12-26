"""Makes the small pictures of the Hero Tree the app shows: python tools/hero-tree-art/pack.py <folder with tree-*.png>
Writes assets/hero-tree/<asleep|guardian|...>.avif, 1100 px wide."""
import os, sys, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'assets', 'hero-tree'); os.makedirs(OUT, exist_ok=True)
for path in sorted(glob.glob(os.path.join(sys.argv[1], 'tree-*.png'))):
    name = os.path.basename(path)[5:-4].lower(); im = Image.open(path).convert('RGBA').resize((1100, 825), Image.LANCZOS)
    to = os.path.join(OUT, name + '.avif'); im.save(to, quality=58, speed=3); print(name, os.path.getsize(to) // 1024, 'KiB')
