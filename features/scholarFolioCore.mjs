// features/scholarFolioCore.mjs
// Pure helpers for the Scholar's Folio (the page that opens when you click a
// scholar on the Honour Roll, in the class roster or from Hero stats).
// No state and no DOM: the modal (ui/modals/studentAnalytics.js) turns the
// app's records into plain entries, and everything it shows is worked out here.
//
// An entry is one graded result:
//   { id, studentId, type: 'test' | 'dictation', title, date, time, pct, display }
// `time` is a timestamp, `pct` the normalized percent (0–100), `display` the
// mark as the class records it ("17/20", "Great!!").

import { competitionRanks, esc, groupTrialSessions, mean, tierForPercent } from './scholarScrollCore.mjs';

export const FOLIO_RANGES = Object.freeze({
    '30d': 'Last 30 days',
    '3m': 'Last 3 months',
    year: 'Whole year'
});

const TYPE_LABEL = { test: 'test', dictation: 'dictation' };

/** Start of a period, as on the Honour Roll; the whole year has no start. */
export function folioRangeStart(range, now = new Date()) {
    if (range === 'year') return null;
    const d = new Date(now.getTime());
    if (range === '30d') {
        d.setDate(d.getDate() - 30);
    } else {
        d.setMonth(d.getMonth() - 3);
        d.setDate(1);
    }
    d.setHours(0, 0, 0, 0);
    return d;
}

/** Tests 60% and dictations 40% when the class uses both, as on the Honour Roll. */
export function overallAverage(testPcts, dictPcts, usage = { tests: true, dictations: true }) {
    const t = mean(testPcts);
    const d = mean(dictPcts);
    if (t !== null && d !== null) {
        if (usage.tests && !usage.dictations) return t;
        if (usage.dictations && !usage.tests) return d;
        return (t * 0.6) + (d * 0.4);
    }
    return t ?? d;
}

export function sessionKey(entry) {
    return `${entry.type}|${entry.date}|${String(entry.title || '').trim().toLowerCase()}`;
}

export function shortDate(time, withYear = false) {
    if (!Number.isFinite(time)) return '';
    const opts = { day: 'numeric', month: 'short' };
    if (withYear) opts.year = 'numeric';
    return new Date(time).toLocaleDateString('en-GB', opts);
}

/** "Unit 3 Test", or "Dictation of 12 Sep" when a trial has no title. */
export function trialName(entry) {
    const title = String(entry?.title || '').trim();
    if (title) return title;
    return `${entry?.type === 'dictation' ? 'Dictation' : 'Test'} of ${shortDate(entry?.time)}`;
}

export function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

