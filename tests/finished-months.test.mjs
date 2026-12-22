import test from 'node:test';
import assert from 'node:assert/strict';
import { createMonthRowsReader, historySignature, isSettledMonth, staleHistoryIds } from '../features/finishedMonthsCore.mjs';

function world(rowCount = 560) {
    const w = {
        server: Array.from({ length: rowCount }, (_, i) => ({ id: `r${i}`, stars: 1 })),
        device: [], store: new Map(), reads: 0, online: true
    };
    w.marks = { get: (k) => w.store.get(k), set: (k, n) => w.store.set(k, n) };
    w.visit = () => createMonthRowsReader({ marks: w.marks });
    w.request = (extra = {}) => ({
        key: '2026-11', settled: true,
        readServer: async () => {
            if (!w.online) return { rows: structuredClone(w.device), fromServer: false };
            w.reads += w.server.length;
            w.device = structuredClone(w.server);
            return { rows: structuredClone(w.server), fromServer: true };
        },
        readDevice: async () => structuredClone(w.device),
        countServer: async () => {
            if (!w.online) throw new Error('offline');
            w.reads += Math.max(1, Math.ceil(w.server.length / 1000));
            return w.server.length;
        },
        ...extra
    });
    return w;
}

test('a finished month is read once, then checked with a single read', async () => {
    const w = world();
    const read = w.visit();
    await Promise.all([read(w.request()), read(w.request())]);
    assert.equal(w.reads, 560, 'two screens asking together share one read');
    assert.equal((await read(w.request())).length, 560);
    assert.equal(w.reads, 561);
    assert.equal((await w.visit()(w.request())).length, 560);
    assert.equal(w.reads, 562, 'the next visit uses the device copy');
});

test('a row deleted on another device is noticed', async () => {
    const w = world();
    const read = w.visit();
    await read(w.request());
    w.server.pop();
    assert.equal((await read(w.request())).length, 559);
    w.server.pop();
    assert.equal((await w.visit()(w.request())).length, 558);
});

test('a device copy from before the month settled is never trusted', async () => {
    const w = world(3);
    w.device = structuredClone(w.server);
    w.server[0].stars = 2; // raised by a colleague after this device was closed
    assert.equal((await w.visit()(w.request()))[0].stars, 2);
});

test('fresh screens and unsettled months always read in full', async () => {
    const w = world(10);
    const read = w.visit();
    await read(w.request());
    w.server[0].note = 'edited';
    assert.equal((await read(w.request({ fresh: true })))[0].note, 'edited');
    await read(w.request({ key: 'now', settled: false }));
    await read(w.request({ key: 'now', settled: false }));
    assert.equal(w.reads, 40);
    assert.equal(isSettledMonth(2026, 11, new Date(2026, 11, 1, 12).getTime()), false);
    assert.equal(isSettledMonth(2026, 11, new Date(2026, 11, 2, 1).getTime()), true);
});

test('offline answers are used but not remembered, and callers cannot spoil the copy', async () => {
    const w = world(4);
    w.online = false;
    const read = w.visit();
    assert.equal((await read(w.request())).length, 0);
    w.online = true;
    const rows = await read(w.request());
    rows[0].stars = 99;
    rows.pop();
    const again = await read(w.request());
    assert.equal(again.length, 4);
    assert.equal(again[0].stars, 1);
});

test('only a change to earlier months asks for a child\'s totals again', () => {
    const score = { totalStars: 40, monthlyStars: 10, lastMonthlyResetDate: '2026-12-01' };
    const kept = { a: [historySignature(score), 30] };
    const stale = (next) => staleHistoryIds(['a'], new Map([['a', next]]), kept).length === 1;
    assert.equal(stale({ ...score, totalStars: 41.5, monthlyStars: 11.5 }), false, 'a new star');
    assert.equal(stale({ ...score, totalStars: 39 }), true, 'an old star deleted');
    assert.equal(stale({ ...score, historyChangedAt: { toMillis: () => 5 } }), true, 'a star moved between two old months');
    assert.equal(stale({ totalStars: 41, monthlyStars: 1, lastMonthlyResetDate: '2027-01-01' }), true, 'a new month began');
    assert.deepEqual(staleHistoryIds(['a', 'b'], new Map([['a', score]]), kept), ['b']);
});
