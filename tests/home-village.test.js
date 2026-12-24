const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join } = require('node:path');

const load = () => import('../features/homeVillage.mjs');
const lesson = (id, status = 'later', extra = {}) => ({ cls: { id, name: id, timeStart: '15:00', createdBy: { name: 'Ms <b>' } }, status, label: '', start: 900, ...extra });

test('every month, hour and weather has a painted picture', async () => {
  const { villagePicture } = await load();
  const names = new Set();
  for (let month = 0; month < 12; month++) for (const light of ['dawn', 'day', 'golden', 'twilight', 'night']) for (const tone of ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice']) names.add(villagePicture(month, light, tone));
  for (const name of names) for (const view of ['wide', 'tall', 'glade', 'foot']) assert.ok(existsSync(join(__dirname, '../assets/home-village', `${view}-${name}.avif`)), `${view}-${name}`);
});

test('snow whitens the village in any month, and a covered sky has no golden sun', async () => {
  const { villagePicture } = await load();
  assert.equal(villagePicture(3, 'day', 'snow'), 'january-day');
  assert.equal(villagePicture(11, 'day', 'snow'), 'december-day');
  assert.equal(villagePicture(9, 'golden', 'rain'), 'october-day');
  assert.equal(villagePicture(9, 'golden', 'fair'), 'october-golden');
});

test('lessons move in from left to right; past the last house the list below takes over', async () => {
  const { placeLessons, VILLAGE_ROOM } = await load();
  const { placed, more } = placeLessons([lesson('a'), lesson('b'), lesson('c')]);
  assert.equal(more, 0);
  assert.ok(placed[0].x < placed[1].x && placed[1].x < placed[2].x);
  const full = placeLessons([...Array.from({ length: 4 }, (_, i) => lesson(`p${i}`, 'past')), ...Array.from({ length: VILLAGE_ROOM }, (_, i) => lesson(`l${i}`))]);
  assert.equal(full.more, 4);
  assert.ok(full.placed.every((p) => p.row.status === 'later'), 'finished lessons give up their house first');
});

test('signs escape names and say who teaches', async () => {
  const { villageLessonsHtml } = await load();
  const { signs } = villageLessonsHtml([lesson('<i>Owls</i>')], new Set());
  assert.ok(!signs.includes('<i>Owls') && !signs.includes('<b>'));
  assert.match(signs, /See the class list/);
});

test('notes and the phone lessons escape what people typed', async () => {
  const { noteHtml, nameRibbonHtml } = await import('../features/homeNotes.mjs');
  const { phoneLessonsHtml, homeworkPageHtml } = await import('../features/homeVillageView.mjs');
  for (const html of [
    noteHtml({ title: '<x>', line: '<x>', emoji: '<x>' }), nameRibbonHtml('<x>', '<x>'),
    phoneLessonsHtml([{ cls: { id: '<x>', name: '<x>', logo: '<x>' }, status: 'now', label: '5 min left', progress: 0.5 }], new Set()),
    homeworkPageHtml({ text: '<x>' }, null)
  ]) assert.ok(!html.includes('<x>'), html);
});

test('every painted meadow has the ground colour the page goes on in', async () => {
  const { VILLAGE_GROUND } = await import('../features/homeVillageGround.mjs');
  const { readdirSync } = require('node:fs');
  const glades = readdirSync(join(__dirname, '../assets/home-village')).filter((f) => f.startsWith('glade-')).map((f) => f.slice(6, -5));
  assert.equal(glades.length, 33);
  for (const name of glades) assert.match(VILLAGE_GROUND[name] || '', /^(#[0-9a-f]{6}|rgb)/i, name);
});

test('the meadow is laid on for a long page and ends in treetops', async () => {
  const { villageEarthHtml } = await load();
  const html = villageEarthHtml('foot.avif', 'may-day', 'glade.avif', 3);
  assert.equal(html.match(/data-hv-land="glade"/g).length, 3);
  assert.equal(html.match(/data-hv-land="foot"/g).length, 1);
  assert.ok(!villageEarthHtml('', 'may-day').includes('<img'), 'no broken picture before the sky is known');
});

test('every charm is a picture, and an unknown one leaves its fallback', async () => {
  const { CHARM_NAMES, charmHtml } = await import('../features/homeCharms.mjs');
  for (const name of CHARM_NAMES) assert.match(charmHtml(name), /^<img class="hv-charm" src="data:image\/svg/, name);
  assert.equal(charmHtml('no-such-charm', { fallback: '✨' }), '✨');
});

test('Home marks its open page with a class: :has() made every small change restyle the whole page', () => {
  const css = require('node:fs').readFileSync(join(__dirname, '../styles/home_village.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/(^|\n)[^{}\n]*\bmain:has\(/.test(css));
  assert.ok(!/@property --hv-ground/.test(css));
});

test('a class change turns Home in place; only a fresh visit plays the entrance', () => {
  const nav = require('node:fs').readFileSync(join(__dirname, '../ui/tabs/navigation.js'), 'utf8');
  assert.match(nav, /renderHomeTab\(\{ entrance: !opts\.classChange \}\)/);
});
