// features/livingPage/director.mjs: turns one diary page into the plan of its picture. Pure and exact: the same page
// always gives the same plan, and no two pages look alike. What the lesson recorded chooses the scene (BEATS), the English words of the day bring
// their things, the children named in the story are the cast, and the league decides how full and how grown-up it is.
// Then the camera
// is chosen (SHOTS), the way they stand (WAYS), and what each of them is doing (DOINGS, SEATS). The plan is small JSON, saved on the page as `livingPage`; painter.js draws it flat and stage.js brings it to life.
import { diaryPlan } from '../adventureLogContextCore.mjs';
import { homeOf, isThing, PLACES, shapeOf, THINGS, thingsIn } from './things.mjs';

export const PLAN_VERSION = 1;
/** The picture is 3:2. x is % of its width, y % of its height (where the feet stand; the middle of things in the air), s the size, z what is in front. */
export const HERO_BOX = 35; // width of a hero's paper in % of the picture, in the front row
/** How tall a hero of size 1 is, in % of the picture's width. */
export const TALL = HERO_BOX * 0.72;

/** How a league likes its pictures: how many heroes and things, how big the things are, which quiet-day places. */
const TONES = {
    'Pre-Junior': { cast: 4, things: 3, big: 1.22, quiet: ['meadow', 'candy', 'rainbow', 'farm', 'classroom', 'studio'] },
    'Junior A': { cast: 5, things: 4, big: 1.14, quiet: ['meadow', 'classroom', 'beach', 'forest', 'candy', 'town'] },
    'Junior B': { cast: 5, things: 5, big: 1.08, quiet: ['meadow', 'forest', 'town', 'studio', 'classroom', 'rainbow'] },
    A: { cast: 6, things: 5, big: 1, quiet: ['forest', 'town', 'library', 'castle', 'meadow', 'beach'] },
    B: { cast: 6, things: 6, big: 1, quiet: ['town', 'library', 'forest', 'dawn', 'crystal', 'castle'] },
    C: { cast: 6, things: 6, big: 0.95, quiet: ['library', 'dawn', 'town', 'night', 'crystal', 'desert'] },
    D: { cast: 6, things: 6, big: 0.92, quiet: ['library', 'night', 'dawn', 'space', 'town', 'crystal'] }
};
/**
 * What the heroes did. place: '' = where the day's words live, or a quiet place. star: the big thing they stand round.
 * with: smaller things. hold: what is in their hands. act: what they do when the page lives. sky: what is in the air.
 */
