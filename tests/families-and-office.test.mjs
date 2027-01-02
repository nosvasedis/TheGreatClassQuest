import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createLoginBook, studentOnPage } from '../features/familyAccessCore.mjs';
import { createMessageDrafts } from '../features/parent/messageDrafts.mjs';
import { jarCounts, jarSkillOf, packJar } from '../features/parent/starJar.js';
import { droppedPhotocopyPaths, MAX_PAGES, PHOTOCOPY_ONLY_TEXT, photocopyPaths, sanitizePhotocopies } from '../features/photocopies/photocopyCore.mjs';
import server from '../functions/photocopies.cjs';
import { createSecretaryActivation } from '../scripts/lib/schoolAdmin.cjs';
import { readFileSync, ROOT } from './helpers/source.mjs';

describe('Family access', () => {
const mine = [
    { id: 'z', name: 'Zoe Winter', classId: 'c1' },
    { id: 'a', name: 'Alex Pine', classId: 'c2' },
    { id: 'm', name: 'Maria Vale', classId: 'c1' },
];

test('the student who was pressed is the one on the page', () => {
    assert.deepEqual(studentOnPage({ manageable: mine, all: mine, askedId: 'z', classId: 'c2' }), { student: mine[0], mine: true });
});

test('a student whose login the Office keeps is never swapped for another student', () => {
    const other = { id: 'x', name: 'Iris Stone', classId: 'c9' };
    assert.deepEqual(studentOnPage({ manageable: mine, all: [...mine, other], askedId: 'x' }), { student: other, mine: false });
});

test('with nobody pressed, the class in the header comes first', () => {
    assert.equal(studentOnPage({ manageable: mine, all: mine, classId: 'c1' }).student.id, 'm');
    assert.equal(studentOnPage({ manageable: mine, all: mine, classId: 'none' }).student.id, 'a');
    assert.deepEqual(studentOnPage({ manageable: [], all: [] }), { student: null, mine: false });
});

test('the login book tells "no login" apart from "not looked up yet"', () => {
    const book = createLoginBook();
    assert.equal(book.has('a'), false);
    assert.equal(book.put('a', null), true);
    assert.equal(book.has('a'), true);
    assert.equal(book.get('a'), null);
    assert.equal(book.put('a', null), false);
    assert.equal(book.put('a', { username: 'alex.p' }), true);
    assert.deepEqual(book.missing(['a', 'z']), ['z']);
    assert.deepEqual(book.links(), { a: { username: 'alex.p' } });
});

test('a slow old answer never replaces a newer one', () => {
    const book = createLoginBook();
    const old = book.ask('a');
    const fresh = book.ask('a');
    assert.equal(book.put('a', { username: 'alex.new' }, fresh), true);
    assert.equal(book.put('a', null, old), false);
    assert.deepEqual(book.get('a'), { username: 'alex.new' });
});
});

describe('Family star jar', () => {
const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

test('the jar holds exactly this month\'s stars, split by skill', () => {
    for (const monthly of [0, 1, 3, 7.5, 14, 42.5, 63]) {
        const split = jarCounts({ progress: { monthlyStars: monthly }, monthReasons: { teamwork: 5, creativity: 3, respect: 2.5, focus: 4, quiet_dragon: 0.5, correction: -2 } });
        assert.equal(sum(split.counts), monthly);
        assert.equal(packJar(split.whole + (split.halfSkill ? 1 : 0), 7).spots.length, split.whole + (split.halfSkill ? 1 : 0));
    }
});

test('class games join the skill they train; other reasons are special stars', () => {
    assert.equal(jarSkillOf('torn_map'), 'teamwork');
    assert.equal(jarSkillOf('round_table'), 'respect');
    assert.equal(jarSkillOf('quiz_of_the_week'), 'special');
});

test('no tally and no recent moments: every star is a special star', () => {
    const split = jarCounts({ progress: { monthlyStars: 5 } });
    assert.deepEqual(split.counts.special, 5);
    assert.equal(split.coloured, false);
});

test('stars stay inside the glass', () => {
    const { spots, size } = packJar(120, 3);
    assert.equal(spots.length, 120);
    spots.forEach((s) => {
        assert.ok(s.x - size * 0.3 > 17 && s.x + size * 0.3 < 103, `x ${s.x}`);
        assert.ok(s.y > 30 && s.y < 130, `y ${s.y}`);
    });
});
});

