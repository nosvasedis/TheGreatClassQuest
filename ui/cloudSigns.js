// ui/cloudSigns.js
// Puts a gentle sign on a tab's dock cloud (and its phone button) while something waits there, and
// lets it sink again when it is done. Small and eager; the pictures and styles load with the first
// sign. What the signs look like and say: ui/cloudSignsView.mjs + styles/cloud_signs.css.
// Who gives way to whom (two signs at most): ui/cloudSignOrder.mjs.
import { chooseSigns } from './cloudSignOrder.mjs';

const SINK_MS = 460;

let look = null;
const loadLook = () => (look ||= Promise.all([import('./cloudSignsView.mjs'), import('../styles/cloud_signs.css')])
    .then(([view]) => view)
    .catch((err) => { look = null; throw err; }));

const pictureOf = (view, kind) => view.CLOUD_SIGNS[kind].picture?.()
    || new URL('../assets/ceremony/art/crown.webp', import.meta.url).href;

/** kind -> facts: everything that waits, shown or not. */
const waiting = new Map();

/** Every button that stands for the tab. On the phone a tab kept in the More sheet also lights More. */
function buttonsFor(tabId) {
    const own = [...document.querySelectorAll(`.nav-button[data-tab="${tabId}"]`)];
    const inSheet = own.some((b) => b.classList.contains('m-more-item')) && !own.some((b) => b.classList.contains('m-dock-btn'));
    const more = inSheet ? document.getElementById('m-more-btn') : null;
    return more ? [...own, more] : own;
}

const signOf = (btn) => btn.querySelector(':scope > .cloud-sign:not(.is-sinking)');

function takeDown(btn) {
    const sign = signOf(btn);
    btn.classList.remove('has-cloud-sign');
    for (const name of ['cloudSign', 'gtipSign', 'gtipSignCharm']) delete btn.dataset[name];
    btn.removeAttribute('aria-description');
    if (!sign) return;
    sign.classList.add('is-sinking');
    setTimeout(() => sign.remove(), SINK_MS);
}

function putUp(btn, view, { kind, facts }) {
    const words = view.signWords[kind](facts);
    if (btn.id !== 'm-more-btn') {
        btn.dataset.gtipSign = words;
        btn.dataset.gtipSignCharm = view.signCharm(kind);
    }
    btn.setAttribute('aria-description', words);
    // The same sign stays as it is, so its entrance never plays twice.
    if (btn.dataset.cloudSign === kind && signOf(btn)) return;
    signOf(btn)?.remove();
    btn.dataset.cloudSign = kind;
    btn.classList.add('has-cloud-sign');
    btn.insertAdjacentHTML('beforeend', view.cloudSignHtml(kind, pictureOf(view, kind)));
}

/** Several things can change in the same breath; the clouds answer once. */
let settling = false;
let latest = null;
function settle() {
    if (settling) return;
    settling = true;
    queueMicrotask(() => {
        settling = false;
        const signs = new Map();
        // Two tabs in the phone's More sheet share its one button: the more urgent sign keeps it.
        for (const [tabId, sign] of chooseSigns(waiting)) for (const btn of buttonsFor(tabId)) if (!signs.has(btn)) signs.set(btn, sign);
        latest = signs;
        document.querySelectorAll('.has-cloud-sign').forEach((btn) => { if (!signs.has(btn)) takeDown(btn); });
        if (!signs.size) return;
        loadLook().then((view) => {
            if (latest === signs) signs.forEach((sign, btn) => putUp(btn, view, sign));
        }).catch((err) => console.warn('Cloud signs failed to load:', err));
    });
}

/**
 * Says that `kind` (see SIGN_ORDER) waits, or with null that it no longer does. Safe to call again
 * and again. Whether it is seen now depends on what else waits.
 * @param {string} kind
 * @param {object|null} facts what its words need
 */
export function setCloudSign(kind, facts) {
    if (facts) waiting.set(kind, facts);
    else if (!waiting.delete(kind)) return;
    settle();
}