const round = (v) => Math.round(v);
const pctText = (v) => `${round(v)}%`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Everything the folio shows for one scholar in one period. */
export function buildFolio({
    studentId,
    firstName = 'This scholar',
    classStudentIds = [],
    entries = [],
    usage = { tests: true, dictations: true, any: true },
    since = null,
    joinedAt = null,
    absenceDates = [],
    gentle = false
} = {}) {
    const sinceTime = since instanceof Date ? since.getTime() : (Number.isFinite(since) ? since : null);
    const inWindow = entries
        .filter((e) => Number.isFinite(e.pct) && Number.isFinite(e.time))
        .filter((e) => sinceTime === null || e.time >= sinceTime)
        .sort((a, b) => a.time - b.time);

    // One paper: everyone's results (make-up sittings included), the class average and the ranks.
    const sessions = new Map();
    const sessionOf = new Map();
    groupTrialSessions(inWindow, (e) => e.time).forEach((g) => {
        const s = { key: g.key, type: g.type, title: g.title, date: g.date, time: g.time, entries: [...g.scores] };
        sessions.set(g.key, s);
        s.entries.forEach((e) => sessionOf.set(e, s));
    });
    sessions.forEach((s) => {
        s.entries.sort((a, b) => b.pct - a.pct);
        s.count = s.entries.length;
        s.avg = mean(s.entries.map((e) => e.pct));
        const ranks = competitionRanks(s.entries.map((e) => Math.round(e.pct * 10)));
        s.rankOf = new Map(s.entries.map((e, i) => [e.studentId, ranks[i]]));
        s.rankCount = ranks.reduce((m, r) => m.set(r, (m.get(r) || 0) + 1), new Map());
        s.topCount = s.rankCount.get(1) || 0;
    });

    // Class standing on the overall average.
    const roster = new Set(classStudentIds.length ? classStudentIds : inWindow.map((e) => e.studentId));
    roster.add(studentId);
    const buckets = new Map();
    inWindow.forEach((e) => {
        if (!roster.has(e.studentId)) return;
        if (!buckets.has(e.studentId)) buckets.set(e.studentId, { test: [], dictation: [] });
        buckets.get(e.studentId)[e.type === 'dictation' ? 'dictation' : 'test'].push(e.pct);
    });
    const overallById = new Map();
    buckets.forEach((b, id) => {
        const v = overallAverage(b.test, b.dictation, usage);
        if (v !== null) overallById.set(id, v);
    });
    const graded = [...overallById.entries()].sort((a, b) => b[1] - a[1]);
    const ranks = competitionRanks(graded.map(([, v]) => Math.round(v * 10)));
    const rankIndex = graded.findIndex(([id]) => id === studentId);
    const rank = rankIndex >= 0 ? ranks[rankIndex] : null;
    const tiedWith = rank === null ? 0 : ranks.filter((r) => r === rank).length - 1;

    const mine = buckets.get(studentId) || { test: [], dictation: [] };
    const classTypeAvg = (type) => mean([...buckets.values()].map((b) => mean(b[type])).filter((v) => v !== null));
    const avg = {
        overall: overallById.get(studentId) ?? null,
        test: mean(mine.test),
        dictation: mean(mine.dictation)
    };
    const classAvg = {
        overall: mean([...overallById.values()]),
        test: classTypeAvg('test'),
        dictation: classTypeAvg('dictation')
    };

    // Personal bests are judged against everything known, not just this period,
    // and only once there are at least two earlier results of that kind.
    const bestIds = new Set();
    const maxSoFar = { test: -Infinity, dictation: -Infinity };
    const seen = { test: 0, dictation: 0 };
    entries
        .filter((e) => e.studentId === studentId && Number.isFinite(e.pct) && Number.isFinite(e.time))
        .sort((a, b) => a.time - b.time)
        .forEach((e) => {
            if (seen[e.type] >= 2 && e.pct > maxSoFar[e.type]) bestIds.add(e.id);
            maxSoFar[e.type] = Math.max(maxSoFar[e.type], e.pct);
            seen[e.type] += 1;
        });

    // The scholar's own trials, each set against the paper's class result.
    const trials = inWindow.filter((e) => e.studentId === studentId).map((e, index) => {
        const s = sessionOf.get(e);
        const classmates = s.count - 1;
        const sessionAvg = classmates > 0 ? s.avg : null;
        const isBest = bestIds.has(e.id);
        const sessionRank = s.rankOf.get(studentId);
        return {
            ...e,
            index,
            name: trialName(e),
            tier: tierForPercent(e.pct),
            classAvg: sessionAvg,
            delta: sessionAvg === null ? null : e.pct - sessionAvg,
            rank: classmates > 0 ? sessionRank : null,
            joint: classmates > 0 && (s.rankCount.get(sessionRank) || 0) > 1,
            of: s.count,
            isBest,
            // A shared first place among many (a row of "Great!!!") is not "top of the class".
            isTop: classmates >= 2 && sessionRank === 1 && s.topCount <= 2
        };
    });

    const pcts = trials.map((t) => t.pct);
    let momentum = null;
    if (pcts.length >= 4) {
        const recent = mean(pcts.slice(-3));
        const earlier = mean(pcts.slice(0, -3));
        momentum = { basis: 'three', recent, earlier, delta: recent - earlier };
    } else if (pcts.length >= 2) {
        const recent = pcts[pcts.length - 1];
        const earlier = mean(pcts.slice(0, -1));
        momentum = { basis: 'latest', recent, earlier, delta: recent - earlier };
    }
    if (momentum) momentum.dir = momentum.delta >= 3 ? 'up' : (momentum.delta <= -3 ? 'down' : 'steady');

    const best = trials.reduce((top, t) => (!top || t.pct >= top.pct ? t : top), null);
    const latest = trials[trials.length - 1] || null;

    // Papers most of the class sat that this scholar has no mark for.
    const classSize = roster.size;
    const quorum = Math.max(2, Math.ceil(classSize * 0.4));
    // Without a join date, count only papers after the scholar's first result here,
    // so a newcomer is not handed every paper the class sat before they arrived.
    const firstOwn = entries.reduce((min, e) => (e.studentId === studentId && Number.isFinite(e.time) ? Math.min(min, e.time) : min), Infinity);
    const joined = joinedAt instanceof Date ? joinedAt.getTime()
        : (Number.isFinite(joinedAt) ? joinedAt : (Number.isFinite(firstOwn) ? firstOwn : Infinity));
    const missed = [...sessions.values()]
        .filter((s) => !s.rankOf.has(studentId) && s.count >= quorum)
        .filter((s) => s.time >= joined - 86400000)
        .sort((a, b) => b.time - a.time)
        .map((s) => ({ key: s.key, type: s.type, title: s.title, date: s.date, time: s.time, name: trialName(s), classAvg: s.avg, count: s.count }));

    const folio = {
        trials,
        missed,
        avg,
        classAvg,
        counts: { test: mine.test.length, dictation: mine.dictation.length, all: trials.length },
        rank,
        rankOf: graded.length,
        tiedWith,
        momentum,
        best,
        latest,
        tier: tierForPercent(avg.overall),
        absences: [...new Set(absenceDates.filter(Boolean))],
        usage,
        gentle
    };
    folio.insights = buildInsights(folio, firstName);
    return folio;
}

