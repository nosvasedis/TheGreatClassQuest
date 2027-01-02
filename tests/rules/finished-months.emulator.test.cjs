/**
 * The finished-month memory against the emulator and the real rules, with the app's own query.
 * Part of `npm run test:emulator`.
 */
const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const sdk = require('firebase/firestore');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = 'artifacts/great-class-quest/public/data';
const YEAR = '2026-2027';
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
let env;

if (process.env.FIRESTORE_EMULATOR_HOST) {
  sdk.setLogLevel('silent');
  before(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-gcq-months',
      firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') },
    });
    await env.withSecurityRulesDisabled(async (context) => {
      const admin = context.firestore();
      await sdk.setDoc(sdk.doc(admin, 'appConfig/subscription'), { tier: 'pro' });
      await sdk.setDoc(sdk.doc(admin, `${DATA}/school_year_state/current`), { activeYearKey: YEAR, status: 'active' });
      for (const uid of ['teacher', 'colleague']) await sdk.setDoc(sdk.doc(admin, `user_profiles/${uid}`), { role: 'teacher', status: 'active' });
      const batch = sdk.writeBatch(admin);
      for (let i = 0; i < 300; i += 1) {
        batch.set(sdk.doc(admin, `${DATA}/award_log/r${i}`), {
          stars: 1, schoolYearKey: YEAR, createdBy: { uid: 'colleague' }, createdAt: new Date(2026, 10, 1 + (i % 28), 12),
        });
      }
      await batch.commit();
    });
  });
  after(() => env.cleanup());
}

run('a teacher may count a finished month, and a colleague’s delete is noticed', async () => {
  const { createMonthRowsReader } = await import(pathToFileURL(path.join(ROOT, 'features/finishedMonthsCore.mjs')).href);
  const db = env.authenticatedContext('teacher').firestore();
  const month = sdk.query(sdk.collection(db, `${DATA}/award_log`), sdk.where('schoolYearKey', '==', YEAR),
    sdk.where('createdAt', '>=', new Date(2026, 10, 1)), sdk.where('createdAt', '<', new Date(2026, 11, 1)));
  let reads = 0;
  const marks = new Map();
  const read = createMonthRowsReader({ marks: { get: (k) => marks.get(k), set: (k, n) => marks.set(k, n) } });
  const request = {
    key: '2026-11', settled: true,
    readServer: async () => {
      const snap = await sdk.getDocs(month);
      reads += snap.size;
      return { rows: snap.docs.map((d) => ({ id: d.id, ...d.data() })), fromServer: !snap.metadata.fromCache };
    },
    readDevice: async () => [],
    countServer: async () => { reads += 1; return (await sdk.getCountFromServer(month)).data().count; },
  };
  assert.equal((await read(request)).length, 300);
  assert.equal((await read(request)).length, 300);
  assert.equal(reads, 301, 'the second look costs one read');

  const colleague = env.authenticatedContext('colleague').firestore();
  await sdk.deleteDoc(sdk.doc(colleague, `${DATA}/award_log/r7`));
  const rows = await read(request);
  assert.equal(rows.length, 299);
  assert.ok(!rows.some((row) => row.id === 'r7'));
});
