// functions/livingHero/teacher.mjs: the Quest Master, a teacher's own figure. Pure.
// Not a child's hero: a grown-up, about three heads tall, in long coats and cardigans (tools/hero-forge/masters.py), with a
// small, calm choice of things. It is a record the heroes' painter understands (`gm: true` marks it), so <living-hero>
// and heroPicture() show it like any other. A saved figure stores these ids: never rename or reuse one.
import { FACES, HAIRS, MOODS, PROPS } from './catalogue.mjs';

const named = (list) => Object.fromEntries(list.map(([id, name, more]) => [id, { name, ...more }]));
export const GM_OUTFITS = named([['guide', 'Travelling coat'], ['scholar', 'Tweed jacket'], ['story', 'Warm cardigan'], ['gala', 'Evening dress'], ['explorer', 'Field waistcoat'], ['keeper', 'Star robe'], ['campus', 'Shirt and tie'], ['pullover', 'Star jumper']]);
/** The cloth: coat, second colour, accent. */
export const GM_CLOTHS = named([
    ['teal', 'Deep teal', { wear: ['#1f6f78', '#e9d9b6', '#c9843a'] }], ['plum', 'Plum', { wear: ['#6b3f78', '#ecd9c6', '#d9a441'] }], ['forest', 'Forest', { wear: ['#3f6b4a', '#e6d3a8', '#a8563a'] }],
    ['sea', 'Sea glass', { wear: ['#409a99', '#293d57', '#e7cc88'] }], ['rose', 'Wild rose', { wear: ['#b95676', '#523353', '#fed9ab'] }], ['ink', 'Ink', { wear: ['#343245', '#676480', '#ead9bc'] }],
    ['sky', 'Summer sky', { wear: ['#88bbeb', '#33435f', '#b23952'] }], ['honey', 'Honey', { wear: ['#d99537', '#503a37', '#fff1cb'] }], ['lilac', 'Lilac', { wear: ['#9985cc', '#433252', '#f3cd81'] }],
    ['wine', 'Wine', { wear: ['#8c2f45', '#efe0cc', '#3f5a78'] }], ['midnight', 'Midnight', { wear: ['#2f3f73', '#c9d3ea', '#d9a441'] }], ['sand', 'Warm sand', { wear: ['#b58a5a', '#5a6b78', '#8c3f3a'] }]
]);
const CUTS = named([['buzz','Buzz cut'], ['receding','High temples'], ['fringe','Bald crown'], ['slick','Swept back']]);
export const GM_HAIR_NAMES = { ...HAIRS, ...CUTS };
export const GM_HAIRS = ['parted', 'swoop', 'tousled', 'pixie', 'coils', 'curls', 'bob', 'long', 'wavy', 'ponytail', 'bun', 'locs', 'scarf', ...Object.keys(CUTS), 'quiff', 'spikes', 'afro', 'puffs', 'braids', 'crown_braid', 'side_shave', 'topknot', 'twists', 'cornrows', 'box_braids', 'ringlets', 'side_braid', 'half_bun', 'victory'];
export const GM_HAIR_COLOURS = ['#2a2024', '#4a2d22', '#7a4526', '#b06a35', '#d9b06a', '#a83f2c', '#8f8d96', '#e9e6e2'];
export const GM_SKINS = ['#fbe0cc', '#f4c9a8', '#e3aa80', '#c98a62', '#a86a45', '#84502f', '#5e3823'];
export const GM_EYES = ['#5b3a24', '#7a5a2c', '#3f7a4a', '#3a78b8', '#5b6470'];
export const GM_BEARD_STYLES = named([['stubble', 'Stubble'], ['short', 'Short beard'], ['boxed', 'Short boxed'], ['full', 'Full beard'], ['goatee', 'Goatee'], ['strap', 'Chin strap'], ['long', 'Long beard']]);
export const GM_MOUSTACHE_STYLES = named([['neat', 'Classic'], ['pencil', 'Pencil'], ['chevron', 'Chevron'], ['horseshoe', 'Horseshoe'], ['curl', 'Handlebar']]);
export const GM_BEARDS = Object.keys(GM_BEARD_STYLES);
export const GM_MOUSTACHES = Object.keys(GM_MOUSTACHE_STYLES);
export const GM_SPECS = { ...FACES, ...named([['oval','Oval'], ['circle','Oversized'], ['reader','Readers'], ['hex','Hexagon'], ['cat','Cat eye']]) };
export const GM_GLASSES = ['round_glasses', 'square_glasses', 'oval', 'circle', 'reader', 'hex', 'cat'];
export const GM_FRAMES = ['#4a3a34','#242132','#b5823b','#93a1b5','#a43348','#326667','#524796','#c75a87'];
export const GM_FEATURES = {
    eyes: ['almond','round','soft','big','droop','button'], brow: ['natural','bold','thin','short','bushy','none'],
    mouth: ['', 'smile','small','smirk','grin','beam','laugh','line'], cheek: ['', 'rosy','freckles','star','leaf','heart'],
    hairMix: ['', 'temples', 'pepper', 'streaks','tips','halves'], greeting: ['wave','nod','wink','proud','giggle','dance']
};
const extraThings = {
    paintbrush: '#e85674', magnifier: '#5d3b2a', microphone: '#505a81', staff: '#7452bd',
    wand: '#fbc45a', flask: '#63e0d0', trophy: '#f7be37', apple: '#d93436', snowglobe: '#79d9ff'
};
export const GM_THINGS = named([['book', 'Book', { held: 'cup', wear: ['#a8433f', '#f0b429', '#f7efe2'] }], ['mug', 'Cup of tea', { held: 'cup', wear: ['#3f8a94', '#fff1d0', '#ffffff'] }], ['lantern', 'Lantern', { wear: ['#d9a441', '#f0b429', '#ffffff'] }], ['quill', 'Quill', { wear: ['#2f93b8', '#f7efe2', '#f0b429'] }], ['pointer', 'Star pointer', { wear: ['#ffcf4d', '#f0b429', '#ffffff'] }],
    ...Object.entries(extraThings).map(([id, colour]) => [id, PROPS[id].name, { wear: PROPS[id].wear || [colour, '#efb947', '#fff5cb'], held: ['apple','snowglobe','flask','trophy'].includes(id) ? 'cup' : 'hold' }])]);
