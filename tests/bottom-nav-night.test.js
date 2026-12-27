const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('every teacher nav tab gets its own cloud shape', () => {
  const css = read('styles/nav.css');
  const nav = read('templates/app/nav.js');
  const tabs = [...nav.matchAll(/\{ tab: '([a-z-]+)'/g)].map((m) => m[1]);
  assert.equal(tabs.length, 10);
  assert.match(nav, /class="nav-button nav-color-\$\{t\.color\}[^"]*" data-tab="\$\{t\.tab\}"/);
  assert.match(nav, /<span class="nav-cloud" aria-hidden="true"><\/span>/, 'every cloud button renders its cloud body');

  const shapes = new Set();
  for (const tab of tabs) {
    const rule = css.match(
      new RegExp(`#bottom-nav-bar \\.nav-button\\[data-tab="${tab}"\\]\\s*\\{\\s*--cloud-shape:\\s*(url\\("[^"]+"\\))`),
    );
    assert.ok(rule, `${tab} needs a --cloud-shape`);
    shapes.add(rule[1]);
  }
  assert.equal(shapes.size, tabs.length, 'cloud shapes must all differ');
});
