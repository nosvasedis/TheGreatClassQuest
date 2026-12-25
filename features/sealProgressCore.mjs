// features/sealProgressCore.mjs — how far a seal that still waits has come, and what presses it next.
//
// Works on the same plain facts as evaluateSeals (features/heroSealsCore.mjs), so the hint and the press can
// never disagree. Nothing here is stored: features/heroSeals.js works it out again whenever it reads a class.
//
// One outlook = { have, need, next, near }
//   have / need   the count shown on the seal ("7 of 10"); need 1 = a single step, shown without a count
//   next          the very next thing to do, in a few plain words
//   near          0 to 1, how close it is; only used to put the closest first
//
// Pure: no DOM, no state, no Firebase. Tests: tests/seal-progress.test.mjs.

import { VIRTUES, getSeal, isQuietSeal, sealDateLabel } from './heroSealsCore.mjs';

const LABEL = { respect: 'Respect', creativity: 'Creativity', teamwork: 'Teamwork', focus: 'Focus' };
const monthOf = (key) => String(key || '').slice(0, 7);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const listOf = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

/** A count on its way: 9 of 10 is nearer than 2 of 3. Never a full 1, that would be pressed. */
const counted = (have, need, next) => ({ have: Math.min(have, need - 1), need, next, near: Math.min(0.95, Math.max(0, have) / need) });
const step = (next, near = 0.3) => ({ have: 0, need: 1, next, near });

/** Whole days from `a` to `b`, both 'YYYY-MM-DD'. */
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);

/** The next time a day of the year ('MM-DD') comes round, and the last time it did. */
function around(occasion, today) {
    const year = Number(today.slice(0, 4));
    const days = [year - 1, year, year + 1].map((y) => `${y}-${occasion}`);
    return { last: days.filter((d) => d <= today).pop(), coming: days.find((d) => d > today) };
}

/** Lessons in a row up to today that `counts` accepts (today itself may still be open). */
function runUpTo(days, today, counts) {
    let run = 0;
    for (const d of days) {
        if (counts(d)) run += 1;
        else if (d !== today) run = 0;
    }
    return run;
}

