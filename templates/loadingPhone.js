// templates/loadingPhone.js
//
// The loading screen on phones and small tablets (below 1024px, the phone
// shell's breakpoint). It stands in the same painted valley as the desktop film
// (templates/loadingLand.js) with a lighter, shorter scene of its own:
//
//   Lumi              floats beside the castle, wearing a small badge for the role
//   words             a line for the role, then the Welcome: the school on a
//                     velvet ribbon and the person under it
//   a line            saying what is happening
//   a tip             from the deck that fits the role (families read theirs
//                     in English or Greek, as their portal does)
//
// Before the account has loaded, the role is the one this device last signed
// in with (or the door a QR link opened), so a parent never sees a teacher's
// screen. Only transform and opacity move; no blurs or shadows are animated.
// Weak Androids and data savers get the scene without its idle motion, reduced
// motion gets it still. styles/loading-phone.css paints it.

import { alignHeavens, placeHeavens } from '../ui/heavens.js';
import { updateArrival } from '../utils/updateArrival.mjs';
import { loadingLandHTML, settleLoadingLand, startLoadingLand } from './loadingLand.js';
import { wakeHome } from '../ui/homeArrival.js';
import { lumiSvg } from '../ui/lumiArt.mjs';
import { LOADING_TIPS, FAMILY_LOADING_TIPS, OFFICE_LOADING_TIPS, createTipDeck } from './loadingTips.mjs';
import { getFamilyLang } from '../utils/familyLang.js';

export const PHONE_LOADING_QUERY = '(max-width: 1023px)';

const ROLES = ['teacher', 'parent', 'secretary'];
const LAST_ROLE_KEY = 'gcq.lastAuthRole'; // ui/authScreen.js remembers it
const DEEP_LINK_ROLES = {
    parent: 'parent', parents: 'parent', family: 'parent', families: 'parent',
    teacher: 'teacher', teachers: 'teacher',
    secretary: 'secretary', office: 'secretary', admin: 'secretary',
};
const DAY_KEY = 'gcq-loading-phone-day';

// ── Timing (ms) ──────────────────────────────────────────────────────
// first: the first load of the day on this device; again: later loads.
//   arrive     the scene has settled; the earliest the Welcome can show
//   signedOut  the earliest exit with no Welcome (the sign-in screen next)
//   welcome    how long the Welcome stays before the scene steps aside
const TIMES = {
    first: { arrive: 650, signedOut: 1100, welcome: 1700 },
    again: { arrive: 450, signedOut: 700, welcome: 1200 },
};
const STILL_WELCOME_MS = 2200;
const EXIT_REVEAL_MS = 260;  // the words are gone, the scene starts fading as Lumi lifts off
const EXIT_GONE_MS = 700;
const LUMI_HOME_MS = 560;    // she has gone up into the header: now Home opens
const STILL_GONE_MS = 650;   // reduced motion: one plain fade (styles/loading.css)
const FONT_WAIT_MS = 700;
const TIP_ROTATE_MS = 6500;
const TIP_FADE_MS = 360;
const SWAP_MS = 180;
const SCHOOL_READ_MS = 1000; // a school name that arrives with the app gets a moment

let _role = '';
let _lang = 'en';
let _times = TIMES.first;
let _shownAt = 0;
let _welcomeAt = 0;
let _step = 0;
let _staged = null;
let _revealAt = 0;
let _timers = [];
let _tipTimer = 0;
let _deck = null;
let _deckRole = null;

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function storage() {
    try { return window.localStorage; } catch { return null; }
}

function read(key) {
    try { return storage()?.getItem(key) || ''; } catch { return ''; }
}

