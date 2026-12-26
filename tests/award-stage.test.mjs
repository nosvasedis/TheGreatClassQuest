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

test('a later scene releasing first cannot clear the stage while an earlier scene still holds it', async () => {
    const first = takeStage();
    const second = takeStage();
    let shown = 0;
    whenStageClears(() => { shown += 1; });
    second();
    await tick();
    assert.equal(shown, 0);
    first();
    await tick();
    assert.equal(shown, 1);
});

test('the Teacher Boon window hands over to its scene and holds the stage while it saves', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const submit = read('ui/modals/teacherBoon.js').match(/async function submitTeacherBoon\(\) \{[\s\S]*?\n\}/)[0];
    assert.ok(submit.indexOf('takeStage(') < submit.indexOf('await awardTeacherBoon('));
    assert.ok(submit.indexOf('await awardTeacherBoon(') < submit.indexOf('await playGift()'));
    assert.match(submit, /finally \{\s*leaveStage\(\);/);
    // The meadow and the window's own drawing can be on the page together: no shared ids.
    const { boonMeadowSvg } = await import('../ui/boonMeadow.mjs');
    const { meadowSceneSvg, balloonSvg } = await import('../ui/modals/heroBoonView.mjs');
    const ids = (svg) => [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const window = new Set([...ids(meadowSceneSvg()), ...ids(balloonSvg())]);
    assert.ok(ids(boonMeadowSvg()).every((id) => !window.has(id)));
});