describe('Parent message drafts', () => {
test('a newer draft revision survives an older reply even when text returns to the same words', () => {
    const m = createMessageDrafts(), e = m.select('user','student','thread','A');
    m.write(e,'Draft'); const send = m.begin(e);
    assert.equal(m.begin(e), null);
    m.write(e,'New'); m.write(e,'Draft');
    assert.equal(m.finish(send,true),false);
    assert.equal(e.text,'Draft'); assert.equal(e.pending,false);
    const b = m.select('user','student','thread','B');
    assert.equal(b.text,''); m.write(b,'Different');
    assert.equal(m.select('user','student','thread','A'),e);
    assert.equal(m.finish(m.begin(e),true),true);
    assert.equal(b.text,'Different');
});

test('student, login and compose topic never inherit another draft and stale callbacks cannot clear their values', () => {
    const m = createMessageDrafts(), a = m.select('u','s','compose','question');
    m.write(a,'Private'); const req = m.begin(a);
    assert.equal(m.select('u','s','compose','absence').text,'');
    assert.equal(m.select('u','s','thread','question').text,'');
    const b = m.select('u','other','compose','question'); m.write(b, 'B');
    assert.equal(m.finish(req,true),false); assert.equal(b.text,'B');
    assert.equal(m.select('other','other','compose','question').text,'');
    m.clear(); assert.notEqual(m.select('u','s','compose','question'),a);
});
});

describe('Secretary message scope', () => {
const source = readFileSync(new URL('../features/secretaryConsole.js', import.meta.url), 'utf8');
function harness() {
    let thread = { id: 'A', studentId: 'student-a' }, user = 'office', epoch = 0, field, response;
    const sends = [];
    const state = { get: () => user, getSessionRevision: () => epoch };
    const getActiveThread = () => thread;
    const setBusyState = (button, pending) => { button.disabled = pending; };
    const document = { getElementById: id => id === 'secretary-message-text' ? field : id === 'secretary-message-type' ? { value: 'school-message' } : field.button };
    const postCommunicationMessage = payload => { sends.push(payload); return new Promise(resolve => { response = resolve; }); };
    const deps = { createMessageDrafts, state, getActiveThread, setBusyState, document, postCommunicationMessage, showToast: () => {} };
    const helpers = source.slice(source.indexOf('const officeDrafts ='), source.indexOf('let listenersWired'));
    const handler = source.slice(source.indexOf("        if (event.target.id === 'secretary-message-form')"), source.indexOf("        if (event.target.id === 'secretary-school-name-form')"));
    const api = new Function(...Object.keys(deps), helpers + '\nreturn {wireOfficeDraft, officeDrafts, officeFields, submit: async event => {'+handler+'}}')(...Object.values(deps));
    function draw(id = thread.id) {
        if(field) api.officeDrafts.write(api.officeFields.get(field),field.value);
        thread = { id, studentId:'student-'+id };
        const button = { disabled: false };
        field = { value:'', button };
        field.form = { id:'secretary-message-form', querySelector: sel => sel === '#secretary-message-text' ? field : button };
        api.wireOfficeDraft({querySelector: () => field});
    }
    function write(value) { field.value = value; api.officeDrafts.write(api.officeFields.get(field),value); }
    draw();
    return { sends, draw, write, current:()=>field, send:()=>api.submit({target:field.form,preventDefault(){}}), ack:()=>response(), newLogin:()=>{epoch++;draw();} };
}

test('Office A sends once, a live redraw stays busy, switching to B and late completion preserves B', async () => {
    const h = harness();
    h.write('first'); const first=h.send();
    h.draw('A'); assert.equal(h.current().button.disabled,true);
    await h.send(); assert.equal(h.sends.length,1);
    h.draw('B'); assert.equal(h.current().value,'');
    h.write('B private'); h.ack(); await first;
    assert.equal(h.sends[0].threadId,'A'); assert.equal(h.current().value,'B private');
    assert.equal(h.current().button.disabled,false);
    h.draw('A'); assert.equal(h.current().value,'');
});

test('same thread edits while sending, and new session, survive stale completion', async () => {
    const h=harness(); h.write('old'); const first=h.send(); h.write('new');
    h.draw(); h.ack(); await first; assert.equal(h.current().value,'new');
    const second=h.send(); h.newLogin(); h.write('fresh'); h.ack(); await second;
    assert.equal(h.current().value,'fresh');
});
});

