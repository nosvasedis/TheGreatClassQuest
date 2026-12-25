// node tools/familiar-art/look-egg.mjs out.png px: the ten eggs, whole, cracking and opened.
import { writeFileSync } from 'node:fs';
import { openStudio } from './studio.mjs';
import { eggShader } from './egg.mjs';
import { eggUniforms } from './clay.mjs';
import { KIN } from './kin.mjs';
import { describeFamiliar, eggTints, getFamiliarPresets } from '../../features/familiarForge.mjs';
const [out, px = '140'] = process.argv.slice(2); const S = +px; const s = await openStudio(); await s.compile('egg', eggShader()); const list = [];
for (const [r, n] of KIN.entries()) for (const [c, i] of [{ uShow: 1 }, { uShow: 1, crack: 1 }, { uShow: 1, crack: 2 }, { uShow: 1, crack: 3 }, { uShow: 4 }, { uShow: 2 }].entries()) {
    const key = `${n}${c}`; const p = await s.draw({ key, program: 'egg', w: S, h: S, aa: 2, u: eggUniforms(r, S, i) }); const tint = eggTints(describeFamiliar(n, { v: 1, preset: getFamiliarPresets(n)[0].id, seed: 5 }));
    if (p) list.push({ key, x: ((r % 2) * 6 + c) * S + p.x, y: Math.floor(r / 2) * S + p.y, tint });
}
writeFileSync(out, await s.proof({ w: S * 12, h: S * 5, list })); await s.close(); console.log('ok');
