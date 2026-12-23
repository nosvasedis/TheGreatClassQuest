import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REALM_VIEWS, placeParties, realmCamera } from '../features/questWorld/realmWindowCore.mjs';
import { WORLD_H, WORLD_W, pointAtProgress } from '../features/questWorld/worldGeometry.mjs';
import { realmPiecesHtml } from '../ui/modals/realmOverviewView.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const party = (id, progress, extra = {}) => ({ id, name: id, logo: '🦊', level: 1, stars: progress, goal: 100, progress, ...extra });

test('every window stays inside the map at any size', () => {
    for (const [w, h] of [[640, 420], [900, 520], [340, 240], [500, 700]]) {
        Object.keys(REALM_VIEWS).forEach((place) => {
            const { scale, x, y } = realmCamera(place, w, h);
            assert.ok(x <= 0 && y <= 0 && x + WORLD_W * scale >= w - 0.01 && y + WORLD_H * scale >= h - 0.01, `${place} ${w}x${h}`);
        });
    }
});

test('parties stand on the road and apart from each other', () => {
    const one = placeParties([party('a', 44)])[0];
    const at = pointAtProgress(44);
    assert.ok(Math.hypot(one.x - at.x, one.y - at.y) < 0.01);
    const many = placeParties([44, 44, 45, 46].map((p, i) => party(`p${i}`, p)));
    many.forEach((a, i) => many.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 80)));
    assert.deepEqual(placeParties([]), []);
});

test('a realm window works for no party, one and many, with names escaped', () => {
    const show = (parties) => Object.values(realmPiecesHtml({ zoneId: 'gold', league: 'Pre-Junior', parties })).join('');
    assert.match(show([]), /No classes are travelling/);
    assert.match(show([party('Solo', 70)]), /Pre-Junior League/);
    const many = show([party('<b>x</b>', 95), party('Two', 70), party('Three', 20)]);
    assert.match(many, /&lt;b&gt;x/);
    assert.doesNotMatch(many, /<b>x<\/b>/);
});

test('the windows follow the league on show, also in the general view', () => {
    const source = read('ui/modals/realmOverview.js');
    assert.match(source, /getLeaderboardEffectiveLeague\(\)/);
    assert.doesNotMatch(source, /get\('globalSelectedLeague'\)/, 'null in the general view: the windows would never open');
    assert.doesNotMatch(read('ui/tabs/leaderboard.js'), /modals\/index\.js'\)\.then\([^;]*openZoneOverviewModal/, 'the barrel does not export it');
});
