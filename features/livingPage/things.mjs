// features/livingPage/things.mjs: what every sculpted thing is, and which English words call it onto a diary page. Pure.
// Pictures: assets/pages/<id>.webp, made by tools/page-art/props.py. A saved page stores these ids: never rename one.
import { SHAPES } from './things.data.mjs';

/** where: 'front' small things by the heroes' feet · 'mid' stands among them · 'back' behind them · 'sky' in the air.
 * size: its height beside a hero (1). moves: how it lives on the page (living_page.css). */
const G = (where, size, moves, ids) => ids.split(' ').map((id) => [id, { where, size, moves }]);
export const THINGS = Object.fromEntries([
    ...G('mid', 0.56, 'breathe', 'cat dog fox rabbit pig sheep monkey penguin owl parrot duck hen magpie frog turtle teddy'), ...G('front', 0.36, 'breathe', 'mouse chick crab spider snake'),
    ...G('mid', 0.82, 'breathe', 'bear lion tiger cow robot dinosaur dragon snowman'), ...G('back', 1.02, 'breathe', 'horse elephant'), ...G('back', 1.42, 'breathe', 'giraffe'),
    ...G('sky', 0.4, 'flit', 'bird butterfly bee'), ...G('sky', 0.5, 'swim', 'fish dolphin octopus'), ...G('sky', 0.66, 'swim', 'whale submarine'),
    ...G('front', 0.34, 'sway', 'apple orange tomato strawberry egg cookie cheese shoes bread watermelon hat seal'), ...G('front', 0.42, 'sway', 'banana grapes carrot pizza burger icecream milk juice soup chocolate teapot potion key letters hourglass clock'),
    ...G('mid', 0.56, 'sway', 'cake book books pencil ruler bag globe blocks calendar magnifier microscope quill scroll paints lantern lamp phone computer camera umbrella tshirt gift football basketball drum guitar medkit tools starjar trophy medal shield crown puzzle mask map recycle chest telescope chair mushroom cactus flower sunflower earth'),
    ...G('back', 0.95, 'still', 'board easel piano bed roundtable podium campfire fountain bridge signpost banner flag tent car bicycle boat'), ...G('back', 1.2, 'still', 'bus train truck door hoop wheel shop'), ...G('back', 1.35, 'still', 'house school castle lighthouse windmill pyramid volcano mountain tree pine palm'),
    ...G('sky', 0.55, 'float', 'cloud sun moon rainbow planet kite helicopter plane'), ...G('sky', 0.72, 'float', 'balloon rocket'), ...G('sky', 0.4, 'float', 'star heart notes bubble bulb bolt snowflake leaf'), ...G('sky', 0.32, 'sway', 'bunting')
]);
export const shapeOf = (id) => SHAPES[id] || 1;
export const isThing = (id) => Object.hasOwn(THINGS, id) && Object.hasOwn(SHAPES, id);

