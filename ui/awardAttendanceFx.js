// Award Stars: a hero is marked away, or is here after all.
// The pressed thing does it. Away: the little moon leaves its button, sails over the hero and settles on
// the "Away today" card while dusk falls over the cloud and a soft blanket is drawn up. Here: the sun leaves
// its button, climbs behind the hero, the clouds part and a rainbow swings over. Then the page is as it was.
// Pictures (assets/award-charms), transform and opacity only. Pure rules: features/awardPressPlan.mjs.
// Styles: styles/award_press.css.

import '../styles/award_press.css';
import { buildAwardCloudSvg } from '../features/awardCloudCard.mjs';
import { arcStops, isFreshPress } from '../features/awardPressPlan.mjs';
import {
    centerOf, floatLabel, getLayer, isLitePower, isOnScreen, prefersReducedMotion, run, spawn, throwPicture, throwRing
} from './awardFx.js';

/** A travelling picture: hung by its middle at a point, `w` px wide. */
export function hangCharm(layer, charm, { x, y, w }) {
    return spawn(layer, `aw-lead aw-charm--${charm}`, x, y, { width: `${w}px`, height: `${w}px`, margin: `${-w / 2}px 0 0 ${-w / 2}px` });
}

export const arcFrames = (options) => arcStops(options).map((f) => ({
    offset: f.offset, transform: `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px) rotate(${f.deg.toFixed(1)}deg) scale(${f.s.toFixed(3)})`
}));

let pressed = null;

/** Remember where the moon or the sun was pressed; the cloud is redrawn before it can travel. */
export function noteAttendancePress(button) {
    const id = button.closest('.student-cloud-card')?.dataset.studentid;
    const at = centerOf(button.querySelector('.aw-charm') || button);
    pressed = id ? { id, ...at, at: performance.now() } : null;
}

const CLOUD_PALETTE_VARS = ['--awc-top', '--awc-mid', '--awc-bot', '--awc-rim', '--awc-shelf', '--awc-glint', '--awc-sheen'];

/** The colours a cloud wears right now, read before it is replaced. */
export function readCloudPalette(card) {
    if (!card || typeof getComputedStyle !== 'function') return null;
    const style = getComputedStyle(card);
    const palette = {};
    for (const name of CLOUD_PALETTE_VARS) {
        const value = style.getPropertyValue(name).trim();
        if (value) palette[name] = value;
    }
    return palette;
}

