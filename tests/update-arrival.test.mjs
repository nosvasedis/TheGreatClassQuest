import test from 'node:test';
import assert from 'node:assert/strict';
import { leaveUpdateNote, takeUpdateNote } from '../utils/updateArrival.mjs';

function storage(fails = false) {
    const map = new Map();
    const guard = (fn) => (...args) => { if (fails) throw new Error('blocked'); return fn(...args); };
    return { getItem: guard((k) => map.get(k) ?? null), setItem: guard((k, v) => map.set(k, String(v))), removeItem: guard((k) => map.delete(k)) };
}

test('the note crosses one reload, once', () => {
    globalThis.window = { sessionStorage: storage() };
    leaveUpdateNote({ tab: 'award-stars-tab', classId: null }, 1000);
    assert.deepEqual(takeUpdateNote(3000), { tab: 'award-stars-tab', classId: null, at: 1000 });
    assert.equal(takeUpdateNote(3000), null);
});

test('an old note, a broken one and blocked storage are an ordinary opening', () => {
    globalThis.window = { sessionStorage: storage() };
    leaveUpdateNote({ tab: 'x' }, 1000);
    assert.equal(takeUpdateNote(1000 + 61_000), null);
    globalThis.window.sessionStorage.setItem('gcq-update-arrival', '{');
    assert.equal(takeUpdateNote(), null);
    globalThis.window = { sessionStorage: storage(true) };
    leaveUpdateNote({ tab: 'x' });
    assert.equal(takeUpdateNote(), null);
});
