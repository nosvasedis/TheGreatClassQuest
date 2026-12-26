// /ui/wallpaperWonderCards.js — Projector Mode (The Director): cards drawn from the Wonder Library
// (features/wonderLibrary), the checked, league-matched bank of facts, words, puzzles, myths,
// books and the real "on this day" calendar. The library loads only when one of these cards is
// first shown. Every plan gets these cards; on Elite, the daily AI cards still come first and the
// library fills in whenever the AI has nothing for today.

export const WONDER_CARD_TYPES = Object.freeze([
    'world_record', 'this_day_history', 'on_this_day_science', 'word_of_the_day', 'fun_english_phrase',
    'mythology_moment', 'book_recommendation', 'emoji_riddle', 'study_tip', 'thought_experiment',
    'historical_figure_spotlight', 'creative_prompt', 'eco_hero_tip', 'healthy_habit', 'language_origin',
    'science_demo'
]);

/** The AI cards, and the library shelf each one falls back on. */
export const WONDER_FOR_AI_CARD = Object.freeze({
    ai_fact_science: 'fact_science',
    ai_fact_history: 'fact_history',
    ai_fact_nature: 'fact_nature',
    ai_fact_geography: 'fact_geography',
    ai_fact_math: 'fact_math',
    ai_did_you_know: 'did_you_know',
    ai_joke: 'joke',
    ai_riddle: 'riddle',
    ai_brain_teaser: 'brain_teaser',
    ai_word: 'word',
    ai_idiom: 'idiom',
    ai_tongue_twister: 'tongue_twister'
});

const KIND_FOR_CARD = {
    world_record: 'world_record',
    word_of_the_day: 'word',
    fun_english_phrase: 'idiom',
    mythology_moment: 'myth',
    book_recommendation: 'book',
    emoji_riddle: 'emoji_riddle',
    study_tip: 'study_tip',
    thought_experiment: 'thought_experiment',
    historical_figure_spotlight: 'figure',
    creative_prompt: 'creative_prompt',
    eco_hero_tip: 'eco_tip',
    healthy_habit: 'healthy_habit',
    language_origin: 'language_origin',
    science_demo: 'science_demo',
    ...WONDER_FOR_AI_CARD
};

const RECENT_MAX = 40;
let libraryPromise = null;
const loadLibrary = () => (libraryPromise ||= import('../features/wonderLibrary/index.mjs'));

