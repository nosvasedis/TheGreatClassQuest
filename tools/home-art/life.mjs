// tools/home-art/life.mjs: paints the living pieces of the Home village (life.html) and packs them into
// assets/home-village/life-<name>.avif. They are the Team Quest map's own models, so Home and the map show one world.
// Needs Python with Pillow 11.3 or newer (AVIF) and Vite serving the project (npx vite --port 5231). No graphics card needed; GCQ_CHROMIUM may name the browser.
//   node tools/home-art/life.mjs [--port=5231]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('@playwright/test');
const port = process.argv.find((a) => a.startsWith('--port='))?.slice(7) || 5231;
/** What is painted, the file it goes to and how wide it is kept (about twice its size on a big screen). */
const PIECES = [
    ['isle', 'isle', 400], ['sky-palace', 'palace', 380], ['balloon', 'balloon', 180], ['geese-up', 'geese-up', 240], ['geese-down', 'geese-down', 240],
    ['swan', 'swan', 110], ['sky-stone', 'stone', 60], ['sky-stone-lit', 'stone-lit', 60], ['lantern', 'lantern', 72]
];
const PACK = `import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGBa'); w = int(sys.argv[3])
i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).convert('RGBA').save(sys.argv[2], quality=62, speed=4)`;

const browser = await chromium.launch({ ...(process.env.GCQ_CHROMIUM ? { executablePath: process.env.GCQ_CHROMIUM } : { channel: 'chromium' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.goto(`http://localhost:${port}/tools/home-art/life.html`);
await page.waitForFunction(() => window.ready);
for (const [name, file, width] of PIECES) {
    const raw = join(tmpdir(), `gcq-life-${file}.png`);
    writeFileSync(raw, Buffer.from(await page.evaluate((n) => window.paint(n), name), 'base64'));
    execFileSync('python3', ['-c', PACK, raw, join(root, 'assets', 'home-village', `life-${file}.avif`), String(width)]);
    rmSync(raw);
}
await browser.close();
