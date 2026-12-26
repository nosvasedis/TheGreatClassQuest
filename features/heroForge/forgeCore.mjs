// features/heroForge/forgeCore.mjs: the rules of the Hero Maker (the Living Heroes Forge). Pure: no page, no state.
// A hero is always a whole, valid recipe (functions/livingHero/recipe.mjs); every choice makes a new one.
import {
    AURAS, BACKS, BARE, BEARDS, BROWS, CHEEKS, CHEEK_COLOURS, CLOTH_COLOURS, COATS, EYES, EYE_COLOURS, FACES, FINS, GUILDS, HAIRS, HAIR_COLOURS, HAIR_MIXES, HATS, IRISES, KINDS, LEDS, LED_COLOURS,
    MAGICS, MANES, MARKS, MOODS, MOUTHS, mouthsFor, OUTFITS, PATTERNS, PENDANTS, POWERS, PRESETS, PROPS, RELICS, SCENES, SKINS, TAILS, traitsFor, VOICES
} from '../heroArt/catalogue.mjs';
import { defaultCoat, heroFromPreset, heroKey, normalizeHero, withStanding } from '../heroArt/recipe.mjs';
import { callingLevels, callingName, classClothes, stepOf } from '../../functions/livingHero/classClothes.mjs';
import { looksOf, wearLook } from '../heroArt/looks.mjs';
import { hasLivingHero } from './heroFacts.mjs';

export { standingOf } from './heroFacts.mjs';
/** Colours that go well together: main, second, accent. */
export const PALETTES = [
    ['#6a4bd0', '#4a2f9c', '#ffd257'], ['#3f62d6', '#2f3f8f', '#f0b429'], ['#2f93d8', '#f7efe2', '#dc4540'], ['#2a9a8c', '#1f5f63', '#f0b429'], ['#4f9a45', '#2f6b46', '#d9b44a'], ['#dc4540', '#7a2433', '#f0b429'],
    ['#e0609a', '#f7c6dc', '#8fd06a'], ['#ec7d2c', '#8a5636', '#ffe2a8'], ['#a24bb8', '#5b3a86', '#ffd257'], ['#f0b429', '#8a5636', '#dc4540'], ['#33303f', '#6a4bd0', '#63e0d0'], ['#f7efe2', '#3f62d6', '#f0b429'], ['#8fc4ee', '#e0609a', '#f7efe2'], ['#9bbf3b', '#4b4a58', '#ec7d2c']
];
const ids = (list) => Object.keys(list);
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const other = (list, now, rng) => { const rest = list.filter((x) => x !== now); return rest.length ? pick(rest, rng) : now; };
export const seasonOf = (date = new Date()) => ['winter', 'winter', '', '', 'summer', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getMonth()];

// ─── What each shelf offers ─────────────────────────────────────────────────
const kindOf = (h) => KINDS[h.kind];
const led = (h) => kindOf(h).eyes === 'led';
const all = (list) => () => Object.entries(list).map(([id, x]) => ({ id, name: x.name, season: x.season }));
const none = (name, list) => (h, o) => [{ id: '', name, none: true }, ...list(h, o)];
/** What the class gives at this level for a place that may also hold something of the child's own. */
const given = (h, key) => { const c = h.calling && classClothes(h.calling, h.step || 0); return (c && (key === 'hat' ? c.crest : c[key])) || ''; };
const gear = (key, name, list) => (h, o) => [...(given(h, key) ? [{ id: 'class', name: callingName(h.calling), classItem: given(h, key) }] : []), ...none(name, all(list))(h, o)];
/** The clothes this kind of hero may wear: everything, and its own fur, feathers or skin. */
export function outfitsFor(kind) { const K = KINDS[kind]; const own = K.hair ? '' : K.skin || 'own'; return [...(own ? [own] : []), ...ids(OUTFITS).filter((o) => !BARE.has(o))]; }

