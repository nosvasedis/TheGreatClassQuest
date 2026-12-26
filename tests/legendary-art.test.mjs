import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { hasLegendaryArt, legendaryArtLive, legendaryArtSvg, legendaryArtUrl } from '../features/legendaryArt.mjs';
import { AURORA } from '../features/relicAuroraCore.mjs';

const SOLD = ['leg_aurum_silver', 'leg_gilded', 'leg_aurum', 'leg_bulwark', 'leg_glory_banner', 'leg_glory_chalice',
    'leg_glory_crown', 'leg_hourglass', 'leg_pathfinder', 'leg_quill', 'leg_mirror', 'leg_protagonist', 'leg_kindness', 'leg_compassion'];

test('every Legendary Artifact, the retired ones too, has its large and small picture on disk', () => {
    [...SOLD, 'leg_clarity', 'leg_luck', 'leg_banner', 'leg_catalyst'].forEach((id) => {
        assert.ok(hasLegendaryArt(id), id);
        for (const small of [false, true]) assert.ok(existsSync(new URL(legendaryArtUrl(id, { small }))), `${id} small=${small}`);
        assert.match(legendaryArtSvg(id), /^<img class="lg-art" src="[^"]+\.webp" alt="" aria-hidden="true"/);
    });
    ['', 'toString', 'leg_unknown', null].forEach((id) => { assert.equal(legendaryArtSvg(id), ''); assert.equal(legendaryArtLive(id), ''); });
});

test('every relic family has an aurora: live colours, and a still picture for weak computers', () => {
    const families = [...new Set(SOLD.map((id) => /family="([a-z]+)"/.exec(legendaryArtLive(id))[1])), 'retired'];
    assert.deepEqual(families.sort(), Object.keys(AURORA).sort());
    families.forEach((f) => assert.ok(existsSync(new URL(`../assets/relics/aurora-${f}.webp`, import.meta.url)), f));
    assert.doesNotMatch(legendaryArtLive('leg_quill', { still: true }), /relic-aurora/);
    assert.match(legendaryArtLive('leg_quill', { still: true }), /aurora-story/);
});

test('the catalog: five relics, each with forms, every form drawn and priced', async () => {
    const { LEGENDARY_FAMILIES, LEGENDARY_ARTIFACTS, RETIRED_ARTIFACTS, legendaryFamilyVariants } = await import('../features/legendaryCatalog.mjs');
    assert.equal(LEGENDARY_FAMILIES.length, 5);
    const ids = [...LEGENDARY_ARTIFACTS, ...RETIRED_ARTIFACTS].map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length);
    LEGENDARY_FAMILIES.forEach((f) => {
        const forms = legendaryFamilyVariants(f.id);
        assert.ok(forms.length >= 2, f.id);
        forms.forEach((v, i) => {
            assert.ok(hasLegendaryArt(v.id), v.id);
            assert.ok(v.price > 0 && v.form && v.description);
            if (i > 0) assert.ok(v.price >= forms[i - 1].price);
        });
    });
    assert.deepEqual(LEGENDARY_ARTIFACTS.map((a) => a.id).sort(), SOLD.slice().sort());
});

test('every shelf blurb is short enough to show whole on a phone card', async () => {
    const { LEGENDARY_ARTIFACTS } = await import('../features/legendaryCatalog.mjs');
    LEGENDARY_ARTIFACTS.forEach((a) => assert.ok(a.blurb && a.blurb.length <= 62, `${a.id}: ${a.blurb}`));
});
