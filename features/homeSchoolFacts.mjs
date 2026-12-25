// Home's living facts, worked out from what the app already has loaded: the school's numbers,
// the race to the Crystal Portal, what is coming soon, this week's story and the one next thing to do.
// Pure (no app state, no DOM), so tests/home-school-facts.test.js can check every sum by hand.
import { liveMonthlyStars } from './monthlyStarsCore.mjs';
import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';
import { clockMinutes, formatSpan } from '../mobile/homeTimeline.mjs';

const DAY = 86400000;
const half = (n) => Math.round((Number(n) || 0) * 2) / 2;
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);

/** The heroes who are at school now: in a class that runs, and not marked as having left. */
export function heroesAtSchool(students = [], classes = []) {
    const running = new Set(classes.map((c) => c.id));
    return students.filter((s) => s.enrollmentStatus !== 'inactive' && running.has(s.classId));
}

/**
 * The school's numbers. Stars and gold count only the heroes who are at school, so the parts
 * always add up to the class totals a teacher sees on the other tabs.
 */
export function schoolNumbers({ students = [], classes = [], scores = [], awardLogs = [], todayKey = '', goldOf = (s) => s?.gold, now = new Date() } = {}) {
    const heroes = heroesAtSchool(students, classes);
    const ids = new Set(heroes.map((s) => s.id));
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    let monthStars = 0; let gold = 0;
    scores.forEach((score) => {
        if (!ids.has(score.id)) return;
        monthStars += liveMonthlyStars(score, monthStart);
        gold += Math.max(0, Number(goldOf(score)) || 0);
    });
    let todayStars = 0; const shining = new Set();
    awardLogs.forEach((log) => {
        if (log.date !== todayKey || !ids.has(log.studentId)) return;
        const stars = getAwardLogMonthlyStarCredit(log);
        todayStars += stars;
        if (stars > 0) shining.add(log.studentId);
    });
    return { heroes: heroes.length, monthStars: half(monthStars), gold: Math.round(gold), todayStars: half(Math.max(0, todayStars)), todayHeroes: shining.size };
}

/** 1240 → "1,240"; 9.5 → "9.5". */
export function formatCount(n) {
    return half(n).toLocaleString('en-GB', { maximumFractionDigits: 1 });
}

/**
 * The race to the Portal: every class by how much of its own goal it has reached. The leaders
 * come first; the teacher's best class always has a place, even when it is further back.
 */
export function raceBoard(entries = [], { limit = 5 } = {}) {
    const ranked = entries
        .filter((e) => e.goal > 0 && e.heroes > 0)
        .map((e) => ({ ...e, percent: (e.stars / e.goal) * 100 }))
        .sort((a, b) => b.percent - a.percent || b.stars - a.stars || String(a.name).localeCompare(String(b.name)))
        .map((e, i) => ({ ...e, place: i + 1 }));
    const top = ranked.slice(0, limit);
    const mine = ranked.find((e) => e.mine);
    if (mine && !top.includes(mine)) top[top.length - 1] = mine;
    // Never 100 before the goal is really reached.
    return top.map((e) => ({ ...e, percent: e.percent >= 100 ? Math.floor(e.percent) : Math.min(99, Math.round(e.percent)) }));
}

/** "Today", "Tomorrow", "Friday" (this week) or "in 8 days". */
export function whenLabel(inDays, date) {
    if (inDays <= 0) return 'Today';
    if (inDays === 1) return 'Tomorrow';
    if (inDays < 7 && date) return date.toLocaleDateString('en-GB', { weekday: 'long' });
    return `in ${inDays} days`;
}

/** Birthdays and name days in the next days ('YYYY-MM-DD' or 'MM-DD' at the end of the text). */
export function upcomingFeasts(students = [], now = new Date(), days = 14) {
    const start = noon(now); const out = [];
    students.forEach((s) => {
        [['birthday', '🎂', "'s birthday"], ['nameday', '🎈', "'s name day"]].forEach(([field, icon, words]) => {
            const m = /(\d{2})-(\d{2})$/.exec(String(s[field] || ''));
            if (!m) return;
            let at = new Date(start.getFullYear(), Number(m[1]) - 1, Number(m[2]), 12);
            if (at < start) at = new Date(start.getFullYear() + 1, Number(m[1]) - 1, Number(m[2]), 12);
            const inDays = Math.round((at - start) / DAY);
            if (inDays <= days) out.push({ icon, title: `${firstName(s.name)}${words}`, inDays, when: whenLabel(inDays, at), studentId: s.id });
        });
    });
    return out;
}

/** Everything coming soon, nearest first, each thing once. */
export function comingSoon(items = [], limit = 5) {
    const seen = new Set();
    return items
        .filter((x) => x && x.title && Number.isFinite(x.inDays) && x.inDays >= 0)
        .sort((a, b) => a.inDays - b.inDays)
        .filter((x) => { const key = `${x.title}|${x.inDays}`; if (seen.has(key)) return false; seen.add(key); return true; })
        .slice(0, limit);
}

/**
 * What makes today different, said once: its name for the bunting over the village and its few words
 * for the paper under the greeting. `rest` is utils/scheduleEmptyState.js's day without lessons;
 * `info` is utils/schoolCalendar.mjs#describeSchoolDay for a day with them. Null on a plain day.
 */
