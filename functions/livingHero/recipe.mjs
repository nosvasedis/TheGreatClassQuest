// functions/livingHero/recipe.mjs: a Living Hero as a small, safe record, and the pictures it is made of.
// Pure. The server uses the same `normalizeHero`, so nothing outside the catalogue can ever be saved.
import { AURAS, BACKS, BARE, BEARDS, BROWS, CHARMS, CHEEKS, EYES, FACES, FINS, GUILDS, HAIRS, HAIR_MIXES, HATS, IRISES, KINDS, LEDS, MAGICS, MANES, MARKS, MOODS, mouthsFor, OUTFITS, PATTERNS, POWERS, presetById, PRESETS, PROPS, RELICS, SCENES, TAILS, traitsFor, VOICES } from './catalogue.mjs';
import { CALLINGS, dressed, withStanding } from './classClothes.mjs';
import { grownParts } from './teacher.mjs';

export { withStanding } from './classClothes.mjs';
/** What the server saves: a checked recipe in the clothes the records give, with only a treasure the student owns. */
export function settleHero(raw, student = {}, score = {}) {
    const hero = { ...normalizeHero(raw) }; if (hero.relic && !(Array.isArray(score.inventory) && score.inventory.some((item) => item?.id === hero.relic))) delete hero.relic;
    return normalizeHero(withStanding(hero, { heroClass: student.heroClass, heroLevel: score.heroLevel, guildId: student.guildId }));
}

export const HERO_VERSION = 1;
const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v, or) => (HEX.test(v) ? String(v).toLowerCase() : or);
const has = (list, v) => typeof v === 'string' && Object.hasOwn(list, v);
const three = (v, or) => [0, 1, 2].map((i) => hex(v?.[i], or?.[i] || or?.[0] || '#ffffff'));

/** Any object in, a complete hero out: unknown things are dropped, missing colours take the preset's. Only what is worn is stored. */
export function normalizeHero(raw) {
    const src = raw && typeof raw === 'object' ? raw : {}; const base = presetById(src.preset); const b = base.look;
    const kind = has(KINDS, src.kind) ? src.kind : b.kind; const K = KINDS[kind];
    const wear = three(src.wear, b.wear); const pick = (list, key, or) => (has(list, src[key]) ? src[key] : or);
    let outfit = pick(OUTFITS, 'outfit', b.outfit);
    // A bare body belongs to its own kind; anyone may wear anything else.
    if (OUTFITS[outfit].own && K.skin !== outfit) outfit = K.skin || (K.hair ? 'tunic' : 'own');
    if (outfit === 'own' && K.hair) outfit = 'tunic'; if (outfit === 'own' && K.skin) outfit = K.skin;
    const out = { v: HERO_VERSION, preset: base.id, kind, coat: three(src.coat, b.kind === kind ? b.coat : defaultCoat(kind)), eyes: pick(EYES, 'eyes', b.eyes), iris: pick(IRISES, 'iris', b.iris), eye: hex(src.eye, b.eye), brow: pick(BROWS, 'brow', 'natural'), mood: pick(MOODS, 'mood', b.mood), outfit, wear, magic: pick(MAGICS, 'magic', b.magic), aura: pick(AURAS, 'aura', 'none'), scene: pick(SCENES, 'scene', b.scene), power: pick(POWERS, 'power', b.power), hairColour: hex(src.hairColour, b.hairColour || '#4a2d22') };
    /** Things that may be left off. `colour`: they have one colour of their own. */
    const maybe = (key, list, colour, or) => { if (!has(list, src[key])) return; out[key] = src[key]; if (colour) out[colour] = hex(src[colour], or); };
    if (K.hair) { maybe('hair', HAIRS); maybe('beard', BEARDS); if (out.hair) maybe('hairMix', HAIR_MIXES, 'mixColour', '#e86a9c'); } else maybe('mark', MARKS, 'markColour', out.coat[2]);
    if (K.eyes === 'led') out.led = pick(LEDS, 'led', 'open'); else { if (src.lash === true) out.lash = true; if (HEX.test(src.eye2) && src.eye2.toLowerCase() !== out.eye) out.eye2 = src.eye2.toLowerCase(); }
    if (mouthsFor(kind).includes(src.mouth)) out.mouth = src.mouth;
    maybe('trait', traitsFor(kind)); if (K.mane) maybe('mane', MANES);
    if (has(TAILS, src.tail) && src.tail !== (K.tail || 'none')) out.tail = src.tail;
    if (outfit === 'seashell') maybe('fin', FINS);
    if (!BARE.has(outfit)) maybe('pattern', PATTERNS, 'patternColour', wear[2]);
    maybe('cheek', CHEEKS, 'cheekColour', '#f2849a'); maybe('voice', VOICES); maybe('relic', RELICS);
    for (const [key, list] of [['hat', HATS], ['face', FACES], ['back', BACKS], ['prop', PROPS], ['charm', CHARMS], ['mantle', GUILDS]]) { if (!has(list, src[key])) continue; out[key] = src[key]; out[`${key}Wear`] = three(src[`${key}Wear`], src[key] === b[key] && b[`${key}Wear`] ? b[`${key}Wear`] : list[src[key]].wear || (key === 'charm' ? [wear[0], '#fff1b8', '#f0b429'] : wear)); }
    if (has(GUILDS, src.house)) { out.house = src.house; if (src.badge === true) out.badge = true; } else if (out.scene === 'hall') out.scene = b.scene;
    for (const key of ['mantle', 'charm']) if (GUILDS[out[key]]) out[`${key}Wear`] = [...GUILDS[out[key]].wear];
    if (CALLINGS.includes(src.calling)) { out.calling = src.calling; const step = Math.max(0, Math.min(5, Math.floor(Number(src.step) || 0))); if (step) out.step = step; const mine = ['hat', 'prop', 'back'].filter((k) => Array.isArray(src.mine) && src.mine.includes(k)); if (mine.length) out.mine = mine; }
    return out;
}
/** The coat a kind is first seen in. */
export function defaultCoat(kind) { return (PRESETS.find((x) => x.look.kind === kind) || PRESETS[0]).look.coat; }
export const heroFromPreset = (id) => normalizeHero({ preset: id, ...presetById(id).look });
export const heroKey = (h) => JSON.stringify(h);

