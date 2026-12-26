import test from 'node:test';
import assert from 'node:assert/strict';
import { commitStoryPage } from '../features/trainingGrounds/storyCommit.mjs';
import { firstPending, pendingPath, receiptTransition } from '../features/trainingGrounds/milestones.mjs';

const storyRef = { id: 'story' }, classRef = { id: 'c1' }, pageRef = { id: 'p' };
const params = { storyRef, pageRef, classRef, classId: 'c1', mayNeedParent: true, today: '01-10-2026', yearKey: '2026-27', now: 1,
    expectedPage: '', expectedSentence: '', sentence: 'We wrote a page.', word: 'page', teacher: { uid: 'teacher', name: 'Teacher' },
    timestamp: new Date(2026, 9, 1), students: [{ id: 'a', classId: 'c1' }, { id: 'away', classId: 'c1' }, { id: 'else', classId: 'c2' }],
    attendance: [{ studentId: 'away', date: '01-10-2026' }] };
function fixture() {
    const data = new Map([[classRef, { trainingGrounds: { story: { rounds: 1, lastCountedDate: '30-09-2026' } } }]]);
    let fail = false;
    const run = async (fn) => {
        const working = new Map([...data].map(([key, val]) => [key, structuredClone(val)]));
        const result = await fn({
            get: async (ref) => ({ exists: () => working.has(ref), data: () => working.get(ref) }),
            set: (ref, val) => working.set(ref, val),
            update: (ref, changes) => {
                if (fail && ref === classRef) throw new Error('test write conflict');
                for (const [path, value] of Object.entries(changes)) {
                    const parts = path.split('.'), field = parts.pop();
                    const target = parts.reduce((obj, k) => obj[k] ||= {}, working.get(ref));
                    target[field] = value;
                }
            }
        });
        working.forEach((v, k) => data.set(k, v));
        return result;
    };
    return { data, run, failing: (v) => { fail = v; } };
}
test('first page, chapter, knot and pending class bonus commit together; a failed write or stale author cannot partially save', async () => {
    const db = fixture();
    const save = (extra = {}) => commitStoryPage({ ...params, run: db.run, ...extra });
    db.failing(true); await assert.rejects(save(), /conflict/);
    assert.deepEqual(db.data.get(storyRef), { createdBy: params.teacher });
    assert.ok(!db.data.has(pageRef)); assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 1);
    db.failing(false);
    const result = await save();
    assert.equal(result.game.rounds, 2);
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 1);
    assert.equal(db.data.get(pageRef).sentence, params.sentence);
    assert.deepEqual(firstPending(db.data.get(classRef), 'story'), { day: params.today, round: 2, yearKey: '2026-27', teacherId: 'teacher', heroes: ['a'], status: 'ready' });
    assert.deepEqual(await save(), { saved: true, replay: true });
    await assert.rejects(save({ pageRef: { id: 'different' }, sentence: 'A stale page.' }), /changed/);
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 1);
    assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 2);
    await save({ expectedPage: pageRef.id, expectedSentence: params.sentence, pageRef: { id: 'p2' }, sentence: 'Second page.' });
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 2);
    assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 2);
});
test('durable offer binds class/game/day and earned roll; retries and partial payouts never discard an unpaid hero', () => {
    const otherClass = {}, cls = { trainingPending: { map: { r4: { round: 4, day: 'd2', heroes: [] }, r2: { round: 2, day: 'd1', status: 'ready', heroes: ['a'] } } } };
    assert.equal(firstPending(otherClass, 'map'), null); assert.equal(firstPending(cls, 'hoard'), null);
    const receipt = firstPending(structuredClone(cls), 'map'); assert.equal(receipt.round, 2);
    assert.equal(pendingPath('map', receipt.round), 'trainingPending.map.r2');
    assert.deepEqual(receiptTransition(receipt, 'dismiss'), { accepted: true, update: 'remove' });
    assert.deepEqual(receiptTransition(receipt, 'award'), { accepted: true, update: 'awarding' });
    const paying = { ...receipt, status: 'awarding' };
    assert.deepEqual(receiptTransition(paying, 'dismiss'), { accepted: false });
    assert.deepEqual(receiptTransition(paying, 'award'), { accepted: true, update: null });
    assert.deepEqual(receiptTransition(paying, 'paid'), { accepted: true, update: 'remove' });
    assert.equal(receiptTransition(null, 'award').accepted, false);
});
