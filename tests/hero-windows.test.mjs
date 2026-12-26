// The drawings and pages of the hero windows: skill icons, the Hero Tree, the Hero Class window,
// the Sorting Ceremony's pictures, the reasons of a star, and the little hero of Starfall and the Guild Hall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HERO_SKILL_TREE } from '../features/heroSkillTree.js';
import { SKILL_ICON_IDS, skillIconHtml } from '../ui/skillIcons.mjs';
import { TREE_ROWS, treeRows, treeBloom, treePicture } from '../ui/heroTree.mjs';
import { CLASS_NAMES, aOrAn, classChoiceHtml, classReadingHtml, classWelcomeHtml } from '../ui/modals/heroClassView.mjs';
import { sortingIconHtml, warmSortingIcons } from '../ui/modals/sortingIcons.mjs';
import { SORTING_QUIZ_POOLS } from '../features/guildQuiz.js';
import { GUILDS } from '../features/guilds.js';
import { GUILD_TRAIT_SIGNS, splitOptionGlyph } from '../features/sortingCeremonyCore.mjs';
import { GUILD_ANTHEM_EXCERPTS } from '../features/guildCrownCore.mjs';
import { REASON_CHARMS, reasonIconHtml } from '../ui/reasonCharms.mjs';
import { charmHtml } from '../features/homeCharms.mjs';
import { knollSrc, orbStandSrc, starHeroSrc } from '../ui/starHeroArt.js';

const onDisk = (url) => existsSync(fileURLToPath(url));

test('every skill of every class has a drawing of its own', () => {
    const ids = Object.values(HERO_SKILL_TREE).flatMap((tree) => tree.levels.flatMap((l) => l.branches.map((b) => b.id)));
    assert.deepEqual(ids.filter((id) => !SKILL_ICON_IDS.includes(id)), []);
    assert.equal(new Set(ids.map((id) => skillIconHtml(id))).size, ids.length);
});

test('the Hero Tree: the bloom only ever rises, and is full at the last level', () => {
    for (const levels of [3, 5]) {
        assert.equal(treeRows(levels).length, levels);
        let last = -1;
        for (let awake = 0; awake < levels; awake += 1) for (const climb of [0, 0.5, 1]) {
            const bloom = treeBloom(levels, awake, climb);
            assert.ok(bloom >= last, `${levels} levels, ${awake} + ${climb}`);
            last = bloom;
        }
        assert.ok(treeBloom(levels, levels) > 100);
    }
    assert.deepEqual(treeRows(3), [TREE_ROWS[0], TREE_ROWS[2], TREE_ROWS[4]]);
    for (const name of [...CLASS_NAMES, 'nobody']) assert.ok(onDisk(treePicture(name)), name);
});

test('the Hero Class window: eight classes, a page for each, names escaped', () => {
    const html = classChoiceHtml({ name: '<i>Alex</i>' });
    assert.ok(!html.includes('<i>Alex</i>'));
    for (const name of CLASS_NAMES) {
        assert.ok(html.includes(name));
        assert.match(classReadingHtml(name), /Ranks to reach/);
    }
    assert.match(classReadingHtml(null), /Tap a class to wake it up/);
    assert.equal(aOrAn('Artificer'), 'an');
    assert.match(classWelcomeHtml({ name: 'Alex' }, 'Guardian'), /is now a <b>Guardian/);
    assert.match(classWelcomeHtml({ name: 'Alex' }, 'Guardian', { settled: true, level: 2 }), /A new school year brings two more/);
});

test('every question, answer and trait of the Sorting Ceremony has a drawing', async () => {
    await warmSortingIcons();
    const without = new Set();
    for (const q of Object.values(SORTING_QUIZ_POOLS).flat()) {
        const signs = [q.emoji, ...q.options.map((o) => splitOptionGlyph(o.text).glyph)];
        for (const sign of signs) if (!sortingIconHtml(sign)) without.add(sign);
    }
    assert.deepEqual([...without], []);
    for (const guild of Object.values(GUILDS)) {
        for (const trait of guild.traits) assert.ok(sortingIconHtml(GUILD_TRAIT_SIGNS[trait]), trait);
    }
});

test('a guild that wins a hero plays its own anthem without voices', () => {
    for (const id of Object.keys(GUILDS)) assert.ok(existsSync(GUILD_ANTHEM_EXCERPTS[id]), id);
    const js = readFileSync('ui/modals/sortingCeremony.js', 'utf8');
    assert.match(js, /playGuildAnthemExcerpt\(\[guildId\]/);
    assert.match(js, /export function closeSortingCeremony[\s\S]*?stopGuildAnthemExcerpt\(/);
});

test('every reason of a star has a charm', () => {
    for (const [reason, name] of Object.entries(REASON_CHARMS)) {
        assert.ok(charmHtml(name), name);
        assert.ok(reasonIconHtml(reason));
    }
    assert.equal(reasonIconHtml('something new'), charmHtml('star'));
});

test('the little hero has a picture for every guild and pose; no guild wears the traveller\'s cloak', () => {
    for (const pose of ['wait', 'raise', 'lit', 'stand']) {
        for (const id of [...Object.keys(GUILDS), '', undefined]) assert.ok(onDisk(starHeroSrc(pose, id)), `${pose} ${id}`);
    }
    assert.equal(starHeroSrc('wait', 'nobody'), starHeroSrc('wait', ''));
    assert.ok(onDisk(orbStandSrc()));
    for (const look of ['snow', 'grass', 'autumn']) assert.ok(onDisk(knollSrc(look)));
});

test('the way so far is a vine: one blossom per level won, the next level is a bud', async () => {
    const { vineHtml } = await import('../ui/modals/skillTreeView.mjs');
    const tiers = [1, 2, 3, 4, 5].map((level, index) => ({ level, index, fill: index === 2 ? 0.25 : index < 2 ? 1 : 0 }));
    const html = vineHtml({ level: 2, maxLevel: 5, tiers });
    assert.equal(html.match(/is-won/g).length, 2);
    assert.equal(html.match(/is-next/g).length, 1);
    assert.match(html, /stroke-dasharray="0.25 2"/);
    assert.doesNotMatch(vineHtml({ level: 5, maxLevel: 5, tiers }), /is-next/);
});

test('every word in the Skill Tree window is Fredoka', () => {
    const css = readFileSync(new URL('../styles/skill_tree.css', import.meta.url), 'utf8');
    assert.match(css, /--gcq-font-body: var\(--gcq-font-round\)/);
});
