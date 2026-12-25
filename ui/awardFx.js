// Award Stars: the moment a star lands.
// One, two or three stars escalate: a spark, a shine, a supernova. How much is drawn is decided
// first (features/awardFxPlan.mjs: fast taps and weak machines get a shorter, lighter show). A burst
// is two or three ready-painted pictures (ui/awardFxSprites.js) in one fixed layer, animated with
// the Web Animations API on transform and opacity only, then removed, so the graphics card can
// play it even while the page itself is busy saving. Nothing here ever takes a tap.
// Styles: styles/award_stars.css (.aw-fx-*). The Hero's Boon gift and the Hero of the Day
// bonus (ui/awardMoments.js) share this layer and these helpers.

import '../styles/award_stars.css';
import { quietly } from '../utils/runtimeMetrics.js';
import { playSound, prepareAwardSounds } from '../audio.js';
import { starSound } from '../utils/awardSound/cues.mjs';
import { buildAwardCloudSvg } from '../features/awardCloudCard.mjs';
import { planAwardShow, countRecentAwards, cometKeyframes, createFrameWatch } from '../features/awardFxPlan.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { hasSprite, prepareAwardSprites } from './awardFxSprites.js';
import { VIRTUE_RING, hasGesture, virtueGesturePieces } from './awardVirtueFx.js';
import { playAwardWave, readWaveClouds } from './awardWave.js';

const RING_TONES = {
    sky: ['rgba(56, 189, 248, 0.9)', 'rgba(186, 230, 253, 0.8)'],
    violet: ['rgba(192, 132, 252, 0.9)', 'rgba(244, 114, 182, 0.7)'],
    gold: ['rgba(253, 224, 71, 0.95)', 'rgba(251, 146, 60, 0.8)']
};

let fxLayer = null;

export function getLayer() {
    if (fxLayer?.isConnected) return fxLayer;
    fxLayer = document.createElement('div');
    fxLayer.className = 'aw-fx-layer';
    fxLayer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fxLayer);
    return fxLayer;
}

export function prefersReducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Weak machines keep the whole sequence with fewer layers. */
export function isLitePower() {
    return detectLowPowerTier();
}

export function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function spawn(layer, className, x, y, style = {}) {
    const el = document.createElement('span');
    el.className = className;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    Object.assign(el.style, style);
    layer.appendChild(el);
    return el;
}

export function run(el, keyframes, options) {
    if (typeof el.animate !== 'function') {
        el.remove();
        return null;
    }
    const anim = el.animate(keyframes, { fill: 'both', ...options });
    anim.onfinish = () => el.remove();
    anim.oncancel = () => el.remove();
    return anim;
}

