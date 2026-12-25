// features/familiarArt/recipe.mjs — what goes into the picture of ONE child's familiar or egg: which sculpted
// head, body and tail, which marks and clothes, in which colours and proportions. Pure (no DOM), and the
// same saved look always gives the same recipe. The pictures come from tools/familiar-art; paint.mjs paints.

import { WINGED } from './shapes.mjs';

export const SPECIES = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling', 'tidefin', 'stormwing', 'gemshell', 'starfoal', 'cloverhop'];
/** Coat and face marks by the numbers the pictures use. */
export const MARKS = {
    spots: 1, stripes: 2, scales: 3, stars: 4, swirl: 5, freckles: 6, runes: 7, socks: 8, saddle: 9, twoTone: 10, rosettes: 11, tigerBack: 12, constellation: 13, zigzag: 14, hearts: 15, bands: 16, bellyStar: 17,
    eyePatch: 20, faceStar: 21, faceHeart: 22, faceCrescent: 23, faceDiamond: 24, faceDots: 25, faceBlaze: 26, cheekFreckles: 27, cheekSwirls: 28, cheekWhiskerStripes: 29, cheekHearts: 30
};
const FACE_FROM = 20;
export const EGG_PATTERNS = { dots: 1, zigzag: 2, stripes: 3, stars: 4, hearts: 5 };
const cap = (word) => word[0].toUpperCase() + word.slice(1);
const clampForm = (level) => Math.max(1, Math.min(5, Math.round(Number(level)) || 1));

/** Who shows which sculpture: all of it is the child's own, from its seed. */
function sculpts(genome, form) {
    const own = genome.growth.sculpt;
    return { head: own.head, tail: own.tail, body: own.body, wings: form >= (WINGED[genome.typeId] || 9) ? own.wings : 0 };
}

/**
 * @param {object} genome from describeFamiliar
 * @param {number} level 1-5
 * @returns the picture's parts, back to front, each with what is painted or worn on it
 */
export function creatureRecipe(genome, level) {
    const form = clampForm(level);
    const g = genome.growth;
    const cross = genome.crossbreed;
    const none = (value) => !value || value === 'none';
    const { head, tail, body, wings } = sculpts(genome, form);
    const { main, second, belly, accent, eye } = genome.palette;
    const coat = [];
    if (!none(genome.marking)) coat.push([MARKS[genome.marking], 'second']);
    else if (form >= 2 && !none(g.pattern)) coat.push([MARKS[g.pattern], 'second']);
    if (!none(g.coat) && g.coat !== 'eyePatch') coat.push([MARKS[g.coat], g.coat === 'bellyStar' ? 'accent' : g.coat === 'twoTone' ? 'dusk' : 'second']);
    const face = [];
    if (g.coat === 'eyePatch') face.push([MARKS.eyePatch, 'second']);
    if (!none(g.faceMark)) face.push([MARKS[`face${cap(g.faceMark)}`], g.faceMark === 'blaze' ? 'belly' : 'accent']);
    if (!none(g.cheek)) face.push([MARKS[`cheek${cap(g.cheek)}`], g.cheek === 'freckles' ? 'dusk' : 'accent']);

    const on = { body: [], head: [], legs: [] };
    const wear = (place, name, paint) => on[place].push([name, paint]);
    if (form >= 4 && !none(g.mantle)) wear('body', g.mantle, 'cloth');
    else if (form >= 2 && g.gear === 'leafCape') wear('body', 'leafCape', 'leaf');
    if (form >= 2 && (g.gear === 'sash' || g.gear === 'satchel')) wear('body', g.gear, 'cloth');
    if (form >= 4 && !none(g.emblem)) wear('body', `emblem_${g.emblem}`, 'own');
    else if (!none(genome.keepsake) && genome.keepsake !== 'flower') wear('body', genome.keepsake, 'key');
    if (form >= 4 && (g.bands || g.armour === 'vambraces')) wear('legs', 'bands', 'own');
    const crowned = form === 5 && !none(g.crown5);
    if (cross?.slot === 'crown') wear('head', `kin_${cross.donor}_crown`, 'own');
    else if (crowned) wear('head', g.crown5, 'key');
    else if (!none(g.tuft)) wear('head', g.tuft, 'own');
    if (genome.keepsake === 'flower') wear('head', 'flower', 'key');
    if (form >= 2 && ['glasses', 'monocle', 'earring'].includes(g.gear)) wear('head', g.gear, 'key');

    return {
        species: genome.typeId, form, head, tail, body, wings, eyes: genome.eyes, shiny: Boolean(genome.shiny),
        kinTail: cross?.slot === 'tail' ? cross.donor : null, kinWings: cross?.slot === 'wings' ? cross.donor : null,
        coat, face, on,
        paint: { main, second, belly, accent, eye, key: genome.keepsakeColour, cloth: g.cloth, dusk: g.dusk },
        shape: g.shape,
        light: auraOf(genome, form)
    };
}

/** The light round a grown familiar: a sigil on the ground from form 3, one glow of its own from 4, more at 5. */
export function auraOf(genome, form) {
    const g = genome.growth; const out = { glow: genome.palette.glow, accent: genome.palette.accent, sigil: null, behind: [] };
    if (form >= 3) out.sigil = g.sigil;
    if (form === 4 && g.regalia4) out.behind.push(['', 'motesOrbit', 'runeCircle', 'lightWings', 'starburst'][g.regalia4]);
    if (form === 5) { if (g.extra5 !== 'none') out.behind.push(g.extra5); if (g.regaliaB !== 'none' && g.regaliaB !== 'banners') out.behind.push(g.regaliaB); }
    return out;
}

/** The egg: its species' ornament in one of three designs, a pattern of its own, its own shape and shade. */
export function eggRecipe(genome, progress, tints) {
    const g = genome.growth; const crack = progress >= 100 ? 3 : progress >= 80 ? 2 : progress >= 50 ? 1 : 0;
    return { species: genome.typeId, egg: true, crack, design: g.egg.design, pattern: EGG_PATTERNS[g.shell], patternPaint: g.egg.paint, tints, shape: g.egg, shiny: Boolean(genome.shiny) };
}

export const isFaceMark = (id) => id >= FACE_FROM;

/** Everything that can be seen of a recipe, as text: two children never share it (tests/familiar-art.test.mjs). */
export const recipeKey = (recipe) => JSON.stringify(recipe);
