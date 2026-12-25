import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RING, STAGE_LIGHTS, crowdLayout, runeSpots, stageLayout, stageLight } from '../features/portalStage/portalStageCore.mjs';
import { portalBeats, portalNotes } from '../features/portalStage/portalTimeline.mjs';
import { buildPortalStory, isGrowthClass, normalizeCrossing } from '../features/portalStoryCore.mjs';
import { evaluatePortal } from '../features/questRanksCore.mjs';
import { endHtml, guardianSceneHtml, guardianWords, pipsHtml, riddleHtml } from '../features/portalGuardianView.mjs';
import { portalPiecesHtml } from '../ui/modals/crystalPortalView.mjs';
import { buildPortalView } from '../features/crystalPortalCore.mjs';

const roster = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `Hero${String.fromCharCode(65 + (i % 26))} Last`, classId: 'c1' }));
const growthClass = { id: 'c1', name: 'Tiny Dragons', logo: '🐉', questLevel: 'Pre-Junior' };
const statusOf = (level, virtue) => evaluatePortal({ level, goal: 300, heroStars: Array(12).fill(26), virtueStars: { teamwork: virtue, creativity: 90, respect: 90, focus: 90 } });
/** What a reader sees or hears: tags and the teacher's tooltips taken out. */
const spoken = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/ title="[^"]*"/g, '').replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'");

function stories(classData, n = 12) {
    const crossing = normalizeCrossing({ crossing: { fromLevel: 3, toLevel: 4, gold: 7, heroes: n }, status: { totalStars: 310, goal: 300, runes: [{ id: 'virtues' }, { id: 'lanterns' }] } });
    return [
        buildPortalStory({ kind: 'crossing', classData, roster: roster(n), crossing, monthName: 'May' }),
        buildPortalStory({ kind: 'gate', classData, roster: roster(n), status: statusOf(2, 1), sleepingLine: 'Teamwork needs 9★ more.' }),
        buildPortalStory({ kind: 'gate', classData, roster: roster(n), status: statusOf(4, 90) })
    ];
}

test('the light follows the real sky when it is known, else the clock', () => {
    assert.equal(stageLight(12, 'golden'), 'golden');
    assert.equal(stageLight(12, 'storm'), 'day');
    for (let h = 0; h < 24; h += 1) assert.ok(STAGE_LIGHTS.includes(stageLight(h)));
    assert.equal(stageLight(23), 'night');
    assert.equal(stageLight(7), 'dawn');
});

test('the runes sit over the arch, evenly, the middle one on top', () => {
    assert.deepEqual(runeSpots(0), []);
    assert.deepEqual(runeSpots(1), [{ x: 0, y: -1.17 }]);
    for (const n of [2, 3, 4]) {
        const spots = runeSpots(n);
        assert.equal(spots.length, n);
        assert.ok(Math.abs(spots[0].x + spots[n - 1].x) < 0.01);
        spots.forEach((s) => assert.ok(Math.abs(Math.hypot(s.x, s.y) - 1.17) < 0.01));
    }
});

test('every hero of any class stands on the screen, off the emblem and off each other', () => {
    for (const [W, H] of [[1366, 768], [1024, 768], [1920, 1080], [390, 844], [360, 640]]) {
        for (const count of [1, 2, 7, 14, 23, 31]) {
            const at = stageLayout(W, H, count);
            const where = `${W}x${H}, ${count} heroes`;
            assert.equal(at.spots.length, count, where);
            assert.ok(at.size >= 16, `${where}: faces ${at.size}`);
            assert.ok(at.ring > 0 && RING.r > 0);
            at.spots.forEach((s, i) => {
                assert.ok(Math.abs(s.x) + at.size / 2 <= W / 2 + 1, `${where}: hero ${i} leaves the side`);
                assert.ok(s.y + at.size / 2 <= H, `${where}: hero ${i} leaves the bottom`);
                assert.ok(Math.hypot(s.x, s.y - at.emblemY) >= (at.size + at.emblem) * 0.45, `${where}: hero ${i} is on the emblem`);
                at.spots.slice(i + 1).forEach((o) => assert.ok(Math.hypot(s.x - o.x, s.y - o.y) >= at.size * 0.95, `${where}: two heroes share a place`));
            });
        }
    }
    assert.deepEqual(crowdLayout(0, 300, 100).spots, []);
});

