// ui/modals/quietDragon.js — The Quiet Dragon: a noise meter for the projector.
// A dragon sleeps on its hoard while the class works. The laptop microphone measures only how loud
// the room is (a few readings a second; nothing is recorded, kept or sent). The dragon stirs as the
// room gets louder and wakes if the noise adds up. Waking is final: the quiet time ends there with
// no gift, and the teacher can try again. When the class gives it the calm minutes the teacher asked
// for, it leaves the gift the teacher chose, and the session counts as a completed class bounty.
// Nothing is ever taken away.
// Opened from the projector remote (Projector Mode) or the optional header button.
//
// The stage, in order: the board (three choices and one button) → the dragon learns the room (3 s)
// → the watch (time left, eight gems, one noise bar, one line of words) → the gift, or the woke card.
// Keys: Space teacher speaking, ↑/↓ deeper/lighter sleep, F full screen, Esc end. No sounds play
// while the microphone listens, so the dragon never hears itself.
//
// Kept smooth by: transforms and opacity only (nothing on the stage repaints while it idles), a
// camera flown by the graphics card (ui/quietDragonCave.js), breathing whose speed changes without
// restarting (setBreath), and the app underneath resting (html.is-dragon-out).
// Class names start with qdr- : the calendar's day book (styles/day_book.css) owns qdr-, and sharing
// it once squashed the dragon's head and this whole screen. tests/quiet-dragon-scene.test.mjs guards it.
// Rules: features/quietDragonCore.mjs · Screens: ui/modals/quietDragonView.mjs · Art: ui/quietDragonArt.js
// Gift: db/actions/quietDragon.js
import { quietly } from '../../utils/runtimeMetrics.js';
import '../../styles/quiet_dragon.css';
import '../../styles/quiet_dragon_lair.css';
import { quietDragonSound, warmQuietDragonSounds } from '../../features/quietDragonSounds.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { quietDragonHtml } from '../quietDragonArt.js';
import { firstPicturesReady, allPicturesReady, picturesWhole, releasePictures } from '../quietDragonPictures.js';
import { portalAvailable, pointOf, openGate, closeGate, frames } from '../quietDragonPortal.js';
import { lairBackHtml, lairFrontHtml, journeyHtml, flyCamera, CAVE_Z_END, easeInCamera } from '../quietDragonCave.js';
import {
    DEFAULT_MINUTES, CALIBRATE_SECONDS, HOARD_PIECES, CLASS_TREATS,
    levelByKey, clampMinutes, rmsDb, calibrateFloor, tuneBy, createDragonEars, countsAsCalm, hoardPiecesFor,
    formatClock, normalizeGift, giftIsReady, createMoodHold
} from '../../features/quietDragonCore.mjs';
import {
    FIRST_STEPS, setupHtml, titleHtml, watchHtml, dockHtml, calibrateHtml, endHtml, wokeHtml, giftHtml,
    giftStatusHtml, giftActionsHtml, finaleHtml, rollStep, clockHtml
} from './quietDragonView.mjs';
// The gift's save code is part of the stage itself (loaded when the stage opens), never fetched
// at the end of a session: a deploy during a 15-minute quiet time used to leave the tab asking for
// a file that no longer existed, and the Gold was never saved.
import { payQuietDragonGift } from '../../db/actions/quietDragon.js';
import { keepPendingGift, dropPendingGift, isChunkLoadError } from '../../features/quietDragonPending.js';
import * as state from '../../state.js';
import { popAway, popIn, isPoppingAway } from '../windowMotion.js';
import { myClasses, classById, classRoster, selectedToolClassId, followSelectedClass, reducedMotion, enterFullscreen, leaveFullscreen } from './classTools.js';

const STAGE_ID = 'quiet-dragon-stage';
const PREF_KEY = 'gcq.quietDragon.prefs';
const TICK_MS = 150;
const CAL_R = 30;
const CAL_LENGTH = 2 * Math.PI * CAL_R;
const DEFAULT_PRIZE = { key: 'gold', amount: 2 };
const METER_MAX = 1.5; // the hush meter shows loudness up to 1.5× the limit
const FINALE_SECONDS = 10; // the last calm seconds become a full-screen countdown
const FINALE_R = 92;
const FINALE_LENGTH = 2 * Math.PI * FINALE_R;
const FINALE_FLASH_MS = 750; // the gift card appears as the countdown's light peaks
const ROLL_START = 1.5; // seconds into the gift when the first hero's share lands (matches the CSS)

const MOOD_TEXT = {
    asleep: 'Fast asleep…',
    stirring: 'It stirs… softer, please',
    peeking: 'One eye is open. Shhh!',
    awake: 'The dragon is awake!',
    gift: 'What a calm class!'
};
const HELD_TEXT = 'Your teacher is speaking. The clock waits.';

// How fast the sleeping dragon breathes and flicks its tail in each mood (1 = deep sleep).
const BREATH = { asleep: [1, 1], stirring: [1.6, 4.5], peeking: [2, 7] };

let stage = null;   // the overlay element
let run = null;     // the live session (null while setting up)
let ui = null;      // setup choices
let unfollow = null;
let wordsTimer = null;
let controlsTimer = null;

// ─── Preferences (per device) ────────────────────────────────────────────────

function readPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch { return {}; }
}

function savePrefs() {
    try {
        localStorage.setItem(PREF_KEY, JSON.stringify({ level: ui.level, minutes: ui.minutes, gift: ui.gift, customTreat: ui.customTreat }));
    } catch { /* private window: fine */ }
}

const $ = (sel) => stage?.querySelector(sel);

// ─── Open / close ─────────────────────────────────────────────────────────────

