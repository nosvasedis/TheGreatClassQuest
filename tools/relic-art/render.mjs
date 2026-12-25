// tools/relic-art/render.mjs — paints the Legendary Artifacts and their auroras offline (needs a graphics card).
// node tools/relic-art/render.mjs sheet out.png [px] [id,id]   a contact sheet to judge
// node tools/relic-art/render.mjs all [id,id]                  the pictures the app uses, into assets/relics/
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openStudio } from '../familiar-art/studio.mjs';
import { AURORA } from '../../features/relicAuroraCore.mjs';
import { auroraShader, relicShader } from './clay.mjs';
import { RELICS } from './relics.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [what = 'all', ...rest] = process.argv.slice(2);
const studio = await openStudio();
const paint = async (id, px, aa, quality) => studio.scene({ program: id, w: px, h: px, aa, u: { i: { ZI: 0 }, f: {} }, quality });
const veil = async (family, px) => studio.scene({ program: `aurora-${family}`, w: px, h: px, aa: 1, u: { i: { ZI: 0 }, f: {} }, quality: 0.72 });

if (what === 'sheet') {
    const [out, px = '300', only = ''] = rest; const ids = only ? only.split(',') : Object.keys(RELICS); const cells = [];
    for (const id of ids) {
        try { const { family } = RELICS[id]; await studio.compile(id, relicShader(RELICS[id])); await studio.compile(`aurora-${family}`, auroraShader(family)); cells.push([id, await paint(id, +px, 2, 0.9), await veil(family, 256)]); }
        catch (error) { console.log(id, String(error.message).slice(0, 900)); }
    }
    const { chromium } = createRequire(`${root}package.json`)('playwright'); const b = await chromium.launch(); const cols = Math.min(6, cells.length); const page = await b.newPage({ viewport: { width: cols * +px, height: Math.ceil(cells.length / cols) * +px } });
    const src = (x) => `data:image/webp;base64,${x}`; await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},${px}px)}div{position:relative;height:${px}px;background:#2a2148}div:nth-child(even){background:#fbf1dc}img{position:absolute;inset:0;width:100%}</style>${cells.map(([, r, a]) => `<div><img src="${src(a)}"><img src="${src(r)}" style="inset:9%;width:82%"></div>`).join('')}`);
    await page.waitForTimeout(300); await page.screenshot({ path: out }); await b.close();
} else {
    const out = `${root}assets/relics/`; mkdirSync(out, { recursive: true }); let bytes = 0; const save = (name, b64) => { const b = Buffer.from(b64, 'base64'); bytes += b.length; writeFileSync(`${out}${name}.webp`, b); };
    for (const id of rest[0] ? rest[0].split(',') : Object.keys(RELICS)) { await studio.compile(id, relicShader(RELICS[id])); save(id, await paint(id, 512, 3, 0.86)); save(`${id}-small`, await paint(id, 112, 6, 0.88)); }
    for (const family of rest[0] ? [] : Object.keys(AURORA)) { await studio.compile(`aurora-${family}`, auroraShader(family)); save(`aurora-${family}`, await veil(family, 320)); }
    console.log('done', Math.round(bytes / 1024), 'KB');
}
await studio.close();
