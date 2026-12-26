// Renders the sounds of The Great Rescue away from the page (see ../rescueSounds.js).
import { renderScore } from '../../../utils/awardSound/synth.mjs';
import { rescueScore, closeLoop } from './scores.mjs';

self.onmessage = ({ data: { name, rate } }) => {
    try {
        const score = rescueScore(name);
        const { left, right } = closeLoop(renderScore(score, rate), score, rate);
        self.postMessage({ name, left, right }, [left.buffer, right.buffer]);
    } catch (error) { self.postMessage({ name, error: String(error?.message || error) }); }
};