/** The old cloud laid over the new one and melted away, so the colours morph. */
function meltOldCloud(card, { toAbsent, wasPalette, cloud }, duration) {
    const cloudEl = card.querySelector('.aw-cloud');
    if (!cloudEl || !wasPalette) return;
    const ghost = document.createElement('div');
    // Same classes as the cloud it covers (the phone stage cloud sits differently).
    ghost.className = `${cloudEl.className} aw-turn-was${toAbsent ? '' : ' aw-turn-was--rain'}`;
    ghost.setAttribute('aria-hidden', 'true');
    if (cloudEl.style.inset) ghost.style.inset = cloudEl.style.inset;
    for (const [name, value] of Object.entries(wasPalette)) ghost.style.setProperty(name, value);
    // The same silhouette with its own ids (only ids: the colour variables must stay --awc-*,
    // or the gradient loses its colours and the whole cloud flashes black), wearing the old colours.
    const shape = cloudEl.querySelector('.aw-cloud__art');
    ghost.innerHTML = shape
        ? shape.outerHTML.replace(/(id="|#)awc-/g, '$1awcw-')
        : buildAwardCloudSvg(cloud, `${card.dataset.studentid || 'x'}-was`);
    cloudEl.after(ghost);
    run(ghost, [{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-in-out' });
}

function settleCloudContent(card, toAbsent, reduce) {
    const dim = toAbsent ? [{ opacity: 1 }, { opacity: 0.62 }] : [{ opacity: 0.62 }, { opacity: 1 }];
    card.querySelectorAll('.aw-portrait, .aw-card__nameplate, .aw-tally, .aw-card__head .aw-purse').forEach((el) => {
        el.animate?.(dim, { duration: reduce ? 260 : 760, easing: 'ease-in-out' });
    });
    if (reduce) return;
    const arrive = (el, delay, from) => el?.animate?.([
        { opacity: 0, transform: from },
        { opacity: 1, transform: 'none' }
    ], { duration: 520, delay, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards' });
    if (toAbsent) {
        arrive(card.querySelector('.aw-desk'), 60, 'translateY(16px) scale(0.94)');
        arrive(card.querySelector('.aw-desk__head'), 240, 'translateX(10px)');
        arrive(card.querySelector('.aw-desk__arrive'), 340, 'translateY(10px) scale(0.92)');
        arrive(card.querySelector('.aw-desk__next'), 480, 'translateY(6px)');
    } else {
        card.querySelectorAll('.aw-virtues > *').forEach((el, i) => arrive(el, 160 + i * 60, 'translateY(10px) scale(0.9)'));
        arrive(card.querySelector('.absence-controls .aw-att'), 520, 'scale(0.4)');
        arrive(card.querySelector('.aw-card__desk .aw-desk'), 200, 'translateY(-6px)');
    }
}

function swayCard(card, toAbsent) {
    const lift = card.querySelector('.aw-card__lift');
    if (!lift?.animate) return;
    if (toAbsent) {
        // A heavy sigh: the cloud sinks a little and settles.
        lift.animate([
            { transform: 'none' },
            { transform: 'translateY(8px) scale(0.975)', offset: 0.45 },
            { transform: 'translateY(-1px) scale(1.004)', offset: 0.8 },
            { transform: 'none' }
        ], { duration: 900, easing: 'ease-in-out' });
    } else {
        // A happy hop as the sun comes out.
        lift.animate([
            { transform: 'none' },
            { transform: 'translateY(-14px) scale(1.045)', offset: 0.35 },
            { transform: 'translateY(3px) scale(0.99)', offset: 0.7 },
            { transform: 'none' }
        ], { duration: 780, easing: 'ease-out' });
    }
}

/** Dusk: a soft violet shade that falls over the cloud and lifts again. */
function duskFalls(layer, box) {
    run(spawn(layer, 'aw-fx-dusk', box.left + box.width / 2, box.top + box.height * 0.42, { width: `${box.width * 1.08}px`, height: `${box.height * 1.05}px`, margin: `${box.height * -0.52}px 0 0 ${box.width * -0.54}px` }), [
        { transform: 'translateY(-24px) scale(0.9)', opacity: 0 },
        { transform: 'none', opacity: 1, offset: 0.4 },
        { transform: 'translateY(6px) scale(1.02)', opacity: 0 }
    ], { duration: 1350, easing: 'ease-in-out' });
}

/** The blanket: a small cloud drawn up to the sleeping hero's chin. */
function drawBlanket(layer, face) {
    const w = face.width * 1.75;
    run(hangCharm(layer, 'cloud', { x: face.left + face.width / 2, y: face.top + face.height * 0.93, w }), [
        { transform: 'translateY(46px) scale(0.7)', opacity: 0 },
        { transform: 'translateY(-5px) scale(1.03)', opacity: 1, offset: 0.3 },
        { transform: 'none', opacity: 1, offset: 0.42 },
        { transform: 'translateY(2px) scale(1.01)', opacity: 1, offset: 0.76 },
        { transform: 'translateY(18px) scale(1.12)', opacity: 0 }
    ], { duration: 1900, delay: 140, easing: 'ease-in-out' });
}

function dreamLetters(layer, face, count) {
    for (let i = 0; i < count; i += 1) {
        const z = spawn(layer, 'aw-fx-zzz', face.left + face.width * 0.9, face.top + face.height * 0.2);
        z.textContent = i === count - 1 ? 'Z' : 'z';
        const s = 0.62 + i * 0.2;
        run(z, [
            { transform: `translate(-50%, -50%) scale(${s * 0.4}) rotate(-12deg)`, opacity: 0 },
            { transform: `translate(calc(-50% + ${8 + i * 7}px), calc(-50% - ${20 + i * 5}px)) scale(${s}) rotate(6deg)`, opacity: 0.95, offset: 0.35 },
            { transform: `translate(calc(-50% + ${24 + i * 12}px), calc(-50% - ${54 + i * 10}px)) scale(${s}) rotate(-8deg)`, opacity: 0 }
        ], { duration: 1500, delay: 620 + i * 240, easing: 'ease-out' });
    }
}

/** The moon sails from its button, over the hero, to its place on the desk. */
function moonSails(layer, card, from, lite) {
    const place = card.querySelector('.aw-desk__moon');
    if (!place) return;
    const box = place.getBoundingClientRect();
    const to = centerOf(place);
    const w = box.width || 48;
    const start = 26 / w;
    const span = { from: { x: 0, y: 0, s: start }, to: { x: to.x - from.x, y: to.y - from.y, s: 1 } };
    const lift = Math.max(70, Math.min(170, from.y - card.querySelector('.aw-portrait').getBoundingClientRect().top + 60));
    place.animate?.([{ opacity: 0 }, { opacity: 0 }], { duration: 900 });
    run(hangCharm(layer, 'moon', { ...from, w }), arcFrames({ ...span, lift, turn: -18 }), { duration: 940, easing: 'linear' });
    for (let i = 0; i < (lite ? 2 : 5); i += 1) {
        const dust = hangCharm(layer, 'star', { ...from, w: 15 - i });
        const frames = arcFrames({ from: { x: 0, y: 0, s: 1 }, to: { ...span.to, s: 0.3 }, lift: lift - 10 + i * 5, turn: 200 });
        run(dust, frames.map((f) => ({ ...f, opacity: f.offset < 0.08 ? 0 : 1 - f.offset ** 3 })), { duration: 940, delay: 70 + i * 62, easing: 'linear' });
    }
    place.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.2) rotate(8deg)', offset: 0.4 }, { transform: 'none' }], { duration: 460, delay: 900, easing: 'ease-out' });
}

/** The sun climbs from its button, up behind the hero, and shines. */
function sunClimbs(layer, from, face, lite) {
    const at = { x: face.left + face.width / 2, y: face.top + face.height / 2 };
    const w = face.width * 1.9;
    const rise = arcFrames({ from: { x: 0, y: 0, s: 30 / w }, to: { x: at.x - from.x, y: at.y - from.y, s: 1 }, lift: 34, turn: 60 });
    const frames = rise.map((f) => ({ ...f, offset: f.offset * 0.42, opacity: 1 }));
    const end = frames.at(-1).transform;
    frames.push({ transform: end.replace(/rotate\([^)]*\)/, 'rotate(84deg)').replace(/scale\([^)]*\)/, 'scale(1.12)'), opacity: 0, offset: 1 });
    run(hangCharm(layer, 'sun', { ...from, w }), frames, { duration: 1300, easing: 'linear' });
    const light = { duration: 1200, delay: 400, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' };
    throwPicture(layer, at, 'rays', 330, [
        { transform: 'scale(0.2) rotate(0deg)', opacity: 0 },
        { transform: 'scale(1) rotate(24deg)', opacity: 0.95, offset: 0.3 },
        { transform: 'scale(1.25) rotate(58deg)', opacity: 0 }
    ], light);
    throwPicture(layer, at, 'dust-gold', 300, [
        { transform: 'scale(0.2)', opacity: 0 },
        { transform: 'scale(0.8) rotate(10deg)', opacity: 1, offset: 0.3 },
        { transform: 'scale(1.08) rotate(20deg)', opacity: 0 }
    ], { duration: 950, delay: 420, easing: 'ease-out' });
    if (!lite) throwRing(layer, at, 'rgba(255, 244, 190, 0.95)', { size: 1.25, delay: 420, duration: 760 });
}

function cloudsPart(layer, face) {
    const w = face.width * 1.35;
    for (const side of [-1, 1]) {
        run(hangCharm(layer, 'cloud', { x: face.left + face.width / 2 + side * w * 0.2, y: face.top + face.height * 0.62, w }), [
            { transform: 'scale(0.86)', opacity: 0 },
            { transform: 'scale(1)', opacity: 1, offset: 0.2 },
            { transform: `translate(${side * w * 0.75}px, -6px) scale(1.08)`, opacity: 0.9, offset: 0.62 },
            { transform: `translate(${side * w * 1.05}px, -10px) scale(1.12)`, opacity: 0 }
        ], { duration: 1250, delay: 60, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' });
    }
}

/** Half a ring behind a straight edge: it swings up into sight and fades. */
function rainbowSwings(layer, box, face) {
    const w = Math.min(box.width * 0.96, 400);
    const bow = spawn(layer, 'aw-fx-bow', face.left + face.width / 2, face.top + face.height * 0.72, { width: `${w}px`, height: `${w / 2}px`, margin: `${-w / 2}px 0 0 ${-w / 2}px` });
    const ring = document.createElement('i');
    bow.appendChild(ring);
    ring.animate?.([{ transform: 'rotate(-180deg)' }, { transform: 'none' }], { duration: 760, delay: 480, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)', fill: 'both' });
    run(bow, [{ opacity: 0 }, { opacity: 0.95, offset: 0.12 }, { opacity: 0.95, offset: 0.62 }, { opacity: 0 }], { duration: 1500, delay: 480, easing: 'linear' });
}

// "Welcome back!" has a scene of its own: its cloud only turns sunny underneath, without a second show.
let welcomed = { id: '', until: 0 };
export function expectWelcome(studentId, ms = 12000) {
    welcomed = { id: String(studentId || ''), until: performance.now() + ms };
}

/**
 * A cloud has just turned: dusk when a hero is marked away, sunny again when they are here after all.
 * Call right after the new cloud is in the page.
 * @param {HTMLElement} card the fresh .student-cloud-card
 * @param {{ toAbsent: boolean, wasPalette: object|null, cloud: string }} turn
 */
export function playAttendanceTurn(card, turn) {
    if (!card?.isConnected) return;
    const reduce = prefersReducedMotion();
    const press = isFreshPress(pressed, card.dataset.studentid, performance.now()) ? pressed : null;
    pressed = null;
    // Everything is measured before anything moves.
    const seen = !reduce && isOnScreen(card);
    const face = seen ? (card.querySelector('.aw-portrait') || card).getBoundingClientRect() : null;
    const box = seen ? (card.querySelector('.aw-cloud') || card).getBoundingClientRect() : null;
    meltOldCloud(card, turn, reduce ? 280 : 950);
    const hasScene = !turn.toAbsent && welcomed.id === card.dataset.studentid && performance.now() < welcomed.until;
    if (!seen || hasScene) { settleCloudContent(card, turn.toAbsent, reduce); return; }

    const lite = isLitePower();
    const layer = getLayer();
    const from = press ? { x: press.x, y: press.y } : { x: face.right + 20, y: face.top + 10 };
    if (turn.toAbsent) {
        moonSails(layer, card, from, lite);
        duskFalls(layer, box);
        drawBlanket(layer, face);
        dreamLetters(layer, face, lite ? 2 : 3);
    } else {
        sunClimbs(layer, from, face, lite);
        cloudsPart(layer, face);
        if (!lite) rainbowSwings(layer, box, face);
        setTimeout(() => floatLabel(layer, { x: face.left + face.width / 2, y: face.top + 6 }, { star: 'here', label: 'Here!' }), 460);
    }
    settleCloudContent(card, turn.toAbsent, false);
    swayCard(card, turn.toAbsent);
}
