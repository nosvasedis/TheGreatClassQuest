// node tools/familiar-art/look-place.mjs outDir species[,species] stages nights width: quick looks at the homes.
import { writeFileSync } from 'node:fs';
import { openStudio } from './studio.mjs';
import { placeShader, placeUniforms } from './place.mjs';
const [out, names, stages = '5', nights = '0', width = '640'] = process.argv.slice(2); const w = Number(width); const s = await openStudio();
for (const n of names.split(',')) { try { await s.compile(n, placeShader(n)); for (const st of stages.split(',')) for (const k of nights.split(',')) writeFileSync(`${out}/place-${n}-${st}-${k}.webp`, Buffer.from(await s.scene({ program: n, w, h: Math.round((w * 9) / 19), aa: 1, u: placeUniforms(+st, +k, w), quality: 0.9 }), 'base64')); console.log(n, 'ok'); } catch (e) { console.log(n, String(e.message).slice(0, 900)); } }
await s.close();
