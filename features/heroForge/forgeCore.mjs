// features/heroForge/forgeCore.mjs: the rules of the Hero Maker (the Living Heroes Forge). Pure: no page, no state.
// A hero is always a whole, valid recipe (functions/livingHero/recipe.mjs); every choice makes a new one.
import {
    AURAS, BACKS, BARE, BEARDS, BROWS, CHEEKS, CHEEK_COLOURS, CLOTH_COLOURS, COATS, EYES, EYE_COLOURS, FACES, FINS, GUILDS, HAIRS, HAIR_COLOURS, HAIR_MIXES, HATS, IRISES, KINDS, LEDS, LED_COLOURS,
    MAGICS, MANES, MARKS, MOODS, MOUTHS, mouthsFor, OUTFITS, PATTERNS, PENDANTS, POWERS, PRESETS, PROPS, RELICS, SCENES, SKINS, TAILS, traitsFor, VOICES, WINGS
} from '../heroArt/catalogue.mjs';
import { coatOfWings, defaultCoat, heroFromPreset, heroKey, normalizeHero, withStanding } from '../heroArt/recipe.mjs';
import { callingLevels, callingName, classGives, dressed, stepOf, wornStep } from '../../functions/livingHero/classClothes.mjs';
import { mayWear } from '../../functions/livingHero/boutique.mjs';
import { isOpen, roadAt, starsFor, starsForLook, starsForPreset, withoutLocked } from '../../functions/livingHero/starRoad.mjs';
import { MARKET, sortOf, SORTS } from './sorts.mjs';
import { HOLDER_IDS, HOLDERS } from '../../functions/livingHero/treasures.mjs';
import { looksOf, wearLook } from '../heroArt/looks.mjs';
import { hasLivingHero } from './heroFacts.mjs';

export { standingOf } from './heroFacts.mjs';
export { roadAt } from '../../functions/livingHero/starRoad.mjs';
/** Colours that go well together: main, second, accent. */
export const PALETTES = [
    ['#6a4bd0', '#4a2f9c', '#ffd257'], ['#3f62d6', '#2f3f8f', '#f0b429'], ['#2f93d8', '#f7efe2', '#dc4540'], ['#2a9a8c', '#1f5f63', '#f0b429'], ['#4f9a45', '#2f6b46', '#d9b44a'], ['#dc4540', '#7a2433', '#f0b429'],
    ['#e0609a', '#f7c6dc', '#8fd06a'], ['#ec7d2c', '#8a5636', '#ffe2a8'], ['#a24bb8', '#5b3a86', '#ffd257'], ['#f0b429', '#8a5636', '#dc4540'], ['#33303f', '#6a4bd0', '#63e0d0'], ['#f7efe2', '#3f62d6', '#f0b429'], ['#8fc4ee', '#e0609a', '#f7efe2'], ['#9bbf3b', '#4b4a58', '#ec7d2c']
];
const ids = (list) => Object.keys(list);
/** What every hero may have: nothing out of the Mystic Market. */
const free = (list) => Object.keys(list).filter((id) => !list[id].sold);
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const other = (list, now, rng) => { const rest = list.filter((x) => x !== now); return rest.length ? pick(rest, rng) : now; };
export const seasonOf = (date = new Date()) => ['winter', 'winter', '', '', 'summer', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getMonth()];

// ─── What each shelf offers ─────────────────────────────────────────────────
const kindOf = (h) => KINDS[h.kind];
const led = (h) => kindOf(h).eyes === 'led';
const all = (list) => () => Object.entries(list).map(([id, x]) => ({ id, name: x.name, season: x.season, sold: x.sold }));
const none = (name, list) => (h, o) => [{ id: '', name, none: true }, ...list(h, o)];
/** What the class gives at this level for a place that may also hold something of the child's own. */
const given = (h, key) => { const c = classGives(h); return (c && (key === 'hat' ? c.crest : c[key])) || ''; };
const winged = (h) => Boolean(kindOf(h).wings);
/** Is this thing for the back a pair of wings (its own tab), and not a cape or a bag? A winged kind can wear glider wings only over its own. */
const isWing = (h, id) => Boolean(BACKS[id]?.flaps || (id === 'glider' && !winged(h)));
const backs = (wings) => (h, o) => gear('back', 'Nothing', BACKS)(h, o).filter((x) => x.none || isWing(h, x.classItem || x.id) === wings);
/** The place on the hero that a tab dresses: wings are worn on the back, except by a kind that is born with them. */
const placeOf = (h, tab) => (tab === 'wings' && !winged(h) ? 'back' : tab);
/** The kind's own body: fur, feathers, skin, or '' for people. */
const bodyOf = (kind) => (KINDS[kind].hair ? '' : KINDS[kind].skin || 'own');
const gear = (key, name, list) => (h, o) => [...(given(h, key) ? [{ id: 'class', name: callingName(h.calling), classItem: given(h, key) }] : []), ...none(name, all(list))(h, o)];
/** The clothes this kind of hero may wear: everything, and its own fur, feathers or skin. */
export function outfitsFor(kind) { const own = bodyOf(kind); return [...(own ? [own] : []), ...ids(OUTFITS).filter((o) => !BARE.has(o))]; }

