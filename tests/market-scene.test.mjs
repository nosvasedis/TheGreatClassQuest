import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { marketSceneSvg, marketBoardSvg, emptyShelfSvg, closedStallSvg } from '../features/marketScene.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every month draws a complete wall without broken numbers, the same each time', () => {
    for (let month = 0; month < 12; month++) {
        const date = new Date(2026, month, 14);
        const svg = marketSceneSvg({ date });
        assert.match(svg, /^\s*<svg[^>]*class="mm-scene"/);
        assert.doesNotMatch(svg, /NaN|undefined|null/);
        assert.equal(svg, marketSceneSvg({ date }));
    }
    assert.notEqual(marketSceneSvg({ date: new Date(2026, 11, 14) }), marketSceneSvg({ date: new Date(2027, 4, 14) }));
});

test('the board, the empty shelf and both closed stalls are decorative drawings', () => {
    for (const svg of [marketBoardSvg(), emptyShelfSvg(), closedStallSvg(), closedStallSvg({ summer: true })]) {
        assert.match(svg, /aria-hidden="true"/);
        assert.doesNotMatch(svg, /NaN|undefined/);
    }
    assert.notEqual(closedStallSvg(), closedStallSvg({ summer: true }));
});

test('the stall animates only transform and opacity, and holds still when asked', () => {
    for (const sheet of ['../styles/mystic_market.css', '../styles/market_wares.css', '../styles/market_till.css', '../styles/market_parcel.css']) {
        const css = read(sheet);
        for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
            const props = [...body.matchAll(/([\w-]+):/g)].map((m) => m[1]);
            assert.deepEqual(props.filter((p) => !['transform', 'opacity', 'animation-timing-function'].includes(p)), []);
        }
        // the parcel is told by marketParcel.js (.is-still); the others ask the browser
        assert.match(css, /prefers-reduced-motion: reduce|\.is-still/);
    }
    assert.match(read('../styles/mystic_market.css'), /mm-lite/);
});

test('a background refresh of the Market leaves the open shopper list open', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('../ui/core/marketShopperLedger.js', import.meta.url), 'utf8');
    assert.match(source, /if \(openHost && before !== ledgerStudents\.map\(s => s\.id\)\.join\('\|'\)\) setOpen\(false/);
});