// ─── The pictures ────────────────────────────────────────────────────────────
/** On paper: 1080 pixels across, 300 to one unit; the head's middle is at MID. */
export const PAPER = 1080;
const RIM_X = 540; const rimY = (rim) => 540 - 300 * (1.72 + rim - 1.6) * Math.cos(0.1047);
/** What may be seen of the hair under a hat: nothing above this shallow curve. */
export const rimCut = (rim) => ({ cx: RIM_X, cy: rimY(rim), rx: 215, ry: 24 });

/** The picture of a mouth: every kind of face has its own set. */
function mouthPicture(K, name) {
    if (K.mouth === 'human') return `mouth_human_${name}`;
    if (K.mouth.startsWith('beak')) return `beak_${['grin', 'beam', 'laugh', 'wow', 'tongue', 'gap', 'fang'].includes(name) ? 'open' : 'closed'}${K.mouth.slice(4)}`;
    const like = { small: 'smile', cat: 'smile', beam: 'grin', gap: 'grin', wobble: 'pout', whistle: 'wow' }; return `mouth_${K.mouth}_${like[name] || name}`;
}
const tinted = (how, coat) => [0, 1, 2].map((i) => { const t = how?.[i] ?? i; return typeof t === 'string' ? t : coat[t]; });
/**
 * The hero as moving parts, back to front: [part, [[picture, colours, how]…]].
 * how.shade: the soft shadow it casts on what is under it in the same part; how.cut: hidden above this line;
 * how.over: only where the part is already painted (the iris on the white); how.at: moved by [x, y];
 * how.dye: { art, colour, on, where } a second colour in a pattern on the channels `on` (0 A, 1 B, 2 C, 3 the rest).
 */
