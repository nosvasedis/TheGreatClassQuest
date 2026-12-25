import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKET_ICON_NAMES, FESTIVAL_ART_NAMES, marketIcon, festivalArt } from '../features/marketIcons.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every Market icon and festival drawing is complete, decorative and safe to repeat on a page', () => {
    const drawings = [...MARKET_ICON_NAMES.map((n) => marketIcon(n)), ...FESTIVAL_ART_NAMES.map((n) => festivalArt(n))];
    for (const svg of drawings) {
        assert.match(svg, /^<svg[^>]*aria-hidden="true"/);
        assert.doesNotMatch(svg, /NaN|undefined|null/);
        assert.doesNotMatch(svg, /\sid="/); // shared ids would clash when an icon appears twice
    }
    assert.equal(new Set(drawings).size, drawings.length);
});

test('the storefront template only asks for icons that exist', () => {
    const asked = [...read('../templates/app/tabs/shop.js').matchAll(/data-mk="([\w-]+)"/g)].map((m) => m[1]);
    assert.ok(asked.length > 0);
    for (const name of asked) assert.ok(MARKET_ICON_NAMES.includes(name), name);
});

test('the Market is shaped by light: no hard dark rings round its parts', () => {
    for (const sheet of ['mystic_market', 'market_wares', 'market_till', 'market_charms', 'market_parcel', 'market_guide', 'festival_stall']) {
        const css = read(`../styles/${sheet}.css`);
        assert.doesNotMatch(css, /#2a170c|#3d2313/i, sheet);
        assert.doesNotMatch(css, /0 0 0 [2-9]px #[0-4][0-9a-f][0-3][0-9a-f]{3}/i, sheet);
    }
});
