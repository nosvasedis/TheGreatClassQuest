// Which little wonder Home offers for a class: a riddle, a joke, a word, a fact, a myth or what
// happened on this day, from the hand-checked Wonder Library the projector uses, at the class's level.
// The same day, class and turn always give the same one, so a live refresh never changes the page.
// Pure; the library is passed in, because it loads only when Home needs it (features/homeCards.js).

const KINDS = {
    e: ['riddle', 'word', 'did_you_know', 'riddle', 'myth', 'word'],
    j: ['riddle', 'joke', 'word', 'did_you_know', 'tongue_twister', 'myth'],
    m: ['riddle', 'did_you_know', 'joke', 'idiom', 'brain_teaser', 'myth', 'tongue_twister', 'thought_experiment'],
    u: ['brain_teaser', 'did_you_know', 'idiom', 'thought_experiment', 'joke', 'myth', 'riddle', 'tongue_twister']
};

/** Each kind as { name, say, more, answer, ask }: `say` is the big line, `answer` stays hidden until asked for. */
const SHAPES = {
    riddle: (w) => ({ name: 'A riddle', say: w.question, answer: w.answer, ask: 'Show the answer' }),
    joke: (w) => ({ name: 'A joke', say: w.question, answer: w.answer, ask: 'And then?' }),
    brain_teaser: (w) => ({ name: 'A brain teaser', say: w.question, answer: w.answer, ask: 'Show the answer' }),
    word: (w) => ({ name: 'A word to guess', say: w.word, more: 'What does it mean?', answer: `${w.meaning}. “${w.example}”`, ask: 'Show the meaning', short: true }),
    idiom: (w) => ({ name: 'A strange saying', say: `“${w.phrase}”`, more: 'What could it mean?', answer: `${w.meaning}. “${w.example}”`, ask: 'Show the meaning' }),
    tongue_twister: (w) => ({ name: 'A tongue twister', say: w.text, more: 'Three times, a little faster each time!' }),
    did_you_know: (w) => ({ name: 'Did you know?', say: w.text }),
    myth: (w) => ({ name: w.title, say: w.story }),
    thought_experiment: (w) => ({ name: 'Imagine…', say: w.question }),
    today: (w) => ({ name: w.worldDay ? 'Today in the world' : `On this day in ${w.year}`, say: w.text })
};

/** The projector's card for each kind (ui/wallpaperWonderCards.js), so the class can see the very same wonder on the wall. */
const ON_THE_WALL = {
    riddle: 'ai_riddle', joke: 'ai_joke', brain_teaser: 'ai_brain_teaser', word: 'ai_word', idiom: 'ai_idiom', tongue_twister: 'ai_tongue_twister',
    did_you_know: 'ai_did_you_know', myth: 'mythology_moment', thought_experiment: 'thought_experiment'
};

/** A steady number from 0 to 1 for a text. */
function dice(text) {
    let h = 2166136261;
    for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Everything one wonder needs to be shown. `turn` counts the presses on "Another one". */
export function wonderOf(library, { league = '', classId = '', date = new Date(), turn = 0 } = {}) {
    const band = library.wonderBand(league);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}|${classId}`;
    const history = library.onThisDay(date, { side: 'history', band });
    const today = [...history, ...library.onThisDay(date, { side: 'science', band })];
    if (turn < today.length) return { id: today[turn].id, wall: `${turn < history.length ? 'this_day_history' : 'on_this_day_science'}:${today[turn].id}`, ...SHAPES.today(today[turn]) };
    const kinds = KINDS[band];
    const start = Math.floor(dice(key) * kinds.length);
    const recent = [];
    let found = null;
    for (let i = today.length; i <= turn; i += 1) {
        const kind = kinds[(start + i) % kinds.length];
        const item = library.pickWonder(kind, band, { recent, rng: () => dice(`${key}|${i}`) });
        if (!item) continue;
        recent.push(item.id);
        found = { id: item.id, wall: `${ON_THE_WALL[kind]}:${item.id}`, ...SHAPES[kind](item) };
    }
    return found;
}
