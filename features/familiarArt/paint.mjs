// features/familiarArt/paint.mjs — paints one child's familiar from the sculpted pictures. Each picture holds,
// for every spot: the light on it, how much of each of the child's colours it takes, and what never changes
// (nose, gold, sparkle). Runs in a worker (worker.js); only canvases and numbers here, no page.

import { fileOf, NECK, HEAD, eyesAt, KIN_ORDER, TAILLESS } from './names.mjs';

import { linear, paintLayer } from '../../functions/livingHero/paint.mjs';
export { linear, paintLayer };

const LEAF = ['#5fae3a', '#2f7a2c', '#cfe8a8', '#f2c14e'];
/** The four colours a worn thing takes. */
function clothes(kind, paint) {
    if (kind === 'own') return [paint.main, paint.second, paint.belly, paint.accent];
    if (kind === 'leaf') return LEAF;
    return [kind === 'cloth' ? paint.cloth : paint.key, paint.second, paint.belly, paint.accent];
}

/** The names of the sheets a picture is painted from; small pictures come from small sheets. */
export function sheetsFor(recipe, small) {
    return filesFor(recipe).map((file) => `${recipe.species}-${recipe.egg ? 'egg' : recipe.form}_${file}${small ? '-s' : ''}`);
}
/** Every file a recipe needs, so a picture loads nothing it does not show. */
export function filesFor(recipe) {
    if (recipe.egg) return [`egg${recipe.design}`];
    return [...new Set(partsOf(recipe).flatMap(([, layers]) => layers.map(([file]) => file)))];
}

/** The moving parts, back to front, with the pictures laid on each: [part, [[file, layer, colours, marks]...]] */
export function partsOf(recipe) {
    const p = recipe.paint; const own = [p.main, p.second, p.belly, p.accent]; const eye = [p.eye, p.second, p.belly, p.accent];
    const paints = { second: p.second, accent: p.accent, belly: p.belly, dusk: p.dusk };
    const coat = recipe.coat.map(([id, colour]) => [id, paints[colour]]); const face = [...coat.filter(([id]) => id !== 17), ...recipe.face.map(([id, colour]) => [id, paints[colour]])];
    const H = `head${recipe.head}`; const B = `body${recipe.body}`; const bands = (leg) => (recipe.on.legs.length ? [['gold', `bands_${leg}`, own, []]] : []);
    const kin = KIN_ORDER.indexOf(recipe.kinWings) >= 0; const leg = (name) => [name, [['base', name, own, coat], ...bands(name)]];
    const worn = (list, order) => [...list].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([name, kind]) => [name.startsWith('kin_') ? `crown_${name.split('_')[1]}` : name, kind]).map(([name, kind]) => [fileOf(name), name, clothes(kind, p), []]);
    return [
        ['tail', recipe.kinTail ? [['kinTail', `tail_${recipe.kinTail}`, own, []]] : recipe.tail < 3 && TAILLESS.has(`${recipe.species}-${recipe.form}`) ? [] : [[`tail${recipe.tail}`, 'tail', own, coat]]],
        ['wingF', kin ? [['kinWings', `wingF_${recipe.kinWings}`, own, []]] : [[recipe.wings ? `wings${recipe.wings}` : 'base', 'wingF', own, []]]],
        leg('legFF'), leg('legFB'),
        ['body', [[B, 'body', own, coat]]],
        leg('legNB'), leg('legNF'),
        ['cloth', worn(recipe.on.body, NECK)],
        ['wingN', kin ? [['kinWings', `wingN_${recipe.kinWings}`, own, []]] : [[recipe.wings ? `wings${recipe.wings}` : 'base', 'wingN', own, []]]],
        ['head', [[H, 'head', own, face]]],
        ['eyes', [[...eyesAt(recipe.eyes), eye, []]]],
        ['lids', [['base', 'eyes_lids', own, []]]],
        ['hat', worn(recipe.on.head, HEAD)]
    ];
}
