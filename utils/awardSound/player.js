// Plays the Award Stars sounds from a box of finished recordings (utils/soundBox.js).

import { isAwardSound } from './cues.mjs';
import { createSoundBox } from '../soundBox.js';

export { isAwardSound };

const box = createSoundBox({
    label: 'Award',
    isKnown: isAwardSound,
    // A new star hushes the last one instead of piling up.
    isStage: (name) => /^(award_[123]|award_whole|hero_|boon_l|teacher_|welcome_)/.test(name),
    makeWorker: () => new Worker(new URL('./awardSoundWorker.js', import.meta.url), { type: 'module' }),
    async renderHere(name, rate) {
        const [{ renderScore }, { awardScore }] = await Promise.all([import('./synth.mjs'), import('./scores.mjs')]);
        return renderScore(awardScore(name), rate);
    }
});

/** Render these ahead of time. Safe to call again. */
export const prepareSounds = box.prepare;

/** Play a sound now, or as soon as it is rendered if that is still in time. */
export const playAwardSound = box.play;
