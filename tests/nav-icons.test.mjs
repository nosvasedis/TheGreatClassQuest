import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAV_ICON_BODIES, NAV_ICON_META, navIconSvg } from '../ui/navIcons.mjs';
import { NAV_TABS } from '../templates/app/nav.js';
import { CAST_TABS } from '../features/questRemote/remoteCore.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/nav_icons.css');

test('every tab has its own drawn icon wherever the app names it', () => {
    const phone = [...read('mobile/templates.js').matchAll(/(?:moreItem\(|tabIcon\(|data-tab=")'?([a-z-]+-tab)/g)].map((m) => m[1]);
    for (const tab of [...NAV_TABS.map((t) => t.tab), ...CAST_TABS.map((t) => t.tab), ...phone, 'options-tab', 'manage-students-tab', 'more']) {
        assert.ok(navIconSvg(tab), `${tab} has no icon`);
        assert.ok(NAV_ICON_META[tab]?.label);
    }
    assert.equal(navIconSvg('fa-star'), null, 'a glyph name is not a drawn icon');
});

test('icons share no ids: the same one is on the page several times', () => {
    for (const [tab, body] of Object.entries(NAV_ICON_BODIES)) assert.doesNotMatch(body, /url\(#|\sid="/, tab);
});

test('every moving part of an icon has a movement, and every movement a part', () => {
    const parts = new Set([...Object.values(NAV_ICON_BODIES).join('').matchAll(/gcq-np-[a-z0-9-]+/g)].map((m) => m[0]));
    const play = css.slice(css.indexOf(':is(.nav-button--chosen'), css.indexOf('@keyframes'));
    for (const part of parts) {
        if (part === 'gcq-np-sheet') continue; // the scroll's page stays still between its rollers
        assert.match(play, new RegExp(`\\.${part}[ ,{]`), `${part} never moves`);
    }
    for (const [, part] of play.matchAll(/& \.(gcq-np-[a-z0-9-]+)/g)) assert.ok(parts.has(part), `${part} is not drawn`);
    for (const [, name] of play.matchAll(/animation: (gcq-np-[a-z-]+)/g)) assert.match(css, new RegExp(`@keyframes ${name} \\{`));
});

test('icons live in the bar, on the phone dock and in the tab cloud, and rest with reduced motion', () => {
    assert.match(css, /:is\(\.nav-button--chosen, \.m-dock-btn--hop, \.tab-cloud__icon:not\(\.is-still\)\) \.gcq-nico/);
    assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.gcq-nico \* \{ animation: none !important; \}/);
});
