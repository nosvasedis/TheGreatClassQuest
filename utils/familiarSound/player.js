// Plays the Familiars' sounds from a box of finished recordings (utils/soundBox.js).

import { isFamiliarSound } from './cues.mjs';
import { createSoundBox } from '../soundBox.js';

const box = createSoundBox({
    label: 'Familiar',
    isKnown: isFamiliarSound,
    // The reveal hushes what is left of the build-up when somebody presses Skip.
    isStage: (name) => /^(hatch|grow|mythic|born|grown|crowned)_/.test(name),
    makeWorker: () => new Worker(new URL('./familiarSoundWorker.js', import.meta.url), { type: 'module' }),
    async renderHere(name, rate) {
        const { renderFamiliarSound } = await import('./scores.mjs');
        return renderFamiliarSound(name, rate);
    },
    stageFade: 0.5,
    room: 48
});

export { isFamiliarSound };
export const prepareFamiliarSounds = box.prepare;
export const playFamiliarSound = box.play;
