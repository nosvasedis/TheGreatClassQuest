// node tools/hero-forge/recipes.mjs [preset,preset] : the ready heroes as lists of pictures, for look.py
import { PRESETS } from '../../features/heroArt/catalogue.mjs';
import { heroFromPreset, partsOf, RESTING } from '../../features/heroArt/recipe.mjs';
const want = process.argv[2]?.split(',');
console.log(JSON.stringify(PRESETS.filter((p) => !want || want.includes(p.id)).map((p) => ({ id: p.id, name: p.name, parts: partsOf(heroFromPreset(p.id)).filter(([n]) => !RESTING.has(n)) }))));
