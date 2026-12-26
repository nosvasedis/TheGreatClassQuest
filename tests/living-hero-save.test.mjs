// The server's saveLivingHero with a stand-in database and storage: who may save, what is stored, what is refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { heroFromPreset } from '../functions/livingHero/recipe.mjs';

const writes = []; const files = []; const deleted = [];
let currentStudent; let currentScore; let afterUpload;
const get = (path) => { const data = path.includes('/student_scores/') ? currentScore : currentStudent; return { exists: Boolean(data), data: () => structuredClone(data) }; };
const db = {
    doc: (path) => ({ path, get: async () => get(path) }),
    runTransaction: async (run) => run({ get: async (r) => get(r.path), update: (r, data) => writes.push({ path: r.path, data }) })
};
class HttpsError extends Error { constructor(code, message, details) { super(message); this.code = code; this.details = details; } }
const fakes = {
    'firebase-admin/firestore': { FieldValue: { serverTimestamp: () => 'now' }, getFirestore: () => db },
    'firebase-functions/v2/https': { HttpsError },
    'firebase-admin/storage': { getStorage: () => ({ bucket: () => ({ name: 'b', file: (path) => ({ save: async (bytes) => { files.push({ path, size: bytes.length }); afterUpload?.(); }, delete: async () => deleted.push(path) }) }) }) },
    './shop/ai': { shopAiImage: async () => Buffer.alloc(64) }
};
const load = Module._load; Module._load = function (id, ...rest) { return fakes[id] || load.call(this, id, ...rest); };
const { createAvatarForgeHandlers } = createRequire(import.meta.url)('../functions/avatarForge.js');
const student = { avatar: 'https://x/painted', createdBy: { uid: 't1' } };
const make = (s = student, elite = true) => { currentStudent = structuredClone(s); currentScore = { heroLevel: 2, inventory: [], totalStars: 40 }; afterUpload = null;
    return createAvatarForgeHandlers({
    requireStudentManager: async (r) => { if (r.auth.uid !== s.createdBy.uid) throw new HttpsError('permission-denied', 'no'); return { student: s }; },
    requireFeatureEnabled: async () => { if (!elite) throw new HttpsError('failed-precondition', 'Elite'); }, publicDataPath: () => 'artifacts/school/public/data'
    });
};
const picture = `data:image/webp;base64,${Buffer.alloc(200, 1).toString('base64')}`;
const ask = (data, uid = 't1') => ({ auth: { uid }, data: { studentId: 's1', hero: heroFromPreset('fox'), imageDataUrl: picture, ...data } });

test('saves the checked recipe with its own portrait file and keeps the painted portrait', async () => {
    writes.length = files.length = 0; const out = await make().saveLivingHero(ask({ hero: { ...heroFromPreset('fox'), hat: 'evil', stars: 99 } }));
    assert.match(files[0].path, /^avatars\/s1\/living-[0-9a-f-]{36}\.webp$/); assert.equal(writes[0].path, 'artifacts/school/public/data/students/s1');
    const d = writes[0].data; assert.deepEqual(Object.keys(d).sort(), ['avatar', 'livingHero', 'livingPortrait', 'portraitBefore', 'updatedAt']); assert.equal(d.avatar, d.livingPortrait); assert.equal(d.portraitBefore, 'https://x/painted'); assert.ok(!d.livingHero.hat); assert.equal(d.livingHero.stars, undefined); assert.equal(out.avatar, d.avatar);
});
test('a second save does not forget the painted portrait', async () => {
    writes.length = 0; await make({ ...student, avatar: 'L', livingPortrait: 'L', portraitBefore: 'P' }).saveLivingHero(ask({})); assert.equal(writes[0].data.portraitBefore, 'P');
    writes.length = 0; await make({ createdBy: { uid: 't1' } }).saveLivingHero(ask({})); assert.equal(writes[0].data.portraitBefore, null);
});
test('refuses another teacher, a school without Elite, and things that are not a hero or a picture', async () => {
    writes.length = files.length = 0;
    await assert.rejects(make().saveLivingHero(ask({}, 't2')), { code: 'permission-denied' }); await assert.rejects(make(student, false).saveLivingHero(ask({})), { code: 'failed-precondition' });
    for (const bad of [{ hero: null }, { hero: 'fox' }, { imageDataUrl: 'https://x/y.png' }, { imageDataUrl: 'data:image/svg+xml;base64,AAAA' }, { studentId: '' }, { imageDataUrl: `data:image/webp;base64,${Buffer.alloc(1024 * 1024 + 5).toString('base64')}` }]) await assert.rejects(make().saveLivingHero(ask(bad)), { code: 'invalid-argument' });
    assert.equal(writes.length + files.length, 0);
});

test('a late background save cannot replace a paid Mirror, a removed avatar or a different manager', async () => {
    for (const change of [{ avatar: 'new-paid-robot' }, { avatar: null }, { createdBy: { uid: 'new' } }]) {
        writes.length = files.length = deleted.length = 0;
        const service = make(); afterUpload = () => Object.assign(currentStudent, change);
        await assert.rejects(service.saveLivingHero(ask({ seen: student.avatar })), (e) => e.details?.reason === 'changed');
        assert.equal(writes.length, 0); assert.deepEqual(deleted, [files[0].path]);
    }
});
test('rejects a stale caller before upload and checks the current standing on settlement', async () => {
    writes.length = files.length = deleted.length = 0; const service = make();
    await assert.rejects(service.saveLivingHero(ask({ seen: 'old-revision' })), (e) => e.details?.reason === 'changed');
    assert.equal(files.length, 0);
    afterUpload = () => { currentStudent.heroClass = 'Sage'; currentScore.heroLevel = 4; };
    await assert.rejects(service.saveLivingHero(ask({ seen: student.avatar })), (e) => e.details?.reason === 'changed');
    assert.equal(writes.length, 0); assert.deepEqual(deleted, [files[0].path]);
});