const BEATS = {
    ceremonies: { place: ['castle', 'stage'], star: ['podium', 'trophy', 'medal'], with: ['trophy', 'banner', 'medal'], hold: ['trophy', 'balloon'], mood: ['excited', 'proud', 'laughing'], act: ['cheer', 'dance', 'proud'], sky: ['star'], fx: 'confetti' },
    realmArrival: { place: [''], star: ['signpost', 'flag', 'bridge', 'map'], with: ['map', 'flag', 'bag'], hold: ['compass', 'telescope', 'torch'], mood: ['excited', 'curious', 'brave'], act: ['wow', 'cheer', 'look'], sky: ['bird'], fx: 'confetti' },
    occasions: { place: ['candy', 'meadow', 'market', 'rainbow'], star: ['cake', 'gift', 'cake'], with: ['gift', 'cookie', 'hat'], hold: ['balloon', 'gift'], mood: ['laughing', 'excited', 'happy'], act: ['cheer', 'dance', 'hop'], sky: ['balloon', 'bunting'], fx: 'confetti' },
    quiz: { place: ['stage', 'castle', 'stadium'], star: ['podium', 'board', 'clock'], with: ['clock', 'bulb', 'trophy', 'books'], hold: ['microphone', 'trophy', 'book'], mood: ['excited', 'thoughtful', 'curious'], act: ['wow', 'cheer', 'nod'], sky: ['bubble'], fx: 'sparks' },
    campfire: { place: ['camp'], star: 'campfire', with: ['lantern'], hold: ['', 'guitar', 'lantern'], mood: ['kind', 'calm', 'happy'], act: ['smile', 'nod', 'look'], sky: [], fx: 'embers', ring: true },
    oaths: { place: ['camp', 'night'], star: 'lantern', with: ['scroll'], hold: ['torch', 'lantern'], mood: ['kind', 'proud'], act: ['vow', 'smile'], sky: ['star'], fx: 'embers' },
    calendar: { place: ['', 'castle', 'forest'], star: 'banner', with: ['shield', 'scroll'], hold: ['torch', 'compass', 'sword'], mood: ['brave', 'excited'], act: ['proud', 'cheer', 'hop'], sky: ['star'], fx: 'sparks' },
    assessments: { place: ['classroom', 'library'], star: ['scroll', 'pencil', 'books', 'board'], with: ['pencil', 'ruler', 'hourglass', 'clock', 'books'], hold: ['quill', 'book'], mood: ['thoughtful', 'brave', 'calm'], act: ['nod', 'look', 'proud'], sky: ['bulb'], fx: '' },
    bounties: { place: ['forest', 'castle', 'market'], star: ['chest', 'chest', 'scroll'], with: ['scroll', 'key', 'crown', 'trophy'], hold: ['trophy', 'torch'], mood: ['excited', 'proud'], act: ['cheer', 'hop', 'proud'], sky: ['star'], fx: 'sparks' },
    map: { place: ['forest', 'desert', 'jungle', 'beach'], star: ['map', 'signpost', 'bridge', 'magnifier'], with: ['signpost', 'magnifier', 'map', 'key', 'bag'], hold: ['compass', 'magnifier', 'telescope'], mood: ['curious', 'thoughtful'], act: ['look', 'wow', 'nod'], sky: [], fx: '' },
    council: { place: ['castle', 'library'], star: 'roundtable', with: ['lantern'], hold: ['crystal', 'book'], mood: ['kind', 'thoughtful', 'curious'], act: ['nod', 'smile', 'look'], sky: ['bubble'], fx: '', ring: true },
    hoard: { place: ['crystal', 'castle'], star: ['chest', 'crown', 'key'], with: ['magpie', 'crown', 'chest', 'medal'], hold: ['magnifier', 'torch'], mood: ['surprised', 'curious', 'cheeky'], act: ['wow', 'look', 'giggle'], sky: [], fx: 'sparks' },
    stories: { place: ['library', 'night', 'forest'], star: ['book', 'castle', 'dragon', 'quill', 'books'], with: ['castle', 'dragon', 'quill', 'key', 'crown', 'scroll'], hold: ['quill', 'book', 'wand'], mood: ['curious', 'happy', 'surprised'], act: ['wow', 'smile', 'look'], sky: ['star'], fx: 'sparks' },
    wheel: { place: ['market', 'town'], star: 'wheel', with: ['gift'], hold: ['', 'balloon'], mood: ['excited', 'laughing', 'surprised'], act: ['cheer', 'wow', 'giggle'], sky: ['bunting'], fx: 'confetti' },
    starfall: { place: ['night'], star: ['starjar', 'telescope', 'starjar'], with: ['telescope', 'owl', 'tent'], hold: ['lantern', 'telescope'], mood: ['surprised', 'happy', 'touched'], act: ['wow', 'cheer', 'look'], sky: ['star', 'star'], fx: 'stars' },
    teamwork: { place: [''], star: ['puzzle', 'bridge', 'tent', 'blocks', 'boat', 'tree'], with: ['bridge', 'tools', 'flag', 'football', 'puzzle'], hold: ['', 'hammer'], mood: ['happy', 'laughing', 'brave'], act: ['cheer', 'nod', 'hop'], sky: ['heart'], fx: 'sparks' },
    creativity: { place: ['studio', ''], star: ['easel', 'paints', 'blocks', 'piano', 'pencil'], with: ['paints', 'guitar', 'mask', 'easel', 'hat'], hold: ['paintbrush', 'wand', 'quill'], mood: ['curious', 'silly', 'happy'], act: ['giggle', 'spin', 'wow'], sky: ['bulb'], fx: 'sparks' },
    respect: { place: [''], star: ['fountain', 'tree', 'flower', 'teapot', 'bridge'], with: ['flower', 'gift', 'teapot', 'bird'], hold: ['flower', 'gift', ''], mood: ['kind', 'happy', 'touched'], act: ['wave', 'smile', 'nod'], sky: ['heart'], fx: 'petals' },
    focus: { place: ['library', 'classroom', ''], star: ['books', 'magnifier', 'hourglass', 'globe', 'book'], with: ['magnifier', 'hourglass', 'lamp', 'owl', 'globe', 'pencil'], hold: ['book', 'magnifier'], mood: ['thoughtful', 'calm', 'brave'], act: ['nod', 'look', 'proud'], sky: ['bulb'], fx: '' },
    holidays: { place: ['', 'town'], star: ['plane', 'car', 'boat', 'balloon'], with: ['bag', 'camera', 'globe'], hold: ['', 'balloon'], mood: ['excited', 'happy'], act: ['wave', 'cheer', 'hop'], sky: ['sun'], fx: '' },
    market: { place: ['market'], star: ['shop', 'gift', 'chest'], with: ['gift', 'chest', 'potion'], hold: ['gift', 'potion'], mood: ['excited', 'curious'], act: ['wow', 'nod', 'cheer'], sky: ['bunting'], fx: '' },
    heroSeals: { place: ['castle', 'dawn'], star: 'seal', with: ['banner'], hold: ['torch', ''], mood: ['proud', 'happy'], act: ['proud', 'cheer', 'smile'], sky: ['star'], fx: 'sparks' },
    learning: { place: [''], star: '', with: [], hold: ['book', '', 'magnifier'], mood: ['happy', 'curious', 'excited'], act: ['wave', 'nod', 'wow'], sky: [], fx: '' }
};
/** For pages written by hand, which carry no record of the lesson. */
const TOLD = [['ceremonies', /\bceremony\b/i], ['occasions', /\b(birthday|name ?day)\b/i], ['quiz', /\bquiz\b/i], ['campfire', /\bcampfire\b/i], ['starfall', /\bstarfall\b/i], ['wheel', /\b(fortune.?s? wheel|the wheel)\b/i], ['map', /\btorn map\b/i], ['council', /\bround table\b/i], ['hoard', /\bvanishing hoard\b/i], ['stories', /\bstory weavers\b|\b(our|a) (own )?story\b/i], ['assessments', /\b(test|dictation)\b/i], ['bounties', /\bbounty\b/i], ['teamwork', /\bteam ?work\b|\btogether\b/i], ['creativity', /\bcreativ|\bdrew\b|\bpainted\b/i], ['respect', /\brespect\b|\bkind(ness)?\b|\bhelped\b/i], ['focus', /\bfocus/i]];
/** A held thing the day's words ask for. */
const HANDS = { apple: 'apple', cookie: 'cookie', football: 'ball_foot', basketball: 'ball_basket', guitar: 'guitar', drum: 'drum', magnifier: 'magnifier', paints: 'paintbrush', telescope: 'telescope', gift: 'gift', balloon: 'balloon', notes: 'microphone', flower: 'flower', potion: 'potion', trophy: 'trophy', quill: 'quill', books: 'book' };
/** Kinds for children who have no Living Hero yet: friendly beings, never a guess at the child. */
const STAND_INS = ['fox', 'cat', 'dog', 'panda', 'bunny', 'lion', 'owl', 'penguin', 'otter', 'squirrel', 'robot', 'dinosaur', 'unicorn', 'yeti', 'alien', 'butterfly', 'hedgehog', 'dolphin'];

