// Whole-class awards (Training Grounds bonus, Showdown, Quiz of the Week) against the real rules.
// Each hero's score costs rule lookups (their student record), and Firestore allows 20 per
// request, so a whole class in one transaction is refused. The app writes 5 heroes at a time.
// Run: node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-gcq "node --test tests/rules/class-award-groups.emulator.test.cjs"
const { before, beforeEach, after, test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc, runTransaction, serverTimestamp, increment, setLogLevel } = require('firebase/firestore');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = 'artifacts/great-class-quest/public/data';
const YEAR = '2026-2027';
const CLASS_SIZE = 14;
const ids = Array.from({ length: CLASS_SIZE }, (_, i) => `hero-${i + 1}`);
const rulesTest = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
let env;
setLogLevel('silent');

if (process.env.FIRESTORE_EMULATOR_HOST) before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gcq-awards',
    firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') },
  });
});

if (process.env.FIRESTORE_EMULATOR_HOST) beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'user_profiles/teacher'), { role: 'teacher', status: 'active' });
    await setDoc(doc(db, 'appConfig/subscription'), { tier: 'elite', secretaryAccess: false, parentAccess: true });
    await setDoc(doc(db, `${DATA}/school_year_state/current`), { activeYearKey: YEAR, nextYearKey: '2027-2028', status: 'active' });
    await setDoc(doc(db, `${DATA}/classes/class-1`), { createdBy: { uid: 'teacher' }, schoolYearKey: YEAR });
    for (const id of ids) {
      await setDoc(doc(db, `${DATA}/students/${id}`), {
        name: id, classId: 'class-1', schoolYearKey: YEAR, activeSchoolYearKey: YEAR,
        createdBy: { uid: 'teacher' }, enrollmentStatus: 'active',
      });
      // Last month's counter, so the award also files November (the Dec 4 case).
      await setDoc(doc(db, `${DATA}/student_scores/${id}`), {
        createdBy: { uid: 'teacher' }, activeSchoolYearKey: YEAR, inventory: [],
        totalStars: 30, monthlyStars: 20, gold: 12, lastMonthlyResetDate: '2026-11-01',
      });
    }
  });
});

after(async () => { await env?.cleanup(); });

/** The same writes awardTrainingBonusToClass makes for each hero. */
function awardHeroes(db, heroIds) {
  return runTransaction(db, async (tx) => {
    const refs = heroIds.map((id) => doc(db, `${DATA}/student_scores/${id}`));
    const logs = heroIds.map((id) => doc(db, `${DATA}/award_log/tg_story_test_${id}`));
    const snaps = [];
    for (let i = 0; i < refs.length; i++) snaps.push([await tx.get(refs[i]), await tx.get(logs[i])]);
    heroIds.forEach((id, i) => {
      if (snaps[i][1].exists()) return;
      tx.set(doc(db, `${DATA}/student_scores/${id}/monthly_history/2026-11`), { stars: 20, month: '2026-11', schoolYearKey: YEAR });
      tx.update(refs[i], { lastMonthlyResetDate: '2026-12-01', totalStars: 30.5, monthlyStars: 0.5, gold: 12.5, starsByReason: { training_grounds: 0.5 }, heroLevel: 0 });
      tx.set(logs[i], {
        studentId: id, classId: 'class-1', teacherId: 'teacher', stars: 0.5, appliedStarCredit: 0.5,
        reason: 'story_weaver', date: '04-12-2026', createdAt: serverTimestamp(),
        createdBy: { uid: 'teacher', name: 'Mr. Teacher' }, schoolYearKey: YEAR,
      });
    });
  });
}

rulesTest('a whole class of 14 in one transaction is refused (the reported error)', async () => {
  const db = env.authenticatedContext('teacher').firestore();
  await assertFails(awardHeroes(db, ids));
});

rulesTest('the same class in groups of 5 saves, and a second run pays nobody twice', async () => {
  const db = env.authenticatedContext('teacher').firestore();
  for (let i = 0; i < ids.length; i += 5) await assertSucceeds(awardHeroes(db, ids.slice(i, i + 5)));
  for (let i = 0; i < ids.length; i += 5) await assertSucceeds(awardHeroes(db, ids.slice(i, i + 5)));
});

rulesTest('a group of 5 plus a class-wide paid mark still fits', async () => {
  const db = env.authenticatedContext('teacher').firestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), `${DATA}/quiz_of_the_week/class-1`), { createdBy: { uid: 'teacher' }, schoolYearKey: YEAR, status: 'live' });
  });
  const quizRef = doc(db, `${DATA}/quiz_of_the_week/class-1`);
  await assertSucceeds(runTransaction(db, async (tx) => {
    await tx.get(quizRef);
    const group = ids.slice(0, 5);
    const snaps = await Promise.all(group.map((id) => tx.get(doc(db, `${DATA}/student_scores/${id}`))));
    group.forEach((id, i) => {
      tx.set(doc(db, `${DATA}/student_scores/${id}/monthly_history/2026-11`), { stars: 20, month: '2026-11', schoolYearKey: YEAR });
      tx.update(snaps[i].ref, { totalStars: increment(1), monthlyStars: 1, lastMonthlyResetDate: '2026-12-01', gold: 13 });
      tx.set(doc(db, `${DATA}/award_log/quiz_${id}`), { studentId: id, classId: 'class-1', teacherId: 'teacher', stars: 1, reason: 'quiz_of_the_week', createdAt: serverTimestamp(), createdBy: { uid: 'teacher' }, schoolYearKey: YEAR });
    });
    tx.set(quizRef, { quizRewards: { paidIds: group }, updatedAt: serverTimestamp() }, { merge: true });
  }));
});
