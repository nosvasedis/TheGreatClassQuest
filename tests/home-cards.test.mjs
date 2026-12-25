// Home's lower cards: their facts, their markup and the director's choice of columns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { weekAhead, homeworkWaiting, goodNews, nextClassOf, untilLabel } from '../features/homeCardFacts.mjs';
import { directCards, directPhoneCards } from '../features/homeDirector.mjs';
import { wonderOf } from '../features/homeWonderCore.mjs';
import { newsCardHtml, boardCardHtml, weekCardHtml, wonderCardHtml } from '../features/homeCardsView.mjs';
import * as library from '../features/wonderLibrary/index.mjs';

const NOW = new Date(2026, 10, 24, 11); // a Tuesday
const day = (n, h = 12) => new Date(2026, 10, 24 + n, h);
const parseDate = (t) => { const [d, m, y] = t.split('-').map(Number); return new Date(y, m - 1, d); };
const dmy = (d) => `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
const A = { id: 'a', name: 'Alpha', timeStart: '16:00' }; const B = { id: 'b', name: 'Beta', timeStart: '17:00' };

test('the week starts today; when all of it is free it starts with the first lesson after', () => {
    const week = weekAhead({ now: NOW, lessonsOn: (d) => (d.getDay() === 4 ? [A, B] : []) });
    assert.deepEqual([week.after, week.days.length, week.days[0].inDays, week.lessons, week.most], [false, 7, 0, 2, 2]);
    const later = weekAhead({ now: NOW, lessonsOn: (d) => (d >= day(12, 0) ? [A] : []) });
    assert.deepEqual([later.after, later.days[0].inDays], [true, 12]);
    assert.equal(weekAhead({ now: NOW, lessonsOn: () => [] }), null);
});

test('homework waits for the first lesson after it was set, then leaves', () => {
    const meets = (id, d) => (id === 'a' ? [2, 4] : [1, 3]).includes(d.getDay());
    const at = (n) => ({ seconds: day(n).getTime() / 1000 });
    const notes = homeworkWaiting({
        now: NOW, meets, classes: [A, B, { id: 'c', name: 'None' }],
        assignments: [{ classId: 'a', text: 'old', createdAt: at(-7) }, { classId: 'a', text: 'p. 4', createdAt: at(-5) }, { classId: 'b', text: 'done', createdAt: at(-6) }]
    });
    assert.deepEqual(notes.map((n) => [n.cls.id, n.text, n.when]), [['a', 'p. 4', 'today']]);
    assert.equal(untilLabel(day(1), NOW), 'tomorrow');
});

const heroes = [{ id: 's1', name: 'Ann Vale', classId: 'a' }, { id: 's2', name: 'Ben Moss', classId: 'b' }, { id: 's9', name: 'Far Away', classId: 'z' }];
const power = (studentId, n, stars = 3, reason = 'focus') => ({ studentId, reason, stars, date: dmy(day(n)) });

test('good news: only my classes, only this week, one line for each hero', () => {
    const news = goodNews({
        now: NOW, parseDate, classes: [A, { ...B, questCompletedAt: day(-1) }], students: heroes,
        awardLogs: [power('s1', -1), power('s1', -2), power('s2', -1, 2), power('s2', -8), power('s9', 0)],
        bounties: [{ classId: 'a', title: 'T', status: 'completed', claimedAt: day(-2) }, { classId: 'a', title: 'Dragon', status: 'completed', claimedAt: day(-2), source: 'quiet_dragon' }],
        pages: [{ classId: 'b', hero: 'Ben Moss', date: dmy(NOW) }]
    });
    assert.deepEqual(news.map((n) => [n.kind, n.name]), [['crown', 'Ben'], ['portal', 'Beta'], ['power', 'Ann'], ['bounty', 'Alpha']]);
});

test('what people typed is escaped, and empty cards are no cards', () => {
    const evil = { id: 'a', name: '<i>x</i>', timeStart: '16:00', logo: '🦊' };
    const html = boardCardHtml([{ cls: evil, text: '<script>', pages: 1, when: 'today' }])
        + newsCardHtml([{ kind: 'bounty', cls: evil, name: evil.name, words: 'won <u>', when: 'today', hero: null }])
        + weekCardHtml(weekAhead({ now: NOW, lessonsOn: () => [evil] })) + wonderCardHtml({ id: 'w', name: 'n', say: '<s>' }, { cls: evil });
    assert.doesNotMatch(html, /<i>x|<script|<u>|<s>/);
    assert.equal(boardCardHtml([]) + newsCardHtml([]) + weekCardHtml(null) + wonderCardHtml(null), '');
});

test('the wonder stays the same through the day, and the answer is not on the page until asked for', () => {
    for (const league of ['Pre-Junior', 'Junior B', 'A', 'D']) {
        const seen = new Set();
        for (let turn = 0; turn < 12; turn += 1) {
            const one = wonderOf(library, { league, classId: 'a', date: NOW, turn });
            assert.deepEqual(one, wonderOf(library, { league, classId: 'a', date: NOW, turn }));
            assert.ok(one.name && one.say, `${league} ${turn}`);
            if (one.answer) assert.ok(!wonderCardHtml(one).includes('hlc-wonder__answer') && wonderCardHtml(one, { shown: true }).includes('hlc-wonder__answer'));
            seen.add(one.id);
        }
        assert.equal(seen.size, 12, `${league}: no wonder twice`);
    }
});

test('the wonder is for the class with you now, else the next one', () => {
    const rows = [{ cls: A, status: 'past' }, { cls: { id: 'x' }, status: 'now' }, { cls: B, status: 'later' }];
    assert.equal(nextClassOf({ rows, mineIds: new Set(['a', 'b']) }), B);
    assert.equal(nextClassOf({ rows: [], week: weekAhead({ now: NOW, lessonsOn: (d) => (d.getDay() === 4 ? [A] : []) }) }), A);
});

const both = (n) => ({ main: n, side: n });
const FULL = { story: both(28), race: both(55), soon: both(23), week: both(24), news: both(25), board: both(20), wonder: both(18) };
const sum = (keys, h) => keys.reduce((n, k) => n + h[k].main + 2, 0);

test('the director fills both columns evenly, with the story, the race and what is coming always there', () => {
    for (const stepKind of ['now', 'next', 'tell', 'done', '']) {
        for (const without of [[], ['story'], ['week'], ['news', 'board']]) {
            const heights = Object.fromEntries(Object.entries(FULL).filter(([k]) => !without.includes(k)));
            const { main, side } = directCards({ stepKind, heights }); const all = [...main, ...side];
            assert.equal(new Set(all).size, all.length);
            ['story', 'race', 'soon'].filter((k) => heights[k]).forEach((k) => assert.ok(all.includes(k)));
            assert.equal(side[0], 'race'); if (heights.story) assert.equal(main[0], 'story');
            assert.ok(!side.includes('week'), 'seven days need the wide column');
            assert.ok(all.length <= (6));
            assert.ok(Math.abs(sum(main, heights) - sum(side, heights)) <= 16, `${stepKind} without ${without}: ${main} | ${side}`);
        }
    }
});

test('the moment decides what comes first, and a new school still has a page', () => {
    assert.equal(directPhoneCards({ stepKind: 'now', heights: FULL })[0], 'wonder');
    assert.equal(directPhoneCards({ stepKind: 'tell', heights: FULL })[0], 'news');
    assert.deepEqual(directCards({ view: 'class', stepKind: 'now', heights: FULL }).under, ['wonder', 'news']);
    assert.equal(directCards({ heights: { race: both(15), soon: both(15), wonder: both(18) } }).main[0], 'wonder');
    assert.deepEqual(directCards({ heights: { race: both(15) } }), { main: [], side: ['race'] });
});
