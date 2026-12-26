// The Mirror of Many Faces (functions/livingHero/mirror.js) with real Firestore transactions: exactly one Mirror
// is spent, whatever happens to the phone. Run: npm run test:platform
const { test, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const FUNCTIONS = path.resolve(__dirname, '..', '..', 'functions');
const { initializeApp } = require(require.resolve('firebase-admin/app', { paths: [FUNCTIONS] }));
const { getFirestore, FieldValue } = require(require.resolve('firebase-admin/firestore', { paths: [FUNCTIONS] }));
const { createMirrorHandlers } = require(path.join(FUNCTIONS, 'livingHero', 'mirror.js'));

const emulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const mirrorTest = emulated ? test : () => {};
const ROOT = 'artifacts/mirror-school/public/data';
class HttpsError extends Error { constructor(code, message, details) { super(message); this.code = code; this.details = details; } }

let db; let handlers; let recipe; let elite = true; let paint = null; let painted = 0; const kept = new Set();
if (emulated) before(async () => {
  initializeApp({ projectId: 'demo-gcq' }, 'mirror'); db = getFirestore(require(require.resolve('firebase-admin/app', { paths: [FUNCTIONS] })).getApp('mirror')); recipe = await import('../../functions/livingHero/recipe.mjs');
  handlers = createMirrorHandlers({
    db, FieldValue, HttpsError, dataRoot: () => ROOT,
    requireLinkedParent: async (request) => { const child = { mum: 'anna', dad: 'anna', other: 'leo' }[request.auth?.uid]; if (!child) throw new HttpsError('permission-denied', 'No child is linked.'); return { studentId: child }; },
    requireFeatureEnabled: async () => { if (!elite) throw new HttpsError('failed-precondition', 'Elite'); },
    allInOrder: (list) => Promise.all(list), familySatchel: (inventory) => inventory.map((item) => ({ name: item.name })),
    paintPortrait: async (hero) => { painted++; await paint?.(hero); return Buffer.from('picture'); },
    savePortrait: async (id, bytes, name) => { const file = `avatars/${id}/${name}.webp`; kept.add(file); return { avatar: `https://x/${file}`, path: file }; }, dropPortrait: async (file) => { kept.delete(file); }
  });
});
const student = (id) => db.doc(`${ROOT}/students/${id}`); const score = (id) => db.doc(`${ROOT}/student_scores/${id}`); const snapshot = (id) => db.doc(`${ROOT}/parent_snapshots/${id}`);
const M = (n) => ({ id: 'leg_mirror', name: 'The Mirror of Many Faces', boughtAt: n });
if (emulated) beforeEach(async () => {
  elite = true; paint = null; painted = 0; kept.clear();
  await Promise.all(['anna', 'leo'].map((id) => Promise.all([
    student(id).set({ name: id, avatar: 'old', classId: 'c1', heroClass: 'Paladin', guildId: 'owl_wisdom' }), score(id).set({ gold: 40, totalStars: 12, heroLevel: 2, inventory: [{ id: 'charm', name: 'Charm' }, M(1), M(2)] }), snapshot(id).set({ studentName: id, avatar: 'old', mirrors: 2, note: 'stays' })
  ])));
});
const op = (n) => `0000000${n}-aaaa-bbbb`; const ask = (uid, data) => ({ auth: { uid }, data });
const save = (uid, n, more = {}) => handlers.saveFamilyMirror(ask(uid, { op: op(n), hero: recipe.heroFromPreset('fox'), seen: 'old', ...more }));
const mirrors = async (id) => (await score(id).get()).data().inventory.filter((i) => i.id === 'leg_mirror').length;

mirrorTest('one save publishes hero and portrait everywhere, spends one Mirror and touches nothing else', async () => {
  const out = await save('mum', 1); const [s, c, p] = (await Promise.all([student('anna').get(), score('anna').get(), snapshot('anna').get()])).map((d) => d.data());
  assert.equal(out.done, true); assert.equal(out.mirrors, 1); assert.equal(s.avatar, out.avatar); assert.equal(s.livingPortrait, out.avatar); assert.equal(s.portraitBefore, 'old'); assert.equal(s.name, 'anna'); assert.equal(s.classId, 'c1');
  assert.deepEqual([c.gold, c.totalStars, c.heroLevel, c.inventory.length], [40, 12, 2, 2]); assert.equal(c.inventory[0].id, 'charm'); assert.deepEqual([p.avatar, p.mirrors, p.note, p.livingHero.preset], [out.avatar, 1, 'stays', 'fox']); assert.equal(kept.size, 1);
  assert.deepEqual((await student('leo').get()).data().avatar, 'old'); assert.equal(await mirrors('leo'), 2);
});
mirrorTest('opening costs nothing and tells what the child may wear', async () => {
  const out = await handlers.openFamilyMirror(ask('mum', {})); assert.deepEqual(out.standing, { heroClass: 'Paladin', heroLevel: 2, guildId: 'owl_wisdom' }); assert.deepEqual(out.owned, ['leg_mirror']); assert.equal(out.done, false); assert.equal(await mirrors('anna'), 2);
});
mirrorTest('a double tap and a repeated request spend one Mirror', async () => {
  const [a, b] = await Promise.all([save('mum', 2), save('mum', 2)]); assert.equal(a.avatar, b.avatar); assert.equal(await mirrors('anna'), 1); assert.equal(kept.size, 1);
  assert.equal((await save('mum', 2, { seen: 'anything' })).avatar, a.avatar); assert.equal(await mirrors('anna'), 1);
});
mirrorTest('two phones at once: one wins, the other is asked to look again, and its picture is dropped', async () => {
  const all = await Promise.allSettled([save('mum', 3), save('dad', 4, { hero: recipe.heroFromPreset('robot') })]); const won = all.filter((r) => r.status === 'fulfilled'); const lost = all.find((r) => r.status === 'rejected');
  assert.equal(won.length, 1); assert.equal(lost.reason.details.reason, 'changed'); assert.equal(lost.reason.details.avatar, won[0].value.avatar); assert.equal(await mirrors('anna'), 1); assert.equal(kept.size, 1);
});
mirrorTest('a portrait the teacher changed is never overwritten unseen, not even while the hero is painted', async () => {
  await student('anna').update({ avatar: 'teacher' }); await assert.rejects(save('mum', 5), (e) => e.details.reason === 'changed' && e.details.avatar === 'teacher'); assert.equal(painted, 0);
  paint = () => student('anna').update({ avatar: 'teacher-2' }); await assert.rejects(save('mum', 5, { seen: 'teacher' }), (e) => e.details.reason === 'changed'); assert.equal((await student('anna').get()).data().avatar, 'teacher-2'); assert.equal(await mirrors('anna'), 2); assert.equal(kept.size, 0);
  paint = null; await save('mum', 5, { seen: 'teacher-2' }); assert.equal(await mirrors('anna'), 1);
});
mirrorTest('after a lost answer the phone finds out that its save arrived', async () => {
  await save('mum', 6); const again = await handlers.openFamilyMirror(ask('mum', { op: op(6) })); assert.equal(again.done, true); assert.equal(again.hero.preset, 'fox'); assert.equal((await handlers.openFamilyMirror(ask('mum', { op: op(7) }))).done, false);
});
mirrorTest('a failed picture keeps the Mirror and the old hero', async () => {
  paint = () => { throw new Error('no paint'); }; await assert.rejects(save('mum', 8), { code: 'unavailable' }); assert.equal(await mirrors('anna'), 2); assert.equal((await student('anna').get()).data().avatar, 'old'); assert.equal(kept.size, 0);
});
mirrorTest('no Mirror, no Elite, no link, a brother or sister: refused', async () => {
  await assert.rejects(save('mum', 9, { studentId: 'leo' }), { code: 'permission-denied' }); await assert.rejects(save('stranger', 9), { code: 'permission-denied' }); await assert.rejects(handlers.openFamilyMirror(ask('mum', { studentId: 'leo' })), { code: 'permission-denied' });
  elite = false; await assert.rejects(save('mum', 9), { code: 'failed-precondition' }); elite = true; for (const bad of [{ op: 'x' }, { hero: 'fox' }, { hero: null }]) await assert.rejects(save('mum', 9, bad), { code: 'invalid-argument' });
  await score('anna').update({ inventory: [{ id: 'charm' }] }); await assert.rejects(save('mum', 9), (e) => e.details.reason === 'no-mirror'); assert.equal((await student('anna').get()).data().avatar, 'old'); assert.equal(painted, 0);
});
mirrorTest('class clothes, guild and treasures come from the records, not from the phone', async () => {
  await save('mum', 10, { hero: { ...recipe.heroFromPreset('fox'), calling: 'sage', step: 5, house: 'dragon_flame', mantle: 'dragon_flame', badge: true, relic: 'leg_quill', gold: 999, avatar: 'https://evil' } });
  const h = (await student('anna').get()).data().livingHero; assert.deepEqual([h.calling, h.step, h.house, h.relic, h.gold, h.avatar], ['paladin', 2, 'owl_wisdom', undefined, undefined, undefined]);
});