export const GM_PLACES = named([['gm_study', 'The study'], ['gm_tower', 'The star tower'], ['gm_garden', 'The glasshouse']]);
export const GM_MOODS = ['kind', 'happy', 'proud', 'calm'];

/** Quest Masters to begin with. */
export const GM_READY = [
    { id: 'traveller', name: 'The Traveller', look: { skin: 1, hair: 'parted', hairColour: 1, beard: 'short', eye: 0, outfit: 'guide', cloth: 'teal', thing: 'lantern', place: 'gm_study', mood: 'kind' } },
    { id: 'storyteller', name: 'The Storyteller', look: { skin: 2, hair: 'wavy', hairColour: 2, eye: 2, glasses: 'round_glasses', lash: true, outfit: 'story', cloth: 'wine', thing: 'book', place: 'gm_study', mood: 'happy' } },
    { id: 'stargazer', name: 'The Stargazer', look: { skin: 5, hair: 'coils', hairColour: 0, eye: 0, outfit: 'keeper', cloth: 'midnight', thing: 'pointer', place: 'gm_tower', mood: 'proud' } },
    { id: 'scholar', name: 'The Scholar', look: { skin: 0, hair: 'swoop', hairColour: 6, beard: 'moustache', eye: 3, glasses: 'square_glasses', outfit: 'scholar', cloth: 'sand', thing: 'mug', place: 'gm_study', mood: 'calm' } },
    { id: 'gardener', name: 'The Gardener', look: { skin: 3, hair: 'ponytail', hairColour: 1, eye: 1, lash: true, outfit: 'explorer', cloth: 'forest', thing: 'quill', place: 'gm_garden', mood: 'happy' } },
    { id: 'evening_star', name: 'The Evening Star', look: { skin: 4, hair: 'bun', hairColour: 0, eye: 0, lash: true, outfit: 'gala', cloth: 'plum', thing: '', place: 'gm_tower', mood: 'kind' } },
    { id: 'artist', name: 'The Artist', look: { skin: 3, hair: 'ringlets', hairColour: 1, hairMix: 'tips', mix: 3, eyes: 'soft', cheek: 'freckles', glasses: 'cat', frame: 4, outfit: 'pullover', cloth: 'sea', thing: 'paintbrush', place: 'gm_garden', mood: 'happy', greeting: 'wink' } },
    { id: 'inventor', name: 'The Inventor', look: { skin: 1, hair: 'receding', hairColour: 1, hairMix: 'temples', mix: 7, beard: 'boxed', moustache: 'neat', beardColour: 6, glasses: 'reader', eye: 3, outfit: 'campus', cloth: 'sky', thing: 'flask', place: 'gm_study', mood: 'kind', greeting: 'nod' } },
    { id: 'host', name: 'The Host', look: { skin: 6, hair: 'twists', hairColour: 0, eyes: 'round', mouth: 'grin', glasses: 'hex', frame: 2, outfit: 'scholar', cloth: 'rose', thing: 'microphone', place: 'gm_tower', mood: 'proud', greeting: 'dance' } }
];