/** What is special about each kind, in one word. */
const TRAIT_WORD = { lion: 'Sun mane', yeti: 'Horns', unicorn: 'Horn', dino: 'Crest', dragon: 'Horns', hedgehog: 'Quills', owl: 'Feathers', penguin: 'Feathers', phoenix: 'Crest', griffin: 'Crest', dolphin: 'Fin', bug: 'Feelers', alien: 'Feelers', ghost: 'Wisps', robot: 'Aerial' };
/**
 * Every tab of every shelf. pic: where its pictures come from: a sheet of ready pictures (`sheet`), the child's own hero
 * painted small (`live`: the part that is shown), or a drawing of its own. for: hides a tab that means nothing for this hero.
 */
const TABS = {
    ready: { name: 'All heroes', sheet: 'ready', look: 'hero', items: () => PRESETS.map((p) => ({ id: p.id, name: p.name, group: p.group })) },
    looks: { name: 'Three looks', live: 'whole', look: 'hero', for: (h) => !h.calling, items: (h) => looksOf(h.preset).map((l, i) => ({ id: String(i), name: l.name })) },
    kind: { name: 'Kind', sheet: 'kind', look: 'hero', items: all(KINDS) },
    trait: { name: (h) => TRAIT_WORD[h.kind] || 'Ears', live: 'head', for: (h) => ids(traitsFor(h.kind)).length > 0, items: (h) => [{ id: '', name: 'As usual' }, ...all(traitsFor(h.kind))()] },
    mane: { name: 'Mane', live: 'head', for: (h) => Boolean(kindOf(h).mane), items: () => [{ id: '', name: 'As usual' }, ...all(MANES)()] },
    tail: { name: 'Tail', sheet: 'tail', items: (h) => [{ id: '', name: 'As usual', none: !kindOf(h).tail, plain: Boolean(kindOf(h).tail), show: kindOf(h).tail }, ...all(TAILS)().filter((t) => t.id !== (kindOf(h).tail || 'none'))] },
    mark: { name: 'Marks', live: 'bust', for: (h) => !kindOf(h).hair, items: none('Plain', all(MARKS)) },
    hair: { name: 'Style', sheet: 'hair', for: (h) => Boolean(kindOf(h).hair), items: none('No hair', all(HAIRS)) },
    hairMix: { name: 'Two colours', live: 'head', for: (h) => Boolean(kindOf(h).hair && h.hair), items: none('One colour', all(HAIR_MIXES)) },
    beard: { name: 'Beard', sheet: 'beard', for: (h) => Boolean(kindOf(h).hair), items: none('No beard', all(BEARDS)) },
    eyes: { name: 'Shape', live: 'eyes', for: (h) => !led(h), items: all(EYES) },
    iris: { name: 'Sparkle', live: 'iris', for: (h) => !led(h), items: all(IRISES) },
    lash: { name: 'Lashes', live: 'eyes', for: (h) => !led(h), items: () => [{ id: '', name: 'Short lashes' }, { id: 'long', name: 'Long lashes' }] },
    led: { name: 'Eye lights', live: 'eyes', for: led, items: all(LEDS) },
    mood: { name: 'Feeling', live: 'face', items: all(MOODS) },
    mouth: { name: 'Mouth', live: 'face', items: (h) => [{ id: '', name: 'Goes with the feeling' }, ...mouthsFor(h.kind).map((id) => ({ id, name: MOUTHS[id].name }))] },
    brow: { name: 'Eyebrows', live: 'face', for: (h) => !led(h), items: all(BROWS) },
    cheek: { name: 'Cheeks', live: 'face', items: none('Plain', all(CHEEKS)) },
    face: { name: 'Glasses', sheet: 'face', items: none('Nothing', all(FACES)) },
    dress: { name: 'Class clothes', for: (h) => Boolean(h.calling), items: () => [] },
    outfit: { name: 'Outfit', sheet: 'body', look: 'tall', for: (h) => !h.calling, items: (h) => outfitsFor(h.kind).map((id) => ({ id, name: OUTFITS[id].name, season: OUTFITS[id].season })) },
    fin: { name: 'Fin', live: 'body', for: (h) => h.outfit === 'seashell', items: () => [{ id: '', name: 'Classic fin' }, ...all(FINS)()] },
    pattern: { name: 'Pattern', live: 'body', for: (h) => !h.calling && !BARE.has(h.outfit), items: none('Plain', all(PATTERNS)) },
    hat: { name: 'Hat', sheet: 'hat', items: gear('hat', 'No hat', HATS) },
    prop: { name: 'Hand', sheet: 'prop', items: gear('prop', 'Empty hand', PROPS) },
    back: { name: 'Wings', sheet: 'back', items: gear('back', 'Nothing', BACKS) },
    guild: { name: 'My guild', live: 'body', for: (h) => Boolean(h.house), items: (h) => [{ id: '', name: 'Nothing', none: true }, { id: 'badge', name: 'Guild badge' }, ...(h.calling ? [] : [{ id: 'mantle', name: 'Guild mantle' }])] },
    charm: { name: 'Necklace', sheet: 'charm', for: (h) => !h.calling, items: (h) => [{ id: '', name: 'Nothing', none: true }, ...(h.house ? [{ id: h.house, name: GUILDS[h.house].name }] : []), ...all(PENDANTS)()] },
    relic: { name: 'Legendary', relic: true, for: (h, o) => !o?.owned || o.owned.some((id) => Object.hasOwn(RELICS, id)), items: (h, o) => { const mine = ids(RELICS).filter((id) => !o?.owned || o.owned.includes(id)); return mine.length ? [{ id: '', name: 'Nothing', none: true }, ...mine.map((id) => ({ id, name: RELICS[id].name }))] : []; } },
    magic: { name: 'Around them', drawn: 'magic', items: all(MAGICS) },
    aura: { name: 'Glow', live: 'aura', items: all(AURAS) },
    power: { name: 'Great moment', drawn: 'power', items: all(POWERS) },
    scene: { name: 'World', scene: true, items: (h) => all(SCENES)().filter((s) => s.id !== 'hall' || h.house) },
    voice: { name: 'Voice', drawn: 'voice', items: () => [{ id: '', name: 'Only sounds' }, ...all(VOICES)()] }
};
/** The shelves of the Hero Maker, in the order a child thinks of them. */
export const SHELVES = [
    { id: 'ready', name: 'Heroes', tabs: ['ready', 'looks'] }, { id: 'kind', name: 'Body', tabs: ['kind', 'trait', 'mane', 'tail', 'mark'] }, { id: 'hair', name: 'Hair', tabs: ['hair', 'hairMix', 'beard'] },
    { id: 'eyes', name: 'Eyes', tabs: ['eyes', 'led', 'iris', 'lash'] }, { id: 'face', name: 'Face', tabs: ['mood', 'mouth', 'brow', 'cheek', 'face'] }, { id: 'outfit', name: 'Clothes', tabs: ['dress', 'outfit', 'fin', 'pattern'] },
    { id: 'gear', name: 'Treasures', tabs: ['hat', 'prop', 'back'] }, { id: 'honours', name: 'Honours', tabs: ['guild', 'charm', 'relic'] }, { id: 'magic', name: 'Magic', tabs: ['magic', 'aura', 'power'] },
    { id: 'scene', name: 'World', tabs: ['scene'] }, { id: 'voice', name: 'Voice', tabs: ['voice'] }
];
export const tabOf = (id) => TABS[id];
/** o.owned: the ids of the legendary treasures in the child's Satchel (left out: every treasure, for previews). */
export const tabsFor = (hero, shelf, o) => SHELVES.find((s) => s.id === shelf).tabs.filter((t) => !TABS[t].for || TABS[t].for(hero, o));
export const shelvesFor = (hero, o) => SHELVES.filter((s) => tabsFor(hero, s.id, o).length);
export const tabName = (hero, tab) => (typeof TABS[tab].name === 'function' ? TABS[tab].name(hero) : TABS[tab].name);
/** What is worn now in a tab, as the id of its card. */
export function wornIn(hero, tab) {
    if (tab === 'ready') return hero.preset; if (tab === 'lash') return hero.lash ? 'long' : ''; if (tab === 'looks') { const k = heroKey(hero); return String(looksOf(hero.preset).findIndex((_, i) => heroKey(wearLook(hero, i)) === k)); }
    if (tab === 'guild') return hero.mantle && !hero.calling ? 'mantle' : hero.badge ? 'badge' : '';
    if (['hat', 'prop', 'back'].includes(tab) && given(hero, tab) && !hero.mine?.includes(tab)) return 'class'; return hero[tab] || '';
}
/** The cards of a tab. Things of another season come back with their season; what is worn is always there. */
export function itemsFor(hero, tab, o = {}) { const now = wornIn(hero, tab); const season = o.season ?? seasonOf(); return TABS[tab].items(hero, o).filter((x) => !x.season || x.season === season || x.id === now); }
/** The hero with one card put on, for the small live pictures. */
export const tryOn = (hero, tab, id) => choose(hero, tab, id, { keep: true });
/** The levels of the class clothes: [{ level, step, have }]. */
export const dressSteps = (hero) => Array.from({ length: callingLevels(hero.calling) + 1 }, (_, level) => ({ level, step: stepOf(hero.calling, level), have: stepOf(hero.calling, level) <= (hero.step || 0) }));

