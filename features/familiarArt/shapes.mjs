// features/familiarArt/shapes.mjs — which shapes each species can be born with, beside its own three heads and
// tails and its own wings. The numbers are the sculptures in tools/familiar-art/shapes.mjs; the picture maker, the
// roll of a child's familiar (familiarForge.mjs) and the Den's trait list all read them here. Pure.

export const EARS = {
    emberfang: [20, 21, 22, 23, 26, 28, 24, 25, 8], frostpaw: [1, 12, 5, 7, 11, 2, 3, 10, 6], thornback: [6, 2, 12, 3, 4, 1, 23, 9, 25],
    veilshade: [1, 2, 10, 3, 5, 7, 11, 12, 6], sparkling: [40, 41, 42, 43, 44, 45, 46, 48, 47], tidefin: [8, 1, 2, 13, 6, 12, 7, 10, 4],
    stormwing: [9, 42, 3, 7, 40, 43, 46, 44, 5], gemshell: [8, 27, 2, 21, 25, 13, 22, 26, 12], starfoal: [11, 2, 12, 6, 5, 3, 9, 7, 1], cloverhop: [2, 12, 6, 1, 14, 7, 5, 4, 3]
};
export const TAILS = {
    emberfang: [0, 7, 2, 6, 8], frostpaw: [0, 1, 2, 3, 4], thornback: [0, 1, 5, 12, 13], veilshade: [0, 1, 2, 4, 3], sparkling: [9, 10, 11, 12, 2],
    tidefin: [7, 2, 3, 4, 1], stormwing: [10, 11, 12, 9, 5], gemshell: [8, 2, 0, 13, 7], starfoal: [0, 2, 1, 6, 12], cloverhop: [1, 0, 2, 3, 6]
};
/** From which form a species has wings of its own. */
export const WINGED = { emberfang: 1, sparkling: 1, stormwing: 1, veilshade: 5, starfoal: 5 };
/** Its own wings are 0; the others are drawn for every winged species. */
export const WINGS = [0, 3, 4, 5, 6];
export const MORE_EYES = { sleepy: 100, almond: 101, tall: 102, button: 103, sparkle: 104, slit: 105, heart: 106, wide: 107, lashes: 108 };

const EAR_NAMES = { 1: 'Fennec ears', 2: 'Round ears', 3: 'Folded ears', 4: 'Long floppy ears', 5: 'Lynx ears', 6: 'Leaf ears', 7: 'Curled ears', 8: 'Fin ears', 9: 'Feather ears', 10: 'Bat ears', 11: 'Tall slim ears', 12: 'Puppy ears', 13: 'Feathery gills', 14: 'One ear up, one down', 20: 'Spiral horns', 21: 'Bull horns', 22: 'Spiky crown', 23: 'Antlers', 24: 'Swept-back horns', 25: 'Button horns', 26: 'Ram horns', 27: 'Crystal horns', 28: 'Flame horns', 40: 'Cockatoo crest', 41: 'Peacock crest', 42: 'Curly crest', 43: 'Feather brows', 44: 'Fluffy mohawk', 45: 'Pompom crest', 46: 'Little feelers', 47: 'Spiky mohawk', 48: 'Petal crest' };
const TAIL_NAMES = { 0: 'Lion tail', 1: 'Squirrel tail', 2: 'Spiral tail', 3: 'Ringed tail', 4: 'Forked tail', 5: 'Puff tail', 6: 'Heart tail', 7: 'Fin tail', 8: 'Spiky club tail', 9: 'Ribbon tail', 10: 'Swallow tail', 11: 'Fan tail', 12: 'Grand plume tail', 13: 'Leafy tail' };
const WING_NAMES = { 3: 'Long slim wings', 4: 'Round wings', 5: 'Butterfly wings', 6: 'Dragonfly wings' };

/** What the trait list calls its special shapes; its species' own shapes need no word. */
export function shapeTraits(typeId, sculpt, level, wingsBorrowed = false, tailBorrowed = false) {
    const out = [];
    if (sculpt.head > 2) out.push(EAR_NAMES[EARS[typeId][sculpt.head - 3]]);
    if (sculpt.tail > 2 && !tailBorrowed) out.push(TAIL_NAMES[TAILS[typeId][sculpt.tail - 3]]);
    if (sculpt.wings && !wingsBorrowed && level >= (WINGED[typeId] || 9)) out.push(WING_NAMES[sculpt.wings]);
    return out;
}
