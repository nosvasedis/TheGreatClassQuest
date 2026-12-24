import test from 'node:test';
import assert from 'node:assert/strict';
import { strokesFor } from '../ui/quoteWriter.js';

test('the quill has strokes for every plain letter, digit and mark a quote uses', () => {
    for (const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?\'"-:;()…') {
        assert.ok(strokesFor(ch), `no strokes for ${ch}`);
    }
});

test('curly quotes, long dashes and accents are written as their plain twins', () => {
    for (const [ch, plain] of [['\u2019', "'"], ['\u201C', '"'], ['\u2014', '-'], ['\u00E9', 'e']]) {
        assert.deepEqual(strokesFor(ch), strokesFor(plain));
    }
});

test('a letter the quill does not know gets no made-up squiggle', () => {
    for (const ch of ['Γ', 'ώ', '🌟']) assert.equal(strokesFor(ch), null);
});