/** @returns {Record<string, { have: number, need: number, next: string, near: number }>} */
export function sealOutlook(ids = [], facts = {}, earned = {}) {
    const today = facts.today || '';
    const month = monthOf(today);
    const awards = (facts.awards || []).filter((a) => a?.date && Number(a.stars) > 0 && a.date <= today);
    const starsOn = new Map();
    awards.forEach((a) => starsOn.set(a.date, (starsOn.get(a.date) || 0) + Number(a.stars)));
    const lessons = [...new Set(facts.lessons || [])].filter((d) => d <= today).sort();
    const kept = facts.trackedFrom ? lessons.filter((d) => d >= facts.trackedFrom) : lessons;
    const absent = new Set(facts.absences || []);
    const trials = (facts.trials || []).filter((t) => t?.date && t.pct !== null && t.pct !== '' && Number.isFinite(Number(t.pct)))
        .map((t) => ({ ...t, pct: Number(t.pct), type: t.type === 'dictation' ? 'dictation' : 'test' }))
        .sort((a, b) => (a.date < b.date ? -1 : 1));
    // Lessons whose attendance is settled: today counts only once a star proves the child is there.
    const settled = kept.filter((d) => d !== today || starsOn.has(d) || absent.has(d));

    const look = (id) => {
        if (id.startsWith('virtue_')) return step(`One star for ${LABEL[id.slice(7)]}`, 0.55);
        if (id.startsWith('path_')) return id === 'path_choose' ? step('Choose a Hero Path', 0.4) : step('Reach level 1 on the path', 0.35);
        if (id === 'guild_sorted') return step('Meet the Sorting Ceremony', 0.35);
        if (id.startsWith('guild_')) {
            const need = facts.young ? 8 : 10;
            const have = Math.floor(awards.filter((a) => monthOf(a.date) === month).reduce((n, a) => n + Number(a.stars), 0));
            return counted(have, need, `${plural(Math.max(1, need - have), 'more star', 'more stars')} this month`);
        }
        switch (id) {
            case 'four_winds': {
                const has = new Set(awards.filter((a) => monthOf(a.date) === month).map((a) => a.reason));
                const missing = VIRTUES.filter((v) => !has.has(v));
                return counted(4 - missing.length, 4, `${listOf(missing.map((v) => LABEL[v]))} this month`);
            }
            case 'steadfast': {
                const have = runUpTo(settled, today, (d) => !absent.has(d));
                return counted(have, 10, `${plural(Math.max(1, 10 - have), 'more lesson', 'more lessons')} in a row`);
            }
            case 'open_hand': return step("Give a classmate a Hero's Boon", 0.4);
            case 'oathkeeper': return step('Keep one Ember Oath', 0.3);
            case 'quiz_champion': return step('Win a Quiz of the Week', 0.15);
            case 'personal_best': {
                const of = (type) => trials.filter((t) => t.type === type);
                const type = of('dictation').length > of('test').length ? 'dictation' : 'test';
                const mine = of(type);
                if (mine.length < 2) return counted(mine.length, 3, `${plural(2 - mine.length, `more ${type}`, `more ${type}s`)}, then beat the best`);
                return { have: 2, need: 3, next: `Beat the best ${type}, ${Math.round(Math.max(...mine.map((t) => t.pct)))}%`, near: 0.5 };
            }
            case 'quill_rising': {
                const last = trials[trials.length - 1];
                return last ? step(`${Math.min(100, Math.ceil(last.pct + 10))}% or more on the next ${last.type}`, last.pct > 90 ? 0.1 : 0.4) : step('A first test or dictation', 0.2);
            }
            case 'quill_bright': {
                const best = trials.length ? Math.max(...trials.map((t) => t.pct)) : 0;
                return step('85% on a test or dictation', Math.min(0.6, best / 140));
            }
            case 'quill_golden': {
                let run = 0;
                trials.forEach((t) => { run = t.pct >= 90 ? run + 1 : 0; });
                return counted(run, 3, `${plural(3 - Math.min(run, 2), 'more trial', 'more trials')} in a row at 90%`);
            }
            case 'quill_star': return step('One star for Excellence', 0.45);
            case 'hearth_return': {
                const last = settled[settled.length - 1];
                return last && absent.has(last) ? step('A star in the first lesson back', 0.95) : step('Waits for a first lesson back', 0.02);
            }
            case 'hearth_full_moon': {
                const days = settled.filter((d) => monthOf(d) === month);
                if (days.some((d) => absent.has(d))) return step('Every lesson of next month', 0.05);
                return step(days.length ? 'Every lesson so far this month. Keep going' : 'Every lesson of this month', Math.min(0.85, (Number(today.slice(8)) / 31) * 0.85));
            }
            case 'wild_candle': {
                const days = (facts.occasions || []).filter((o) => /^\d{2}-\d{2}$/.test(o)).map((o) => around(o, today));
                const open = days.some(({ last }) => last && daysBetween(last, today) <= 7
                    && !lessons.some((d) => d >= last && d < today && !absent.has(d)));
                if (open) return step('A star in this very lesson', 0.95);
                const soon = days.map((d) => d.coming).filter(Boolean).sort()[0];
                return soon ? step(`A star in the lesson after ${sealDateLabel(soon)}`, daysBetween(today, soon) <= 14 ? 0.7 : 0.05) : step('A star on a special day', 0.05);
            }
            case 'wild_familiar': return step('The egg is still warm', 0.4);
            case 'wild_early_light': return step('The first star of a lesson', 0.4);
            case 'wild_bright_day': {
                const best = Math.floor(starsOn.get(today) || 0);
                return best ? counted(best, 3, `${plural(Math.max(1, 3 - best), 'more star', 'more stars')} today`) : step('Three stars in one lesson', 0.3);
            }
            case 'wild_story_hero': return step('Be Hero of the Day', 0.3);
            case 'wild_generous': {
                const have = (facts.boonsGiven || []).length;
                return counted(have, 3, `${plural(Math.max(1, 3 - have), "more Hero's Boon", "more Hero's Boons")} to give`);
            }
            case 'wild_kindred': return step("A Hero's Boon from a classmate", 0.25);
            case 'wild_chain': {
                const have = runUpTo(lessons.filter((d) => d !== today || starsOn.has(d) || absent.has(d)), today, (d) => !absent.has(d) && starsOn.has(d));
                return counted(have, 5, `${plural(Math.max(1, 5 - have), 'more lesson', 'more lessons')} in a row with a star`);
            }
            case 'wild_training': return step('A star at the Training Grounds', 0.35);
            case 'wild_collector': {
                const have = Number(facts.inventoryCount) || 0;
                return counted(have, 3, `${plural(Math.max(1, 3 - have), 'more keepsake', 'more keepsakes')} in the satchel`);
            }
            default: return null;
        }
    };

    const out = {};
    ids.forEach((id) => {
        if (earned[id] || !getSeal(id)) return;
        const seen = look(id);
        if (seen) out[id] = seen;
    });
    return out;
}

/**
 * The seals a class can press very soon, closest first and never two for the same hero: what a teacher can act on
 * in this lesson. Seals about marks or an absence stay out, because the whole class may be looking.
 * @param {{ student: object, outlook: object }[]} rows
 */
export function sealsWithinReach(rows = [], { limit = 6, from = 0.55 } = {}) {
    return rows.map(({ student, outlook }) => {
        const best = Object.entries(outlook || {})
            .filter(([id, o]) => !isQuietSeal(id) && o.near >= from)
            .sort(([a, x], [b, y]) => y.near - x.near || Number(Boolean(getSeal(b).rare)) - Number(Boolean(getSeal(a).rare)))[0];
        return best ? { student, seal: getSeal(best[0]), ...best[1] } : null;
    }).filter(Boolean)
        .sort((a, b) => b.near - a.near || String(a.student.name).localeCompare(String(b.student.name)))
        .slice(0, limit);
}
