// The score of the Hero of the Day show: what happens when, for eyes and ears together. Pure.
//
// One night on the hill: every child present is a lantern. The crown looks for a head, the lanterns
// go dark, and the sun rises for the hero. Three ways to keep a class waiting (ACTS), each different
// every time. The hero is already chosen and saved before a plan is made; a plan only tells the story.
//
// All times are seconds. `suspense` starts at 0; the opening before it (RISE) can take as long as it needs.

/** One bar of the music (tools/dawn-music/score.py). The suspense is always a whole number of bars. */
export const BAR = 2.2;
export const RISE = 2.6;
/** The held breath in the dark. The crown falls during its last part and lands on the first beat of the sunrise. */
export const HUSH = 2;
export const DROP = 0.9;
/** After the crown lands. */
export const FINALE = { fly: 0.45, settle: 1.35, name: 1.5, story: 2.9, button: 3.6, end: 18 };
/** The calm version, for people who do not want things to move: light instead of flight. */
export const CALM = { rise: 0.8, suspense: 3.3, hush: 1.2 };

export const ACTS = ['flight', 'carousel', 'ray'];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function shuffled(list, random) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}
const pick = (list, random) => list[Math.floor(random() * list.length)];

/** Never the same act twice in a row. The ray needs two faces to choose between, a ring at least four. */
export function chooseAct(count, previous, random = Math.random) {
    if (count < 2) return 'flight';
    const open = ACTS.filter((act) => act !== previous && (act !== 'carousel' || count > 3));
    return pick(open, random);
}

/** A list of `length` stops, never the same one twice running. */
function wander(ids, length, random, avoid = null) {
    const stops = [];
    let last = avoid;
    let bag = [];
    while (stops.length < length) {
        if (!bag.length) bag = shuffled(ids, random);
        const at = bag.findIndex((id) => id !== last);
        last = bag.splice(at < 0 ? 0 : at, 1)[0];
        stops.push(last);
    }
    return stops;
}

/**
 * The stops of the crown (flight) and of the light (ray): { id, at, stay, near }. `near` is a near miss: it
 * slows down, leans in, and goes on. Near misses are drawn from every child, the hero too, so that being
 * passed over never means anything. The very last stops are among a few finalists, and one is the hero.
 */
function buildStops({ ids, heroId, bars, act, random }) {
    const end = bars * BAR;
    const lastBar = end - BAR;
    const stops = [];
    const quick = act === 'ray' ? 0.42 : 0.5;
    // The first near miss lands on a downbeat, the second one bar later: the music leans in with it.
    const nearAt = bars > 3 ? [BAR * 1.0, BAR * 2.25] : [BAR * 0.9, BAR * 1.62];
    const NEAR = 0.86;
    let t = 0.12;
    let last = null;
    for (const near of [...nearAt, null]) {
        const until = near ?? lastBar;
        const count = Math.max(0, Math.round((until - t) / quick));
        const step = count ? (until - t) / count : 0;
        for (const id of wander(ids, count, random, last)) { stops.push({ id, at: t, stay: 0.06, near: false }); t += step; last = id; }
        if (near === null) break;
        const target = pick(ids.length > 1 ? ids.filter((id) => id !== last) : ids, random);
        stops.push({ id: target, at: near, stay: NEAR - 0.3, near: true });
        last = target;
        t = near + NEAR;
    }
    // The last bar: faster and faster between the finalists.
    const others = shuffled(ids.filter((id) => id !== heroId), random);
    const finalists = shuffled([heroId, ...others.slice(0, act === 'ray' ? 1 : 2)], random);
    const beats = [0, 0.42, 0.8, 1.13, 1.42, 1.67, 1.9];
    const start = finalists.length > 1 && finalists[0] === last ? 1 : 0;
    beats.forEach((b, i) => stops.push({ id: finalists[(i + start) % finalists.length], at: lastBar + b, stay: 0.05, near: false, final: true }));
    return { stops, finalists };
}

/**
 * How the ring of lanterns turns, counted in lanterns that have passed the front. It runs down, seems to stop
 * on somebody, creeps on by one, and is caught by the dark exactly between two neighbours; the hero is one of them.
 */
function buildTurn({ ring, heroId, bars, from, random }) {
    const n = ring.length;
    const end = bars * BAR;
    const slot = ring.indexOf(heroId);
    const before = random() < 0.5;
    // Comes to rest half a step past lantern `rest`; the hero is `rest` or the one after it.
    const rest = (before ? slot : slot - 1 + n) % n;
    const laps = n <= 4 ? 3 : n <= 9 ? 2 : 1;
    const base = Math.ceil(from / n) * n + laps * n + rest;
    // [time, position]: eased between, still at the pauses.
    const keys = [[end - 2.35, base - 1], [end - 1.95, base - 1], [end - 1.25, base], [end - 0.85, base], [end, base + 0.5]];
    return { from, keys, finalists: [ring[rest], ring[(rest + 1) % n]] };
}

