/**
 * What each class last saw on the Team Quest map, and what has happened since.
 * A class's own memory moves only when the class sees the map in its lesson; a
 * look outside lessons (the teacher preparing) has a memory of its own, so it
 * never uses up the race the class is waiting for. Kept on this device, one
 * month at a time. Pure, apart from the store it is given.
 *
 * Everyone stands on one scale: 0–100 is the road to the Portal, 101–200 the
 * Starward Way beyond it. A party whose Portal is still sealed waits at 100.
 */

const STORE_KEY = 'gcq-quest-race-seen';
const KEEP = 60;
/** Less than this (in % of the road) cannot be seen, so it waits for the next look. */
export const SMALLEST_STEP = 0.25;

const logical = (p) => num(p.logicalReach ?? p.reach ?? p.to);
const beforeReach = (p) => num(p.logicalFrom ?? p.from);
const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const monthOf = (now) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

function readAll(box) {
    try {
        const all = JSON.parse(box?.getItem(STORE_KEY) || '{}');
        return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
    } catch { return {}; }
}

/** `viewer`: { id: class in the header or '', lesson: is it in its lesson now }. */
const keysOf = (viewer, league) => ({
    lesson: `lesson|${league}|${viewer?.id || ''}`,
    look: `look|${league}|${viewer?.id || ''}`
});

/** The standings this viewer saw last this month: { at, parties: { key: { reach, stars, rank } } } or null. */
export function lastSeen(viewer, league, { now = new Date(), box = store() } = {}) {
    const all = readAll(box);
    const keys = keysOf(viewer, league);
    const usable = (record) => record && record.month === monthOf(now) && record.parties && typeof record.parties === 'object' && num(record.at) <= now.getTime() + 60000;
    const lesson = usable(all[keys.lesson]) ? all[keys.lesson] : null;
    if (viewer?.lesson) return lesson;
    const look = usable(all[keys.look]) ? all[keys.look] : null;
    return lesson && look ? (look.at >= lesson.at ? look : lesson) : look || lesson;
}

/** Remembers where everyone stands now. Scores that have not loaded yet (all at zero) never replace real ones. */
export function rememberSeen(viewer, league, parties, { now = new Date(), box = store() } = {}) {
    if (!box || !league || !parties.length) return false;
    const before = lastSeen(viewer, league, { now, box });
    if (before && !parties.some((p) => num(p.reach) > 0) && Object.values(before.parties).some((p) => num(p?.reach) > 0)) return false;
    const all = readAll(box);
    const month = monthOf(now);
    Object.keys(all).forEach((key) => { if (all[key]?.month !== month) delete all[key]; });
    const keys = keysOf(viewer, league);
    all[viewer?.lesson ? keys.lesson : keys.look] = {
        month,
        at: now.getTime(),
        parties: Object.fromEntries(parties.map((p) => [p.key, { reach: Math.round(num(p.reach) * 100) / 100, ...(p.logicalReach == null ? {} : { logicalReach: logical(p) }), stars: num(p.stars), rank: num(p.rank) }]))
    };
    Object.keys(all).sort((a, b) => num(all[b].at) - num(all[a].at)).slice(KEEP).forEach((key) => delete all[key]);
    try { box.setItem(STORE_KEY, JSON.stringify(all)); } catch { return false; }
    return true;
}

/**
 * What there is to show: 'whole' (a first look this month: the race from the start),
 * 'since' (only what moved) or 'none'. A party that lost ground is simply where it is now.
 * parties: [{ key, name, reach, stars, rank, mine, up }] (up = stands beyond the Portal).
 */
export function whatHappened(parties, seen) {
    const best = Math.max(0, ...parties.map((p) => num(p.reach)));
    if (!seen) return { kind: best > 0 ? 'whole' : 'none', entries: parties.map((p) => ({ ...p, from: 0, logicalFrom: 0, to: num(p.reach), gain: 0, rankThen: 0, moved: true })) };
    const entries = parties.map((p) => {
        const then = seen.parties[p.key];
        const to = num(p.reach);
        const from = then ? Math.min(to, num(then.reach)) : 0;
        // From the Portal's threshold to its far side is one step, not a climb.
        const capRankChanged = Boolean(then && p.up && logical(p) >= to && (logical(p) > to || num(then.logicalReach) > num(then.reach)) && to === num(then.reach) && num(p.rank) && num(then.rank) && num(p.rank) !== num(then.rank));
        const moved = to - from >= SMALLEST_STEP || capRankChanged;
        return { ...p, from: moved ? from : to, to, moved, capRankChanged, logicalFrom: then ? num(then.logicalReach ?? Math.min(to, num(then.reach))) : 0, gain: then ? Math.round((num(p.stars) - num(then.stars)) * 10) / 10 : 0, rankThen: then ? num(then.rank) : 0 };
    });
    return { kind: entries.some((e) => e.moved) ? 'since' : 'none', entries, at: seen.at };
}