/**
 * Plain-English observations, the encouraging ones first. `folio.gentle` (Pre-Junior) says the same
 * things with no marks, no places and nobody else's results.
 */
export function buildInsights(folio, firstName = 'This scholar') {
    const { trials, missed, avg, classAvg, momentum, latest, absences, usage, gentle } = folio;
    const good = [];
    const watch = [];
    const calm = [];
    const name = firstName;

    if (momentum?.basis === 'three' && momentum.delta >= 5) {
        good.push({ icon: 'up', text: gentle
            ? `${name}'s last three results are stronger than the ones before.`
            : `${name}'s last three trials average ${pctText(momentum.recent)}, ${round(momentum.delta)} points up on the ones before.` });
    } else if (momentum?.basis === 'three' && momentum.delta <= -5) {
        watch.push({ icon: 'down', text: gentle
            ? `${name}'s last three results came harder than the ones before.`
            : `${name}'s last three trials average ${pctText(momentum.recent)}, ${round(-momentum.delta)} points down on the ones before.` });
    }

    if (latest?.isBest) {
        good.push({ icon: 'medal', text: `The latest ${TYPE_LABEL[latest.type]}, ${latest.name}, was a personal best${gentle ? '' : ` at ${pctText(latest.pct)}`}.` });
    } else if (latest && trials.length >= 3 && !(momentum?.dir === 'down' && momentum.basis === 'three')) {
        const usual = mean(trials.slice(0, -1).map((t) => t.pct));
        if (usual !== null && latest.pct <= usual - 12) {
            watch.push({ icon: 'scroll', text: gentle
                ? `The latest ${TYPE_LABEL[latest.type]}, ${latest.name}, was harder than usual for ${name}.`
                : `The latest ${TYPE_LABEL[latest.type]}, ${latest.name}, came in at ${pctText(latest.pct)}, well below ${name}'s usual ${pctText(usual)}.` });
        }
    }

    let belowClass = false;
    if (!gentle && Number.isFinite(avg.overall) && Number.isFinite(classAvg.overall) && folio.rankOf >= 3) {
        const gap = avg.overall - classAvg.overall;
        if (gap >= 5) good.push({ icon: 'class', text: `Working ${round(gap)} points above the class average (${pctText(classAvg.overall)}).` });
        else if (gap <= -8) {
            belowClass = true;
            watch.push({ icon: 'class', text: `Working ${round(-gap)} points below the class average (${pctText(classAvg.overall)}).` });
        }
    }

    const tops = gentle ? [] : trials.filter((t) => t.isTop);
    if (tops.length) {
        const names = tops.slice(-2).reverse().map((t) => t.name).join(' and ');
        good.push({ icon: 'crown', text: tops.length === 1
            ? `Top of the class in ${names}.`
            : `Top of the class in ${plural(tops.length, 'trial')}, most recently ${names}.` });
    }

    if (usage?.tests && usage?.dictations && folio.counts.test >= 2 && folio.counts.dictation >= 2
        && Number.isFinite(avg.test) && Number.isFinite(avg.dictation) && Math.abs(avg.test - avg.dictation) >= 10) {
        const better = avg.dictation > avg.test ? 'dictation' : 'test';
        const other = better === 'test' ? 'dictation' : 'test';
        const shown = (kind) => (gentle ? '' : ` (${pctText(avg[kind])})`);
        calm.push({ icon: 'balance', text: `Stronger in ${better}s${shown(better)} than in ${other}s${shown(other)}.` });
    }

    if (missed.length) {
        const names = missed.slice(0, 2).map((m) => m.name).join(' and ');
        watch.push({ icon: 'hourglass', about: 'missed', text: missed.length === 1
            ? `No mark yet for ${names}, which the class sat.`
            : `No mark yet for ${plural(missed.length, 'trial')} the class sat, including ${names}.` });
    }

    if (absences.length >= 2) {
        watch.push({ icon: 'calendar', about: 'absences', text: `Absent on ${plural(absences.length, 'lesson day')} in the last 30 days.` });
    }

    if (Number.isFinite(avg.overall) && avg.overall < 50 && !belowClass) {
        watch.push({ icon: 'support', text: gentle ? `${name} could use a little extra help with these.` : 'The average sits in the Needs support band (under 50%).' });
    }

    if (!good.length && !watch.length && trials.length >= 2) {
        calm.push({ icon: 'level', text: `A steady record across ${plural(trials.length, 'trial')}, with no big swings.` });
    }

    return [
        ...good.map((i) => ({ ...i, tone: 'good' })),
        ...watch.map((i) => ({ ...i, tone: 'watch' })),
        ...calm.map((i) => ({ ...i, tone: 'calm' }))
    ];
}

