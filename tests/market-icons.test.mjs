import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKET_ICON_NAMES, FESTIVAL_ART_NAMES, marketIcon, festivalArt, nestArt, soldSealArt } from '../features/marketIcons.mjs';
import { glintSvg, paidSealSvg, parcelVessel, wareFrameSvg } from '../features/parcelArt.mjs';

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

test('every parcel has a back, a front and a lid to lift, with no broken numbers', () => {
    const kinds = ['ware', 'legendary', 'familiar'].map(parcelVessel);
    for (const box of kinds) {
        for (const layer of ['back', 'front', 'lid']) {
            assert.match(box[layer], new RegExp(`class="mmp-box__${layer}"`));
            assert.doesNotMatch(box[layer], /NaN|undefined|null/);
            // a fill that names a missing gradient would paint nothing
            for (const [, id] of box[layer].matchAll(/url\(#([\w-]+)\)/g)) assert.ok(box[layer].includes(`id="${id}"`), id);
        }
        const ids = [...Object.values(box).join('').matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length);
    }
    assert.equal(new Set(kinds.map((box) => box.front)).size, 3);
    assert.deepEqual(parcelVessel('something new'), parcelVessel('ware'));
    for (const svg of [wareFrameSvg(), paidSealSvg(), glintSvg(), nestArt(), soldSealArt()]) assert.doesNotMatch(svg, /NaN|undefined|null/);
});
