// Renders the sounds of the travelling map away from the page (see ../travelSounds.js).
import { renderScore } from '../../../../utils/awardSound/synth.mjs';
import { travelScore } from './scores.mjs';

self.onmessage = ({ data: { name, rate } }) => {
    try {
        const { left, right } = renderScore(travelScore(name), rate);
        self.postMessage({ name, left, right }, [left.buffer, right.buffer]);
    } catch (error) { self.postMessage({ name, error: String(error?.message || error) }); }
};
