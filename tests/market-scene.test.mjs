import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { marketSceneSvg, emptyShelfSvg, closedStallSvg } from '../features/marketScene.mjs';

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
    for (const svg of [emptyShelfSvg(), closedStallSvg(), closedStallSvg({ summer: true })]) {
        assert.match(svg, /aria-hidden="true"/);
        assert.doesNotMatch(svg, /NaN|undefined/);
    }
    assert.notEqual(closedStallSvg(), closedStallSvg({ summer: true }));
});

test("a treasure's picture spreads its own edges over the niche, and its address cannot break out", async () => {
    const view = read('../ui/core/marketView.mjs');
    const body = view.match(/export function wareSceneMarkup\(src\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
    const escape = view.match(/export function escapeShopHtml\(value\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
    const { cssPicture } = await import('../ui/core/pictureScene.mjs');
    const wareSceneMarkup = new Function('cssPicture', `${escape}\n${body}\nreturn wareSceneMarkup;`)(cssPicture);
    const url = 'https://x.test/o/shop_items%2Fa.png?alt=media&token=1';
    const html = wareSceneMarkup(url);
    assert.ok(html.includes(`--pic:url('${url.replace('&', '&amp;')}')`));
    assert.equal((html.match(/alt=media&amp;token=1/g) || []).length, 2, 'the same address, so one download');
    const nasty = wareSceneMarkup(`a');color:red;x:url("b\\`).match(/style="([^"]*)"/)[1];
    assert.equal(nasty, "--pic:url('a%27%29;color:red;x:url%28%22b%5c')");
    const css = read('../styles/market_wares.css');
    assert.match(css, /border-image: var\(--pic\)/);
    assert.doesNotMatch(css, /mix-blend-mode: multiply/);
});

test('live ledger gold refresh only patches the amount, not the selected row or search input', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('../ui/core/marketShopperLedger.js', import.meta.url), 'utf8');
    const start = source.indexOf('export function refreshLedgerGold()');
    const body = source.slice(start, source.indexOf('\nfunction entries(', start)).replace('export ', '');
    let text = 'old10'; let label = '10 gold'; let writes = 0; const first = { dataset: { value: 'a' }, hidden: true, querySelector: () => ({ getAttribute: () => label, setAttribute: (_, v) => { label = v; }, set innerHTML(v) { text = v; writes++; } }) };
    const panel = { querySelectorAll: () => [first] };
    const run = Function('isOpen', 'openHost', 'HOSTS', 'goldOf', 'GOLD_COIN_HTML', body + ';return refreshLedgerGold;')(() => true, 'till', { till: { panel: () => panel } }, () => 15, 'coin');
    run(); run(); assert.equal(text, 'coin15'); assert.equal(writes, 1); assert.equal(first.hidden, true);
});
