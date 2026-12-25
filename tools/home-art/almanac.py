"""Cuts the Quest Calendar's month pictures out of Home's painted realm.

    python tools/home-art/almanac.py

Reads assets/home-village/realm-<month>-<day|night>.avif (tools/home-art/render.mjs) and writes the
skyline of each, small and light, into assets/almanac/<month>-<day|night>.avif. The sky stays see-through:
features/calendarScene.mjs paints it. Run again after the realm is rendered anew.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'assets'
TOP, BOTTOM, WIDTH = 0.10, 0.70, 1600


def cut(source):
    picture = Image.open(source).convert('RGBA')
    w, h = picture.size
    strip = picture.crop((0, round(h * TOP), w, round(h * BOTTOM)))
    strip = strip.resize((WIDTH, round(strip.height * WIDTH / w)), Image.LANCZOS)
    out = ROOT / 'almanac' / source.name.replace('realm-', '')
    strip.save(out, quality=58, speed=4)
    return f'{out.name} {strip.size} {out.stat().st_size // 1024} KB'


if __name__ == '__main__':
    (ROOT / 'almanac').mkdir(exist_ok=True)
    sources = [p for light in ('day', 'night') for p in sorted((ROOT / 'home-village').glob(f'realm-*-{light}.avif'))]
    with ThreadPoolExecutor() as pool:
        print('\n'.join(pool.map(cut, sources)))
