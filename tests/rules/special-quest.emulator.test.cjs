/**
 * Runs the real features/specialQuestService.js against the emulator and the real rules:
 * start → play → reward → undo. Only app state and the Guild / Familiar follow-ups are stand-ins.
 * Part of `npm run test:emulator`.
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
// The emulator stamps every award with the real time of today, so the scores' month has to be the real one too: with a
// month written here the undo checks began to fail on the first day of the next one.
const MONTH = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`;
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const students = Array.from({ length: 16 }, (_, i) => ({ id: `kid-${i}`, name: `Kid ${i}`, classId: 'c1', enrollmentStatus: 'active' }));
const event = { id: 'ev1', type: 'vocabulary_vault', classId: 'c1', dateKey: DAY, status: 'scheduled', schemaVersion: 2, goalSpec: { target: 5 }, rewardSpec: { starsPerRecipient: 1 } };

let env;
let service;
let db;
let appState;

async function loadService(connection = db, tag = '', overrides = {}) {
  const engine = await import(pathToFileURL(path.join(ROOT, 'features/specialQuestEngine.js')).href);
  const { withActiveScoreYear, withSchoolYear } = await import(pathToFileURL(path.join(ROOT, 'utils/schoolYear.js')).href);
  const { planMonthlyRollover, monthIsInCounter, monthStartOf } = await import(pathToFileURL(path.join(ROOT, 'features/monthlyStarsCore.mjs')).href);
  const slot = `__questHarness${tag.replace(/\W/g, '')}`;
  globalThis[slot] = {
    ...sdk, ...engine, monthIsInCounter, monthStartOf, db: connection, withSchoolYear, withActiveScoreYear,
    state: {
      get: (key) => appState[key],
      subscribe: () => () => {},
      getActiveSchoolYearKey: () => YEAR,
    },
    dataPath: (sub) => `${DATA}/${sub}`,
    datesMatch: (a, b) => String(a) === String(b),
    getStartOfMonthString: () => MONTH,
    getLiveYearGold: (data) => Number(data.gold) || 0,
    getLiveYearGoldContextFromState: () => ({}),
    updateGuildScores: async () => {},
    reconcileFamiliarLifecycle: async () => {},
    monthlyStarsChange: (_tx, _id, score, delta) => {
      const plan = planMonthlyRollover(score, MONTH);
      return { ...plan.stamp, monthlyStars: plan.stale ? plan.base + delta : sdk.increment(delta) };
    },
    ...overrides,
  };
  const source = fs.readFileSync(path.join(ROOT, 'features/specialQuestService.js'), 'utf8').replace(/\r\n/g, '\n');
  const names = [...source.matchAll(/^import (?:\{([^}]+)\}|\* as (\w+)) from .*$/gm)].flatMap((m) => (m[2] ? [m[2]] : m[1].split(',').map((n) => n.trim())));
  const body = `const { ${names.join(', ')} } = globalThis.${slot};\n${source.replace(/^import .*$/gm, '')}`;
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
          sdk.setDoc(sdk.doc(admin, `${DATA}/student_scores/${s.id}`), { totalStars: 10, monthlyStars: 4, gold: 6, lastMonthlyResetDate: MONTH, inventory: [], createdBy, schoolYearKey: YEAR, activeSchoolYearKey: YEAR }),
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
  await assert.rejects(service.completeQuestRun(event, { recipientIds: chosen }), /already been given/, 'a second press pays nobody twice');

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

const winQuest = async () => {
  let live = await service.startQuestRun(event);
  for (let i = 0; i < 5; i += 1) live = await service.updateQuestProgress('ev1', 'increment', { runVersion: live.runVersion });
};
const asAdmin = (work) => env.withSecurityRulesDisabled((context) => work(context.firestore()));
const totals = () => Promise.all(students.map(async (s) => { const d = await scoreOf(s.id); return [d.totalStars, d.monthlyStars, d.gold]; }));
const runDoc = async () => (await sdk.getDoc(sdk.doc(db, `${DATA}/quest_event_runs/ev1`))).data();
const START = students.map(() => [10, 4, 6]);

run('two devices completing together with different children pay one list, and undo takes it all back', async () => {
  await winQuest();
  const lists = [['kid-1', 'kid-2', 'kid-3'], ['kid-3', 'kid-4', 'kid-5', 'kid-6']];
  // A second signed-in device, with its own Firestore connection.
  const second = await loadService(env.authenticatedContext('teacher').firestore(), 'device2');
  const results = await Promise.allSettled([service.completeQuestRun(event, { recipientIds: lists[0] }), second.completeQuestRun(event, { recipientIds: lists[1] })]);
  assert.ok(results.some((r) => r.status === 'fulfilled'));
  const saved = (await runDoc()).finalRecipientIds;
  assert.ok(lists.some((l) => JSON.stringify(l) === JSON.stringify(saved)), 'one of the two lists won');
  const paid = (await totals()).map((t, i) => (t[0] > 10 ? `kid-${i}` : null)).filter(Boolean);
  assert.deepEqual(paid, saved, 'nobody outside the winning list is paid');
  for (const id of saved) assert.equal((await scoreOf(id)).gold, 7);
  await service.reverseQuestCompletion('ev1');
  assert.deepEqual(await totals(), START);
});

run('undo also takes back an award that is missing from the saved list', async () => {
  await winQuest();
  const { actionId } = await service.completeQuestRun(event, { recipientIds: ['kid-1'] });
  await asAdmin(async (admin) => {
    const row = (await sdk.getDoc(sdk.doc(admin, `${DATA}/award_log/${actionId}__kid-1`))).data();
    await sdk.setDoc(sdk.doc(admin, `${DATA}/award_log/${actionId}__kid-9`), { ...row, studentId: 'kid-9' });
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/student_scores/kid-9`), { totalStars: 11, monthlyStars: 5, gold: 7 });
  });
  await service.reverseQuestCompletion('ev1');
  assert.deepEqual(await totals(), START);
});

run('an undo that cannot work takes nothing from anybody', async () => {
  await winQuest();
  await service.completeQuestRun(event, { recipientIds: ['kid-1', 'kid-2', 'kid-3'] });
  const before = await totals();
  await asAdmin((admin) => sdk.updateDoc(sdk.doc(admin, `${DATA}/students/kid-3`), { 'createdBy.uid': 'someone-else' }));
  await assert.rejects(service.reverseQuestCompletion('ev1'), /moved to another teacher/);
  await asAdmin(async (admin) => {
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/students/kid-3`), { 'createdBy.uid': 'teacher' });
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/student_scores/kid-3`), { gold: 0 });
  });
  await assert.rejects(service.reverseQuestCompletion('ev1'), /already spent/);
  before[3][2] = 0;
  assert.deepEqual(await totals(), before);
  assert.equal((await runDoc()).status, 'completed');
});

run('an undo cut off half-way is never left completed, and finishes when the app opens again', async () => {
  await winQuest();
  await service.completeQuestRun(event, { recipientIds: ['kid-1', 'kid-2', 'kid-3'] });
  // kid-3 becomes unwritable right after the checks, as if the connection dropped there.
  const real = globalThis.__questHarness.runTransaction;
  let calls = 0;
  const flaky = await loadService(db, 'flaky', { runTransaction: async (...args) => {
    calls += 1;
    if (calls === 2) await asAdmin((admin) => sdk.updateDoc(sdk.doc(admin, `${DATA}/students/kid-3`), { 'createdBy.uid': 'someone-else' }));
    return real(...args);
  } });
  await assert.rejects(flaky.reverseQuestCompletion('ev1'), /1 of 3 children.*Finish Undo/);
  assert.equal((await runDoc()).status, 'reversing');
  assert.equal((await scoreOf('kid-1')).totalStars, 10);
  assert.equal((await scoreOf('kid-3')).totalStars, 11);
  await asAdmin(async (admin) => {
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/students/kid-3`), { 'createdBy.uid': 'teacher' });
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/student_scores/kid-3`), { gold: 0 }); // spent meanwhile
  });
  appState.allTeachersClasses = [{ id: 'c1' }];
  await service.reconcilePendingQuestEffects();
  assert.equal((await runDoc()).status, 'reversed');
  const expected = START.map((t) => [...t]); expected[3][2] = 0;
  assert.deepEqual(await totals(), expected);
});

run('an undo in a later month takes the stars from the month they were given in', async () => {
  const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`; // the award rows carry today's server time
  await winQuest();
  await service.completeQuestRun(event, { recipientIds: ['kid-1', 'kid-2'] });
  await asAdmin(async (admin) => {
    // kid-1 already has stars of the next month; kid-2 has none yet, so the counter still holds the old month.
    await sdk.setDoc(sdk.doc(admin, `${DATA}/student_scores/kid-1/monthly_history/${month}`), { stars: 5, month, schoolYearKey: YEAR });
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/student_scores/kid-1`), { monthlyStars: 2, totalStars: 13, lastMonthlyResetDate: '2099-01-01' });
    await sdk.updateDoc(sdk.doc(admin, `${DATA}/student_scores/kid-2`), { lastMonthlyResetDate: `${month}-01` });
  });
  await service.reverseQuestCompletion('ev1');
  const one = await scoreOf('kid-1');
  assert.deepEqual([one.monthlyStars, one.totalStars, one.gold], [2, 12, 6], 'the new month is untouched');
  assert.ok(one.historyChangedAt);
  assert.equal((await sdk.getDoc(sdk.doc(db, `${DATA}/student_scores/kid-1/monthly_history/${month}`))).data().stars, 4);
  assert.equal((await scoreOf('kid-2')).monthlyStars, 4);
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
