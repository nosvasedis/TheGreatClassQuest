import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeMayClose } from '../ui/deskKeys.mjs';

test('Escape closes an open window that holds no work', () => {
    assert.equal(escapeMayClose({ key: 'Escape', open: true }), true);
    assert.equal(escapeMayClose({ key: 'Enter', open: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: false }), false);
});

test('Escape never throws away work, and leaves the key to a window on top', () => {
    assert.equal(escapeMayClose({ key: 'Escape', open: true, hasWork: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: true, covered: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: true, prevented: true }), false);
});