function burstSparks(layer, origin, tier, count) {
    for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const dist = tier.spread[0] + Math.random() * (tier.spread[1] - tier.spread[0]);
        const size = 4 + Math.random() * 5;
        const color = tier.colors[i % tier.colors.length];
        const spark = spawn(layer, 'aw-fx-spark', origin.x, origin.y, {
            width: `${size}px`,
            height: `${size}px`,
            background: `radial-gradient(circle, #fff 0 20%, ${color} 45%, transparent 72%)`
        });
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        run(spark, [
            { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
            { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(1.2)`, opacity: 1, offset: 0.55 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(0.2)`, opacity: 0 }
        ], { duration: 620 + Math.random() * 380, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    }
}

export function popElement(el, scale = 1.16) {
    el?.animate?.([
        { transform: 'scale(1)' },
        { transform: `scale(${scale}) translateY(-2px)`, offset: 0.4 },
        { transform: 'scale(1)' }
    ], { duration: 380, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
}

/** "+3" and the words of praise, over the hero's head: read from the back row, never on a button. */
function floatLabel(layer, origin, tier) {
    const label = spawn(layer, `aw-fx-label aw-fx-label--${tier.star}`, origin.x, origin.y);
    label.textContent = tier.label;
    if (tier.title) {
        const sub = document.createElement('small');
        sub.textContent = tier.title;
        label.appendChild(sub);
    }
    run(label, [
        { transform: 'translate(-50%, -80%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, calc(-100% + 14px)) scale(1.14)', opacity: 1, offset: tier.title ? 0.12 : 0.25 },
        { transform: 'translate(-50%, calc(-100% + 12px)) scale(1)', opacity: 1, offset: tier.title ? 0.2 : 0.4 },
        { transform: 'translate(-50%, calc(-100% + 8px)) scale(1)', opacity: 1, offset: 0.82 },
        { transform: 'translate(-50%, calc(-100% - 10px)) scale(0.96)', opacity: 0 }
    ], { duration: tier.title ? 2300 : 1000, easing: 'ease-out' });
}

function sunburst(layer, origin, size = 1) {
    const rays = spawn(layer, 'aw-fx-rays', origin.x, origin.y);
    run(rays, [
        { transform: `translate(-50%, -50%) scale(${0.2 * size}) rotate(0deg)`, opacity: 0 },
        { transform: `translate(-50%, -50%) scale(${size}) rotate(40deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(-50%, -50%) scale(${1.35 * size}) rotate(95deg)`, opacity: 0 }
    ], { duration: 1300, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    const core = spawn(layer, 'aw-fx-core', origin.x, origin.y);
    run(core, [
        { transform: `translate(-50%, -50%) scale(${0.3 * size})`, opacity: 0 },
        { transform: `translate(-50%, -50%) scale(${1.25 * size})`, opacity: 1, offset: 0.2 },
        { transform: `translate(-50%, -50%) scale(${1.6 * size})`, opacity: 0 }
    ], { duration: 900, easing: 'ease-out' });
}

const watch = createFrameWatch();
const awardTimes = [];

/** Where the finger went down. Asking the page where a button is, in the middle of a tap, costs a slow
    machine more than everything else the tap does. */
let press = null;
if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
        const button = e.isTrusted ? e.target.closest?.('.star-award-btn') : null;
        press = button ? { button, x: e.clientX, y: e.clientY, at: performance.now() } : null;
    }, { capture: true, passive: true });
}
let watching = false;

/** Listens to the frames of a show for half a second; two slow ones in a row and the next shows are lighter. */
function watchFrames() {
    if (watching || watch.slow) return;
    watching = true;
    const gaps = [];
    const start = performance.now();
    let last = start;
    const tick = (now) => {
        gaps.push(now - last);
        last = now;
        if (now - start < 520) { requestAnimationFrame(tick); return; }
        watching = false;
        if (watch.record(gaps)) document.getElementById('award-stars-tab')?.classList.add('aw-sky-lite');
    };
    requestAnimationFrame(tick);
}

/** What the class sees comes first; the sound follows one frame later, too soon for an ear to notice. */
function playAfterPaint(sound) {
    if (document.hidden) { playSound(sound); return; }
    requestAnimationFrame(() => setTimeout(() => playSound(sound), 0));
}

/** Paints the sparks while nothing is happening, so the first award of the day is as smooth as the tenth. */
export function prepareAwardFx() {
    if (typeof document === 'undefined') return;
    prepareAwardSounds().catch(quietly('ui/awardFx.js'));
    if (prefersReducedMotion()) return;
    prepareAwardSprites(getLayer());
}

/** One ready-painted ring of sparks, thrown outward. */
function throwSparks(layer, origin, sprite, { size, turn, duration, delay = 0, from = 0.16 }) {
    if (!hasSprite(sprite)) return;
    const el = spawn(layer, 'aw-fx-sheet', origin.x, origin.y, {
        width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px 0 0 ${-size / 2}px`, backgroundImage: `var(--fx-${sprite})`
    });
    run(el, [
        { transform: `scale(${from}) rotate(0deg)`, opacity: 0 },
        { transform: `scale(${from + 0.3}) rotate(${turn * 0.4}deg)`, opacity: 1, offset: 0.12 },
        { transform: `scale(0.94) rotate(${turn * 0.85}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translateY(12px) scale(1.06) rotate(${turn}deg)`, opacity: 0 }
    ], { duration, delay, easing: 'cubic-bezier(0.12, 0.72, 0.3, 1)' });
}

/** One ready-painted picture, centred on the stars and moved along its own path. */
function throwPicture(layer, origin, sprite, size, frames, timing) {
    if (!hasSprite(sprite)) return;
    run(spawn(layer, 'aw-fx-sheet', origin.x, origin.y, {
        width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px 0 0 ${-size / 2}px`, backgroundImage: `var(--fx-${sprite})`
    }), frames, timing);
}

/** The virtue's own gesture around the pressed star: the same picture for a spark and a supernova, only bigger. */
function throwVirtue(layer, origin, virtue, show) {
    for (const { sprite, size, frames, ...timing } of virtueGesturePieces(virtue, show, window.innerWidth)) {
        throwPicture(layer, origin, sprite, size, frames, timing);
    }
}

function throwRing(layer, origin, color, { size = 1, delay = 0, duration = 620 } = {}) {
    const ring = spawn(layer, 'aw-fx-ring', origin.x, origin.y, { borderColor: color });
    run(ring, [
        { transform: 'translate(-50%, -50%) scale(0.15)', opacity: 1 },
        { transform: `translate(-50%, -50%) scale(${size})`, opacity: 0 }
    ], { duration, delay, easing: 'cubic-bezier(0.1, 0.6, 0.3, 1)' });
}

function throwRays(layer, origin, pace) {
    const core = spawn(layer, 'aw-fx-core', origin.x, origin.y);
    run(core, [
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -50%) scale(2)', opacity: 0 }
    ], { duration: 820 * pace, easing: 'ease-out' });
    if (!hasSprite('rays')) return;
    const rays = spawn(layer, 'aw-fx-sheet aw-fx-sheet--rays', origin.x, origin.y, { backgroundImage: 'var(--fx-rays)' });
    run(rays, [
        { transform: 'scale(0.15) rotate(0deg)', opacity: 0 },
        { transform: 'scale(1.05) rotate(24deg)', opacity: 1, offset: 0.25 },
        { transform: 'scale(1.4) rotate(70deg)', opacity: 0 }
    ], { duration: 1250 * pace, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
}

/** Warm light over the whole sky for a breath (one flat gradient that only fades). */
function skyGlow(layer, origin) {
    const glow = spawn(layer, 'aw-fx-glow', origin.x, origin.y);
    run(glow, [
        { transform: 'translate(-50%, -50%) scale(0.7)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 0 }
    ], { duration: 1300, easing: 'ease-out' });
}

function starRain(layer, box, sheets, pace) {
    if (!hasSprite('rain')) return;
    for (let i = 0; i < sheets; i += 1) {
        const el = spawn(layer, 'aw-fx-sheet aw-fx-sheet--rain', box.left + box.width / 2 + (i ? 26 : -26), box.top + 40, { backgroundImage: 'var(--fx-rain)' });
        const side = i ? -1 : 1;
        run(el, [
            { transform: `translateY(-70px) scale(${0.72 * side}, 0.72)`, opacity: 0 },
            { transform: `translateY(-20px) scale(${side}, 1)`, opacity: 1, offset: 0.25 },
            { transform: `translate(${side * 14}px, ${170 + i * 50}px) scale(${1.04 * side}, 1.04)`, opacity: 0 }
        ], { duration: (1250 + i * 260) * pace, delay: 120 + i * 170, easing: 'cubic-bezier(0.35, 0.1, 0.7, 0.9)' });
    }
}

function flyComets(layer, origin, target, show, onLand) {
    const n = show.comets;
    for (let i = 0; i < n; i += 1) {
        const el = spawn(layer, `aw-fx-comet aw-fx-comet--${show.tone}`, origin.x, origin.y, hasSprite(`comet-${show.tone}`) ? { backgroundImage: `var(--fx-comet-${show.tone})` } : {});
        const spread = n === 1 ? 26 : (i - (n - 1) / 2) * 92;
        const frames = cometKeyframes({ dx: target.x - origin.x, dy: target.y - origin.y, spread, lift: 74 + i * 20 });
        const anim = run(el, frames.map((f) => ({
            transform: `translate(${f.x}px, ${f.y}px) rotate(${f.deg}deg) scale(${f.scale})`, opacity: f.opacity, offset: f.offset
        })), { duration: 640 * show.pace, delay: i * 95 * show.pace, easing: 'linear' });
        if (anim) anim.finished.then(() => onLand?.(i, i === n - 1)).catch(quietly('ui/awardFx.js'));
    }
}

/** The last spark leaves the cloud for the hero's own star on the board. */
function sparkToBoard(layer, from, beadAt, bead, tone) {
    const el = spawn(layer, `aw-fx-comet aw-fx-comet--${tone}`, from.x, from.y, hasSprite(`comet-${tone}`) ? { backgroundImage: `var(--fx-comet-${tone})` } : {});
    const anim = run(el, cometKeyframes({ dx: beadAt.x - from.x, dy: beadAt.y - from.y, spread: (beadAt.x - from.x) * 0.2, lift: 26, from: 0.4, to: 0.3 }).map((f) => ({
        transform: `translate(${f.x}px, ${f.y}px) rotate(${f.deg}deg) scale(${(f.scale * 0.72).toFixed(3)})`, opacity: f.opacity, offset: f.offset
    })), { duration: 560, easing: 'linear' });
    anim?.finished.then(() => lightBoardStar(bead)).catch(quietly('ui/awardFx.js'));
}

/** The hero's star on the board catches light (the roll may have been redrawn, so find it again). */
function lightBoardStar(studentId) {
    const bead = document.querySelector(`.aw-roll__bead[data-roll-id="${CSS.escape(studentId)}"]`);
    if (!bead) return;
    bead.classList.add('is-just-lit');
    setTimeout(() => bead.classList.remove('is-just-lit'), 850);
}

function liftCard(card, hop) {
    const lift = card.querySelector('.aw-card__lift');
    if (!lift?.animate || !hop) return;
    lift.animate([
        { transform: 'none' },
        { transform: `translateY(${-13 * hop}px) scale(${1 + 0.05 * hop})`, offset: 0.35 },
        { transform: `translateY(${2.5 * hop}px) scale(${1 - 0.012 * hop})`, offset: 0.7 },
        { transform: 'none' }
    ], { duration: 460 + 300 * hop, easing: 'ease-out' });
    card.querySelector('.aw-portrait')?.animate?.([
        { transform: 'none' },
        { transform: `translateY(${-9 * hop}px) rotate(${-5 * hop}deg) scale(${1 + 0.09 * hop})`, offset: 0.4 },
        { transform: `rotate(${3 * hop}deg)`, offset: 0.7 },
        { transform: 'none' }
    ], { duration: 560 + 280 * hop, delay: 60, easing: 'ease-out' });
}

const FLARE = { 1: 'rgba(125, 211, 252, 0.85)', 2: 'rgba(216, 180, 254, 0.9)', 3: 'rgba(253, 224, 71, 0.95)' };

function flareCard(card, tier) {
    const halo = card.querySelector('.aw-cloud__halo');
    if (!halo?.animate) return;
    halo.style.setProperty('--awc-halo', FLARE[tier]);
    const anim = halo.animate([
        { opacity: 0, transform: 'scale(0.85)' },
        { opacity: 1, transform: 'scale(1.06)', offset: 0.28 },
        { opacity: 0.4, transform: 'scale(1.12)' }
    ], { duration: tier === 3 ? 1200 : 800, easing: 'ease-out' });
    const done = () => halo.style.removeProperty('--awc-halo');
    anim.onfinish = done;
    anim.oncancel = done;
}

function isCovered({ x, y }) {
    const top = document.elementFromPoint(Math.max(1, Math.min(window.innerWidth - 1, x)), Math.max(1, Math.min(window.innerHeight - 1, y)));
    return !top || !document.getElementById('app-screen')?.contains(top);
}

/** The show that is about to be drawn: the praise chosen for this tap joins it. */
let nextShow = null;

/** Puts the praise on the hero's cloud. False when it cannot be seen there (then it is a notice). */
export function sayAwardPraise(message) {
    if (!nextShow) return false;
    // In a fast run the stars speak for themselves: no text, and no pile of notices either.
    nextShow.title = nextShow.mode === 'dash' ? '' : message;
    return true;
}

/**
 * The award moment. Call before the card seals (the star button is still in place).
 * @param {HTMLElement} button the pressed star button
 * @param {number} starCount 1, 2 or 3
 * @param {string} [virtue] what the stars are for: it colours the sound and gives the burst its own gesture
 */
export function triggerAwardEffects(button, starCount, virtue) {
    const stars = Math.max(1, Math.min(3, Number(starCount) || 1));
    playAfterPaint(starSound(stars, virtue));

    const card = button?.closest?.('.student-cloud-card');
    const todayItem = card?.querySelector('.aw-tally__item--today');
    const now = performance.now();
    const recent = countRecentAwards(awardTimes, now);
    awardTimes.push(now);
    if (awardTimes.length > 12) awardTimes.shift();
    const show = planAwardShow({ stars, recent, lite: isLitePower(), slow: watch.slow, reduced: prefersReducedMotion(), virtue: hasGesture(virtue) });
    if (show.mode === 'still') {
        popElement(todayItem, 1.08);
        return;
    }

    const byHand = press?.button === button && now - press.at < 1500;
    const origin = byHand ? { x: press.x, y: press.y } : centerOf(button);
    // Pressed by the Quest Remote under a window: the class cannot see the cloud, so praise stays a notice.
    const inSight = byHand || !isCovered(origin);
    nextShow = inSight ? show : null;

    // The cloud seals in this same moment. The show is drawn on the next frame, where every place is read
    // in one go before anything is added, so the page is measured once.
    requestAnimationFrame(() => {
        nextShow = null;
        const sigil = todayItem?.querySelector('.aw-tally__sigil') || todayItem;
        const target = sigil?.isConnected ? centerOf(sigil) : { x: origin.x, y: origin.y - 120 };
        const studentId = card?.dataset.studentid || '';
        const bead = studentId ? document.querySelector(`.aw-roll__bead[data-roll-id="${CSS.escape(studentId)}"] .aw-roll__star`) : null;
        const beadAt = bead && isOnScreen(bead) ? centerOf(bead) : null;
        const cardBox = card && show.rain ? card.getBoundingClientRect() : null;
        const face = card?.querySelector('.aw-portrait')?.getBoundingClientRect();
        const labelAt = face
            ? { x: Math.max(150, Math.min(window.innerWidth - 150, face.left + face.width / 2)), y: Math.max(118, face.top) }
            : { x: origin.x, y: Math.max(118, origin.y - 60) };
        const others = show.wave && inSight ? readWaveClouds(card) : null;
        const layer = getLayer();
        const { pace, tone } = show;
        if (show.glow) skyGlow(layer, origin);
        if (show.rays) throwRays(layer, origin, pace);
        throwSparks(layer, origin, `dust-${show.sign ? virtue : tone}`, { size: [0, 210, 280, 340][show.tier], turn: 26, duration: 720 * pace });
        if (show.dust > 1) throwSparks(layer, origin, 'dust-gold', { size: 470, turn: -34, duration: 1000 * pace, delay: 70, from: 0.1 });
        if (show.twinkles) throwSparks(layer, origin, `twinkle-${tone}`, { size: show.tier === 3 ? 430 : 320, turn: 62, duration: 1080 * pace, delay: 50 });
        for (let i = 0; i < show.rings; i += 1) {
            throwRing(layer, origin, RING_TONES[tone][i], { size: 0.9 + show.tier * 0.3 + i * 0.5, delay: i * 100, duration: 600 * pace + i * 140 });
        }
        throwVirtue(layer, origin, virtue, show);
        if (others) {
            playAwardWave((...picture) => throwPicture(layer, origin, ...picture), { virtue, origin, clouds: others, light: show.wave === 'light' });
        }
        floatLabel(layer, labelAt, { label: show.label, title: show.title, star: tone });
        if (cardBox) starRain(layer, cardBox, show.rain, pace);
        if (card?.isConnected) {
            liftCard(card, show.hop);
            if (show.mode !== 'dash') flareCard(card, show.tier);
        }
        flyComets(layer, origin, target, show, (i, last) => {
            popElement(sigil, 1.3);
            if (i === 0) throwRing(layer, target, VIRTUE_RING[virtue] || RING_TONES[tone][0], { size: 0.5, duration: 380 });
            if (last && beadAt && show.mode !== 'dash') sparkToBoard(layer, target, beadAt, studentId, tone);
            else if (last && studentId) lightBoardStar(studentId);
        });
    });
    watchFrames();
}

const VIRTUE_TONE = { teamwork: '#8b5cf6', creativity: '#ec4899', respect: '#10b981', focus: '#f59e0b' };

/** Each virtue answers in its own way: friends circle, ideas pop, respect bows outward, focus gathers in. */
function virtueGesture(layer, at, reason, color) {
    const orb = (cls = '') => spawn(layer, `aw-fx-orb ${cls}`, at.x, at.y);
    const paint = (el) => { el.style.setProperty('--c', color); return el; };
    if (reason === 'teamwork') {
        [0, 180].forEach((turn) => run(paint(orb()), [
            { transform: `translate(-50%, -50%) rotate(${turn}deg) translateX(46px) scale(0.3)`, opacity: 0 },
            { transform: `translate(-50%, -50%) rotate(${turn + 150}deg) translateX(40px) scale(1)`, opacity: 1, offset: 0.35 },
            { transform: `translate(-50%, -50%) rotate(${turn + 360}deg) translateX(4px) scale(0.6)`, opacity: 0 }
        ], { duration: 640, easing: 'ease-in-out' }));
    } else if (reason === 'creativity') {
        [-34, 0, 34].forEach((dx, i) => run(paint(orb('aw-fx-orb--spark')), [
            { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${42 + (i === 1 ? 18 : 0)}px)) scale(1.15) rotate(40deg)`, opacity: 1, offset: 0.5 },
            { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% - ${34 + (i === 1 ? 18 : 0)}px)) scale(0.3) rotate(90deg)`, opacity: 0 }
        ], { duration: 620, delay: i * 55, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }));
    } else if (reason === 'respect') {
        [0, 130].forEach((delay, i) => throwRing(layer, at, i ? 'rgba(110, 231, 183, 0.9)' : 'rgba(16, 185, 129, 0.95)', { size: 0.62 + i * 0.2, delay, duration: 560 }));
    } else {
        const ring = spawn(layer, 'aw-fx-ring', at.x, at.y, { borderColor: 'rgba(245, 158, 11, 0.95)' });
        run(ring, [
            { transform: 'translate(-50%, -50%) scale(0.95)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(0.62)', opacity: 1, offset: 0.4 },
            { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 }
        ], { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
        run(paint(orb()), [
            { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0.9, offset: 0.65 },
            { transform: 'translate(-50%, -50%) scale(3.4)', opacity: 0 }
        ], { duration: 620, easing: 'ease-out' });
    }
}

/** The first notes of the virtue's tune (the stars answer them) and its own little gesture when it is picked. */
export function playVirtuePick(button, reason) {
    playAfterPaint(`virtue_${reason}`);
    if (prefersReducedMotion() || !button) return;
    const gem = button.querySelector('.aw-virtue__gem') || button;
    requestAnimationFrame(() => {
        if (gem.isConnected) virtueGesture(getLayer(), centerOf(gem), reason, VIRTUE_TONE[reason] || '#60a5fa');
    });
}

/**
 * Everyone in the room shines: once, as it happens. The line of light runs along the board, the clouds
 * in view hop one after another, and two shooting stars cross the sky. Never blocks a tap.
 */
export function playClassShines() {
    const tab = document.getElementById('award-stars-tab');
    const roll = tab?.querySelector('.aw-roll');
    if (!roll) return;
    playSound('award_whole');
    if (prefersReducedMotion()) return;
    roll.classList.add('is-just-complete');
    setTimeout(() => roll.classList.remove('is-just-complete'), 2600);
    const board = tab.querySelector('.aw-board');
    const boardAt = board && isOnScreen(board) ? centerOf(roll) : null;
    const seen = [...tab.querySelectorAll('.aw-card.is-afloat .aw-card__lift')].slice(0, 12);
    requestAnimationFrame(() => {
        seen.forEach((lift, i) => lift.animate?.([
            { transform: 'none' },
            { transform: 'translateY(-16px) scale(1.025)', offset: 0.4 },
            { transform: 'translateY(2px)', offset: 0.75 },
            { transform: 'none' }
        ], { duration: 720, delay: 260 + i * 90, easing: 'ease-out' }));
        const layer = getLayer();
        if (boardAt) {
            throwSparks(layer, boardAt, 'twinkle-gold', { size: 620, turn: 40, duration: 1500 });
            throwSparks(layer, boardAt, 'dust-gold', { size: 520, turn: -30, duration: 1300, delay: 90 });
        }
        if (!hasSprite('comet-gold')) return;
        const w = window.innerWidth;
        [[0.08, 0.3, 420], [0.42, 0.14, 900]].forEach(([x, y, delay]) => {
            const star = spawn(layer, 'aw-fx-comet aw-fx-comet--gold', w * x, window.innerHeight * y, { backgroundImage: 'var(--fx-comet-gold)' });
            run(star, [
                { transform: 'rotate(16deg) translateX(0) scale(0.7)', opacity: 0 },
                { transform: `rotate(16deg) translateX(${w * 0.12}px) scale(1.5)`, opacity: 1, offset: 0.25 },
                { transform: `rotate(16deg) translateX(${w * 0.52}px) scale(1)`, opacity: 0 }
            ], { duration: 1150, delay, easing: 'cubic-bezier(0.3, 0, 0.5, 1)' });
        });
    });
}

// ───────────── Away <-> here: the cloud turns ─────────────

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

export function isOnScreen(el) {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth && r.width > 0;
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
        arrive(card.querySelector('.aw-desk'), 260, 'translateY(-10px) scale(0.94)');
        arrive(card.querySelector('.aw-desk__dream'), 460, 'scale(0.3) rotate(-40deg)');
        arrive(card.querySelector('.aw-desk__arrive'), 560, 'translateY(8px) scale(0.92)');
        arrive(card.querySelector('.aw-desk__next'), 700, 'translateY(6px)');
    } else {
        card.querySelectorAll('.aw-virtues > *').forEach((el, i) => arrive(el, 280 + i * 60, 'translateY(10px) scale(0.9)'));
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

function rainShower(layer, cloudEl, count) {
    const r = cloudEl.getBoundingClientRect();
    for (let i = 0; i < count; i += 1) {
        const x = r.left + r.width * (0.2 + (0.6 * (i + Math.random() * 0.8)) / count);
        const y = r.top + r.height * (0.72 + Math.random() * 0.08);
        const drop = spawn(layer, 'aw-fx-drop', x, y);
        const fall = 46 + Math.random() * 44;
        run(drop, [
            { transform: 'translate(-50%, -50%) rotate(14deg) scaleY(0.4)', opacity: 0 },
            { transform: `translate(calc(-50% - ${fall * 0.12}px), calc(-50% + ${fall * 0.35}px)) rotate(14deg) scaleY(1)`, opacity: 0.95, offset: 0.3 },
            { transform: `translate(calc(-50% - ${fall * 0.25}px), calc(-50% + ${fall}px)) rotate(14deg) scaleY(0.7)`, opacity: 0 }
        ], { duration: 620 + Math.random() * 260, delay: 120 + Math.random() * 620, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' });
    }
}

function sleepyZs(layer, origin) {
    ['z', 'z', 'Z'].forEach((letter, i) => {
        const z = spawn(layer, 'aw-fx-zzz', origin.x + 18, origin.y - 10);
        z.textContent = letter;
        const size = 0.7 + i * 0.25;
        run(z, [
            { transform: `translate(-50%, -50%) scale(${size * 0.4}) rotate(-12deg)`, opacity: 0 },
            { transform: `translate(calc(-50% + ${10 + i * 8}px), calc(-50% - ${22 + i * 6}px)) scale(${size}) rotate(6deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(calc(-50% + ${28 + i * 14}px), calc(-50% - ${62 + i * 12}px)) scale(${size * 1.08}) rotate(-8deg)`, opacity: 0 }
        ], { duration: 1500, delay: 200 + i * 260, easing: 'ease-out' });
    });
}

function cloudsPart(layer, origin) {
    [-1, 1].forEach((side) => {
        const puff = spawn(layer, 'aw-fx-puff', origin.x, origin.y);
        run(puff, [
            { transform: 'translate(-50%, -50%) scale(0.9)', opacity: 0.95 },
            { transform: `translate(calc(-50% + ${side * 70}px), calc(-50% - 6px)) scale(1.15)`, opacity: 0.75, offset: 0.45 },
            { transform: `translate(calc(-50% + ${side * 118}px), calc(-50% - 10px)) scale(1.3)`, opacity: 0 }
        ], { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    });
}

const HERE_TIER = { spread: [46, 104], colors: ['#fefce8', '#fde047', '#fbbf24', '#86efac', '#6ee7b7'] };

/**
 * A cloud has just turned: grey and rainy when a hero is marked away, sunny again when
 * they are back. Call right after the new cloud is in the page. Transform and opacity only.
 * @param {HTMLElement} card the fresh .student-cloud-card
 * @param {{ toAbsent: boolean, wasPalette: object|null, cloud: string }} turn
 */
export function playAttendanceTurn(card, turn) {
    if (!card?.isConnected) return;
    const reduce = prefersReducedMotion();
    meltOldCloud(card, turn, reduce ? 280 : 950);
    settleCloudContent(card, turn.toAbsent, reduce);
    if (reduce || !isOnScreen(card)) return;

    swayCard(card, turn.toAbsent);
    const lite = isLitePower();
    const layer = getLayer();
    const portrait = card.querySelector('.aw-portrait') || card;
    const origin = centerOf(portrait);
    if (turn.toAbsent) {
        const cloudEl = card.querySelector('.aw-cloud');
        if (cloudEl) rainShower(layer, cloudEl, lite ? 6 : 12);
        sleepyZs(layer, { x: origin.x + portrait.getBoundingClientRect().width * 0.35, y: origin.y - portrait.getBoundingClientRect().height * 0.3 });
    } else {
        cloudsPart(layer, origin);
        sunburst(layer, origin, 0.72);
        burstSparks(layer, origin, HERE_TIER, lite ? 8 : 16);
        floatLabel(layer, origin, { star: 'here', label: 'Here!' });
    }
}
