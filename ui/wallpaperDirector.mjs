// ui/wallpaperDirector.mjs: Projector Mode (The Director). How the next card is chosen, as pure rules:
//   what fits this moment of the lesson comes more often, a celebration of today comes first,
//   two cards of one family never follow each other while another family has something to say,
//   and nothing comes back before the room has had time to forget it.
// ui/wallpaper.js gathers the cards that could be shown and asks here for their order.

const MIN = 60000;

const minutesOf = (hhmm) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};

/** Where the class is in its lesson: 'before', 'opening', 'main', 'winddown' (the last fifth), 'after' or 'free'. */
export function lessonPhase(cls, now = new Date()) {
    const start = minutesOf(cls?.timeStart);
    if (!Number.isFinite(start)) return cls ? 'main' : 'free';
    const at = now.getHours() * 60 + now.getMinutes();
    const end = Number.isFinite(minutesOf(cls.timeEnd)) ? minutesOf(cls.timeEnd) : start + 90;
    if (at < start) return 'before';
    if (at >= end) return 'after';
    if (at < start + 15) return 'opening';
    return at >= end - Math.max(8, (end - start) / 5) ? 'winddown' : 'main';
}

/** How much each family belongs to a moment. 1 is usual. */
const MOMENTS = {
    before: { heroes: 1.5, sky: 1.4, time: 1.3, puzzles: 1.2, realm: 1.1 },
    opening: { heroes: 1.4, time: 1.4, words: 1.3, heart: 1.2, quest: 1.2, realm: 0.7 },
    main: { words: 1.7, puzzles: 1.4, wonders: 1.2, quest: 1.1, realm: 0.6, sky: 0.7 },
    winddown: { heroes: 1.6, quest: 1.6, heart: 1.5, time: 1.2, words: 0.9, realm: 0.8 },
    after: { quest: 1.4, realm: 1.3, sky: 1.2, words: 0.7 },
    free: { realm: 1.4, wonders: 1.3, sky: 1.2 }
};

/** Today's own events: they come before anything else, then wait their turn like the rest. */
const TODAY = new Set(['bday', 'name', 'special_day', 'class_test_luck', 'starfall_waiting', 'post_holiday_welcome', 'class_teams_today']);

const baseOf = (type) => String(type).split(':')[0];

/** How long a card rests before it may come back. */
export function restOf(type) {
    const base = baseOf(type);
    if (base.startsWith('ai_') || base === 'motivation_poster') return 10 * MIN;
    if (['tg_last_win', 'recent_award', 'log'].includes(base) || base.includes('bounty')) return 20 * MIN;
    return 15 * MIN;
}

/**
 * The order to try the cards in. `types` may name a card more than once: that is a card that matters more.
 * `history` is [{ id, time }], oldest first; `familyOf` gives a card's family.
 */
export function orderDeck(types, { history = [], now = Date.now(), phase = 'main', familyOf = () => 'realm', random = Math.random } = {}) {
    const times = new Map();
    types.forEach((type) => times.set(type, (times.get(type) || 0) + 1));
    const crowd = new Map();
    times.forEach((n, type) => crowd.set(familyOf(type), (crowd.get(familyOf(type)) || 0) + 1));
    const seen = new Map(history.map(({ id, time }) => [id, time]));
    const last = history.slice(-4).reverse();
    const moment = MOMENTS[phase] || {};

    const fresh = [];
    const resting = [];
    times.forEach((n, type) => {
        const at = seen.get(type);
        if (at !== undefined && now - at < restOf(type)) { resting.push([at, type]); return; }
        const family = familyOf(type);
        // A family with sixty cards must not drown one with six.
        let weight = (n * (moment[family] || 1)) / Math.sqrt(crowd.get(family));
        if (last[0] && familyOf(last[0].id) === family) weight *= 0.02;
        else if (last[1] && familyOf(last[1].id) === family) weight *= 0.35;
        if (last.some(({ id }) => baseOf(id) === baseOf(type))) weight *= 0.1;
        if (at !== undefined) weight *= 0.6;
        else if (TODAY.has(baseOf(type))) weight *= 14;
        fresh.push([random() ** (1 / weight), type]);
    });
    fresh.sort((a, b) => b[0] - a[0]);
    resting.sort((a, b) => a[0] - b[0]);
    return [...fresh, ...resting].map(([, type]) => type);
}
