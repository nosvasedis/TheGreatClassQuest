// node tools/hero-forge/atlas.mjs <address of a running dev server>: paints the small pictures of the Forge's
// first two shelves with the real engine and saves them as assets/heroes/thumbs-ready.webp and thumbs-kind.webp.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const b = await chromium.launch();
await Promise.all(['ready', 'kind'].map(async (of) => { const p = await b.newPage(); await p.goto(`${process.argv[2]}/living-heroes-preview.html?view=atlas&of=${of}`); await p.waitForFunction(() => window.__atlas, null, { timeout: 50000 }); const s = await p.evaluate(() => window.__atlas); writeFileSync(new URL(`../../assets/heroes/thumbs-${of}.webp`, import.meta.url), Buffer.from(s.split(',')[1], 'base64')); }));
await b.close();
