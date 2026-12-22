/**
 * Runs the real features/specialQuestService.js against the emulator and the real rules:
 * start → play → reward → undo. Only app state and the Guild / Familiar follow-ups are stand-ins.
 * Part of `npm run test:rules`.
 */
const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const sdk = require('firebase/firestore');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = 'artifacts/great-class-quest/public/data';
const YEAR = '2026-2027';
const DAY = '2026-12-22';
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : () => {};
const students = Array.from({ length: 16 }, (_, i) => ({ id: `kid-${i}`, name: `Kid ${i}`, classId: 'c1', enrollmentStatus: 'active' }));
const event = { id: 'ev1', type: 'vocabulary_vault', classId: 'c1', dateKey: DAY, status: 'scheduled', schemaVersion: 2, goalSpec: { target: 5 }, rewardSpec: { starsPerRecipient: 1 } };

let env;
let service;
let db;
let appState;

async function loadService() {
  const engine = await import(pathToFileURL(path.join(ROOT, 'features/specialQuestEngine.js')).href);
  const { withActiveScoreYear, withSchoolYear } = await import(pathToFileURL(path.join(ROOT, 'utils/schoolYear.js')).href);
  const { planMonthlyRollover } = await import(pathToFileURL(path.join(ROOT, 'features/monthlyStarsCore.mjs')).href);
  globalThis.__questHarness = {
    ...sdk, ...engine, db, withSchoolYear, withActiveScoreYear,
    state: {
      get: (key) => appState[key],
      subscribe: () => () => {},
      getActiveSchoolYearKey: () => YEAR,
    },
    dataPath: (sub) => `${DATA}/${sub}`,
    datesMatch: (a, b) => String(a) === String(b),
    getStartOfMonthString: () => '2026-12-01',
    getLiveYearGold: (data) => Number(data.gold) || 0,
    getLiveYearGoldContextFromState: () => ({}),
    updateGuildScores: async () => {},
    reconcileFamiliarLifecycle: async () => {},
    monthlyStarsChange: (_tx, _id, score, delta) => {
      const plan = planMonthlyRollover(score, '2026-12-01');
      return { ...plan.stamp, monthlyStars: plan.stale ? plan.base + delta : sdk.increment(delta) };
    },
  };
  const source = fs.readFileSync(path.join(ROOT, 'features/specialQuestService.js'), 'utf8').replace(/\r\n/g, '\n');
  const names = [...source.matchAll(/^import (?:\{([^}]+)\}|\* as (\w+)) from .*$/gm)].flatMap((m) => (m[2] ? [m[2]] : m[1].split(',').map((n) => n.trim())));
  const body = `const { ${names.join(', ')} } = globalThis.__questHarness;\n${source.replace(/^import .*$/gm, '')}`;
  return import(`data:text/javascript,${encodeURIComponent(body)}`);
}

if (process.env.FIRESTORE_EMULATOR_HOST) {
  sdk.setLogLevel('silent');
  before(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-gcq-quests',
      firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') },
    });
    db = env.authenticatedContext('teacher').firestore();
    service = await loadService();
  });
  beforeEach(async () => {
    await env.clearFirestore();
    appState = { currentUserId: 'teacher', currentTeacherName: 'Teacher', allStudents: students, allAttendanceRecords: [], allQuestEvents: [event] };
    await env.withSecurityRulesDisabled(async (context) => {
      const admin = context.firestore();
      const createdBy = { uid: 'teacher' };
      await Promise.all([
        sdk.setDoc(sdk.doc(admin, 'user_profiles/teacher'), { role: 'teacher', status: 'active' }),
        sdk.setDoc(sdk.doc(admin, 'appConfig/subscription'), { tier: 'pro' }),
        sdk.setDoc(sdk.doc(admin, `${DATA}/school_year_state/current`), { activeYearKey: YEAR, status: 'active' }),
        sdk.setDoc(sdk.doc(admin, `${DATA}/classes/c1`), { createdBy, schoolYearKey: YEAR }),
        ...students.flatMap((s) => [
          sdk.setDoc(sdk.doc(admin, `${DATA}/students/${s.id}`), { ...s, createdBy, schoolYearKey: YEAR, activeSchoolYearKey: YEAR }),
          sdk.setDoc(sdk.doc(admin, `${DATA}/student_scores/${s.id}`), { totalStars: 10, monthlyStars: 4, gold: 6, lastMonthlyResetDate: '2026-12-01', inventory: [], createdBy, schoolYearKey: YEAR, activeSchoolYearKey: YEAR }),
        ]),
      ]);
    });
  });
  after(async () => { await env?.cleanup(); });
}