/** One choice. Colours chosen for clothes stay; a new thing takes colours that suit the clothes. keep: a second press does not take it off. */
export function choose(hero, key, value, { keep = false } = {}) {
    const standing = { calling: hero.calling, step: hero.step, house: hero.house, badge: hero.badge };
    if (key === 'ready') return normalizeHero({ ...heroFromPreset(value), ...standing });
    if (key === 'looks') return wearLook(hero, Number(value));
    if (key === 'lash') return normalizeHero({ ...hero, lash: value === 'long' });
    // Wearing the guild is the child's own wish: nothing of it is ever put on for them.
    if (key === 'guild') { const v = !keep && value === wornIn(hero, key) ? '' : value; return normalizeHero({ ...hero, badge: v === 'badge', mantle: v === 'mantle' ? hero.house : '' }); }
    if (key === 'kind') {
        if (value === hero.kind) return hero; const K = KINDS[value]; const next = { ...hero, kind: value, coat: defaultCoat(value), outfit: outfitsFor(value).includes(hero.outfit) ? hero.outfit : BARE.has(hero.outfit) && K.hair ? 'tunic' : hero.outfit, trait: '', tail: '', mouth: '', markColour: undefined };
        if (K.hair && !kindOf(hero).hair) next.hair = 'tousled'; if (K.eyes === 'led') { next.eye = LED_COLOURS[0]; next.eye2 = undefined; } else if (LED_COLOURS.includes(hero.eye)) next.eye = EYE_COLOURS[0]; return normalizeHero(next);
    }
    const now = wornIn(hero, key); if (key === 'mood') return normalizeHero({ ...hero, mood: value, mouth: '' });
    const off = !keep && value === now && TABS[key].items(hero, {}).some((x) => x.none); const next = { ...hero, [key]: off ? '' : value };
    if (['hat', 'prop', 'back'].includes(key) && given(hero, key)) {
        const mine = (hero.mine || []).filter((k) => k !== key); if (value === 'class') return normalizeHero({ ...hero, mine });
        next.mine = [...mine, key];
    }
    if (['hat', 'face', 'back', 'prop', 'charm'].includes(key) && next[key] !== hero[key]) { const like = PRESETS.find((p) => p.look[key] === next[key] && p.look[`${key}Wear`]); next[`${key}Wear`] = key === 'prop' && like ? like.look.propWear : undefined; }
    return normalizeHero(next);
}
/** field: 'wear.0', 'coat.1', 'eye', 'eye2', 'hairColour'… */
export function recolour(hero, field, colour) { const [key, at] = field.split('.'); if (at === undefined) return normalizeHero({ ...hero, [key]: colour }); const list = [...(hero[key] || [])]; list[at] = colour; return normalizeHero({ ...hero, [key]: list }); }

