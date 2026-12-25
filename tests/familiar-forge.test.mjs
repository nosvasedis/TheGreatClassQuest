import test from 'node:test';
import assert from 'node:assert/strict';
import {
    FAMILIAR_PALETTES,
    createFamiliarLook,
    describeFamiliar,
    familiarVoice,
    getFamiliarPresets,
    isFamiliarTrickReady,
    legacyFamiliarLook,
    resolveFamiliarLook,
    trickMonthKey
} from '../features/familiarForge.mjs';

const TYPES = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling'];
const LEGACY_VARIANTS = {
    emberfang: ['cindercrest', 'sunscale', 'lavatail', 'ashwing', 'sparkfang'],
    frostpaw: ['auroratail', 'crystalear', 'snowmask', 'glacierstep', 'winterbloom'],
    thornback: ['mosscrown', 'amberroot', 'fernback', 'stonehide', 'wildbloom'],
    veilshade: ['starveil', 'moonclaw', 'misttail', 'riftmark', 'nightspark'],
    sparkling: ['sunribbon', 'roseflare', 'haloheart', 'daybreak', 'goldsong']
};

test('every class has 30 distinct named presets', () => {
    for (const type of TYPES) {
        const presets = getFamiliarPresets(type);
        assert.equal(presets.length, 30, type);
        assert.equal(new Set(presets.map((p) => p.id)).size, 30, type);
        assert.equal(new Set(presets.map((p) => p.label)).size, 30, type);
    }
});

test('the old variant names survive as palettes, so migrated familiars keep their name', () => {
    for (const [type, keys] of Object.entries(LEGACY_VARIANTS)) {
        for (const key of keys) {
            const look = legacyFamiliarLook(type, 'student-1', key);
            assert.ok(look.preset.startsWith(`${key}-`), `${type}/${key} -> ${look.preset}`);
            assert.ok(FAMILIAR_PALETTES[type].some((p) => p.key === key));
        }
    }
});

test('a legacy familiar resolves to the same look on every screen, and a saved look wins', () => {
    const old = { typeId: 'frostpaw', state: 'alive', level: 2, variant: { key: 'snowmask', label: 'Snowmask' } };
    assert.deepEqual(resolveFamiliarLook(old, 'abc'), resolveFamiliarLook(old, 'abc'));
    const saved = { ...old, look: { v: 1, preset: 'polarnight-tundra', seed: 42 } };
    assert.deepEqual(resolveFamiliarLook(saved, 'abc'), saved.look);
    const broken = { ...old, look: { v: 1, preset: 'no-such-preset', seed: 42 } };
    assert.ok(resolveFamiliarLook(broken, 'abc').preset.startsWith('snowmask-'));
});

test('genomes are deterministic and varied', () => {
    const look = { v: 1, preset: 'lavatail-glider', seed: 1234 };
    assert.deepEqual(describeFamiliar('emberfang', look), describeFamiliar('emberfang', look));
    const seen = new Set();
    let rand = 7;
    const next = () => { rand = (rand * 16807) % 2147483647; return rand / 2147483647; };
    for (let i = 0; i < 200; i++) {
        const g = describeFamiliar('sparkling', createFamiliarLook('sparkling', next));
        seen.add([g.preset.id, g.eyes, g.marking, g.keepsake, g.blush].join('|'));
    }
    assert.ok(seen.size > 150, `only ${seen.size} distinct looks in 200 eggs`);
});

test('the trick is ready once a month from level 3', () => {
    const june = new Date(2026, 5, 10);
    assert.equal(trickMonthKey(june), '2026-06');
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 2 }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'egg', level: 0 }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: null }, june), true);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: '2026-06' }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: '2026-05' }, june), true);
});

test('each familiar speaks with the voice of its species, at its own pitch', () => {
    const genome = describeFamiliar('thornback', { v: 1, preset: 'fernback-bloom', seed: 8 });
    assert.equal(familiarVoice(genome, 1).sound, 'call_thornback_1_hello');
    assert.equal(familiarVoice(genome, 3, 'happy').sound, 'call_thornback_3_happy');
    assert.equal(familiarVoice(genome, 1).rate, genome.voice);
    // (How deep each form sounds: tests/familiar-sounds.test.mjs.)
});