export const partsOf = (hero, how) => (hero.gm ? grownParts(heroParts({ ...hero, prop: '' }, how), hero, how) : heroParts(hero, how));
function heroParts(hero, { giving = true } = {}) {
    const h = dressed(hero); const K = KINDS[h.kind]; const coat = h.coat; const bare = BARE.has(h.outfit); const mood = MOODS[h.mood]; const led = K.eyes === 'led';
    const cloth = bare ? [coat[0], h.outfit === 'chassis' ? h.wear[1] : coat[1], h.outfit === 'chassis' ? coat[2] : h.wear[2], coat[0]] : [...h.wear, coat[0]];
    if (bare && K.darkBody) { cloth[0] = coat[1]; cloth[1] = coat[0]; cloth[3] = coat[1]; }
    const top = bare && h.outfit !== 'chassis' ? [h.wear[0], h.wear[1], h.wear[2], coat[0]] : cloth;
    const mark = (where, on) => (h.mark ? { dye: { art: h.mark, colour: h.markColour, on, where } } : {}); const cloths = h.pattern ? { dye: { art: h.pattern, colour: h.patternColour, on: [0], where: 'cloth' } } : bare ? mark('body', [0, 3]) : {}; const fur = mark('body', [0]);
    const hat = h.hat && HATS[h.hat]; const cut = hat?.rim ? rimCut(hat.rim) : null; const hairId = h.hair && (hat?.rim ? HAIRS[h.hair].under || h.hair : h.hair); const hair = [h.hairColour, h.wear[0], h.wear[2]];
    const mix = h.hairMix ? { dye: { art: h.hairMix, colour: h.mixColour, on: [0], where: hairId && HAIRS[hairId].up ? 'up' : 'down' } } : {};
    const head = `head_${K.head || h.kind}`; const holds = Boolean(h.prop); const dark = K.hair ? h.hairColour : coat[2]; const dim = [dark, dark, dark]; const lidTint = [coat[K.lid ?? 0], coat[K.lid ?? 0]];
    // Ears, horns and crests: the usual ones, or the one the hero chose.
    const T = h.trait && traitsFor(h.kind)[h.trait]; const own = T && !K.hair ? [`trait_${h.kind}_${h.trait}`, tinted(T.tint, coat), { shade: T.front ? 0.35 : 0, ...fur }] : T ? [T.file, T.hair ? [h.hairColour, coat[0], '#f7b8c4'] : T.wear ? h.wear : T.tint] : null;
    const instead = Boolean(own) && !K.hair && h.kind !== 'unicorn'; const front = [];
    if (h.beard) front.push([`beard_${h.beard}`, [h.hairColour], { shade: 0.3 }]);
    if (K.crest && !(instead && ['dog', 'owl'].includes(K.crest))) front.push([`ears_${K.crest}`, coat, { shade: 0.35, ...fur }]); if (own && T.front && h.kind !== 'unicorn') front.push(own);
    const masks = h.face && ['headband', 'eye_patch'].includes(h.face); if (h.face && !masks) front.push([`face_${h.face}`, h.faceWear, { shade: 0.35 }]);
    if (hairId) front.push([`hair_${hairId}`, hair, { shade: 0.4, cut, ...mix }]); if (masks) front.push([`face_${h.face}`, h.faceWear, { shade: 0.35 }]);
    if (K.mane) front.push([h.mane ? `trait_horse_${h.mane}` : 'ears_mane', coat, { shade: 0.3, cut }]);
    if (h.hat) front.push([`hat_${h.hat}`, h.hatWear, h.hat === 'bubble' ? { alpha: 0.55 } : { shade: h.hat === 'halo' ? 0 : 0.5 }]);
    if (h.crest) front.push([`crest_${h.crest}`, h.regaliaWear, { shade: 0.4 }]);
    if (K.horn && !hat?.rim) front.push(own ? [own[0], [coat[0], coat[2], coat[1]], { shade: 0.3 }] : ['horn_unicorn', coat, { shade: 0.3 }]);
    const arm = (side, pose) => [`arm_${h.outfit}_${side}_${pose}`, cloth, cloths]; const thing = holds ? [[`prop_${h.prop}`, h.propWear]] : [];
    const way = holds && PROPS[h.prop].held; // in the open hand, on the arm, or in the fist
    const holding = !holds ? [] : way === 'cup' ? [arm('r', 'cup'), ...thing, [`grip_${h.outfit}`, cloth, cloths]] : way === 'arm' ? [arm('r', 'hold'), ...thing] : [...thing, arm('r', 'hold')];
    const tail = h.tail || K.tail; const tailCoat = K.hair ? [h.hairColour, h.wear[0], h.wear[2]] : coat;
    const mouth = (name) => [mouthPicture(K, name), coat]; const brow = (way) => (led || h.brow === 'none' ? [] : [[`brow_${h.brow}_${way}`, dim]]); const lid = (way) => (way ? [[led ? (['brave', 'gentle', 'sleepy'].includes(way) ? `led_${way}` : 'led_joy') : `lid_${h.eyes}_${way}`, led ? [h.eye, h.eye, h.eye] : lidTint]] : []);
    const light = led && mood.lid && h.led === 'open' && mood.lid !== 'proud' ? lid(mood.lid)[0][0] : `led_${h.led}`; const gaze = mood.look || [0, 0]; const smile = h.mouth || mood.mouth;
    return [
        ['back', h.back ? [[`back_${h.back}`, h.backWear]] : []],
        ['tail', tail && tail !== 'none' && !['seashell', 'dolphin'].includes(h.outfit) ? [[`tail_${tail}`, tailCoat, fur]] : []],
        ['hairBack', hairId && HAIRS[hairId].back ? [[`hairback_${hairId}`, hair, mix]] : []],
        ['body', [[`body_${h.outfit}${h.fin ? `_${h.fin}` : ''}`, cloth, cloths]]],
        ['armL', [arm('l', 'rest')]],
        ['armR', holds ? [] : [arm('r', 'rest')]],
        ['top', [[`top_${h.outfit}`, top, bare ? {} : cloths], ...(h.mantle ? [[`mantle_${h.mantle}`, h.mantleWear, { shade: 0.4 }]] : []), ...(h.charm ? [[`charm_${h.charm}`, h.charmWear, { shade: 0.35 }]] : []), ...(h.regalia ? [[`regalia_${h.regalia}`, h.regaliaWear, { shade: 0.45 }]] : []), ...(h.badge && h.house ? [[`badge_${h.house}`, GUILDS[h.house].wear, { shade: 0.4 }]] : [])]],
        ['ears', [...(K.ears && !instead ? [[`ears_${K.ears}`, coat, fur]] : []), ...(own && !T.front && h.kind !== 'unicorn' ? [own] : [])]],
        ['head', [[head, coat, mark('head', [0])], ...(h.cheek ? [[`cheek_${h.cheek}`, [h.cheekColour, h.cheekColour, h.cheekColour], { alpha: h.cheek === 'rosy' ? 0.6 : 1 }]] : [])]],
        ['eyes', led ? [[light, [h.eye, h.eye, h.eye]]] : [[`white_${h.eyes}`, []]]],
        ['iris', led ? [] : [[`iris_${h.iris}`, [h.eye, h.eye2 || h.eye], { at: [gaze[0] * GAZE[0], gaze[1] * GAZE[1]], over: true }]]],
        ['lids', led ? [] : [...lid(mood.lid), [`lash_${h.eyes}${h.lash ? '_long' : ''}`, []], ...(mood.feel ? [[`feel_${mood.feel}`, []]] : [])]],
        ['brows', brow(mood.brow)],
        ['mouth', [mouth(smile)]],
        ['blink', [[led ? 'led_blink' : 'eyes_blink', led ? [h.eye, h.eye, h.eye] : dim]]],
        ['joy', [[led ? 'led_joy' : 'eyes_joy', led ? [h.eye, h.eye, h.eye] : dim], ...brow('up'), mouth('laugh')]],
        ['wow', [...(led ? [] : [[`lash_${h.eyes}${h.lash ? '_long' : ''}`, []]]), ...brow('up'), mouth('wow')]],
        ['fierce', [...lid('brave'), ...brow('brave'), mouth('laugh')]],
        ['tender', [...lid('gentle'), ...brow('worried'), mouth('small')]],
        ['front', front],
        ['hold', holding],
        ['relic', h.relic ? [[`relic_${h.relic}`, [], { raw: RELIC_PLACE }]] : []],
        ...(giving ? [['upL', [arm('l', 'up')]], ['upR', holds ? [] : [arm('r', 'up')]]] : [])
    ].filter(([, list]) => list.length);
}
/** How far the eyes can turn, on paper; and where a legendary treasure floats: x, y, size. */
export const GAZE = [18, 13];
const RELIC_PLACE = [146, 356, 200];
/** Parts a still picture leaves out: the other faces and the raised arms. The page paints them after the hero is seen. */
export const RESTING = new Set(['blink', 'joy', 'wow', 'fierce', 'tender', 'upL', 'upR']);
export const picturesOf = (hero, still = false) => [...new Set(partsOf(hero, { giving: !still }).filter(([n]) => !still || !RESTING.has(n)).flatMap(([, l]) => l.map(([f]) => f)))];
