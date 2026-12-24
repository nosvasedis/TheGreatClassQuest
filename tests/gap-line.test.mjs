import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { joinGaps } from '../utils/gapLine.mjs';

test('a gap written with spaces between the underscores becomes one run', () => {
    assert.equal(joinGaps('She _ _ _ _ to school.'), 'She ____ to school.');
    assert.equal(joinGaps('She ___ to school.'), 'She ___ to school.');
    assert.equal(joinGaps('We _ _ home and _ _ _ tea.'), 'We ___ home and ___ tea.');
    assert.equal(joinGaps('snake_case stays'), 'snake_case stays');
    assert.equal(joinGaps(null), '');
});

test('every shared typeface starts with the face that draws underscores joined', () => {
    const css = fs.readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    assert.match(css, /font-family: 'GCQ Line';\s+src: url\(data:font\/woff;base64,[^)]+\) format\('woff'\);\s+unicode-range: U\+5F;/);
    const fonts = [...css.matchAll(/--(?:gcq-font-\w+|font-sans|font-serif|default-font-family):\s*([^;]+);/g)];
    assert.ok(fonts.length >= 12);
    fonts.forEach((m) => assert.ok(m[1].startsWith("'GCQ Line'"), m[0]));
});
