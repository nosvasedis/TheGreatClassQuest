import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { filterAlbum, nextRowIndex, openStudentOf, plainLetters, waitingFor } from '../ui/tabs/studentAlbum.mjs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const classes = read('ui/tabs/classes.js');
const css = read('styles/student_roster.css');
const template = read('templates/app/tabs/students.js');
const styleCss = read('style.css');

const kids = [
    { id: 'a', name: 'Ελένη Παππά', guildId: 'owl', heroClass: 'Sage' },
    { id: 'b', name: 'Zoë Hill' },
    { id: 'c', name: 'Maria-Anna Vale', guildId: 'fox' },
];

test('the album finds names without accents, by the start of any word', () => {
    assert.equal(plainLetters(' Ελένης '), 'ελενησ');
    const ids = (query) => filterAlbum(kids, { query }).map((s) => s.id);
    assert.deepEqual(ids('ελενη'), ['a']);
    assert.deepEqual(ids('zoe'), ['b']);
    assert.deepEqual(ids('anna v'), ['c']);
    assert.deepEqual(ids('ale'), []);
    assert.deepEqual(ids(''), ['a', 'b', 'c']);
});

test('"Waiting for you" follows the plan of the school', () => {
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, { guilds: true, heroes: true }), { skill: true, guild: true, heroClass: true });
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, {}), { skill: false, guild: false, heroClass: false });
    const waits = new Map(kids.map((s) => [s.id, waitingFor(s, null, { guilds: true, heroes: true })]));
    assert.deepEqual(filterAlbum(kids, { only: 'guild', waits }).map((s) => s.id), ['b']);
});

test('the open child stays open while in sight, else the first name opens', () => {
    assert.equal(openStudentOf(kids, kids, 'b').id, 'b');
    assert.equal(openStudentOf(kids, [kids[2]], 'b').id, 'c');
    assert.equal(openStudentOf(kids, [], 'b').id, 'b');
    assert.equal(openStudentOf([], [], 'b'), null);
});

test('arrow keys walk the names and stop at the ends', () => {
    assert.equal(nextRowIndex('ArrowDown', -1, 3), 0);
    assert.equal(nextRowIndex('ArrowDown', 2, 3), 2);
    assert.equal(nextRowIndex('ArrowUp', 0, 3), 0);
    assert.equal(nextRowIndex('End', 0, 3), 2);
    assert.equal(nextRowIndex('a', 0, 3), -1);
    assert.equal(nextRowIndex('ArrowDown', 0, 0), -1);
});

test('roster styles load with the Students tab, not at first paint', () => {
    assert.match(classes, /^import '\.\.\/\.\.\/styles\/student_roster\.css';/m);
    assert.doesNotMatch(styleCss, /@import url\('\.\/styles\/student_roster\.css'\)/);
});

test('every tool says its name and what it is for, in sight', () => {
    const block = classes.slice(classes.indexOf('const tool = ({ cls'), classes.indexOf('const guildTool'));
    assert.match(block, /roster-tool__label">\$\{escapeHtml\(label\)\}/);
    assert.match(block, /roster-tool__hint">\$\{escapeHtml\(hint\)\}/);
    assert.doesNotMatch(classes, /data-tip|fas fa-pencil|hero-title-pill/);
});

test('the names are on the left, the open child on the right, with a search box', () => {
    assert.match(template, /id="student-search"/);
    assert.ok(template.indexOf('id="student-list"') < template.indexOf('id="student-page"'));
    assert.match(classes, /<button type="button" class="roster-name"[^>]*aria-current=/);
});

test('delete steps name who will be deleted', () => {
    assert.match(classes, /showModal\(`Delete \$\{name\}\?`/);
    assert.match(classes, /showModal\(`Delete \$\{c\?\.name/);
});

test('the "Waiting for you" line shows only when needed', () => {
    assert.match(template, /id="roster-todo" class="roster-todo hidden"/);
    assert.match(css, /\.roster-todo\.hidden \{ display: none; \}/);
    assert.match(classes, /function renderRosterTodo\(items\)/);
});

test('album motion stays on transform and opacity, with a reduced-motion guard', () => {
    for (const [, value] of css.matchAll(/transition:\s*([^;]+);/g)) {
        for (const part of value.split(',').filter((p) => /^\s*[a-z]/.test(p))) assert.match(part.trim(), /^(transform|opacity|none)\b/, part.trim());
    }
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s+\.roster-row \{ animation: none; \}/);
});

test('tooltips work by mouse, keyboard and touch, and a hold never opens the tool', () => {
    const tips = read('ui/questTips.js');
    const card = read('ui/questTipsCard.js');
    assert.match(tips, /addEventListener\('focusin'/);
    assert.match(card, /aria-describedby/);
    assert.match(card, /role', 'tooltip'/);
    assert.match(tips, /HOLD_DELAY/);
    assert.match(tips, /function onClick\(e\) \{[\s\S]*?stopImmediatePropagation\(\);/);
    assert.match(tips, /addEventListener\('click', onClick, true\)/);
    assert.match(tips, /key === 'Escape'/);
});