function reducedMotion() {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

function isPreview() {
    return Boolean(document.body?.classList.contains('pv-loading'));
}

function previewParam(name) {
    try { return isPreview() ? new URLSearchParams(location.search).get(name) : null; } catch { return null; }
}

export function wantsPhoneLoading() {
    try { return Boolean(window.matchMedia?.(PHONE_LOADING_QUERY).matches); } catch { return false; }
}

export function isPhoneLoading() {
    return Boolean(document.getElementById('loading-screen')?.classList.contains('gcq-loading-phone'));
}

// ── Who, when, and how much motion ──────────────────────────────────

/** The role this device last signed in with, or the door a link opened. */
function guessRole() {
    try {
        const door = new URLSearchParams(location.search).get('login');
        if (door && DEEP_LINK_ROLES[door.toLowerCase()]) return DEEP_LINK_ROLES[door.toLowerCase()];
    } catch { /* no URL to read */ }
    const remembered = read(LAST_ROLE_KEY);
    return ROLES.includes(remembered) ? remembered : '';
}

/** guessRole, or in the dev preview (loading-preview.html) ?guess= or ?role=. */
export function startingRole() {
    const forced = previewParam('guess') ?? previewParam('role');
    if (forced !== null) return ROLES.includes(forced) ? forced : '';
    return guessRole();
}

/** Families read the portal in English or Greek; the loading screen follows. */
export function familyLang() {
    // The family's own choice, else the phone's language (utils/familyLang.js); "both" shows Greek here.
    const forced = previewParam('lang');
    if (forced) return forced === 'en' ? 'en' : 'el';
    return getFamilyLang() === 'en' ? 'en' : 'el';
}

function dayPartNow() {
    // Dev preview ?sky= overrides keep headline wording harmonious with the preview sky;
    // in production previewParam() always returns null so real clock hour is untouched.
    const forcedSky = previewParam('sky');
    if (forcedSky === 'day' || forcedSky === 'dawn') return 'morning';
    if (forcedSky === 'golden') return 'afternoon';
    if (forcedSky === 'twilight') return 'evening';
    if (forcedSky === 'night') return 'night';
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 21) return 'evening';
    return 'night';
}

/**
 * still: reduced motion. lite: weak Androids and data savers, the scene
 * without its idle motion. rich: everything else (iPhones included).
 */
function motionTier() {
    if (reducedMotion()) return 'still';
    if (previewParam('low') === '1') return 'lite';
    try {
        const nav = navigator;
        if (nav.connection?.saveData) return 'lite';
        const ua = nav.userAgent || '';
        const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
        if (apple) return 'rich';
        const memory = Number(nav.deviceMemory) || 0;
        const cores = Number(nav.hardwareConcurrency) || 0;
        if ((memory && memory <= 3) || (cores && cores <= 4)) return 'lite';
    } catch { /* unknown hardware: the full scene */ }
    return 'rich';
}

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// ── Words ────────────────────────────────────────────────────────────

const TEACHER_LINES = {
    morning: 'A bright new day of quests',
    afternoon: 'Your adventure continues',
    evening: 'The evening quest awaits',
    night: 'The stars are out for you',
};

// Each role: the line while loading, the line for the Welcome, the small line
// under it, and what each progress step is doing (the last one: all ready).
const COPY = {
    teacher: {
        title: (part) => TEACHER_LINES[part] || TEACHER_LINES.afternoon,
        welcome: (part) => TEACHER_LINES[part] || TEACHER_LINES.afternoon,
        sub: 'Lumi is lighting up your classroom',
        steps: ['Opening the gate…', 'Gathering your classes…', 'Setting out today’s quests…', 'Your quest is ready'],
        eyebrow: 'Welcome to',
    },
    parent: {
        en: {
            title: () => 'Your hero’s story awaits',
            welcome: () => 'Your hero’s story awaits',
            sub: 'Stars, homework and news from school',
            steps: ['Opening the gate…', 'Finding your hero…', 'Gathering this month’s stars…', 'All ready'],
            eyebrow: 'Welcome to',
        },
        el: {
            title: () => 'Η ιστορία του ήρωά σας συνεχίζεται',
            welcome: () => 'Η ιστορία του ήρωά σας συνεχίζεται',
            sub: 'Αστέρια, εργασίες και νέα από το σχολείο',
            steps: ['Ανοίγει η πύλη…', 'Βρίσκουμε τον ήρωά σας…', 'Μαζεύουμε τα αστέρια του μήνα…', 'Όλα έτοιμα'],
            eyebrow: 'Καλώς ήρθατε',
        },
    },
    secretary: {
        title: () => 'Opening the School Office',
        welcome: () => 'Your School Office is ready',
        sub: 'Classes, families and records in one place',
        steps: ['Unlocking the office…', 'Pulling the class folders…', 'Setting out the register…', 'The office is open'],
        eyebrow: 'Welcome to',
    },
    '': {
        title: () => 'Where every lesson becomes an adventure',
        welcome: () => 'Welcome, adventurer',
        sub: '',
        steps: ['Opening the gate…', 'Opening the gate…', 'Getting everything ready…', 'Ready'],
        eyebrow: 'Welcome to',
    },
};