/** What is special about each kind, in one word. */
const TRAIT_WORD = { lion: 'Sun mane', yeti: 'Horns', unicorn: 'Horn', dino: 'Crest', dragon: 'Horns', hedgehog: 'Quills', owl: 'Feathers', penguin: 'Feathers', phoenix: 'Crest', griffin: 'Crest', dolphin: 'Fin', bug: 'Feelers', alien: 'Feelers', ghost: 'Wisps', robot: 'Aerial' };
/**
 * Every tab of every shelf. pic: where its pictures come from: a sheet of ready pictures (`sheet`), the child's own hero
 * painted small (`live`: the part that is shown), or a drawing of its own. for: hides a tab that means nothing for this hero.
 */
/** A holder and the treasures from the Market that can lie in it. Whatever the Market invents fits all three. */
const held = (at) => ({ name: HOLDERS[at].name, holder: at, for: (h, o) => Boolean(o?.treasures?.length), items: (h, o) => [{ id: '', name: 'Nothing', none: true }, ...(o?.treasures || [])] });
const TABS = {
    ready: { name: 'All heroes', sheet: 'ready', look: 'hero', items: () => PRESETS.map((p) => ({ id: p.id, name: p.name, group: p.group })) },
    looks: { name: 'Three looks', live: 'whole', look: 'hero', items: (h) => looksOf(h.preset).map((l, i) => ({ id: String(i), name: l.name })) },
    kind: { name: 'Kind', sheet: 'kind', look: 'hero', items: all(KINDS) },
    trait: { name: (h) => TRAIT_WORD[h.kind] || 'Ears', live: 'head', for: (h) => ids(traitsFor(h.kind)).length > 0, items: (h) => [{ id: '', name: 'As usual' }, ...all(traitsFor(h.kind))()] },
    mane: { name: 'Mane', live: 'head', for: (h) => Boolean(kindOf(h).mane), items: () => [{ id: '', name: 'As usual' }, ...all(MANES)()] },
    wings: { name: 'Wings', sheet: 'back', look: 'big', items: (h, o) => { if (!winged(h)) return backs(true)(h, o); const born = kindOf(h).wings; return [{ id: '', name: 'As usual', live: 'whole' }, ...all(WINGS)().filter((w) => w.id !== 'none' && w.id !== born).map((w) => ({ ...w, live: 'whole' })), ...(born === 'none' ? [] : [{ id: 'none', name: 'No wings', none: true }])]; } },
    tail: { name: 'Tail', sheet: 'tail', for: (h) => !['dolphin', 'seashell'].includes(dressed(h).outfit), items: (h) => [{ id: '', name: 'As usual', none: !kindOf(h).tail, plain: Boolean(kindOf(h).tail), show: kindOf(h).tail }, ...all(TAILS)().filter((t) => t.id !== (kindOf(h).tail || 'none'))] },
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
    dress: { name: 'Class clothes', live: 'body', for: (h) => Boolean(h.calling), items: (h) => [...dressSteps(h).filter((s) => s.have).map((s) => ({ id: String(s.step), name: s.level ? `Level ${s.level}` : 'The first day', level: s.level })), { id: 'own', name: 'My own clothes' }] },
    outfit: { name: (h) => (h.calling ? 'My own clothes' : 'Outfit'), sheet: 'body', look: 'tall', items: (h) => [...(bodyOf(h.kind) ? [{ id: 'bare', name: 'No clothes', live: 'body' }] : []), ...outfitsFor(h.kind).filter((id) => id !== 'chassis').map((id) => (BARE.has(id) ? { id, name: 'Just a scarf', live: 'body' } : { id, name: OUTFITS[id].name, season: OUTFITS[id].season, sold: OUTFITS[id].sold }))] },
    fin: { name: 'Fin', live: 'body', for: (h) => h.outfit === 'seashell', items: () => [{ id: '', name: 'Classic fin' }, ...all(FINS)()] },
    pattern: { name: 'Pattern', live: 'body', for: (h) => !classGives(h) && !BARE.has(h.outfit), items: none('Plain', all(PATTERNS)) },
    hat: { name: 'Hat', sheet: 'hat', items: gear('hat', 'No hat', HATS) },
    prop: { name: 'Hand', sheet: 'prop', items: gear('prop', 'Empty hand', PROPS) },
    back: { name: 'Capes and bags', sheet: 'back', items: backs(false) },
    guild: { name: 'My guild', live: 'body', for: (h) => Boolean(h.house), items: (h) => [{ id: '', name: 'Nothing', none: true }, { id: 'badge', name: 'Guild badge' }, ...(classGives(h) ? [] : [{ id: 'mantle', name: 'Guild mantle' }])] },
    charm: { name: 'Necklace', sheet: 'charm', for: (h) => !classGives(h), items: (h) => [{ id: '', name: 'Nothing', none: true }, ...(h.house ? [{ id: h.house, name: GUILDS[h.house].name }] : []), ...all(PENDANTS)()] },
    relic: { name: 'Legendary', relic: true, for: (h, o) => !o?.owned || o.owned.some((id) => Object.hasOwn(RELICS, id)), items: (h, o) => { const mine = ids(RELICS).filter((id) => !o?.owned || o.owned.includes(id)); return mine.length ? [{ id: '', name: 'Nothing', none: true }, ...mine.map((id) => ({ id, name: RELICS[id].name }))] : []; } },
    globe: held('globe'), locket: held('locket'), shield: held('shield'),
    magic: { name: 'Around them', drawn: 'magic', look: 'big', items: all(MAGICS) },
    aura: { name: 'Glow', live: 'aura', items: (h) => [...(given(h, 'aura') ? [{ id: 'class', name: callingName(h.calling) }] : []), ...all(AURAS)()] },
    power: { name: 'Great moment', drawn: 'power', items: all(POWERS) },
    scene: { name: 'World', scene: true, items: (h) => all(SCENES)().filter((s) => s.id !== 'hall' || h.house) },
    voice: { name: 'Voice', drawn: 'voice', items: all(VOICES) }
};
/** The shelves of the Hero Maker, in the order a child thinks of them. */
export const SHELVES = [
    { id: 'kind', name: 'Body', tabs: ['kind', 'trait', 'mane', 'tail', 'mark'] }, { id: 'face', name: 'Face', tabs: ['mood', 'eyes', 'led', 'iris', 'lash', 'brow', 'mouth', 'cheek'] },
    { id: 'hair', name: 'Hair', tabs: ['hair', 'hairMix', 'beard'] }, { id: 'outfit', name: 'Clothes', tabs: ['dress', 'outfit', 'fin', 'pattern', 'guild'] },
    { id: 'gear', name: 'Accessories', tabs: ['hat', 'face', 'charm', 'prop', 'wings', 'back', 'relic', ...HOLDER_IDS] }, { id: 'magic', name: 'Magic', tabs: ['magic', 'aura', 'power'] },
    { id: 'scene', name: 'World', tabs: ['scene'] }, { id: 'voice', name: 'Voice', tabs: ['voice'] }, { id: 'ready', name: 'Ready heroes', tabs: ['ready', 'looks'] }
];
export const tabOf = (id) => TABS[id];
/** o.owned: the ids of the legendary treasures in the child's Satchel; o.wardrobe: what they bought for their hero in the Market (left out: everything, for previews). */
export const tabsFor = (hero, shelf, o) => SHELVES.find((s) => s.id === shelf).tabs.filter((t) => (!TABS[t].for || TABS[t].for(hero, o)) && !(o?.slate && t === 'looks'));
export const shelvesFor = (hero, o) => SHELVES.filter((s) => tabsFor(hero, s.id, o).length);
export const tabName = (hero, tab) => (typeof TABS[tab].name === 'function' ? TABS[tab].name(hero) : TABS[tab].name);
/** What is worn now in a tab, as the id of its card. */
export function wornIn(hero, tab) {
    if (placeOf(hero, tab) !== tab) return wornIn(hero, placeOf(hero, tab));
    if (HOLDER_IDS.includes(tab)) return hero[tab]?.id || ''; if (hero[COVERS[tab]]) return 'treasure';
    if (tab === 'ready') return hero.preset; if (tab === 'lash') return hero.lash ? 'long' : ''; if (tab === 'looks') { if (classGives(hero)) return ''; const k = heroKey(hero); return String(looksOf(hero.preset).findIndex((_, i) => heroKey(wearLook(hero, i)) === k)); }
    if (tab === 'guild') return hero.mantle && !classGives(hero) ? 'mantle' : hero.badge ? 'badge' : '';
    if (tab === 'dress') return classGives(hero) ? String(wornStep(hero)) : 'own'; if (tab === 'outfit') return classGives(hero) ? '' : hero.bare || hero.outfit === 'chassis' ? 'bare' : hero.outfit;
    if (tab === 'aura') return hero.aura === 'none' && given(hero, 'aura') && !hero.mine?.includes('aura') ? 'class' : hero.aura;
    if (['hat', 'prop', 'back'].includes(tab) && given(hero, tab) && !hero.mine?.includes(tab)) return 'class'; return hero[tab] || '';
}
/** A shield takes the place of the thing in the hand, a locket that of the necklace. They come back when it is taken off. */
const COVERS = { prop: 'shield', charm: 'locket' };
const SLOT = { outfit: 'outfit', hat: 'hat', face: 'face', back: 'back', wings: 'back', prop: 'prop', magic: 'magic' };
/** Tabs where things from the Mystic Market can hang. */
export const sellsFor = (tab) => Object.hasOwn(SLOT, tab);
/** The cards of a tab: things of another season stay away, and so does what is for sale and not theirs; what is worn is always there. What the child bought comes first. */
export function itemsFor(hero, tab, o = {}) {
    const now = wornIn(hero, tab); const season = o.season ?? seasonOf(); const list = TABS[tab].items(hero, o).filter((x) => x.id === now || ((!x.season || x.season === season) && (!x.sold || mayWear(SLOT[tab], x.id, o.wardrobe))));
    const bought = o.wardrobe ? list.filter((x) => x.sold) : []; if (!bought.length) return list; const rest = list.filter((x) => !x.sold); const at = rest.findIndex((x) => x.id && !x.none && !x.live && x.id !== 'class'); return at < 0 ? [...rest, ...bought] : [...rest.slice(0, at), ...bought, ...rest.slice(at)];
}
/** The Star Road. o.stars: the stars of this year (left out: every chest is open, for previews); o.kept: the hero saved last. */
export const fitting = (hero, o = {}) => (Number.isFinite(o.stars) ? withoutLocked(hero, o.stars, o.kept) : hero);
/** The stars a card still waits for, or 0 when it is open. */
export function waitsFor(hero, tab, id, o = {}) {
    if (placeOf(hero, tab) !== tab) return waitsFor(hero, placeOf(hero, tab), id, o);
    if (!Number.isFinite(o.stars) || !id) return 0; const at = { stars: o.stars, kept: o.kept, kind: hero.kind };
    if (tab === 'ready') return starsForPreset(id, at); if (tab === 'looks') return starsForLook(looksOf(hero.preset)[Number(id)].set, at);
    return isOpen(tab, id, at) ? 0 : starsFor(tab, id, hero.kind);
}
/** Does it come out of the chest that was opened last? */
function isFresh(hero, tab, id, o) { const last = Number.isFinite(o.stars) && id ? roadAt(o.stars).last : null; if (!last) return false; const need = tab === 'ready' ? starsForPreset(id, { stars: 0 }) : tab === 'looks' ? 0 : starsFor(placeOf(hero, tab), id, hero.kind); return need === last.stars; }
/** How many closed cards a tab shows before "Show all". */
export const PEEK = 6;
/** The kinds of things in a tab ([] when it is short), and the one that is open: the one asked for (o.group), else that of the thing worn. o.slate: closed chests do not show, so neither does a kind that is all closed. */
export function sortsFor(hero, tab, o = {}) {
    const list = itemsFor(hero, tab, o).filter((x) => !o.slate || !waitsFor(hero, tab, x.id, o)); const there = new Set(list.map((x) => sortOf(tab, x))); const kinds = !SORTS[tab] || list.length < 9 ? [] : [...(there.has(MARKET.id) ? [MARKET] : []), ...SORTS[tab]].filter((s) => there.has(s.id)); if (kinds.length < 2) return { kinds: [], open: '' };
    const worn = o.fresh ? null : list.find((x) => x.id === wornIn(hero, tab)); const own = worn && sortOf(tab, worn); return { kinds, open: kinds.some((s) => s.id === o.group) ? o.group : own || (kinds[0] === MARKET ? kinds[1] : kinds[0]).id };
}
/** The cards of the open tab: what can be worn, then what the next chests bring. o.group: the open kind (sortsFor); o.all: every closed card too. */
export function shelfCards(hero, tab, o = {}) {
    const page = sortsFor(hero, tab, o).open; const list = itemsFor(hero, tab, o).filter((x) => { const s = page && sortOf(tab, x); return !s || s === page; }).map((x) => ({ ...x, waits: waitsFor(hero, tab, x.id, o), fresh: isFresh(hero, tab, x.id, o) }));
    const shut = list.filter((x) => x.waits).sort((a, b) => a.waits - b.waits); const shown = o.all ? shut : shut.slice(0, PEEK); return { open: list.filter((x) => !x.waits), shut: shown, hidden: shut.length - shown.length };
}
/** The hero as the Body shelf shows it: fur, tummy, wings and tail in plain sight. People keep their clothes on. */
export function undressed(hero) {
    if (!bodyOf(hero.kind)) return hero; const next = { ...hero, outfit: bodyOf(hero.kind), bare: true, mantle: '', badge: false }; for (const key of [...HOLDER_IDS, 'hat', 'face', 'back', 'prop', 'charm', 'relic', 'pattern', 'fin']) delete next[key];
    if (hero.calling) next.dress = 'own'; return normalizeHero(next);
}
/** The hero with one card put on, for the small live pictures. */
export const tryOn = (hero, tab, id, o = {}) => choose(hero, tab, id, { keep: true, treasures: o.treasures });
/** The levels of the class clothes: [{ level, step, have }]. */
export const dressSteps = (hero) => Array.from({ length: callingLevels(hero.calling) + 1 }, (_, level) => ({ level, step: stepOf(hero.calling, level), have: stepOf(hero.calling, level) <= (hero.step || 0) }));

