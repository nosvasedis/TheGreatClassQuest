// Homework reaches families from the server: a trigger on every new homework doc (retried until it
// works) plus a nightly safety net, so a browser that loses the network can never leave families
// without it, and the teacher never sees "parent homework did not sync".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { planAssignmentSync, athensDayDmy } = require('../functions/homeworkSyncCore.cjs');
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a plain homework is sent for the day it was set, in Greek time', () => {
    // 22:30 UTC on 7 Dec is already 8 Dec in Athens.
    const createdAt = { seconds: Date.UTC(2026, 11, 7, 22, 30) / 1000 };
    const plan = planAssignmentSync({ classId: 'c1', text: 'Page 12', createdAt, createdBy: { uid: 't1' } }, { className: 'Owls' });
    assert.equal(plan.lessonDate, '08-12-2026');
    assert.equal(plan.title, 'Owls Homework');
    assert.equal(plan.publisherUid, 't1');
    assert.equal(plan.testData, null);
});

test('a homework with a test uses the test date and title', () => {
    const plan = planAssignmentSync({
        classId: 'c1', text: 'Revise unit 3', testData: { date: '2026-12-15', title: 'Unit 3 test' },
        photocopies: { pages: [] }, createdAt: new Date()
    });
    assert.equal(plan.lessonDate, '2026-12-15');
    assert.equal(plan.title, 'Unit 3 test');
    assert.deepEqual(plan.photocopies, { pages: [] });
});

test('nothing to send is skipped, never retried forever', () => {
    assert.equal(planAssignmentSync(null).skip, 'missing');
    assert.equal(planAssignmentSync({ classId: 'c1', text: '  ' }).skip, 'empty');
    assert.equal(planAssignmentSync({ text: 'x' }).skip, 'empty');
    assert.equal(athensDayDmy(new Date(Date.UTC(2026, 5, 30, 21, 30))), '01-07-2026');
});

test('the server trigger retries, skips replaced homework, and the nightly net resends', () => {
    const index = read('functions/index.js');
    const trigger = index.slice(index.indexOf('exports.syncQuestAssignmentOnCreate'));
    assert.match(trigger, /document: 'artifacts\/\{schoolId\}\/public\/data\/quest_assignments\/\{assignmentId\}'/);
    assert.match(trigger.slice(0, 400), /retry: true/);
    const sender = index.slice(index.indexOf('async function sendAssignmentToFamilies'), index.indexOf('async function resendUnsyncedHomework'));
    assert.match(sender, /if \(!assignmentSnap\.exists\) return 'replaced';/);
    assert.match(sender, /familySync: \{ status: 'synced'/);
    assert.match(sender, /throw error;/);
    const purge = index.slice(index.indexOf('exports.purgeLeftSchoolStudents'));
    assert.match(purge.slice(0, 600), /await resendUnsyncedHomework\(\)\.catch/);
});

test('the browser no longer sends homework itself or warns that it did not sync', () => {
    const quests = read('db/actions/quests.js');
    assert.doesNotMatch(quests, /syncQuestAssignmentToParentHomework\(/);
    assert.doesNotMatch(quests, /parent homework did not sync/);
    const changes = read('db/actions/lessonChanges.js');
    assert.doesNotMatch(changes, /syncQuestAssignmentToParentHomework\(/);
    // A moved test is a new doc: it must not carry the old doc's "already sent" note.
    assert.match(changes, /const \{ id, familySync: _sentBefore, \.\.\.rest \} = test;/);
});