function copyFor(role = _role, lang = _lang) {
    const c = COPY[role] || COPY[''];
    return c.en ? (c[lang] || c.en) : c;
}

function tipsFor(role, lang) {
    if (role === 'parent') return { key: `gcq-loading-tip-deck-family-${lang}`, tips: FAMILY_LOADING_TIPS.map((pair) => (lang === 'el' ? pair[1] : pair[0])) };
    if (role === 'secretary') return { key: 'gcq-loading-tip-deck-office', tips: OFFICE_LOADING_TIPS };
    return { key: 'gcq-loading-tip-deck', tips: LOADING_TIPS };
}

// ── Drawing ──────────────────────────────────────────────────────────

// The small badge Lumi wears: a book, a heart, a key.
const BADGES = {
    teacher: '<path d="M4 6.5C6.6 5.4 9.3 5.4 12 7c2.7-1.6 5.4-1.6 8-.5v11c-2.6-1.1-5.3-1.1-8 .5-2.7-1.6-5.4-1.6-8-.5z" fill="currentColor" opacity="0.25"/><path d="M4 6.5C6.6 5.4 9.3 5.4 12 7c2.7-1.6 5.4-1.6 8-.5v11c-2.6-1.1-5.3-1.1-8 .5-2.7-1.6-5.4-1.6-8-.5zM12 7v11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    parent: '<path d="M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4z" fill="currentColor"/>',
    secretary: '<circle cx="8.5" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h8m-3 0v3m-3-3v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

function tipEyebrowFor(role = _role, lang = _lang) {
    return role === 'parent' && lang === 'el' ? 'Γνωρίζατε;' : 'Did you know?';
}

/** The phone loading screen, ready for the first paint. */
export function phoneLoadingHTML() {
    _role = startingRole();
    _lang = _role === 'parent' ? familyLang() : 'en';
    const tier = motionTier();
    const copy = copyFor();
    const part = dayPartNow();
    return `
    <div id="loading-screen" class="gcq-loading-phone pls-${tier} fixed inset-0 z-[1100]"
        data-pls-role="${_role || 'none'}" lang="${_lang}" aria-busy="true">
        ${loadingLandHTML()}
        <div class="pls-head">
            <p class="pls-brand">The Great Class Quest</p>
            <h1 class="pls-title"><span class="pls-swap">${esc(copy.title(part))}</span></h1>
            <p class="pls-sub">${esc(copy.sub)}</p>
        </div>
        <div class="pls-emblem" aria-hidden="true">
            <span class="pls-halo"></span>
            <span class="pls-lumi"><span class="pls-lumi__hop">${lumiSvg('pls-lumi')}</span></span>
            <span class="pls-badge">${_role ? `<svg viewBox="0 0 24 24" focusable="false">${BADGES[_role]}</svg>` : ''}</span>
        </div>
        <div class="pls-lower">
            <div class="pls-welcome" id="loading-greeting">
                <p class="pls-school loading-velvet" id="loading-greeting-school" hidden></p>
                <p class="pls-person loading-parchment" id="loading-greeting-person" hidden></p>
            </div>
            <div class="pls-progress">
                <p class="pls-status loading-slip" role="status"><span class="pls-swap">${esc(copy.steps[0])}</span></p>
            </div>
            <div class="pls-tip loading-parchment">
                <span class="pls-tip__eyebrow" aria-hidden="true">${esc(tipEyebrowFor())}</span>
                <p id="loading-tip" class="pls-tip__text"></p>
            </div>
        </div>
    </div>`;
}

// ── Running the scene ────────────────────────────────────────────────

function screenEl() {
    return document.getElementById('loading-screen');
}

function later(ms, fn) {
    _timers.push(setTimeout(fn, ms));
}

function clearTimers() {
    _timers.forEach(clearTimeout);
    _timers = [];
}

/** Swap a line's words with a quick fade (no fade with reduced motion). */
function swapText(el, text) {
    if (!el || el.textContent === text) return;
    if (reducedMotion()) { el.textContent = text; return; }
    el.classList.add('is-out');
    setTimeout(() => {
        el.textContent = text;
        el.classList.remove('is-out');
    }, SWAP_MS);
}

function paintSteps() {
    const screen = screenEl();
    if (!screen) return;
    swapText(screen.querySelector('.pls-status .pls-swap'), copyFor().steps[Math.min(3, _step)]);
}

function revealWordsWhenFontsReady(screen) {
    let done = false;
    const reveal = () => {
        if (done) return;
        done = true;
        requestAnimationFrame(() => screen.classList.add('pls-ready'));
    };
    setTimeout(reveal, FONT_WAIT_MS);
    try {
        const fonts = document.fonts;
        if (!fonts?.load) { reveal(); return; }
        fonts.load('1em "Fredoka One"').then(reveal, reveal);
    } catch {
        reveal();
    }
}

function stopTips() {
    clearTimeout(_tipTimer);
    clearInterval(_tipTimer);
    _tipTimer = 0;
}

function dealTip() {
    const role = _role;
    if (!_deck || _deckRole !== `${role}:${_lang}`) {
        const { key, tips } = tipsFor(role, _lang);
        _deck = createTipDeck({ tips, storage: storage(), storageKey: key });
        _deckRole = `${role}:${_lang}`;
    }
    return _deck.next();
}

function startTips() {
    const tipEl = document.getElementById('loading-tip');
    if (!tipEl) return;
    stopTips();
    tipEl.textContent = dealTip();
    _tipTimer = setInterval(() => {
        tipEl.classList.add('is-out');
        setTimeout(() => {
            tipEl.textContent = dealTip();
            tipEl.classList.remove('is-out');
        }, TIP_FADE_MS);
    }, TIP_ROTATE_MS);
}

/** Called once after the HTML is in the page, before the first paint. */
export function initPhoneLoading() {
    const screen = screenEl();
    if (!screen) return;
    _shownAt = performance.now();
    _times = read(DAY_KEY) === todayKey() ? TIMES.again : TIMES.first;
    // After an update the valley and Lumi are on screen already (templates/loading.js#openUpdateScene).
    screen.classList.toggle('loading-screen-from-gate', Boolean(updateArrival()?.scene));
    startLoadingLand(screen);
    placeHeavens();
    revealWordsWhenFontsReady(screen);
    startTips();
}

/** 1: sign-in has answered, 2: the account has loaded, 3: ready. */
export function phoneMarkStage(step) {
    const next = Math.min(3, Math.max(_step, step));
    if (next === _step) return;
    _step = next;
    paintSteps();
}

/** The account has loaded: the scene becomes theirs, and the Welcome shows. */
/**
 * A family's account is named "Parent of <child>" (functions/index.js). On the welcome it reads
 * "Οικογένεια <child>" / "Family of <child>", with the child's initial in the badge.
 */
export function familyWelcome(name, lang = familyLang()) {
    const match = /^parent of\s+(.+)$/i.exec(String(name || '').trim());
    if (!match) return null;
    const child = match[1].trim();
    return { name: lang === 'en' ? `Family of ${child}` : `Οικογένεια ${child}`, initial: Array.from(child)[0]?.toUpperCase() || '' };
}

export function phoneStagePersonalization(name, role) {
    const displayName = String(name || '').trim().replace(/\s+/g, ' ');
    const HONORIFICS = /^(mr|mrs|ms|miss|dr|prof|rev|sir|lord|lady|κ)\.?$/i;
    const first = displayName.split(' ').find((p) => !HONORIFICS.test(p)) || '';
    const family = role === 'parent' ? familyWelcome(displayName) : null;
    _staged = family
        ? { name: family.name, role, initial: family.initial }
        : { name: displayName, role: ROLES.includes(role) ? role : '', initial: Array.from(first || displayName)[0]?.toUpperCase() || '' };
    applyRole(_staged.role);
    phoneMarkStage(2);
    const wait = Math.max(0, _times.arrive - (performance.now() - _shownAt));
    later(wait, () => showWelcome({}));
}

/** The signed-in role differs from the guess: repaint the scene for it. */
function applyRole(role) {
    const screen = screenEl();
    if (!screen || role === _role) return;
    _role = role;
    _lang = role === 'parent' ? familyLang() : 'en';
    screen.dataset.plsRole = role || 'none';
    screen.setAttribute('lang', _lang);
    const badge = screen.querySelector('.pls-badge');
    if (badge) badge.innerHTML = role ? `<svg viewBox="0 0 24 24" focusable="false">${BADGES[role]}</svg>` : '';
    const copy = copyFor();
    swapText(screen.querySelector('.pls-title .pls-swap'), copy.title(dayPartNow()));
    const sub = screen.querySelector('.pls-sub');
    if (sub) sub.textContent = copy.sub;
    const tipEyebrow = screen.querySelector('.pls-tip__eyebrow');
    if (tipEyebrow) tipEyebrow.textContent = tipEyebrowFor();
    paintSteps();
}

/** Shows (or fills in) the Welcome. Returns true when the school name is new on screen. */
function showWelcome({ schoolName, dayPart } = {}) {
    const screen = screenEl();
    if (!screen || !_staged) return false;
    const hadSchool = Boolean(_staged.school) && Boolean(_welcomeAt);
    const copy = copyFor();
    if (schoolName !== undefined) _staged.school = String(schoolName || '').trim();
    const school = _staged.school || '';
    const schoolEl = document.getElementById('loading-greeting-school');
    const personEl = document.getElementById('loading-greeting-person');
    if (schoolEl) {
        schoolEl.hidden = !school;
        schoolEl.innerHTML = school ? `<span class="pls-school__eyebrow">${esc(copy.eyebrow)}</span><span class="pls-school__name">${esc(school)}</span>` : '';
    }
    if (personEl) {
        personEl.hidden = !_staged.name;
        personEl.innerHTML = _staged.name ? `<span class="pls-person__crest" aria-hidden="true">${esc(_staged.initial)}</span><span class="pls-person__name">${esc(_staged.name)}</span>` : '';
    }
    if (_welcomeAt) return Boolean(school) && !hadSchool; // already showing: only the school filled in
    _welcomeAt = performance.now();
    swapText(screen.querySelector('.pls-title .pls-swap'), updateArrival() && _role !== 'parent' ? 'New magic has arrived' : copy.welcome(dayPart || dayPartNow()));
    screen.classList.add('pls-welcomed');
    try { storage()?.setItem(DAY_KEY, todayKey()); } catch { /* full scene again next time */ }
    return false;
}

/** Milliseconds until the scene starts fading (0 once it has). */
export function phoneRevealEta() {
    return _revealAt ? Math.max(0, Math.round(_revealAt - performance.now())) : 0;
}

/**
 * The hand-over: the Welcome (filled in with the school), a moment to read it,
 * then Lumi lifts off as the scene fades. Returns the milliseconds until the
 * fade starts, so the next screen can time its entrance.
 */
export function phoneLoadingExit(screen, { schoolName = '', dayPart = '', onHidden } = {}) {
    if (!screen) return 0;
    if (screen.classList.contains('hidden')) {
        screen.classList.add('opacity-0', 'pointer-events-none');
        _revealAt = 0;
        return 0;
    }
    clearTimers();
    const still = reducedMotion();
    const now = performance.now();
    const since = now - _shownAt;
    let exitIn;
    if (_staged) {
        const showIn = Math.max(0, _times.arrive - since);
        // School names arrive with the app: fill the ribbon in now (or with the Welcome).
        let schoolIsNew = false;
        if (showIn) later(showIn, () => showWelcome({ schoolName, dayPart }));
        else schoolIsNew = showWelcome({ schoolName, dayPart });
        const shownAt = _welcomeAt || now + showIn;
        exitIn = Math.max(showIn, shownAt + (still ? STILL_WELCOME_MS : _times.welcome) - now, schoolIsNew ? SCHOOL_READ_MS : 0);
    } else {
        exitIn = still ? 0 : Math.max(0, _times.signedOut - since);
    }
    const revealIn = exitIn + (still ? 0 : EXIT_REVEAL_MS);
    const goneIn = exitIn + (still ? STILL_GONE_MS : EXIT_GONE_MS);
    _revealAt = now + revealIn;
    settleLoadingLand(screen, revealIn + 200);

    later(exitIn, () => {
        _step = 3;
        paintSteps();
        stopTips();
        alignHeavens();
        screen.classList.add('loading-screen-exit');
        // Home opens from its top once Lumi has gone up into the header (ui/homeArrival.js).
        if (!still) {
            wakeHome({ star: { x: window.innerWidth / 2, y: 0 }, lands: LUMI_HOME_MS, lite: motionTier() !== 'rich', header: false });
        }
    });
    later(revealIn, () => screen.classList.add('loading-revealing'));
    later(goneIn, () => {
        screen.classList.add('opacity-0', 'pointer-events-none', 'hidden');
        screen.setAttribute('aria-busy', 'false');
        _revealAt = 0;
        _staged = null;
        try { onHidden?.(); } catch (error) { console.error(error); }
    });
    return revealIn;
}

/**
 * Back on screen after a sign-in from the visible sign-in screen. fromGate: it
 * takes over the valley the gate has just opened on, with Lumi already awake.
 */
export function phoneReopen({ fromGate = false } = {}) {
    const screen = screenEl();
    if (!screen) return;
    clearTimers();
    _revealAt = 0;
    _welcomeAt = 0;
    _staged = null;
    _step = 0;
    _times = read(DAY_KEY) === todayKey() ? TIMES.again : TIMES.first;
    screen.dataset.exiting = '';
    screen.classList.remove('loading-screen-exit', 'loading-revealing', 'pls-welcomed', 'loading-screen-from-gate', 'hidden');
    screen.setAttribute('aria-busy', 'true');
    // The person may have chosen another door at the gate.
    applyRole(startingRole());
    const copy = copyFor();
    const title = screen.querySelector('.pls-title .pls-swap');
    if (title) title.textContent = copy.title(dayPartNow());
    ['loading-greeting-school', 'loading-greeting-person'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) { el.hidden = true; el.innerHTML = ''; }
    });
    _shownAt = performance.now();
    screen.classList.toggle('loading-screen-from-gate', fromGate);
    startLoadingLand(screen);
    placeHeavens();
    phoneMarkStage(1);
    startTips();
    void screen.offsetWidth;
    requestAnimationFrame(() => screen.classList.remove('opacity-0', 'pointer-events-none'));
}
