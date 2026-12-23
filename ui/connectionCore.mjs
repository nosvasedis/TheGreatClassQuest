// ui/connectionCore.mjs
// Pure: when to say that the internet is gone, and when to say that it is back (ui/connectionNotice.js).
// A blink of the Wi-Fi says nothing; "back" is only said to someone who was told it had gone.

export const GONE_AFTER_MS = 4000;

/**
 * @param {{ tellGone: Function, tellBack: Function, later?: Function, forget?: Function }} deps
 *        later / forget are setTimeout / clearTimeout.
 * @returns {{ lost: Function, found: Function }}
 */
export function createConnectionTeller({ tellGone, tellBack, later = setTimeout, forget = clearTimeout }) {
    let waiting = null;
    let told = false;
    return {
        lost() {
            if (told || waiting !== null) return;
            waiting = later(() => { waiting = null; told = true; tellGone(); }, GONE_AFTER_MS);
        },
        found() {
            if (waiting !== null) { forget(waiting); waiting = null; }
            if (!told) return;
            told = false;
            tellBack();
        }
    };
}