/** Opens the Quiet Dragon. `from` is 'wallpaper' or 'header' (only changes the wording of the way out). */
export function openQuietDragon({ from = 'header', lite: forceLite = null, origin = null, journey: wantJourney = true, gate: wantGate = true } = {}) {
    if (stage) return;
    const prefs = readPrefs();
    ui = {
        from,
        classId: selectedToolClassId() || (myClasses().length === 1 ? myClasses()[0].id : null),
        level: levelByKey(prefs.level).key,
        minutes: clampMinutes(prefs.minutes || DEFAULT_MINUTES),
        gift: normalizeGift(prefs.gift || { hoard: DEFAULT_PRIZE, treat: '' }),
        customTreat: String(prefs.customTreat || ''),
        error: '',
        // The first visit walks through the questions; later the board shows last time's answers.
        first: !prefs.level,
        page: 'board'
    };
    if (ui.first) ui.page = FIRST_STEPS[0];
    if (!ui.classId) ui.page = 'class';
    const lite = forceLite ?? (detectLowPowerTier() || reducedMotion());
    stage = document.createElement('div');
    stage.id = STAGE_ID;
    stage.className = `qdr-stage${lite ? ' qdr-stage--lite' : ''}${reducedMotion() ? ' qdr-stage--still' : ''}`;
    stage.dataset.phase = 'setup';
    stage.dataset.mood = 'asleep';
    stage.setAttribute('role', 'dialog');
    stage.setAttribute('aria-modal', 'true');
    stage.setAttribute('aria-label', 'The Quiet Dragon');
    const journey = wantJourney && !reducedMotion();
    stage.dataset.journey = journey ? 'on' : 'done';
    stage.innerHTML = sceneHtml(lite, journey);
    // The moon gate (ui/quietDragonPortal.js) opens out of the button that called it, the lair is
    // shown underneath once it covers the screen, and it dissolves into the cave mouth as the
    // camera starts its journey. Reduced motion: a quick fade.
    const gate = wantGate && portalAvailable() && !reducedMotion();
    const seq = ++openSeq;
    if (gate) stage.classList.add('qdr-stage--portal', 'qdr-stage--waiting');
    document.body.appendChild(stage);
    // The camera waits at the tunnel's first view, so the lair never flashes before the journey.
    if (journey) {
        camera = flyCamera(stage, { duration: lite ? 2000 : 4200, story: true, paused: true });
        camera.done.then(() => { if (seq === openSeq) arrive(); });
    }
    const reveal = () => {
        if (!stage || seq !== openSeq) return;
        document.body.classList.add('qdr-open');
        restApp(true);
        stage.classList.remove('qdr-stage--waiting');
        stage.classList.add('is-in');
    };
    const begin = () => {
        if (!stage || seq !== openSeq) return;
        if (camera) camera.play();
        else arrive();
    };
    // The sounds are built and the first pictures decoded before anything moves (doing either
    // mid-animation dropped frames). Neither is waited for long: a slow line opens all the same.
    const warmed = Promise.all([
        Promise.race([warmQuietDragonSounds().catch(() => {}), new Promise((r) => setTimeout(r, 320))]),
        firstPicturesReady(1500)
    ]);
    // The other poses follow. Until they are here, all of them whole, the sleeping dragon only opens its eye.
    const el = stage;
    warmed.then(allPicturesReady)
        .then(() => picturesWhole(el.querySelectorAll('.qdr-pose--awake .qdr-pic, .qdr-pose--pleased .qdr-pic')))
        .then((whole) => { if (whole) el.classList.add('has-poses'); });
    if (gate) {
        const at = pointOf(origin) || { x: window.innerWidth / 2, y: window.innerHeight * 0.62, size: 30 };
        warmed.then(() => (stage && seq === openSeq ? openGate(at, { lite, cover: reveal, sound: () => quietDragonSound('open') }) : false))
            .then((ok) => { if (ok) begin(); });
    } else {
        warmed.then(() => frames(2)).then(() => {
            reveal();
            quietDragonSound('open');
            begin();
        });
    }

    stage.addEventListener('click', onClick);
    stage.addEventListener('input', onInput);
    stage.addEventListener('pointermove', wakeControls, { passive: true });
    stage.addEventListener('change', onChange);
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('fullscreenchange', syncFullscreen);
    unfollow = followSelectedClass((classId) => {
        if (stage?.dataset.phase !== 'setup' || !classId || classId === ui.classId) return;
        ui.classId = classId;
        if (ui.page === 'class') turnPage(nextPage('class')); else renderPanel();
    });
    renderPanel();
    setHoard(0);
}

let camera = null;
let openSeq = 0;

/** The camera has reached the lair: the cinema bars lift and the lullaby card slides in. */
function arrive() {
    if (!stage || stage.classList.contains('is-out')) return;
    camera?.cancel();
    camera = null;
    stage.dataset.journey = 'done';
    stage.classList.add('is-arrived');
    const el = stage;
    el.querySelector('.qdr-arches')?.remove();
    setTimeout(() => el.querySelectorAll('.qdr-bars, .qdr-story').forEach((n) => n.remove()), 1200);
}

/** While the dragon has the screen, the app underneath is not drawn and its animations wait. */
function restApp(on) { document.documentElement.classList.toggle('is-dragon-out', on); }

function closeQuietDragon() {
    if (!stage) return;
    openSeq += 1;
    // Back into the button if it is still on screen.
    const btn = ui?.from === 'header' ? document.getElementById('quiet-dragon-btn') : null;
    const neverShown = stage.classList.contains('qdr-stage--waiting');
    camera?.cancel();
    camera = null;
    const gate = stage.classList.contains('qdr-stage--portal');
    // The camera pulls back out of the lair as the gate gathers (not on weak or still screens).
    const pullBack = !neverShown && !stage.classList.contains('qdr-stage--lite') && !stage.classList.contains('qdr-stage--still');
    if (pullBack) {
        stage.classList.add('is-leaving-lair');
        flyCamera(stage, { from: CAVE_Z_END, to: CAVE_Z_END - 2.2, duration: 1100, ease: easeInCamera });
    }
    const wasListening = Boolean(run?.timer);
    stopListening();
    if (!wasListening) quietDragonSound('close');
    unfollow?.();
    unfollow = null;
    clearTimeout(wordsTimer);
    clearTimeout(controlsTimer);
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', syncFullscreen);
    if (document.fullscreenElement === stage) leaveFullscreen();
    const el = stage;
    const lite = el.classList.contains('qdr-stage--lite');
    stage = null;
    run = null;
    el.classList.add('is-out');
    el.classList.remove('is-in');
    const putAway = () => {
        el.remove();
        if (!stage) releasePictures();
        if (!stage) { document.body.classList.remove('qdr-open'); restApp(false); }
    };
    if (gate) {
        const home = pointOf(btn) || { x: window.innerWidth / 2, y: window.innerHeight * 0.62, size: 30 };
        closeGate(home, { lite, covered: putAway, delay: pullBack ? 240 : 0, instant: neverShown, button: btn });
        return;
    }
    // Reduced motion: the stage fades (the page shows again only once it has gone).
    setTimeout(putAway, 260);
}

// ─── Markup ───────────────────────────────────────────────────────────────────

function starsHtml(lite) {
    // Fixed positions (no randomness on every open) so the sky is the same each lesson.
    const count = lite ? 22 : 54;
    let html = '';
    for (let i = 0; i < count; i++) {
        const x = (i * 61.8 + 7) % 100;
        const y = ((i * 37.3) % 58) + 2;
        const size = 1 + ((i * 7) % 3);
        const twinkle = !lite && i % 4 === 0 ? ' qdr-star--twinkle' : '';
        html += `<i class="qdr-star${twinkle}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${size}px;--d:${(i % 5) * 0.9}s"></i>`;
    }
    return html;
}

