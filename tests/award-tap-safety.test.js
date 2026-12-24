const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');

test('a live refresh updates a cloud in place: the button under a finger is never swapped for a new one', () => {
  const tab = read('ui/tabs/award.js');
  assert.match(tab, /morphChildNodes\(holder, next\.parentElement, AWARD_MORPH\)/);
  assert.doesNotMatch(tab, /mount\.replaceWith|card\.replaceWith/);
  assert.doesNotMatch(tab, /innerHTML = views\.map/, 'opening the tab again reuses the clouds too');
});

test('praise flies over the hero, and becomes a notice only when it cannot be seen there', () => {
  assert.match(read('ui/core/listeners.js'), /triggerDynamicPraise\(student\.name, starValue, reason, sayAwardPraise\)/);
  assert.match(read('ui/effects.js'), /if \(say\?\.\(message\)\) return;/);
});

test('page-wide :has() rules name the full path, so one new element never means searching the whole page', () => {
  for (const file of ['styles/notifications.css', 'styles/family_portal_more.css', 'styles/team_quest_cards.css', 'styles/award_stars.css', 'styles/award_board.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /(^|[\s,])(html|body|main|#app-screen):has\((?!>)/m, file);
  }
});

test('the phone dock does not wake its own watcher on every frame', () => {
  assert.match(read('mobile/dock.js'), /dock\.classList\.toggle\('m-dock--no-ind', true\)/);
});

test('a cloud drawn outside the tab (the gift windows) brings its own colours, or it would be black', () => {
  const css = read('styles/boons.css');
  const names = [...new Set(read('features/awardCloudCard.mjs').match(/--awc-[a-z]+/g))];
  assert.ok(names.length >= 4);
  for (const holder of ['.hb-cloud {', '.tb-card__cloud {']) {
    const start = css.indexOf(holder);
    const rule = css.slice(start, css.indexOf('}', start));
    for (const name of names) assert.ok(rule.includes(`${name}:`), `${holder} ${name}`);
  }
});
