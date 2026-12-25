const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../features/homeSchoolFacts.mjs');
const NOW = new Date(2026, 11, 16, 16, 20);

test('the school counts only children in a running class, and today by today\'s awards', async () => {
  const { heroesAtSchool, schoolNumbers, formatCount } = await load();
  const classes = [{ id: 'a' }];
  const students = [
    { id: '1', classId: 'a' }, { id: '2', classId: 'a', enrollmentStatus: 'inactive' }, { id: '3', classId: 'gone' }, { id: '4', classId: 'a' }
  ];
  assert.deepEqual(heroesAtSchool(students, classes).map((s) => s.id), ['1', '4']);
  const numbers = schoolNumbers({
    students, classes, now: NOW, todayKey: '16-12-2026', goldOf: (s) => s.gold,
    scores: [{ id: '1', gold: 5 }, { id: '2', gold: 100 }, { id: '3', gold: 100 }, { id: '4', gold: 7 }],
    awardLogs: [
      { studentId: '1', date: '16-12-2026', stars: 2 }, { studentId: '1', date: '16-12-2026', stars: 1 }, { studentId: '4', date: '15-12-2026', stars: 3 }
    ]
  });
  assert.equal(numbers.heroes, 2);
  assert.equal(numbers.gold, 12);
  assert.equal(numbers.todayHeroes, 1);
  assert.equal(numbers.todayStars, 3);
  assert.equal(formatCount(1975), '1,975');
});

test('classes race against their own goal, so a small class can lead', async () => {
  const { raceBoard } = await import('../features/homeRace.mjs');
  const rows = raceBoard([
    { id: 'big', name: 'Big', heroes: 20, stars: 100, goal: 400 }, { id: 'small', name: 'Small', heroes: 5, stars: 60, goal: 100 }
  ]);
  assert.deepEqual(rows.map((r) => [r.id, r.percent]), [['small', 60], ['big', 25]]);
});

test('feasts wrap over New Year and coming soon keeps each thing once, nearest first', async () => {
  const { upcomingFeasts, comingSoon } = await load();
  const feasts = upcomingFeasts([{ id: '1', name: 'Zoe Vale', birthday: '2016-01-02' }, { id: '2', name: 'Leo', birthday: '2016-03-02' }], new Date(2026, 11, 30, 9), 14);
  assert.deepEqual(feasts.map((f) => [f.title, f.inDays]), [["Zoe's birthday", 3]]);
  const soon = comingSoon([{ title: 'B', inDays: 4 }, { title: 'A', inDays: 0 }, { title: 'A', inDays: 0 }, { title: 'Old', inDays: -1 }]);
  assert.deepEqual(soon.map((x) => x.title), ['A', 'B']);
});

test('one next step for the school: the lesson that is on, then the next one, then the diary', async () => {
  const { nextSchoolStep } = await load();
  const cls = (id) => ({ id, name: id });
  const mineIds = new Set(['a', 'b']);
  const row = (id, status, extra = {}) => ({ cls: cls(id), status, label: '', next: false, ...extra });
  assert.equal(nextSchoolStep([row('a', 'now', { label: '40 min left' }), row('b', 'later', { next: true })], { mineIds, now: NOW }).act, 'enter');
  assert.equal(nextSchoolStep([row('x', 'now'), row('b', 'later', { next: true, start: 1040 })], { mineIds, now: NOW }).cls.id, 'b');
  assert.equal(nextSchoolStep([row('a', 'past')], { mineIds, writtenIds: new Set(), now: NOW }).act, 'diary');
});

test('one next step in a class: roll call, stars, then the story', async () => {
  const { nextClassStep } = await load();
  const row = { cls: { timeStart: '16:00', timeEnd: '17:00' }, status: 'now', start: 960, end: 1020 };
  const at = (h, m) => new Date(2026, 11, 16, h, m);
  assert.equal(nextClassStep({ row, now: at(16, 5) }).act, 'attendance');
  assert.equal(nextClassStep({ row, now: at(16, 5), away: 1 }).act, 'stars');
  assert.equal(nextClassStep({ row, now: at(16, 55), starsToday: 4 }).act, 'diary');
  assert.equal(nextClassStep({ row, now: at(16, 55), starsToday: 4, written: true }).act, 'stars');
  assert.equal(nextClassStep({ row: null }).act, 'roster');
});
