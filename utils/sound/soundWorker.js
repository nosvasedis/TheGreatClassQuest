// Renders the everyday sounds away from the page, so no press ever waits for one (see engine.js).
import { renderScore } from '../awardSound/synth.mjs';
import { everydayScore, trimTail } from './scores.mjs';

self.onmessage = ({ data: { name, rate } }) => {
    try {
        const { left, right } = trimTail(renderScore(everydayScore(name), rate), rate);
        self.postMessage({ name, left, right }, [left.buffer, right.buffer]);
    } catch (error) {
        self.postMessage({ name, error: String(error?.message || error) });
    }
};