function esc(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function readRecent(kind) {
    try { return JSON.parse(localStorage.getItem(`gcq_wonder_recent_${kind}`) || '[]'); } catch (_) { return []; }
}
function remember(kind, id) {
    try {
        const list = [id, ...readRecent(kind).filter((x) => x !== id)].slice(0, RECENT_MAX);
        localStorage.setItem(`gcq_wonder_recent_${kind}`, JSON.stringify(list));
    } catch (_) { /* private mode: repeats are fine */ }
}

const answerBlock = (answer, label = 'Answer') => `<div class="wallpaper-card-answer-blur sc-reveal"><small>${label}</small><p class="sc-answer${String(answer).length > 60 ? ' sc-answer--sm' : ''}">${esc(answer)}</p></div>`;
const quote = (text) => `<p class="sc-quote${String(text).length > 170 ? ' sc-quote--sm' : ''}">${esc(text)}</p>`;
const word = (text) => `<p class="sc-big${String(text).length > 22 ? '' : ' sc-big--word'}">${esc(text)}</p>`;

const FACT_TITLES = {
    fact_science: 'Science wonder',
    fact_history: 'History wonder',
    fact_nature: 'Nature wonder',
    fact_geography: 'Around the world',
    fact_math: 'Number wonder',
    did_you_know: 'Did you know?',
    world_record: 'World record'
};

/** What each kind says: its title, its words and, for a question, the answer that waits a while. */
function renderKind(kind, item) {
    const card = (title, html, extra = {}) => ({ sigil: item.icon, title, html, ...extra });
    const withAnswer = { timedBlurAnswer: true };
    switch (kind) {
        case 'word': return card('Word of the day', `${word(item.word)}<p class="sc-sub">${esc(item.meaning)}</p><p class="sc-quote sc-quote--sm">“${esc(item.example)}”</p>`);
        case 'idiom': return card('Phrase of the day', `${word(item.phrase)}<p class="sc-quote sc-quote--sm">“${esc(item.example)}”</p>${answerBlock(item.meaning, 'It means')}`, { sigil: '💬', ...withAnswer });
        case 'tongue_twister': return card('Tongue twister', `<p class="sc-big">${esc(item.text)}</p><p class="sc-sub">Three times, faster and faster!</p>`, { sigil: '👅' });
        case 'language_origin': return card('Where words come from', `${word(item.word)}<p class="sc-text">${esc(item.story)}</p>`);
        case 'riddle': return card('Riddle me this', `${quote(item.question)}${answerBlock(item.answer)}`, withAnswer);
        case 'brain_teaser': return card('Brain teaser', `${quote(item.question)}${answerBlock(item.answer)}`, withAnswer);
        case 'emoji_riddle': return card('Picture riddle', `<p class="sc-emoji-line sc-emoji-line--big" data-glyphs>${esc(item.puzzle)}</p><p class="sc-sub">What is it?</p>${answerBlock(item.answer)}`, { sigil: '🕵️', ...withAnswer });
        case 'joke': return card('A joke for the road', `${quote(item.question)}${answerBlock(item.answer, 'And the answer is…')}`, { sigil: '🤣', ...withAnswer });
        case 'thought_experiment': return card('Think about it', `${quote(item.question)}<p class="sc-sub">Talk to your partner for one minute.</p>`);
        case 'myth': return card('Greek myth', `<p class="sc-big">${esc(item.title)}</p><p class="sc-text">${esc(item.story)}</p>`);
        case 'figure': return card('A hero of history', `<p class="sc-big">${esc(item.name)}</p><p class="sc-sub">${esc(item.years)}</p><p class="sc-text">${esc(item.text)}</p>`);
        case 'book': return card('A book to read', `<p class="sc-big">${esc(item.title)}</p><p class="sc-sub">by ${esc(item.author)}</p><p class="sc-text">${esc(item.why)}</p>`);
        case 'study_tip': return card('Study tip', quote(item.text));
        case 'healthy_habit': return card('Healthy habit', quote(item.text));
        case 'eco_tip': return card('Eco hero tip', quote(item.text));
        case 'creative_prompt': return card('Imagine this', quote(item.text));
        case 'science_demo': return card('Try it in class', `<p class="sc-big sc-big--sm">${esc(item.title)}</p><p class="sc-text">${esc(item.how)}</p>${answerBlock(item.why, 'Why does it happen?')}`, withAnswer);
        default: return card(FACT_TITLES[kind] || FACT_TITLES.did_you_know, quote(item.text));
    }
}

function onThisDayCard(lib, side, band, itemId = '') {
    const events = lib.onThisDay(new Date(), { side, band });
    if (!events.length) return null;
    const recent = readRecent(`otd_${side}`);
    const event = events.find((e) => itemId && e.id === itemId) || events.find((e) => !recent.includes(e.id)) || events[0];
    remember(`otd_${side}`, event.id);
    return {
        sigil: event.icon,
        title: side === 'science' ? 'On this day in science' : 'On this day',
        html: `<p class="sc-big">${event.worldDay ? 'Today' : esc(event.year)}</p>${quote(event.text)}`
    };
}

/**
 * The card for a Wonder Library type (or an AI card type's library fallback), or null when the
 * library has nothing for it today (the projector then picks another card).
 * `itemId` asks for one item in particular: the wonder a teacher sends over from Home.
 */
export async function hydrateWonderCard(type, questLevel, itemId = '') {
    let lib;
    try { lib = await loadLibrary(); } catch (error) { console.warn('Wonder Library failed to load:', error); return null; }
    const band = lib.wonderBand(questLevel);
    if (type === 'this_day_history') return onThisDayCard(lib, 'history', band, itemId);
    if (type === 'on_this_day_science') return onThisDayCard(lib, 'science', band, itemId);
    const kind = KIND_FOR_CARD[type];
    if (!kind) return null;
    const item = (itemId && lib.wonderById(kind, itemId)) || lib.pickWonder(kind, band, { recent: readRecent(kind) });
    if (!item) return null;
    remember(kind, item.id);
    return renderKind(kind, item);
}