const listNames = (names) => (names.length < 2 ? names[0] || '' : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const starsText = (gain) => `+${Math.round(gain * 10) / 10}★`;

/** Stars `party` still needs to draw level with `other` (goals differ, so it is measured on its own road). */
const starsTo = (party, other) => Math.max(1, Math.ceil((num(party.stars) * logical(other)) / logical(party) - num(party.stars) - 0.05));
const PLACES = ['', 'First', 'Second', 'Third'];
/**
 * How the class in view is greeted at its place: { style, sub }. Styles: 'first', 'second', 'third',
 * 'onward' (any other place). The words look ahead to the next party, never back at a lost place.
 */
function standingOf(mine, entries) {
    const place = 1 + entries.filter((e) => logical(e) > logical(mine)).length;
    const level = entries.filter((e) => e !== mine && logical(e) === logical(mine));
    const style = ['', 'first', 'second', 'third'][place] || 'onward';
    if (!(mine.to > 0)) return { place, style: 'onward', sub: 'Your first stars take you out of the village!' };
    if (level.length && level.length < 3) return { place, style, level: true, sub: `Side by side with ${listNames(level.map((e) => e.name))}!` };
    if (place === 1) {
        const next = [...entries].filter((e) => logical(e) < logical(mine) && logical(e) > 0).sort((a, b) => logical(b) - logical(a))[0];
        return { place, style, sub: next ? `${next.name} needs ${starsTo(next, mine)}★ to catch you` : '' };
    }
    const ahead = [...entries].filter((e) => logical(e) > logical(mine)).sort((a, b) => logical(a) - logical(b))[0];
    return { place, style, sub: `${starsTo(mine, ahead)}★ more and you catch ${ahead.name}!` };
}

/**
 * Whose moment it is at the end, and what is said: a new leader first, then the class in view, then
 * the biggest gain. `style` is how it is celebrated ('leader' = another party's short salute). When
 * the moment is another party's, the class in view gets one of its own after it (`own`).
 */
export function raceStory({ kind, entries, at }, now = new Date()) {
    const top = Math.max(...entries.map(logical));
    const leaders = entries.filter((e) => logical(e) === top);
    const names = listNames(leaders.map((e) => e.name));
    const viewer = entries.find((e) => e.mine) || null;
    const stands = viewer && standingOf(viewer, entries);
    const ownMoment = (top) => ({ key: viewer.key, style: stands.style, top, ending: viewer.name, sub: stands.sub });
    if (kind === 'whole') {
        const hero = leaders.find((e) => e.mine) || leaders[0];
        const ending = `${names} ${leaders.length > 1 ? 'lead' : 'leads'} the way!`;
        if (!viewer) return { hero: hero.key, title: '', ending, style: 'first', top: '', sub: '', own: null };
        if (hero.mine) return { hero: hero.key, title: '', ending, style: 'first', top: stands.level ? 'First place, together!' : 'First place!', sub: stands.level ? '' : stands.sub, own: null };
        const top = viewer.to > 0 ? (PLACES[stands.place] ? `${PLACES[stands.place]} place!` : 'The road goes on!') : 'Your road starts here!';
        return { hero: hero.key, title: '', ending, style: 'leader', top: '', sub: '', own: ownMoment(top) };
    }
    const topThen = Math.max(...entries.map(beforeReach));
    const ledThen = entries.filter((e) => beforeReach(e) === topThen);
    const taker = leaders.length === 1 && leaders[0].moved && (!ledThen.includes(leaders[0]) || (leaders[0].capRankChanged && leaders[0].rankThen > 1)) ? leaders[0] : null;
    const mine = entries.find((e) => e.mine && e.moved);
    const most = [...entries].filter((e) => e.moved).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0];
    const hero = taker || mine || most;
    const seenAt = new Date(at || now);
    const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(seenAt).setHours(0, 0, 0, 0)) / 86400000);
    // Its place now, against the one it had: a step up is named, a step down is only a reason to run.
    const placeThen = viewer ? (viewer.capRankChanged && viewer.rankThen ? viewer.rankThen : 1 + entries.filter((e) => beforeReach(e) > beforeReach(viewer)).length) : 0;
    const up = viewer && stands.place < placeThen;
    const down = viewer && stands.place > placeThen;
    let told = { style: 'leader', top: '', sub: '', own: null };
    if (hero.mine) {
        const top = stands.place === 1 ? (taker ? 'First place!' : 'Still out in front!') : up && PLACES[stands.place] ? `Up to ${PLACES[stands.place].toLowerCase()} place!` : up ? 'Moving up!' : 'Well done!';
        told = { style: stands.style, top, sub: stands.sub, own: null };
    } else if (viewer && (taker || down)) told = { ...told, own: { ...ownMoment('The race is on!'), style: 'onward' } };
    else if (!viewer) told.style = 'first';
    return {
        ...told,
        hero: hero.key,
        title: days <= 0 ? 'Since your last look' : days < 7 ? `Since ${seenAt.toLocaleDateString('en-GB', { weekday: 'long' })}` : 'Since last time',
        ending: taker ? `${hero.name} takes the lead!` : hero.gain > 0 ? `${hero.name} ${starsText(hero.gain)}` : hero.capRankChanged ? `${hero.name} in the race!` : `${hero.name} moves ahead!`
    };
}
