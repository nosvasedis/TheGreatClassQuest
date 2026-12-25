import test from 'node:test';
import assert from 'node:assert/strict';
import { prodigyAnnouncement, prodigyBayHtml, prodigyPictures, prodigyYearHtml } from '../ui/modals/prodigyHallView.js';

const winner = (id, name, extra = {}) => ({ id, name, avatar: '', stars: 12, stats: { count3: 2, uniqueReasons: 4, academicAvg: 0 }, ...extra });
const may = { key: '2026-05', month: 4, name: 'May', label: 'May 2026' };
const scene = (winners, extra = {}) => ({
    month: may, light: 'day', variant: winners.length ? 'crowned' : 'quiet', winners, ranked: winners, logs: [],
    crownsById: new Map(), inventoryById: new Map(), growth: false, trialsKnown: true, ...extra
});
const count = (html, re) => (html.match(re) || []).length;

test('every month has a view, a garland and an arch in each light', () => {
    for (let month = 0; month < 12; month += 1) {
        const night = prodigyPictures(month, 'twilight');
        assert.match(night.land, /realm-[a-z]+-night\.avif$/);
        assert.match(night.garland, /garland-[a-z]+-night\.avif$/);
        assert.match(prodigyPictures(month, 'dawn').bay, /bay-golden\.avif$/);
    }
});

test('one winner: frame, facts, reasons, crowns and treasures', () => {
    const html = prodigyBayHtml(scene([winner('a', 'Maria')], {
        logs: [{ studentId: 'a', reason: 'teamwork', stars: 3 }, { studentId: 'b', reason: 'respect', stars: 3 }],
        crownsById: new Map([['a', [{ name: 'March', isHere: false }, { name: 'May', isHere: true }]]]),
        inventoryById: new Map([['a', [{ id: 'x', name: 'Orb', icon: '🔮' }, { id: 'x', name: 'Orb', icon: '🔮' }]]])
    }));
    assert.match(html, /Prodigy of May 2026/);
    assert.equal(count(html, /<figure /g), 1);
    assert.match(html, /Teamwork/);
    assert.doesNotMatch(html, /Respect/, 'another hero’s praise stays out');
    assert.match(html, /Crowned 2 times this year/);
    assert.match(html, /Orb ×2/);
    assert.doesNotMatch(html, /🔮|class="fa/, 'only our own drawings');
});

test('co-prodigies each get a frame and a story, and names are escaped', () => {
    const html = prodigyBayHtml(scene([winner('a', '<b>Ann</b>'), winner('b', 'Ben'), winner('c', 'Chris')]));
    assert.match(html, /Co-Prodigies of May 2026/);
    assert.match(html, /--n:3/);
    assert.equal(count(html, /<figure /g), 3);
    assert.equal(count(html, /class="pgy-co"/g), 3);
    assert.match(html, /&lt;b&gt;Ann&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>Ann/);
});

test('a letter portrait keeps the way to the hero’s own page', () => {
    assert.match(prodigyBayHtml(scene([winner('a', 'Maria')])), /<span[^>]*="a"[^>]*class="pgy-face pgy-letter"/);
});

test('Pre-Junior classes see no numbers', () => {
    const html = prodigyBayHtml(scene([winner('a', 'Maria', { stats: { count3: 2, uniqueReasons: 4, academicAvg: 93 } })], {
        growth: true, logs: [{ studentId: 'a', reason: 'teamwork', stars: 3 }], crownsById: new Map([['a', [{ name: 'April' }, { name: 'May', isHere: true }]]])
    }));
    const story = html.slice(html.indexOf('pgy-story')).replace(/<[^>]+>/g, ' ').replace('May 2026', '');
    assert.doesNotMatch(story, /\d/);
});

test('empty months say why, and a month that could not be read offers another try', () => {
    assert.match(prodigyBayHtml(scene([])), /A quiet month/);
    assert.match(prodigyBayHtml(scene([], { variant: 'no-stars' })), /No crown this month/);
    assert.match(prodigyBayHtml(scene([], { variant: 'new-year' })), /first crown is waiting/);
    assert.match(prodigyBayHtml(scene([], { variant: 'unread' })), /data-prodigy-retry/);
    assert.equal(prodigyAnnouncement(scene([winner('a', 'Ann'), winner('b', 'Ben')])), 'May 2026: Ann and Ben, Co-Prodigies');
});

test('the year row: finished months open, the live month and those ahead do not', () => {
    const month = (key, at, state, winners = []) => ({ key, month: at, short: key, label: key, state, winners });
    const html = prodigyYearHtml([
        month('Sep', 8, 'crowned', [winner('a', 'Maria')]), month('Oct', 9, 'crowned', [winner('a', 'A'), winner('b', 'B'), winner('c', 'C')]),
        month('Nov', 10, 'empty'), month('Dec', 11, 'unread'), month('Jan', 0, 'live'), month('Feb', 1, 'ahead')
    ], { currentKey: 'Oct' });
    assert.equal(count(html, /data-prodigy-month=/g), 4);
    assert.match(html, /data-prodigy-month="Oct" aria-current="true"/);
    assert.match(html, /\+1</);
    assert.match(html, /Jan: still being earned/);
    assert.match(html, /Feb: still to come/);
});
