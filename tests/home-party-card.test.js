const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../features/homePartyCard.mjs');
const hero = (id, name, extra = {}) => ({ id, name, avatar: '', monthlyStars: 0, ...extra });

test('a large class stands in rows, the front row the fullest', async () => {
  const { buildVillageHeroesHtml } = await load();
  const rowsOf = (n) => (buildVillageHeroesHtml({ students: Array.from({ length: n }, (_, i) => hero(`s${i}`, `Hero ${i}`)) }).split('hv-heroes__row').slice(1)).map((r) => (r.match(/data-student-id/g) || []).length);
  assert.deepEqual(rowsOf(12), [12]);
  assert.deepEqual(rowsOf(17), [8, 9]);
  assert.match(buildVillageHeroesHtml({ students: [] }), /No heroes in this class yet/);
});

test('heroes keep the Hero Stage hooks, the level-up arrow and a gold star for the month leader', async () => {
  const { buildVillageHeroesHtml } = await load();
  const html = buildVillageHeroesHtml({ students: [hero('b', 'Zoe', { monthlyStars: 3 }), hero('a', 'Anna <x>', { pendingSkillChoice: true, avatar: 'a.png' })] });
  assert.match(html, /class="home-party__avatar enlargeable-avatar" data-student-id="a"/);
  const { charmSrc } = await import('../features/homeCharms.mjs');
  assert.equal(html.split(`home-party__levelup" aria-hidden="true"><img class="hv-charm" src="${charmSrc('up')}"`).length, 2, 'one arrow, the one of the expanded portrait');
  assert.ok(html.indexOf('Anna') < html.indexOf('Zoe'), 'sorted by name');
  assert.ok(!html.includes('<x>'), 'names are escaped');
  assert.match(html, /home-party__hero is-lead[^>]*>.*?data-student-id="b"/s);
});

test('only the hero who is away is greyed out', async () => {
  const { buildVillageHeroesHtml } = await load();
  const html = buildVillageHeroesHtml({ students: [hero('a', 'Anna'), hero('b', 'Ben')], absentIds: ['b'] });
  assert.equal((html.match(/is-absent/g) || []).length, 1);
  assert.match(html, /home-party__hero is-absent[^>]*>.*?data-student-id="b"/s);
  assert.match(html, /<b>away<\/b>/);
});

test('the class virtue is the soft skill with the most stars; games never compete', async () => {
  const { buildClassVirtueHtml } = await load();
  assert.match(buildClassVirtueHtml({ focus: 4, teamwork: 9.5 }), />Teamwork<small>9\.5 of 13\.5 stars/);
  const mixed = buildClassVirtueHtml({ quiz_of_the_week: 20, showdown: 9, respect: 3, focus: 1 });
  assert.match(mixed, />Respect</);
  assert.doesNotMatch(mixed, /Quiz of the Week|Showdown/);
  assert.match(buildClassVirtueHtml({ quiz_of_the_week: 20 }), /Ready to quest!/);
});

test('unknown reasons fall back to title case', async () => {
  const { getAwardReasonLabel } = await import('../features/awardLogReasonMeta.js');
  assert.equal(getAwardReasonLabel('quiz_of_the_week'), 'Quiz of the Week');
  assert.equal(getAwardReasonLabel('brand_new_quest_of_the_day'), 'Brand New Quest of the Day');
  assert.equal(getAwardReasonLabel(''), 'Other');
});
