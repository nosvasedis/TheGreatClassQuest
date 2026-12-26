import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PRESETS, VOICES } from '../functions/livingHero/catalogue.mjs';
import { heroFromPreset } from '../functions/livingHero/recipe.mjs';
import { choose } from '../features/heroForge/forgeCore.mjs';
import { shelfHtml } from '../features/heroForge/forgeView.mjs';

const dir = new URL('../assets/heroes/sound/voice/', import.meta.url);
const words = JSON.parse(readFileSync(new URL('words.json', dir), 'utf8'));

test('every hero has all four voices, distinct audio and matching captions', () => {
    const audio = new Set();
    assert.deepEqual(Object.keys(VOICES).sort(), ['flint', 'indigo', 'reed', 'sunny']);
    for (const [voice, { name }] of Object.entries(VOICES)) {
        const cheers = new Set();
        for (const { id } of PRESETS) {
            const hero = choose(heroFromPreset(id), 'voice', voice);
            assert.equal(hero.voice, voice);
            assert.deepEqual(choose(hero, 'voice', voice), hero);
            assert.equal(words[voice + '-cheer-' + id], words['flint-cheer-' + id]);
            cheers.add('cheer-' + id);
        }
        assert.equal(new Set([...cheers].map((cue) => words[voice + '-' + cue])).size, PRESETS.length);
        assert.ok(words[voice + '-preview'].includes(name));
        for (const cue of [...cheers, 'preview', 'hello', 'quest', 'show', 'explore', 'team', 'together', 'star']) {
            const key = voice + '-' + cue;
            assert.ok(words[key]?.trim(), key);
            const clip = readFileSync(new URL(key + '.mp3', dir));
            assert.ok(clip.length > 1000, key);
            const hash = createHash('sha256').update(clip).digest('hex');
            assert.ok(!audio.has(hash), key);
            audio.add(hash);
        }
    }
});

test('voice cards describe all four sounds and preserve the speech-free choice', () => {
    const html = shelfHtml(heroFromPreset('dragon'), 'voice', {});
    for (const label of ['Only sounds', 'Girl · Bright', 'Woman · Warm', 'Man · Deep', 'Boy · Playful']) assert.ok(html.includes(label));
});