function burstHtml(lite) {
    const n = lite ? 8 : 18;
    let html = '';
    for (let i = 0; i < n; i++) {
        const spread = (i / (n - 1)) * 2 - 1;               // -1 … 1, left to right
        const x = (spread * 34 + ((i * 13) % 7) - 3).toFixed(1);
        const y = (-(30 + ((i * 17) % 26))).toFixed(1);
        const spin = ((i * 97) % 720) - 360;
        html += `<i style="--x:${x}vw;--y:${y}vh;--r:${spin}deg;--d:${(i % 6) * 0.07}s" class="${i % 5 === 0 ? 'is-gem' : ''}"></i>`;
    }
    return html;
}

function sceneHtml(lite, journey) {
    return `
    <div class="qdr-world">
        ${lairBackHtml(`<i class="qdr-moon"></i><div class="qdr-stars">${starsHtml(lite)}</div>${lite ? '' : '<i class="qdr-shooting"></i>'}`)}
        <div class="qdr-glow" aria-hidden="true"></div>
        <div class="qdr-rays" aria-hidden="true"></div>
        ${lite ? '' : `<div class="qdr-embers" aria-hidden="true">${'<i></i>'.repeat(12)}</div>`}
        ${lite ? '' : '<div class="qdr-motes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'}
        <div class="qdr-scene">
            ${quietDragonHtml()}
            <div class="qdr-breath-gold" aria-hidden="true">${'<i></i>'.repeat(lite ? 0 : 14)}</div>
            <div class="qdr-burst" aria-hidden="true">${burstHtml(lite)}</div>
            <div class="qdr-shock" aria-hidden="true"><i></i><i></i></div>
        </div>
        ${lite ? '' : `<div class="qdr-lull" aria-hidden="true">${'<i></i>'.repeat(16)}</div>`}
        ${lairFrontHtml()}
        <div class="qdr-dim" aria-hidden="true"></div>
    </div>
    <div class="qdr-alarm" aria-hidden="true"></div>
    <div class="qdr-flash" aria-hidden="true"></div>
    ${journey ? journeyHtml(lite) : ''}
    ${finaleHtml({ seconds: FINALE_SECONDS, radius: FINALE_R, length: FINALE_LENGTH })}

    ${titleHtml()}
    ${watchHtml()}
    <p class="qdr-loud" aria-live="assertive"><strong>Too loud!</strong></p>
    ${dockHtml()}
    <button type="button" class="gcq-close qdr-close" data-qd="close" aria-label="Close" title="Close (Esc)"><i class="fas fa-xmark" aria-hidden="true"></i></button>
    <div class="qdr-panel-wrap"><section class="qdr-panel" data-qd-panel></section></div>`;
}

/** Puts a card on the stage. `turn`: 'next' or 'back' lets a new page of the board slide in. */
function setPanel(html, turn = '') {
    const panel = $('[data-qd-panel]');
    if (!panel) return;
    panel.innerHTML = html;
    const page = panel.firstElementChild;
    if (page && turn) page.classList.add(`is-turn-${turn}`);
    drawLogos(panel);
}

/** Class emojis become the app's own drawn icons (a lazy file) as soon as they are here. */
async function drawLogos(root) {
    const spots = root.querySelectorAll('[data-qd-logo]');
    if (!spots.length) return;
    try {
        const { classIconSvg } = await import('../classIcons/index.mjs');
        spots.forEach((el) => { const svg = classIconSvg(el.dataset.qdLogo); if (svg) el.innerHTML = svg; });
    } catch { /* the emoji stays */ }
}

function renderPanel(turn = '') {
    if (stage?.dataset.phase !== 'setup') return;
    const cls = classById(ui.classId);
    const classes = myClasses();
    setPanel(setupHtml({
        ...ui,
        cls,
        classes,
        classCount: classes.length,
        here: cls ? classRoster(cls.id).filter((h) => !h.away).length : 0,
        ready: Boolean(cls) && giftIsReady(ui.gift)
    }), turn);
}

/** Turns the board to a question, or back to the three choices. */
function turnPage(page, turn = 'next') {
    ui.page = page;
    ui.error = '';
    if (page === 'board') ui.first = false;
    renderPanel(turn);
    const panel = $('[data-qd-panel]');
    (panel?.querySelector('.is-on:is(button)') || panel?.querySelector(page === 'board' ? '[data-qd="start"]' : '.qdr-page button:not(.qdr-round--back)'))?.focus({ preventScroll: true });
}

/** Where an answer leads: the next question on the first visit, otherwise back to the board. */
function nextPage(from) {
    if (!ui.first) return 'board';
    if (from === 'class') return FIRST_STEPS[0];
    return FIRST_STEPS[FIRST_STEPS.indexOf(from === 'treat' ? 'gift' : from) + 1] || 'board';
}

function pageBack() {
    if (ui.page === 'treat') return turnPage('gift', 'back');
    const at = FIRST_STEPS.indexOf(ui.page);
    return turnPage(ui.first && at > 0 ? FIRST_STEPS[at - 1] : 'board', 'back');
}

/** An answer: remember it, then turn the page. */
function answer(change) {
    const from = ui.page;
    Object.assign(ui, change);
    savePrefs();
    turnPage(nextPage(from), ui.first ? 'next' : 'back');
}

function setHoard(progress, { celebrate = false } = {}) {
    const pieces = hoardPiecesFor(progress);
    stage?.querySelectorAll('[data-hoard]').forEach((g) => {
        const n = Number(g.dataset.hoard);
        const was = g.classList.contains('is-shown');
        g.classList.toggle('is-shown', n <= pieces);
        if (celebrate && !was && n <= pieces) {
            g.classList.remove('is-new');
            void g.getBoundingClientRect();
            g.classList.add('is-new');
        }
    });
    // The lair warms from moonlight to gold as the calm minutes add up.
    stage?.style.setProperty('--qdr-rich', (pieces / HOARD_PIECES).toFixed(3));
    stage?.querySelectorAll('[data-pip]').forEach((p) => p.classList.toggle('is-lit', Number(p.dataset.pip) <= pieces));
}

/** One line of words under the noise bar: news for a moment, then the dragon's mood again. */
function say(text, ms = 2600) {
    const el = $('[data-qd-mood]');
    if (!el || run?.held) return;
    clearTimeout(wordsTimer);
    el.textContent = text;
    wordsTimer = setTimeout(sayMood, ms);
}

