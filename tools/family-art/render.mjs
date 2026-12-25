// tools/family-art/render.mjs: paints the family's cottage (doorstep.mjs) for every month's look and hour and packs
// the pictures into assets/family-home/<view>-<look>-<light>.avif
// and says where the chimney stands in each. Needs a graphics card, Python with Pillow 11.3 or newer, and Vite serving the
// project.   node tools/family-art/render.mjs --port=5312 [--view=phone,wide] [look …]
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { VIEWS } from './doorstep.mjs';
import { MONTH_LOOKS } from '../../features/questWorld/monthLook.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const run = promisify(execFile);
const OUT = join(root, 'assets', 'family-home');
const args = process.argv.slice(2);
const port = args.find((a) => a.startsWith('--port='))?.slice(7) || 5312;
const views = (args.find((a) => a.startsWith('--view='))?.slice(7) || 'phone,wide').split(',');
const looks = args.filter((a) => !a.startsWith('--'));
const QUALITY = { phone: 42, wide: 38 };
const PACK = 'import sys\nfrom PIL import Image\ni = Image.open(sys.argv[1])\ni.crop((0, 0, i.width, int(sys.argv[4]))).save(sys.argv[2], quality=int(sys.argv[3]), speed=4, max_threads=2)';

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.routeWebSocket(/.*/, () => {}); // no live reload while painting
await page.goto(`http://127.0.0.1:${port}/tools/family-art/paint.html`);
await page.waitForFunction(() => window.paint);
const chimneys = {}; let packing = []; let total = 0; let bytes = 0;
await page.evaluate(() => window.paint({ month: 'may', light: 'day', view: 'phone', width: 200 })); // the leaves are ready after one land
for (const month of looks.length ? looks : Object.keys(MONTH_LOOKS)) for (const light of ['day', 'golden', 'night']) for (const view of views) {
    const { data, anchors } = await page.evaluate((o) => window.paint(o), { month, light, view, detail: 2, type: 'image/png' });
    chimneys[view] = anchors.find((a) => a.name === 'chimney:home');
    const raw = join(tmpdir(), `gcq-family-${view}-${month}-${light}.png`);
    const out = join(OUT, `${view}-${month}-${light}.avif`);
    writeFileSync(raw, Buffer.from(data, 'base64'));
    packing.push(run('python', ['-c', PACK, raw, out, String(QUALITY[view]), String(VIEWS[view].keep || VIEWS[view].height)]).then(() => { rmSync(raw); total += 1; bytes += statSync(out).size; }));
    if (packing.length === 3) { await Promise.all(packing); packing = []; }
}
await Promise.all(packing);
await browser.close();
console.log(`${total} pictures, ${Math.round(bytes / 1024)} KB`, 'the smoke starts at (styles/family_portal.css):', JSON.stringify(chimneys));
