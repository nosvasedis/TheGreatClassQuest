import test from 'node:test';
import assert from 'node:assert/strict';
import { LAST_LOOK, SET_OFF_MS, buildRealmStory, dayInWords, frameOn, progressAt, realmClock, realmNotes, walkFrames, whenAtProgress, worldCues } from '../features/realmStoryCore.mjs';
import { WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';

const roster = [{ id: 'a', name: 'Maria Papa' }, { id: 'b', name: 'Nikos' }];
const classData = { id: 'c1', name: 'Dragon Riders 5A', logo: '🐉', questLevel: 'B', mapJournal: { '2026-12': { silver: { date: '2026-12-04' } } } };
const tell = (realmId, more = {}) => buildRealmStory({ classData, roster, realmId, monthKey: '2026-12', today: '2026-12-25', goal: 200, ...more });

test('the road is told from the village, past every realm reached before', () => {
    const story = tell('gold', { pct: 63, stars: 126 });
    assert.deepEqual(story.passed.map((s) => [s.id, s.day]), [['silver', '4 December'], ['gold', '25 December']]);
    assert.equal(story.standsAt, 63);
    assert.equal(story.percent, 63);
    assert.deepEqual(story.next, { id: 'crystal', label: 'Crystal Realm', starsNeeded: 44 });
    assert.match(story.lines.legs[0], /Silver Peaks, 4 December/);
    assert.equal(tell('nowhere'), null);
    assert.equal(tell('crystal', { pct: 86, stars: 172 }).next.id, 'portal');
    assert.equal(dayInWords('nonsense'), '');
});

test('without the numbers nothing is guessed', () => {
    const story = tell('silver');
    assert.equal(story.percent, null);
    assert.equal(story.next.starsNeeded, 0);
    assert.equal(story.standsAt, 33);
});

test('a growth league hears no count', () => {
    const story = tell('gold', { classData: { ...classData, name: 'Bees', questLevel: 'Pre-Junior', mapJournal: {} }, pct: 63, stars: 126, today: '' });
    assert.equal(story.percent, null);
    assert.equal(story.next.starsNeeded, 0);
    assert.doesNotMatch(JSON.stringify([story.lines, story.headline, story.title]), /\d/);
});

test('the clock runs forward and every line stays long enough to read', () => {
    for (const id of ['silver', 'gold', 'crystal']) {
        const story = tell(id, { pct: 90, stars: 180 });
        const clock = realmClock(story);
        clock.beats.slice(1).forEach((beat, i) => assert.ok(beat.at - clock.beats[i].at >= 2900, `${id} ${beat.chapter}`));
        assert.ok(clock.end <= 28000, `${id} takes ${clock.end} ms`);
        let before = -1;
        for (let ms = 0; ms <= clock.end; ms += 50) {
            const now = progressAt(clock, ms);
            assert.ok(now >= before - 1e-9, `${id} never walks back`);
            before = now;
        }
        assert.equal(before, story.standsAt);
        const cues = worldCues(story, clock);
        cues.slice(1).forEach((cue, i) => assert.ok(cue.at >= cues[i].at));
        story.passed.forEach((stop) => assert.ok(cues.some((cue) => cue.realm === stop.id), `${id}: ${stop.id} wakes`));
        assert.ok(Math.abs(progressAt(clock, whenAtProgress(clock, 26)) - 26) < 0.5);
        const notes = realmNotes(story, clock);
        notes.forEach((note, i) => { assert.ok(note.at >= 0 && note.strength <= 1); if (i) assert.ok(note.at >= notes[i - 1].at); });
    }
});

test('the camera never shows the edge of the world, and moves without a jump', () => {
    for (const [w, h] of [[1366, 768], [1920, 1080], [390, 844], [1024, 768]]) {
        for (const id of ['silver', 'gold', 'crystal']) {
            const story = tell(id, { pct: 90, stars: 180 });
            const clock = realmClock(story);
            const frames = walkFrames(story, clock, w, h);
            assert.deepEqual(frames[0].camera, frameOn(LAST_LOOK[id], w, h), 'it opens on the picture of the card');
            assert.equal(frames[0].offset, 0);
            assert.equal(frames.at(-1).offset, 1);
            frames.forEach(({ offset, camera, token }, i) => {
                assert.ok(camera.x <= 0 && camera.y <= 0 && camera.x + WORLD_W * camera.scale >= w - 0.5 && camera.y + WORLD_H * camera.scale >= h - 0.5, `${id} ${w}×${h} frame ${i}`);
                const seen = { x: camera.x + token.x * camera.scale, y: camera.y + token.y * camera.scale };
                if (offset * clock.gather >= SET_OFF_MS) assert.ok(seen.x > 0 && seen.x < w && seen.y > 0 && seen.y < h, `${id} ${w}×${h}: the class stays in sight`);
                if (i) assert.ok(Math.hypot(camera.x - frames[i - 1].camera.x, camera.y - frames[i - 1].camera.y) < Math.max(w, h) * 0.09, `${id} ${w}×${h} jumps at ${i}`);
            });
        }
    }
    assert.equal(frameOn({ x: 0, y: 0, wide: 800 }, 1600, 900).x, 0);
});
