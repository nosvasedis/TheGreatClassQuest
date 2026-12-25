import test from 'node:test';
import assert from 'node:assert/strict';
import { flaskLevel, flaskMeasure, gloryParts, tubeLevel, vialHtml } from '../ui/tabs/guildFlask.mjs';
import { diffStandings, heraldLines, standingsSnapshot } from '../features/guildLiveCore.mjs';

test('the leader always fits, and never looks nearly empty once Glory is flowing', () => {
    for (let top = 0.7; top < 900; top *= 1.013) {
        const m = flaskMeasure(top);
        assert.ok(m.full >= top && top / m.full > 0.6, `${top} in ${m.full}`);
        const lines = m.full / m.step;
        assert.ok(Math.abs(lines - Math.round(lines)) < 1e-9 && lines <= 10, `${m.full}/${m.step}`);
    }
});

test('height is true to the Glory: equal steps rise equally, more is always higher', () => {
    const m = flaskMeasure(7.5);
    const rise = (a, b) => flaskLevel(b, m) - flaskLevel(a, m);
    assert.ok(Math.abs(rise(2, 3) - rise(6, 7)) < 1e-9);
    assert.ok(rise(7.5, 7.54) > 0);
    assert.equal(flaskLevel(0, m), 0);
});

test('the tube holds the hundredths of the number beside it', () => {
    assert.equal(tubeLevel(7.52), 0.52);
    assert.equal(tubeLevel(7.999), 0);
    assert.deepEqual(gloryParts(7.999), ['8', '.00']);
    assert.deepEqual(gloryParts(7.5), ['7', '.50']);
    assert.match(vialHtml({ per: 5.25 }), /translate3d\(0, 75%, 0\)/);
});

test('one star in a guild of fifty is still news', () => {
    const rows = (per) => [{ guildId: 'a', guildName: 'A', live: { perMember: per, place: 1 } }];
    const diff = diffStandings(standingsSnapshot(rows(5)), standingsSnapshot(rows(5.04)));
    assert.equal(diff.changes[0].delta, 0.04);
    assert.match(heraldLines(diff)[0].text, /\+0\.04 Glory/);
});
