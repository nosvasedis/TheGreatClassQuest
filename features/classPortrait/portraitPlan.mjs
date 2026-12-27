// features/classPortrait/portraitPlan.mjs: who stands where in the class portrait, and how. Pure.
// Everything is in the picture's own units (SHAPES): the window and the saved photo are drawn from the same plan.
import { dressed } from '../../functions/livingHero/classClothes.mjs';
import { BACKS, KINDS } from '../../functions/livingHero/catalogue.mjs';

/** `foot`: how far above the lower edge the front row stands, clear of the name ribbon. */
export const SHAPES = Object.freeze({
    wide: { name: 'Wide', use: 'Screens and websites', w: 1600, h: 900, foot: 138, top: 0.2 },
    square: { name: 'Square', use: 'Social media', w: 1200, h: 1200, foot: 168, top: 0.25 },
    tall: { name: 'Poster', use: 'Prints on A4', w: 1000, h: 1414, foot: 176, top: 0.3 }
});
export const MOODS = Object.freeze({ classic: { name: 'Classic' }, brave: { name: 'Heroic' }, cheer: { name: 'Hooray!' } });

/** Shares of a hero's paper: how wide one stands, how tall one is, and where the feet are. */
const WIDE = 0.36; const TALL = 0.74; export const FEET = 0.94;
/** A framed portrait on its stand: the widest a frame may be (beside heroes, and among portraits only), and how far its middle is above the feet (where the heroes' faces are). */
export const FRAME = Object.freeze({ wide: 0.42, alone: 0.5, up: 0.46 });
/** Each row behind is a little smaller and stands this much higher. */
const BEHIND = 0.95; const STEP = 0.385;
/** A grown-up beside the children; they take one place in the middle of the last row. */
const GROWN = 1.34;
const MOST_ROWS = 5;

