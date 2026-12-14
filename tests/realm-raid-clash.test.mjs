import test from 'node:test';
import assert from 'node:assert/strict';
import { clashHtml, clashShieldSvg } from '../features/realmRaidClash.mjs';

test('the clash draws a sword and the season shield, opening and closing', () => {
    for (const season of ['winter', 'carnival', 'summer']) {
        const open = clashHtml(season, { mode: 'open', title: 'Round 3', small: 'The Winter Raid' });
        assert.match(open, /rr-clash--open/);
        assert.match(open, /rr-clash__sword/);
        assert.match(open, /rr-clash__shield/);
        assert.match(open, /Round 3/);
        const close = clashHtml(season, { mode: 'close', title: 'ignored' });
        assert.match(close, /rr-clash--close/);
        assert.doesNotMatch(close, /rr-clash__title/);
        assert.match(clashShieldSvg(season), /<svg/);
    }
});

test('titles are escaped and the lite tier has no sparks', () => {
    assert.match(clashHtml('winter', { title: '<b>x</b>' }), /&lt;b&gt;x&lt;\/b&gt;/);
    assert.doesNotMatch(clashHtml('winter', { lite: true }), /rr-clash__sparks/);
    assert.match(clashHtml('winter', {}), /rr-clash__sparks/);
});
