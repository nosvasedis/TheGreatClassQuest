import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { POWER_ICON_BODIES, POWER_KEYS, isPower, powerIconHtml } from '../ui/powerIcons.mjs';
import { buildAwardFinaleHtml, buildAwardVirtuesHtml } from '../features/awardCloudCard.mjs';
import { powerOfMoment, readCampfireDay } from '../features/campfireDay.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/power_icons.css');

test('each power has one drawn icon; other reasons keep their glyph', () => {
    assert.deepEqual([...POWER_KEYS].sort(), ['creativity', 'focus', 'respect', 'teamwork']);
    for (const key of POWER_KEYS) assert.match(powerIconHtml(key, 'fa-star'), new RegExp(`^<i class="gcq-pi" data-power="${key}" aria-hidden="true"><svg`));
    assert.equal(powerIconHtml('teacher_boon', 'fa-gift'), '<i class="fas fa-gift" aria-hidden="true"></i>');
    assert.equal(powerIconHtml(undefined), '');
    assert.equal(isPower('toString'), false);
});

test('icons carry no ids: the same one is on the page many times', () => {
    for (const [key, body] of Object.entries(POWER_ICON_BODIES)) assert.doesNotMatch(body, /url\(|\sid="|NaN|undefined/, key);
});

test('every moving part has a movement, and movements belong to this sheet alone', () => {
    const parts = new Set([...Object.values(POWER_ICON_BODIES).join('').matchAll(/gcq-pw-[a-z-]+/g)].map((m) => m[0]));
    for (const part of parts) assert.match(css, new RegExp(`\\.${part} \\{ animation:`), `${part} never moves`);
    const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    for (const [, used] of css.matchAll(/animation: (gcq-[\w-]+)/g)) assert.ok(names.includes(used), used);
    for (const file of readdirSync(new URL('../styles', import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'power_icons.css')) {
        for (const name of names) assert.ok(!read(`styles/${file}`).includes(`@keyframes ${name}`), `${name} also in ${file}`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
});

test('Award Stars wears them on the four buttons and on the seal', () => {
    const buttons = buildAwardVirtuesHtml({});
    for (const key of POWER_KEYS) assert.ok(buttons.includes(`data-power="${key}"`), key);
    assert.match(buildAwardFinaleHtml({ id: 's', firstName: 'Maria', today: 2, todayReason: 'respect', locked: true }), /aw-seal__gem[^>]*><i class="gcq-pi" data-power="respect"/);
});

test('a campfire lamp knows which power it tells of', () => {
    const { moments } = readCampfireDay({ awards: [{ reason: 'focus', stars: 1 }] });
    assert.equal(powerOfMoment(moments[0]), 'focus');
    assert.equal(powerOfMoment({ text: 'We played a quiz' }), '');
});
