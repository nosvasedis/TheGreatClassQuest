// Homework photocopies: the app and the Cloud Function keep exactly the same pages, only ones in a
// homework_sheets folder on Firebase Storage, and tidy-up never deletes a page still in use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import {
    sanitizePhotocopies, droppedPhotocopyPaths, photocopyPaths, hasPhotocopies, MAX_PAGES, PHOTOCOPY_ONLY_TEXT
} from '../features/photocopies/photocopyCore.mjs';

const require = createRequire(import.meta.url);
const server = require('../functions/photocopies.cjs');

const url = (path) => `https://firebasestorage.googleapis.com/v0/b/demo.firebasestorage.app/o/${encodeURIComponent(path)}?alt=media&token=abc`;
const page = (uid, n) => ({
    url: url(`homework_sheets/${uid}/${n}.jpg`), path: `homework_sheets/${uid}/${n}.jpg`,
    thumb: url(`homework_sheets/${uid}/${n}_t.jpg`), thumbPath: `homework_sheets/${uid}/${n}_t.jpg`, w: 1414, h: 2000
});

test('keeps good pages and PDFs, drops foreign hosts and other folders', () => {
    const raw = {
        pages: [page('t1', 'a'), { ...page('t1', 'b'), url: 'https://evil.example/x.jpg' }, { ...page('t1', 'c'), path: 'avatars/x.jpg' }, null, 'x'],
        files: [{ url: url('homework_sheets/t1/w.pdf'), path: 'homework_sheets/t1/w.pdf', name: 'Unit 3.pdf', size: 1234 }]
    };
    const out = sanitizePhotocopies(raw);
    assert.equal(out.pages.length, 1);
    assert.equal(out.files[0].name, 'Unit 3.pdf');
    assert.deepEqual(server.sanitizePhotocopies(raw), out);
});

test('only the owner folder counts when a uid is given', () => {
    const raw = { pages: [page('t1', 'a'), page('t2', 'b')] };
    assert.equal(sanitizePhotocopies(raw, { uid: 't1' }).pages.length, 1);
    assert.deepEqual(server.sanitizePhotocopies(raw, { uid: 't2' }), sanitizePhotocopies(raw, { uid: 't2' }));
    assert.equal(sanitizePhotocopies({ pages: [{ ...page('t1', 'a'), path: 'homework_sheets/t1/../t2/a.jpg' }] }), null);
});

test('nothing usable means null, and the page cap holds', () => {
    assert.equal(sanitizePhotocopies(null), null);
    assert.equal(sanitizePhotocopies({ pages: [], files: [] }), null);
    const many = { pages: Array.from({ length: 40 }, (_, i) => page('t1', i)) };
    assert.equal(sanitizePhotocopies(many).pages.length, MAX_PAGES);
    assert.equal(server.sanitizePhotocopies(many).pages.length, MAX_PAGES);
});

test('a missing thumbnail falls back to the page itself', () => {
    const out = sanitizePhotocopies({ pages: [{ ...page('t1', 'a'), thumb: '', thumbPath: '' }] });
    assert.equal(out.pages[0].thumb, out.pages[0].url);
    assert.equal(out.pages[0].thumbPath, '');
});

test('tidy-up deletes only what the new homework no longer uses', () => {
    const before = { pages: [page('t1', 'a'), page('t1', 'b')], files: [{ path: 'homework_sheets/t1/w.pdf' }] };
    const after = { pages: [page('t1', 'b')], files: [] };
    assert.deepEqual(droppedPhotocopyPaths(before, after).sort(), ['homework_sheets/t1/a.jpg', 'homework_sheets/t1/a_t.jpg', 'homework_sheets/t1/w.pdf']);
    assert.deepEqual(droppedPhotocopyPaths(before, before), []);
    assert.equal(photocopyPaths(null).length, 0);
    assert.equal(hasPhotocopies({ photocopies: after }), true);
    assert.equal(hasPhotocopies({}), false);
});

test('the photocopy-only stand-in text is hidden from families', () => {
    const helpers = readFileSync(new URL('../features/parent/helpers.js', import.meta.url), 'utf8');
    assert.match(helpers, /PHOTOCOPY_ONLY_TEXT/);
    assert.ok(PHOTOCOPY_ONLY_TEXT.length > 5);
});

test('storage rules give photocopies a teacher-owned folder with no Firestore lookup on write', () => {
    const rules = readFileSync(new URL('../storage.rules', import.meta.url), 'utf8');
    const block = rules.slice(rules.indexOf('match /homework_sheets/{userId}/{fileName}'));
    const write = block.split('\n').find((line) => line.includes('allow write'));
    assert.match(write, /ownsFolder\(userId\) && isValidPhotocopyWrite\(\)/);
    assert.doesNotMatch(write, /firestore|hasActiveProfile|isTeacher/);
});

test('PDFs and Word files are recognised; old .doc is told apart', async () => {
    const { documentKind } = await import('../features/photocopies/photocopyCore.mjs');
    assert.equal(documentKind({ name: 'Unit 3.PDF' }), 'pdf');
    assert.equal(documentKind({ name: 'x', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'docx');
    assert.equal(documentKind({ name: 'homework_sheets/t1/abc.docx' }), 'docx');
    assert.equal(documentKind({ name: 'old.doc' }), 'doc');
    assert.equal(documentKind({ name: 'photo.jpg', type: 'image/jpeg' }), '');
    const rules = readFileSync(new URL('../storage.rules', import.meta.url), 'utf8');
    assert.match(rules, /wordprocessingml\.document/);
});

test('photo-only pages join the pinned homework without losing or doubling pages', async () => {
    const { mergePhotocopies } = await import('../features/photocopies/photocopyCore.mjs');
    const earlier = { pages: [page('t1', 'a')], files: [] };
    const added = { pages: [page('t1', 'a'), page('t1', 'b')], files: [] };
    assert.deepEqual(mergePhotocopies(earlier, added).pages.map((p) => p.path), ['homework_sheets/t1/a.jpg', 'homework_sheets/t1/b.jpg']);
    assert.equal(mergePhotocopies(null, added).pages.length, 2);
    const save = readFileSync(new URL('../db/actions/quests.js', import.meta.url), 'utf8');
    assert.match(save, /askUpdateOrNew/);
    assert.match(save, /mergePhotocopies\(pinned\.photocopies, photocopies\)/);
});
