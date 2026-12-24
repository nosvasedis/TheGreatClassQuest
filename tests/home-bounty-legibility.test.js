import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const homeJs = readFileSync(new URL('../features/home.js', import.meta.url), 'utf8');
const homeCss = readFileSync(new URL('../styles/home_village.css', import.meta.url), 'utf8');
const shopCss = readFileSync(new URL('../styles/shop.css', import.meta.url), 'utf8');
const bountyJs = readFileSync(new URL('../ui/core/misc.js', import.meta.url), 'utf8');

function cssRule(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`${escaped}\\s*\\{[^}]+\\}`));
  assert.ok(match, `missing CSS rule ${selector}`);
  return match[0];
}

test('Home offers the bounty among the class tools and shows a running one as a note', () => {
  assert.match(homeJs, /id: 'bounty'[^}]*buttonId: 'open-bounty-modal-btn'/);
  assert.match(homeJs, /hv-note--bounty/);
  const note = cssRule(homeCss, '.hv-note');
  assert.match(note, /color:\s*var\(--hv-ink/, 'dark ink');
  assert.match(note, /background:\s*radial-gradient\([^;]*#fffdf6/, 'on pale paper');
});

test('Timer bounty board cards keep a painted background and white fill', () => {
  assert.match(bountyJs, /function renderTimerBountyCard/);
  assert.match(bountyJs, /bounty-card--timer-live/);

  const base = cssRule(shopCss, '.bounty-card');
  assert.doesNotMatch(
    base,
    /background:\s*linear-gradient/,
    'shorthand background on .bounty-card wipes timer gradients and leaves white-on-cream text'
  );
  assert.match(base, /background-color:/);

  const timer = cssRule(shopCss, '.bounty-card--timer-live');
  assert.match(timer, /flex-direction:\s*column/);
  assert.match(timer, /color:\s*#fff/);
  assert.match(timer, /-webkit-text-fill-color:\s*#fff/);
});
