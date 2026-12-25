// Renders the Award Stars sounds away from the page, so no tap ever waits for one (see player.js).
import { renderScore } from './synth.mjs';
import { awardScore } from './scores.mjs';

self.onmessage = ({ data: { name, rate } }) => {
    try {
        const { left, right } = renderScore(awardScore(name), rate);
        self.postMessage({ name, left, right }, [left.buffer, right.buffer]);
    } catch (error) {
        self.postMessage({ name, error: String(error?.message || error) });
    }
};
