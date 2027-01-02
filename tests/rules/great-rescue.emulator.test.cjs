/**
 * Runs the real features/rescue/rescue.js against the emulator and the real rules: missions of two teachers' classes,
 * the shared record, and the Gold of a class of 24. Part of `npm run test:emulator`.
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
const ID = 'carnival_2026';
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const kids = (classId, n) => Array.from({ length: n }, (_, i) => ({ id: `${classId}-kid-${i}`, name: `Kid ${i}`, classId }));
const students = [...kids('c1', 24), ...kids('c2', 3), ...kids('c3', 1)];
const owner = { c1: 'anna', c2: 'ben', c3: 'ben' };
let env, serial = 0;

async function serviceFor(uid, options = {}) {
  const at = (file) => import(pathToFileURL(path.join(ROOT, file)).href);
  const [dates, core, calendar] = await Promise.all([at('features/rescue/rescueDates.mjs'), at('features/rescue/rescueCore.mjs'), at('utils.js')]);
  const appState = { currentUserId: uid, currentUserRole: 'teacher', allStudents: students, allSchoolClasses: Object.entries(owner).map(([id, ownerUid]) => ({ id, name: id, createdBy: { uid: ownerUid }, scheduleDays: ['1', '3'] })) };
  const slot = `__rescueHarness_${uid}_${++serial}`;
  globalThis[slot] = {
    ...sdk, ...dates, ...core, db: env.authenticatedContext(uid).firestore(), quietly: () => () => {}, utils: calendar,
    state: { get: (key) => appState[key], subscribe: () => () => {}, getActiveSchoolYearKey: () => YEAR },
    dataPath: (sub) => `${DATA}/${sub}`, getAwardLogMonthlyStarCredit: () => 0,
    getLiveYearGold: (data) => Number(data.gold) || 0, getLiveYearGoldContextFromState: () => ({}), ...options,
  };
  const source = fs.readFileSync(path.join(ROOT, 'features/rescue/rescue.js'), 'utf8').replace(/\r\n/g, '\n');
  const names = [...source.matchAll(/^import (?:\{([^}]+)\}|\* as (\w+)) from .*$/gm)].flatMap((m) => (m[2] ? [m[2]] : m[1].split(',').map((n) => n.trim())));
  return import(`data:text/javascript,${encodeURIComponent(`const { ${names.join(', ')} } = globalThis.${slot};\n${source.replace(/^import .*$/gm, '').replace("import('../../ui/effects.js')", "Promise.resolve({ notify() {} })")}\nexport { catchUp, records, watchRecord, readRecord, currentSession };`)}`);
}

if (process.env.FIRESTORE_EMULATOR_HOST) {
  sdk.setLogLevel('silent');
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-gcq-rescue', firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') } });
  });
  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (context) => {
      const admin = context.firestore();
      const put = (where, data) => sdk.setDoc(sdk.doc(admin, where), data);
      await Promise.all([
        put('user_profiles/anna', { role: 'teacher', status: 'active' }), put('user_profiles/ben', { role: 'teacher', status: 'active' }),
        put('appConfig/subscription', { tier: 'starter' }), put(`${DATA}/school_year_state/current`, { activeYearKey: YEAR, status: 'active' }),
        ...Object.entries(owner).map(([id, uid]) => put(`${DATA}/classes/${id}`, { createdBy: { uid }, schoolYearKey: YEAR })),
        ...students.flatMap((s) => {
          const stamp = { createdBy: { uid: owner[s.classId] }, schoolYearKey: YEAR, activeSchoolYearKey: YEAR };
          return [put(`${DATA}/students/${s.id}`, { ...s, ...stamp }), put(`${DATA}/student_scores/${s.id}`, { totalStars: 10, monthlyStars: 4, gold: 6, ...stamp })];
        }),
      ]);
    });
  });
  after(async () => { await env?.cleanup(); });
}

const read = async (where) => { let data; await env.withSecurityRulesDisabled(async (c) => { data = (await sdk.getDoc(sdk.doc(c.firestore(), `${DATA}/${where}`))).data(); }); return data; };
const mission = (targetId, classId, now) => ({ rescueId: ID, targetId, classId, className: classId, missions: 2, kind: 'ask', now });

run('two teachers fill the same record, one class helps the other, and a decided week takes no more', async () => {
  const [anna, ben] = [await serviceFor('anna'), await serviceFor('ben')];
  const [mon, wed] = [new Date(2027, 2, 8, 17), new Date(2027, 2, 10, 17)];
  assert.deepEqual(await anna.saveMission(mission('c1', 'c1', mon)), { saved: true, ready: false, late: false });
  await ben.saveMission(mission('c2', 'c2', mon));
  assert.equal((await ben.saveMission(mission('c2', 'c2', wed))).ready, true);
  assert.equal((await ben.saveMission(mission('c1', 'c2', wed))).ready, true);
  await ben.saveTry({ rescueId: ID, classId: 'c2', now: wed });
  const record = await read(`world_boss/great_rescue_${ID}`);
  assert.deepEqual(Object.keys(record.parts.c1.steps).sort(), ['c1_2027-03-08', 'c2_2027-03-10']);
  assert.ok(record.parts.c1.readyAt && record.tries['c2_2027-03-10']);
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/world_boss/great_rescue_${ID}`), { outcome: 'won' }));
  assert.equal((await anna.saveMission(mission('c1', 'c1', wed))).late, true);
});

run('a class of 24 is paid once for its part and once for the win, also after a cut-off or from two computers', async () => {
  const anna = await serviceFor('anna');
  const v = (outcome) => ({ rescue: { rescueId: ID, season: { id: 'carnival' } }, status: { parts: [{ classId: 'c1', ready: true }, { classId: 'c2', ready: false }] }, outcome });
  assert.equal((await anna.payClass(v(null), 'c1')).gold, 4);
  assert.equal((await read('student_scores/c1-kid-23')).gold, 10);
  assert.equal(await anna.payClass(v(null), 'c1'), null, 'the receipt closes it');
  // Cut off: one child already has the win, the receipt was never written.
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/student_scores/c1-kid-0`), { gold: 18, [`rescueGold.${ID}`]: 12 }));
  await Promise.all([anna.payClass(v('won'), 'c1'), anna.payClass(v('won'), 'c1')]);
  for (const s of students.filter((k) => k.classId === 'c1')) assert.equal((await read(`student_scores/${s.id}`)).gold, 18, s.id);
  const receipt = (await read('classes/c1')).rescues[ID];
  assert.ok(receipt.partAt && receipt.winAt && receipt.outcome === 'won' && receipt.gold === 12);
  await assert.rejects(anna.payClass(v('won'), 'c2'), /permission|PERMISSION/i, "another teacher's class is not Anna's to pay");
});

run('same-day own and ONE help are allowed; two tabs cannot finish different parts; replay preserves the first speakers', async () => {
  const [first, second] = [await serviceFor('anna'), await serviceFor('anna')];
  const mon = new Date(2027, 2, 8, 17), wed = new Date(2027, 2, 10, 17);
  assert.equal((await first.saveMission({ ...mission('c1', 'c1', mon), missions: 1 })).ready, false, 'current schedule sets the required count');
  await first.saveMission(mission('c1', 'c1', wed));
  const result = await Promise.all(['c2', 'c3'].map((target, i) => [first, second][i].saveMission({ ...mission(target, 'c1', wed), spoke: ['first'] })));
  assert.equal(result.filter((r) => r.saved).length, 1);
  assert.equal(result.filter((r) => r.conflict && !r.saved).length, 1);
  const target = result[0].saved ? 'c2' : 'c3';
  assert.equal((await first.saveMission({ ...mission(target, 'c1', wed), spoke: ['replayed'] })).saved, true);
  const record = await read(`world_boss/great_rescue_${ID}`);
  const credited = Object.entries(record.parts).filter(([id, part]) => id !== 'c1' && part.steps?.['c1_2027-03-10']);
  assert.equal(credited.length, 1);
  assert.deepEqual(credited[0][1].steps['c1_2027-03-10'].spoke, ['first']);
});

run('catch-up retries an unavailable lock and reconciles stale lost receipts with the actual locked win', async () => {
  const adminSet = async (target, fields) => env.withSecurityRulesDisabled((c) => sdk.setDoc(sdk.doc(c.firestore(), `${DATA}/${target}`), fields, { merge: true }));
  const partial = { parts: { c1: { readyAt: 1 } } };
  await adminSet(`world_boss/great_rescue_${ID}`, { schoolYearKey: YEAR, parts: { ...partial.parts, c2: { readyAt: 1 }, c3: { readyAt: 1 } } });
  await adminSet('classes/c1', { rescues: { [ID]: { partAt: 1, gold: 4, outcome: 'lost' } } });
  await adminSet('student_scores/c1-kid-0', { gold: 10, rescueGold: { [ID]: 4 } });
  let fail = true;
  const live = await serviceFor('anna', { runTransaction: (...args) => {
    if (fail) { fail = false; return Promise.reject(new Error('Synthetic temporary outage')); }
    return sdk.runTransaction(...args);
  } });
  live.records.set(ID, partial);
  const now = new Date(2027, 2, 25);
  await assert.rejects(live.catchUp(now), /temporary outage/);
  await live.catchUp(now);
  assert.equal((await read(`world_boss/great_rescue_${ID}`)).outcome, 'won');
  const actual = (await read('classes/c1')).rescues[ID];
  assert.ok(actual.outcome === 'won' && actual.winAt && actual.gold === 12);
  for (const id of ['c1-kid-0', 'c1-kid-23']) assert.equal((await read(`student_scores/${id}`)).gold, 18);
  await live.catchUp(now);
  assert.equal((await read('student_scores/c1-kid-0')).gold, 18);
});


run('a late read from an old account cannot refill the new Rescue cache', async () => {
  let teacher = 'anna';
  let release;
  let unwatches = 0;
  const watchers = [];
  const service = await serviceFor('anna', {
    state: { get: (key) => key === 'currentUserId' ? teacher : null, getActiveSchoolYearKey: () => YEAR },
    getDoc: () => new Promise(resolve => { release = resolve; }),
    onSnapshot: (_, receive) => { watchers.push(receive); return () => unwatches++; }
  });
  const slow = service.readRecord(ID);
  service.watchRecord({ rescueId: ID });
  teacher = 'ben';
  service.watchRecord({ rescueId: ID });
  assert.equal(unwatches, 1);
  release({ exists: () => true, data: () => ({ outcome: 'won' }) });
  await slow;
  watchers[0]({ exists: () => true, data: () => ({ outcome: 'won' }) });
  assert.equal(service.records.has(ID), false);
  watchers[1]({ exists: () => true, data: () => ({ outcome: 'lost' }) });
  assert.equal(service.records.get(ID).outcome, 'lost');
});

run('a moved student is not paid from the old class roster', async () => {
  const anna = await serviceFor('anna');
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/students/c1-kid-0`), { classId: 'c2' }));
  const v = { rescue: { rescueId: ID, season: { id: 'carnival' } }, status: { parts: [{ classId: 'c1', ready: true }] }, outcome: 'won' };
  await anna.payClass(v, 'c1');
  assert.equal((await read('student_scores/c1-kid-0')).gold, 6);
  assert.equal((await read('student_scores/c1-kid-23')).gold, 18);
});
