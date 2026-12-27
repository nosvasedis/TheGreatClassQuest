const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');

test('page-wide :has() rules name the full path, so one new element never means searching the whole page', () => {
  for (const file of ['styles/notifications.css', 'styles/family_portal.css', 'styles/team_quest_cards.css', 'styles/award_stars.css', 'styles/award_board.css', 'styles/home_village.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /(^|[\s,])(html|body|main|#app-screen):has\((?!>)/m, file);
  }
});
