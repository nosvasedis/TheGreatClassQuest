"""Packs the pictures of sculpt.py for the app:  python tools/duel-art/pack.py <folder with the pngs>  ->  assets/hero-duels/*.webp"""
import glob, os, sys
from PIL import Image

out = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'hero-duels')
os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(sys.argv[1], '*.png')):
    Image.open(f).save(os.path.join(out, os.path.basename(f)[:-4] + '.webp'), quality=86, method=6)