describe('Secretary activation', () => {
function fakeDb(role = null) {
  const writes = [];
  return {
    writes,
    doc(docPath) {
      return {
        async get() {
          if (docPath.endsWith('/school_roles/secretary') && role) {
            return { exists: true, data: () => role };
          }
          return { exists: false, data: () => null };
        },
        async set(data, options) {
          writes.push({ docPath, data, options });
        },
      };
    },
  };
}

test('founding activation stores only a SHA-256 hash and expires after seven days', async () => {
  const db = fakeDb();
  const before = Date.now();
  const result = await createSecretaryActivation(db, {
    purpose: 'founding',
    siteUrl: 'https://school.example/',
  });
  const write = db.writes.at(0);
  const token = new URL(result.activationUrl).hash.replace('#secretary-setup=', '');
  assert.equal(write.docPath.endsWith('/admin_bootstrap/secretary'), true);
  assert.match(write.data.tokenHash, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(write.data).includes(token), false);
  assert.equal(write.data.status, 'pending');
  assert.equal(write.data.purpose, 'founding');
  const expiresMs = new Date(result.expiresAt).getTime();
  assert.ok(expiresMs >= before + (7 * 24 * 60 * 60 * 1000) - 1000);
  assert.ok(expiresMs <= before + (7 * 24 * 60 * 60 * 1000) + 2000);
});

test('recovery activation is linked to the canonical UID and expires after 24 hours', async () => {
  const db = fakeDb({ uid: 'secretary-uid', status: 'active' });
  const before = Date.now();
  const result = await createSecretaryActivation(db, { purpose: 'recovery', siteUrl: 'https://school.example' });
  const write = db.writes.at(0);
  assert.equal(write.data.targetUid, 'secretary-uid');
  assert.equal(write.data.purpose, 'recovery');
  const duration = new Date(result.expiresAt).getTime() - before;
  assert.ok(duration >= (24 * 60 * 60 * 1000) - 1000);
  assert.ok(duration <= (24 * 60 * 60 * 1000) + 2000);
});

test('founding activation refuses to replace an active Secretary and links are randomized', async () => {
  await assert.rejects(
    createSecretaryActivation(fakeDb({ uid: 'active', status: 'active' }), { purpose: 'founding' }),
    /already exists/,
  );
  const first = await createSecretaryActivation(fakeDb(), { purpose: 'handover' });
  const second = await createSecretaryActivation(fakeDb(), { purpose: 'handover' });
  assert.notEqual(first.activationUrl, second.activationUrl);
});

test('migration is dry-run by default, exact-confirmed, scoped, and redacts the link from audit', () => {
  const source = readFileSync(path.resolve(ROOT, 'scripts', 'migrate-secretary-admin.cjs'), 'utf8');
  assert.match(source, /dryRun: true/);
  assert.match(source, /HANDOVER-\$\{options\.projectId\}/);
  assert.match(source, /auth\.deleteUser\(oldUid\)/);
  assert.match(source, /batch\.delete\(db\.doc\(`\$\{PROFILE_COLLECTION\}\/\$\{oldUid\}`\)\)/);
  assert.match(source, /schoolAdmin: FieldValue\.delete\(\)/);
  assert.match(source, /activationUrl: '\[REDACTED: printed once to the operator console\]'/);
});
});

// Homework photocopies: the app and the Cloud Function keep exactly the same pages, only ones in a
// homework_sheets folder on Firebase Storage, and tidy-up never deletes a page still in use.
describe('Photocopies', () => {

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
});

test('the photocopy-only stand-in text is hidden from families', () => {
    const helpers = readFileSync(new URL('../features/parent/helpers.js', import.meta.url), 'utf8');
    assert.match(helpers, /PHOTOCOPY_ONLY_TEXT/);
    assert.ok(PHOTOCOPY_ONLY_TEXT.length > 5);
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
});
});

// A test moved to a make-up lesson is saved as a new homework doc. The server skips any doc already
// marked as sent (familySync 'done'), so the copy must not carry the old doc's mark.
describe('Moved test family sync', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a moved test is sent to the families again', () => {
    assert.match(read('functions/index.js'), /assignment\.familySync\?\.status === 'done'\) return \{ skipped: 'done' \}/);
    assert.match(read('db/actions/lessonChanges.js'), /const \{ id, familySync: _sentBefore, \.\.\.rest \} = test;/);
});
});
