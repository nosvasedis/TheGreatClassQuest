// node tools/familiar-art/render-things.mjs things | road | homes | cards species[,species]: the bowls, balls and treasures
// (one sheet each species, one of treasures) the parade's meadow, the homes and their little postcards into assets/familiars/home/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openStudio } from './studio.mjs';
import { PLACES, placeShader, placeUniforms } from './place.mjs';
import { THINGS, thingShader } from './things.mjs';
const OUT = fileURLToPath(new URL('../../assets/familiars/home/', import.meta.url)); mkdirSync(OUT, { recursive: true });
const [what, names = PLACES.join(','), stages = '0,1,2,3,4,5'] = process.argv.slice(2); const s = await openStudio(); let bytes = 0;
const save = (name, b64) => { const b = Buffer.from(b64, 'base64'); writeFileSync(`${OUT}${name}.webp`, b); bytes += b.length; };
if (what === 'things') { await s.compile('things', thingShader()); for (const [i, n] of THINGS.entries()) save(n, await s.scene({ program: 'things', w: n.startsWith('own') ? 240 : 170, h: n.startsWith('own') ? 240 : 170, aa: 4, u: { i: { ZI: 0, uThing: i, uStage: 0 }, f: { uNight: 0 } }, quality: 0.85 })); }
else if (what === 'road') { await s.compile('cloverhop', placeShader('cloverhop')); save('road', await s.scene({ program: 'cloverhop', w: 1900, h: 900, aa: 2, u: placeUniforms(-1, 0, 1900), quality: 0.8 })); }
else if (what === 'cards') for (const n of names.split(',')) { await s.compile(n, placeShader(n)); for (const st of stages.split(',')) save(`${n}-${st}-card`, await s.scene({ program: n, w: 380, h: 180, aa: 3, u: placeUniforms(+st, 0, 380), quality: 0.78 })); }
else for (const n of names.split(',')) { await s.compile(n, placeShader(n)); for (const st of stages.split(',')) for (const k of [0, 1]) save(`${n}-${st}-${k ? 'night' : 'day'}`, await s.scene({ program: n, w: 1900, h: 900, aa: 2, u: placeUniforms(+st, k, 1900), quality: 0.8 })); console.log(n, Math.round(bytes / 1024), 'KB so far'); }
await s.close(); console.log('done', Math.round(bytes / 1024), 'KB');
