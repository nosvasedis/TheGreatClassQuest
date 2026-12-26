import test from 'node:test';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webcrypto } from 'node:crypto';

// Exercise the actual async Storage/transaction orchestration with a small in-memory backend.
// `draw` stands in for the living page's painter; the plan it is given is the real shape in miniature.
function harness(draw = async () => 'data:image/jpeg;base64,aGVsbG8=') {
    const page = { id: 'page-1', classId: 'class-1', schoolYearKey: '2026-2027', createdBy: { uid: 'teacher' }, title: 'Our day', text: 'Our English adventure', imageUrl: null };
    const removed = [], uploaded = [];
    const values = { currentUserId: 'teacher', currentUserRole: 'teacher', allTeachersClasses: [{ id: 'class-1', questLevel: 'C' }] };
    const snapshot = () => ({ exists: () => true, id: page.id, data: () => ({ ...page }) });
    const deps = { PUBLIC_DATA_PATH, db: {}, storage: {}, doc: () => ({}), getDoc: async () => snapshot(), runTransaction: async (_, callback) => callback({ get: async () => snapshot(), update: (_, updates) => Object.assign(page, updates) }), serverTimestamp: () => 'timestamp', ref: (_, path) => path, deleteObject: async path => removed.push(path), state: { get: key => values[key], getActiveSchoolYearKey: () => '2026-2027' }, compressImageBase64: async value => value, uploadImageToStorage: async (_, path) => { uploaded.push(path); return 'https://example.test/' + path; }, crypto: webcrypto, planned: [] };
    deps.planner = (log, options) => { deps.planned.push({ log, options }); return { v: 1, place: 'farm', again: options.again }; };
    deps.painter = draw;
    const source = fs.readFileSync(new URL('../features/adventureLogArtwork.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/export /g, '').replace("import('../utils/subscription.js')", 'Promise.resolve({ canUseFeature: () => true })').replace("import('./livingPage/director.mjs')", 'Promise.resolve({ planLivingPage: planner })').replace("import('./livingPage/painter.js')", 'Promise.resolve({ paintPageUrl: painter })');
    const api = new Function(...Object.keys(deps), source + '\nreturn { prepareAdventurePictureSave, generateAdventureLogArtwork, readAdventurePicture, diaryPictureControlsHtml };')(...Object.values(deps));
    return { ...api, page, uploaded, removed, values, planned: deps.planned };
}

test('keep writes nothing, remove clears legacy and current images and invalidates late requests', async () => {
    const h = harness();
    assert.deepEqual(await h.prepareAdventurePictureSave(h.page, { kind: 'keep' }), {});
    const removed = await h.prepareAdventurePictureSave(h.page, { kind: 'remove' });
    assert.equal(removed.imageUrl, null); assert.equal(removed.imageBase64, null);
    assert.equal(removed.artworkStatus, 'removed'); assert.ok(removed.artworkRequestId);
    assert.equal(h.uploaded.length, 0);
});

test('uploads use distinct immutable page paths without overwriting the existing object', async () => {
    const h = harness(), draft = { kind: 'replace', dataUrl: 'data:image/jpeg;base64,aGVsbG8=', source: 'upload' };
    const first = await h.prepareAdventurePictureSave(h.page, draft), second = await h.prepareAdventurePictureSave(h.page, draft);
    assert.notEqual(first.imageUrl, second.imageUrl);
    assert.match(first.artworkStoragePath, /^adventure_logs\/teacher\/page-1\//);
    assert.equal(first.artworkSource, 'upload');
});

test('a late automatic picture cannot replace a teacher upload and cleans its own orphan', async () => {
    let finish;
    const h = harness(() => new Promise(resolve => { finish = resolve; }));
    const running = h.generateAdventureLogArtwork(h.page.id);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.page.artworkStatus, 'generating');
    h.page.artworkRequestId = 'teacher-save'; h.page.imageUrl = 'my-upload'; h.page.artworkStatus = 'ready';
    finish('data:image/jpeg;base64,aGVsbG8=');
    await running;
    assert.equal(h.page.imageUrl, 'my-upload'); assert.equal(h.page.artworkRequestId, 'teacher-save');
    assert.deepEqual(h.removed, h.uploaded);
});

test('automatic retries respect removal and existing pictures', async () => {
    const h = harness(); h.page.artworkStatus = 'removed';
    await h.generateAdventureLogArtwork(h.page.id);
    h.page.artworkStatus = 'ready'; h.page.imageUrl = 'teacher-picture';
    await h.generateAdventureLogArtwork(h.page.id);
    assert.equal(h.uploaded.length, 0); assert.equal(h.page.imageUrl, 'teacher-picture');
});

test('picture failures stay separate from text generation and allow a later retry', async () => {
    const h = harness(async () => { throw new Error('A figure is unavailable'); });
    await assert.rejects(h.generateAdventureLogArtwork(h.page.id, { retryDelaysMs: [] }), /unavailable/);
    assert.equal(h.page.artworkStatus, 'failed');
    assert.equal(h.page.imageUrl, null); assert.equal(h.page.generationStatus, undefined);
});

test('a first try that fails is drawn once more, and the plan is saved beside the picture', async () => {
    let tries = 0;
    const h = harness(async () => { tries += 1; if (tries === 1) throw new Error('a figure did not load'); return 'data:image/jpeg;base64,aGVsbG8='; });
    await h.generateAdventureLogArtwork(h.page.id, { retryDelaysMs: [0] });
    assert.equal(tries, 2);
    assert.equal(h.page.artworkStatus, 'ready'); assert.equal(h.page.artworkSource, 'living');
    assert.equal(h.page.livingPage.place, 'farm');
    assert.match(h.page.imageUrl, /adventure_logs\/teacher\/page-1\//);
});

test('the picture is planned from the words on the page, the class league and its last three pictures', async () => {
    const h = harness();
    h.values.allAdventureLogs = [1, 2, 3, 4].map((d) => ({ id: `old${d}`, classId: 'class-1', date: `0${d}-12-2026`, livingPage: { place: `p${d}` } }));
    h.values.allAdventureLogs.push({ id: 'other', classId: 'class-2', date: '04-12-2026', livingPage: { place: 'x' } });
    h.page.date = '05-12-2026';
    await h.generateAdventureLogArtwork(h.page.id, { retryDelaysMs: [] });
    const { log, options } = h.planned[0];
    assert.match(log.text, /Our English adventure/); assert.equal(options.league, 'C');
    assert.deepEqual(options.recent.map((r) => r.place), ['p4', 'p3', 'p2']);
});

test('a teacher save during the wait stops the automatic retry without marking it failed', async () => {
    let calls = 0;
    const h = harness(async () => { calls += 1; h.page.artworkRequestId = 'teacher-save'; h.page.artworkStatus = 'ready'; h.page.imageUrl = 'mine'; throw new Error('timed out'); });
    await h.generateAdventureLogArtwork(h.page.id, { retryDelaysMs: [0, 0] });
    assert.equal(calls, 1); assert.equal(h.page.artworkStatus, 'ready'); assert.equal(h.page.imageUrl, 'mine');
});

test('a page left generating by a closed tab can be painted again later, a fresh one cannot', async () => {
    const h = harness();
    h.page.artworkStatus = 'generating'; h.page.artworkUpdatedAt = { toMillis: () => Date.now() - 60_000 };
    await h.generateAdventureLogArtwork(h.page.id);
    assert.equal(h.uploaded.length, 0);
    h.page.artworkUpdatedAt = { toMillis: () => Date.now() - 11 * 60_000 };
    await h.generateAdventureLogArtwork(h.page.id);
    assert.equal(h.page.artworkStatus, 'ready'); assert.equal(h.uploaded.length, 1);
});

test('ownership problems are not retried', async () => {
    let calls = 0;
    const h = harness(async () => { calls += 1; return 'x'; });
    h.values.currentUserId = 'someone-else';
    await assert.rejects(h.generateAdventureLogArtwork(h.page.id, { retryDelaysMs: [0, 0] }), /another teacher/);
    assert.equal(calls, 0);
});

test('upload rejects unsupported types and oversized files before reading them', async () => {
    const h = harness();
    await assert.rejects(h.readAdventurePicture({ type: 'image/svg+xml', size: 1 }), /JPG, PNG or WebP/);
    await assert.rejects(h.readAdventurePicture({ type: 'image/jpeg', size: 9 * 1024 * 1024 }), /smaller than 8 MB/);
    assert.doesNotMatch(h.diaryPictureControlsHtml(), /data-picture-retry/);
    assert.match(h.diaryPictureControlsHtml({ canGenerate: true }), /data-picture-retry/);
});

test('the Manual writer labels drawing from the teacher\'s words', () => {
    const h = harness();
    const html = h.diaryPictureControlsHtml({ canGenerate: true, generateLabel: 'Draw it from my words', generateIcon: 'fa-palette', hint: 'Optional picture.' });
    assert.match(html, /fa-palette[^>]*><\/i> Draw it from my words/);
    assert.match(html, /Optional picture\./);
    assert.match(h.diaryPictureControlsHtml({ canGenerate: true }), /Draw another picture/);
});

test('the cause of a failure is kept on the page', async () => {
    const bad = harness(async () => { throw Object.assign(new Error('storage said no'), { code: 'storage/unauthorized' }); });
    await assert.rejects(bad.generateAdventureLogArtwork(bad.page.id, { retryDelaysMs: [] }));
    assert.equal(bad.page.artworkStatus, 'failed');
    assert.match(bad.page.artworkErrorDetail, /storage\/unauthorized storage said no/);
});
