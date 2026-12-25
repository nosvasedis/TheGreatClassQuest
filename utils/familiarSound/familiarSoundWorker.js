// Renders the Familiars' sounds away from the page, so no tap ever waits for one (see player.js).
import { renderFamiliarSound } from './scores.mjs';

self.onmessage = ({ data: { name, rate } }) => {
    try {
        const { left, right } = renderFamiliarSound(name, rate);
        self.postMessage({ name, left, right }, [left.buffer, right.buffer]);
    } catch (error) {
        self.postMessage({ name, error: String(error?.message || error) });
    }
};
