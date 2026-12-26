import test from 'node:test';
import assert from 'node:assert/strict';
import { crownInTransaction } from '../db/heroCrown.mjs';

/** A tiny database with real transactions: a write to something another one changed starts it again. */
function database(seed) {
    const store = new Map(Object.entries(seed).map(([path, data]) => [path, { data, version: 1 }]));
    let pages = 0;
    async function run(work, { fail = false } = {}) {
        for (let attempt = 0; attempt < 5; attempt += 1) {
            const seen = new Map(); const writes = [];
            const result = await work({
                async get(ref) {
                    assert.equal(writes.length, 0, 'all reads come before any write');
                    await new Promise((r) => setTimeout(r, 1));
                    const row = store.get(ref.path); seen.set(ref.path, row?.version || 0);
                    return { id: ref.id, exists: () => Boolean(row), data: () => structuredClone(row?.data) };
                },
                set(ref, data, options) { writes.push([ref, data, options?.merge]); },
                update(ref, data) { assert.ok(store.has(ref.path)); writes.push([ref, data, true]); }
            });
            if (fail) throw new Error('offline');
            if ([...seen].some(([path, version]) => (store.get(path)?.version || 0) !== version)) continue;
            for (const [ref, data, merge] of writes) {
                const row = store.get(ref.path); const next = merge ? { ...row?.data } : {};
                for (const [key, value] of Object.entries(data)) next[key] = value?.add ? (next[key] || 0) + value.add : value;
                store.set(ref.path, { data: next, version: (row?.version || 0) + 1 });
            }
            return result;
        }
        throw new Error('contention');
    }
    const ref = (path) => ({ path, id: path.split('/').at(-1) });
    return {
        get: (path) => store.get(path)?.data,
        remove: (path) => store.delete(path),
        change: (path, fields) => { const row = store.get(path); Object.assign(row.data, fields); row.version++; },
        crown(children, { date = '25-12-2026', fail, draw, roster = children, cached = {} } = {}) {
            pages += 1;
            const newPageRef = ref(`logs/page${pages}`);
            return run((transaction) => crownInTransaction(transaction, {
                lessonDate: date, yearKey: '2026', yearContext: { activeYearKey: '2026', lastClosedYearKey: '2025' },
                classRef: ref('classes/c'), newPageRef, pageRefOf: (id) => ref(`logs/${id}`), scoreRefOf: (id) => ref(`scores/${id}`), studentRefOf: (id) => ref(`students/${id}`),
                present: children.map((id) => ({ id, name: id.toUpperCase(), score: cached[id] || structuredClone(store.get(`scores/${id}`)?.data) || null })),
                rosterIds: roster, buildPage: (hero, heroStudentId) => ({ hero, heroStudentId, pageStatus: 'awaiting', date }),
                newScore: (data) => data, serverTimestamp: () => 'now', increment: (add) => ({ add }), draw
            }), { fail });
        }
    };
}
const children = ['a', 'b', 'c'];
const fresh = (extra = {}) => database({ 'classes/c': { createdBy: { uid: 'teacher' } }, ...Object.fromEntries(children.map((id) => [`students/${id}`, { classId: 'c', createdBy: { uid: 'teacher' } }])), ...Object.fromEntries(children.map((id) => [`scores/${id}`, { heroOfDayWins: 0, heroOfDayWinsYearKey: '2026', ...extra[id] }])) });

test('one press writes the page, the +1 and the turn together', async () => {
    const db = fresh();
    const { heroStudentId, logId } = await db.crown(children);
    assert.equal(db.get(`logs/${logId}`).hero, heroStudentId.toUpperCase());
    assert.equal(db.get(`scores/${heroStudentId}`).heroOfDayWins, 1);
    const { heroRotation } = db.get('classes/c');
    assert.deepEqual([heroRotation.lastHeroId, heroRotation.turns[heroStudentId], heroRotation.lastCrown.logId], [heroStudentId, 1, logId]);
});

test('two computers at the same moment make one hero', async () => {
    const db = fresh();
    const [one, two] = await Promise.all([db.crown(children), db.crown(children)]);
    assert.equal([one, two].filter((r) => r.already).length, 1);
    assert.equal(one.logId, two.logId);
    assert.equal(children.reduce((sum, id) => sum + db.get(`scores/${id}`).heroOfDayWins, 0), 1);
    assert.equal((await db.crown(children, { date: '26-12-2026' })).already, undefined);
});

test('a save that fails costs nobody a turn or a Mask', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    await assert.rejects(db.crown(children, { fail: true }), /offline/);
    assert.equal(db.get('classes/c').heroRotation, undefined);
    assert.equal(db.get('scores/b').pendingHeroStatus, true);
    const { heroStudentId } = await db.crown(children);
    assert.equal(heroStudentId, 'b');
    assert.equal(db.get('scores/b').pendingHeroStatus, false);
});