/** The colour pots for the open tab: [{ field, name, colour, list }]. `uses` tells which colours a picture shows (book.json). */
export function pots(hero, tab, uses = {}) {
    const h = hero; const K = kindOf(h); const shown = (name) => ('uses' in uses ? uses.uses : uses)[name] ?? 'ABC'; const names = ['Main colour', 'Second colour', 'Small details'];
    const of = (key, picture) => [...shown(picture)].map((c) => 'ABC'.indexOf(c)).map((i) => ({ field: `${key}.${i}`, name: names[i], colour: h[key][i], list: CLOTH_COLOURS })); const one = (field, name, list) => [{ field, name, colour: h[field], list }];
    if (tab === 'kind' || (tab === 'trait' && !K.hair)) return K.hair ? [{ field: 'coat.0', name: 'Skin', colour: h.coat[0], list: SKINS }] : [['coat.0', K.skin === 'chassis' ? 'Metal' : K.skin === 'plumage' ? 'Feathers' : K.skin ? 'Skin' : 'Fur'], ['coat.1', 'Tummy and marks'], ['coat.2', 'Ears and tips']].map(([field, name], i) => ({ field, name, colour: h.coat[i], list: [...COATS, '#5aa9e6', '#8ed85f'] }));
    if (tab === 'mark') return h.mark ? one('markColour', 'Marks', [...COATS, '#5aa9e6', '#ffffff']) : [];
    if (tab === 'hair' || tab === 'beard') return one('hairColour', 'Hair', HAIR_COLOURS); if (tab === 'hairMix') return h.hairMix ? [...one('mixColour', 'Second colour', HAIR_COLOURS), ...one('hairColour', 'Hair', HAIR_COLOURS)] : [];
    if (tab === 'led') return one('eye', 'Lights', LED_COLOURS); if (['eyes', 'iris', 'lash'].includes(tab)) return [...one('eye', h.eye2 ? 'One eye' : 'Eyes', EYE_COLOURS), { field: 'eye2', name: 'Other eye', colour: h.eye2 || h.eye, list: EYE_COLOURS }];
    if (tab === 'cheek') return h.cheek ? one('cheekColour', 'Cheeks', CHEEK_COLOURS) : []; if (tab === 'pattern') return h.pattern ? one('patternColour', 'Pattern', CLOTH_COLOURS) : [];
    if (tab === 'outfit' || tab === 'fin') return of('wear', tab === 'fin' && h.fin ? `body_seashell_${h.fin}` : `${BARE.has(h.outfit) ? 'top' : 'body'}_${h.outfit}`);
    if (['hat', 'prop', 'back', 'face', 'charm'].includes(tab) && h[tab] && wornIn(h, tab) !== 'class' && !GUILDS[h[tab]]) return of(`${tab}Wear`, `${tab}_${h[tab]}`);
    return [];
}

