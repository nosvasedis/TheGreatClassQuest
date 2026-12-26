/**
 * The living words of the diary. Finds the words of a page that mean something in the Quest and
 * says what each one is, so every screen that shows diary text draws them the same way
 * (features/diaryPageText.mjs builds the markup, styles/diary_words.css the look).
 *
 * How it decides: proper names of the app ("The Torn Map") always count. Everyday words that are
 * also Quest words ("focus", "test", "story") count when the day's own evidence says it happened
 * (`log.chroniclerContext`); on pages without evidence (written by hand, or old) only when the
 * sentence around them leaves no doubt. "Focus on the board" and "a test of courage" stay plain.
 *
 * Nothing is stored in the diary: the teacher always edits plain words.
 * Pure: no DOM, no Firestore. Covered by tests/diary-words.test.mjs.
 */
import { VIRTUES } from './questRanksCore.mjs';
import { GUILDS } from './guilds.js';
import { QUEST_MAP_ZONES } from './questMapZones.mjs';
import { countWords } from './diaryStoryPlan.mjs';

const list = (value) => (Array.isArray(value) ? value : []);

// ─── Colours: the app's own, darkened only as far as the paper needs ─────────

const PAPER = [255, 250, 240];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrastOnPaper = (hex) => (light(PAPER) + 0.05) / (light(rgb(hex)) + 0.05);

/** The same hue, dark enough to read on cream paper (4.6 : 1). */
export function inkOnPaper(hex) {
    let c = rgb(hex);
    const toHex = () => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
    while (contrastOnPaper(toHex()) < 4.6) c = c.map((v) => v * 0.95);
    return toHex();
}

/** Every kind of living word: its colour, its small sign, and what its card says when the day has no more to tell. */
export const WORD_KINDS = {
    hero: { color: '#a86b12', icon: 'fa-crown', label: 'Hero of the Day', about: 'The crown goes round, so everyone gets a turn.' },
    starfall: { color: '#4f46e5', icon: 'fa-star', label: 'Starfall', about: 'Bonus stars that fall from the sky.' },
    ceremony: { color: '#a16207', icon: 'fa-trophy', label: 'Ceremony of the Month', about: 'The class celebrates its month.' },
    realm: { color: '#0e7490', icon: 'fa-mountain-sun', label: 'Team Quest', about: 'A realm on our Team Quest road.' },
    rescue: { color: '#7a3fb4', icon: 'fa-hand-holding-heart', label: 'The Great Rescue', about: 'The whole school saves one place together.' },
    portal: { color: '#6d28d9', icon: 'fa-door-open', label: 'The Portal', about: 'The gate at the end of the road.' },
    event: { color: '#a21caf', icon: 'fa-flag', label: 'Special Quest', about: 'A special quest from our calendar.' },
    training: { color: '#0f766e', icon: 'fa-dumbbell', label: 'Training Grounds', about: 'One of our training games.' },
    story: { color: '#7c3aed', icon: 'fa-feather-pointed', label: 'Our class story', about: 'The storybook our class writes together in the Training Grounds.' },
    quiz: { color: '#0369a1', icon: 'fa-circle-question', label: 'Quiz of the Week', about: 'The big quiz about what we learned.' },
    test: { color: '#1d4ed8', icon: 'fa-file-signature', label: 'Test', about: 'Written work in English.' },
    dictation: { color: '#1d4ed8', icon: 'fa-spell-check', label: 'Dictation', about: 'We write the words we know.' },
    bounty: { color: '#c2410c', icon: 'fa-scroll', label: 'Class bounty', about: 'A promise of a prize when we do it together.' },
    boon: { color: '#e11d48', icon: 'fa-heart', label: 'Hero’s Boon', about: 'A gift from one hero to another.' },
    wheel: { color: '#a16207', icon: 'fa-dharmachakra', label: 'Fortune’s Wheel', about: 'Each guild spins for its fate.' },
    artifact: { color: '#0e7490', icon: 'fa-gem', label: 'Mystic Market', about: 'A treasure from the Mystic Market.' },
    familiar: { color: '#4d7c0f', icon: 'fa-paw', label: 'Familiar', about: 'A small friend that grows with its hero.' },
    guild: { color: '#4338ca', icon: 'fa-shield-halved', label: 'Guild', about: 'One of our four guilds.' },
    campfire: { color: '#c2410c', icon: 'fa-fire', label: 'Hero Campfire', about: 'We sit together at the end of the lesson.' },
    ember: { color: '#c2410c', icon: 'fa-fire-flame-curved', label: 'Ember Oaths', about: 'Private promises. Nobody reads them aloud.' },
    dragon: { color: '#0f766e', icon: 'fa-dragon', label: 'The Quiet Dragon', about: 'The dragon sleeps while the class is calm.' },
    seal: { color: '#a86b12', icon: 'fa-stamp', label: 'Hero Seal', about: 'A quiet personal milestone.' },
    cake: { color: '#be185d', icon: 'fa-cake-candles', label: 'A special day', about: 'We celebrate one of us.' },
    homework: { color: '#0f5e57', icon: 'fa-bookmark', label: 'Homework', about: 'For our next lesson.' },
    word: { color: '#1f2f46', icon: 'fa-volume-high', label: 'Word of today', about: 'One of today’s English words.' },
    name: { color: '#1f2f46', icon: '', label: '', about: '' }
};
for (const v of VIRTUES) WORD_KINDS[v.id] = { color: v.color, icon: v.icon, label: v.label, about: 'One of our four virtues.' };
for (const kind of Object.values(WORD_KINDS)) kind.ink = inkOnPaper(kind.color);

