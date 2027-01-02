// Classes, students, guilds and the Fortune's Wheel as they are saved: the real db/actions code, the real rules, the emulator.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, openEmulator, shown } from '../helpers/appOnEmulator.mjs';

const YEAR = '2026-2027';
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const teacher = { uid: 'teacher', name: 'Ms. Papadaki' }; const reed = { uid: 'reed', name: 'Mr. Reed' };
let school; let state; let classes; let students; let guilds;
const as = (uid, role, name) => { school.signIn(uid); for (const [key, value] of Object.entries({ currentUserId: uid, currentUserRole: role, currentTeacherName: name })) state.set(key, value); };

if (process.env.FIRESTORE_EMULATOR_HOST) {
    before(async () => {
        school = await openEmulator('demo-gcq-classes');
        state = await loadApp('state.js');
        classes = await loadApp('db/actions/classes.js');
        students = await loadApp('db/actions/students.js');
        guilds = await loadApp('db/actions/guilds.js');
    });
    beforeEach(async () => {
        await school.clear();
        shown.length = 0;
        const own = { createdBy: teacher, schoolYearKey: YEAR, activeSchoolYearKey: YEAR };
        await school.fill({
            '/user_profiles/teacher': { role: 'teacher', status: 'active' }, '/user_profiles/reed': { role: 'teacher', status: 'active' }, '/user_profiles/office': { role: 'secretary', status: 'active' },
            '/appConfig/subscription': { tier: 'elite' }, 'school_roles/secretary': { uid: 'office', status: 'active' },
            'school_year_state/current': { activeYearKey: YEAR, status: 'active' }, 'classes/c1': own,
            'students/kid': { ...own, name: 'Maria', classId: 'c1', enrollmentStatus: 'active' }, 'student_scores/kid': { ...own, totalStars: 10, monthlyStars: 4, gold: 6, inventory: [] },
        });
        as('teacher', 'teacher', teacher.name);
        for (const [key, value] of Object.entries({ schoolYearState: { activeYearKey: YEAR }, allSchoolClasses: [], allStudents: [{ id: 'kid', name: 'Maria', classId: 'c1' }], allStudentScores: [{ id: 'kid', totalStars: 10 }] })) state.set(key, value);
    });
    after(async () => { await school?.close(); });
}

run('a class and a student the Secretary makes belong to the chosen teacher, who can work with them', async () => {
    as('office', 'secretary', 'The Office');
    const classId = await classes.createClass({ name: 'Foxes', questLevel: 'B', createdBy: reed });
    const studentId = await students.createStudent({ name: 'Nikos', classId, createdBy: reed });
    const [made, student, score] = [await school.read(`classes/${classId}`), await school.read(`students/${studentId}`), await school.read(`student_scores/${studentId}`)];
    assert.deepEqual([made.createdBy, made.schoolYearKey, made.status], [reed, YEAR, 'active']);
    assert.deepEqual([student.createdBy, student.classId, student.activeSchoolYearKey], [reed, classId, YEAR]);
    assert.deepEqual([score.createdBy, score.gold, score.totalStars, score.activeSchoolYearKey], [reed, 0, 0, YEAR]);
    as('reed', 'teacher', reed.name);
    await classes.updateClassDetails(classId, { name: 'Silver Foxes', questLevel: 'B' });
    assert.equal((await school.read(`classes/${classId}`)).name, 'Silver Foxes');
});

run('a teacher\'s own class is theirs without saying so, and a class needs a name and a league', async () => {
    const classId = await classes.createClass({ name: 'Owls', questLevel: 'A' });
    assert.deepEqual((await school.read(`classes/${classId}`)).createdBy, teacher);
    assert.equal(await classes.createClass({ name: 'No league' }), null);
    assert.equal((await school.list('classes')).length, 2);
});

run('a guild is for life: the first one stays, whatever is asked later', async () => {
    await guilds.assignStudentToGuild('kid', 'phoenix_rising');
    const [first] = await school.list('guild_scores');
    const student = await school.read('students/kid');
    assert.ok(student.guildId, 'sorted');
    state.set('allStudents', [{ id: 'kid', ...student }]);
    for (const other of (await loadApp('features/guilds.js')).GUILD_IDS) await guilds.assignStudentToGuild('kid', other);
    assert.equal((await school.read('students/kid')).guildId, student.guildId);
    const all = await school.list('guild_scores');
    assert.deepEqual([all.length, all[0].memberIds, all[0].memberCount], [1, ['kid'], 1]);
    assert.ok(first.memberIds.includes('kid'));
});

run('the Fortune\'s Wheel turns once a week for a class, and last year\'s turns do not count', async () => {
    assert.equal(await guilds.hasSpunThisWeek('c1'), false);
    await guilds.saveFortuneWheelResult('c1', [{ guildId: 'phoenix_rising', segmentId: 'x' }]);
    assert.equal(await guilds.hasSpunThisWeek('c1'), true);
    assert.equal(await guilds.hasSpunThisWeek('c2'), false);
    const [spin] = await school.list('fortune_wheel_log');
    await school.fill({ 'fortune_wheel_log/old': { ...spin, classId: 'c2', schoolYearKey: '2025-2026' } });
    assert.equal(await guilds.hasSpunThisWeek('c2'), false);
    assert.deepEqual((await guilds.getYearWheelLog(['c1', 'c2'])).map((s) => s.classId), ['c1']);
    state.set('schoolYearState', {});
    assert.equal(await guilds.hasSpunThisWeek('c1'), true, 'while the year is not known the wheel stays shut');
});
