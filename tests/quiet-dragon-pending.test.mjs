import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
};
const { keepPendingGift, dropPendingGift, readPendingGifts, payPendingGifts, isChunkLoadError } = await import('../features/quietDragonPending.js');

test('a gift waits until it is saved, then is paid on the next start', async () => {
    store.clear();
    keepPendingGift({ sessionId: 'a', heroIds: ['s1'] }, 't1');
    keepPendingGift({ sessionId: 'b', heroIds: ['s2'] }, 't2');
    keepPendingGift({ sessionId: 'a', heroIds: ['s1'] }, 't1'); // kept once
    assert.equal(readPendingGifts().length, 2);
    const paid = [];
    const saved = await payPendingGifts('t1', async (args) => { paid.push(args.sessionId); return { paid: true }; });
    assert.equal(saved, 1);
    assert.deepEqual(paid, ['a']); // another teacher's gift is left for them
    assert.deepEqual(readPendingGifts().map((g) => g.args.sessionId), ['b']);
});

test('a failed save keeps the gift', async () => {
    store.clear();
    keepPendingGift({ sessionId: 'c' }, 't1');
    assert.equal(await payPendingGifts('t1', async () => { throw new Error('offline'); }), 0);
    assert.equal(await payPendingGifts('t1', async () => ({ paid: false })), 0);
    assert.equal(readPendingGifts().length, 1);
    dropPendingGift('c');
    assert.equal(readPendingGifts().length, 0);
});

test('stale chunk errors are recognised', () => {
    assert.ok(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/quietDragon-CJHV6C-6.js')));
    assert.ok(!isChunkLoadError(new Error('Missing or insufficient permissions.')));
});
