import test from 'node:test';
import assert from 'node:assert/strict';
import { campfireWords, readCampfireDay } from '../features/campfireDay.mjs';

test('the day is told from what the app saw, with no child named and no lesson claimed', () => {
    const day = readCampfireDay({
        awards: [{ reason: 'teamwork', stars: 1, studentId: 's1' }, { reason: 'teamwork', stars: 1 }, { reason: 'correction', stars: -1 }],
        learned: { items: [{ source: 'trial', label: 'Dictation: Animals' }, { source: 'homework', label: 'Student book p.40' }] },
        storyWord: 'lantern', quizPlayed: true, bounties: 1
    });
    const text = day.moments.map((m) => m.text).join('\n');
    assert.match(text, /dictation/); assert.match(text, /lantern/); assert.match(text, /Quiz of the Week/); assert.match(text, /bounty/);
    assert.doesNotMatch(text, /p\.40|homework|s1/i);
    assert.equal(day.kinds[0], 'trial', 'the strongest moment leads the question');
    assert.ok(day.kinds.includes('words'));
});

test('an evening with nothing recorded still works', () => {
    assert.deepEqual(readCampfireDay().moments, []);
    assert.deepEqual(readCampfireDay().kinds, ['words']);
});

test('the words say honestly where they come from', () => {
    const w = (list, date) => list.map((x) => ({ w: x, date }));
    assert.equal(campfireWords({ met: w(['a', 'b', 'c'], '2026-12-16'), league: 'A', date: '2026-12-16' }).from, 'today');
    assert.equal(campfireWords({ met: w(['a', 'b', 'c'], '2026-12-10'), league: 'A', date: '2026-12-16', since: '2026-12-02' }).from, 'met');
    const bank = campfireWords({ met: w(['a'], '2026-10-01'), league: 'A', date: '2026-12-16', since: '2026-12-02' });
    assert.equal(bank.from, 'league'); assert.ok(bank.topic && bank.words.length >= 6);
    assert.notEqual(bank.topic, campfireWords({ league: 'A', date: '2026-12-17' }).topic, 'another topic the next evening');
});
