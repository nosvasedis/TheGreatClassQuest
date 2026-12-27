// League Archive preview: the real window on a made-up school, no Firebase.
// /league-archive-preview.html[?league=Junior B][&journal=1][&fail=stars|goals|all][&slow=1][&empty=1]
import * as state from '../state.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { leagueArchiveModalHTML } from '../templates/modals/leagueArchive.js';
import { openLeagueArchive } from '../ui/modals/leagueArchive.js';

const params = new URLSearchParams(location.search);
document.body.insertAdjacentHTML('beforeend', leagueArchiveModalHTML);
applySubscriptionPreview({ tier: 'elite' });

const now = new Date();
const startYear = params.has('empty') ? now.getFullYear() + (now.getMonth() >= 8 ? 0 : -1) : now.getFullYear() - (now.getMonth() >= 9 ? 0 : 1);
const yearKey = `${startYear}-${startYear + 1}`;
const startsAt = params.has('empty') ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01` : `${startYear}-09-07`;
state.setAllSchoolYears([{ id: yearKey, startsAt, endsAt: `${startYear + 1}-06-25` }]);
state.setSchoolYearState({ activeYearKey: yearKey });

// name, logo, league, weekly days, heroes, level now, share of the goal by month (Sep, Oct, Nov, …), months the Portal opened, mine
const SCHOOL = [
    ['Star Owls', '🦉', 'Junior B', ['1', '3'], 12, 2, [1.04, 1.32, 0.97], ['09', '10'], true],
    ['Moon Foxes', '🦊', 'Junior B', ['2', '4'], 11, 1, [0.92, 1.11, 0.96], ['10'], false],
    ['River Otters', '🦦', 'Junior B', ['1', '4'], 13, 1, [0.71, 0.88, 1.18], ['11'], false],
    ['Sky Whales', '🐋', 'Junior B', ['2', '5'], 9, 0, [0.42, 0.64, 0.66], [], false],
    ['Brave Badgers', '🦡', 'Junior B', ['3', '5'], 10, 0, [0.38, 0.33, 0.52], [], false],
    ['Tiny Turtles', '🐢', 'Junior B', ['1', '5'], 6, 0, [0.22, 0.18, 0], [], false],
    ['Dragon Riders', '🐉', 'A', ['1', '3'], 14, 3, [1.02, 1.55, 1.21], ['09', '10', '11'], true],
    ['Storm Eagles', '🦅', 'A', ['2', '4'], 12, 2, [0.99, 0.86, 1.07], ['09'], false],
    ['Forest Bears', '🐻', 'A', ['2', '5'], 12, 0, [0.58, 0.74, 0.61], [], false],
    ['Little Acorns', '🌰', 'Pre-Junior', ['1', '3'], 8, 0, [0.63, 0.91, 0.79], [], false],
    ['Busy Bees', '🐝', 'Pre-Junior', ['2', '4'], 8, 0, [0.66, 0.84, 0.79], [], true]
];
const monthKeyOf = (i) => `${startYear + (i > 3 ? 1 : 0)}-${String(((8 + i) % 12) + 1).padStart(2, '0')}`;
const goalOf = (heroes, level) => Math.round(heroes * (18 + level * 2.5));
const students = [];
const totals = {};
const questHistory = [];
const classes = SCHOOL.map(([name, logo, questLevel, scheduleDays, heroes, difficultyLevel, shares, crossed, mine], n) => {
    const id = `c${n}`;
    for (let s = 0; s < heroes; s += 1) students.push({ id: `${id}-s${s}`, name: `Hero ${s + 1}`, classId: id });
    const teamQuestBonuses = {};
    let level = difficultyLevel - crossed.length;
    const mapJournal = {};
    Array.from({ length: 10 }, (_, i) => {
        const key = monthKeyOf(i);
        const share = shares[i % 3] * (i > 2 ? 0.9 : 1);
        const goal = goalOf(heroes, level);
        const stars = Math.round(goal * share);
        const gift = share > 0 && (n + i) % 3 === 0 ? 10 : 0;
        if (gift) teamQuestBonuses[key] = gift;
        totals[key] ||= {};
        for (let s = 0; s < heroes; s += 1) totals[key][`${id}-s${s}`] = Math.floor((stars - gift) / heroes) + (s < (stars - gift) % heroes ? 1 : 0);
        if (i < 3 && crossed.includes(key.slice(5))) { questHistory.push({ classId: id, monthKey: key, goalTarget: goal, starsEarned: goal }); level += 1; }
        mapJournal[key] = { ...(share >= 0.3 ? { silver: { date: `${key}-08` } } : {}), ...(share >= 0.6 ? { gold: { date: `${key}-17` } } : {}), ...(share >= 0.85 ? { crystal: { date: `${key}-24` } } : {}) };
        return key;
    });
    return { id, name, logo, questLevel, scheduleDays, difficultyLevel, teamQuestBonuses, mapJournal, mine };
});
state.setAllSchoolClasses(classes);
state.setAllTeachersClasses(classes.filter((c) => c.mine));
state.setAllStudents(students);
state.setAllStudentScores(students.map((s) => ({ id: s.id, monthlyStars: 0, totalStars: 0 })));
state.set('schoolHolidayRanges', [
    { name: 'Ohi Day', start: `${startYear}-10-28`, end: `${startYear}-10-28` },
    { name: 'Polytechnio', start: `${startYear}-11-17`, end: `${startYear}-11-17` },
    { name: 'Christmas holidays', start: `${startYear}-12-24`, end: `${startYear + 1}-01-07` }
]);
state.set('allScheduleOverrides', [{ classId: 'c0', date: `09-11-${startYear}`, type: 'cancelled' }]);

const fail = params.get('fail');
const read = async (rows, kind) => {
    if (params.has('slow')) await new Promise((resolve) => { setTimeout(resolve, 2500); });
    if (fail === kind) throw new Error('Made-up failure');
    return rows;
};
// November was announced before some stars were put right: the archive keeps what the ceremony said.
const ANNOUNCED = [['c2', 276, 234], ['c1', 217, 197], ['c0', 268, 245], ['c4', 98, 180], ['c3', 77, 142], ['c5', 0, 123]];
const ceremony = (monthKey) => (monthKey === monthKeyOf(2) ? [{
    status: 'completed', schoolYearKey: yearKey, monthKey, questLeague: 'Junior B', mode: 'classic_arena',
    classResults: ANNOUNCED.map(([id, score, goal], i) => {
        const c = classes.find((item) => item.id === id);
        const teamBonus = c.teamQuestBonuses[monthKey] || 0;
        return { id, name: c.name, logo: c.logo, score, goal, rank: i + 1, crossed: id === 'c2', studentStars: score - (score ? teamBonus : 0), teamBonus: score ? teamBonus : 0, studentCount: students.filter((s) => s.classId === id).length };
    })
}] : []);
const reads = {
    monthLogs: () => read([], 'stars'),
    managerLogs: () => read([], 'manager'),
    monthTotals: (monthKey) => read(totals[monthKey] || {}, 'totals'),
    questHistory: () => read(questHistory, 'goals'),
    ceremonies: (monthKey) => read(ceremony(monthKey), 'ceremonies')
};
const open = () => openLeagueArchive({ league: params.get('league'), journal: params.has('journal'), classId: params.has('journal') ? 'c6' : '', reads });
window.__openArchive = open;
open();