export function dayOnTheGreen({ rest = null, info = null, nextLesson = '' } = {}) {
    if (rest) {
        return {
            name: (rest.kind === 'weekend' && rest.eyebrow) || rest.title || 'No lessons today', icon: rest.icon || '⛺', scene: rest.scene || 'holiday', words: rest.message || '',
            next: nextLesson ? { label: rest.scene === 'summer' ? 'Quests resume' : 'Next lessons', when: nextLesson } : null
        };
    }
    const special = info?.headline?.key && !info.closure ? info.headline : null;
    const edge = info?.closure ? null : info?.breakEdge;
    if (!special && !edge) return null;
    const back = edge?.edge === 'back-from';
    const about = edge ? (back ? `Welcome back from ${edge.range?.name || 'the break'}!` : `These are the last lessons before ${edge.range?.name || 'the break'}.`) : '';
    const opened = special && ['closure', 'local'].includes(special.kind);
    return {
        name: special?.name || (back ? 'Welcome back' : ''), icon: special?.icon || (back ? '🔔' : '🎒'), scene: special ? special.theme || 'celebration' : 'celebration',
        words: [special && (opened ? 'A holiday, but your school is open today.' : special.blurb), about].filter(Boolean).join(' '), next: null
    };
}

/** A day the village celebrates: a hero's birthday or name day, or a special day that is not one to remember quietly. */
export function isFeastDay({ day = null, soon = [] } = {}) {
    const quiet = day?.scene === 'remembrance';
    return !quiet && (Boolean(day?.name) || soon.some((x) => x.inDays <= 0 && (x.icon === '🎂' || x.icon === '🎈')));
}

/** The newest diary page of the last seven days, the teacher's own classes first. */
export function storyOfTheWeek(logs = [], { classes = [], mineIds = new Set(), parseDate, now = new Date() } = {}) {
    const today = noon(now).getTime();
    const known = new Map(classes.map((c) => [c.id, c]));
    const recent = logs
        .map((log) => ({ log, at: noon(new Date(parseDate(log.date))).getTime(), mine: mineIds.has(log.classId) }))
        .filter((x) => x.log.text && known.has(x.log.classId) && Number.isFinite(x.at) && x.at <= today && today - x.at < 7 * DAY)
        .sort((a, b) => b.mine - a.mine || b.at - a.at);
    return recent[0] ? { log: recent[0].log, cls: known.get(recent[0].log.classId), date: new Date(recent[0].at) } : null;
}

/**
 * The one next thing to do with no class chosen, from today's lessons
 * (rows of mobile/homeTimeline.mjs#describeLessonTimeline).
 */
export function nextSchoolStep(rows = [], { mineIds = new Set(), writtenIds = new Set(), now = new Date(), canWrite = true } = {}) {
    const mine = rows.filter((r) => mineIds.has(r.cls.id));
    if (!mine.length) return null;
    const on = mine.find((r) => r.status === 'now');
    if (on) return { kind: 'now', cls: on.cls, lead: 'With you now', detail: on.label, button: 'Go in', act: 'enter' };
    const minutes = now.getHours() * 60 + now.getMinutes();
    const next = mine.find((r) => r.status === 'later' && r.start != null);
    if (next) return { kind: 'next', cls: next.cls, lead: 'Your next lesson', detail: `${next.cls.timeStart} · in ${formatSpan(next.start - minutes)}`, button: 'Get ready', act: 'enter' };
    const untold = canWrite ? mine.find((r) => r.status === 'past' && !writtenIds.has(r.cls.id)) : null;
    if (untold) return { kind: 'tell', cls: untold.cls, lead: 'Lessons are done', detail: "today's story is not written yet", button: 'Write it', act: 'diary' };
    return { kind: 'done', cls: null, lead: 'All done for today', detail: 'Well done, and see you soon!', button: '', act: '' };
}

/** The one next thing to do in a class: roll call as the lesson starts, then stars, then the diary. */
export function nextClassStep({ row = null, away = 0, starsToday = 0, written = false, now = new Date(), canWrite = true, nextLesson = '' } = {}) {
    if (!row) return { kind: 'rest', lead: nextLesson ? `Next lesson: ${nextLesson}` : 'No lesson today', button: 'See the class', act: 'roster' };
    const minutes = now.getHours() * 60 + now.getMinutes();
    const start = row.start ?? clockMinutes(row.cls?.timeStart);
    const end = row.end ?? (start == null ? null : start + 60);
    if (row.status === 'later') {
        const wait = start == null ? '' : ` in ${formatSpan(start - minutes)}`;
        return { kind: 'before', lead: `The lesson starts${wait}`, button: 'Plan it', act: 'plan' };
    }
    const ending = row.status === 'past' || (end != null && end - minutes <= 10);
    if (ending && canWrite && !written) return { kind: 'tell', lead: row.status === 'past' ? 'The lesson is over' : `${formatSpan(end - minutes)} left`, button: 'Write the story', act: 'diary' };
    if (row.status === 'past') return { kind: 'done', lead: 'The lesson is over. Well done!', button: 'See the class', act: 'roster' };
    if (!away && !starsToday && start != null && minutes - start < 20) return { kind: 'roll', lead: 'The lesson is on. Who is here?', button: 'Roll call', act: 'attendance' };
    return { kind: 'stars', lead: `The lesson is on, ${formatSpan((end ?? minutes) - minutes)} left`, button: 'Award stars', act: 'stars' };
}
