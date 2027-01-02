const test = require('node:test');
const assert = require('node:assert/strict');
const { main } = require('../scripts/backfill-school-year-data.cjs');
const { configFrom, createStore } = require('../scripts/school-year-repair-target.cjs');

const project = 'demo-repair';
const school = 'school-b';
const closingYear = '2030-2031';
const env = { GCQ_FIREBASE_PROJECT: project, GCQ_SCHOOL_ID: school, GCQ_CLOSING_YEAR: closingYear };
const fullEnv = { ...env, GCQ_NEXT_YEAR: '2031-2032', GCQ_CLOSING_START_DATE: '2030-09-01', GCQ_CLOSING_END_DATE: '2031-06-30', GCQ_NEXT_START_DATE: '2031-09-01', GCQ_NEXT_END_DATE: '2032-06-30' };
const base = 'projects/' + project + '/databases/(default)/documents/';
const confirm = '--apply=' + project + '/' + school + '/' + closingYear + '/';
const sv = (stringValue) => ({ stringValue });
function mock(target = env, { registry = 200, registryName, status = 'active', legacyClass = true, injected, activeYear = closingYear, stateStatus = 200, studentYear = closingYear } = {}) {
  const calls = [];
  const root = 'artifacts/' + target.GCQ_SCHOOL_ID + '/public/data/';
  const reg = 'schools/' + target.GCQ_SCHOOL_ID;
  const response = (body, code = 200) => ({ ok: code === 200, status: code, json: async () => body });
  const doc = (suffix, fields = {}) => ({ name: base + root + suffix, fields });
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    assert.equal(url.origin, 'https://firestore.googleapis.com');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer synthetic');
    assert.ok(url.pathname.startsWith('/v1/' + base));
    const path = decodeURIComponent(url.pathname.slice(('/v1/' + base).length));
    calls.push({ path, params: url.searchParams, ...options });
    if (path === reg && !options.method) return response({ name: registryName || base + reg, fields: { status: sv(status) } }, registry);
    assert.ok(path.startsWith(root), 'no other school is read or changed');
    if (options.method === 'PATCH') return response({});
    const collection = path.slice(root.length);
    if (collection === 'school_year_state/current') return response(doc(collection, { activeYearKey: sv(activeYear) }), stateStatus);
    if (collection === 'students') return response({ documents: injected ? [injected] : [doc('students/new kid', { createdBy: sv('fixture'), activeSchoolYearKey: sv(studentYear) }), doc('students/existing')] });
    if (collection === 'student_scores') return response({ documents: [doc('student_scores/existing', { gold: { integerValue: '123' } })] });
    if (collection === 'classes') return response({ documents: legacyClass ? [doc('classes/fixture')] : [] });
    return response({});
  };
  return { calls, root, fetchImpl, run: (args = []) => main({ env: target, args, fetchImpl, token: async () => 'synthetic', log() {} }) };
}

test('bad target, invalid dates and ambiguous apply fail before authentication or I/O', async () => {
  for (const [changes, args] of [
    [{ GCQ_SCHOOL_ID: '' }, []], [{ GCQ_SCHOOL_ID: '../other' }, []], [{ GCQ_SCHOOL_ID: ' School-b' }, []],
    [{ GCQ_FIREBASE_PROJECT: '' }, []], [{ GCQ_FIREBASE_PROJECT: 'demo-repair/other' }, []], [{ GCQ_CLOSING_YEAR: '2030-2090' }, []],
    [{}, ['--apply']], [{}, ['--unknown']], [{}, [confirm.replace(school, 'school-a') + 'scores']],
    [{}, [confirm.replace(project, 'another-project') + 'scores']], [{}, [confirm + 'scores', '--dry-run']],
    [{}, [confirm + 'full']], [{}, [confirm + 'scores', '--full-backfill']], [{ GCQ_NEXT_END_DATE: '2032-02-31' }, ['--full-backfill']]
  ]) {
    let calls = 0;
    await assert.rejects(main({ env: { ...fullEnv, ...changes }, args, token() { calls++; }, fetchImpl() { calls++; }, log() {} }));
    assert.equal(calls, 0);
  }
});

test('missing/inactive/mismatched registry or permission does not read or write any school data', async () => {
  for (const options of [{ registry: 404 }, { registry: 403 }, { status: 'suspended' }, { registryName: base + 'schools/school-a' }]) {
    const m = mock(env, options);
    await assert.rejects(m.run([confirm + 'scores']));
    assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b']);
  }
});

test('founding fallback is explicit, only on registry 404, and needs evidence in that exact root', async () => {
  const legacy = { ...env, GCQ_SCHOOL_ID: 'great-class-quest' };
  const yes = mock(legacy, { registry: 404 });
  assert.equal((await yes.run()).dryRun, true);
  assert.deepEqual(yes.calls.slice(0, 2).map((c) => c.path), ['schools/great-class-quest', yes.root + 'classes']);
  const empty = mock(legacy, { registry: 404, legacyClass: false });
  await assert.rejects(empty.run(), /cannot verify/);
  const denied = mock(legacy, { registry: 403 });
  await assert.rejects(denied.run(), /403/);
  assert.equal(denied.calls.length, 1);
});

