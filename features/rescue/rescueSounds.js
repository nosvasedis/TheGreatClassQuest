// features/rescue/rescueSounds.js — plays the sounds and the music of The Great Rescue.
// Everything is rendered once in a worker and then only played back (utils/soundBox.js), so a weak laptop never crackles.
// The music sinks while the class has a mission: the children must be heard, not the band.
import { loadTone } from '../../utils/lazyLibraries.js';
import { isAudioReady } from '../../audio.js';
import { createSoundBox } from '../../utils/soundBox.js';
import { isRescueSound, EFFECT_NAMES } from './sound/scores.mjs';

const box = createSoundBox({
    label: 'Great Rescue',
    isKnown: isRescueSound,
    makeWorker: () => new Worker(new URL('./sound/worker.js', import.meta.url), { type: 'module' }),
    async renderHere(name, rate) {
        const [{ renderScore }, { rescueScore, closeLoop }] = await Promise.all([import('../../utils/awardSound/synth.mjs'), import('./sound/scores.mjs')]);
        const score = rescueScore(name);
        return closeLoop(renderScore(score, rate), score, rate);
    },
    room: 24
});

let Tone = null;
let song = '';
let hush = null;
let turn = 0;

async function ready() {
    try { Tone = Tone || await loadTone(); return Boolean(Tone) && (isAudioReady?.() ?? true); } catch { return false; }
}

/** The small sounds first: the first press must not wait for them. */
export async function warmRescueSounds() { if (await ready()) box.prepare(Tone, EFFECT_NAMES); }

export async function rescueSound(name) { if (await ready()) box.play(Tone, name, { late: 700 }); }

/** One song at a time; the old one fades under the new one. `how`: place | mission | open | won | lost. */
export async function rescueMusic(how, season) {
    const name = `${how}_${season}`;
    if (name === song) return;
    song = name;
    const mine = ++turn;
    hush?.(1.2); hush = null;
    if (!(await ready()) || mine !== turn) return;
    hush = box.play(Tone, name, { loop: true, late: 15000 });
}

export function stopRescueSounds() { turn += 1; song = ''; hush?.(0.5); hush = null; }