const has = (list, v) => typeof v === 'string' && Object.hasOwn(list, v);
const nth = (list, v, or) => (Number.isInteger(v) && v >= 0 && v < list.length ? v : or);
/** Any object in, a complete Quest Master out. The choices are ids and numbers; the colours the painter needs are added here. */
export function normalizeTeacher(raw) {
    const s = raw && typeof raw === 'object' ? raw : {}; const base = GM_READY[0].look; const look = s.look && typeof s.look === 'object' ? s.look : s;
    const skin = nth(GM_SKINS, look.skin, base.skin); const tone = nth(GM_HAIR_COLOURS, look.hairColour, base.hairColour); const eye = nth(GM_EYES, look.eye, base.eye); const cloth = has(GM_CLOTHS, look.cloth) ? look.cloth : base.cloth; const place = has(GM_PLACES, look.place) ? look.place : base.place;
    // Older figures stored a handlebar alone as beard=moustache, or baked into beard=long.
    const legacy = look.moustache === undefined && (look.beard === 'moustache' || look.beard === 'long');
    const moustache = legacy ? 'curl' : GM_MOUSTACHES.includes(look.moustache) ? look.moustache : '';
    const beardColour = nth(GM_HAIR_COLOURS, look.beardColour, -1);
    const chosen = { skin, hair: look.hair === undefined ? base.hair : GM_HAIRS.includes(look.hair) ? look.hair : '', hairColour: tone, beard: GM_BEARDS.includes(look.beard) ? look.beard : '', moustache, beardColour, eye, lash: look.lash === true, glasses: GM_GLASSES.includes(look.glasses) ? look.glasses : '', outfit: has(GM_OUTFITS, look.outfit) ? look.outfit : base.outfit, cloth, thing: has(GM_THINGS, look.thing) ? look.thing : '', place, mood: GM_MOODS.includes(look.mood) ? look.mood : base.mood };
    for (const [key, values] of Object.entries(GM_FEATURES)) chosen[key] = values.includes(look[key]) ? look[key] : values[0];
    chosen.frame = nth(GM_FRAMES, look.frame, -1);
    chosen.mix = nth(GM_HAIR_COLOURS, look.mix, 6);
    chosen.trim = nth(GM_FRAMES, look.trim, -1);
    const wear = [...GM_CLOTHS[cloth].wear];
    if (chosen.trim >= 0) wear[2] = GM_FRAMES[chosen.trim];
    const out = { v: 1, gm: true, look: chosen, kind: 'human', coat: [GM_SKINS[skin], GM_SKINS[skin], GM_SKINS[skin]], eyes: chosen.eyes, iris: 'round', eye: GM_EYES[eye], brow: chosen.brow, mood: chosen.mood, outfit: chosen.outfit, wear: [...wear], magic: 'none', aura: 'none', scene: place, power: 'starburst', hairColour: GM_HAIR_COLOURS[tone] };
    if (chosen.hair) {
        // Use the short-hair seat for the teacher-only cuts, then swap their artwork in mature().
        out.hair = has(CUTS, chosen.hair) ? 'parted' : chosen.hair;
        if (chosen.hairMix) { out.hairMix = chosen.hairMix; out.mixColour = GM_HAIR_COLOURS[chosen.mix]; }
    }
    if (chosen.lash) out.lash = true;
    if (chosen.mouth) out.mouth = chosen.mouth;
    if (chosen.cheek) {
        out.cheek = chosen.cheek;
        out.cheekColour = ({ rosy: '#e57774', freckles: skin >= 4 ? '#44211c' : '#9a5230', star: '#ffcb45', leaf: '#459e67', heart: '#e74d70' })[chosen.cheek];
    }
    if (chosen.glasses) { out.face = chosen.glasses; out.faceWear = [GM_FRAMES[chosen.frame] || '#4a3a34', '#dff1ff', '#d9a441']; } if (chosen.thing) { out.prop = chosen.thing; out.propWear = GM_THINGS[chosen.thing].wear; } return out;
}
// Wardrobe slots only carry clothing, the held item and location. Restoring one
// leaves the teacher's current hair, face, expression and greeting untouched.
export const GM_SLOTS = ['Everyday', 'Ceremony', 'Festival'];
export function outfitOf(t) {
    const { outfit, cloth, trim, thing, place } = normalizeTeacher(t).look;
    return { outfit, cloth, trim, thing, place };
}
export const wardrobeOf = (t) => GM_SLOTS.map((_, i) => {
    const slot = t?.wardrobe?.[i];
    return has(GM_OUTFITS, slot?.outfit) ? outfitOf(slot) : null;
});
export const wearOutfit = (t, slot) => normalizeTeacher({ look: { ...t.look, ...outfitOf(slot) } });
export const teacherRecord = (t) => ({ v: 1, gm: true, look: normalizeTeacher(t).look, wardrobe: wardrobeOf(t) });
/** One choice changed. */
export const withLook = (t, key, value) => normalizeTeacher({ look: { ...t.look, [key]: value } });
/** Another Quest Master by chance: a calm one, never the same twice in a row. */
export function surpriseTeacher(now, rnd = Math.random) {
    const pick = (l) => l[Math.floor(rnd() * l.length)]; const keys = (o) => Object.keys(o); let next;
    do { const lash = rnd() < 0.5; next = normalizeTeacher({ look: { skin: Math.floor(rnd() * GM_SKINS.length), hair: pick(GM_HAIRS), hairColour: Math.floor(rnd() * GM_HAIR_COLOURS.length), beard: !lash && rnd() < 0.5 ? pick(GM_BEARDS) : '', moustache: rnd() < 0.25 ? pick(GM_MOUSTACHES) : '', eye: Math.floor(rnd() * GM_EYES.length), lash, glasses: rnd() < 0.35 ? pick(GM_GLASSES) : '', outfit: pick(keys(GM_OUTFITS).filter((o) => o !== 'gala' || lash)), cloth: pick(keys(GM_CLOTHS)), thing: pick(['', ...keys(GM_THINGS)]), place: pick(keys(GM_PLACES)), mood: pick(GM_MOODS) } }); } while (now && JSON.stringify(next.look) === JSON.stringify(now.look));
    return next;
}
/** In words, for screen readers. */
export const teacherWords = ({ look }) => [`${look.hair ? GM_HAIR_NAMES[look.hair].name.toLowerCase() : 'no'} hair`, look.beard && GM_BEARD_STYLES[look.beard].name.toLowerCase(), look.moustache && GM_MOUSTACHE_STYLES[look.moustache].name.toLowerCase() + ' moustache', look.glasses && GM_SPECS[look.glasses].name.toLowerCase(), GM_OUTFITS[look.outfit].name.toLowerCase(), look.thing && GM_THINGS[look.thing].name.toLowerCase(), MOODS[look.mood].name.toLowerCase()].filter(Boolean).join(', ');

