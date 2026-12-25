// features/familiarArt/names.mjs — the names of the layers inside the pictures, shared by the picture maker
// (tools/familiar-art/render.mjs) and the painter.
import { MORE_EYES } from './shapes.mjs';

export const KIN_ORDER = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling', 'tidefin', 'stormwing', 'gemshell', 'starfoal', 'cloverhop'];
/** Worn on the body and on the head, first is drawn first. */
export const NECK = ['cape', 'mantle', 'scarfCape', 'leafCape', 'sash', 'satchel', 'scarf', 'bell', 'bandana', 'gem', 'bow', 'emblem_gem', 'emblem_star', 'emblem_moon', 'emblem_sun', 'emblem_heart', 'emblem_rune', 'emblem_leaf'];
export const HEAD = ['earring', 'cowlick', 'curl', 'spikes', 'floof', 'antenna', 'twinCurl', 'leafy', 'circlet', 'laurel', 'tiara', 'starDiadem', 'flowerCrown', 'horned', 'flower', 'glasses', 'monocle'];
export const EYE_LAYERS = { round: 'eyes_round', big: 'eyes_big', gem: 'eyes_gem', star: 'eyes_star', happy: 'eyes_happy', moon: 'eyes_moon' };
/** The file and layer of a pair of eyes: the newer ones lie in a file of their own. */
export const eyesAt = (name) => (MORE_EYES[name] ? ['moreEyes', `eyes_${name}`] : ['base', EYE_LAYERS[name] || 'eyes_round']);

const GROUPS = { keep: ['scarf', 'bell', 'bandana', 'gem', 'bow'], gear: ['sash', 'satchel', 'leafCape', 'glasses', 'monocle', 'earring'], robe: ['cape', 'mantle', 'scarfCape'], tuft: ['flower', 'cowlick', 'curl', 'spikes', 'floof', 'antenna', 'twinCurl', 'leafy'], crown: ['circlet', 'laurel', 'tiara', 'starDiadem', 'flowerCrown', 'horned'] };
export const WEAR_FILES = [...Object.keys(GROUPS), 'gold', 'kinCrown', 'kinWings', 'kinTail'];
/** The file a worn thing (or a part from another species) is in: a creature loads only the files it needs. */
export const fileOf = (name) => (name.startsWith('crown_') ? 'kinCrown' : name.startsWith('wing') ? 'kinWings' : name.startsWith('tail_') ? 'kinTail' : Object.keys(GROUPS).find((g) => GROUPS[g].includes(name)) || 'gold');
const FROM = { cape: 4, mantle: 4, scarfCape: 4, leafCape: 2, sash: 2, satchel: 2, glasses: 2, monocle: 2, earring: 2, circlet: 5, laurel: 5, tiara: 5, starDiadem: 5, flowerCrown: 5, horned: 5 };
/** The first form that can wear a thing, so no picture is made that nobody can wear. */
export const firstForm = (name) => (name.startsWith('emblem_') ? 4 : FROM[name] || 1);
/** Babies whose species' own tails have not grown yet (the other shapes show from the start). */
export const TAILLESS = new Set(['thornback-1', 'veilshade-1']);
