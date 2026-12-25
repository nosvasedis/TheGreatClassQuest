import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heraldOverflow, heraldPlace, heraldReadingTime, heraldWasRead, isLongHerald } from '../ui/heraldCore.mjs';
import { HERALD_SIGNS, LUMI_FACES, lumiHerald } from '../ui/heraldLumi.mjs';
import { LUMI_GESTURES } from '../ui/lumiActing.mjs';
import { confirmLook } from '../ui/confirmLook.mjs';
import { createConnectionTeller, GONE_AFTER_MS } from '../ui/connectionCore.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a notice stays long enough to read, and problems stay longer', () => {
    const short = heraldReadingTime('Saved.', 1000, 'success');
    const long = heraldReadingTime('Could not save. Check the internet and try again.', 1000, 'success');
    assert.ok(short >= 2600);
    assert.ok(long > short);
    assert.ok(heraldReadingTime('Could not save.', 1000, 'error') > heraldReadingTime('Could not save.', 1000, 'success'));
    assert.equal(heraldReadingTime('Saved.', 9000, 'success'), 9000, 'a longer time asked for is kept');
    assert.ok(heraldReadingTime('x'.repeat(5000), 1000, 'error') <= 12000);
});

test('only long messages put their button on a line of its own', () => {
    assert.equal(isLongHerald('2 stars for Alex Pine'), false);
    assert.equal(isLongHerald('The Seal Book opens. 155 seals already earned this year.'), true);
    assert.equal(isLongHerald(undefined), false);
});

test('the question card dresses itself from its title', () => {
    assert.equal(confirmLook('Delete this class?').tone, 'danger');
    assert.equal(confirmLook('Remove this treasure?').tone, 'danger');
    assert.equal(confirmLook('Reset the month?').tone, 'danger');
    assert.equal(confirmLook('100 Star Milestone!').tone, 'milestone');
    assert.equal(confirmLook('End the lesson?').tone, 'default');
    for (const title of ['', undefined, null, 'Anything']) assert.match(confirmLook(title).icon, /^fa-[a-z-]+$/);
});

function fakeClock() {
    const said = [];
    let job = null;
    const teller = createConnectionTeller({
        tellGone: () => said.push('gone'),
        tellBack: () => said.push('back'),
        later: (run, ms) => { job = { run, ms }; return 7; },
        forget: () => { job = null; }
    });
    return { said, teller, pass: () => { const now = job; job = null; now?.run(); }, waits: () => job?.ms };
}

test('a blink of the Wi-Fi says nothing', () => {
    const { said, teller, pass, waits } = fakeClock();
    teller.lost();
    assert.equal(waits(), GONE_AFTER_MS);
    teller.found();
    pass();
    assert.deepEqual(said, []);
});

test('a real loss is told once, then its return once', () => {
    const { said, teller, pass } = fakeClock();
    teller.lost();
    teller.lost();
    pass();
    teller.lost();
    teller.found();
    teller.found();
    assert.deepEqual(said, ['gone', 'back']);
});

test('teacher screens ask with the shared card, not the browser box', () => {
    for (const file of ['ui/core/marketManager.js', 'ui/tabs/quizSetup.js', 'features/schoolYearConsole.js']) {
        const source = read(file);
        assert.doesNotMatch(source, /window\.confirm\(|[^.\w]confirm\(/, file);
        assert.match(source, /await askConfirm\(/, file);
    }
});

test('the kit stays light: it moves with transform and opacity only', () => {
    for (const file of ['styles/kit.css', 'styles/notifications.css', 'styles/empty_state.css']) {
        const css = read(file);
        for (const [block] of css.matchAll(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})*\s*\}/g)) {
            assert.doesNotMatch(block, /\b(?:width|height|top|left|margin|filter|box-shadow)\s*:/, `${file}: ${block.slice(0, 40)}`);
        }
    }
});

test('a ribbon hangs in the empty sky of the header, never over the title or the controls', () => {
    const header = { top: 0, bottom: 118, left: 353, right: 810 };
    const place = heraldPlace({ width: 1366, header });
    assert.equal(place.spot, 'sky');
    assert.ok(place.x >= header.left && place.x + place.width <= header.right);
    const wide = heraldPlace({ width: 1920, header: { ...header, right: 1360 } });
    assert.equal(wide.x + wide.width / 2, 960, 'in the middle when there is room');
    const tight = heraldPlace({ width: 1100, header: { ...header, right: 560 } });
    assert.equal(tight.spot, 'under');
    assert.ok(tight.y > header.bottom);
});

test('with a window open the ribbon keeps clear of its title and buttons', () => {
    assert.equal(heraldPlace({ width: 1366, free: true }).spot, 'top');
    assert.equal(heraldPlace({ width: 1366, free: false }).spot, 'corner');
    assert.equal(heraldPlace({ width: 390, phone: true, header: {} }).spot, 'top');
    assert.equal(heraldPlace({ width: 390, phone: true, free: false }).spot, 'top');
    for (const width of [320, 390, 768]) {
        const p = heraldPlace({ width, phone: true });
        assert.ok(p.x >= 0 && p.x + p.width <= width);
    }
});

test('three ribbons at most: a choice is never pushed out, a problem goes last', () => {
    const ok = { tone: 'success' };
    const bad = { tone: 'error' };
    const ask = { tone: 'info', sticky: true };
    assert.deepEqual(heraldOverflow([ok, ok, ok]), []);
    assert.deepEqual(heraldOverflow([bad, ok, ok, ok]), [1]);
    assert.deepEqual(heraldOverflow([ask, ok, bad, ok]), [1]);
    assert.deepEqual(heraldOverflow([ask, ask, ask, ok]), []);
    assert.equal(heraldWasRead(3000, 4000), true);
    assert.equal(heraldWasRead(500, 4000), false);
    assert.equal(heraldWasRead(99999, 0), false, 'one without a timer always comes back');
});

test('Lumi has a face and a sign for every kind of news, and her gradients never clash', () => {
    for (const face of LUMI_FACES) assert.match(lumiHerald(face, 'a1'), /id="hlb-a1"[\s\S]*url\(#hlb-a1\)/);
    for (const tone of ['success', 'error', 'warning', 'info', 'praise', 'undo']) assert.match(HERALD_SIGNS[tone], /<svg/);
});

test('Lumi acts out every mood: a gesture for her body, a living face, and no drawn part left still by a typo', () => {
    assert.deepEqual(Object.keys(LUMI_GESTURES).sort(), [...LUMI_FACES].sort());
    const css = read('styles/notifications.css').replace(/\r\n/g, '\n');
    for (const face of LUMI_FACES) {
        const { ms, frames } = LUMI_GESTURES[face];
        assert.ok(ms <= 1300, 'over before the words are read');
        assert.equal(frames[0].transform, 'none');
        assert.match(frames.at(-1).transform, /^(none|rotate\(360deg\))$/);
        const parts = [...css.matchAll(new RegExp(`\\[data-mood="${face}"\\] \\.(hl-[a-z]+)`, 'g'))].map((m) => m[1]);
        assert.ok(parts.length >= 2, `${face} has a living face`);
        for (const part of parts) assert.ok(lumiHerald(face).includes(`"${part}"`), `${face} draws ${part}`);
    }
    for (const [, name] of css.matchAll(/(?:animation: |, )(herald-mood-[\w-]+)/g)) assert.ok(css.includes(`@keyframes ${name} `), name);
});
