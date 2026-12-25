// tools/home-art/render.mjs — paints the Home village (valley.mjs), the meadow and treetops below it (glade.mjs) and the projector's land beyond its woods (realm.mjs), with its clock tower (tower.mjs), for every month's look and hour, and packs the
// pictures into assets/home-village/<view>-<look>-<light>.avif. Also packs the four sculpted clouds and writes where every house stands to
// features/homeVillageMap.mjs. Needs a graphics card, Python with Pillow 11.3 or newer (AVIF), and Vite serving the
// project: npx vite --port 5231
//   node tools/home-art/render.mjs [--port=5231] [--view=wide,tall,glade,foot,realm,grove,tower] [look …]        no look = the whole year; `clouds` = only the clouds and the mill's sails
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { VIEWS } from './valley.mjs';
import { VILLAGE_MAP } from '../../features/homeVillageMap.mjs';
import { VILLAGE_GROUND } from '../../features/homeVillageGround.mjs';
import { MONTH_LOOKS } from '../../features/questWorld/monthLook.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const run = promisify(execFile);
const OUT = join(root, 'assets', 'home-village');
const args = process.argv.slice(2);
const port = args.find((a) => a.startsWith('--port='))?.slice(7) || 5231;
const views = (args.find((a) => a.startsWith('--view='))?.slice(7) || 'wide,tall,glade,foot,realm,grove,tower').split(',');
const QUALITY = { wide: 56, tall: 52, glade: 46, foot: 50, realm: 52, grove: 40, tower: 58 };
const looks = args.filter((a) => !a.startsWith('--'));
const PACK = `import sys
from PIL import Image
from PIL import ImageFilter
i = Image.open(sys.argv[1])
keep = int(sys.argv[4]) if len(sys.argv) > 4 else i.height
# The trees that pass close by are out of focus, like anything near when a camera glides past.
if len(sys.argv) > 5: i = i.convert('RGBa').filter(ImageFilter.GaussianBlur(5)).resize((960, 540)).convert('RGBA'); keep = 540
# The meadow's own colour near its foot: the page goes on in it when it is longer than the picture.
if 'glade' in sys.argv[2]:
    c = i.convert('RGB').crop((int(i.width * .35), int(i.height * .84), int(i.width * .65), int(i.height * .96))).resize((1, 1), Image.BOX).getpixel((0, 0)); print('#%02x%02x%02x' % c)
i.crop((0, 0, i.width, keep)).save(sys.argv[2], quality=int(sys.argv[3]), speed=5, max_threads=2)`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.routeWebSocket(/.*/, () => {}); // no live reload: a file saved meanwhile must not restart the painting
await page.goto(`http://localhost:${port}/tools/home-art/paint.html`);
await page.waitForFunction(() => window.ready);
let total = 0;
// The storybook of the sign-in screen (gate.mjs, table.mjs) and the plan page's three homes: `--view=storybook`.
if (views.includes('storybook')) {
    const BOOK = join(root, 'assets', 'storybook'); mkdirSync(BOOK, { recursive: true });
    await page.evaluate(() => window.paint({ view: 'realm', width: 64 }));
    const list = ['day', 'golden', 'night'].flatMap((light) => [['gate', 'green', light, 50], ['gate', 'snow', light, 50], ['doors', '', light, 50], ['table', '', light, 48]]).concat(['cottage', 'hall', 'castle'].flatMap((h) => ['green', 'snow'].map((look) => [`house-${h}`, look, 'day', 56])));
    const only = args.find((a) => a.startsWith('--only='))?.slice(7) || ''; // --only=table: just the pictures whose name starts so
    for (const [view, month, light, quality] of list.filter(([v]) => v.startsWith(only))) {
        const { data } = await page.evaluate((o) => window.paint(o), { month, light, view, detail: 2, type: 'image/png' });
        const name = [view, month, view.startsWith('house') ? '' : light].filter(Boolean).join('-'); const raw = join(tmpdir(), `gcq-book-${name}.png`);
        writeFileSync(raw, Buffer.from(data, 'base64')); await run('python', ['-c', PACK, raw, join(BOOK, `${name}.avif`), String(quality)]); rmSync(raw); total += 1;
    }
    await browser.close(); console.log(`${total} pictures`); process.exit();
}
const map = {}; const ground = {}; let packing = [];
for (const month of looks[0] === 'clouds' ? [] : looks.length ? looks : Object.keys(MONTH_LOOKS)) for (const light of ['day', 'golden', 'night']) for (const view of views.filter((v) => v !== 'tower')) {
    const { data, anchors } = await page.evaluate((o) => window.paint(o), { month, light, view, detail: 2, type: 'image/png' });
    map[view] = anchors;
    const raw = join(tmpdir(), `gcq-home-${view}-${month}-${light}.png`);
    writeFileSync(raw, Buffer.from(data, 'base64'));
    packing.push(run('python', ['-c', PACK, raw, join(OUT, `${view}-${month}-${light}.avif`), String(QUALITY[view]), String(VIEWS[view].keep || VIEWS[view].height), ...(view === 'grove' ? ['soft'] : [])]).then(({ stdout }) => { rmSync(raw); total += 1; if (view === 'glade') ground[`${month}-${light}`] = stdout.trim(); }));
    if (packing.length === 3) { await Promise.all(packing); packing = []; }
}
await Promise.all(packing);
if (views.includes('glade')) {
    const all = { ...VILLAGE_GROUND, ...ground };
    writeFileSync(join(root, 'features', 'homeVillageGround.mjs'), `/** Written by tools/home-art/render.mjs: the meadow's colour below each glade picture. */\nexport const VILLAGE_GROUND = ${JSON.stringify(all, null, 4)};\n`);
}
// The clock tower stands in green leaf or under snow.
if (views.includes('tower')) for (const month of ['green', 'snow']) for (const light of ['day', 'golden', 'night']) {
    await page.evaluate(() => window.paint({ view: 'realm', width: 64 })); // the painter's own leaves are ready after one land
    const { data } = await page.evaluate((o) => window.paint(o), { month, light, view: 'tower', detail: 2, type: 'image/png' });
    const raw = join(tmpdir(), `gcq-home-tower-${month}-${light}.png`);
    writeFileSync(raw, Buffer.from(data, 'base64'));
    await run('python', ['-c', PACK, raw, join(OUT, `tower-${month}-${light}.avif`), String(QUALITY.tower)]);
    rmSync(raw); total += 1;
}
if (views.some((v) => v !== 'glade' && v !== 'foot')) for (let i = 0; i < 4; i += 1) {
    const raw = join(tmpdir(), `gcq-home-cloud-${i}.png`);
    writeFileSync(raw, Buffer.from(await page.evaluate((n) => window.cloud(n), `cloud-${i}`), 'base64'));
    await run('python', ['-c', PACK, raw, join(OUT, `cloud-${i}.avif`), '60']);
    rmSync(raw); total += 1;
}
const sails = join(tmpdir(), 'gcq-home-sails.png');
writeFileSync(sails, Buffer.from(await page.evaluate(() => window.cloud('sails')), 'base64'));
await run('python', ['-c', PACK, sails, join(OUT, 'sails.avif'), '60']);
rmSync(sails);
await browser.close();

if (map.realm) console.log('mill', JSON.stringify(map.realm.find((a) => a.name === 'hub:mill')), '-> .wall-land__sails in styles/wallpaper_tower.css');
if (!map.wide && !map.tall) process.exit();
const spot = (view, name) => { const a = map[view].find((v) => v.name === name); return a && [Math.round(a.x * 1000) / 10, Math.round((a.y * VIEWS[view].height / (VIEWS[view].keep || VIEWS[view].height)) * 1000) / 10]; };
const houses = Object.fromEntries(['wide', 'tall'].map((view) => [view, !map[view] ? VILLAGE_MAP[view] : map[view].filter((a) => a.name.startsWith('house-')).map((a) => {
    const id = a.name.slice(6);
    return { door: spot(view, `house-${id}`), roof: spot(view, `roof-${id}`), chimney: spot(view, `chimney:${id}`) || spot(view, `roof-${id}`) };
})]));
writeFileSync(join(root, 'features', 'homeVillageMap.mjs'), `/** Written by tools/home-art/render.mjs: where the village's houses stand in its pictures (% of width and height). */\nexport const VILLAGE_MAP = ${JSON.stringify(houses, null, 4)};\n`);
console.log(`${total} pictures`);