function sayMood() {
    clearTimeout(wordsTimer);
    const el = $('[data-qd-mood]');
    const text = run?.held ? HELD_TEXT : (MOOD_TEXT[stage?.dataset.mood] || '');
    if (el && el.textContent !== text) el.textContent = text;
}

/** Changes how fast it breathes without starting the breath again, so nothing ever jumps. */
function setBreath(mood) {
    const [breath, tail] = BREATH[mood] || BREATH.asleep;
    stage?.querySelectorAll('.qdr-pose--sleep .qdr-pic, .qdr-pose--sleep .qdr-head').forEach((el) => {
        const rate = el.classList.contains('qdr-tailtip') ? tail : breath;
        el.getAnimations?.().forEach((a) => { if (a.animationName) a.updatePlaybackRate(rate); });
    });
}

function setMood(mood) {
    if (!stage || stage.dataset.mood === mood) return;
    stage.dataset.mood = mood;
    setBreath(mood);
    sayMood();
}

const lastText = new WeakMap();
/** The clock: only the digits that changed are touched. */
function setClock(text) {
    const box = $('[data-qd-left]');
    if (!box || lastText.get(box) === text) return;
    lastText.set(box, text);
    const chars = [...text];
    if (box.children.length !== chars.length) box.innerHTML = clockHtml(text);
    else chars.forEach((ch, i) => { if (box.children[i].textContent !== ch) box.children[i].textContent = ch; });
}

function setRoad(p) {
    const road = $('[data-qd-road]');
    if (road) road.style.transform = `scaleX(${Math.max(0, Math.min(1, p)).toFixed(4)})`;
}

/** The noise bar: the light slides with the room, the eyelid lifts as the noise adds up. */
function setNoise(ratio, waking) {
    const x = Math.min(1, ratio / METER_MAX);
    const rail = $('[data-qd-rail]');
    if (rail) rail.style.transform = `translateX(${(x * 100).toFixed(1)}%)`;
    const lid = $('.qdr-noise [data-qd-lid]');
    if (lid) lid.style.transform = `translateY(${(-100 * waking).toFixed(1)}%)`;
    const zone = x >= 1 / METER_MAX ? 'loud' : x >= 0.6 / METER_MAX ? 'stir' : 'calm';
    if (stage.dataset.zone !== zone) stage.dataset.zone = zone;
    return x;
}

function paintDepth() {
    const tuneSteps = Math.round((run?.tune || 0) / 2); // -3 … 3
    stage?.querySelectorAll('[data-qd-depth] i').forEach((dot, i) => {
        const pos = i - 3;
        dot.classList.toggle('is-on', pos === tuneSteps);
        dot.classList.toggle('is-mid', pos === 0);
    });
}

// ─── Events ───────────────────────────────────────────────────────────────────

function onClick(e) {
    if (stage?.dataset.journey === 'on') { camera?.skip(); return; }
    const t = e.target.closest('button');
    if (!t || !stage) return;
    if (stage.dataset.phase === 'setup') {
        const d = t.dataset;
        if (d.qdPage) { turnPage(d.qdPage); return; }
        if (d.qdClassPick) { answer({ classId: d.qdClassPick }); return; }
        if (d.qdLevel) { answer({ level: d.qdLevel }); return; }
        if (d.qdMinutes) { answer({ minutes: clampMinutes(d.qdMinutes) }); return; }
        if (d.qdHoard) { answer({ gift: normalizeGift({ hoard: { key: d.qdHoard, amount: Number(d.qdAmount) }, treat: ui.gift.treat }) }); return; }
        if ('qdTreat' in d) {
            // Without a treat there must be a prize, so "No treat" brings the Gold back if it was off.
            const hoard = !d.qdTreat && ui.gift.hoard.key === 'none' ? DEFAULT_PRIZE : ui.gift.hoard;
            answer({ gift: normalizeGift({ hoard, treat: d.qdTreat }) });
            return;
        }
    }
    if (!t.closest('.qdr-dock')) showMore(false);

    switch (t.dataset.qd) {
        case 'close': closeQuietDragon(); break;
        case 'start': startSession(); break;
        case 'minus': setMinutes(ui.minutes - 1); break;
        case 'plus': setMinutes(ui.minutes + 1); break;
        case 'page-back': pageBack(); break;
        case 'page-done': answer({}); break;
        case 'more': showMore(); break;
        case 'hold': toggleHold(); break;
        case 'tune-down': tune(-1); break;
        case 'tune-up': tune(1); break;
        case 'fullscreen': toggleFullscreen(); break;
        case 'end': askEnd(); break;
        case 'resume': resume(); break;
        case 'gift-now': finish(); break;
        case 'again': tryAgain(); break;
        case 'retry-pay': payGift(); break;
        case 'refresh-pay': window.location.reload(); break;
        default: break;
    }
}

/** Minus and plus: only the number changes, the page stays put. */
function setMinutes(value) {
    ui.minutes = clampMinutes(value);
    savePrefs();
    const n = $('[data-qd-minutes-value]');
    if (n) n.textContent = String(ui.minutes);
    const word = $('[data-qd-minutes-word]');
    if (word) word.textContent = ui.minutes === 1 ? 'minute' : 'minutes';
    stage.querySelectorAll('[data-qd-minutes]').forEach((b) => {
        const on = Number(b.dataset.qdMinutes) === ui.minutes;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
    });
    const less = $('[data-qd="minus"]');
    if (less) less.disabled = ui.minutes <= 1;
    const more = $('[data-qd="plus"]');
    if (more) more.disabled = ui.minutes >= 60;
}

const moreIsOpen = (box) => !!box && !box.hidden && !isPoppingAway(box);

function showMore(on = !moreIsOpen($('[data-qd-more]'))) {
    const box = $('[data-qd-more]');
    if (!box || moreIsOpen(box) === !!on) return;
    if (on) { box.hidden = false; popIn(box, { near: true }); } else popAway(box, { then: () => { box.hidden = true; } });
    $('[data-qd="more"]')?.setAttribute('aria-expanded', String(on));
}

function onInput(e) {
    if (stage?.dataset.phase !== 'setup' || !e.target.matches('[data-qd-treat-input]')) return;
    ui.customTreat = e.target.value;
    ui.gift = normalizeGift({ ...ui.gift, treat: e.target.value });
    savePrefs();
    stage.querySelectorAll('.qdr-treat[data-qd-treat]').forEach((b) => b.classList.toggle('is-on', b.dataset.qdTreat === ui.gift.treat));
    e.target.closest('.qdr-treat')?.classList.toggle('is-on', Boolean(ui.gift.treat) && !CLASS_TREATS.includes(ui.gift.treat));
}

