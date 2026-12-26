/**
 * Whether the travelling Team Quest map can open here: a wide window and a real graphics card. Everything else keeps
 * the scroll map (features/worldMap.js), which also takes over when this one fails.
 */
const OFF_KEY = 'gcq-quest-travel-off';
/** `?map=scroll` shows the scroll map, for comparing. */
const asked = () => { try { return new URLSearchParams(location.search).get('map'); } catch { return null; } };
const today = () => new Date().toDateString();

let card = null;
/** A graphics card that draws by itself; a processor pretending to be one is far too slow for this. */
function hasGraphics() {
    if (card !== null) return card;
    card = false;
    try {
        if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined' || typeof createImageBitmap === 'undefined') return card;
        const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
        card = Boolean(gl) && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { card = false; }
    return card;
}

/** It could not run (or could not keep up) today: the scroll map opens until tomorrow. */
export function restTravel() { try { localStorage.setItem(OFF_KEY, today()); } catch { /* private mode */ } }
/** It could not be fetched: the scroll map until the page is opened anew, and not a whole day for one lost connection. */
let missing = false; export function missTravel() { missing = true; }
export const isTravelResting = () => { try { return localStorage.getItem(OFF_KEY) === today(); } catch { return false; } };

export function canTravel() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || asked() === 'scroll') return false;
    return window.innerWidth >= 1024 && !missing && !isTravelResting() && hasGraphics();
}