// ─── The pictures ────────────────────────────────────────────────────────────
/** The parts that belong to the head: painted like a hero's, then laid smaller and higher on the grown-up body. */
export const HEAD_PARTS = new Set(['hairBack', 'ears', 'head', 'eyes', 'iris', 'lids', 'brows', 'mouth', 'blink', 'joy', 'wow', 'fierce', 'tender', 'front']);
const HEAD = { x: 540, from: 504, to: 405, kx: 0.61, ky: 0.665 };
/** A grown-up's features are smaller on the face: about [x, y], this much. The nose stays where the eyes are cut. */
const FACE = [584, 566, 0.83]; const FEATURES = new Set(['eyes', 'iris', 'lids', 'brows', 'mouth', 'blink', 'joy', 'wow', 'fierce', 'tender']);
const mature = (part, [file, tints, how = {}], look) => {
    if (file === 'hair_parted' && has(CUTS, look.hair)) return ['gm_hair_' + look.hair, tints, how];
    if (file.startsWith('face_') && (!has(FACES, look.glasses) || (look.glasses === 'round_glasses' && look.frame >= 0))) return ['gm_specs_' + look.glasses, tints, { ...how, fit: FACE }];
    if (FEATURES.has(part)) return [file.replace(/^(brow_.*)_gentle$/, '$1_calm'), tints, { ...how, fit: FACE }];
    return file.startsWith('face_') ? [file, tints, { ...how, fit: FACE }] : [file, tints, how];
};
export const raised = (p) => ({ ...p, u: { x: p.x, y: p.y, w: p.w, h: p.h }, x: HEAD.x + (p.x - HEAD.x) * HEAD.kx, y: HEAD.to + (p.y - HEAD.from) * HEAD.ky, w: p.w * HEAD.kx, h: p.h * HEAD.ky });
function facialHair(h) {
    const { beard, moustache, beardColour } = h.look;
    const tint = [GM_HAIR_COLOURS[beardColour] ?? h.hairColour];
    if (beard === 'long' && moustache === 'curl') return [['beard_long', tint, { shade: 0.3 }]];
    const pieces = [];
    if (beard) pieces.push([`gm_beard_${beard === 'short' ? 'trim' : beard}`, tint, beard === 'stubble' ? { alpha: 0.84 } : { shade: 0.2 }]);
    if (moustache) pieces.push([moustache === 'curl' ? 'beard_moustache' : `gm_beard_${moustache}`, tint, { fit: FACE, shade: 0.22 }]);
    return pieces;
}
/** `list`: the parts of the same record as a hero; the body, arms and things are the Quest Master's own. */
export function grownParts(list, h, { giving = true } = {}) {
    const head = new Map(list.filter(([n]) => HEAD_PARTS.has(n)).map(([n, l]) => [n, l.map((one) => mature(n, one, h.look))])); const o = h.outfit; const cloth = [...h.wear, h.coat[0]]; const arm = (side, pose) => [`gm_arm_${o}_${side}_${pose}`, cloth]; const thing = h.prop && [`gm_prop_${h.prop}`, h.propWear];
    head.set('front', [...facialHair(h), ...(head.get('front') || [])]);
    const holding = !thing ? null : GM_THINGS[h.prop].held === 'cup' ? [arm('r', 'cup'), thing, [`gm_grip_${o}`, cloth]] : [thing, arm('r', 'hold')];
    const own = { body: [[`gm_body_${o}`, cloth]], armL: [arm('l', 'rest')], armR: thing ? [] : [arm('r', 'rest')], top: o === 'scholar' ? [] : [[`gm_top_${o}`, cloth]], hold: holding || [], upL: giving ? [arm('l', 'up')] : [], upR: giving && !thing ? [arm('r', 'up')] : [] };
    return ['hairBack', 'body', 'armL', 'armR', 'upL', 'upR', 'top', 'ears', 'head', 'eyes', 'iris', 'lids', 'brows', 'mouth', 'blink', 'joy', 'wow', 'fierce', 'tender', 'front', 'hold'].map((n) => [n, own[n] || head.get(n) || []]).filter(([, l]) => l.length);
}