/** thing: words that show it. After a bar: only when the class LEARNED the word; in a story it may mean something else. */
const WORDS = `cat:cat kitten;dog:dog puppy;fox:fox;rabbit:rabbit bunny;pig:pig piglet;sheep:sheep lamb;monkey:monkey ape gorilla;penguin:penguin;owl:owl;parrot:parrot;duck:duck duckling;hen:hen chicken rooster;frog:frog toad;turtle:turtle tortoise
mouse:mice hamster|mouse;chick:chick;crab:crab lobster;spider:spider insect;snake:snake lizard reptile crocodile;bear:|bear;lion:lion;tiger:tiger leopard cheetah;cow:cow bull;dinosaur:dinosaur fossil;dragon:dragon;horse:horse pony donkey zebra unicorn;elephant:elephant;giraffe:giraffe
bird:bird eagle pigeon;butterfly:butterfly caterpillar;bee:bee honey;fish:fish shark goldfish;dolphin:dolphin;octopus:octopus squid;whale:whale;submarine:submarine
apple:apple fruit;orange:|orange;tomato:tomato salad vegetable;strawberry:strawberry;egg:egg omelette;cookie:cookie biscuit;cheese:cheese;bread:bread toast bakery;watermelon:watermelon melon;banana:banana;grapes:grape;carrot:carrot;pizza:pizza;burger:burger hamburger sandwich;icecream:ice-cream icecream;milk:milk yoghurt;juice:juice lemonade;soup:soup;chocolate:chocolate sweets;teapot:tea coffee cup
cake:cake birthday party;book:book page;books:books library reading novel;pencil:pencil crayon rubber writing essay;ruler:ruler maths;bag:schoolbag backpack suitcase luggage rucksack|bag;globe:globe geography country continent;blocks:alphabet numbers toys|letter number toy;calendar:calendar monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december|month week;magnifier:detective clue mystery;microscope:microscope science scientist experiment laboratory;quill:poem poet writer author;scroll:dictation;paints:paint colour color colours painting artist
lantern:lantern;lamp:lamp|light;phone:phone smartphone mobile;computer:computer laptop internet website technology;robot:robot;camera:camera photo photograph film movie;umbrella:umbrella rain rainy;tshirt:t-shirt clothes shirt jacket sweater dress jumper;hat:hat cap;shoes:shoe shoes trainers boots socks;gift:gift present surprise;football:football footballer;basketball:basketball volleyball tennis;drum:drum;guitar:guitar band concert;piano:piano;medkit:doctor nurse hospital medicine headache illness;tools:hammer mechanic engineer builder;trophy:trophy champion winner prize;medal:medal olympic olympics;shield:shield knight;crown:crown king queen prince princess;puzzle:puzzle riddle;mask:mask theatre actor drama feelings happy sad angry;map:map directions;recycle:recycle recycling rubbish pollution plastic;chest:treasure pirate;telescope:telescope astronomer;chair:chair furniture table;teddy:teddy;mushroom:mushroom;cactus:cactus;flower:flower garden;sunflower:sunflower;key:|key;letters:email postcard invitation|post;clock:clock o'clock alarm routine|time;hourglass:|past history;potion:potion magic wizard witch
bed:bedroom bed asleep;tent:tent camping;car:car taxi;bicycle:bicycle bike cycling;boat:boat ship sailor;bus:bus;train:|train railway station;truck:truck lorry firefighter;door:door;hoop:gymnasium;shop:shop shopping supermarket market;house:house home flat apartment family;school:school classroom;castle:castle palace;lighthouse:lighthouse;windmill:windmill;pyramid:pyramid egypt pharaoh;volcano:volcano earthquake;mountain:mountain climbing hiking;tree:tree forest wood;palm:beach island;bridge:bridge;fountain:fountain
cloud:cloud cloudy weather;sun:sun sunny summer;moon:moon;rainbow:rainbow;planet:planet space astronaut mars;kite:kite windy wind;helicopter:helicopter;plane:plane airplane aeroplane airport pilot travel flight;balloon:balloon;rocket:rocket spaceship;star:|star;heart:|heart love friend friendship;notes:song music sing singer singing;bubble:dialogue conversation interview speaking;bulb:idea invention inventor invent;bolt:storm thunder lightning superhero electricity;snowflake:snow snowy winter;leaf:autumn;snowman:snowman;earth:environment planet-earth climate nature`;
const LEXICON = new Map(); const LEARNED_ONLY = new Set();
for (const entry of WORDS.split(/[;\n]/)) { const [id, words] = entry.split(':'); const [free, taught] = words.split('|'); for (const w of free.split(' ')) if (w) LEXICON.set(w, id); for (const w of (taught || '').split(' ')) if (w) { LEXICON.set(w, id); LEARNED_ONLY.add(w); } }
/** Names of the app itself that sound like things. */
const APP_WORDS = /star(?:fall|s)?|team quest|quest map|torn map|round table|story weavers|quiz of the week|focus|crown/gi;

