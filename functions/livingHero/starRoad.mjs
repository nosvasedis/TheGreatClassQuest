// functions/livingHero/starRoad.mjs: the Star Road of the Hero Maker. Every 5 stars a child collects this school year
// open one more chest with clothes, accessories and other choices. Pure; the browser and the server read the same table.
//
// How long the road is: two lessons a week from 15 September to 15 June, without the holidays of the school calendar
// (utils/schoolCalendar.mjs), are about 68 lessons. With 2 stars a lesson and a few absences that is about 128 stars, so
// the last chest stands at 120 and a usual child opens it around the end of May (tests/star-road.test.mjs counts it again).
//
// What is NOT here is free from the first day: skin, hair, eyes, feelings, glasses, voices, colours and a first
// wardrobe. Things with `sold` belong to the Mystic Market, class clothes to the level, treasures to the Satchel.
// The count is `student_scores.totalStars`, which begins again every September; a hero keeps what it already wears.
import { KINDS, presetById, SKINS, traitsFor } from './catalogue.mjs';

/** Every chest: its name and what lies in it. `back` holds for wings that grow on the body too. */
const CHESTS = [
    ['Forest Path', { outfit: 'ranger', hat: 'ranger laurel', back: 'quiver', magic: 'fireflies', power: 'leafwhirl', cheek: 'leaf', charm: 'leaf' }],
    ['Golden Autumn', { kind: 'squirrel', outfit: 'leafcloak', hat: 'acorn pumpkin beret', scene: 'autumn', aura: 'leaves', tail: 'squirrel leaf' }],
    ['Midnight Cauldron', { kind: 'goblin', outfit: 'witch', hat: 'witch nightcap', prop: 'potion crystal broom', scene: 'night', magic: 'moons', iris: 'moon', cheek: 'moon', pattern: 'moons' }],
    ['Secret Laboratory', { kind: 'owl', outfit: 'lab', hat: 'scholar', prop: 'magnifier flask', magic: 'letters', power: 'sparks', iris: 'swirl dots' }],
    ['Ballet Stage', { outfit: 'tutu', hat: 'tiara', back: 'petal', prop: 'lollipop', power: 'bloom', iris: 'flower', cheek: 'daisy', pattern: 'flowers', mane: 'braid' }],
    ['First Snow', { kind: 'yeti', outfit: 'parka', hat: 'santa earmuffs', scene: 'snow', magic: 'snow', power: 'blizzard', cheek: 'snowflake', charm: 'snowflake' }],
    ['Silent Shadows', { kind: 'ghost', outfit: 'ninja', hat: 'party', face: 'ninja_mask', back: 'nightsail', aura: 'moon', power: 'vanish', tail: 'twin', hairMix: 'streaks' }],
    ['Frozen Lake', { outfit: 'frostgown', hat: 'snowcrown', back: 'ice dewglass', scene: 'crystal', aura: 'frost', tail: 'crystal' }],
    ['Viking Ship', { outfit: 'viking', hat: 'horned', prop: 'hammer shield', scene: 'fire', magic: 'embers', cheek: 'warrior' }],
    ['Clockwork City', { kind: 'robot', outfit: 'trench', hat: 'deerstalker lantern_horn', face: 'monocle', back: 'gears', tail: 'plug', mane: 'curls' }],
    ['Dinosaur Dojo', { kind: 'dino', outfit: 'gi', prop: 'fan', tail: 'dino ringed', mark: 'swirls', cheek: 'paw' }],
    ['Pirate Bay', { kind: 'otter', outfit: 'pirate', hat: 'pirate sailor', face: 'eye_patch', prop: 'telescope', scene: 'sea', magic: 'gems', tail: 'otter', cheek: 'shell', charm: 'shell' }],
    ['Royal Ball', { outfit: 'gown', back: 'butterfly', prop: 'sceptre', magic: 'butterflies', aura: 'hearts', power: 'butterflies', iris: 'heart', cheek: 'butterfly', charm: 'butterfly', pattern: 'hearts', mark: 'hearts' }],
    ['Big Concert', { outfit: 'rocker', hat: 'headphones', face: 'star_shades', prop: 'guitar microphone drum', scene: 'candy', magic: 'notes', power: 'song', iris: 'star', cheek: 'note', charm: 'note', pattern: 'stars', hairMix: 'halves' }],
    ['Coral Sea', { kind: 'dolphin', outfit: 'seashell', prop: 'trident', power: 'splash', pattern: 'waves' }],
    ['Castle Gate', { kind: 'griffin', outfit: 'armour', hat: 'helm', back: 'raven', prop: 'sword', magic: 'bolts', power: 'thunder', cheek: 'bolt', charm: 'bolt', mane: 'sweep' }],
    ['Summer Harbour', { kind: 'bug', outfit: 'sailor', hat: 'sunhat', back: 'swallowtail', scene: 'beach', magic: 'clovers', cheek: 'berry clover', charm: 'berry clover' }],
    ['Over the Rainbow', { kind: 'unicorn', outfit: 'toga', hat: 'halo spartan', back: 'seraph feathers', scene: 'rainbow', magic: 'rainbow feathers', aura: 'rainbow', power: 'rainbow', iris: 'sun', cheek: 'sun', tail: 'horse' }],
    ['Space Station', { kind: 'alien', outfit: 'space', hat: 'bubble', back: 'jetpack', scene: 'space', magic: 'planets comets', iris: 'galaxy', cheek: 'planet comet', charm: 'planet comet', tail: 'comet' }],
    ['Musketeer Road', { outfit: 'musketeer', hat: 'plume', back: 'royal_cape', prop: 'rapier quill', pattern: 'diamonds' }],
    ['Fire Temple', { kind: 'phoenix', outfit: 'samurai', hat: 'kabuto', back: 'firebird fire', prop: 'torch', aura: 'flame', power: 'phoenix', tail: 'phoenix flame' }],
    ['Throne Room', { outfit: 'doublet', hat: 'crown', prop: 'trophy', mark: 'stars', tail: 'peacock' }],
    ['Grand Circus', { outfit: 'ringmaster', hat: 'tophat', aura: 'stars' }],
    ['Dragon Sky', { kind: 'dragon', outfit: 'starcoat', back: 'dragon starmoth', aura: 'spell galaxy', power: 'fire', tail: 'dragon' }]
];
/** One rule a teacher can say aloud: every 5 stars open a chest. */
export const STARS_A_CHEST = 5;
/** [{ stars, name, things: [{ slot, id }] }], the nearest first. */
export const STAR_ROAD = CHESTS.map(([name, inside], i) => ({ stars: (i + 1) * STARS_A_CHEST, name, things: Object.entries(inside).flatMap(([slot, ids]) => ids.split(' ').map((id) => ({ slot, id }))) }));
const NEEDS = new Map(STAR_ROAD.flatMap((c) => c.things.map((t) => [`${t.slot}:${t.id}`, c.stars])));
/** Special ears, horns and crests: every kind has three, and they open one after the other. People borrow theirs. */
const TRAIT_NEEDS = [15, 45, 75];
const BORROWED_NEEDS = { cat: 5, fox: 10, bunny: 25, bear: 30, antlers: 40, ram: 45, fins: 75, feelers: 85 };

