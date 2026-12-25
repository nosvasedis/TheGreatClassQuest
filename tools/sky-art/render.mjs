// tools/sky-art/render.mjs — grows every cloud of clouds.mjs as a real volume and saves how light falls on it:
//   red   = sun from the upper right     green = sun from the upper left (used when a cloud is mirrored)
//   blue  = open sky from above          alpha = the cloud itself
// into assets/sky-clouds/<name>.avif. features/skyClouds.mjs paints them for any hour and weather.
// Needs a graphics card and Python with Pillow 11.3 or newer (AVIF).
//   node tools/sky-art/render.mjs [name …]      no name = the whole family
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudRecipes } from './clouds.mjs';
import { openSculptor } from './volume.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const OUT = join(root, 'assets', 'sky-clouds');
mkdirSync(OUT, { recursive: true });
const run = promisify(execFile);
const only = process.argv.slice(2);
const PACK = `import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGBA')
i.save(sys.argv[2], quality=56, subsampling='4:4:4', speed=3)`;

const { browser, page } = await openSculptor(chromium);
const recipes = cloudRecipes(); const sizes = {}; let bytes = 0; let packing = [];
for (const { name, family, ...recipe } of recipes) {
    if (only.length && !only.includes(name) && !only.includes(family)) continue;
    const { data, w, h } = await page.evaluate(([r, width]) => window.cloud(r, width), [recipe, Math.round(Math.min(640, Math.max(400, 250 * recipe.w)))]);
    sizes[name] = [w, h];
    const raw = join(tmpdir(), `gcq-sky-${name}.png`); const file = join(OUT, `${name}.avif`);
    writeFileSync(raw, Buffer.from(data, 'base64')); 
    packing.push(run('python', ['-c', PACK, raw, file]).then(() => { rmSync(raw); bytes += statSync(file).size; }));
    if (packing.length === 4) { await Promise.all(packing); packing = []; }
}
await Promise.all(packing);
await browser.close();
if (!only.length) {
    const lines = Object.entries(Object.groupBy(recipes, (r) => r.family)).map(([family, list]) => `    ${family}: [\n${list.map(({ name }) => `        [${sizes[name].join(', ')}, new URL('../assets/sky-clouds/${name}.avif', import.meta.url).href]`).join(',\n')}\n    ]`);
    writeFileSync(join(root, 'features', 'skyCloudFiles.mjs'), `/** Written by tools/sky-art/render.mjs: every sculpted cloud by family, as [width, height, address]. */\nexport const CLOUD_FILES = {\n${lines.join(',\n')}\n};\n`);
}
console.log(Object.keys(sizes).length, 'clouds', (bytes / 1024).toFixed(0), 'KB');
