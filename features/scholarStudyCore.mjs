/**
 * What the Scholar's Scroll says about a class at a glance. Pure: no state, no DOM.
 *   buildPapers()   every trial of the period as one paper on the line, oldest first
 *   lineLayout()    where each paper hangs: the better the class did, the higher
 *   classHeadline() one sentence about how the class is doing
 *   worthALook()    who leads, who climbed the most, who could use a hand
 * `gentle` (Pre-Junior) never puts a number in a sentence. Tested in tests/scholar-study-core.test.mjs.
 */
import { groupTrialSessions, mean, tierForPercent, trendFor } from './scholarScrollCore.mjs';

const DAY = 86400000;

/** entries: [{ score, time, pct }]. One paper even when absent pupils sat it on a later day. */
export function buildPapers(entries) {
    const byScore = new Map(entries.map((e) => [e.score, e]));
    return groupTrialSessions(entries.map((e) => e.score), (score) => byScore.get(score)?.time ?? null)
        .map((s) => {
            const marks = s.scores.map((score) => byScore.get(score)).filter(Boolean);
            const avg = mean(marks.map((m) => m.pct));
            return { key: s.key, type: s.type, title: s.title, time: s.time, marks, avg, tier: tierForPercent(avg), makeups: s.makeups };
        })
        .sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
}

/** Height on the line: 40% and below hangs lowest, 100% highest. 0 = top, 1 = bottom. */
export function dropFor(pct) {
    if (!Number.isFinite(pct)) return 0.6;
    return Math.max(0, Math.min(1, (100 - pct) / 60));
}

/** x and y (px) of every peg, spread over `width` but never closer than `gap`. */
export function lineLayout(papers, { width = 860, gap = 118, edge = 70, top = 14, sag = 66 } = {}) {
    const n = papers.length;
    const full = Math.max(width, edge * 2 + Math.max(0, n - 1) * gap);
    // Few papers hang close together at the newest end's side of the wall, not metres apart.
    const step = n > 1 ? Math.min(gap * 1.5, (full - edge * 2) / (n - 1)) : 0;
    const start = (full - step * Math.max(0, n - 1)) / 2;
    return {
        width: full,
        points: papers.map((p, i) => ({ x: Math.round(start + i * step), y: Math.round(top + dropFor(p.avg) * sag) }))
    };
}

/** The last 30 days against the two months before them. Null when either side is empty. */
export function classMomentum(entries, now = Date.now()) {
    const recent = mean(entries.filter((e) => e.time >= now - 30 * DAY).map((e) => e.pct));
    const earlier = mean(entries.filter((e) => e.time < now - 30 * DAY && e.time >= now - 90 * DAY).map((e) => e.pct));
    if (recent === null || earlier === null) return null;
    const delta = recent - earlier;
    return { recent, earlier, delta, dir: delta >= 2 ? 'up' : (delta <= -2 ? 'down' : 'steady') };
}

export function classHeadline({ papers = 0, momentum = null, gentle = false } = {}) {
    if (!papers) return { icon: 'quill', title: 'The line is still empty', text: 'Log a trial and its paper hangs here.' };
    if (!momentum) return { icon: 'sun', title: 'A good start', text: 'After a few more weeks you will see how the class is moving.' };
    const by = Math.round(Math.abs(momentum.delta));
    const points = `${by} point${by === 1 ? '' : 's'}`;
    if (momentum.dir === 'up') {
        return { icon: 'up', title: 'The class is climbing', text: gentle ? 'This month went better than the two before it.' : `This month is ${points} above the two before it.` };
    }
    if (momentum.dir === 'down') {
        return { icon: 'down', title: 'A harder month', text: gentle ? 'This month was harder than the two before it.' : `This month is ${points} below the two before it.` };
    }
    return { icon: 'level', title: 'Holding steady', text: 'This month is like the two before it.' };
}

/**
 * rows: [{ student, value, series: [{ pct }] }]. Up to three short notes, each about different children.
 * → [{ kind: 'top'|'climb'|'hand', students, delta? }]
 */
export function worthALook(rows) {
    const graded = rows.filter((r) => Number.isFinite(r.value)).sort((a, b) => b.value - a.value);
    if (!graded.length) return [];
    const notes = [];
    const taken = new Set();
    const leaders = graded.filter((r) => Math.abs(r.value - graded[0].value) < 0.05);
    notes.push({ kind: 'top', students: leaders.map((r) => r.student), value: graded[0].value });
    leaders.forEach((r) => taken.add(r.student.id));

    const moves = graded
        .map((r) => ({ ...r, trend: trendFor(r.series.map((e) => e.pct)) }))
        .filter((r) => r.trend && r.series.length >= 3 && !taken.has(r.student.id));
    const climber = moves.filter((r) => r.trend.dir === 'up').sort((a, b) => b.trend.delta - a.trend.delta)[0];
    if (climber) {
        notes.push({ kind: 'climb', students: [climber.student], delta: climber.trend.delta });
        taken.add(climber.student.id);
    }
    // First whoever is lowest; when everyone is doing fine, whoever slipped the most.
    const low = graded.filter((r) => tierForPercent(r.value) === 'low' && !taken.has(r.student.id)).reverse();
    if (low.length) {
        notes.push({ kind: 'hand', students: low.map((r) => r.student), reason: 'low' });
    } else {
        const slip = moves.filter((r) => r.trend.dir === 'down' && r.trend.delta <= -10 && !taken.has(r.student.id))
            .sort((a, b) => a.trend.delta - b.trend.delta)[0];
        if (slip) notes.push({ kind: 'hand', students: [slip.student], reason: 'slip', delta: slip.trend.delta });
    }
    return notes;
}
