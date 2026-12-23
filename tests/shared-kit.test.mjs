import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heraldReadingTime, isLongHerald } from '../ui/heraldCore.mjs';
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
