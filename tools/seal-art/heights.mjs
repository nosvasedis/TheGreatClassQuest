// Step 1 of 2: draws every emblem's heights to PNG, and lists each seal's colour, family and rarity.
//   node tools/seal-art/heights.mjs <work folder>     then     python3 tools/seal-art/render.py <work folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { SEALS } from '../../features/heroSealsCore.mjs';
import { EMBLEMS } from './emblems.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const out = resolve(process.argv[2] || 'seal-art-work');
mkdirSync(out, { recursive: true });
const missing = Object.keys(SEALS).filter((id) => !EMBLEMS[id]);
if (missing.length) throw new Error(`No emblem drawn for ${missing.join(', ')}`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
for (const id of Object.keys(SEALS)) {
    await page.setContent(`<body style="margin:0;background:#000"><svg width="1000" height="1000" viewBox="0 0 100 100" style="display:block;overflow:visible">${EMBLEMS[id]}</svg>`);
    await page.screenshot({ path: join(out, `${id}.png`) });
}
await browser.close();
writeFileSync(join(out, 'seals.json'), JSON.stringify(Object.values(SEALS).map(({ id, family, tint, rare }) => ({ id, family, tint, rare: Boolean(rare) }))));
