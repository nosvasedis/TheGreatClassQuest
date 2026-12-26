// functions/livingHero/boutique.mjs: the Hero Wardrobe of the Mystic Market. Clothes and accessories for Living Heroes:
// one collection for every school month and one for every festival. Pure; the browser and the server read the same rules.
// What belongs to a collection says so itself in catalogue.mjs (`sold`). A child buys a thing once and keeps it: it is
// written on the student as `heroWardrobe: ['hat:toadstool', …]` and stays from year to year. Nothing runs out.
import { BACKS, FACES, HATS, MAGICS, OUTFITS, PROPS } from './catalogue.mjs';

/** The places a bought thing can go to, in the order they are shown, with what each costs in Gold. */
export const SLOTS = { outfit: { list: OUTFITS, price: 30 }, hat: { list: HATS, price: 15 }, face: { list: FACES, price: 12 }, back: { list: BACKS, price: 20 }, prop: { list: PROPS, price: 12 }, magic: { list: MAGICS, price: 10 } };
/** A whole set at once costs a fifth less. */
export const SET_SAVING = 0.2;
/** month: 1 to 12; festival: the id of the Festival Stall (functions/shop/calendar.mjs). */
export const COLLECTIONS = {
    september: { name: 'First Bell', month: 9, line: 'Ready for the first day of school.', scene: 'autumn' }, october: { name: 'Mushroom Ring', month: 10, line: 'Warm things for a walk in the woods.', scene: 'forest' }, november: { name: 'Storm Watch', month: 11, line: 'Let it rain!', scene: 'autumn' },
    december: { name: 'Winter Hearth', month: 12, line: 'Something warm for the first snow.', scene: 'snow' }, january: { name: 'Ice Palace', month: 1, line: 'It sparkles, and it never melts.', scene: 'crystal' }, february: { name: 'Almond Blossom', month: 2, line: 'The first tree of the year is in flower.', scene: 'dawn' },
    march: { name: 'Swallow Sky', month: 3, line: 'The swallows are back. Who flies with them?', scene: 'rainbow' }, april: { name: 'Bee Meadow', month: 4, line: 'Everything is buzzing.', scene: 'meadow' }, may: { name: 'Heroes of Olympus', month: 5, line: 'Armour for a hero out of the old stories.', scene: 'dawn' }, june: { name: 'Seaside', month: 6, line: 'One more lesson, then the beach!', scene: 'beach' },
    halloween: { name: 'Pumpkin Night', festival: 'halloween', line: 'Not scary at all. Well, a little.', scene: 'night' }, christmas: { name: "Santa's Helpers", festival: 'christmas', line: 'There are presents to carry.', scene: 'snow' }, newyear: { name: 'Midnight Party', festival: 'newyear', line: 'Ten, nine, eight…', scene: 'night' },
    carnival: { name: 'Carnival Parade', festival: 'carnival', line: 'Who is behind the mask?', scene: 'candy' }, easter: { name: 'Easter Morning', festival: 'easter', line: 'Red eggs and a candle for everyone.', scene: 'dawn' }, mayday: { name: 'May Wreath', festival: 'mayday', line: 'Every flower of the meadow.', scene: 'meadow' }, endofyear: { name: 'Graduation Day', festival: 'endofyear', line: 'You did it. Throw your cap in the air!', scene: 'castle' }
};
export const wareId = (slot, id) => `${slot}:${id}`;
/** Everything in one collection: [{ id, slot, value, name, price }]. */
export const waresOf = (collection) => Object.entries(SLOTS).flatMap(([slot, { list, price }]) => Object.entries(list).filter(([, x]) => x.sold === collection).map(([value, x]) => ({ id: wareId(slot, value), slot, value, name: x.name, price, collection })));
const ALL = new Map(Object.keys(COLLECTIONS).flatMap(waresOf).map((w) => [w.id, w]));
export const wareById = (id) => ALL.get(id) || null;
/** The collections on show: the festival's own first, then the month's. July and August have none: the Market is closed. */
export const collectionsFor = (month, festival = '') => Object.entries(COLLECTIONS).filter(([, c]) => (c.festival ? c.festival === festival : c.month === month)).map(([id]) => id).sort((a, b) => Number(Boolean(COLLECTIONS[b].festival)) - Number(Boolean(COLLECTIONS[a].festival)));

/** The wardrobe of a student as a clean list. */
export const wardrobeOf = (student) => (Array.isArray(student?.heroWardrobe) ? student.heroWardrobe.filter((id) => ALL.has(id)) : []);
/** May this thing be worn? Free things always; sold ones only when they are in the wardrobe (no list given: every thing, for previews). */
export const mayWear = (slot, value, owned) => !SLOTS[slot]?.list[value]?.sold || !owned || owned.includes(wareId(slot, value));
/** What the whole set costs a child who still needs `left` of its things: the saving is for the complete set only. */
export function setPrice(collection, owned = [], discount = (n) => n) {
    const wares = waresOf(collection); const left = wares.filter((w) => !owned.includes(w.id)); const full = left.reduce((sum, w) => sum + discount(w.price), 0);
    return { left, full, price: left.length === wares.length ? Math.round(full * (1 - SET_SAVING)) : full, saves: left.length === wares.length };
}
/** The hero without anything that is for sale and not theirs. The same object comes back when nothing changed. */
export function withoutUnpaid(hero, owned = []) {
    if (hero.wings && !mayWear('back', hero.wings, owned)) return withoutUnpaid({ ...hero, wings: undefined, wingsWear: undefined }, owned);
    const no = Object.keys(SLOTS).filter((slot) => hero[slot] && !mayWear(slot, hero[slot], owned)); if (!no.length) return hero; const out = { ...hero };
    for (const slot of no) { if (slot === 'outfit') out.outfit = 'casual'; else if (slot === 'magic') out.magic = 'stars'; else { delete out[slot]; delete out[`${slot}Wear`]; } }
    return out;
}

/** What is asked at the till for one thing ('hat:toadstool') or a whole set ('set:october'). The counter and the purchase both ask here, so they always agree. off: a price with the shopper's own discount; voucher: percent of an Aurum Satchel. Null when there is no such thing. */
export function quoteFor(id, owned = [], { off = (n) => n, voucher = 0 } = {}) {
    const set = String(id || '').startsWith('set:') ? id.slice(4) : ''; if (set && !Object.hasOwn(COLLECTIONS, set)) return null; const one = set ? null : wareById(id); if (!set && !one) return null;
    const collection = set || one.collection; const deal = set ? setPrice(set, owned, off) : null; const wares = set ? deal.left : owned.includes(id) ? [] : [one]; const base = wares.reduce((sum, w) => sum + w.price, 0);
    let price = set ? deal.price : wares.length ? off(one.price) : 0; if (voucher > 0 && wares.length) price = Math.max(1, Math.round(price * ((100 - voucher) / 100)));
    return { id, collection, name: set ? COLLECTIONS[set].name : one.name, wares, base, price, set: Boolean(set) };
}