test('default preview has no PATCH, even with ambient full-backfill values present', async () => {
  const m = mock(fullEnv);
  const result = await m.run();
  assert.equal(result.dryRun, true);
  assert.equal(result.missingScores, 1);
  assert.equal(result.schoolYearDocs, 0);
  assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b', m.root + 'school_year_state/current', m.root + 'students', m.root + 'student_scores']);
});

test('support apply only creates missing score with create-only precondition, not year state, students or existing scores', async () => {
  const m = mock();
  await m.run([confirm + 'scores']);
  const writes = m.calls.filter((c) => c.method === 'PATCH');
  assert.deepEqual(writes.map((c) => c.path), [m.root + 'student_scores/new kid']);
  assert.equal(writes[0].params.get('currentDocument.exists'), 'false');
  assert.deepEqual(JSON.parse(writes[0].body).fields.createdBy, sv('fixture'));
});

test('all full-mode paths are scoped; preview does not write and full apply still supports historical backfill', async () => {
  const m = mock(fullEnv);
  const summary = await m.run(['--full-backfill']);
  assert.equal(summary.classesTagged, 1);
  assert.ok(m.calls.every((c) => !c.method));
  const result = await m.run(['--full-backfill', confirm + 'full']);
  assert.equal(result.schoolYearDocs, 3);
  assert.ok(m.calls.some((c) => c.method === 'PATCH' && c.path === m.root + 'school_year_state/current'));
  assert.ok(m.calls.some((c) => c.method === 'PATCH' && c.path === m.root + 'classes/fixture'));
});

test('list rejects crossed collection/project/school before a name becomes a write; patch checks independently', async () => {
  const m = mock();
  const cfg = configFrom(env, [confirm + 'scores']);
  const store = createStore(cfg, m.fetchImpl, async () => 'synthetic');
  const valid = base + m.root + 'students/fixture';
  await assert.rejects(store.patch('students', valid, { x: sv('x') }), /Unverified/);
  await store.verify();
  for (const bad of [valid.replace(school, 'school-a'), valid.replace(project, 'other-project'), valid.replace('/students/', '/classes/'), valid + '/deep/path', valid.replace('fixture', '..'), 'https://wrong.invalid']) {
    await assert.rejects(store.patch('students', bad, { x: sv('x') }));
    const wrong = mock(env, { injected: { name: bad, fields: {} } });
    await assert.rejects(wrong.run([confirm + 'scores']));
    assert.ok(wrong.calls.every((c) => !c.method));
  }
  assert.equal(m.calls.length, 2);
});

test('pagination keeps one scope and nontrivial document IDs are encoded once', async () => {
  const calls = [];
  const root = 'artifacts/' + school + '/public/data/';
  const name = base + root + 'students/fixture #?%α';
  const cfg = configFrom(env, [confirm + 'scores']);
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    calls.push({ url, options });
    let body;
    if (calls.length === 1) body = { name: base + 'schools/' + school, fields: { status: sv('active') } };
    else if (calls.length === 2) body = { name: base + root + 'school_year_state/current', fields: { activeYearKey: sv(closingYear) } };
    else if (calls.length === 3) body = { documents: [], nextPageToken: 'two & more' };
    else if (calls.length === 4) body = { documents: [{ name }] };
    else body = {};
    return { ok: true, json: async () => body };
  };
  const store = createStore(cfg, fetchImpl, async () => 'synthetic');
  await store.verify();
  const [doc] = await store.list('students');
  await store.patch('students', doc.name, { status: sv('active') });
  assert.equal(calls[2].url.pathname, calls[3].url.pathname);
  assert.equal(calls[3].url.searchParams.get('pageToken'), 'two & more');
  assert.equal(decodeURIComponent(calls[4].url.pathname), '/v1/' + name);
  assert.equal(calls[4].url.hash, '');
});

test('score-only repair refuses stale/missing school year before scanning or writing', async () => {
  for (const options of [{ activeYear: '2031-2032' }, { stateStatus: 404 }, { activeYear: '' }]) {
    const m = mock(env, options);
    await assert.rejects(m.run([confirm + 'scores']));
    assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b', m.root + 'school_year_state/current']);
    assert.ok(m.calls.every((c) => !c.method));
  }
});

test('missing scores with a different or malformed enrollment year require review, not a guessed year', async () => {
  for (const studentYear of ['2029-2030', 'old', '']) {
    const m = mock(env, { studentYear });
    await assert.rejects(m.run([confirm + 'scores']), /enrollment/);
    assert.ok(m.calls.every((c) => !c.method));
  }
});

test('legacy enrollment with no year uses the verified school year, never an ambient fallback', async () => {
  const legacy = { name: base + 'artifacts/' + school + '/public/data/students/legacy', fields: {} };
  const m = mock(env, { injected: legacy });
  await m.run([confirm + 'scores']);
  const writes = m.calls.filter((c) => c.method === 'PATCH');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].path, m.root + 'student_scores/legacy');
  assert.deepEqual(JSON.parse(writes[0].body).fields.activeSchoolYearKey, sv(closingYear));
});
