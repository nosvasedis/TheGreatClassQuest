// tools/award-art/render.mjs — sculpts the ten heroes' clouds of Award Stars from their outlines
// (AWARD_CLOUD_SHAPES in features/awardCloudCard.mjs) and saves each as masks, not as a picture:
//   body = the cloud, light = where the sun strikes, shade = folds and underside, pearl = the glow from below,
//   shadow = its soft shadow. The page pours the card's own colours (--awc-*) through them, so every state,
//   the three-star wave and nightfall colour the same sculpture. Addresses go to features/awardCloudFiles.mjs.
// Needs a graphics card and Python with Pillow 11.3 or newer (AVIF).
//   node tools/award-art/render.mjs [shape …]      no name = all ten
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AWARD_CLOUD_SHAPES } from '../../features/awardCloudCard.mjs';
import { openSculptor } from '../sky-art/volume.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const OUT = join(root, 'assets', 'award-clouds');
const run = promisify(execFile);
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const LAYERS = ['body', 'light', 'shade', 'pearl', 'shadow'];

/** The board is 400 x 440; the picture reaches 40 past its sides and 50 past its top and foot (styles/award_stars.css .aw-cloud__sculpt). */
const W = 480; const H = 540;
const PACK = `import sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
r, g, b, a = Image.open(src).convert('RGBA').split()
def ramp(lo, hi):
    def f(v):
        t = min(1, max(0, (v / 255 - lo) / (hi - lo))); return round(255 * t * t * (3 - 2 * t))
    return [f(v) for v in range(256)]
from PIL import ImageChops
def save(name, m, q, size=None):
    if size: m = m.resize(size, Image.LANCZOS)
    i = Image.merge('RGBA', (Image.new('L', m.size, 255),) * 3 + (m,)); i.save(f'{out}-{name}.avif', quality=q, speed=3)
save('body', a, 62)
save('light', ImageChops.multiply(r.point(ramp(.42, .96)), a), 58)
save('shade', ImageChops.multiply(ImageChops.invert(ImageChops.blend(r, b, .55).point(ramp(.2, .82))), a), 58)
save('pearl', ImageChops.multiply(ImageChops.multiply(g.point(ramp(.25, .85)), ImageChops.invert(r.point(ramp(.3, .8)))), a), 50)
save('shadow', a.filter(ImageFilter.GaussianBlur(9)), 40, (240, 270))`;

/** Every drawn puff as a dome with small heads budding on its outer side; the lower domes rest in front. */
function heads(puffs) {
    return puffs.flatMap(([cx, cy, r], i) => {
        const out = Math.atan2(cy - 250, cx - 200);
        const z = (cy > 330 ? 16 : 0) + ((i * 37) % 10) - 5;
        const n = r > 70 ? 7 : 5;
        const buds = Array.from({ length: n }, (_, k) => {
            const wobble = Math.sin((i + 1) * 12.9 + k * 78.2);
            const a = out + ((k - (n - 1) / 2) / n) * 3.3 + wobble * 0.16;
            const s = r * (0.34 + 0.09 * Math.sin(i * 7.1 + k * 31.7));
            const far = r - s * 0.78;
            return [cx + Math.cos(a) * far, cy + Math.sin(a) * far, z + s * 0.5 * (k % 2 ? 1 : -0.4), s];
        });
        return [[cx, cy, z, r * 0.93], ...buds];
    });
}

const { browser, page } = await openSculptor(chromium);
let bytes = 0; let packing = [];
for (const [key, { body: [x, y, w, h, rx], puffs }] of Object.entries(AWARD_CLOUD_SHAPES)) {
    if (only.length && !only.includes(key)) continue;
    const at = (px, py) => [(px + 40) / H, 1 - (py + 50) / H];
    const recipe = {
        w: W / H, seed: key.charCodeAt(0) - 96 + 0.37, soft: 0, grain: 1, torn: 0, wisp: 0, bend: 0,
        p: heads(puffs).map(([cx, cy, cz, r]) => [...at(cx, cy), cz / H, r / H]),
        slab: [...at(x + w / 2, y + h / 2), w / 2 / H, h / 2 / H], round: rx / H,
        sunA: [0.5, 0.78, 0.55], sunB: [-0.75, -0.35, 0.45], tilt: 0, depth: 0.5, thick: 95
    };
    const { data } = await page.evaluate(([r, width]) => window.cloud(r, width), [recipe, W]);
    const raw = join(tmpdir(), `gcq-award-${key}.png`);
    writeFileSync(raw, Buffer.from(data, 'base64'));
    packing.push(run('python', ['-c', PACK, raw, join(OUT, key)]).then(() => { rmSync(raw); for (const l of LAYERS) bytes += statSync(join(OUT, `${key}-${l}.avif`)).size; }));
    if (packing.length === 4) { await Promise.all(packing); packing = []; }
}
await Promise.all(packing);
await browser.close();
const lines = Object.keys(AWARD_CLOUD_SHAPES).map((key) => `    ${key}: {\n${LAYERS.map((l) => `        ${l}: new URL('../assets/award-clouds/${key}-${l}.avif?no-inline', import.meta.url).href`).join(',\n')}\n    }`);
writeFileSync(join(root, 'features', 'awardCloudFiles.mjs'), `/** Written by tools/award-art/render.mjs: the masks of every sculpted hero's cloud (kept as files: inlined, each would repeat in every card). */\nexport const AWARD_CLOUD_FILES = {\n${lines.join(',\n')}\n};\n`);
console.log((bytes / 1024).toFixed(0), 'KB');
