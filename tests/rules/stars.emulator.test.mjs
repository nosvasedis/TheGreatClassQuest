// Stars and Gold as the database keeps them: the real award, undo, Logbook and Star Manager code (db/actions), the real
// rules, the emulator. Every test ends on the sums, because a wrong sum is what a child would notice.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, openEmulator, shown } from '../helpers/appOnEmulator.mjs';

const YEAR = '2026-2027';
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const teacher = { uid: 'teacher', name: 'Ms. Papadaki' };
const two = (n) => String(n).padStart(2, '0');
const monthOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
const dmy = (d) => `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
const now = new Date();
const TODAY = dmy(now);
const LAST = new Date(now.getFullYear(), now.getMonth() - 1, 15);

let school; let state; let stars; let manager;
const kid = { id: 'kid', name: 'Maria', classId: 'c1', enrollmentStatus: 'active', createdBy: teacher, schoolYearKey: YEAR, activeSchoolYearKey: YEAR };
const score = (more = {}) => ({ totalStars: 10, monthlyStars: 4, gold: 6, inventory: [], lastMonthlyResetDate: `${monthOf(now)}-01`, createdBy: teacher, schoolYearKey: YEAR, activeSchoolYearKey: YEAR, ...more });

if (process.env.FIRESTORE_EMULATOR_HOST) {
    before(async () => {
        school = await openEmulator('demo-gcq-stars');
        state = await loadApp('state.js');
        stars = await loadApp('db/actions/stars.js');
        manager = await loadApp('db/actions/starManagerWrites.js');
    });
    beforeEach(async () => {
        await school.clear();
        school.signIn('teacher');
        shown.length = 0;
        await school.fill({
            '/user_profiles/teacher': { role: 'teacher', status: 'active' }, '/appConfig/subscription': { tier: 'pro' },
            'school_year_state/current': { activeYearKey: YEAR, status: 'active' },
            'classes/c1': { createdBy: teacher, schoolYearKey: YEAR }, 'students/kid': kid, 'student_scores/kid': score(),
        });
        for (const [key, value] of Object.entries({
            currentUserId: 'teacher', currentUserRole: 'teacher', currentTeacherName: teacher.name, schoolYearState: { activeYearKey: YEAR },
            allStudents: [kid], allStudentScores: [{ id: 'kid', ...score() }], allQuestEvents: [], allAwardLogs: [], todaysAwardLogs: {}, todaysStars: {}, reigningHero: null,
        })) state.set(key, value);
    });
    after(async () => { await school?.close(); });
}

const sums = async () => { const s = await school.read('student_scores/kid'); return { total: s.totalStars, month: s.monthlyStars, gold: s.gold }; };
const failures = () => shown.filter(([, name, args]) => name === 'showToast' && args[1] === 'error').map(([, , args]) => args[0]);

run('stars given, changed and taken back leave every sum as it was before', async () => {
    assert.deepEqual(await stars.setStudentStarsForToday('kid', 2, 'teamwork'), { stars: 2, reason: 'teamwork' });
    assert.deepEqual(await sums(), { total: 12, month: 6, gold: 8 });
    await stars.setStudentStarsForToday('kid', 3, 'creativity');
    assert.deepEqual(await sums(), { total: 13, month: 7, gold: 9 });
    const rows = await school.list('award_log');
    assert.equal(rows.length, 1, 'a changed mind is the same row of the Logbook');
    assert.deepEqual([rows[0].stars, rows[0].appliedStarCredit, rows[0].reason, rows[0].schoolYearKey], [3, 3, 'creativity', YEAR]);
    await stars.setStudentStarsForToday('kid', 0, null);
    assert.deepEqual(await sums(), { total: 10, month: 4, gold: 6 });
    assert.deepEqual([await school.list('award_log'), await school.list('today_stars')], [[], []]);
    assert.deepEqual(failures(), []);
});

run('quick taps are saved in their order, and the Hero\'s Boon is given once, although the screen has not caught up', async () => {
    state.set('reigningHero', kid);
    const answers = await Promise.all([1, 3, 2].map((n) => stars.setStudentStarsForToday('kid', n, 'respect')));
    assert.deepEqual(answers.map((a) => a.stars), [2, 3, 2], 'the first stars of the day bring one more');
    assert.deepEqual(await sums(), { total: 12, month: 6, gold: 8 });
    assert.equal((await school.list('today_stars')).length, 1);
    await stars.setStudentStarsForToday('kid', 0, null);
    assert.deepEqual(await sums(), { total: 10, month: 4, gold: 6 });
});

run('the first stars of a new month put the finished month away', async () => {
    const old = score({ monthlyStars: 9, lastMonthlyResetDate: `${monthOf(LAST)}-01` });
    await school.fill({ 'student_scores/kid': old });
    state.set('allStudentScores', [{ id: 'kid', ...old }]);
    await stars.setStudentStarsForToday('kid', 2, 'teamwork');
    assert.deepEqual(await sums(), { total: 12, month: 2, gold: 8 });
    const kept = await school.read(`student_scores/kid/monthly_history/${monthOf(LAST)}`);
    assert.deepEqual([kept.stars, kept.schoolYearKey], [9, YEAR]);
});

run('an award that cannot be saved changes nothing, and the teacher is told whose', async (t) => {
    t.mock.method(console, 'error', () => {});
    await school.fill({ 'student_scores/kid': score({ createdBy: { uid: 'colleague' }, activeSchoolYearKey: '2025-2026', schoolYearKey: '2025-2026' }), 'students/kid': { ...kid, createdBy: { uid: 'colleague' }, schoolYearKey: '2025-2026', activeSchoolYearKey: '2025-2026' } });
    assert.equal(await stars.setStudentStarsForToday('kid', 2, 'teamwork'), false);
    assert.deepEqual(await sums(), { total: 10, month: 4, gold: 6 });
    assert.match(failures().at(-1), /Maria/);
    assert.deepEqual([await school.list('award_log'), await school.list('today_stars')], [[], []]);
});

run('a row deleted in the Logbook takes back its stars, and opens today\'s cloud again', async () => {
    await stars.setStudentStarsForToday('kid', 3, 'focus');
    const [row] = await school.list('award_log');
    await stars.handleDeleteAwardLog(row.id);
    const { total, month } = await sums();
    assert.deepEqual([total, month], [10, 4]);
    assert.deepEqual([await school.list('award_log'), await school.list('today_stars')], [[], []]);
});

run('a row of a finished month is taken back from that month, never from this one', async () => {
    await school.fill({
        'award_log/old': { studentId: 'kid', classId: 'c1', teacherId: 'teacher', stars: 2, appliedStarCredit: 2, reason: 'focus', date: dmy(LAST), createdBy: teacher, schoolYearKey: YEAR },
        [`student_scores/kid/monthly_history/${monthOf(LAST)}`]: { stars: 9, month: monthOf(LAST), schoolYearKey: YEAR },
    });
    await stars.handleDeleteAwardLog('old');
    assert.deepEqual(await sums(), { total: 8, month: 4, gold: 6 });
    assert.equal((await school.read(`student_scores/kid/monthly_history/${monthOf(LAST)}`)).stars, 7);
});

run('stars the Star Manager adds go to the month of their lesson', async () => {
    await school.fill({ [`student_scores/kid/monthly_history/${monthOf(LAST)}`]: { stars: 9, month: monthOf(LAST), schoolYearKey: YEAR } });
    const done = await manager.addMissedStars({ students: [kid, { id: 'nobody', classId: 'c1' }], logDate: LAST, stars: 2, reason: 'respect', now });
    assert.deepEqual(done.added, ['kid']);
    assert.deepEqual(done.failed.map((f) => f.id), ['nobody'], 'one that fails stops nobody else');
    assert.deepEqual(await sums(), { total: 12, month: 4, gold: 6 });
    assert.equal((await school.read(`student_scores/kid/monthly_history/${monthOf(LAST)}`)).stars, 11);
});

run('the Star Manager too puts a finished month away before it adds the first stars of a new one', async () => {
    await school.fill({ 'student_scores/kid': score({ monthlyStars: 9, lastMonthlyResetDate: `${monthOf(LAST)}-01` }) });
    await manager.addMissedStars({ students: [kid], logDate: now, stars: 2, reason: 'respect', now });
    assert.deepEqual(await sums(), { total: 12, month: 2, gold: 6 });
    assert.equal((await school.read(`student_scores/kid/monthly_history/${monthOf(LAST)}`)).stars, 9);
});

run('a Star Manager row of today is never taken for the day\'s own award', async () => {
    await manager.addMissedStars({ students: [kid], logDate: now, stars: 2, reason: 'respect', now });
    state.set('allAwardLogs', await school.list('award_log'));
    await stars.setStudentStarsForToday('kid', 1, 'teamwork');
    assert.deepEqual((await school.list('award_log')).map((r) => r.stars).sort(), [1, 2]);
    await stars.setStudentStarsForToday('kid', 0, null);
    assert.deepEqual((await school.list('award_log')).map((r) => [r.stars, r.date]), [[2, TODAY]], 'the mended stars stay');
    const { total, month } = await sums();
    assert.deepEqual([total, month], [12, 6]);
});

run('a form filled in before new stars arrived never wipes them', async () => {
    await stars.setStudentStarsForToday('kid', 2, 'teamwork');
    const form = { studentId: 'kid', values: { today: 0, monthly: 20, total: 30 } };
    await assert.rejects(manager.setStudentStarCounts({ ...form, baseline: { today: 0, monthly: 4, total: 10 } }), { name: 'StarCountsChangedError' });
    assert.deepEqual(await sums(), { total: 12, month: 6, gold: 8 });
    const [row] = await school.list('today_stars');
    state.set('todaysStars', { kid: { docId: row.id, stars: 2 } });
    await manager.setStudentStarCounts({ ...form, baseline: { today: 2, monthly: 6, total: 12 } });
    assert.deepEqual(await sums(), { total: 30, month: 20, gold: 8 });
    assert.deepEqual(await school.list('today_stars'), []);
});
