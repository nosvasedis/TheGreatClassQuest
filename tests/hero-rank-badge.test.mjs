import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { challengeIcon, challengeIconSrc, CHALLENGE_ICON_NAMES } from '../ui/challengeIcons.mjs';
import { heroRankBadgeHtml, RANK_BADGE_CLASSES, rankTier, rankWords } from '../ui/heroRankBadge.mjs';
import * as board from '../ui/tabs/heroStandings.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a five-rank path climbs one setting per rank, a three-rank path the same stairs in bigger steps', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((l) => rankTier(l, 5)), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual([0, 1, 2, 3].map((l) => rankTier(l, 3)), [0, 1, 3, 5]);
    assert.equal(rankTier(5, 5, true), 6);
    assert.equal(rankTier(9, 5), 5);
    assert.equal(rankTier(undefined, 5), 0);
});

test('every class has its badge strip and style, and the badge never writes the rank as a number', () => {
    const css = read('styles/hero_ranks.css');
    for (const cls of RANK_BADGE_CLASSES) {
        const slug = cls.toLowerCase();
        assert.ok(existsSync(new URL(`../assets/hero-ranks/${slug}.avif`, import.meta.url)), slug);
        assert.match(css, new RegExp(`\\.hrb--${slug} \\{`));
        assert.equal(heroRankBadgeHtml({ cls, level: 3, maxLevel: 5 }).replace(/<[^>]*>/g, ''), '');
    }
    assert.equal(heroRankBadgeHtml({ cls: 'Hero' }), '');
    assert.equal(heroRankBadgeHtml({ cls: 'constructor' }), '');
});

test('the rank is said in words for whoever cannot see the badge', () => {
    assert.equal(rankWords({ cls: 'Guardian', title: 'Protector', level: 3, maxLevel: 5 }), 'Protector, Guardian rank 3 of 5');
    assert.equal(rankWords({ cls: 'Sage', title: 'Sage', level: 0, maxLevel: 5 }), 'Sage, no rank yet');
    assert.match(board.heroEmblemHtml({ cls: 'Guardian', title: 'Protector', level: 3, maxLevel: 5 }), /aria-label="Protector, Guardian rank 3 of 5"/);
});

test('every icon of the tab is drawn, and an unknown one falls back to the star', () => {
    for (const name of CHALLENGE_ICON_NAMES) assert.match(challengeIconSrc(name), /^data:image\/svg/, name);
    assert.match(challengeIcon('climb'), /class="hci hci--climb"/);
    assert.match(challengeIcon('fa-nothing'), /hci--star/);
});

test('no stock icon or emoji is left on the board', () => {
    const src = read('ui/tabs/heroStandings.js') + read('ui/tabs/heroStandingsMotion.js');
    assert.doesNotMatch(src, /\bfa[srb]? fa-|'fa-|fa-solid/);
    assert.doesNotMatch(src.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /\p{Extended_Pictographic}/u);
    const used = [...src.matchAll(/challengeIcon\('(\w+)'/g)].map((m) => m[1]);
    assert.ok(used.length > 15);
    for (const name of used) assert.ok(challengeIconSrc(name), name);
});

test('a page with nobody on it still shows the bare stage', () => {
    const html = board.emptyStageHtml('No heroes <here>', 'Add students.');
    assert.match(html, /hcs-open-race__crown/);
    assert.match(html, /No heroes &lt;here&gt;/);
});
