/** Plays the sounds of the travelling map: rendered once in a worker, then only played back (utils/soundBox.js). */
import { isAudioReady } from '../../../audio.js';
import { loadTone } from '../../../utils/lazyLibraries.js';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { createSoundBox } from '../../../utils/soundBox.js';
import { TRAVEL_SOUNDS, isTravelSound } from './sound/scores.mjs';

const box = createSoundBox({
    label: 'Travelling map',
    isKnown: isTravelSound,
    makeWorker: () => new Worker(new URL('./sound/worker.js', import.meta.url), { type: 'module' }),
    async renderHere(name, rate) {
        const [{ renderScore }, { travelScore }] = await Promise.all([import('../../../utils/awardSound/synth.mjs'), import('./sound/scores.mjs')]);
        return renderScore(travelScore(name), rate);
    },
    room: 34
});
let Tone = null;
async function ready() { try { Tone = Tone || await loadTone(); return Boolean(Tone) && (isAudioReady?.() ?? true); } catch { return false; } }

/** Readied in the quiet before they are needed; never waited for longer than a moment. */
export function warmTravelSounds() { void ready().then((yes) => { if (yes) box.prepare(Tone, TRAVEL_SOUNDS); }); }

const LAND = /^mark-(bronze|silver|gold|crystal|portal)$/;
/** One small sound, `wait` ms from now. The realms of the land already have their own (placeSounds.js). */
export function travelSound(name, { wait = 0, level } = {}) {
    const play = async () => {
        const realm = LAND.exec(name)?.[1];
        if (realm) { import('../placeSounds.js').then((m) => m.playPlaceSound(realm)).catch(quietly('travelSounds place')); return; }
        if (await ready()) box.play(Tone, name, { late: 420, ...(level ? { level } : {}) });
    };
    if (wait) setTimeout(play, wait); else void play();
}

/** A sound that goes on until the returned function is called with the seconds it may take to fade. */
export function travelLoop(name, level = 1) {
    let stop = null; let over = false;
    void ready().then((yes) => { if (yes && !over) stop = box.play(Tone, name, { late: 6000, level, loop: true }); });
    return (seconds = 0.8) => { over = true; stop?.(seconds); stop = null; };
}
