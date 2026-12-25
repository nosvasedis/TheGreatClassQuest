// Who is Hero of the Day? The rule, said aloud: "Everyone here gets a turn before anyone gets a
// second, and luck decides who is next."
//
// Pure. Every child has a count of turns taken. The next hero is drawn by luck among the children
// present today who have had the fewest turns. So:
// - a child who was away keeps the turn they were waiting for (one, never a pile of them),
// - a child who joins late simply waits in the round that is running now, without catching up,
// - whoever has fewer crowns this year is drawn first when a round begins,
// - somebody who was hero a short while ago rests while others are waiting,
// - nobody is hero twice in a row while somebody else is here,
// - the Mask of the Protagonist goes first, and does not use up a turn that was already taken.
// Marks, stars and behaviour never change the chance.
//
// Stored on the class as `heroRotation` { turns: { studentId: n }, lastHeroId, recentIds, yearKey, lastCrown }.
// Before this, only `cycleHeroIds` was stored (the children who had their turn): read once, as one turn each.

/** How far behind the front of the class a child can be: this round's turn and one kept from the last. */
const MAX_WAITING = 2;

const unique = (ids) => [...new Set((ids || []).filter(Boolean))];

/** A fair whole number below `n`, from the browser's own dice when it has them. */
export function luck(n) {
    const dice = globalThis.crypto?.getRandomValues;
    if (!dice || n < 1) return Math.floor(Math.random() * n);
    // Throw again above the last full multiple of n, so no child is even slightly luckier.
    const limit = Math.floor(0x100000000 / n) * n;
    const box = new Uint32Array(1);
    do globalThis.crypto.getRandomValues(box); while (box[0] >= limit);
    return box[0] % n;
}

/** Turns taken by every child of the class today: { id: number }, the least at 0. */
export function readHeroTurns(rotation, rosterIds, yearKey = null) {
    const roster = unique(rosterIds);
    const saved = rotation || {};
    const stale = Boolean(saved.yearKey && yearKey && saved.yearKey !== yearKey);
    const known = new Map();
    if (!stale && saved.turns && typeof saved.turns === 'object') {
        for (const id of roster) {
            const n = Number(saved.turns[id]);
            if (Object.hasOwn(saved.turns, id) && Number.isFinite(n)) known.set(id, Math.max(0, Math.floor(n)));
        }
    } else if (!stale && Array.isArray(saved.cycleHeroIds)) {
        for (const id of roster) known.set(id, saved.cycleHeroIds.includes(id) ? 1 : 0);
    }
    const front = Math.max(0, ...known.values());
    for (const [id, n] of known) known.set(id, Math.max(n, front - MAX_WAITING));
    // A newcomer waits like the rest of the round: neither ahead of it nor behind it.
    const newcomer = known.size ? Math.max(Math.min(...known.values()), front - 1) : 0;
    const turns = {};
    for (const id of roster) turns[id] = known.has(id) ? known.get(id) : newcomer;
    const least = roster.length ? Math.min(...Object.values(turns)) : 0;
    for (const id of roster) turns[id] -= least;
    const recentIds = !stale && Array.isArray(saved.recentIds) ? saved.recentIds.filter((id) => roster.includes(id)) : [];
    return { turns, lastHeroId: stale ? null : (saved.lastHeroId || null), recentIds };
}

/**
 * @param {object} options
 * @param {string[]} options.presentIds   children here today
 * @param {string[]} [options.rosterIds]  every child of the class now (those who left drop out of the count)
 * @param {object} [options.rotation]     the class's saved `heroRotation`
 * @param {Record<string, number>} [options.crowns]  times each child was hero this year
 * @param {string[]} [options.maskIds]    children wearing the Mask of the Protagonist
 * @param {(n: number) => number} [options.draw]  luck: a whole number below n
 * @returns {{ heroId: string|null, usedMask: boolean, rotation: object|null }}
 */
export function drawHeroOfTheDay({ presentIds, rosterIds = presentIds, rotation = null, crowns = {}, maskIds = [], yearKey = null, draw = luck }) {
    const present = unique(presentIds);
    if (!present.length) return { heroId: null, usedMask: false, rotation: null };
    const { turns, lastHeroId, recentIds } = readHeroTurns(rotation, [...unique(rosterIds), ...present], yearKey);

    const masks = unique(maskIds).filter((id) => present.includes(id));
    const usedMask = masks.length > 0;
    let candidates = masks;
    if (!usedMask) {
        const others = present.filter((id) => id !== lastHeroId);
        const open = others.length ? others : present;
        const fewestTurns = Math.min(...open.map((id) => turns[id]));
        candidates = open.filter((id) => turns[id] === fewestTurns);
        // Whoever was hero a short while ago rests, as long as others are waiting too.
        const resting = new Set(recentIds.slice(-Math.floor(present.length / 2)));
        const rested = candidates.filter((id) => !resting.has(id));
        if (rested.length) candidates = rested;
        const crownsOf = (id) => Math.max(0, Number(crowns[id]) || 0);
        const fewestCrowns = Math.min(...candidates.map(crownsOf));
        candidates = candidates.filter((id) => crownsOf(id) === fewestCrowns);
    }
    const heroId = candidates[draw(candidates.length)];

    const front = Math.max(...Object.values(turns));
    // A turn is taken. The Mask is a gift: it takes this round's turn, never one from the next round.
    turns[heroId] = usedMask ? Math.max(turns[heroId], Math.min(turns[heroId] + 1, Math.max(front, 1))) : turns[heroId] + 1;
    const least = Math.min(...Object.values(turns));
    return {
        heroId,
        usedMask,
        rotation: {
            turns,
            lastHeroId: heroId,
            recentIds: [...recentIds.filter((id) => id !== heroId), heroId].slice(-Math.ceil(Object.keys(turns).length / 2)),
            // Read by app versions from before `turns`, on a computer that has not been refreshed yet.
            cycleHeroIds: Object.keys(turns).filter((id) => turns[id] > least),
            cycleSize: present.length,
            ...(yearKey ? { yearKey } : {})
        }
    };
}