/** "Another one": changes only what is in this tab. */
export function reroll(hero, tab, rng = Math.random, o = {}) {
    const h = hero; const list = itemsFor(h, tab, o).map((x) => x.id); if (!list.length) return h; const next = choose(h, tab, other(list, wornIn(h, tab), rng), { keep: true });
    const paint = { hair: () => ({ hairColour: other(HAIR_COLOURS, h.hairColour, rng) }), outfit: () => ({ wear: other(PALETTES, h.wear, rng) }), iris: () => ({ eye: other(EYE_COLOURS, h.eye, rng), eye2: rng() < 0.15 ? pick(EYE_COLOURS, rng) : undefined }), eyes: () => ({ eye: other(EYE_COLOURS, h.eye, rng) }), led: () => ({ eye: other(LED_COLOURS, h.eye, rng) }), mark: () => ({ markColour: pick(COATS, rng) }), cheek: () => ({ cheekColour: pick(CHEEK_COLOURS, rng) }), pattern: () => ({ patternColour: other(CLOTH_COLOURS, h.wear[0], rng) }), hairMix: () => ({ mixColour: other(HAIR_COLOURS, h.hairColour, rng) }) }[tab];
    return paint ? normalizeHero({ ...next, ...paint() }) : next;
}

/** A whole new hero with a clear idea behind it: a ready hero in one of its looks, changed in a few places, never a jumble. */
export function surprise(rng = Math.random, not = null) {
    let h = heroFromPreset(other(PRESETS.map((p) => p.id), not?.preset, rng)); if (rng() < 0.6) h = wearLook(h, Math.floor(rng() * 3));
    if (rng() < 0.4) h = choose(h, 'kind', pick(ids(KINDS), rng));
    const K = kindOf(h); const next = { ...h }; const maybe = (chance, key, list) => { if (rng() < chance && list.length) next[key] = pick(list, rng); };
    if (rng() < 0.45) { const c = pick(PALETTES, rng); next.wear = c; if (next.hat) next.hatWear = c; if (next.back && rng() < 0.6) next.backWear = [c[1], c[0], c[2]]; }
    if (K.hair) { if (['human', 'elf'].includes(h.kind)) next.coat = [pick(SKINS.slice(0, 8), rng)]; next.hair = pick(ids(HAIRS), rng); next.hairColour = pick(HAIR_COLOURS, rng); if (next.beard && rng() < 0.6) next.beard = ''; if (rng() < 0.2) { next.hairMix = pick(ids(HAIR_MIXES), rng); next.mixColour = other(HAIR_COLOURS, next.hairColour, rng); } maybe(0.1, 'trait', ids(traitsFor(h.kind))); } else { maybe(0.3, 'trait', ids(traitsFor(h.kind))); if (rng() < 0.25) { next.mark = pick(ids(MARKS), rng); next.markColour = pick(COATS, rng); } }
    if (K.eyes === 'led') { next.led = pick(ids(LEDS), rng); next.eye = pick(LED_COLOURS, rng); } else { next.eyes = pick(ids(EYES), rng); next.eye = pick(EYE_COLOURS, rng); maybe(0.35, 'iris', ids(IRISES)); }
    maybe(0.35, 'cheek', ids(CHEEKS)); if (next.cheek) next.cheekColour = pick(CHEEK_COLOURS, rng); if (!next.prop) maybe(0.6, 'prop', ids(PROPS)); if (!next.back) maybe(0.25, 'back', ids(BACKS)); if (!next.face) maybe(0.15, 'face', ids(FACES)); if (rng() < 0.2) { next.pattern = pick(ids(PATTERNS), rng); next.patternColour = next.wear[2]; }
    next.mood = pick(ids(MOODS), rng); next.mouth = ''; next.magic = pick(ids(MAGICS).slice(1), rng); maybe(0.25, 'aura', ids(AURAS).slice(1)); next.power = pick(ids(POWERS), rng);
    return normalizeHero({ ...next, calling: not?.calling, step: not?.step, house: not?.house, badge: not?.badge });
}