/** One choice. Colours chosen for clothes stay; a new thing takes colours that suit the clothes. keep: a second press does not take it off. treasures: what the child bought (a treasure is chosen by its id). */
export function choose(hero, key, value, { keep = false, treasures = [] } = {}) {
    if (placeOf(hero, key) !== key) return choose(hero, placeOf(hero, key), value, { keep, treasures });
    if (HOLDER_IDS.includes(key)) { const own = (treasures || []).find((t) => t.id === value); return normalizeHero({ ...hero, [key]: own && (keep || value !== wornIn(hero, key)) ? { id: own.id, pic: own.pic } : undefined }); }
    // A new thing in the hand or around the neck, or a whole new look, is seen at once: the treasure makes room.
    if (hero[COVERS[key]]) return choose({ ...hero, [COVERS[key]]: undefined }, key, value, { keep: true }); if (key === 'looks' && hero.shield) hero = { ...hero, shield: undefined };
    const standing = { calling: hero.calling, step: hero.step, house: hero.house, badge: hero.badge }; const ownClothes = hero.calling ? { dress: 'own' } : {};
    // Wings on a kind that is born with them are its own wings.
    if (key === 'back' && winged(hero) && BACKS[value]?.flaps) return choose(hero, 'wings', value, { keep });
    if (key === 'ready') return normalizeHero({ ...heroFromPreset(value), ...standing, globe: hero.globe, locket: hero.locket });
    if (key === 'looks') return wearLook({ ...hero, ...ownClothes }, Number(value));
    if (key === 'dress') return value === 'own' ? normalizeHero({ ...hero, dress: 'own' }) : Number(value) > (hero.step || 0) ? hero : normalizeHero({ ...hero, dress: Number(value) === (hero.step || 0) ? undefined : Number(value) });
    if (key === 'outfit') { const bare = value === 'bare'; const id = bare ? bodyOf(hero.kind) : value; if (!id) return hero; return normalizeHero({ ...hero, ...ownClothes, outfit: id, bare, wear: OUTFITS[id].wear && (id !== hero.outfit || classGives(hero)) ? OUTFITS[id].wear : hero.wear }); }
    if (key === 'wings') return normalizeHero({ ...hero, wings: !keep && value === (hero.wings || '') ? kindOf(hero).wings : value || kindOf(hero).wings, wingsWear: undefined });
    if (key === 'aura') { const mine = (hero.mine || []).filter((k) => k !== 'aura'); return normalizeHero({ ...hero, aura: value === 'class' ? 'none' : value, mine: value === 'none' && given(hero, 'aura') ? [...mine, 'aura'] : mine }); }
    if (key === 'lash') return normalizeHero({ ...hero, lash: value === 'long' });
    // Wearing the guild is the child's own wish: nothing of it is ever put on for them.
    if (key === 'guild') { const v = !keep && value === wornIn(hero, key) ? '' : value; return normalizeHero({ ...hero, badge: v === 'badge', mantle: v === 'mantle' ? hero.house : '' }); }
    if (key === 'kind') {
        if (value === hero.kind) return hero; const K = KINDS[value]; const next = { ...hero, kind: value, coat: defaultCoat(value), outfit: outfitsFor(value).includes(hero.outfit) ? hero.outfit : BARE.has(hero.outfit) && K.hair ? 'casual' : hero.outfit, trait: '', tail: '', wings: undefined, wingsWear: undefined, mouth: '', markColour: undefined };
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
export function recolour(hero, field, colour) { const [key, at] = field.split('.'); if (at === undefined) return normalizeHero({ ...hero, [key]: colour }); const list = [...(hero[key] || (key === 'wingsWear' ? coatOfWings(hero.kind, hero.coat) : []))]; list[at] = colour; return normalizeHero({ ...hero, [key]: list }); }

/** The colour pots for the open tab: [{ field, name, colour, list }]. `uses` tells which colours a picture shows (book.json). */
export function pots(hero, tab, uses = {}) {
    const h = hero; const K = kindOf(h); const shown = (name) => ('uses' in uses ? uses.uses : uses)[name] ?? 'ABC'; const names = ['Main colour', 'Second colour', 'Small details'];
    const of = (key, picture) => [...shown(picture)].map((c) => 'ABC'.indexOf(c)).map((i) => ({ field: `${key}.${i}`, name: names[i], colour: h[key][i], list: CLOTH_COLOURS })); const one = (field, name, list) => [{ field, name, colour: h[field], list }];
    if (tab === 'kind' || (tab === 'trait' && !K.hair)) return K.hair ? [{ field: 'coat.0', name: 'Skin', colour: h.coat[0], list: SKINS }] : [['coat.0', K.skin === 'chassis' ? 'Metal' : K.skin === 'plumage' ? 'Feathers' : K.skin ? 'Skin' : 'Fur'], ['coat.1', 'Tummy and marks'], ['coat.2', 'Ears and tips']].map(([field, name], i) => ({ field, name, colour: h.coat[i], list: [...COATS, '#5aa9e6', '#8ed85f'] }));
    if (tab === 'mark') return h.mark ? one('markColour', 'Marks', [...COATS, '#5aa9e6', '#ffffff']) : [];
    if (tab === 'hair' || tab === 'beard') return one('hairColour', 'Hair', HAIR_COLOURS); if (tab === 'hairMix') return h.hairMix ? [...one('mixColour', 'Second colour', HAIR_COLOURS), ...one('hairColour', 'Hair', HAIR_COLOURS)] : [];
    if (tab === 'led') return one('eye', 'Lights', LED_COLOURS); if (['eyes', 'iris', 'lash'].includes(tab)) return [...one('eye', h.eye2 ? 'One eye' : 'Eyes', EYE_COLOURS), { field: 'eye2', name: 'Other eye', colour: h.eye2 || h.eye, list: EYE_COLOURS }];
    if (tab === 'cheek') return h.cheek ? one('cheekColour', 'Cheeks', CHEEK_COLOURS) : []; if (tab === 'pattern') return h.pattern ? one('patternColour', 'Pattern', CLOTH_COLOURS) : [];
    // One place, two tabs: the colours are where the thing is.
    if ((tab === 'wings' && !winged(h)) || tab === 'back') { if (!h.back || isWing(h, h.back) !== (tab === 'wings')) return []; tab = 'back'; }
    if (tab === 'wings') { const wings = h.wings || K.wings; const w = h.wingsWear || coatOfWings(h.kind, h.coat); return wings === 'none' ? [] : [...shown(`back_${wings}`)].map((c) => 'ABC'.indexOf(c)).map((i) => ({ field: `wingsWear.${i}`, name: names[i], colour: w[i], list: [...CLOTH_COLOURS, ...COATS.filter((c) => !CLOTH_COLOURS.includes(c))] })); }
    if ((tab === 'outfit' && classGives(h)) || (h.bare && tab === 'outfit')) return [];
    if (tab === 'outfit' || tab === 'fin') return of('wear', tab === 'fin' && h.fin ? `body_seashell_${h.fin}` : `${BARE.has(h.outfit) ? 'top' : 'body'}_${h.outfit}`);
    if (['hat', 'prop', 'back', 'face', 'charm'].includes(tab) && h[tab] && !['class', 'treasure'].includes(wornIn(h, tab)) && !GUILDS[h[tab]]) return of(`${tab}Wear`, `${tab}_${h[tab]}`);
    return [];
}

/** "Another one": changes only what is in this tab. */
export function reroll(hero, tab, rng = Math.random, o = {}) {
    const h = hero; const list = itemsFor(h, tab, { ...o, wardrobe: o.wardrobe || [] }).map((x) => x.id).filter((id) => !waitsFor(h, tab, id, o)); if (!list.length) return h; const next = choose(h, tab, other(list, wornIn(h, tab), rng), { keep: true, treasures: o.treasures });
    const paint = { hair: () => ({ hairColour: other(HAIR_COLOURS, h.hairColour, rng) }), outfit: () => ({ wear: other(PALETTES, h.wear, rng) }), iris: () => ({ eye: other(EYE_COLOURS, h.eye, rng), eye2: rng() < 0.15 ? pick(EYE_COLOURS, rng) : undefined }), eyes: () => ({ eye: other(EYE_COLOURS, h.eye, rng) }), led: () => ({ eye: other(LED_COLOURS, h.eye, rng) }), mark: () => ({ markColour: pick(COATS, rng) }), cheek: () => ({ cheekColour: pick(CHEEK_COLOURS, rng) }), pattern: () => ({ patternColour: other(CLOTH_COLOURS, h.wear[0], rng) }), hairMix: () => ({ mixColour: other(HAIR_COLOURS, h.hairColour, rng) }) }[tab];
    return paint ? normalizeHero({ ...next, ...paint() }) : next;
}

const openLooks = (hero, o) => looksOf(hero.preset).map((l, i) => (starsForLook(l.set, { ...o, kind: hero.kind }) ? -1 : i)).filter((i) => i >= 0);
/** A whole new hero with a clear idea behind it: a ready hero in one of its looks, changed in a few places, never a jumble. o.stars, o.kept: only out of open chests. */
export function surprise(rng = Math.random, not = null, o = {}) {
    const may = (slot, list) => list.filter((id) => isOpen(slot, id, { ...o, kind: h?.kind })); let h = null;
    h = heroFromPreset(other(PRESETS.map((p) => p.id).filter((id) => !starsForPreset(id, o)), not?.preset, rng)); if (rng() < 0.6) h = wearLook(h, pick(openLooks(h, o), rng));
    if (rng() < 0.4) h = choose(h, 'kind', pick(may('kind', ids(KINDS)), rng));
    const K = kindOf(h); const next = { ...h }; const maybe = (chance, key, all) => { const list = may(key, all); if (rng() < chance && list.length) next[key] = pick(list, rng); };
    if (rng() < 0.45) { const c = pick(PALETTES, rng); next.wear = c; if (next.hat) next.hatWear = c; if (next.back && rng() < 0.6) next.backWear = [c[1], c[0], c[2]]; }
    if (K.hair) { if (['human', 'elf'].includes(h.kind)) next.coat = [pick(SKINS.slice(0, 8), rng)]; next.hair = pick(ids(HAIRS), rng); next.hairColour = pick(HAIR_COLOURS, rng); if (next.beard && rng() < 0.6) next.beard = ''; if (rng() < 0.2) { next.hairMix = pick(may('hairMix', ids(HAIR_MIXES)), rng); next.mixColour = other(HAIR_COLOURS, next.hairColour, rng); } maybe(0.1, 'trait', ids(traitsFor(h.kind))); } else { maybe(0.3, 'trait', ids(traitsFor(h.kind))); if (rng() < 0.25) { next.mark = pick(may('mark', ids(MARKS)), rng); next.markColour = pick(COATS, rng); } }
    if (K.eyes === 'led') { next.led = pick(ids(LEDS), rng); next.eye = pick(LED_COLOURS, rng); } else { next.eyes = pick(ids(EYES), rng); next.eye = pick(EYE_COLOURS, rng); maybe(0.35, 'iris', ids(IRISES)); }
    maybe(0.35, 'cheek', ids(CHEEKS)); if (next.cheek) next.cheekColour = pick(CHEEK_COLOURS, rng); if (!next.prop) maybe(0.6, 'prop', free(PROPS)); if (!next.back) maybe(0.25, 'back', free(BACKS).filter((id) => !winged(h) || !BACKS[id].flaps)); if (!next.face) maybe(0.15, 'face', free(FACES)); if (rng() < 0.2) { next.pattern = pick(may('pattern', ids(PATTERNS)), rng); next.patternColour = next.wear[2]; }
    next.mood = pick(ids(MOODS), rng); next.mouth = ''; next.magic = pick(may('magic', free(MAGICS).slice(1)), rng); maybe(0.25, 'aura', ids(AURAS).slice(1)); next.power = pick(may('power', ids(POWERS)), rng);
    return normalizeHero({ ...fitting(next, o), calling: not?.calling, step: not?.step, dress: not?.dress, house: not?.house, badge: not?.badge, globe: not?.globe, locket: not?.locket });
}

/** Steps back and forward. A step that changes nothing is not kept. Every hero is dressed as the records say, out of open chests (o: see fitting). */
export function createHistory(first, max = 60, standing = null, o = {}) {
    const true_ = (h) => { const own = fitting(normalizeHero(h), o); return normalizeHero(standing ? withStanding(own, standing) : own); }; let list = [true_(first)]; let at = 0;
    return {
        get now() { return list[at]; }, get canBack() { return at > 0; }, get canForward() { return at < list.length - 1; },
        push(hero) { const next = true_(hero); if (heroKey(next) === heroKey(list[at])) return false; list = [...list.slice(0, at + 1), next].slice(-max); at = list.length - 1; return true; },
        back() { if (at) at--; return list[at]; }, forward() { if (at < list.length - 1) at++; return list[at]; }
    };
}

/** "Fox, wizard robe": the hero in plain words, for labels and the line under the stage. */
export function heroWords(hero) {
    const h = hero; if (classGives(h)) return h.kind === 'human' ? callingName(h.calling) : `${kindOf(h).name} ${callingName(h.calling)}`; const look = looksOf(h.preset).find((l) => l.set.outfit === h.outfit && l.set.scene === h.scene); const preset = PRESETS.find((p) => p.id === h.preset);
    if (look && preset.look.kind === h.kind) return look.name; return BARE.has(h.outfit) ? kindOf(h).name : `${kindOf(h).name}, ${OUTFITS[h.outfit].name.toLowerCase()}`;
}

/** The hero of a student whose portrait is a Living Hero, or null. */
export const livingHeroOf = (student) => (hasLivingHero(student) ? normalizeHero(student.livingHero) : null);

/** A different hero for every child: the ready heroes and their other looks first, then new ones, so that no two are twins. each: [{ stars, kept }] of every child. */
export function dealHeroes(count, rng = Math.random, each = []) {
    const deck = PRESETS.map((p) => p.id); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return Array.from({ length: count }, (_, i) => { const o = { stars: each[i]?.stars, kept: each[i]?.kept }; const at = deck.findIndex((id) => !starsForPreset(id, o)); if (at < 0) return surprise(rng, null, o); const [id] = deck.splice(at, 1); const ready = heroFromPreset(id); const h = normalizeHero(fitting(wearLook(ready, pick(openLooks(ready, o), rng)), o)); return kindOf(h).hair && h.kind === 'human' ? normalizeHero({ ...h, hairColour: pick(HAIR_COLOURS, rng), coat: [pick(SKINS.slice(0, 8), rng)] }) : h; });
}
