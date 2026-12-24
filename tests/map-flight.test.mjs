import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudBank, flightPose } from '../features/questWorld/mapFlightCore.mjs';

test('the first pose of the flight lies exactly over the map it leaves', () => {
    const from = { left: 205, top: 211, width: 956, height: 538 };
    const to = { left: 52, top: 29, width: 1262, height: 710 };
    const { x, y, scale } = flightPose(from, to);
    const middle = [to.left + to.width / 2 + x, to.top + to.height / 2 + y];
    assert.ok(Math.abs(middle[0] - (to.width * scale) / 2 - from.left) < 0.01);
    assert.ok(Math.abs(middle[1] - (from.top + from.height / 2)) < 0.01);
});

test('every cloud has left the window when it is over, half to each side', () => {
    for (const view of [{ width: 1366, height: 768 }, { width: 2560, height: 1080 }, { width: 1024, height: 768 }]) {
        for (const lite of [false, true]) {
            const bank = cloudBank(view, { lite });
            assert.equal(bank.filter((c) => c.toX < 0).length, bank.length / 2);
            bank.forEach((c) => {
                const middle = c.x + c.toX;
                const half = (c.width * c.big) / 2;
                assert.ok(middle + half <= 0 || middle - half >= view.width, `${c.picture} at ${view.width}`);
            });
        }
    }
});
