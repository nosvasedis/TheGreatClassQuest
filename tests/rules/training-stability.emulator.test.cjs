// Run only against an explicitly local demo emulator, with invented class/hero identifiers.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const sdk = require('firebase/firestore');
const local = /^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '');
if (local) test('first page, chapter, knots and durable milestone obey real rules and replay atomically', async () => {
    const env = await initializeTestEnvironment({ projectId: 'demo-gcq-training-stability', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    const data = 'artifacts/great-class-quest/public/data', yearKey = '2026-2027';
    try {
        await env.clearFirestore();
        await env.withSecurityRulesDisabled(async (c) => {
            const db = c.firestore(); const put = (p, v) => sdk.setDoc(sdk.doc(db, p), v);
            await Promise.all([put('user_profiles/teacher', { role: 'teacher', status: 'active' }),
                put(`${data}/school_year_state/current`, { activeYearKey: yearKey, status: 'active' }),
                put(`${data}/classes/c1`, { schoolYearKey: yearKey, createdBy: { uid: 'teacher' },
                    trainingGrounds: { story: { rounds: 1, lastCountedDate: '01-10-2026' } } })]);
        });
        const db = env.authenticatedContext('teacher').firestore(), classRef = sdk.doc(db, data, 'classes', 'c1');
        const storyRef = sdk.doc(db, data, 'story_data', 'c1'), pageRef = sdk.doc(storyRef, 'story_history', 'testPage');
        const { commitStoryPage } = await import('../../features/trainingGrounds/storyCommit.mjs');
        const params = { run: (fn) => sdk.runTransaction(db, fn), classId: 'c1', classRef, pageRef, storyRef, yearKey,
            students: [{ id: 'hero', classId: 'c1' }], attendance: [], expectedPage: '', expectedSentence: '',
            sentence: 'The owl landed.', word: 'owl', today: '02-10-2026', now: 1, timestamp: sdk.serverTimestamp(),
            teacher: { uid: 'teacher', name: 'Teacher' }, mayNeedParent: true };
        const first = await commitStoryPage(params);
        assert.equal(first.game.rounds, 2);
        // Same immutable page ID after an uncertain network acknowledgement.
        assert.equal((await commitStoryPage(params)).replay, true);
        assert.equal((await sdk.getDoc(storyRef)).data().storyAdditionsCount, 1);
        assert.equal((await sdk.getDoc(pageRef)).data().sentence, params.sentence);
        assert.deepEqual((await sdk.getDoc(classRef)).data().trainingPending.story.r2.heroes, ['hero']);
        const key = 'trainingPending.story.r2';
        await sdk.updateDoc(classRef, { [`${key}.status`]: 'awarding' });
        await sdk.updateDoc(classRef, { [key]: sdk.deleteField() });
        assert.ok(!(await sdk.getDoc(classRef)).data().trainingPending.story.r2);
    } finally { await env.cleanup(); }
});
