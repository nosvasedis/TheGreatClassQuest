/** The real db/actions/heroWardrobe.js against the emulator and the real rules: Gold and clothes change together or not at all. Part of `npm run test:emulator`. */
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
const run = process.env.FIRESTORE_EMULATOR_HOST ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const load = (file) => import(pathToFileURL(path.join(ROOT, file)).href);
let env; let app; let sold; let said;

async function shop(uid = 'teacher', more = {}) {
  const boutique = await load('functions/livingHero/boutique.mjs');
  const slot = `__wardrobe_${uid.replace(/\W/g, '')}`;
  globalThis.window ||= new EventTarget(); globalThis.CustomEvent ||= class extends Event { constructor(n, o) { super(n); this.detail = o?.detail; } };
  globalThis[slot] = {
    ...sdk, ...boutique, db: env.authenticatedContext(uid).firestore(), PUBLIC_DATA_PATH: DATA,
    state: { get: (k) => app[k], setAllStudents: (v) => { app.allStudents = v; }, setAllStudentScores: (v) => { app.allStudentScores = v; } },
    playSound: () => {}, animateShopGoldChange: () => {}, emitShopPurchaseEvent: (name, d) => { said.push([name, d]); }, showToast: (m) => { said.push(['toast', m]); },
    showShopPurchasePopup: (o) => { sold.push(o); return true; }, warePicture: () => '', readyWardrobe: async () => ({}),
    getLocalIsoDateString: () => '2026-10-14', getSeasonalShopPriceMeta: (n, { isReigningHero }) => ({ finalPrice: isReigningHero ? Math.floor(n * 0.75) : n }),
    isGameplaySeasonLiveFromAppState: () => true, getActiveFestival: () => null, shopMonthKey: () => '2026-10', canUseFeature: () => true,
    getLiveYearGold: (s) => Number(s.gold) || 0, getLiveYearGoldContextFromState: () => ({}), getYearScopedHeroOfDayWinsFromAppState: () => 0, ...more,
  };
  const source = fs.readFileSync(path.join(ROOT, 'db/actions/heroWardrobe.js'), 'utf8').replace(/\r\n/g, '\n').replace(/^const refresh = .*$/m, 'const refresh = () => {};');
  const names = [...source.matchAll(/^import (?:\{([^}]+)\}|\* as (\w+)) from .*$/gm)].flatMap((m) => (m[2] ? [m[2]] : m[1].split(',').map((n) => n.trim())));
  return import(`data:text/javascript,${encodeURIComponent(`const { ${names.join(', ')} } = globalThis.${slot};\n${source.replace(/^import .*$/gm, '')}\n//${uid}${Math.random()}`)}`);
}
const read = async (where) => { let out; await env.withSecurityRulesDisabled(async (c) => { out = (await sdk.getDoc(sdk.doc(c.firestore(), `${DATA}/${where}`))).data(); }); return out; };

if (process.env.FIRESTORE_EMULATOR_HOST) {
  sdk.setLogLevel('silent');
  before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-gcq-wardrobe', firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') } }); });
  beforeEach(async () => {
    await env.clearFirestore(); sold = []; said = [];
    app = { allStudents: [{ id: 'kid', name: 'Maria', classId: 'c1' }], allStudentScores: [{ id: 'kid', gold: 70 }], reigningHero: null };
    await env.withSecurityRulesDisabled(async (c) => {
      const a = c.firestore(); const base = { createdBy: { uid: 'teacher' }, schoolYearKey: YEAR, activeSchoolYearKey: YEAR };
      await Promise.all([
        ...['teacher', 'other'].map((u) => sdk.setDoc(sdk.doc(a, `user_profiles/${u}`), { role: 'teacher', status: 'active' })), sdk.setDoc(sdk.doc(a, 'appConfig/subscription'), { tier: 'elite' }),
        sdk.setDoc(sdk.doc(a, `${DATA}/school_year_state/current`), { activeYearKey: YEAR, status: 'active' }), sdk.setDoc(sdk.doc(a, `${DATA}/classes/c1`), base),
        sdk.setDoc(sdk.doc(a, `${DATA}/students/kid`), { ...base, name: 'Maria', classId: 'c1', enrollmentStatus: 'active' }), sdk.setDoc(sdk.doc(a, `${DATA}/student_scores/kid`), { ...base, totalStars: 5, gold: 70, inventory: [] }),
      ]);
    });
  });
  after(async () => { await env?.cleanup(); });
}

run('one thing: Gold goes down, the thing hangs in the wardrobe, and it is never sold twice', async () => {
  const { buyHeroWare } = await shop();
  assert.equal(await buyHeroWare('kid', 'hat:toadstool'), true, JSON.stringify(said));
  assert.equal((await read('student_scores/kid')).gold, 55); assert.deepEqual((await read('students/kid')).heroWardrobe, ['hat:toadstool']);
  assert.equal(app.allStudentScores[0].gold, 55); assert.deepEqual(app.allStudents[0].heroWardrobe, ['hat:toadstool']); assert.equal(sold.length, 1);
  assert.equal(await buyHeroWare('kid', 'hat:toadstool'), false); assert.equal((await read('student_scores/kid')).gold, 55);
});
run('the rest of a set, a whole set, and the shopper\'s own discount and voucher', async () => {
  const { quoteFor } = await load('functions/livingHero/boutique.mjs'); const { buyHeroWare } = await shop();
  const whole = quoteFor('set:october'); assert.ok(whole.price < whole.base);
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/student_scores/kid`), { aurumVoucherPercent: 50, aurumVoucherMonth: '2026-10' }));
  assert.equal(await buyHeroWare('kid', 'set:october'), true, JSON.stringify(said)); const score = await read('student_scores/kid');
  assert.equal(score.gold, 70 - Math.round(whole.price / 2)); assert.equal(score.aurumVoucherPercent, 0); assert.equal((await read('students/kid')).heroWardrobe.length, whole.wares.length);
});
run('nothing changes without enough Gold, out of season, or for another teacher\'s student', async () => {
  const { buyHeroWare } = await shop();
  assert.equal(await buyHeroWare('kid', 'outfit:elfsuit'), false); assert.match(said.at(-1)[1].message, /not in the Market/);
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/student_scores/kid`), { gold: 3 }));
  assert.equal(await buyHeroWare('kid', 'hat:toadstool'), false); assert.match(said.at(-1)[1].message, /Not enough Gold/);
  await env.withSecurityRulesDisabled((c) => sdk.updateDoc(sdk.doc(c.firestore(), `${DATA}/student_scores/kid`), { gold: 70 }));
  const quiet = console.error; console.error = () => {}; assert.equal(await (await shop('other')).buyHeroWare('kid', 'hat:toadstool'), false); console.error = quiet;
  assert.equal((await read('student_scores/kid')).gold, 70); assert.equal((await read('students/kid')).heroWardrobe, undefined);
});
