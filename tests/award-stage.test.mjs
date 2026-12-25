import test from 'node:test';
import assert from 'node:assert/strict';
import { takeStage, whenStageClears } from '../ui/awardStage.mjs';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('with nobody on stage, things show at once', () => {
    let shown = 0;
    whenStageClears(() => { shown += 1; });
    assert.equal(shown, 1);
});

test('a level-up waits for the reserved stage and for the scene that follows it', async () => {
    const said = [];
    const reserved = takeStage();
    whenStageClears(() => said.push('level-up'));
    const scene = takeStage();
    reserved();
    await tick();
    assert.deepEqual(said, []);
    scene();
    scene();
    await tick();
    assert.deepEqual(said, ['level-up']);
});

test('a scene that never leaves cannot hold the others for ever', async () => {
    let shown = false;
    takeStage(5);
    whenStageClears(() => { shown = true; });
    // The guard timer does not keep Node alive by itself, so wait with one that does.
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.ok(shown);
});