test('a Mask stays with a child who is away', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const { heroStudentId } = await db.crown(['a', 'c'], { roster: children });
    assert.notEqual(heroStudentId, 'b');
    assert.equal(db.get('scores/b').pendingHeroStatus, true);
});

test('a deleted page frees the day, and an empty classroom honours the class', async () => {
    const db = fresh();
    const { logId } = await db.crown(children);
    db.remove(`logs/${logId}`);
    assert.equal((await db.crown(children)).already, undefined);
    const empty = await db.crown([], { date: '27-12-2026', roster: children });
    assert.equal(empty.heroStudentId, null);
    assert.equal(db.get(`logs/${empty.logId}`).hero, 'The Class Team');
});

test('last year\'s crowns start again from one, and a child without a score gets one', async () => {
    const db = database({ 'classes/c': {}, 'scores/a': { heroOfDayWins: 7, heroOfDayWinsYearKey: '2025' } });
    await db.crown(['a']);
    assert.equal(db.get('scores/a').heroOfDayWins, 1);
    const { heroStudentId } = await db.crown(['new'], { date: 'x' });
    assert.equal(db.get(`scores/${heroStudentId}`).heroOfDayWins, 1);
});

test('live Mask and crown count take priority over stale local scores', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const cached = { a: { pendingHeroStatus: true }, b: { pendingHeroStatus: false } };
    const out = await db.crown(children, { cached, draw: () => 0 });
    assert.equal(out.heroStudentId, 'b'); assert.equal(db.get('scores/b').pendingHeroStatus, false);
    const stale = fresh({ a: { heroOfDayWins: 3 } });
    assert.equal((await stale.crown(['a', 'b'], { cached: { a: { heroOfDayWins: 0 }, b: { heroOfDayWins: 2 } }, draw: () => 0 })).heroStudentId, 'b');
});
test('redrawing a deleted crown transfers exactly one win, restores the old Mask and turn, even with two clients', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const first = await db.crown(children); assert.equal(first.heroStudentId, 'b'); db.remove(`logs/${first.logId}`);
    const args = { roster: children, draw: () => 0 };
    const [a, b] = await Promise.all([db.crown(['a', 'c'], args), db.crown(['a', 'c'], args)]);
    assert.equal(a.logId, b.logId);
    assert.deepEqual(children.map((id) => db.get(`scores/${id}`).heroOfDayWins), [1, 0, 0]);
    assert.equal(db.get('scores/b').pendingHeroStatus, true); assert.equal(db.get('classes/c').heroRotation.turns.b, 0);
    db.remove(`logs/${a.logId}`); await db.crown(children, args);
    assert.deepEqual(children.map((id) => db.get(`scores/${id}`).heroOfDayWins), [0, 1, 0]);
    assert.equal(db.get('scores/b').pendingHeroStatus, false);
});
test('same winner during redraw gets only the original win; legacy deletion never spends or grants a second crown', async () => {
    const db = fresh(); const first = await db.crown(['a']); db.remove(`logs/${first.logId}`); await db.crown(['a']);
    assert.equal(db.get('scores/a').heroOfDayWins, 1);
    const old = database({ 'classes/c': { heroRotation: { lastCrown: { date: '25-12-2026', logId: 'old' } } }, 'scores/a': { heroOfDayWins: 1 } });
    assert.equal((await old.crown(['a'])).already, true); assert.equal(old.get('scores/a').heroOfDayWins, 1);
});

test('redraw cannot touch a transferred student, reset score, new Mask or another crown', async () => {
    for (const [path, change] of [['students/b', { createdBy: { uid: 'other' } }], ['students/b', { classId: 'd' }],
        ['scores/b', { pendingHeroStatus: true }], ['scores/b', { heroOfDayWinsYearKey: '2027', heroOfDayWins: 3 }],
        ['scores/b', { lastHeroCrownLogId: 'another-class' }]]) {
        const db = fresh({ b: { pendingHeroStatus: true } }); const first = await db.crown(children);
        db.remove(`logs/${first.logId}`); db.change(path, change);
        const before = structuredClone(db.get('scores/b')); const out = await db.crown(['a', 'c'], { roster: children });
        assert.equal(out.already, true); assert.equal(out.logId, first.logId);
        assert.equal(db.get(`logs/${out.logId}`).heroStudentId, 'b');
        assert.deepEqual(db.get('scores/b'), before); assert.equal(db.get('scores/a').heroOfDayWins, 0);
    }
});
