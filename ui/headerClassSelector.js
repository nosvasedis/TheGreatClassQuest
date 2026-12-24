// The class pill in the app header: shows the class in view and opens the Class Sky, the picker
// that comes down out of the header (ui/classSky.js, loaded on first use with its stylesheet).
import * as state from '../state.js';
import { showToast } from './effects.js';
import { HEADER_ICON_GENERAL } from './headerIcons.mjs';
import { paintClassLogo } from './classLogoRender.js';

let headerListenersWired = false;
let lastShownClassId;
/** { id } while the picked class is already in the pill but the app has yet to change to it. */
let ahead = null;
let sky = null;
let skyLoading = null;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const liteMotion = () => document.documentElement.dataset.wxLite === '1' || reducedMotion();

function loadSky() {
    skyLoading ||= import('./classSky.js')
        .then((m) => { sky = m; return m; })
        .catch((e) => { skyLoading = null; throw e; });
    return skyLoading;
}

/** Header pill: logo, name, follow badge; a small pop when the class changes. */
export function syncHeaderClassSelector() {
    const logoEl = document.getElementById('header-class-selector-logo');
    const textEl = document.getElementById('header-class-selector-text');
    const btn = document.getElementById('header-class-selector-btn');
    if (!logoEl || !textEl || !btn) return;

    const classId = ahead ? ahead.id : state.get('globalSelectedClassId');
    const classes = state.get('allTeachersClasses') || [];
    const follow = !ahead && state.get('classFollowSchedule');

    if (!classId) {
        logoEl.removeAttribute('data-gcq-logo');
        logoEl.innerHTML = HEADER_ICON_GENERAL;
        textEl.textContent = 'General';
        btn.title = follow ? 'General view, following the schedule' : 'General view. Press to change class';
    } else {
        const c = classes.find((x) => x.id === classId);
        if (c) {
            paintClassLogo(logoEl, c.logo || '📚');
            textEl.textContent = c.name;
            btn.title = `${c.name} (${c.questLevel || 'Quest'})${follow ? ', following the schedule' : ', chosen by you'}`;
        } else {
            logoEl.removeAttribute('data-gcq-logo');
            logoEl.textContent = '❓';
            textEl.textContent = 'Class';
            btn.title = 'Choose class';
        }
    }

    document.getElementById('header-class-follow-badge')?.classList.toggle('hidden', !follow);
    btn.classList.toggle('is-following', !!follow);

    const shownId = classId || '';
    if (lastShownClassId !== undefined && lastShownClassId !== shownId && !ahead && !liteMotion()) {
        logoEl.classList.remove('gcq-cd-logo-pop');
        void logoEl.offsetWidth;
        logoEl.classList.add('gcq-cd-logo-pop');
    }
    lastShownClassId = shownId;

    sky?.refreshClassSky();
}

/** The picker's own way in: `picked` shows a class ahead of the app, nothing goes back to the state. */
function syncFromSky(picked = null) {
    ahead = picked;
    syncHeaderClassSelector();
}

async function openSky() {
    const btn = document.getElementById('header-class-selector-btn');
    btn.setAttribute('aria-expanded', 'true');
    try {
        const m = sky || await loadSky();
        // Pressed again while it was loading: stay shut.
        if (btn.getAttribute('aria-expanded') === 'true') m.openClassSky({ onPillSync: syncFromSky });
    } catch (e) {
        btn.setAttribute('aria-expanded', 'false');
        showToast('The class list could not load. Check the connection and try again.', 'error');
        throw e;
    }
}

/** Fetched and laid out once while the browser is idle; waits for the classes to arrive first. */
function warmWhenIdle(triesLeft = 4) {
    const warm = () => {
        if (!(state.get('allTeachersClasses') || []).length) {
            if (triesLeft > 1) warmWhenIdle(triesLeft - 1);
            return;
        }
        loadSky().then((m) => m.warmClassSky()).catch(() => { /* the press will try again and say so */ });
    };
    const later = () => ('requestIdleCallback' in window ? window.requestIdleCallback(warm, { timeout: 6000 }) : setTimeout(warm, 1500));
    setTimeout(later, 2500);
}

export function wireHeaderClassSelector() {
    if (headerListenersWired) return;
    const btn = document.getElementById('header-class-selector-btn');
    const panel = document.getElementById('header-class-selector-panel');
    if (!btn || !panel) return;

    headerListenersWired = true;

    btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-expanded') !== 'true') openSky();
        else if (sky) sky.closeClassSky();
        else btn.setAttribute('aria-expanded', 'false');
    });
    btn.addEventListener('pointerenter', () => { loadSky().catch(() => {}); }, { once: true });
    btn.addEventListener('keydown', (e) => {
        // An Enter still held down from picking a class must not open the picker again.
        if (e.key === 'Enter' && e.repeat) e.preventDefault();
        if (e.key === 'ArrowDown' && btn.getAttribute('aria-expanded') !== 'true') {
            e.preventDefault();
            openSky();
        }
    });

    syncHeaderClassSelector();
    warmWhenIdle();
}