test('every line of the story stays long enough to read from the back of the room', () => {
    for (const n of [1, 12, 31]) {
        for (const story of stories({ id: 'c1', name: 'Dragon Riders 5A', questLevel: 'A' }, n)) {
            const beats = portalBeats(story);
            const lines = beats.filter((b) => b.line !== null);
            beats.slice(1).forEach((b, i) => assert.ok(b.at > beats[i].at, 'beats run forward'));
            lines.forEach((b) => {
                const next = beats.find((x) => x.at > b.at && (x.line !== null || x.chapter === 'is-end'));
                assert.ok(next.at - b.at >= 2900, `${story.variant} line ${b.line} stays ${next.at - b.at} ms`);
                assert.ok(story.chapters[b.line], `${story.variant} has line ${b.line}`);
            });
            const notes = portalNotes(story, beats);
            notes.forEach((note, i) => {
                assert.ok(Number.isFinite(note.at) && note.at >= 0 && note.strength <= 1);
                if (i) assert.ok(note.at >= notes[i - 1].at, 'notes in order');
            });
        }
    }
});

test('a growth league hears the whole story without a number or a rank', () => {
    assert.ok(isGrowthClass(growthClass));
    assert.ok(!isGrowthClass({ questLevel: 'A' }));
    for (const story of stories(growthClass)) {
        assert.ok(story.growth);
        const words = [story.headline, story.title, story.subtitle, ...story.chapters].map((w) => (typeof w === 'string' ? w : JSON.stringify(w))).join(' | ');
        assert.doesNotMatch(words, /\d/, words);
        assert.doesNotMatch(words, /Level|Starseekers|Shieldbearers|rank/i, words);
    }
    const session = { classData: growthClass, status: statusOf(4, 90), questions: 3, toPass: 2, results: [true], growth: true, challenge: { text: 'Say hello!', answer: '' } };
    const seen = [guardianSceneHtml(session, { stage: '' }), riddleHtml(session), pipsHtml(session), endHtml(session, true), endHtml(session, false), ...['hello', 'right', 'wrong', 'pass', 'fail'].map((m) => guardianWords(session, m))].map(spoken).join(' ');
    assert.doesNotMatch(seen, /\d/, seen);
});

test('the Portal window keeps numbers, order and ranks from a growth league, and shows them to the others', () => {
    const party = (id, stars, completedAt) => ({ id, name: `Class ${id}`, logo: '🐝', level: 4, stars, goal: 300, progress: (stars / 300) * 100, completedAt, portal: statusOf(4, 1), owned: true });
    const parties = [party('Bees', 320, null), party('Foxes', 290, null), party('Cats', 330, new Date(2026, 9, 6).getTime()), party('Owls', 100, null)];
    const html = (league, activeClassId) => {
        const view = buildPortalView({ parties, activeClassId, history: [], monthKey: '2026-10', monthKeys: ['2026-09', '2026-10'] });
        return portalPiecesHtml(view, { league, monthKey: '2026-10', activeClassId, parties });
    };
    for (const id of ['Bees', 'Foxes', 'Cats', 'Owls']) {
        const { plate, list } = html('Pre-Junior', id);
        // The date a class stepped through is a date, not a score.
        const seen = spoken(plate + list).replace(/\w{3},? \d+ Oct/g, '');
        assert.doesNotMatch(seen, /\d|First|Quest Level|Starseekers|Stormriders/, seen.match(/.{0,60}(\d|First|Quest Level|Starseekers|Stormriders).{0,40}/)?.[0]);
    }
    assert.match(spoken(html('A', 'Foxes').list), /10 ★/);
    assert.match(spoken(html('A', 'Cats').list), /Quest Level/);
});

test('the riddle and the class name are escaped', () => {
    const session = { classData: { name: '<b>x</b>', logo: '🐉' }, status: statusOf(4, 90), questions: 3, toPass: 2, results: [], challenge: { text: '<img src=x>', answer: '<i>' } };
    const html = guardianSceneHtml(session, { stage: '' }) + riddleHtml(session) + endHtml(session, true);
    assert.doesNotMatch(html, /<img src=x>|<b>x<\/b>|<b><i><\/b>/);
});

test('the scenes move with transform and opacity only', () => {
    for (const sheet of ['portal_stage', 'portal_story', 'portal_moments', 'moment_card', 'realm_banner', 'portal_guardian', 'realm_story', 'quest_passage']) {
        const css = readFileSync(new URL(`../styles/${sheet}.css`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)/g)) {
            for (const [, prop] of body.matchAll(/[{;]\s*([\w-]+)\s*:/g)) assert.ok(['transform', 'opacity', 'translate', 'scale', 'rotate'].includes(prop), `${sheet} ${name} moves ${prop}`);
        }
    }
});