// ─── The day's evidence ──────────────────────────────────────────────────────

const formatStars = (n) => String(Math.round((Number(n) || 0) * 4) / 4);
const short = (value, max = 90) => { const t = String(value || '').replace(/\s+/g, ' ').trim(); return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : t; };

/** What the page's own record says happened: { known, early, kinds: { focus: 'Focus: 6 stars today' }, words, hero }. */
export function diaryEvidence(log = {}, { early = false } = {}) {
    const context = log.chroniclerContext;
    // Before v3 a prepared Campfire could stand among the day's facts: such pages are read like handwritten ones.
    const known = Number(context?.version) >= 3;
    const sections = known ? context.sections || {} : {};
    const items = (key) => list(sections[key]?.items);
    const quietNumbers = early || !!context?.early;
    const kinds = {};
    for (const item of items('virtues')) {
        if (item.virtue) {
            const heroes = list(item.heroes);
            const stars = heroes.reduce((sum, h) => sum + (Number(h.stars) || 0), 0);
            kinds[item.virtue.toLowerCase()] = quietNumbers || !stars ? 'We showed it today.' : `${formatStars(stars)} ${stars === 1 ? 'star' : 'stars'} today.`;
        } else if (/Boon/.test(item.moment || '')) kinds.boon = 'A gift was given today.';
        else if (/Quiet Dragon/.test(item.moment || '')) kinds.dragon = 'We kept calm today.';
        else if (/Showdown/.test(item.moment || '')) kinds.training = 'We played in the Showdown Arena today.';
        else if (/Starfall/.test(item.moment || '')) kinds.starfall = 'It came to our class today.';
    }
    for (const item of items('assessments')) kinds[item.kind === 'Dictation' ? 'dictation' : 'test'] = item.title ? `About: ${short(item.title, 60)}` : 'We wrote it today.';
    if (items('homework')[0]) kinds.homework = short(items('homework')[0].text) || 'Set today.';
    if (items('quiz').length) kinds.quiz = 'We played it today.';
    if (items('stories').length) kinds.story = items('stories')[0].word ? `Today’s word: ${short(items('stories')[0].word, 40)}` : 'Our story grew today.';
    if (items('bounties').length) { const b = items('bounties').find((i) => /won/.test(i.status || '')) || items('bounties')[0]; kinds.bounty = `${short(b.title, 60)}${/won/.test(b.status || '') ? ': won today!' : ''}`; }
    if (items('wheel').length) kinds.wheel = 'It turned for our guilds today.';
    if (items('market').length) kinds.artifact = 'A treasure moved in our class today.';
    if (items('campfire').some((i) => i.ritual === 'Hero Campfire')) kinds.campfire = 'We sat around it today.';
    if (items('campfire').some((i) => i.ritual === 'Ember Oaths')) kinds.ember = 'Promises were cared for today.';
    if (items('realmArrival').length) kinds.realm = 'We arrived here today!';
    if (items('heroSeals').length) kinds.seal = 'Pressed today.';
    if (items('ceremonies').length) kinds.ceremony = 'We celebrated today.';
    if (items('occasions').length) kinds.cake = 'We celebrate one of us today.';
    if (items('starfall').length) kinds.starfall = 'It came to our class today.';
    if (items('training').length) kinds.training = `We played ${items('training').map((i) => i.game).filter(Boolean).join(' and ')} today.`;
    if (items('calendar').length) kinds.event = items('calendar').some((i) => /completed/.test(i.status || '')) ? 'Completed today!' : 'It was on today.';
    const words = [...list(log.learnedToday?.words), ...items('learning').flatMap((i) => list(i.words)), ...items('stories').map((i) => i.word)];
    return {
        known, sections, kinds, hero: String(log.hero || '').trim(),
        events: items('calendar').map((i) => i.title).filter(Boolean),
        treasures: items('market').map((i) => i.acquiredToday || i.usedToday).filter(Boolean),
        companions: items('journey').map((i) => i.familiar?.name).filter(Boolean),
        words: [...new Set(words.map((w) => String(w || '').trim()).filter((w) => /^[\p{L}][\p{L}'’ -]{2,28}$/u.test(w)))]
    };
}

// ─── Finding the words ───────────────────────────────────────────────────────

const escapeRe = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]").replace(/\s+/g, '\\s+');
const phrase = (source, flags = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`, flags);
/** The app's proper names keep their capitals in a page; "a torn map" is only paper. */
const named = (...names) => phrase(names.map(escapeRe).join('|'), 'gu');

const EVENTS = ['Vocabulary Vault', 'Grammar Guardians', 'The Unbroken Chain', 'Unbroken Chain', "The Scribe's Sketch", "Scribe's Sketch", 'Five-Sentence Saga', '2x Star Day', 'Double Star Day', 'Reason Bonus Day'];
const FAMILIARS = ['Emberfang', 'Frostpaw', 'Thornback', 'Veilshade', 'Tidefin', 'Stormwing', 'Gemshell', 'Starfoal', 'Cloverhop'];
const TREASURES = ["Fortune's Favor", 'Scroll of the Gilded Star', 'Pennant of Glory', 'Chalice of Unity', 'Guild Standard', 'Time Warp Hourglass', "Pathfinder's Map", "Archivist's Quill", 'Mask of the Protagonist', 'Kindness Locket', 'Compassion Token', 'Crystal of Clarity', 'Elixir of Luck', "Herald's Banner", 'Starfall Catalyst', 'Silver Satchel', 'Aurum Satchel', 'Mystic Market'];

/** before / after = the text around a find; the rule may look at it before it says yes. */
const NOT_A_PAPER = /^\s+(?:of|tube|tubes|drive|pilot|flight|match|if|whether|how|the)\b/i;
const PLAIN_RESPECT = /^\s+(?:for|to)\s+(?:the\s+)?(?:nature|animals?|plants?|environment|planet|earth|rules?|law)\b/i;
const VIRTUE_LEAD = /(?:\bstars?\s+(?:for|in|of)|\bshow(?:s|ed|ing)?|\bwith|\bfull of|\bgreat|\bstrong|\bvirtue of|\breal|\bfor (?:our|their))\s+$/i;
const capital = (m, before) => /^\p{Lu}/u.test(m) && !/(?:^|[.!?…:]["”’')\]]*\s+|["“‘(])$/u.test(before);

const RULES = [
    ['hero', phrase("hero(?:es)? of the day", 'giu')],
    ['starfall', named('Starfall')],
    ['starfall', phrase('stars? (?:fell|fall|falling|rained)|falling stars?|shooting stars?'), (e) => e.kinds.starfall],
    ['ceremony', phrase("ceremony of the month|grand guild ceremony")],
    ['ceremony', phrase('ceremony'), (e) => e.kinds.ceremony],
    ...QUEST_MAP_ZONES.map((zone) => ['realm', phrase(`(?:the )?${escapeRe(zone.label)}`), null, { sub: zone.id, title: `The ${zone.label}` }]),
    ['rescue', phrase('great rescue')], ['rescue', phrase('realm raid')],
    ['portal', named('the Portal', 'The Portal')],
    ['event', phrase(EVENTS.map(escapeRe).join('|'))],
    ['training', named('The Torn Map', 'the Torn Map', 'Torn Map', 'Story Weavers', 'The Round Table', 'the Round Table', 'Round Table', 'The Vanishing Hoard', 'the Vanishing Hoard', 'Vanishing Hoard', 'Showdown Arena', 'Training Grounds'), null, { ownTitle: true }],
    ['story', phrase('(?:our|the) (?:class )?(?:story|storybook)'), (e) => e.kinds.story],
    ['quiz', phrase('quiz of the week')],
    ['quiz', phrase('quiz'), (e) => e.kinds.quiz],
    ['dictation', phrase('dictations?')],
    ['test', phrase('tests?'), (e, before, after) => !NOT_A_PAPER.test(after) && !/(?:\bto|\bto the|\bcan|\bwill|\bwe|\bthey|\bI)\s+$/i.test(before)
        && (e.known ? e.kinds.test : /\b(?:a|an|our|the|this|grammar|vocabulary|spelling|reading|writing|listening|English|unit(?: \d+)?|short|little|big|first|final|next)\s+$/i.test(before))],
    ['bounty', phrase('class bount(?:y|ies)')],
    ['bounty', phrase('bount(?:y|ies)'), (e, before, after) => !/^\s+of\b/i.test(after) && (e.known ? e.kinds.bounty : /\b(?:our|the|a|new)\s+$/i.test(before))],
    ['boon', phrase("hero['’]s boon|teacher boon")],
    ['boon', phrase('boon'), (e) => e.kinds.boon],
    ['wheel', phrase("fortune['’]s wheel|wheel of fortune")],
    ['wheel', phrase('the (?:big |golden )?wheel'), (e) => e.kinds.wheel],
    ['artifact', phrase(TREASURES.map(escapeRe).join('|')), null, { ownTitle: true }],
    ['familiar', named(...FAMILIARS), null, { ownTitle: true }],
    ['familiar', named('Sparkling', 'Familiar', 'Familiars'), (e, before, after, m) => capital(m, before)],
    ...Object.values(GUILDS).map((guild) => ['guild', phrase(escapeRe(guild.name)), null, { sub: guild.id, title: guild.name, ink: inkOnPaper(guild.primary) }]),
    ['campfire', phrase('hero campfire')],
    ['campfire', phrase('camp ?fire'), (e) => e.kinds.campfire],
    ['ember', phrase('ember oaths?')],
    ['ember', phrase('embers?|(?:a |our )?(?:private )?promises?'), (e) => e.kinds.ember],
    ['dragon', phrase('(?:the )?quiet dragon')],
    ['seal', phrase('(?:the )?seal of (?:respect|creativity|teamwork|focus)|hero seals?')],
    ['cake', phrase('birthday|name ?day'), (e, before) => e.kinds.cake || (!e.known && /['’]s\s+$/.test(before))],
    ['teamwork', phrase('teamwork')],
    ['teamwork', phrase('(?:worked|work|working) together|as (?:a|one) team|helped each other|side by side'), (e) => e.kinds.teamwork],
    ['creativity', phrase('creativity')],
    ['creativity', phrase('creative(?:ly)?|imagination|imaginative'), (e) => e.kinds.creativity],
    ['respect', phrase('respect'), (e, before, after, m) => !PLAIN_RESPECT.test(after) && !/\b(?:to|must|should|we|they|I|you)\s+$/.test(before) && (e.known ? e.kinds.respect : capital(m, before) || VIRTUE_LEAD.test(before))],
    ['respect', phrase('respectful(?:ly)?'), (e) => e.kinds.respect],
    ['focus', phrase('focus'), (e, before, after, m) => !/^\s+(?:on|group|groups)\b/i.test(after) && !/\b(?:to|must|should|can|we|they|I|you)\s+$/.test(before) && (e.known ? e.kinds.focus : capital(m, before) || VIRTUE_LEAD.test(before))],
    ['focus', phrase('(?:stayed |kept )?focus(?:ed|ing)'), (e, before, after) => e.kinds.focus && !/^\s+on\b/i.test(after)],
    ['homework', phrase('homework')]
];

/** When a page has more than it can carry, these stay lit first. */
const ORDER = ['hero', 'ceremony', 'realm', 'rescue', 'portal', 'starfall', 'event', 'quiz', 'training', 'campfire', 'ember', 'dragon', 'bounty', 'boon', 'cake', 'seal', 'wheel', 'story', 'dictation', 'test', 'focus', 'creativity', 'teamwork', 'respect', 'guild', 'familiar', 'artifact', 'homework'];
const RANK = Object.fromEntries(ORDER.map((kind, i) => [kind, i]));
/** Names that are also English words are not lit at the start of a sentence, where every word has a capital. */
const WORDY_NAMES = new Set(['angel', 'april', 'art', 'bill', 'daisy', 'dawn', 'faith', 'grace', 'hope', 'iris', 'ivy', 'joy', 'june', 'lily', 'mark', 'may', 'melody', 'olive', 'pat', 'rose', 'ruby', 'sky', 'star', 'sunny', 'violet', 'will']);

function wordForms(word) {
    const w = escapeRe(word);
    if (/\s/.test(word)) return w;
    if (/[^aeiou]y$/i.test(word)) return `${w}|${escapeRe(word.slice(0, -1))}ies`;
    return `${w}(?:s|es)?`;
}

/** Every meaningful find, before the page's limit: [{ start, end, kind, key, title, tip, ink }], in reading order. */
export function findDiaryWords(text, evidence = diaryEvidence(), { names = [] } = {}) {
    const source = String(text || '');
    const finds = [];
    const add = (kind, m, extra = {}) => {
        const base = WORD_KINDS[kind];
        const raw = m[0];
        finds.push({
            start: m.index, end: m.index + raw.length, kind,
            key: kind + (extra.sub ? `:${extra.sub}` : extra.ownTitle ? `:${raw.toLowerCase().replace(/^the\s+/, '')}` : ''),
            title: extra.title || (extra.ownTitle ? raw.replace(/^the\s+/i, 'The ') : base.label),
            tip: evidence.kinds[kind] || base.about,
            ink: extra.ink || base.ink
        });
    };
    const scan = (kind, re, test, extra) => {
        for (const m of source.matchAll(re)) {
            if (!test || test(evidence, source.slice(0, m.index), source.slice(m.index + m[0].length), m[0])) add(kind, m, extra);
        }
    };
    for (const [kind, re, test, extra] of RULES) scan(kind, re, test, extra);
    if (evidence.events.length) scan('event', phrase(evidence.events.map(escapeRe).join('|')), null, { ownTitle: true });
    if (evidence.treasures.length) scan('artifact', phrase(evidence.treasures.map(escapeRe).join('|')), null, { ownTitle: true });
    if (evidence.companions.length) scan('familiar', named(...evidence.companions), (e, before, after, m) => m.length > 2, { ownTitle: true });
    for (const word of evidence.words) scan('word', phrase(wordForms(word)), null, { sub: word.toLowerCase(), title: word });

    // Children, by first or full name. The hero of the page wears gold.
    const heroNames = evidence.hero && evidence.hero !== 'The Class Team' ? [evidence.hero, evidence.hero.split(/\s+/)[0]] : [];
    const everyone = [...new Set([...heroNames, ...names.flatMap((n) => [String(n || '').trim(), String(n || '').trim().split(/\s+/)[0]])])].filter((n) => n.length > 1);
    if (everyone.length) {
        everyone.sort((a, b) => b.length - a.length);
        for (const m of source.matchAll(named(...everyone))) {
            const before = source.slice(0, m.index);
            const isHero = heroNames.includes(m[0]);
            if (!isHero && WORDY_NAMES.has(m[0].toLowerCase()) && !capital(m[0], before)) continue;
            finds.push({ start: m.index, end: m.index + m[0].length, kind: 'name', hero: isHero, key: `name:${m[0].split(/\s+/)[0]}`, title: isHero ? 'Hero of the Day' : '', tip: isHero ? WORD_KINDS.hero.about : '', ink: isHero ? WORD_KINDS.hero.ink : WORD_KINDS.name.ink });
        }
    }

    // One word, one meaning: the longer find wins, then the one that matters more.
    const rank = (f) => RANK[f.kind] ?? 60;
    finds.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || rank(a) - rank(b));
    const clean = [];
    for (const f of finds) {
        const last = clean.at(-1);
        if (last && f.start < last.end) {
            if (f.end - f.start > last.end - last.start) clean[clean.length - 1] = f;
            continue;
        }
        clean.push(f);
    }
    return clean;
}

/** About one lit word in eight, never fewer than four or more than eight. */
export const litLimit = (text) => Math.min(8, Math.max(4, Math.round(countWords(text) / 8)));

/**
 * The words to light: each meaning once, the important ones first, a few English words and
 * names beside them. Returned in reading order.
 */
export function chooseDiaryWords(text, evidence, options = {}) {
    const seen = new Set(options.seen || []);
    const first = findDiaryWords(text, evidence, options).filter((f) => !seen.has(f.key) && seen.add(f.key));
    const limit = options.limit ?? litLimit(text);
    const main = first.filter((f) => RANK[f.kind] !== undefined).sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.start - b.start);
    const words = first.filter((f) => f.kind === 'word');
    const people = first.filter((f) => f.kind === 'name').sort((a, b) => Number(!!b.hero) - Number(!!a.hero) || a.start - b.start);
    // The hero, the moment the page opens with and one of today's words always find a place; the rest share what is left.
    const opening = main.reduce((a, b) => (a && a.start < b.start ? a : b), null);
    const kept = [...people.filter((f) => f.hero), ...(opening ? [opening] : []), ...words.slice(0, 1)].slice(0, limit);
    for (const f of [...main.filter((m) => m !== opening), ...words.slice(1, 3), ...people.filter((p) => !p.hero).slice(0, 2)]) if (kept.length < limit) kept.push(f);
    return kept.sort((a, b) => a.start - b.start);
}

// ─── What the short paragraph left out ───────────────────────────────────────

const SECTION_KIND = { starfall: 'starfall', training: 'training', wheel: 'wheel', bounties: 'bounty', market: 'artifact', realmArrival: 'realm', heroSeals: 'seal', ceremonies: 'ceremony', occasions: 'cake', campfire: 'campfire', calendar: 'event', quiz: 'quiz', stories: 'story' };
const SAID = { starfall: 'Starfall', wheel: 'Fortune’s Wheel', market: 'Mystic Market', heroSeals: 'A Hero Seal', ceremonies: 'Ceremony of the Month', quiz: 'Quiz of the Week', stories: 'Our story grew' };
const LEARNED_SOURCE = { quiz: 'quiz', stories: 'story', calendar: 'quest' };

/** Real moments of the day the paragraph did not name: [{ kind, label }]. Nothing true gets lost, nothing gets longer. */
export function alsoToday(log, evidence = diaryEvidence(log)) {
    if (!evidence.known || log?.entryMode === 'manual') return [];
    const told = new Set(findDiaryWords(`${log.title || ''}. ${log.text || ''}`, evidence).map((f) => f.kind));
    const learned = new Set(list(log.learnedToday?.items).map((i) => i?.source));
    return Object.entries(SECTION_KIND).flatMap(([key, kind]) => {
        const items = list(evidence.sections[key]?.items);
        if (!items.length || told.has(kind) || learned.has(LEARNED_SOURCE[key])) return [];
        const first = items[0];
        if (key === 'campfire') return items.some((i) => i.ritual === 'Hero Campfire') ? [{ kind, label: 'Hero Campfire' }] : told.has('ember') ? [] : [{ kind: 'ember', label: 'Ember Oaths' }];
        const label = key === 'training' ? first.game : key === 'bounties' ? `Bounty: ${first.title}` : key === 'realmArrival' ? `The ${String(first.realm).replace(/^the /i, '')}`
            : key === 'occasions' ? `${first.hero}’s ${first.kind}` : key === 'calendar' ? first.title : SAID[key];
        return label ? [{ kind, label: short(label, 40) }] : [];
    }).slice(0, 5);
}