/** The one sentence a teacher reads first: how is this child doing, and on what grounds. */
export function folioHeadline(folio, firstName = 'This scholar') {
    const { momentum, trials, tier, gentle } = folio;
    if (!trials.length) return { mood: 'start', title: `${firstName}’s road starts here`, line: 'The first test or dictation sets the first stone.' };
    if (!momentum) return { mood: 'start', title: `${firstName}’s first step`, line: 'One result so far. The story grows with the next ones.' };
    const now = momentum.basis === 'three' ? 'The last three average' : 'The latest is';
    const points = Math.abs(round(momentum.delta));
    if (momentum.dir === 'up') {
        return { mood: 'up', title: `${firstName} is climbing`, line: gentle ? 'The newest results are stronger than the ones before.' : `${now} ${pctText(momentum.recent)}, up ${points} points from ${pctText(momentum.earlier)}.` };
    }
    if (momentum.dir === 'down' && momentum.recent < 80) {
        return { mood: 'down', title: `${firstName} could use a hand`, line: gentle ? 'The newest results came harder than the ones before.' : `${now} ${pctText(momentum.recent)}, down ${points} points from ${pctText(momentum.earlier)}.` };
    }
    const title = tier === 'high' || momentum.dir === 'down' ? `${firstName} is staying high` : (tier === 'mid' ? `${firstName} is keeping a steady pace` : `${firstName} could use a hand`);
    return { mood: tier === 'low' ? 'down' : 'level', title, line: gentle
        ? 'The newest results are much like the ones before.'
        : `${now} ${pctText(momentum.recent)}, ${momentum.dir === 'down' ? `down ${points} points from ${pctText(momentum.earlier)}` : `much like the ${pctText(momentum.earlier)} before`}.` };
}

