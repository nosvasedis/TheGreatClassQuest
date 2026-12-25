// node tools/familiar-art/look.mjs out.png species[,species] [forms] [px] [aa] [variants] [wears joined by +]: a quick contact sheet in today's palettes.
import { writeFileSync } from 'node:fs';
import { openStudio } from './studio.mjs';
import { frameOf, layerUniforms, ready } from './clay.mjs';
import { EYES, HEADWEAR, NECKWEAR } from './wardrobe.mjs';
import { FAMILIAR_PALETTES } from '../../features/familiarForge.mjs';
const [out, names, forms = '1,2,3,4,5', px = '300', aa = '2', vars = '0', wears = ''] = process.argv.slice(2);
const s = await openStudio(); const S = +px; const list = []; let row = 0; const F = forms.split(',').map(Number); const Vv = vars.split(',').map(Number); const worn = wears.split('+').filter(Boolean);
for (const n of names.split(',')) {
    const sp = (await import(`./species/${n}.mjs`)).default; await ready(s, n, sp); let t = Date.now();
    for (const v of Vv) { for (const [j, f] of F.entries()) {
        const fr = await frameOf(s, n, sp, f); const P = FAMILIAR_PALETTES[n][(row * 3) % 10]; const tint = [P.main, P.second, P.belly, P.accent]; const eye = [P.eye, P.second, P.belly, P.accent]; const key = ['#3b82f6', P.second, P.belly, P.accent];
        const put = async (k, i, tn) => { const id = `${n}${v}${f}${k}`; const r = await s.draw({ key: id, program: `${n}.${i.uWear ? 'wear' : i.uMark ? 'mark' : 'skin'}`, w: S, h: S, aa: +aa, u: layerUniforms(sp, f, fr, S, { ...i, uVar: v }) }); if (r) list.push({ key: id, x: j * S + r.x, y: row * S + r.y, tint: tn }); };
        for (const [k, b] of [['A', 1], ['w', 2], ['B', 12], ['C', 16], ['D', 96]]) await put(k, { uShow: b }, tint);
        for (const w of worn.filter((x) => NECKWEAR[x])) await put(w, { uHold: 16, uWear: NECKWEAR[w] }, key);
        await put('n', { uShow: 128 }, tint); await put('E', { uShow: 256 }, tint); await put('F', { uHold: 256, uWear: Object.values(EYES)[(sp.eye || 0)] }, eye);
        for (const w of worn.filter((x) => HEADWEAR[x])) await put(w, { uHold: 256, uWear: HEADWEAR[w] }, HEADWEAR[w] >= 23 ? tint : key);
        console.log(n, v, f, Date.now() - t, fr.map((x) => x.toFixed(2)).join(' ')); t = Date.now();
    } row += 1; }
}
writeFileSync(out, await s.proof({ w: S * F.length, h: S * row, list })); await s.close();
