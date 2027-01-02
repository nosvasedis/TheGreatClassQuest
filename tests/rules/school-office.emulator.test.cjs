// The School Office on the server: the real Cloud Functions (functions/index.js) against the Firestore and Auth
// emulators. Closing a year, placing and releasing students, the nightly job that must never delete anybody, the
// teacher list and the one-time Secretary link. Part of `npm run test:emulator`.
process.env.GCLOUD_PROJECT = 'demo-gcq-office';
delete process.env.FIREBASE_CONFIG;
const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

const ROOT = 'artifacts/great-class-quest/public/data';
const YEAR = '2026-2027'; const NEXT = '2027-2028';
const emulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
// Without its emulator the Admin SDK would ask Google's real sign-in service, so nothing starts then.
if (emulated && !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('The Auth emulator is not running: start these tests with npm run test:emulator.');
const run = emulated ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const FUNCTIONS = path.resolve(__dirname, '..', '..', 'functions');
const fromFunctions = (name) => require(require.resolve(name, { paths: [FUNCTIONS] }));

// The functions talk to Firestore over REST, and that client signs every call. Here each is signed as the emulator's owner.
const { GoogleAuth, OAuth2Client } = require(require.resolve('google-auth-library', { paths: [path.dirname(require.resolve('google-gax', { paths: [FUNCTIONS] }))] }));
const owner = new OAuth2Client();
owner.setCredentials({ access_token: 'owner', expiry_date: Date.now() + 864e5 });
GoogleAuth.prototype.getClient = async () => owner;

let api; let db; let auth; let Timestamp;
const call = (name, uid, data = {}) => api[name].run({ auth: uid ? { uid, token: {} } : null, data, rawRequest: {} });
const fill = (docs) => Promise.all(Object.entries(docs).map(([at, data]) => db.doc(at.startsWith('/') ? at.slice(1) : `${ROOT}/${at}`).set(data)));
const read = async (at) => (await db.doc(`${ROOT}/${at}`).get()).data();
const papadaki = { uid: 'papadaki', name: 'Ms. Papadaki' }; const reed = { uid: 'reed', name: 'Mr. Reed' };

if (emulated) {
  before(() => {
    api = require(path.join(FUNCTIONS, 'index.js'));
    db = fromFunctions('firebase-admin/firestore').getFirestore();
    Timestamp = fromFunctions('firebase-admin/firestore').Timestamp;
    auth = fromFunctions('firebase-admin/auth').getAuth();
  });
  beforeEach(async () => {
    await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-gcq-office/databases/(default)/documents`, { method: 'DELETE' });
    await fill({
      '/appConfig/subscription': { tier: 'elite' },
      '/user_profiles/office': { role: 'secretary', status: 'active' }, '/user_profiles/papadaki': { role: 'teacher', status: 'active', displayName: 'Ms. Papadaki' }, '/user_profiles/reed': { role: 'teacher', status: 'active', displayName: 'Mr. Reed' },
      'school_roles/secretary': { uid: 'office', status: 'active' },
      'school_year_state/current': { activeYearKey: YEAR, nextYearKey: NEXT, closeDate: '2026-06-10', rolloverStatus: 'active' },
      'classes/owls': { name: 'Owls', questLevel: 'B', createdBy: papadaki, schoolYearKey: YEAR, status: 'active' },
      'students/maria': { name: 'Maria', classId: 'owls', createdBy: papadaki, enrollmentStatus: 'active', guildId: 'phoenix', heroClass: 'Guardian', schoolYearKey: YEAR, activeSchoolYearKey: YEAR },
      'student_scores/maria': { totalStars: 80, monthlyStars: 7, gold: 42, heroLevel: 2, heroSkills: ['a'], starsByReason: { respect: 30 }, heroOfDayWins: 3, inventory: [{ id: 'hat' }], createdBy: papadaki, activeSchoolYearKey: YEAR },
    });
  });
  after(() => db?.terminate());
}

run('a year closes only for the Secretary, with the words typed, and not before its day', async () => {
  const close = { closingYearKey: YEAR, nextYearKey: NEXT, confirmation: `CLOSE ${YEAR}` };
  await assert.rejects(call('closeSchoolYear', 'papadaki', close), { code: 'permission-denied' });
  await assert.rejects(call('closeSchoolYear', null, close), { code: 'unauthenticated' });
  await assert.rejects(call('closeSchoolYear', 'office', { ...close, confirmation: 'close' }), { code: 'invalid-argument' });
  await db.doc(`${ROOT}/school_year_state/current`).update({ closeDate: `${new Date().getFullYear() + 1}-06-10` });
  await assert.rejects(call('closeSchoolYear', 'office', close), { code: 'failed-precondition' });
  assert.equal((await read('student_scores/maria')).gold, 42);
  assert.equal((await read('students/maria')).classId, 'owls');
});

run('a closed year is kept whole, and everybody begins the next one from nothing', async () => {
  await fill({
    'guild_scores/phoenix': { guildName: 'Phoenix', totalGlory: 500, totalStars: 90, memberIds: ['maria'], memberCount: 1 },
    'fortune_wheel_log/spin': { classId: 'owls', weekKey: '2026-W40', schoolYearKey: YEAR, results: [] },
    'award_log/row': { studentId: 'maria', stars: 2, schoolYearKey: YEAR }, 'today_stars/t': { studentId: 'maria', stars: 2 },
    [`school_years/2028-2029`]: { label: '2028-2029', status: 'planned', endsAt: '2029-06-22' },
  });
  const close = { closingYearKey: YEAR, nextYearKey: NEXT, confirmation: `CLOSE ${YEAR}` };
  assert.equal((await call('closeSchoolYear', 'office', close)).ok, true);

  const kept = await read(`student_year_snapshots/maria_${YEAR}`);
  assert.deepEqual([kept.totalStars, kept.goldAtClose, kept.heroLevel, kept.heroOfDayWinsAtClose, kept.className, kept.guildId, kept.schoolYearKey], [80, 42, 2, 3, 'Owls', 'phoenix', YEAR]);
  assert.equal((await read(`guild_year_snapshots/phoenix_${YEAR}`)).totalGlory, 500);
  const score = await read('student_scores/maria');
  assert.deepEqual([score.totalStars, score.monthlyStars, score.gold, score.heroLevel, score.heroOfDayWins, score.heroSkills, score.inventory, score.activeSchoolYearKey], [0, 0, 0, 0, 0, [], [], NEXT]);
  assert.equal(score.starsByReason, undefined, 'an empty map would be merged into the old one and keep its stars');
  const student = await read('students/maria');
  assert.deepEqual([student.classId, student.enrollmentStatus, student.previousClassId, student.previousClassName, student.previousTeacher.uid, student.guildId], [null, 'pendingPlacement', 'owls', 'Owls', 'papadaki', 'phoenix']);
  const guild = await read('guild_scores/phoenix');
  assert.deepEqual([guild.totalGlory, guild.memberIds], [0, []]);
  assert.equal((await read('classes/owls')).status, 'archived');
  // The closed year's own records stay where they are; only today's scratch rows go.
  assert.ok(await read('fortune_wheel_log/spin'));
  assert.ok(await read('award_log/row'));
  assert.equal(await read('today_stars/t'), undefined);
  const state = await read('school_year_state/current');
  assert.deepEqual([state.activeYearKey, state.nextYearKey, state.lastClosedYearKey, state.rolloverStatus], [NEXT, '2028-2029', YEAR, 'september_setup']);
  assert.equal((await read('school_years/2028-2029')).endsAt, '2029-06-22', 'a year the office has planned already is left as it is');

  // Pressed again (a slow answer, a second tab): the new year's first stars are safe.
  await db.doc(`${ROOT}/student_scores/maria`).update({ totalStars: 3, gold: 3 });
  assert.equal((await call('closeSchoolYear', 'office', close)).alreadyCompleted, true);
  assert.equal((await read('student_scores/maria')).gold, 3);
});

run('in September a teacher seats a student in a class of their own, with nothing left over from last year', async () => {
  await fill({
    'classes/foxes': { name: 'Foxes', questLevel: 'C', createdBy: reed, schoolYearKey: NEXT, status: 'active' },
    'students/maria': { name: 'Maria', classId: null, createdBy: papadaki, enrollmentStatus: 'pendingPlacement', guildId: 'phoenix', activeSchoolYearKey: NEXT },
  });
  const place = { classId: 'foxes', studentIds: ['maria'] };
  await assert.rejects(call('allocateReturningStudents', 'papadaki', place), { code: 'permission-denied' });
  assert.deepEqual(await call('allocateReturningStudents', 'reed', place), { ok: true, placedCount: 1 });
  const student = await read('students/maria');
  assert.deepEqual([student.classId, student.enrollmentStatus, student.createdBy.uid, student.guildId], ['foxes', 'active', 'reed', 'phoenix']);
  const score = await read('student_scores/maria');
  assert.deepEqual([score.gold, score.heroLevel, score.heroSkills, score.heroOfDayWins, score.starsByReason, score.createdBy.uid, score.activeSchoolYearKey], [0, 0, [], 0, undefined, 'reed', NEXT]);
  await assert.rejects(call('allocateReturningStudents', 'reed', place), { code: 'failed-precondition' }, 'nobody is seated twice');
});

run('a student who changes class during the year keeps this year\'s progress', async () => {
  await fill({
    'classes/foxes': { name: 'Foxes', questLevel: 'C', createdBy: reed, schoolYearKey: YEAR, status: 'active' },
    'ember_oaths/oath': { studentId: 'maria', classId: 'owls', teacherId: 'papadaki', schoolYearKey: YEAR, createdBy: papadaki },
  });
  await assert.rejects(call('releaseStudentToPlacement', 'reed', { studentId: 'maria' }), { code: 'permission-denied' });
  await call('releaseStudentToPlacement', 'papadaki', { studentId: 'maria' });
  let student = await read('students/maria');
  assert.deepEqual([student.classId, student.enrollmentStatus, student.previousClassId, student.previousClassName, student.releasedYearKey], [null, 'pendingPlacement', 'owls', 'Owls', YEAR]);
  await call('allocateReturningStudents', 'reed', { classId: 'foxes', studentIds: ['maria'] });
  student = await read('students/maria');
  assert.deepEqual([student.classId, student.releasedYearKey], ['foxes', undefined]);
  const score = await read('student_scores/maria');
  assert.deepEqual([score.totalStars, score.gold, score.heroLevel, score.starsByReason, score.createdBy.uid], [80, 42, 2, { respect: 30 }, 'reed']);
  assert.equal((await read('ember_oaths/oath')).teacherId, 'reed', 'their promises go with them');
});

run('a former student is never deleted by the night, whatever date an older version left on them', async (t) => {
  t.mock.method(console, 'log', () => {});
  await fill({ 'students/gone': { name: 'Gone', enrollmentStatus: 'inactive', purgeAfterAt: Timestamp.fromMillis(1000) } });
  await api.purgeLeftSchoolStudents.run({});
  assert.deepEqual(await read('students/gone'), { name: 'Gone', enrollmentStatus: 'inactive' });
  assert.ok(await read('student_scores/maria'));
});

run('the class desk lists the teachers of its own school, for its Secretary only', async () => {
  await fill({
    '/user_profiles/elsewhere': { role: 'teacher', status: 'active', displayName: 'Other school', schoolId: 'alpha' },
    '/user_profiles/left': { role: 'teacher', status: 'disabled', displayName: 'Left' }, '/user_profiles/mum': { role: 'parent', status: 'active', displayName: 'Mum' },
  });
  const { teachers } = await call('listSchoolTeachers', 'office');
  assert.deepEqual(teachers.sort((a, b) => a.uid.localeCompare(b.uid)), [{ uid: 'papadaki', name: 'Ms. Papadaki' }, { uid: 'reed', name: 'Mr. Reed' }]);
  await assert.rejects(call('listSchoolTeachers', 'papadaki'), { code: 'permission-denied' });
});

run('a Secretary link works once, for one person, and only before its time is up', async () => {
  const token = crypto.randomBytes(32).toString('base64url');
  const link = (more) => ({ tokenHash: crypto.createHash('sha256').update(token).digest('hex'), purpose: 'founding', status: 'pending', expiresAt: Timestamp.fromMillis(Date.now() + 60000), ...more });
  const claim = (username, more) => call('activateSecretaryAdmin', null, { token, username, password: crypto.randomUUID(), displayName: 'Office', schoolName: 'Our School', ...more });
  await fill({ 'admin_bootstrap/secretary': link() });
  await assert.rejects(claim('desk1'), { code: 'failed-precondition' }, 'the school has a Secretary already');
  await db.doc(`${ROOT}/school_roles/secretary`).delete();
  await fill({ 'admin_bootstrap/secretary': link({ expiresAt: Timestamp.fromMillis(Date.now() - 1000) }) });
  await assert.rejects(claim('desk1'), { code: 'permission-denied' });
  await fill({ 'admin_bootstrap/secretary': link() });
  await assert.rejects(claim('desk1', { token: crypto.randomBytes(32).toString('base64url') }), { code: 'permission-denied' });
  await assert.rejects(claim('desk1', { schoolName: '' }), { code: 'invalid-argument' }, 'a mistake in the form does not use the link up');

  const both = await Promise.allSettled([claim('desk1'), claim('desk2')]);
  const [won] = both.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1, 'two people at once: one of them');
  assert.equal((await read('school_roles/secretary')).uid, won.uid);
  assert.equal((await db.doc(`user_profiles/${won.uid}`).get()).data().role, 'secretary');
  assert.equal((await auth.getUser(won.uid)).displayName, 'Office');
  const used = await read('admin_bootstrap/secretary');
  assert.deepEqual([used.status, used.tokenHash], ['consumed', undefined]);
  await assert.rejects(claim('desk3'), { code: 'permission-denied' });
  assert.equal((await auth.listUsers()).users.length, 1, 'no half-made account is left behind');
});

run('every function keeps inside the free allowance, and the nightly jobs run when they should', () => {
  const jobs = {}; const light = new Set();
  for (const [name, { __endpoint: endpoint }] of Object.entries(api)) {
    assert.equal(endpoint.platform, 'gcfv2', name);
    assert.ok(!(Number(endpoint.minInstances) > 0), `${name}: nothing is kept warm`);
    if (name === 'reconcileSpecialQuestEffects') continue; // one short write per finished Special Quest; on the defaults
    assert.ok(endpoint.maxInstances >= 1 && endpoint.maxInstances <= 20, `${name}: a runaway browser must never run up a bill`);
    assert.equal(endpoint.cpu, 1, name);
    const heavy = endpoint.timeoutSeconds > 60 || endpoint.scheduleTrigger;
    // Long work never shares an instance's memory with anybody; short calls do, or a full class opening the app would
    // wake an instance each.
    if (heavy) assert.equal(endpoint.concurrency, 1, name);
    else light.add(endpoint.concurrency);
    if (endpoint.scheduleTrigger) jobs[name] = [endpoint.scheduleTrigger.schedule, endpoint.scheduleTrigger.timeZone];
  }
  assert.ok(light.has(16), [...light].join());
  assert.deepEqual(jobs, {
    maintainShopStock: ['10 0 * * *', 'Europe/Athens'],
    // Next month's Market, in a run of its own just after the painting allowance is renewed.
    prepareShopStock: ['30 0 * * *', 'UTC'],
    purgeLeftSchoolStudents: ['every 24 hours', 'Europe/Athens'],
    ...(api.stripeSummerPause ? { stripeSummerPause: jobs.stripeSummerPause } : {}),
  });
});