/** What there is to climb on in each place on a day that brings nothing itself. */
const PLAY = {
    farm: 'horse cow pig sheep', town: 'bus car bicycle train', market: 'chest cloud balloon', beach: 'boat turtle watermelon', sea: 'whale turtle submarine', jungle: 'elephant tiger tree', forest: 'mushroom tree bear', space: 'rocket planet moon', night: 'moon cloud tree', camp: 'bear tent bag',
    castle: 'dragon horse chest', library: 'books bag globe', classroom: 'books blocks globe bag', kitchen: 'teapot burger cake watermelon', studio: 'blocks piano drum', stage: 'piano drum podium', stadium: 'football drum podium', candy: 'cake cloud balloon', rainbow: 'cloud balloon', meadow: 'mushroom horse balloon tree', autumn: 'mushroom tree bicycle', snow: 'bear gift cloud', desert: 'elephant car balloon', fire: 'dragon dinosaur', crystal: 'chest dragon', dawn: 'balloon tree horse'
};
/** Seats: [across, down] in the thing's own box, where the feet go; 'in' = behind its edge (sitting, riding, peeping out), 'on' = standing on top. */
const SEATS = {
    horse: ['in', [0.4, 0.52]], elephant: ['in', [0.5, 0.4]], cow: ['in', [0.55, 0.46]], lion: ['in', [0.5, 0.42]], tiger: ['in', [0.5, 0.42]], bear: ['in', [0.5, 0.42]], dinosaur: ['in', [0.62, 0.6]], dragon: ['in', [0.55, 0.42]], giraffe: ['in', [0.6, 0.72]], pig: ['in', [0.45, 0.45]], sheep: ['in', [0.45, 0.36]],
    turtle: ['in', [0.36, 0.36]], whale: ['in', [0.3, 0.52], [0.55, 0.56]], dolphin: ['in', [0.42, 0.52]], submarine: ['in', [0.4, 0.5], [0.72, 0.56]], car: ['in', [0.5, 0.34]], bus: ['in', [0.28, 0.32], [0.68, 0.3]], train: ['in', [0.78, 0.44]], truck: ['in', [0.55, 0.42], [0.2, 0.52]], bicycle: ['in', [0.52, 0.82]], boat: ['on', [0.26, 0.8], [0.72, 0.8]],
    rocket: ['in', [0.5, 0.42]], plane: ['in', [0.36, 0.62], [0.64, 0.58]], helicopter: ['in', [0.42, 0.62]], cloud: ['in', [0.32, 0.52], [0.68, 0.5]], moon: ['on', [0.66, 0.86]], planet: ['on', [0.44, 0.2]], balloon: ['in', [0.47, 1.0]],
    podium: ['on', [0.5, 0.05], [0.18, 0.38], [0.86, 0.46]], books: ['on', [0.52, 0.08]], blocks: ['on', [0.5, 0.05]], drum: ['on', [0.5, 0.44]], football: ['on', [0.5, 0.05]], watermelon: ['on', [0.5, 0.08]], burger: ['on', [0.5, 0.06]], mushroom: ['on', [0.36, 0.05]], globe: ['on', [0.38, 0.12]], bridge: ['in', [0.45, 0.42], [0.62, 0.42]], bed: ['on', [0.6, 0.5]],
    chest: ['in', [0.45, 0.45]], piano: ['in', [0.5, 0.5]], gift: ['in', [0.5, 0.42]], cake: ['in', [0.5, 0.62]], castle: ['in', [0.32, 0.72], [0.7, 0.72]], tree: ['in', [0.5, 0.44]], teapot: ['in', [0.5, 0.42]], bag: ['in', [0.5, 0.36]], tent: ['in', [0.5, 0.7]], shop: ['in', [0.4, 0.34]], scroll: ['in', [0.5, 0.36]], board: ['in', [0.5, 0.34]], easel: ['in', [0.5, 0.36]]
};
/** Where the ground begins in each of the three pictures of a place: a from the front, b low from the side, c from above. */
const GROUND = { a: 63, b: 73, c: 46 };
/** How the picture is taken. u: how large a hero is, n: more or fewer heroes, z: how close the place is. */
const SHOTS = [
    { id: 'mid', view: 'a', u: 1, n: 0, z: [1, 1.25] }, { id: 'side', view: 'b', u: 1.04, n: 0, z: [1.04, 1.2] }, { id: 'above', view: 'c', u: 0.88, n: 1, z: [1.02, 1.22] }, { id: 'wide', view: 'a', u: 0.76, n: 2, z: [1, 1.08] },
    { id: 'close', view: 'a', u: 1.42, n: -2, z: [1.35, 1.6] }, { id: 'near', view: 'b', u: 1.36, n: -2, z: [1.2, 1.4] }, { id: 'tilt', view: 'a', u: 1, n: 0, z: [1.05, 1.2], roll: 4.5 }, { id: 'sidetilt', view: 'b', u: 1.02, n: 0, z: [1.05, 1.18], roll: 4 }, { id: 'far', view: 'c', u: 0.7, n: 2, z: [1.02, 1.1] }
];
/** Ways to stand: across 0..1 and depth 0 (back)..1 (front). big: where the great thing goes. */
const along = (i, n) => (n > 1 ? i / (n - 1) : 0.5);
const WAYS = [
    { big: [0.5, 0.05], at: (u) => [u, 0.45 + 0.55 * (2 * u - 1) ** 2] }, { big: [0.5, 0], at: (u) => [u, 0.98 - 0.55 * (2 * u - 1) ** 2] }, { big: [0.86, 0.1], at: (u) => [u * 0.82, 0.3 + 0.7 * u] }, { big: [0.14, 0.1], at: (u) => [0.18 + u * 0.82, 1 - 0.7 * u] },
    { big: [0.5, 0.35], at: (u) => (u < 0.5 ? [u * 0.62, 0.35 + u * 1.3] : [1 - (1 - u) * 0.62, 0.35 + (1 - u) * 1.3]) }, { big: [0.8, 0.45], at: (u, i) => [0.03 + u * 0.56, [0.95, 0.3, 0.75, 0.1, 0.9, 0.4, 0.6][i % 7]] }, { big: [0.2, 0.45], at: (u, i) => [0.97 - u * 0.56, [0.95, 0.3, 0.75, 0.1, 0.9, 0.4, 0.6][i % 7]] },
    { big: [0.5, 0], at: (u, i) => [u, i % 2 ? 0.28 : 0.92] }, { big: [0.72, 0.08], at: (u) => [u, 0.86] }, { big: [0.3, 0.75], at: (u, i, r) => [r(), r()] }, { big: [0.68, 0.7], at: (u, i, r) => [r(), r()] }
];
const ROUND = { big: [0.5, 0.42], at: (u, i, r, n) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [0.5 + Math.sin(a) * 0.38, 0.45 + Math.cos(a) * 0.5]; } };
/** What a hero with free feet may be doing, and how often. */
const DOINGS = { stand: 3, wave: 2, cheer: 2, jump: 3, lean: 2, peep: 1.4, far: 0.8, lens: 1.1, lie: 0.5, dance: 1.6, look: 1.6, hands: 0.45 };
const WINGS = new Set(['fairy', 'butterfly', 'feathers', 'dragon', 'swallowtail', 'starmoth', 'dewglass', 'petal', 'seraph', 'raven', 'firebird', 'nightsail', 'fire', 'ice', 'gears', 'jetpack']);
/** Tools of a place, for a hand that has nothing from the day itself. */
const TOOLS = { beach: 'ball_foot fan telescope', sea: 'trident lantern snowglobe', snow: 'snowglobe lantern compass', kitchen: 'spoon apple cookie', stage: 'microphone guitar drum fan', space: 'telescope flask wand', studio: 'paintbrush lollipop quill', market: 'lollipop gift apple fan', stadium: 'ball_foot ball_basket trophy', castle: 'sword shield sceptre crystal', library: 'book quill lantern', classroom: 'book quill apple magnifier', farm: 'apple flower broom', forest: 'magnifier compass flower lantern', jungle: 'compass magnifier torch', desert: 'compass telescope fan', night: 'lantern telescope wand', camp: 'lantern guitar torch', fire: 'torch shield hammer', candy: 'lollipop cookie balloon', rainbow: 'balloon wand flower', meadow: 'flower balloon ball_foot', autumn: 'lantern apple broom', town: 'balloon compass guitar', crystal: 'crystal lantern torch', dawn: 'flower telescope staff' };
const SKIES = ['', '', '', 'golden', 'golden', 'pink', 'fresh', 'dusk'];

