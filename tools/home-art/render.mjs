// tools/home-art/render.mjs — paints the Home village (valley.mjs) for every month's look and hour, and packs the
// pictures into assets/home-village/<view>-<look>-<light>.avif. Also packs the four sculpted clouds and writes where every house stands to
// features/homeVillageMap.mjs. Needs a graphics card, Python with Pillow 11.3 or newer (AVIF), and Vite serving the
// project: npx vite --port 5231
//   node tools/home-art/render.mjs [--port=5231] [--wide | --tall] [look …]        no look = the whole year; `clouds` = only the clouds
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { VIEWS } from './valley.mjs';
import { VILLAGE_MAP } from '../../features/homeVillageMap.mjs';
import { MONTH_LOOKS } from '../../features/questWorld/monthLook.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const run = promisify(execFile);
const OUT = join(root, 'assets', 'home-village');
const args = process.argv.slice(2);
const port = args.find((a) => a.startsWith('--port='))?.slice(7) || 5231;
const views = ['wide', 'tall'].filter((v) => !args.includes(v === 'wide' ? '--tall' : '--wide'));
const looks = args.filter((a) => !a.startsWith('--'));
const PACK = `import sys
from PIL import Image
i = Image.open(sys.argv[1])
i.crop((0, 0, i.width, int(sys.argv[4]) if len(sys.argv) > 4 else i.height)).save(sys.argv[2], quality=int(sys.argv[3]), speed=5, max_threads=2)`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.routeWebSocket(/.*/, () => {}); // no live reload: a file saved meanwhile must not restart the painting
await page.goto(`http://localhost:${port}/tools/home-art/paint.html`);
await page.waitForFunction(() => window.ready);
const map = {}; let packing = []; let total = 0;
for (const month of looks[0] === 'clouds' ? [] : looks.length ? looks : Object.keys(MONTH_LOOKS)) for (const light of ['day', 'golden', 'night']) for (const view of views) {
    const { data, anchors } = await page.evaluate((o) => window.paint(o), { month, light, view, detail: 2, type: 'image/png' });
    map[view] = anchors;
    const raw = join(tmpdir(), `gcq-home-${view}-${month}-${light}.png`);
    writeFileSync(raw, Buffer.from(data, 'base64'));
    packing.push(run('python', ['-c', PACK, raw, join(OUT, `${view}-${month}-${light}.avif`), view === 'wide' ? '56' : '52', ...(VIEWS[view].keep ? [String(VIEWS[view].keep)] : [])]).then(() => { rmSync(raw); total += 1; }));
    if (packing.length === 3) { await Promise.all(packing); packing = []; }
}
await Promise.all(packing);
for (let i = 0; i < 4; i += 1) {
    const raw = join(tmpdir(), `gcq-home-cloud-${i}.png`);
    writeFileSync(raw, Buffer.from(await page.evaluate((n) => window.cloud(n), `cloud-${i}`), 'base64'));
    await run('python', ['-c', PACK, raw, join(OUT, `cloud-${i}.avif`), '60']);
    rmSync(raw); total += 1;
}
await browser.close();

if (!Object.keys(map).length) process.exit();
const spot = (view, name) => { const a = map[view].find((v) => v.name === name); return a && [Math.round(a.x * 1000) / 10, Math.round((a.y * VIEWS[view].height / (VIEWS[view].keep || VIEWS[view].height)) * 1000) / 10]; };
const houses = Object.fromEntries(['wide', 'tall'].map((view) => [view, !map[view] ? VILLAGE_MAP[view] : map[view].filter((a) => a.name.startsWith('house-')).map((a) => {
    const id = a.name.slice(6);
    return { door: spot(view, `house-${id}`), roof: spot(view, `roof-${id}`), chimney: spot(view, `chimney:${id}`) || spot(view, `roof-${id}`) };
})]));
writeFileSync(join(root, 'features', 'homeVillageMap.mjs'), `/** Written by tools/home-art/render.mjs: where the village's houses stand in its pictures (% of width and height). */\nexport const VILLAGE_MAP = ${JSON.stringify(houses, null, 4)};\n`);
console.log(`${total} pictures`);