/** Trials in the order asked for, under their months ('best' is one list, highest first). */
export function trialGroups(trials, { filter = 'all', sort = 'newest' } = {}) {
    const list = trials.filter((t) => filter === 'all' || t.type === filter);
    if (sort === 'best') return list.length ? [{ label: 'Best first', trials: list.slice().sort((a, b) => b.pct - a.pct || b.time - a.time) }] : [];
    const ordered = sort === 'newest' ? list.slice().reverse() : list;
    const groups = [];
    ordered.forEach((t) => {
        const label = new Date(t.time).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
        if (groups[groups.length - 1]?.label !== label) groups.push({ label, trials: [] });
        groups[groups.length - 1].trials.push(t);
    });
    return groups;
}

const csvCell = (value) => {
    const s = String(value ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvPct = (v) => (Number.isFinite(v) ? v.toFixed(1) : '');

/** A spreadsheet of the folio: summary lines, then every trial, newest first. */
export function folioCsv({ name = '', className = '', periodLabel = '', folio }) {
    const rows = [
        ['Scholar', name],
        ['Class', className],
        ['Period', periodLabel],
        ['Average %', csvPct(folio.avg.overall)],
        ['Class average %', csvPct(folio.classAvg.overall)],
        ['Place in class', folio.rank ? `${folio.rank} of ${folio.rankOf}` : ''],
        [],
        ['Date', 'Kind', 'Trial', 'Mark', 'Percent', 'Class average %', 'Vs class (points)', 'Place on this paper'],
        ...folio.trials.slice().reverse().map((t) => [
            t.date,
            t.type === 'dictation' ? 'Dictation' : 'Test',
            t.name,
            t.display || '',
            csvPct(t.pct),
            csvPct(t.classAvg),
            Number.isFinite(t.delta) ? (t.delta >= 0 ? '+' : '') + t.delta.toFixed(1) : '',
            t.rank ? `${t.rank} of ${t.of}` : ''
        ])
    ];
    if (folio.missed.length) {
        rows.push([], ['No mark yet for'], ...folio.missed.map((m) => [m.date, m.type === 'dictation' ? 'Dictation' : 'Test', m.name]));
    }
    if (folio.insights.length) {
        rows.push([], ['Notes'], ...folio.insights.map((i) => [i.text]));
    }
    return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}

/** Small, safe markdown for Oracle answers: escape first, then a few marks. */
export function oracleMarkdown(text) {
    const lines = esc(String(text || '').replace(/\r/g, '')).split('\n');
    const out = [];
    let list = null;
    const inline = (s) => s
        .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
    const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
    lines.forEach((raw) => {
        const line = raw.trimEnd();
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
        const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
        if (bullet || numbered) {
            const kind = bullet ? 'ul' : 'ol';
            if (list !== kind) { closeList(); out.push(`<${kind}>`); list = kind; }
            out.push(`<li>${inline((bullet || numbered)[1])}</li>`);
            return;
        }
        closeList();
        if (heading) out.push(`<h4>${inline(heading[1])}</h4>`);
        else if (line.trim()) out.push(`<p>${inline(line.trim())}</p>`);
    });
    closeList();
    return out.join('');
}