function onChange(e) {
    if (stage?.dataset.phase !== 'setup' || !e.target.matches('[data-qd-only]')) return;
    ui.gift = normalizeGift({ hoard: e.target.checked ? { key: 'none' } : DEFAULT_PRIZE, treat: ui.gift.treat });
    savePrefs();
}

function onKey(e) {
    if (!stage) return;
    const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const more = stage.querySelector('.qdr-more');
        if (stage.dataset.phase === 'listening' && more && !more.hidden) showMore(false);
        else if (stage.dataset.phase === 'listening' || stage.dataset.phase === 'calibrating') askEnd();
        else if (stage.dataset.phase === 'ending') resume();
        else if (stage.dataset.phase === 'setup' && stage.dataset.journey !== 'on' && ui.page !== 'board' && !(ui.first && ui.page === FIRST_STEPS[0]) && ui.classId) pageBack();
        else closeQuietDragon();
        return;
    }
    if (typing && e.target.type !== 'checkbox') {
        if (e.key === 'Enter' && e.target.matches('[data-qd-treat-input]')) answer({});
        e.stopImmediatePropagation();
        return;
    }
    if (stage.dataset.journey === 'on') { e.preventDefault(); e.stopImmediatePropagation(); camera?.skip(); return; }
    const listening = stage.dataset.phase === 'listening';
    if (e.key === ' ' && listening) {
        e.preventDefault();
        if (e.target?.closest?.('button')) e.target.blur();
        toggleHold();
    } else if (listening && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        tune(e.key === 'ArrowUp' ? 1 : -1);
    } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && stage.dataset.phase !== 'setup') {
        e.preventDefault();
        toggleFullscreen();
    } else if (e.key === 'Enter' && stage.dataset.phase === 'setup' && ui.page === 'board' && !e.target?.closest?.('button')) {
        e.preventDefault();
        startSession();
    }
    // The projector's own keys (cards, full screen) stay quiet while the dragon is up.
    e.stopImmediatePropagation();
    wakeControls();
}

function wakeControls() {
    if (!stage) return;
    if (!stage.classList.contains('qdr-awake-ui')) stage.classList.add('qdr-awake-ui');
    clearTimeout(controlsTimer);
    controlsTimer = setTimeout(() => { if ($('[data-qd-more]')?.hidden !== false) stage?.classList.remove('qdr-awake-ui'); }, 3200);
}

function toggleFullscreen() {
    if (!stage) return;
    if (document.fullscreenElement) leaveFullscreen();
    else enterFullscreen(stage);
}

function syncFullscreen() {
    const btn = $('[data-qd="fullscreen"] i');
    if (btn) btn.className = `fas ${document.fullscreenElement ? 'fa-compress' : 'fa-expand'}`;
}

// ─── Listening ────────────────────────────────────────────────────────────────

async function keepScreenOn(on) {
    try {
        if (on && run && !run.wakeLock && navigator.wakeLock?.request) {
            const owner = run;
            const lock = await navigator.wakeLock.request('screen');
            if (run === owner && owner.timer && !owner.wakeLock) owner.wakeLock = lock; else lock.release().catch(() => {});
        } else if (!on && run?.wakeLock) {
            const lock = run.wakeLock;
            run.wakeLock = null;
            await lock.release();
        }
    } catch { /* the projector's own power settings decide */ }
}

function onVisibility() {
    // Browsers drop the screen lock when the tab hides; take it again on return.
    if (document.visibilityState === 'visible' && run?.timer) keepScreenOn(true);
}

async function startSession() {
    if (!stage || !ui.classId || !giftIsReady(ui.gift) || ui.starting) return;
    const owner = ui;
    const seq = openSeq;
    owner.starting = true;
    try { await beginSession(owner, seq); } finally { owner.starting = false; }
}