/** Steps back and forward. A step that changes nothing is not kept. Every hero is dressed as the records say. */
export function createHistory(first, max = 60, standing = null) {
    const true_ = (h) => (standing ? normalizeHero(withStanding(normalizeHero(h), standing)) : normalizeHero(h)); let list = [true_(first)]; let at = 0;
    return {
        get now() { return list[at]; }, get canBack() { return at > 0; }, get canForward() { return at < list.length - 1; },
        push(hero) { const next = true_(hero); if (heroKey(next) === heroKey(list[at])) return false; list = [...list.slice(0, at + 1), next].slice(-max); at = list.length - 1; return true; },
        back() { if (at) at--; return list[at]; }, forward() { if (at < list.length - 1) at++; return list[at]; }
    };
}

/** "Fox, wizard robe": the hero in plain words, for labels and the line under the stage. */
export function heroWords(hero) {
    const h = hero; if (h.calling) return h.kind === 'human' ? callingName(h.calling) : `${kindOf(h).name} ${callingName(h.calling)}`; const look = looksOf(h.preset).find((l) => l.set.outfit === h.outfit && l.set.scene === h.scene); const preset = PRESETS.find((p) => p.id === h.preset);
    if (look && preset.look.kind === h.kind) return look.name; return BARE.has(h.outfit) ? kindOf(h).name : `${kindOf(h).name}, ${OUTFITS[h.outfit].name.toLowerCase()}`;
}

/** The hero of a student whose portrait is a Living Hero, or null. */
export const livingHeroOf = (student) => (hasLivingHero(student) ? normalizeHero(student.livingHero) : null);

/** A different hero for every child: the ready heroes and their other looks first, then new ones, so that no two are twins. */
export function dealHeroes(count, rng = Math.random) {
    const deck = PRESETS.map((p) => p.id); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return Array.from({ length: count }, (_, i) => { if (i >= deck.length) return surprise(rng, { preset: deck[i % deck.length] }); const h = wearLook(heroFromPreset(deck[i]), Math.floor(rng() * 3)); return kindOf(h).hair && h.kind === 'human' ? normalizeHero({ ...h, hairColour: pick(HAIR_COLOURS, rng), coat: [pick(SKINS.slice(0, 8), rng)] }) : h; });
}
