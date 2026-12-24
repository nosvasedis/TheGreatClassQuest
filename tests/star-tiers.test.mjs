import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STAR_TIER_BODIES, isStarTier, starTierHtml } from '../ui/starTiers.mjs';
import { buildAwardFinaleHtml } from '../features/awardCloudCard.mjs';
import { awardSheetHtml } from '../features/questRemote/remoteWandView.mjs';
import { starRibbonHtml } from '../features/questRemote/remoteStageView.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/star_tiers.css');

test('each drawing holds exactly as many gold stars as it stands for', () => {
    for (const n of [1, 2, 3]) assert.equal(STAR_TIER_BODIES[n].match(/fill="#ffd43b"/g).length, n);
});

test('only whole awards of one, two or three have a drawing', () => {
    for (const n of [0, 0.5, 1.5, 4, null, undefined, 'toString']) {
        assert.equal(isStarTier(n), false);
        assert.equal(starTierHtml(n, '★'), '★');
    }
    assert.match(starTierHtml('2'), /^<i class="gcq-ti" data-tier="2" aria-hidden="true"><svg/);
});

test('the drawings carry no ids and every moving part has a movement of its own', () => {
    const all = Object.values(STAR_TIER_BODIES).join('');
    assert.doesNotMatch(all, /url\(|\sid="|NaN|undefined/);
    for (const [part] of all.matchAll(/gcq-st-[a-z]+/g)) assert.match(css, new RegExp(`\\.${part} \\{ animation:`), part);
    const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    for (const [, used] of css.matchAll(/animation: (gcq-[\w-]+)/g)) assert.ok(names.includes(used), used);
    for (const file of readdirSync(new URL('../styles', import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'star_tiers.css')) {
        for (const name of names) assert.ok(!read(`styles/${file}`).includes(`@keyframes ${name} `), `${name} also in ${file}`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
});

test('the buttons, the seal, the Wand and the projector ribbon wear them', () => {
    const buttons = buildAwardFinaleHtml({});
    const sheet = awardSheetHtml({ id: 's', first: 'Maria', name: 'Maria' }, { reason: 'focus' });
    for (const n of [1, 2, 3]) {
        assert.ok(buttons.includes(`data-tier="${n}"`));
        assert.ok(sheet.includes(`data-tier="${n}"`));
        assert.ok(starRibbonHtml({ name: 'Maria', stars: n, reason: 'focus' }).includes(`data-tier="${n}"`));
    }
    const seal = (today) => buildAwardFinaleHtml({ id: 's', today, todayReason: 'focus', locked: true });
    assert.match(seal(3), /aw-seal__tier[^>]*><i class="gcq-ti" data-tier="3"/);
    assert.match(seal(4), /aw-seal__row/);
    assert.doesNotMatch(seal(1.5), /gcq-ti/);
});
