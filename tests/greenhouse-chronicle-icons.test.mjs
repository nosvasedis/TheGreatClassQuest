import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { growIcon, hasGrowIcon } from '../ui/growIcons.mjs';
import { NOTE_THEMES } from '../features/classGreenhouseNotes.mjs';
import { NOTE_DOMAINS } from '../features/noteLexicon.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every note theme and domain has its own drawing', () => {
    for (const item of [...NOTE_THEMES, ...NOTE_DOMAINS]) assert.ok(hasGrowIcon(item.icon), `${item.id}: ${item.icon}`);
});

test('every icon name the greenhouse and the playbook store has a drawing', () => {
    for (const file of ['features/classGreenhouseCore.mjs', 'features/classGreenhousePlaybook.mjs', 'features/noteLexicon.mjs']) {
        for (const [, name] of read(file).matchAll(/'(fa-[a-z0-9-]+)'/g)) assert.ok(hasGrowIcon(name), `${file}: ${name}`);
    }
});

test('the Chronicle markup keeps what the app looks for, with drawings the set knows', () => {
    const html = read('templates/modals/hero.js');
    const block = html.slice(html.indexOf('id="hero-chronicle-modal"'), html.indexOf('id="prodigy-modal"'));
    for (const id of ['hero-chronicle-title', 'hero-chronicle-avatar', 'hero-chronicle-student-name', 'hero-chronicle-greenhouse-btn', 'hero-chronicle-close-btn',
        'chronicle-tab-notes', 'chronicle-tab-oaths', 'chronicle-tab-oracle', 'hero-chronicle-content-notes', 'hero-chronicle-content-oaths', 'hero-chronicle-content-oracle',
        'chronicle-note-count', 'hero-chronicle-notes-feed', 'hero-chronicle-note-form', 'hero-chronicle-note-id', 'hero-chronicle-note-text', 'hero-chronicle-note-category',
        'hc-quill-hears', 'hero-chronicle-cancel-edit-btn', 'hero-chronicle-ask-form', 'hero-chronicle-ask-input', 'hero-chronicle-publish-parent-btn', 'oracle-status-badge',
        'hero-chronicle-ai-output']) assert.equal(block.split(`id="${id}"`).length, 2, id);
    for (const type of ['teacher', 'analysis', 'goal', 'parent']) assert.match(block, new RegExp(`data-type="${type}" class="ai-insight-btn`));
    for (const category of ['General', 'Academic', 'Behavior', 'Social', 'Goals']) assert.match(block, new RegExp(`data-category="${category}"`));
    for (const [, name] of block.matchAll(/data-gi="([\w-]+)"/g)) assert.ok(hasGrowIcon(name), name);
    assert.doesNotMatch(block, /class="fa[srb]? /);
});

test('an unknown name still draws something', () => assert.match(growIcon('fa-not-a-thing'), /<svg/));