/** How many stars of this year open a thing; 0: free from the first day. kind: whose ears a `trait` is. */
export function starsFor(slot, id, kind = '') {
    if (!id) return 0; if (slot === 'wings') return NEEDS.get(`back:${id}`) || 0;
    if (slot === 'trait') return KINDS[kind]?.hair ? BORROWED_NEEDS[id] || 0 : TRAIT_NEEDS[Object.keys(traitsFor(kind)).indexOf(id)] || 0;
    return NEEDS.get(`${slot}:${id}`) || 0;
}
/** Everything the road can hold back, as the recipe names it. */
export const ROAD_SLOTS = ['kind', 'outfit', 'hat', 'face', 'back', 'wings', 'prop', 'charm', 'trait', 'mane', 'tail', 'mark', 'hairMix', 'iris', 'cheek', 'pattern', 'magic', 'aura', 'power', 'scene'];
/** Is it open? Without a number of stars everything is (previews). `kept`: the hero saved last; what it wears stays its own. */
export function isOpen(slot, id, { stars, kept = null, kind = '' } = {}) {
    if (!Number.isFinite(stars)) return true; if (kept && kept[slot] === id && (slot !== 'trait' || kept.kind === kind)) return true;
    return starsFor(slot, id, kind) <= stars;
}
/** What makes a ready hero or a look what it is; the smaller things (glow, magic, world…) wait on their own. */
const SIGNATURE = ['kind', 'outfit', 'hat', 'face', 'back', 'wings', 'prop'];
/** The stars that open a whole look: those of its last piece. */
export const starsForLook = (look, o = {}) => Math.max(0, ...SIGNATURE.filter((slot) => look[slot] && !isOpen(slot, look[slot], o)).map((slot) => starsFor(slot, look[slot])));
export const starsForPreset = (id, o = {}) => starsForLook(presetById(id).look, o);

const INSTEAD = { outfit: 'casual', magic: 'stars', aura: 'none', scene: 'meadow', power: 'starburst', iris: 'round' };
const BELONGS = { hat: ['hatWear'], face: ['faceWear'], back: ['backWear'], prop: ['propWear'], charm: ['charmWear'], wings: ['wingsWear'], mark: ['markColour'], cheek: ['cheekColour'], pattern: ['patternColour'], hairMix: ['mixColour'] };
/** The hero without anything that is still in a closed chest. The same object comes back when nothing changed. */
export function withoutLocked(hero, stars, kept = null) {
    if (!hero) return hero; const shut = ROAD_SLOTS.filter((slot) => hero[slot] && !isOpen(slot, hero[slot], { stars, kept, kind: hero.kind })); if (!shut.length) return hero; const out = { ...hero };
    for (const slot of shut) {
        if (slot === 'kind') { Object.assign(out, { kind: 'human', coat: [SKINS[2]], hair: hero.hair || 'tousled' }); for (const k of ['trait', 'mane', 'wings', 'wingsWear', 'mark', 'markColour', 'mouth', 'bare']) delete out[k]; }
        else if (INSTEAD[slot]) out[slot] = INSTEAD[slot]; else { delete out[slot]; for (const k of BELONGS[slot] || []) delete out[k]; }
    }
    return out;
}
/** Where a child stands on the road: { stars, last, next, left, share } (last and next are chests, or null at the ends). */
export function roadAt(stars) {
    const n = Math.max(0, Number(stars) || 0); const next = STAR_ROAD.find((c) => c.stars > n) || null; const last = STAR_ROAD.filter((c) => c.stars <= n).at(-1) || null;
    return { stars: n, last, next, left: next ? Math.ceil(next.stars - n) : 0, share: next ? Math.min(1, (n - (last?.stars || 0)) / STARS_A_CHEST) : 1 };
}