async function beginSession(owner, seq) {
    const current = () => stage && ui === owner && seq === openSeq;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
        ui.error = 'This browser cannot use a microphone here. Try Chrome or Edge on the classroom computer.';
        renderPanel();
        return;
    }
    const go = $('[data-qd="start"]');
    if (go) go.disabled = true;
    const goLabel = $('[data-qd-start-label]');
    if (goLabel) goLabel.textContent = 'Getting ready…';
    let stream;
    try {
        stream = await media.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (error) {
        if (!current()) return;
        ui.error = error?.name === 'NotAllowedError'
            ? 'The dragon needs the microphone to hear the room. Allow it in the browser (the icon in the address bar) and try again.'
            : 'No microphone was found. Plug one in or check the laptop’s sound settings, then try again.';
        renderPanel();
        return;
    }
    if (!current()) { stream.getTracks().forEach((tr) => tr.stop()); return; }
    ui.error = '';
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let ctx, analyser;
    try {
        ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
    } catch (error) {
        stream.getTracks().forEach((tr) => tr.stop());
        try { await ctx?.close(); } catch { /* already closed */ }
        if (current()) {
            ui.error = 'No microphone was found. Plug one in or check the laptop’s sound settings, then try again.';
            renderPanel();
        }
        return;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(quietly('ui/modals/quietDragon.js'));

    const level = levelByKey(ui.level);
    const heroes = classRoster(ui.classId).filter((h) => !h.away);
    const heroIds = heroes.map((h) => h.id);
    run = {
        sessionId: `${ui.classId}_${Date.now().toString(36)}`,
        classId: ui.classId,
        level,
        minutes: ui.minutes,
        goal: ui.minutes * 60,
        gift: normalizeGift(ui.gift),
        heroIds,
        heroes,
        stream, ctx, analyser,
        buf: new Float32Array(analyser.fftSize),
        calibration: [],
        calibrateFrom: performance.now(),
        calibrateUntil: performance.now() + CALIBRATE_SECONDS * 1000,
        ears: null,
        tune: 0,
        calm: 0,
        held: false,
        last: performance.now(),
        shownSecond: -1,
        shownPieces: -1,
        lastMood: 'asleep',
        hold: createMoodHold(),
        saidLast: false,
        paid: null,
        timer: null,
        wakeLock: null
    };
    unfollow?.();
    unfollow = null;
    // The board folds away and the dragon glides to the middle of the hollow.
    const panel = $('[data-qd-panel]');
    stage.classList.remove('is-lulling');
    void stage.offsetWidth;
    stage.classList.add('is-lulling');
    const session = run;
    const lair = stage;
    setTimeout(() => lair.classList.remove('is-lulling'), 3600);
    if (panel && !stage.classList.contains('qdr-stage--still')) {
        panel.classList.add('is-leaving');
        await new Promise((resolve) => setTimeout(resolve, 380));
        panel.classList.remove('is-leaving');
    }
    if (!current() || run !== session || !run.stream) return;
    run.calibrateFrom = performance.now();
    run.calibrateUntil = run.calibrateFrom + CALIBRATE_SECONDS * 1000;
    run.last = run.calibrateFrom;
    stage.dataset.phase = 'calibrating';
    setPanel(calibrateHtml({ radius: CAL_R, length: CAL_LENGTH }));
    paintClock();
    paintDepth();
    document.addEventListener('visibilitychange', onVisibility);
    run.timer = setInterval(tick, TICK_MS);
    keepScreenOn(true);
}

function stopListening() {
    if (!run) return;
    clearInterval(run.timer);
    run.timer = null;
    document.removeEventListener('visibilitychange', onVisibility);
    keepScreenOn(false);
    try { run.stream?.getTracks().forEach((tr) => tr.stop()); } catch { /* already stopped */ }
    try { run.ctx?.close(); } catch { /* already closed */ }
    run.stream = null;
    run.ctx = null;
}

function tick() {
    if (!stage || !run?.analyser) return;
    const now = performance.now();
    const dt = Math.min(1, (now - run.last) / 1000);
    run.last = now;
    run.analyser.getFloatTimeDomainData(run.buf);
    const db = rmsDb(run.buf);

    if (stage.dataset.phase === 'calibrating') {
        run.calibration.push(db);
        paintCalibration(now, db);
        if (now >= run.calibrateUntil) {
            run.ears = createDragonEars({ floor: calibrateFloor(run.calibration), margin: run.level.margin, tune: run.tune });
            stage.dataset.phase = 'listening';
            setPanel('');
            say('Fast asleep. Keep it that way!');
            wakeControls();
        }
        return;
    }
    if (stage.dataset.phase !== 'listening') return;

    const snap = run.ears.step(db, dt, { held: run.held });
    if (snap.woke) { dragonWoke(snap); return; }
    if (countsAsCalm(snap.mood, run.held)) run.calm = Math.min(run.goal, run.calm + dt);
    // While the teacher speaks the dragon simply sleeps on; the clock and its ears wait.
    paint(run.held ? { ...snap, mood: 'asleep', ratio: 0 } : { ...snap, mood: run.hold(snap.mood, now) });
    paintFinale(snap);
    if (run.calm >= run.goal) finish();
}

function paintCalibration(now, db) {
    const p = Math.min(1, (now - run.calibrateFrom) / (CALIBRATE_SECONDS * 1000));
    const ring = $('[data-qd-cal-ring]');
    if (ring) ring.style.strokeDashoffset = (CAL_LENGTH * (1 - p)).toFixed(1);
    const count = $('[data-qd-cal-count]');
    const left = Math.max(1, Math.ceil(CALIBRATE_SECONDS * (1 - p)));
    if (count && count.textContent !== String(left)) count.textContent = String(left);
    // The bars dance with the room (roughly -70 dB silent … -25 dB loud).
    const level = Math.max(0.08, Math.min(1, (db + 72) / 46));
    stage.querySelectorAll('[data-qd-bars] i').forEach((bar, i) => {
        const shape = 0.45 + 0.55 * Math.sin(((i + 1) / 10) * Math.PI);
        bar.style.transform = `scaleY(${Math.max(0.12, level * shape).toFixed(3)})`;
    });
}

function paintClock() {
    if (!run) return;
    setClock(formatClock(run.goal - run.calm));
    setRoad(run.calm / run.goal);
}

function paint(snap) {
    if (stage.dataset.mood !== snap.mood) {
        setMood(snap.mood);
        if (snap.mood === 'awake' && run.lastMood !== 'awake') {
            stage.classList.remove('is-jolt');
            void stage.offsetWidth;
            stage.classList.add('is-jolt');
        }
        run.lastMood = snap.mood;
    }
    // The pictures of the next pose are laid out unseen before they are needed, so waking never stutters.
    if (snap.mood !== 'asleep') stage.classList.add('is-warm-awake');
    if (run.goal - run.calm <= FINALE_SECONDS + 5) stage.classList.add('is-warm-pleased');

    const x = setNoise(snap.ratio, snap.mood === 'awake' ? 1 : snap.annoyance);
    const second = Math.floor(run.calm);
    if (second !== run.shownSecond) {
        run.shownSecond = second;
        $('[data-qd-meter]')?.setAttribute('aria-valuenow', String(Math.round(x * 100)));
        paintClock();
        const progress = run.calm / run.goal;
        const pieces = hoardPiecesFor(progress);
        if (pieces !== run.shownPieces) {
            const first = run.shownPieces < 0;
            run.shownPieces = pieces;
            setHoard(progress, { celebrate: !first });
            if (!first && pieces > 0 && pieces < HOARD_PIECES) say(pieces === HOARD_PIECES / 2 ? 'Halfway there!' : 'A new treasure!');
        }
        if (!run.saidLast && run.goal - run.calm <= 60 && run.goal >= 180) { run.saidLast = true; say('One more calm minute…'); }
    }
}

/** Shows the full-screen countdown for the last calm seconds (the dragon's ears still decide). */
function paintFinale(snap) {
    const left = Math.max(0, run.goal - run.calm);
    const on = left <= FINALE_SECONDS && run.goal > FINALE_SECONDS;
    if (on !== stage.classList.contains('is-finale')) {
        stage.classList.toggle('is-finale', on);
        if (on) { run.finaleShown = -1; showMore(false); }
    }
    if (!on) return;
    const n = Math.max(1, Math.ceil(left - 1e-6));
    const fill = $('[data-qd-finale-fill]');
    // The gold arc is the time still to go: it starts where the lit gems end and shrinks towards the top.
    if (fill) fill.style.strokeDashoffset = (-FINALE_LENGTH * (1 - left / FINALE_SECONDS)).toFixed(1);
    const mood = run.held ? 'held' : (snap.mood === 'asleep' ? 'calm' : 'stir');
    if (stage.dataset.finale !== mood) stage.dataset.finale = mood;
    const line = $('[data-qd-finale-line]');
    const text = mood === 'held' ? HELD_TEXT
        : mood === 'stir' ? 'Shhh! It stirs…'
            : n > 6 ? 'Not a sound…'
                : n > 3 ? 'Still as stone…'
                    : 'Hold your breath…';
    if (line && line.textContent !== text) line.textContent = text;
    if (n === run.finaleShown) return;
    run.finaleShown = n;
    setFinaleNumber(String(n));
    const lit = FINALE_SECONDS - n;
    stage.querySelectorAll('[data-qd-finale-gems] i').forEach((gem, i) => gem.classList.toggle('is-lit', i < lit));
    const wave = $('[data-qd-finale-wave]');
    if (wave && !stage.classList.contains('qdr-stage--still')) {
        wave.classList.remove('is-on');
        void wave.offsetWidth;
        wave.classList.add('is-on');
    }
}

function setFinaleNumber(text) {
    const box = $('[data-qd-finale-num]');
    if (!box) return;
    box.querySelectorAll('.is-now').forEach((old) => {
        old.classList.remove('is-now');
        old.classList.add('is-gone');
        setTimeout(() => old.remove(), 700);
    });
    const digit = document.createElement('span');
    digit.className = 'qdr-finale__digit is-now';
    digit.textContent = text;
    box.append(digit);
}

/** The countdown reaches the hoard: every gem flares, light floods the cave and the gift appears. */
function finaleBurst() {
    if (!stage?.classList.contains('is-finale')) return false;
    stage.querySelectorAll('[data-qd-finale-gems] i').forEach((gem) => gem.classList.add('is-lit'));
    const fill = $('[data-qd-finale-fill]');
    if (fill) fill.style.strokeDashoffset = (-FINALE_LENGTH).toFixed(1);
    setFinaleNumber('');
    stage.classList.add('is-finale-burst');
    setTimeout(() => {
        if (!stage?.classList.contains('is-finale-burst')) return;
        stage.classList.remove('is-finale', 'is-finale-burst');
        delete stage.dataset.finale;
    }, stage.classList.contains('qdr-stage--still') ? 300 : 1500);
    return true;
}

function clearFinale() {
    stage?.classList.remove('is-finale', 'is-finale-burst');
    if (stage) delete stage.dataset.finale;
    const box = $('[data-qd-finale-num]');
    if (box) box.innerHTML = '';
}

function toggleHold() {
    if (!run || stage?.dataset.phase !== 'listening') return;
    run.held = !run.held;
    stage.classList.toggle('is-held', run.held);
    const btn = $('[data-qd="hold"]');
    if (btn) btn.setAttribute('aria-pressed', String(run.held));
    const label = $('[data-qd-hold-label]');
    if (label) label.textContent = run.held ? 'Listen again' : "I'm speaking";
    sayMood();
}

function tune(direction) {
    if (!run) return;
    const before = run.tune;
    run.tune = tuneBy(run.tune, direction);
    if (run.ears) run.ears.tune = run.tune;
    paintDepth();
    if (run.tune === before) say(direction > 0 ? 'It already sleeps as deeply as it can.' : 'It already sleeps as lightly as it can.');
    else say(direction > 0 ? 'The dragon sleeps a little more deeply.' : 'The dragon sleeps a little more lightly.');
}

function askEnd() {
    if (stage.dataset.phase === 'ending') return; // a second quick press on End: the question is already up
    if (!run || !['listening', 'calibrating'].includes(stage.dataset.phase)) { closeQuietDragon(); return; }
    if (stage.dataset.phase === 'calibrating') { closeQuietDragon(); return; }
    stage.dataset.phase = 'ending';
    showMore(false);
    setPanel(endHtml(run.calm));
    $('[data-qd="resume"]')?.focus({ preventScroll: true });
}

function resume() {
    if (!run || stage.dataset.phase !== 'ending') return;
    run.last = performance.now();
    stage.dataset.phase = 'listening';
    setPanel('');
}

// ─── The dragon wakes ─────────────────────────────────────────────────────────

/** The noise woke it: the session is over for good (no grace, no gift). The teacher may start again. */
function dragonWoke(snap) {
    if (!run || !stage) return;
    stopListening();
    clearFinale();
    run.woke = true;
    stage.classList.remove('is-held', 'is-woke-card');
    showMore(false);
    stage.dataset.phase = 'woke';
    paint({ ...snap, mood: 'awake', annoyance: 1 });
    // The microphone is off now, so the dragon may roar.
    quietDragonSound('woke');
    clearTimeout(run.wokeTimer);
    run.wokeTimer = setTimeout(() => {
        if (stage?.dataset.phase !== 'woke') return;
        stage.classList.add('is-woke-card');
        setPanel(wokeHtml({ calm: run?.calm || 0, goal: run?.goal || 0, from: ui?.from }));
        $('[data-qd="again"]')?.focus({ preventScroll: true });
    }, stage.classList.contains('qdr-stage--still') ? 200 : 1600);
}

/** A fresh start with the same class, level, minutes and gift. */
function tryAgain() {
    if (!stage || stage.dataset.phase !== 'woke') return;
    clearTimeout(run?.wokeTimer);
    run = null;
    clearFinale();
    stage.classList.remove('is-woke-card', 'is-jolt', 'is-warm-awake', 'is-warm-pleased');
    setMood('asleep');
    setNoise(0, 0);
    setRoad(0);
    setHoard(0);
    startSession();
}

// ─── The gift ─────────────────────────────────────────────────────────────────

async function finish() {
    if (!run || !stage) return;
    stopListening();
    const burst = run.calm >= run.goal ? finaleBurst() : (clearFinale(), false);
    run.minutes = run.calm >= run.goal ? Math.round(run.goal / 60) : Math.max(1, Math.round(run.calm / 60));
    stage.classList.remove('is-held');
    showMore(false);
    stage.dataset.phase = 'gift';
    setMood('gift');
    setHoard(1);
    // The save starts at once (closing the stage early never stops it); the card waits for the
    // countdown's flash of light to bloom first.
    const r = run;
    const flash = burst && !stage.classList.contains('qdr-stage--still') ? FINALE_FLASH_MS : 0;
    r.giftShownAt = performance.now() + flash;
    const paying = payGift();
    if (flash) await new Promise((resolve) => setTimeout(resolve, flash));
    if (run === r && stage?.dataset.phase === 'gift') {
        // The microphone is off now: the dragon may purr and the hoard may sing.
        playGiftSounds(r);
        showGiftCard();
    }
    await paying;
}

function showGiftCard() {
    setPanel(giftHtml({ gift: run.gift, minutes: run.minutes, early: run.calm < run.goal, heroes: run.heroes || [], from: ui.from }));
}

/** The gift's music, and a soft coin for every hero as their name lights up on the roll. */
function playGiftSounds(r) {
    quietDragonSound('gift');
    const perHero = r.gift.hoard.key === 'gold' || r.gift.hoard.key === 'stars';
    const n = (r.heroes || []).length;
    if (!perHero || !n || stage?.classList.contains('qdr-stage--still')) return;
    const step = rollStep(n);
    const every = Math.max(1, Math.ceil(n / 18)); // never more than ~18 coins, however big the class
    for (let i = 0; i < n; i += every) quietDragonSound('coin', { at: ROLL_START + 0.18 + i * step, i });
}

async function payGift() {
    if (!run || !stage) return;
    const r = run;
    const status = $('[data-qd-status]');
    if (status && r.paid) status.innerHTML = giftStatusHtml(r.gift, null, r.heroIds.length);
    // Always saved, even for a classroom treat only: the calm session counts as a completed bounty.
    // The gift waits in this browser until it is saved, so nothing is lost if this save fails.
    const args = {
        classId: r.classId,
        sessionId: r.sessionId,
        gift: r.gift,
        heroIds: r.heroIds,
        minutes: r.minutes,
        levelKey: r.level.key,
        wakes: r.ears?.wakes || 0
    };
    keepPendingGift(args, state.get('currentUserId'));
    try {
        r.paid = await payQuietDragonGift(args);
        if (r.paid.paid || r.paid.alreadyPaid) dropPendingGift(r.sessionId);
    } catch (error) {
        console.error('Quiet Dragon gift failed:', error);
        r.paid = { paid: false, heroes: 0, stale: isChunkLoadError(error) };
    }
    // Let the reveal (the prize, the roll of names) play before the card says it is saved.
    const wait = Math.max(0, 2600 - (performance.now() - (r.giftShownAt || 0)));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    if (run !== r || stage?.dataset.phase !== 'gift') return;
    const ok = r.paid.paid || r.paid.alreadyPaid;
    if (ok) quietDragonSound('saved');
    const statusEl = $('[data-qd-status]');
    if (statusEl) statusEl.innerHTML = giftStatusHtml(r.gift, r.paid, r.heroIds.length);
    const actions = $('[data-qd-gift-actions]');
    if (actions) actions.innerHTML = giftActionsHtml(r.paid, ui.from);
}

// Test hooks for the preview page (no microphone in headless browsers).
export const quietDragonTestHooks = {
    get stage() { return stage; },
    page(name) { if (stage) { ui.page = name; ui.first = false; renderPanel(); } },
    first(name = FIRST_STEPS[0]) { if (stage) { ui.first = true; ui.page = name; renderPanel(); } },
    error(text) { if (stage) { ui.error = text; renderPanel(); } },
    showMood(mood) {
        if (!stage) return;
        run = run || { calm: 0, goal: 900, tune: 0, lastMood: 'asleep' };
        stage.dataset.phase = 'listening';
        setPanel('');
        setMood(mood);
        paintDepth();
    },
    showProgress(p, ratio = 0.3, { annoyance = null } = {}) {
        if (!stage) return;
        setHoard(p);
        setRoad(p);
        setClock(formatClock(15 * 60 * (1 - p)));
        setNoise(ratio, annoyance ?? Math.min(1, Math.max(0, (ratio - 0.5) * 1.1)));
    },
    showGift(gift, heroes = 23, { sound = false, fail = false } = {}) {
        if (!stage) return;
        const roster = classRoster(selectedToolClassId() || 'c1').slice(0, heroes);
        run = { gift: normalizeGift(gift), minutes: 15, calm: 900, goal: 900, heroes: roster, heroIds: roster.map((h) => h.id), giftShownAt: performance.now() };
        stage.dataset.phase = 'gift';
        setMood('gift');
        setHoard(1);
        if (sound) playGiftSounds(run);
        showGiftCard();
        setTimeout(() => {
            const result = fail ? { paid: false, heroes: Math.floor(roster.length / 2) } : { paid: true, heroes: roster.length };
            const st = $('[data-qd-status]'); if (st) st.innerHTML = giftStatusHtml(run.gift, result, roster.length);
            const ac = $('[data-qd-gift-actions]'); if (ac) ac.innerHTML = giftActionsHtml(result, ui.from);
        }, 2600);
    },
    showWoke(p = 0.55, { card = true } = {}) {
        if (!stage) return;
        run = { calm: 900 * p, goal: 900, tune: 0, lastMood: 'peeking', shownSecond: -1, shownPieces: -1 };
        stage.dataset.phase = 'woke';
        paint({ mood: 'awake', ratio: 1.4, annoyance: 1 });
        if (card) { stage.classList.add('is-woke-card'); setPanel(wokeHtml({ calm: run.calm, goal: run.goal, from: ui.from })); } else setPanel('');
    },
    showFinale(left = 7.4, { mood = 'asleep', held = false } = {}) {
        if (!stage) return;
        run = { calm: 900 - left, goal: 900, tune: 0, lastMood: 'asleep', shownSecond: -1, shownPieces: -1, held };
        stage.dataset.phase = 'listening';
        setPanel('');
        stage.classList.toggle('is-held', held);
        paint({ mood, ratio: mood === 'asleep' ? 0.3 : 0.8, annoyance: mood === 'asleep' ? 0 : 0.4 });
        paintFinale({ mood });
    },
    runFinale(from = 10.5, speed = 1) {
        if (!stage) return;
        this.showFinale(from);
        const startedAt = performance.now();
        const timer = setInterval(() => {
            if (!run || !stage) { clearInterval(timer); return; }
            run.calm = Math.min(run.goal, 900 - from + ((performance.now() - startedAt) / 1000) * speed);
            paintFinale({ mood: 'asleep' });
            paintClock();
            if (run.calm >= run.goal) {
                clearInterval(timer);
                finaleBurst();
                setTimeout(() => this.showGift({ hoard: { key: 'gold', amount: 2 }, treat: '' }, 23), FINALE_FLASH_MS);
            }
        }, TICK_MS);
    },
    showEnding() { if (stage) { run = run || { calm: 420 }; stage.dataset.phase = 'ending'; setPanel(endHtml(run.calm)); } },
    showCalibrating(p = 0.45) {
        if (!stage) return;
        stage.dataset.phase = 'calibrating';
        setPanel(calibrateHtml({ radius: CAL_R, length: CAL_LENGTH }));
        run = { calibrateFrom: performance.now() - p * CALIBRATE_SECONDS * 1000 };
        paintCalibration(performance.now(), -48);
        run = null;
    },
    hold(on) {
        if (!stage) return;
        run = run || { calm: 0, goal: 900 };
        run.held = on;
        stage.classList.toggle('is-held', on);
        const label = $('[data-qd-hold-label]');
        if (label) label.textContent = on ? 'Listen again' : "I'm speaking";
        $('[data-qd="hold"]')?.setAttribute('aria-pressed', String(on));
        sayMood();
    },
    more() { showMore(true); },
    toast(text) { say(text, 60000); },
    awakeUi() { stage?.classList.add('qdr-awake-ui'); clearTimeout(controlsTimer); }
};