const single = (w) => (LEXICON.has(w) ? w : w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.endsWith('es') && LEXICON.has(w.slice(0, -2)) ? w.slice(0, -2) : w.endsWith('s') ? w.slice(0, -1) : w);
/** [{ thing, word }] for the words found, in their order, each thing once. */
export function thingsIn(text, { learned = false } = {}) {
    const found = new Map(); const clean = String(text || '').toLowerCase().replace(learned ? /$^/ : APP_WORDS, ' ').replace(/ice cream/g, 'ice-cream');
    for (const raw of clean.match(/[a-z][a-z'-]*/g) || []) { const w = single(raw); const id = LEXICON.get(w); if (id && !found.has(id) && (learned || !LEARNED_ONLY.has(w))) found.set(id, raw); }
    return [...found].map(([thing, word]) => ({ thing, word }));
}

/** Where things feel at home. `air`: 'water' lets fish swim. dress: what may stand there on a quiet day. */
export const PLACES = {
    classroom: { inside: true, dress: 'globe books bag' }, library: { inside: true, dress: 'books lantern owl' }, stage: { inside: true, dress: 'mask notes' }, kitchen: { inside: true, dress: 'soup bread apple' }, studio: { inside: true, dress: 'easel paints pencil' }, castle: { inside: true, dress: 'banner shield' },
    town: { dress: 'bicycle bird signpost' }, market: { dress: 'gift lantern' }, stadium: { dress: 'football flag' }, farm: { dress: 'hen sheep' }, jungle: { dress: 'parrot monkey' }, desert: { dress: 'cactus snake' }, beach: { dress: 'crab boat' }, sea: { air: 'water', dress: 'fish turtle octopus' }, forest: { dress: 'fox mushroom butterfly' }, meadow: { dress: 'butterfly flower rabbit' }, dawn: { dress: 'bird flower' }, autumn: { dress: 'leaf fox mushroom' }, snow: { dress: 'snowman penguin' },
    space: { dress: 'rocket planet star' }, night: { dress: 'owl moon' }, camp: { dress: 'lantern owl' }, crystal: { dress: 'lantern chest' }, fire: { dress: 'dragon' }, candy: { dress: 'icecream cookie balloon' }, rainbow: { dress: 'bird kite balloon' }
};
const HOMES = {
    sea: 'fish dolphin octopus whale submarine', farm: 'cow pig sheep hen horse duck chick tomato carrot', jungle: 'monkey lion tiger elephant parrot snake giraffe', kitchen: 'pizza burger soup bread cheese egg cake cookie milk juice banana apple teapot strawberry', space: 'rocket planet', stadium: 'football basketball medal hoop', desert: 'pyramid cactus',
    town: 'car bus bicycle shop house truck train school', stage: 'guitar drum piano notes mask', studio: 'paints easel', library: 'books quill magnifier', beach: 'palm boat crab lighthouse', forest: 'fox bear mushroom tree owl spider', snow: 'snowman penguin snowflake', castle: 'castle crown shield dragon', fire: 'volcano dinosaur', classroom: 'pencil ruler bag blocks calendar board globe', night: 'moon telescope', autumn: 'leaf', meadow: 'butterfly bee rabbit flower sunflower kite'
};
/** The place most of these things call home, or ''. One thing alone is enough when it is the only news. */
export function homeOf(things) {
    let best = ''; let most = 0;
    for (const [place, ids] of Object.entries(HOMES)) { const n = things.filter((t) => ids.split(' ').includes(t)).length; if (n > most) { most = n; best = place; } }
    return best;
}
const CALLED = { icecream: 'ice cream', starjar: 'jar of stars', roundtable: 'round table', tshirt: 'T-shirt', medkit: 'first-aid kit', bolt: 'lightning', notes: 'music', bulb: 'idea', palm: 'palm tree', hoop: 'basketball hoop', board: 'whiteboard', blocks: 'alphabet blocks', paints: 'paints', letters: 'letters', seal: 'seal of honour', mask: 'theatre mask' };
/** The English name of a thing, to show and to say. */
export const nameOfThing = (id) => CALLED[id] || id;
