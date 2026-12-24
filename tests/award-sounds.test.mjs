import test from 'node:test';
import assert from 'node:assert/strict';
import { AWARD_SCORES, AWARD_VOICES, NOTE_SECONDS, scoreSeconds } from '../utils/awardSounds.js';

test('every award sound is written with instruments and note lengths that exist', () => {
    for (const [name, score] of Object.entries(AWARD_SCORES)) {
        assert.ok(score.length > 0, name);
        for (const note of score) {
            assert.ok(AWARD_VOICES[note.voice], `${name}: ${note.voice}`);
            assert.ok(NOTE_SECONDS[note.length], `${name}: ${note.length}`);
            assert.ok(note.at >= 0 && note.velocity > 0 && note.velocity <= 1);
            assert.equal(note.note === null, AWARD_VOICES[note.voice].kind === 'NoiseSynth', 'only noise has no pitch');
        }
    }
});

test('three stars ring longer and fuller than one, and each virtue has its own note', () => {
    assert.ok(AWARD_SCORES.award_3.length > AWARD_SCORES.award_2.length);
    assert.ok(AWARD_SCORES.award_2.length > AWARD_SCORES.award_1.length);
    assert.ok(scoreSeconds(AWARD_SCORES.award_3) > scoreSeconds(AWARD_SCORES.award_1));
    const notes = ['teamwork', 'creativity', 'respect', 'focus'].map((v) => AWARD_SCORES[`virtue_${v}`][0].note);
    assert.equal(new Set(notes).size, 4);
});

test('a recording is long enough for its last note to fade', () => {
    assert.ok(Math.abs(scoreSeconds(AWARD_SCORES.virtue_focus) - (0.0625 + 0.9 + 0.05)) < 1e-9);
});
