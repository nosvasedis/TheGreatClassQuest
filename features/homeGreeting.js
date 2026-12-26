// The Home greeting (desktop card and phone hero): who it greets, the line under it, and the
// badges below it (school, teacher, how the class's month is going). The words come from
// features/homeGreetingWords.mjs and follow the live sky: when the weather or the hour changes,
// the line and the hello change in place with a short light sweep, and nothing else redraws.
// Every animation moves only transform and opacity, and reduced motion gets plain swaps.

import * as state from '../state.js';
import * as utils from '../utils.js';
import { DEFAULT_SCHOOL_NAME, getQuestLeagueDefinition } from '../constants.js';
import { escapeHtml } from './roles/shared.js';
import { composeHomeGreeting } from './homeGreetingWords.mjs';
import { nameRibbonHtml } from './homeNotes.mjs';
import { getSkyScene, getLastSkyReading } from './skyWeatherStage.js';
import { homeOpening } from './homeTurn.js';

const INTRO_MS = 2600;
const SHIFT_MS = 1500;

function reducedMotion() {
    return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function selectedClass() {
    const id = state.get('globalSelectedClassId');
    return id ? (state.get('allSchoolClasses') || []).find((c) => c.id === id) || null : null;
}

/** The greeting for what is on screen now: the selected class, or the whole school. */
export function currentHomeGreeting(now = new Date()) {
    const cls = selectedClass();
    return composeHomeGreeting({
        mode: cls ? 'class' : 'general',
        className: cls?.name || '',
        young: !!getQuestLeagueDefinition(cls?.questLevel)?.isYoungLearner,
        part: utils.getCurrentDayPart(now.getTime()).part,
        scene: getSkyScene() || {},
        reading: getLastSkyReading() || {},
        now
    });
}

/** Words as pieces for the entrance; `tail` (the comma, the "!") rides on the last word so it never wraps alone. */
function wordsHtml(text, from, tail = '') {
    const words = String(text).split(/\s+/).filter(Boolean);
    return words.map((w, i) => `<span class="gw-word" style="--i:${from + i}">${escapeHtml(w)}${i === words.length - 1 ? tail : ''}</span>`).join(' ');
}

/** The big line: "Good Morning, Owls!" with each word its own piece for the entrance. */
export function greetingTitleInnerHtml(g) {
    const helloWords = String(g.hello).split(/\s+/).filter(Boolean).length;
    return `<span class="gw-hello">${wordsHtml(g.hello, 0, '<span class="gw-punct">,</span>')}</span> `
        + `<span class="gw-name">${wordsHtml(g.name, helloWords, '<span class="gw-punct gw-bang">!</span>')}</span>`;
}

export function greetingLineInnerHtml(g) {
    return `<span class="greeting-line__icon" aria-hidden="true"><i class="fas ${g.icon}"></i></span><span class="greeting-line__text">${escapeHtml(g.line)}</span>`;
}

/** The light sweep that crosses the card on the entrance and when the sky changes. */
export function greetingGlintHtml() {
    return '<span class="greeting-glint" aria-hidden="true"><span class="greeting-glint__band"></span></span>';
}


/** School and teacher on one ribbon under the greeting. */
export function greetingRibbonHtml() {
    return nameRibbonHtml(state.get('schoolName') || DEFAULT_SCHOOL_NAME, state.get('currentTeacherName') || 'Quest Master', state.get('teacherHero')?.portrait);
}

/** Classes the greeting adds for a while: a Home morph never strips them. */
export const GREETING_SCRIPT_CLASSES = ['is-greeting-await', 'is-greeting-intro', 'is-from-story', 'is-lumi-lit', 'is-sky-shift', 'is-shifting', 'is-pill-arrive'];

/** For a Home morph: a greeting title or line already showing the same words is left alone. */
export function keepGreetingPart(from, to) {
    if (!(from.hasAttribute('data-greeting-title') || from.hasAttribute('data-greeting-line'))) return false;
    return from.dataset.text === to.dataset.text;
}

// ─── Entrance ──────────────────────────────────────────────────────────────

function loadingScreenShowing() {
    const el = document.getElementById('loading-screen');
    return !!el && !el.classList.contains('hidden') && el.dataset.exiting !== 'true';
}

/**
 * Plays the greeting's entrance on a freshly drawn card. On app start it waits for the
 * loading screen to step aside, so the class sees the words arrive.
 */
export function playGreetingIntro(panel) {
    if (!panel || reducedMotion()) return;
    watchReminderArrivals(panel);
    panel.classList.add('is-greeting-await');
    const start = () => {
        if (!panel.isConnected) return;
        // Lumi is still flying to the header: Home opens when she has settled (ui/homeArrival.js).
        if (document.documentElement.classList.contains('is-lumi-on-her-way')) {
            panel.classList.add('is-from-story', 'is-lumi-lit');
            window.addEventListener('gcq:lumi-home', start, { once: true });
            return;
        }
        panel.classList.remove('is-greeting-await');
        panel.classList.add('is-greeting-intro');
        const over = () => panel.classList.remove('is-greeting-intro', 'is-from-story', 'is-lumi-lit');
        // Lumi's light has passed and the page may be redrawn from now on: words that come in then must not enter again.
        if (panel.classList.contains('is-lumi-lit')) window.addEventListener('gcq:home-open', over, { once: true });
        setTimeout(over, INTRO_MS);
    };
    if (!loadingScreenShowing()) {
        requestAnimationFrame(start);
        return;
    }
    const screen = document.getElementById('loading-screen');
    // The loading screen leaves its valley exactly where Home's stands (styles/home_arrival.css).
    panel.classList.add('is-from-story');
    // Wait for Lumi's woosh (not the Welcome before it), and start as the scene begins to melt.
    const observer = new MutationObserver(() => {
        if (screen.classList.contains('hidden') || screen.classList.contains('loading-revealing')) {
            observer.disconnect();
            start();
        }
    });
    observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
    setTimeout(() => { observer.disconnect(); if (panel.classList.contains('is-greeting-await')) start(); }, 12000);
}

const ARRIVE_MS = 1500;
const NOTES = '.hv-note, .campfire-home-pill';
const watchedRows = new WeakSet();

/**
 * The top row's badges swing in with the greeting; one that turns up later (the Ceremony once
 * its stars are checked, the Raid, the Campfire, a new Quest Event on a live refresh) swings in
 * on its own, so the class notices it.
 */
function watchReminderArrivals(panel) {
    const row = panel.querySelector('.greeting-top-row__reminders');
    if (!row || watchedRows.has(row) || typeof MutationObserver === 'undefined') return;
    watchedRows.add(row);
    const observer = new MutationObserver((records) => {
        if (!row.isConnected) { observer.disconnect(); return; }
        if (panel.classList.contains('is-greeting-await') || panel.classList.contains('is-greeting-intro')) return;
        records.forEach((record) => record.addedNodes.forEach((node) => {
            if (node.nodeType !== 1) return;
            const pills = node.matches(NOTES) ? [node] : [...node.querySelectorAll(NOTES)];
            pills.forEach((pill) => {
                // The Campfire's badge has its own ignite when it is lit.
                if (pill.classList.contains('is-igniting')) return;
                pill.classList.add('is-pill-arrive');
                setTimeout(() => pill.classList.remove('is-pill-arrive'), ARRIVE_MS);
            });
        }));
    });
    observer.observe(row, { childList: true, subtree: true });
}

// ─── Following the sky ─────────────────────────────────────────────────────

function swapLine(lineEl, g, animate) {
    lineEl.dataset.text = g.line;
    if (!animate) {
        lineEl.innerHTML = greetingLineInnerHtml(g);
        return;
    }
    lineEl.querySelectorAll('.greeting-line__swap').forEach((n) => n.remove());
    const old = document.createElement('span');
    old.className = 'greeting-line__swap greeting-line__swap--out';
    old.setAttribute('aria-hidden', 'true');
    old.innerHTML = lineEl.innerHTML;
    lineEl.innerHTML = greetingLineInnerHtml(g);
    lineEl.classList.remove('is-shifting');
    void lineEl.offsetWidth;
    lineEl.classList.add('is-shifting');
    lineEl.appendChild(old);
    setTimeout(() => { old.remove(); lineEl.classList.remove('is-shifting'); }, SHIFT_MS);
}

let waitsForLight = false;

/** Brings every greeting on screen up to date; animates only what really changed. `sheen`: a light goes over the scene too. */
export function refreshGreetingsInPlace({ animate = true, sheen = true } = {}) {
    // The first live weather often lands while Lumi opens Home (ui/homeArrival.js). Not lit yet: the words change
    // unseen. Being lit: they wait, or they would go out and write themselves a second time.
    const opening = homeOpening();
    if (opening === 'light') {
        if (!waitsForLight) window.addEventListener('gcq:home-open', () => { waitsForLight = false; refreshGreetingsInPlace({ sheen: false }); }, { once: true });
        waitsForLight = true;
        return;
    }
    if (opening === 'dark') animate = false;
    const panels = document.querySelectorAll('.greeting-panel[data-greeting-key]');
    if (!panels.length) return;
    const g = currentHomeGreeting();
    const motion = animate && !reducedMotion();
    panels.forEach((panel) => {
        if (panel.dataset.greetingKey === g.key) return;
        const title = panel.querySelector('[data-greeting-title]');
        const line = panel.querySelector('[data-greeting-line]');
        const titleChanged = title && title.dataset.text !== `${g.hello}|${g.name}`;
        panel.dataset.greetingKey = g.key;
        if (title && titleChanged) {
            title.innerHTML = greetingTitleInnerHtml(g);
            title.dataset.text = `${g.hello}|${g.name}`;
            if (motion) {
                title.classList.remove('is-shifting');
                void title.offsetWidth;
                title.classList.add('is-shifting');
                setTimeout(() => title.classList.remove('is-shifting'), SHIFT_MS);
            }
        }
        if (line) swapLine(line, g, motion);
        if (motion && sheen) {
            panel.classList.remove('is-sky-shift');
            void panel.offsetWidth;
            panel.classList.add('is-sky-shift');
            setTimeout(() => panel.classList.remove('is-sky-shift'), SHIFT_MS);
        }
    });
}

let following = false;
/** Once per session: the greeting follows the live sky (weather melts, the hour turning). */
export function followSkyWithGreeting() {
    if (following || typeof window === 'undefined') return;
    following = true;
    window.addEventListener('gcq:sky-scene', () => refreshGreetingsInPlace());
}
