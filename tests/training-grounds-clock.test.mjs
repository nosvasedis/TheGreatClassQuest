import test from 'node:test';
import assert from 'node:assert/strict';
import { startClock, clockSeconds, clockIsUp, clockNextIn, clockGoneMs } from '../features/trainingGrounds/roundClock.mjs';

test('a round ends on time however late the computer wakes up', () => {
    const clock = startClock(10, 5000);
    assert.equal(clockSeconds(clock, 5000), 10);
    assert.equal(clockSeconds(clock, 5999), 10, 'the first second shows 10 to its end');
    assert.equal(clockSeconds(clock, 9300), 6, 'four late ticks do not stretch the round');
    assert.equal(clockIsUp(clock, 14999), false);
    assert.equal(clockIsUp(clock, 15000), true);
    assert.equal(clockSeconds(clock, 60000), 0);
    assert.equal(clockGoneMs(clock, 60000), 10000);
});

test('the next look at the clock falls on the next whole second', () => {
    const clock = startClock(3, 0);
    assert.equal(clockNextIn(clock, 0), 1000);
    assert.equal(clockNextIn(clock, 1250), 750);
    assert.equal(clockNextIn(clock, 3000), 0);
    assert.equal(clockIsUp(null, 0), true);
    assert.equal(clockSeconds(startClock('x', 0), 0), 0);
});