const scoreOf = async (id) => (await sdk.getDoc(sdk.doc(db, `${DATA}/student_scores/${id}`))).data();

run('a whole class can start, finish, be rewarded for and undo a Special Quest', async () => {
  let live = await service.startQuestRun(event);
  assert.equal(live.status, 'active');
  assert.equal(live.eligibleStudentIds.length, 16);
  await assert.rejects(service.completeQuestRun(event, {}), /Complete the quest goal/);
  for (let i = 0; i < 5; i += 1) live = await service.updateQuestProgress('ev1', 'increment', { runVersion: live.runVersion });
  assert.equal(live.progress.completed, true);
  assert.equal(live.status, 'active', 'reaching the goal does not give the reward by itself');

  const chosen = students.slice(1).map((s) => s.id);
  const result = await service.completeQuestRun(event, { recipientIds: chosen });
  assert.equal(result.totalStars, 15);
  assert.deepEqual([(await scoreOf('kid-1')).totalStars, (await scoreOf('kid-1')).monthlyStars, (await scoreOf('kid-1')).gold], [11, 5, 7]);
  assert.equal((await scoreOf('kid-0')).totalStars, 10, 'an unticked child gets nothing');

  const awards = async () => (await sdk.getDocs(sdk.query(sdk.collection(db, `${DATA}/award_log`), sdk.where('eventId', '==', 'ev1')))).size;
  assert.equal(await awards(), 15);
  await assert.rejects(service.completeQuestRun(event, { recipientIds: chosen }), /Complete the quest goal/, 'a second press pays nobody twice');

  await service.reverseQuestCompletion('ev1');
  assert.equal(await awards(), 0, 'the undone stars leave the star record too');
  assert.deepEqual([(await scoreOf('kid-1')).totalStars, (await scoreOf('kid-1')).gold], [10, 6]);
  assert.equal((await service.startQuestRun(event)).status, 'reversed', 'an undone quest still opens');
});

run('a reward cut off half-way finishes on the next press, paying nobody twice', async () => {
  let live = await service.startQuestRun(event);
  for (let i = 0; i < 5; i += 1) live = await service.updateQuestProgress('ev1', 'increment', { runVersion: live.runVersion });
  const setKid = (data) => env.withSecurityRulesDisabled((context) => sdk.setDoc(sdk.doc(context.firestore(), `${DATA}/students/kid-3`), data, { merge: true }));
  await setKid({ createdBy: { uid: 'someone-else' } }); // the rules refuse this child's score
  await assert.rejects(service.completeQuestRun(event, { recipientIds: ['kid-1', 'kid-2', 'kid-3'] }), /1 of 3 children/);
  await setKid({ createdBy: { uid: 'teacher' } });
  const result = await service.completeQuestRun(event, { recipientIds: ['kid-3'] });
  assert.deepEqual(result.recipientIds, ['kid-1', 'kid-2', 'kid-3'], 'the list is fixed once paying has begun');
  for (const id of result.recipientIds) assert.equal((await scoreOf(id)).totalStars, 11);
});

run('only children absent on the quest day are left out', async () => {
  appState.allAttendanceRecords = [
    { studentId: 'kid-0', classId: 'c1', date: DAY },
    { studentId: 'kid-1', classId: 'c1', date: '2026-12-15' },
  ];
  const live = await service.startQuestRun(event);
  assert.deepEqual(live.excludedStudentIds, ['kid-0']);
});

run('an unfinished quest blocks another one the same day, but not on a later day', async () => {
  await service.startQuestRun(event);
  await assert.rejects(service.startQuestRun({ ...event, id: 'ev2', type: 'grammar_guardians' }), /already running/);
  assert.equal((await service.startQuestRun({ ...event, id: 'ev3', dateKey: '2026-12-29' })).status, 'active');
});