export function turnAt(turn, t) {
    const [[t0, p0]] = turn.keys;
    if (t <= t0) {
        const k = clamp(t / t0);
        // A quick start that runs down like a music box.
        return lerp(turn.from, p0, 1 - (1 - k ** 1.35) ** 2.3);
    }
    for (let i = 1; i < turn.keys.length; i += 1) {
        const [ta, pa] = turn.keys[i - 1];
        const [tb, pb] = turn.keys[i];
        if (t <= tb) return lerp(pa, pb, i === turn.keys.length - 1 ? clamp((t - ta) / (tb - ta)) ** 1.6 : smooth((t - ta) / (tb - ta)));
    }
    return turn.keys.at(-1)[1];
}

/** The seconds at which a lantern passes the front, for the ticks. Too many at first to hear one by one: thinned. */
function turnTicks(turn, end) {
    const ticks = [];
    let lastAt = -1;
    let passed = Math.floor(turnAt(turn, 0) + 0.5);
    for (let t = 0; t <= end; t += 0.01) {
        const now = Math.floor(turnAt(turn, t) + 0.5);
        if (now === passed) continue;
        passed = now;
        if (t - lastAt < 0.09) continue;
        ticks.push(Number(t.toFixed(2)));
        lastAt = t;
    }
    return ticks;
}

/**
 * order: how the lanterns hang (the ring keeps this order); from: how far the ring has already turned.
 * @param {{ ids: string[], heroId: string, act?: string, previous?: string, long?: boolean, calm?: boolean,
 *   order?: string[], from?: number, random?: () => number }} options
 */
export function buildShowPlan({ ids, heroId, act = null, previous = null, long = null, calm = false, order = null, from = 0, random = Math.random }) {
    order ||= shuffled(ids, random);
    if (calm) {
        const steps = Math.min(5, Math.max(2, ids.length));
        const lights = wander(ids, steps, random).map((id, i) => ({ id, at: (CALM.suspense / steps) * i, stay: CALM.suspense / steps, near: false }));
        return { act: 'calm', calm: true, order, heroId, cells: [], stops: lights, finalists: [], darkAt: CALM.suspense, crownAt: CALM.suspense + CALM.hush, sounds: [] };
    }
    const chosen = ids.length < 2 ? 'flight' : ACTS.includes(act) ? act : chooseAct(ids.length, previous, random);
    const cells = (long ?? random() < 0.5) ? ['1', '1b', '2', '3'] : ['1', '2', '3'];
    const end = cells.length * BAR;
    const plan = { act: chosen, calm: false, order, heroId, cells, darkAt: end, crownAt: end + HUSH, stops: [], turn: null, finalists: [], sounds: [] };
    if (chosen === 'carousel') {
        plan.turn = buildTurn({ ring: order, heroId, bars: cells.length, from, random });
        plan.finalists = plan.turn.finalists;
        plan.sounds = turnTicks(plan.turn, end).map((at, i, all) => ({ name: 'tick', at, rate: 1, level: 0.35 + 0.65 * (i / all.length) }));
        plan.sounds.push({ name: 'hover', at: plan.turn.keys[0][0] - 0.1, rate: 1, level: 1 });
    } else {
        const { stops, finalists } = buildStops({ ids, heroId, bars: cells.length, act: chosen, random });
        plan.stops = stops;
        plan.finalists = finalists;
        const steps = [1, 9 / 8, 5 / 4, 3 / 2, 27 / 16, 2];
        stops.forEach((stop, i) => {
            if (stop.near) plan.sounds.push({ name: 'hover', at: stop.at - 0.08, rate: 1, level: 1 }, { name: 'away', at: stop.at + stop.stay + 0.12, rate: 1, level: 1 });
            else if (stop.final) plan.sounds.push({ name: 'light', at: stop.at, rate: steps[Math.min(5, i % 7)], level: 0.8 });
            else plan.sounds.push({ name: 'pass', at: stop.at - 0.12, rate: 0.92 + random() * 0.2, level: 0.8 });
        });
    }
    plan.sounds.sort((a, b) => a.at - b.at);
    return plan;
}

/** Who the light rests on at time t, and how far it is on its way to the next: { from, to, k, near }. */
export function stopAt(stops, t) {
    if (!stops.length) return null;
    let i = 0;
    while (i < stops.length - 1 && stops[i + 1].at <= t) i += 1;
    const here = stops[i];
    const next = stops[i + 1];
    if (t < here.at || !next) return { from: here.id, to: here.id, k: 0, near: here.near ? 1 : 0, inside: t - here.at };
    const leave = Math.min(here.at + here.stay, next.at - 0.04);
    const k = smooth((t - leave) / (next.at - leave));
    return { from: here.id, to: next.id, k, near: here.near ? 1 - k : 0, inside: t - here.at };
}