export function seeded(seed) { let s = (Number(seed) || 1) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffled = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Has great wings open: it may fly, and on the ground it needs room at its sides. */
export function winged(hero) { const h = dressed(hero); const back = h.back && BACKS[h.back]?.flaps; const born = KINDS[h.kind]?.wings && (h.wings || KINDS[h.kind].wings) !== 'none'; return Boolean(back || born); }

/** The best rows for so many heroes: [front … back] and the size of one hero's paper. */
export function rowsFor(many, teacher, { w, h, foot, top }) {
    let best = null; const wide = w * 0.93; const high = h - foot - h * top;
    const weigh = (rows) => {
        const n = rows.length; let paper = Math.min(h * 0.6, w * 0.56);
        const slots = rows.map((k, r) => k + (teacher && r === n - 1 ? 1 : 0)); const apart = slots.some((k, r) => r && (k + slots[r - 1]) % 2 === 0) ? 0.5 : 0; paper = Math.min(paper, wide / ((Math.max(...slots) + apart) * WIDE));
        let up = 0; for (let r = 1; r < n; r++) up += STEP * BEHIND ** r; paper = Math.min(paper, high / (up + TALL * (teacher ? GROWN : 1) * BEHIND ** (n - 1)));
        // All rows share one distance, so when odd and even take turns (or a row moves half a place) every face looks out between two in front. The teacher belongs in the very middle.
        let miss = 0; for (let r = 1; r < n; r++) { if ((slots[r] + slots[r - 1]) % 2 === 0) miss += 0.05; miss += Math.max(0, Math.abs(slots[r] - slots[r - 1]) - 1) * 0.03; if (slots[r] < slots[r - 1]) miss += 0.02; }
        if (teacher && rows[n - 1] % 2) miss += 0.05; if (n === 1 && slots[0] > 6) miss += 0.15;
        const score = paper * (1 - miss); if (!best || score > best.score + 1e-6) best = { score, rows: [...rows], paper };
    };
    const build = (rows, left, n) => { if (n === 1) { if (left >= 0 && (left || teacher || !rows.length)) weigh([...rows, left]); return; } const mean = left / n; for (let k = Math.max(1, Math.floor(mean - 2)); k <= Math.min(left, Math.ceil(mean + 2)); k++) build([...rows, k], left - k, n - 1); };
    for (let n = 1; n <= Math.min(MOST_ROWS, Math.max(1, many)); n++) build([], many, n);
    return best;
}

/**
 * The whole group. heroes: [{ id, winged, framed }] (framed: a painted portrait), pets: [{ id }] (id of the child they belong to).
 * @returns {{ frame: number, people: {id,x,y,paper,row,air,flip}[], pets: {id,x,y,paper}[] }} x, y: the feet; frame: how wide the frames are, in shares of the paper
 */
export function planGroup({ heroes, teacher = false, pets = [], shape = 'wide', seed = 1 }) {
    const S = SHAPES[shape] || SHAPES.wide; const { w, h, foot } = S; const rnd = seeded(seed); const known = new Map(heroes.map((x) => [x.id, x]));
    const line = shuffled(heroes, rnd).map((x) => x.id);
    // Some of those with wings take off when there is a group to fly above. The first goes to the left: the castle stands on the right.
    const may = heroes.length < 5 ? 0 : heroes.length < 9 ? 1 : heroes.length < 18 ? 2 : 4; const flying = line.filter((id) => known.get(id).winged).slice(0, may);
    const walking = line.filter((id) => !flying.includes(id)); const { rows, paper } = rowsFor(walking.length, teacher, S);
    const slots = []; let y = h - foot; let mid = w / 2; const count = rows.map((k, r) => k + (teacher && r === rows.length - 1 ? 1 : 0)); const widest = Math.max(...count); 
    // With room to spare above, the rows stand further apart and hats hide less.
    let ups = 0; for (let r = 1; r < rows.length; r++) ups += BEHIND ** r; const step = ups ? Math.max(STEP, Math.min(0.48, ((h - foot - h * S.top) / paper - TALL * (teacher ? GROWN : 1) * BEHIND ** (rows.length - 1)) / ups)) : STEP;
    const alone = heroes.length > 0 && heroes.every((x) => x.framed);
    const one = WIDE * paper * Math.min(alone ? 1.42 : 1.14, (w * 0.93) / ((widest + (count.some((k, r) => r && (k + count[r - 1]) % 2 === 0) ? 0.5 : 0)) * WIDE * paper));
    const aside = [0]; for (let r = 1; r < count.length; r++) aside.push((count[r] + count[r - 1]) % 2 ? aside[r - 1] : aside[r - 1] ? 0 : 0.5); const middle = (Math.max(...aside) + Math.min(...aside)) / 2;
    rows.forEach((k, r) => {
        const size = paper * BEHIND ** r; if (r) y -= step * size; const last = teacher && r === rows.length - 1; const all = k + (last ? 1 : 0); const seat = last ? Math.floor(all / 2) : -1;
        for (let i = 0; i < all; i++) { const x = w / 2 + (i - (all - 1) / 2 + aside[r] - middle) * one; if (i === seat) { mid = x; continue; } const t = (x - w / 2) / (w / 2); slots.push({ x: x + (rnd() - 0.5) * 0.02 * size, y: y + t * t * 0.07 * size + (rnd() - 0.5) * 0.02 * size, paper: size, row: r, air: 0, side: Math.abs(t) + r * 0.2 }); }
    });
    // Whoever keeps wide wings on the ground stands at the side.
    const byId = {}; const broad = walking.filter((id) => known.get(id).winged); const rest = walking.filter((id) => !known.get(id).winged); const outer = slots.map((_, i) => i).sort((a, b) => slots[b].side - slots[a].side).slice(0, broad.length);
    outer.forEach((s, i) => { byId[broad[i]] = slots[s]; }); slots.filter((_, i) => !outer.includes(i)).forEach((s, i) => { byId[rest[i]] = s; });
    const size = paper * BEHIND ** (rows.length - 1); const sky = y - TALL * size;
    flying.forEach((id, i) => { const side = i % 2 ? 1 : -1; const far = i > 1; const p = size * (far ? 0.68 : 0.8); byId[id] = { x: w / 2 + side * w * (far ? 0.235 : 0.385), y: Math.max(p * 0.86, sky + p * (far ? 0.1 : 0.3)), paper: p, row: rows.length, air: 1 }; });
    const people = line.map((id) => { const { side: _side, ...at } = byId[id]; return { id, ...at, flip: at.x > w * 0.54 }; });
    if (teacher) people.push({ id: 'teacher', x: mid, y: y - 0.02 * size, paper: size * GROWN, row: rows.length - 0.5, air: 0, flip: false });
    // As large as the neighbours allow: beside it, and in the row behind (half a place aside, a little smaller).
    const frame = Math.min(alone ? FRAME.alone : FRAME.wide, (one / paper) * 0.96, Math.hypot(one / 2 / paper, step * BEHIND) * 0.96);
    return { frame, people: people.sort((a, b) => b.row - a.row || a.y - b.y), pets: planPets(pets, people, paper, S) };
}
/** The teacher moved somebody: each pair [a, b] changes places. */
export function swapPlaces(plan, pairs) {
    if (!pairs.length) return plan; const at = new Map(plan.people.map((p) => [p.id, p]));
    for (const [a, b] of pairs) { const one = at.get(a); const two = at.get(b); if (one && two) { at.set(a, { ...two, id: a }); at.set(b, { ...one, id: b }); } }
    return { ...plan, people: [...at.values()].sort((a, b) => b.row - a.row || a.y - b.y) };
}
/** The familiars sit in front of everybody, each as near to its own hero as there is room. */
function planPets(pets, people, paper, { w, h, foot }) {
    if (!pets.length) return []; const x = new Map(people.map((p) => [p.id, p.x])); const line = [...pets].sort((a, b) => (x.get(a.id) ?? 0) - (x.get(b.id) ?? 0)); const size = Math.min(paper * 0.37, (w * 0.93) / (line.length * 0.66 + 0.2)); const need = size * 0.66;
    const at = line.map((p) => Math.max(w * 0.06, Math.min(w * 0.94, (x.get(p.id) ?? w / 2) + paper * 0.16)));
    for (let turn = 0; turn < 60; turn++) for (let i = 1; i < at.length; i++) { const over = need - (at[i] - at[i - 1]); if (over > 0) { at[i - 1] -= over / 2; at[i] += over / 2; } }
    // Nobody stands on the gold line at the edge.
    const least = w * 0.035 + size * 0.42; const most = w - least; const from = Math.max(least, Math.min(at[0], most)); const to = Math.min(most, Math.max(at.at(-1), least)); const was = at.at(-1) - at[0] || 1; const tight = at[0] < least || at.at(-1) > most;
    const room = Math.max(to - from, Math.min(was, most - least)); const start = Math.min(from, most - room);
    if (tight) { const first = at[0]; at.forEach((x0, i) => { at[i] = start + ((x0 - first) / was) * room; }); }
    return line.map((p, i) => ({ id: p.id, x: at[i], y: h - foot + paper * 0.075 + (i % 2) * paper * 0.02, paper: size }));
}

/** The poses: what the arms, the head and the face do. `free`: only with an empty right hand. `air`: jumps this much of its paper. */
const POSES = {
    classic: [{ head: -3 }, { up: 'L', left: -12, face: 'joy', head: 3 }, { left: 18, head: 4 }, { up: 'L', left: -26, head: -4 }, { left: 24, right: -24, free: true, head: 3 }, { face: 'joy', head: -6 }, { left: 10, right: 8, head: 6 }, { up: 'R', right: 16, free: true, face: 'joy', head: -3 }],
    brave: [{ up: 'R', right: 6, free: true, face: 'fierce', head: -3 }, { left: 30, face: 'fierce', head: 3 }, { left: 24, right: -24, free: true, head: 0, mood: 'brave' }, { up: 'L', left: 4, face: 'fierce', head: 4 }, { left: 14, right: 6, mood: 'proud', head: -4 }, { up: 'LR', left: -8, right: 8, free: true, face: 'fierce' }, { left: 34, right: 10, mood: 'brave', head: -5 }],
    cheer: [{ up: 'LR', left: -14, right: 14, free: true, face: 'joy', air: 0.1 }, { up: 'L', left: -8, face: 'joy', head: 5, air: 0.07 }, { up: 'LR', left: 6, right: -6, free: true, face: 'joy', head: -6 }, { up: 'L', left: -24, face: 'wow', head: -4 }, { left: 30, right: -30, free: true, face: 'joy', head: 7, air: 0.12 }, { up: 'L', left: -14, right: 10, face: 'joy', head: -7 }, { up: 'R', right: 14, left: 20, free: true, face: 'joy', head: 4 }]
};
const TEACHER = {
    classic: [{ up: 'L', left: -14, face: 'joy' }, { left: 14, head: -3 }, { left: 26, right: -20, free: true, head: 2 }, { up: 'L', left: -28, head: 3 }],
    brave: [{ left: 28, mood: 'proud' }, { up: 'L', left: 2, mood: 'proud', head: -3 }, { up: 'LR', left: -10, right: 10, free: true, mood: 'proud' }],
    cheer: [{ up: 'LR', left: -16, right: 16, free: true, face: 'joy' }, { up: 'L', left: -10, face: 'joy', head: 4 }, { up: 'L', left: -26, face: 'joy', head: -4 }]
};
/** On a school photo nobody weeps or sleeps; the hero keeps every other mood. */
const AWAKE = { sleepy: 'kind', touched: 'kind' };
const holdsSomething = (hero) => { const h = dressed(hero); return Boolean(h.prop || h.shield); };

/** The pose for one hero: `turn` picks the next one. { hero, pose, air } ready for heroPicture(). */
export function poseFor(hero, mood, turn = 0) {
    const all = (hero.gm ? TEACHER : POSES)[mood] || POSES.classic; const full = holdsSomething(hero); const may = all.filter((p) => !p.free || !full); const { free: _free, air = 0, mood: feels, ...pose } = may[((turn % may.length) + may.length) % may.length];
    // With something in the hand that arm stays low, so the thing never hides the face.
    if (full && pose.right < 0) delete pose.right;
    const wears = feels || AWAKE[hero.mood] || hero.mood; const calm = hero.gm ? { ...hero, mood: hero.look ? hero.mood : wears, look: { ...hero.look, mood: feels === 'proud' ? 'proud' : hero.look?.mood } } : { ...hero, mood: wears };
    return { hero: calm, pose: { gaze: [0, 0], ...pose }, air: hero.gm ? 0 : air };
}
/** The frame of a painted portrait, where a hero would have a pose: every turn another enamel, top and lean. */
const FRAMES = {
    classic: [['gem', -2], ['star', 2], ['bow', -3], ['crown', 0], ['gem', 3, true], ['star', -2, true], ['bow', 2]],
    brave: [['crown', 0, true], ['star', -2, true], ['gem', 2, true], ['crown', 3], ['star', 0, true]],
    cheer: [['bow', -7], ['star', 6], ['crown', -5], ['bow', 8], ['star', -8, true], ['gem', 6], ['crown', 7]]
};
export function frameFor(mood, turn = 0) {
    const all = FRAMES[mood] || FRAMES.classic; const at = Math.abs(Math.trunc(turn)); const [top, tilt, laurel = false] = all[at % all.length]; return { top, tilt, laurel, jewel: at % 6 };
}
/** Neighbours never strike the same pose: every place starts at another one. */
export const firstTurn = (place, seed) => (place * 3 + (Number(seed) || 0) * 5) % 840;

/** "Maria" or, when two share it, "Maria P." */
export function shortNames(list) {
    const parts = list.map(({ id, name }) => ({ id, words: String(name || '').trim().split(/\s+/).filter(Boolean) })); const count = {}; parts.forEach(({ words }) => { const k = (words[0] || '').toLocaleLowerCase(); count[k] = (count[k] || 0) + 1; });
    return new Map(parts.map(({ id, words }) => [id, count[(words[0] || '').toLocaleLowerCase()] > 1 && words[1] ? `${words[0]} ${words[1][0]}.` : words[0] || '']));
}