const list = (v) => (Array.isArray(v) ? v : []);
export function hashOf(text) { let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function dice(seed) { let a = seed >>> 0; const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { next, pick: (l) => l[Math.floor(next() * l.length)], near: (v, by) => Math.round((v + (next() * 2 - 1) * by) * 10) / 10 }; }
/** The same friend every day for a child without a hero. */
export const standInFor = (id) => STAND_INS[hashOf(id) % STAND_INS.length];
/** Which moment of the day the picture shows, and its record. */
export function beatOf(log) {
    const context = log.chroniclerContext; const text = `${log.title || ''} ${log.text || ''}`;
    const known = (key) => {
        const items = list(context?.sections?.[key]?.items); if (!items.length) return '';
        if (key === 'virtues') { const v = items.find((i) => i.virtue); return v ? v.virtue.toLowerCase() : 'respect'; }
        if (key === 'training') return { 'The Torn Map': 'map', 'The Round Table': 'council', 'The Vanishing Hoard': 'hoard' }[items[0].game] || 'map';
        if (key === 'campfire') return items.some((i) => i.ritual) ? 'campfire' : 'oaths';
        return BEATS[key] ? key : '';
    };
    // The teacher may have rewritten the page: the picture follows the words that stand there now.
    if (context?.sections && log.entryMode !== 'manual') { let plan = null; try { plan = diaryPlan(context); } catch { /* an old record */ } for (const key of [plan?.lead, ...list(plan?.weave)]) { const beat = known(typeof key === 'string' ? key : key?.key); if (beat && beat !== 'market') return beat; } }
    return TOLD.find(([, says]) => says.test(text))?.[0] || 'learning';
}

/** The day's English words that can be sculpted: learned words first, then the story itself. */
export function wordThings(log) {
    const s = log.chroniclerContext?.sections || {}; const learned = [...list(log.learnedToday?.words), ...list(s.learning?.items).flatMap((i) => list(i.words)), ...list(s.stories?.items).map((i) => i.word), ...list(s.quiz?.items).map((i) => i.focus)].filter(Boolean).join(' . ');
    const out = new Map(); for (const t of [...thingsIn(learned, { learned: true }), ...thingsIn(`${log.title || ''} . ${log.text || ''} . ${list(log.highlights).join(' . ')} . ${list(log.keywords).join(' . ').replaceAll('_', ' ')}`)]) if (isThing(t.thing) && !out.has(t.thing)) out.set(t.thing, t); return [...out.values()];
}

/** Hero of the Day, then the children of the story, then classmates in a new order each day. The absent stay out of it. */
export function castOf(log, students, count, seed) {
    const all = list(students).filter((s) => s.classId === log.classId && s.enrollmentStatus !== 'inactive'); const text = ` ${log.title || ''} ${log.text || ''} ${list(log.highlights).join(' ')} `.toLowerCase(); const first = (s) => String(s.name || '').trim().split(/\s+/)[0].toLowerCase();
    const away = new Set(list(log.chroniclerContext?.sections?.attendance?.items).flatMap((i) => list(i.missed)).map((n) => String(n).toLowerCase())); const hero = all.find((s) => s.id === log.heroStudentId) || all.find((s) => String(s.name || '').toLowerCase() === String(log.hero || '').toLowerCase());
    const told = (s) => first(s).length > 1 && new RegExp(`(^|[^\\p{L}])${first(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(text); const rest = all.filter((s) => s !== hero && !away.has(String(s.name || '').toLowerCase())).map((s) => ({ s, told: told(s), n: hashOf(`${seed}|${s.id}`) })).sort((a, b) => b.told - a.told || a.n - b.n).map((x) => x.s);
    return [hero, ...rest].filter(Boolean).slice(0, count).map((s) => s.id);
}

/** season and weather for places under the sky */
function outdoors(place, log, month) {
    const sky = String(list(log.chroniclerContext?.sections?.atmosphere?.items)[0]?.observed || '').toLowerCase(); const wet = /rain|drizzle|shower|storm/.test(sky); const white = /snow/.test(sky);
    if (place === 'meadow') { if (white || [12, 1, 2].includes(month)) place = 'snow'; else if ([10, 11].includes(month)) place = 'autumn'; }
    return { place, fx: PLACES[place].inside || ['space', 'sea', 'crystal', 'fire', 'candy'].includes(place) ? '' : place === 'snow' || white ? 'snow' : wet ? 'rain' : place === 'autumn' ? 'leaves' : '' };
}

/**
 * The plan. log: the diary page; students: the class list; league; recent: the plans of the last pages, whose places and
 * camera are not used again if there is a choice; again: how often the teacher asked for another picture of the day.
 */
export function planLivingPage(log, { students = [], league = '', recent = [], again = 0 } = {}) {
    const tone = TONES[league] || TONES.B; const seed = hashOf(`${log.id || ''}|${log.classId}|${log.date}|${again}`); const r = dice(seed); const beatId = beatOf(log); const beat = BEATS[beatId]; const words = wordThings(log); const date = String(log.date || ''); const month = Number(/^\d{4}-/.test(date) ? date.slice(5, 7) : date.slice(3, 5)) || 5;
    const last = list(recent).filter(Boolean); const fresh = (l, was) => { const f = l.filter((x) => !was.has(x)); return r.pick(f.length ? f : l); }; const been = new Set(last.map((p) => p.place)); const one = (n) => Math.round(n * 10) / 10; const some = (a, b) => a + r.next() * (b - a);
    const home = homeOf(words.map((w) => w.thing)); const realm = beatId === 'realmArrival' ? { snow: /peak|ice|snow|frost/i, forest: /forest|wood/i, desert: /desert|sand/i, fire: /volcan|fire|ember/i, crystal: /crystal|cave/i, sea: /sea|ocean/i, meadow: /./ } : null; const realmName = JSON.stringify(list(log.chroniclerContext?.sections?.realmArrival?.items));
    let place = realm ? Object.keys(realm).find((k) => realm[k].test(realmName)) : fresh(beat.place, been); if (!place) place = home || fresh(tone.quiet, been);
    const weather = outdoors(place, log, month); place = weather.place; const world = PLACES[place]; const water = world.air === 'water'; const afloat = water || place === 'space';

    // The camera: which of the three pictures of the place, which corner of it, how close, and held how straight.
    const shot = fresh(['campfire', 'teamwork', 'ceremonies', 'occasions'].includes(beatId) ? SHOTS.filter((s) => s.n >= 0) : SHOTS, new Set(SHOTS.filter((s) => last.some((p) => p.shot === s.id)))); const z = Math.round(some(...shot.z) * 100) / 100; const fx = Math.round(some(8, 92)); let ground; let fy; for (let k = 0; k < 6; k++) { fy = Math.round(some(25, 85)); ground = (GROUND[shot.view] - fy) * z + fy; if (ground > 40 && ground < 76) break; } ground = Math.max(42, Math.min(76, ground));
    const flip = r.next() < 0.5; const roll = shot.roll ? one(some(2.4, shot.roll) * (r.next() < 0.5 ? -1 : 1)) : 0; const floor = 94 - ground - 3; const deep = (v) => ground + 3 + Math.max(0, Math.min(1, v)) * floor; const size = (y) => shot.u * (shot.view === 'c' ? 0.74 + 0.26 * ((y - ground) / (94 - ground)) : 0.6 + 0.4 * ((y - ground) / (94 - ground)));

    const things = []; const cast = []; const used = new Set(); const solid = []; const wideOf = (id, s) => s * TALL * shapeOf(id); const highOf = (s) => s * TALL * 1.5;
    function thing(id, x, y, s, more = {}) { const t = { t: id, x: one(x), y: one(y), s: Math.round(s * 100) / 100, z: one(more.air ? y / 10 - 20 : y), ...more }; used.add(id); things.push(t); solid.push({ x, y, w: wideOf(id, s), h: highOf(s), air: more.air }); return t; }
    const WAY = beat.ring ? ROUND : r.pick(WAYS); const turned = r.next() < 0.5; const across = (u) => 11 + (turned ? 1 - u : u) * 78; const wordOf = (id) => { const w = words.find((x) => x.thing === id)?.word; return w ? { w: w.slice(0, 24) } : {}; };

    // The great thing: the moment's own, or on a learning day the first word itself, grown as big as a hero or bigger.
    const stars = [beat.star].flat().filter((id) => id && isThing(id)); const lead = (stars.length ? fresh(stars, new Set(last.flatMap((p) => list(p.things).filter((t) => t.star).map((t) => t.t)))) : '') || words.find((w) => THINGS[w.thing].where !== 'sky' || (water && THINGS[w.thing].moves === 'swim'))?.thing || r.pick(PLAY[place].split(' '));
    { let s = Math.max(1.02, THINGS[lead].size) * some(0.95, 1.3) * Math.min(1.15, size(deep(WAY.big[1])) + 0.18) * tone.big; const swims = water && THINGS[lead].moves === 'swim'; const x = across(WAY.big[0]); let y = swims ? some(46, 62) : deep(WAY.big[1]); s *= Math.min(1, 40 / wideOf(lead, s), (y - 7) / highOf(s)); const half = wideOf(lead, s) / 2; y = Math.max(y, 6 + highOf(s) * (swims ? 0.5 : 1)); thing(lead, Math.max(half + 1, Math.min(99 - half, x)), y, s, { star: 1, ...wordOf(lead), ...(swims ? { air: 1 } : {}) }); }

    // Something to ride or to climb, if the day has not brought it.
    const count = Math.max(2, Math.min(8, tone.cast + shot.n)); const ids = castOf(log, students, count, seed); const seats = [];
    const words2 = words.filter((w) => w.thing !== lead && SEATS[w.thing] && !(THINGS[w.thing].moves === 'swim' && !water)); const extra = words2.length ? r.pick(words2).thing : !SEATS[lead] || r.next() < 0.35 ? r.pick(PLAY[place].split(' ')) : '';
    if (extra && extra !== lead && ids.length > 2) {
        const inAir = THINGS[extra].where === 'sky'; const x = one(across(Math.abs(WAY.big[0] - 0.5) < 0.2 ? r.pick([0.06, 0.94]) : 1 - WAY.big[0])); let y = inAir ? some(27, 40) : deep(some(0.1, 0.55)); let s = inAir ? some(0.5, 0.78) * Math.min(1.1, shot.u) : Math.max(0.72, Math.min(1.15, THINGS[extra].size * 1.15)) * size(y) * tone.big; s *= Math.min(1, 30 / wideOf(extra, s)); const half = wideOf(extra, s) / 2; if (inAir) y = Math.max(y, 24 + highOf(s) * 0.5);
        thing(extra, Math.max(half + 1, Math.min(99 - half, x)), y, s, { ...(inAir ? { air: 1 } : {}), ...wordOf(extra) });
    }
    for (const t of things) { const seat = SEATS[t.t]; if (!seat) continue; const [how, ...spots] = seat; const w = wideOf(t.t, t.s); const h = highOf(t.s); const top = t.y - h * (t.air ? 0.5 : 1); spots.forEach(([sx, sy], k) => { if (k && r.next() < 0.45) return; let s = t.t === 'balloon' ? t.s * 0.36 : Math.max(0.36, Math.min(size(Math.max(ground, t.y)) * 1.02, t.s * 0.86)); const y = top + sy * h; s = Math.min(s, (y - 3) / (TALL * 1.5)); if (s > 0.3) seats.push({ x: t.x - w / 2 + sx * w, y, s, how, z: t.z + (how === 'in' ? -0.05 : 0.05), on: t }); }); }

    // Who does what. Two or three have a seat; the others take their places and are busy in their own way.
    const taken = seats.sort(() => r.next() - 0.5).slice(0, Math.max(1, Math.min(3, Math.floor(ids.length / 2)))); const heroRides = r.next() < 0.5; const order = ids.map((id, i) => ({ id, i })); const riders = new Map(); { const pool = heroRides ? order : [...order.slice(1), order[0]]; taken.forEach((seat, k) => { if (pool[k]) riders.set(pool[k].id, seat); }); }
    const bag = []; const next = () => { if (!bag.length) { bag.push(...Object.entries(DOINGS).map(([k, w]) => [k, r.next() ** (1 / w)]).sort((a, b) => a[1] - b[1]).map(([k]) => k)); } return bag.pop(); };
    const free = order.filter((o) => !riders.has(o.id)); const hands = words.map((w) => HANDS[w.thing]).filter(Boolean); const spread = Math.floor(r.next() * 7); let lens = 0; let far = 0;
    const act = { stand: beat.act, wave: ['wave'], cheer: ['cheer'], jump: ['cheer', 'hop'], lean: ['tease', 'giggle', 'look'], peep: ['look', 'giggle'], far: ['wave'], lens: ['wave', 'wink', 'giggle'], lie: ['smile', 'sigh'], dance: ['dance', 'spin'], look: ['look', 'wow'], hands: ['giggle'], float: ['wave', 'spin'], fly: ['cheer', 'wave'], ride: ['cheer', 'wave', 'wow'] };
    for (const { id, i } of order) {
        const student = students.find((s) => s.id === id); const seat = riders.get(id); let doing = seat ? 'ride' : next(); const k = free.findIndex((o) => o.id === id); let [u, v] = seat ? [0, 0] : WAY.at(along(k, free.length), k, r.next, Math.max(3, free.length)); u += some(-0.03, 0.03); v += some(-0.06, 0.06);
        if (!seat) {
            if (afloat && r.next() < 0.6) doing = 'float'; else if (!world.inside && WINGS.has(student?.livingHero?.back) && r.next() < 0.5) doing = 'fly';
            if (doing === 'lens' && (lens || i === 0 || shot.u > 1.2)) doing = 'wave'; if (doing === 'far' && (far > 1 || i === 0 || shot.view === 'c' || world.inside)) doing = 'jump'; if (doing === 'lie' && (i === 0 || world.inside)) doing = 'lean'; if (doing === 'hands' && i === 0) doing = 'jump';
        }
        const c = { id, do: doing }; let y = deep(v); let x = across(Math.max(0, Math.min(1, u))); let s = size(y); let lift = 0; let tilt = some(-2.5, 2.5); let up = ''; let face = '';
        if (seat) { ({ x, y, s } = seat); c.z = one(seat.z * 10) / 10; if (r.next() < 0.6) up = r.pick(['L', 'LR', 'LR']); if (up === 'LR') face = 'joy'; tilt = some(-6, 6); }
        else if (doing === 'wave') up = 'L'; else if (doing === 'cheer') { up = 'LR'; face = 'joy'; } else if (doing === 'jump') { lift = some(6, 15) * s; up = r.pick(['LR', 'LR', 'L']); face = r.pick(['joy', 'joy', 'wow']); tilt = some(-13, 13); } else if (doing === 'lean') tilt = some(7, 13) * (r.next() < 0.5 ? -1 : 1);
        else if (doing === 'dance') { up = r.pick(['L', 'LR']); face = 'joy'; tilt = some(5, 11) * (r.next() < 0.5 ? -1 : 1); } else if (doing === 'look') face = r.next() < 0.4 ? 'wow' : ''; else if (doing === 'hands') { up = 'LR'; face = 'joy'; tilt = 180 + some(-14, 14); lift = -7.2 * s; } else if (doing === 'lie') { tilt = (r.next() < 0.5 ? -1 : 1) * some(76, 88); lift = -12 * s; }
        else if (doing === 'far') { far++; y = ground + some(1, 4); s = 0.42 * shot.u; up = 'L'; } else if (doing === 'lens') { lens++; x = r.pick([9, 91]); y = some(118, 126); s = 1.55; tilt = x < 50 ? some(6, 14) : some(-14, -6); up = r.next() < 0.6 ? 'L' : ''; } else if (doing === 'float') { y = some(44, 88); s = shot.u * some(0.62, 0.9); lift = 8; tilt = some(-28, 28); up = r.pick(['L', 'LR', '']); if (up === 'LR') face = 'joy'; } else if (doing === 'fly') { y = some(38, 50); s = shot.u * some(0.55, 0.72); lift = 20; tilt = some(-16, 16); up = r.pick(['LR', 'L']); face = 'joy'; }
        else if (doing === 'peep') { const by = things.find((t) => !t.air && t.y > ground + 4 && wideOf(t.t, t.s) > 13); if (by) { const side = by.x > 50 ? -1 : 1; x = by.x + side * wideOf(by.t, by.s) * 0.42; y = by.y - 1.5; s = Math.min(size(y), by.s); tilt = side * some(5, 11); c.z = by.z - 0.05; } else c.do = 'stand'; }
        const pool = act[c.do] || beat.act; const tools = TOOLS[place].split(' '); const hold = i === 0 && hands[0] && r.next() < 0.8 ? hands[0] : hands[i] && i % 2 ? hands[i] : r.next() < 0.45 ? r.pick(tools) : beat.hold[(i + spread) % beat.hold.length]; const empty = up === 'LR' && r.next() < 0.7;
        Object.assign(c, { x, y, s, ...(seat ? { on: things.indexOf(seat.on) } : {}), mood: beat.mood[(i + spread) % beat.mood.length], act: pool[(i + spread) % pool.length], r: one(tilt), ...(lift ? { lift: one(lift) } : {}), ...(up ? { up, left: Math.round(some(-26, 14)), ...(up === 'LR' ? { right: Math.round(some(-14, 26)) } : {}) } : {}), ...(face ? { face } : {}), head: Math.round(some(-8, 8)), ...(r.next() < 0.5 ? { m: 1 } : {}), ...(hold && !empty ? { hold } : {}), ...(i === 0 ? { hero: 1 } : {}) }); cast.push(c);
    }
    // A child without a hero of their own is played by a stand-in, and no two children by the same one.
    { const played = new Set(); for (const c of cast) { if (students.find((s) => s.id === c.id)?.livingHero) continue; let k = STAND_INS.indexOf(standInFor(c.id)); while (played.has(k) && played.size < STAND_INS.length) k = (k + 1) % STAND_INS.length; if (STAND_INS[k] !== standInFor(c.id)) c.as = STAND_INS[k]; played.add(k); } }
    // Nobody hides a friend's face: those on the ground move apart, sideways.
    const loose = cast.filter((c) => !['ride', 'peep', 'lens'].includes(c.do)); const body = (c) => 7.4 * c.s; for (let k = 0; k < 24; k++) for (const a of loose) { for (const b of cast) { if (a === b) continue; const dy = Math.abs((a.y - (a.lift || 0)) - (b.y - (b.lift || 0))); const need = (body(a) + body(b)) * (b.do === 'lens' ? 1.05 : dy < 12 ? 1 : dy < 26 ? 0.78 : 0.3); const dx = a.x - b.x || 0.1; if (Math.abs(dx) < need) a.x += Math.sign(dx) * (need - Math.abs(dx)) * 0.5; } a.x = Math.max(7, Math.min(93, a.x)); }
    for (const c of loose) for (const t of things) { // and nothing hides a friend
        const face = c.y - (c.lift || 0) - c.s * TALL * 1.05; if (t.air || (c.z ?? c.y) >= t.z || c.do === 'fly' || Math.abs(c.x - t.x) > wideOf(t.t, t.s) * 0.44 || t.y - highOf(t.s) > face) continue;
        const side = c.x < t.x ? -1 : 1; const out = [side, -side].map((d) => t.x + d * (wideOf(t.t, t.s) * 0.5 + 3 * c.s)).find((x) => x > 7 && x < 93 && cast.every((o) => o === c || Math.abs(o.x - x) > 6 * (o.s + c.s) || Math.abs(o.y - c.y) > 34)); if (out) c.x = out; else { c.z = t.z + 0.1; c.y = Math.max(c.y, Math.min(95, t.y + 1.5)); }
    }
    { const edge = 9 + Math.abs(roll) * 0.7; const sky = 3 + Math.abs(roll) * 0.9; for (const c of cast) { if (['lens', 'ride', 'hands', 'lie'].includes(c.do)) continue; c.x = Math.max(edge, Math.min(100 - edge, c.x)); const high = c.y - (c.lift || 0) - c.s * TALL * 1.42; if (high < sky) c.y += sky - high; } } // every head inside the paper
    for (const c of cast) { const eyes = r.pick([things[0], ...cast.filter((o) => o !== c)]) || { x: 50, y: 50 }; const gx = Math.max(-1, Math.min(1, (eyes.x - c.x) / 26)); c.gaze = [one(c.m ? -gx : gx), one(Math.max(-0.7, Math.min(0.6, (eyes.y - c.y) / 40)))]; c.x = one(c.x); c.y = one(c.y); c.s = Math.round(c.s * 100) / 100; c.z ??= one(c.do === 'fly' ? ground - 8 : c.y); solid.push({ x: c.x, y: c.y - (c.lift || 0), w: 15 * c.s, h: c.s * TALL * 1.5 }); }

    // The words of the day find room among them; what does not belong in this place floats in the air as a small dream.
    const room = (w, h, from, to, air) => { let best = null; for (let k = 0; k < 46; k++) { const x = some(w / 2 + 2, 98 - w / 2); const y = some(from, to); let score = 9; for (const o of solid) { const dx = Math.abs(o.x - x) / ((o.w + w) / 2); const top = o.air ? o.y - o.h / 2 : o.y - o.h; const mine = air ? y - h / 2 : y - h; const over = Math.min(top + o.h, mine + h) - Math.max(top, mine); if (over > 0) score = Math.min(score, dx + (over < h * 0.35 ? 0.45 : 0)); } if (!best || score > best.score) best = { x, y, score }; } return best; };
    const put = (id, { dream = false } = {}) => {
        if (!isThing(id) || (used.has(id) && id !== 'star')) return false; const t = THINGS[id]; const air = dream || t.where === 'sky'; const back = t.where === 'back'; const v = t.where === 'front' ? some(0.7, 1) : back ? some(0, 0.2) : some(0.35, 1); let s = (dream ? 0.42 : t.size * some(0.9, 1.25)) * (air ? 0.86 * Math.min(1.1, shot.u) : size(deep(v))) * tone.big; s *= Math.min(1, (back ? 24 : 19) / wideOf(id, s)); const w = wideOf(id, s); const h = highOf(s);
        const spot = air ? room(w, h, 9 + h / 2, Math.max(12 + h / 2, ground - 16), true) : room(w, h, Math.max(deep(v) - 8, ground + 2), Math.min(deep(v) + 8, 95), false); if (spot.score < 0.55) return false; thing(id, spot.x, spot.y, s, { ...wordOf(id), ...(air ? { air: 1 } : {}), ...(dream ? { dream: 1 } : {}) }); return true;
    };
    let n = 0; for (const { thing: id } of words) { if (n >= tone.things) break; if (used.has(id)) continue; const swims = THINGS[id].moves === 'swim' && !water; const flies = water && THINGS[id].where === 'sky' && THINGS[id].moves !== 'swim'; if (put(id, { dream: swims || flies || (THINGS[id].where === 'back' && Boolean(world.inside)) }) || put(id, { dream: true })) n++; }
    for (const id of [...beat.with].sort(() => r.next() - 0.5)) if (n < tone.things && put(id, { dream: isThing(id) && THINGS[id].size > 1.1 && Boolean(world.inside) })) n++;
    for (const id of beat.sky) put(id); for (const id of world.dress.split(' ').sort(() => r.next() - 0.5)) if (n < 3 && put(id)) n++;
    const sky = world.inside || afloat || ['night', 'camp', 'crystal', 'fire'].includes(place) ? '' : r.pick(SKIES);
    return { v: PLAN_VERSION, beat: beatId, place, shot: shot.id, view: shot.view, cam: { z, x: fx, y: fy, ...(roll ? { r: roll } : {}) }, fx: beat.fx || weather.fx, ...(sky ? { sky } : {}), ...(flip ? { flip: 1 } : {}), ...(again ? { again } : {}), cast, things };
}
/** Everything in the picture, the furthest first. */
export const inOrder = (plan) => [...list(plan.things).map((v) => ({ ...v, kind: 'thing' })), ...list(plan.cast).map((v) => ({ ...v, kind: 'hero' }))].sort((a, b) => a.z - b.z);
/** One plain sentence for screen readers. */
export function describePage(plan, nameOf = () => '') {
    const names = list(plan.cast).map((c) => nameOf(c.id)).filter(Boolean); const things = list(plan.things).filter((t) => t.w).map((t) => t.w);
    return `${names.length ? `${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and friends' : ''}` : 'Our heroes'} in the picture of the day${things.length ? `, with ${things.slice(0, 4).join(', ')}` : ''}`;
}
