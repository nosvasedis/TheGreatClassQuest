// Award Stars: every press has its own small answer, and what was pressed leads to what it opens.
// The heart leaves its button and swells into the Hero's Boon balloon; the two stars of the Teacher Boon
// button fly into that window's sky; the sun of "Welcome back!" climbs into the welcome scene. The moon and
// the sun of the attendance buttons travel in ui/awardAttendanceFx.js.
// Nothing here decides or saves anything, and a press never waits: windows open at most 190 ms later so the
// eye can follow, and at once for the Quest Remote. Which thing is which: features/awardPressPlan.mjs.
// Styles: styles/award_press.css. Transform and opacity only.

import '../styles/award_press.css';
import { leadPlan, pressOf } from '../features/awardPressPlan.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import * as state from '../state.js';
import { arcFrames, expectWelcome, hangCharm, noteAttendancePress } from './awardAttendanceFx.js';
import {
    centerOf, flyComet, getLayer, isLitePower, isOnScreen, popElement, prefersReducedMotion, run, spawn, throwPicture, throwRing
} from './awardFx.js';

const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const move = (el, frames, duration, more = {}) => el?.animate?.(frames, { duration, easing: 'ease-out', ...more });
const wait = (ms) => (ms ? new Promise((resolve) => { setTimeout(resolve, ms); }) : Promise.resolve());

// ───────────── A pressed thing that travels ─────────────

/** Lifts a picture off its button. It stays in the air until it is sent on (`flyTo`) or let down (`sink`). */
function liftCharm(source, charm, plan, { up = 24, grow = 1.45 } = {}) {
    const box = source.getBoundingClientRect();
    const home = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const w = Math.max(box.width, 20);
    const layer = getLayer();
    // Hung at twice the size and shown at half: it stays sharp when it grows.
    const el = hangCharm(layer, charm, { ...home, w: w * 2 });
    const at = plan.hold ? { x: 0, y: -up, s: grow / 2 } : { x: 0, y: 0, s: 0.5 };
    source.classList.add('is-charm-away');
    const settle = () => source.classList.remove('is-charm-away');
    const safety = setTimeout(() => { settle(); el.remove(); }, 12000);
    move(el, [
        { transform: 'scale(0.42)' },
        { transform: `translate(0px, ${at.y * 1.15}px) scale(${at.s * 1.08})`, offset: 0.7 },
        { transform: `translate(0px, ${at.y}px) scale(${at.s})` }
    ], Math.max(plan.hold, 1), { fill: 'both', easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });

    /** Sends it to a point on the screen, `size` px wide there. Resolves when it lands. */
    const flyTo = (target, { size, lift = 90, turn = 0, delay = 0, trail = charm } = {}) => {
        const to = { x: target.x - home.x, y: target.y - home.y, s: size / (w * 2) };
        for (let i = 0; i < plan.trail; i += 1) {
            const dust = hangCharm(layer, trail, { ...home, w: 17 - i * 1.5 });
            run(dust, arcFrames({ from: { ...at, s: 1 }, to: { ...to, s: 0.3 }, lift: lift - 14 + i * 7, turn: 120 })
                .map((f) => ({ ...f, opacity: f.offset < 0.06 ? 0 : 0.95 - f.offset ** 2 })), { duration: plan.fly, delay: delay + 60 + i * 55, easing: 'linear' });
        }
        const flight = move(el, arcFrames({ from: at, to, lift, turn }), plan.fly, { delay, fill: 'both', easing: 'linear' });
        const land = () => { clearTimeout(safety); el.remove(); settle(); };
        return (flight?.finished || Promise.resolve()).catch(() => {}).then(land);
    };

    /** Nothing opened: it comes home. */
    const sink = () => {
        clearTimeout(safety);
        const back = move(el, [{ transform: `translate(0px, ${at.y}px) scale(${at.s})` }, { transform: 'scale(0.5)' }], 300, { fill: 'both', easing: 'ease-in' });
        (back?.finished || Promise.resolve()).catch(() => {}).then(() => { el.remove(); settle(); });
    };

    /** Up in a wide arc and out of sight: the scene that follows takes over. */
    const soar = (target, size, duration) => {
        clearTimeout(safety);
        const frames = arcFrames({ from: at, to: { x: target.x - home.x, y: target.y - home.y, s: size / (w * 2) }, lift: 150, turn: 360 });
        const flight = move(el, frames.map((f) => ({ ...f, opacity: f.offset < 0.8 ? 1 : 1 - (f.offset - 0.8) / 0.2 })), duration, { fill: 'both', easing: 'linear' });
        (flight?.finished || Promise.resolve()).catch(() => {}).then(() => { el.remove(); settle(); });
    };
    return { el, home, flyTo, sink, soar };
}

/** Where something will rest once its window has finished arriving: the arrival is a transform, and this does not see it. */
function restingBox(el) {
    let x = 0;
    let y = 0;
    for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

const isOpen = (id) => Boolean(document.getElementById(id)?.classList.contains('hidden') === false);
let leading = false;

/** Shows the pressed things, opens the window, and answers whether it did open. */
async function openAfter(plan, open, id, valid) {
    leading = true;
    try {
        await wait(plan.hold);
        if (!valid()) return false;
        await open();
        return isOpen(id);
    } finally {
        leading = false;
    }
}

function scopeOf(button) {
    const classId = state.get('globalSelectedClassId');
    const tab = button?.closest('.app-tab');
    return () => classId === state.get('globalSelectedClassId') && (!button || button.isConnected) && (!tab || (tab.isConnected && !tab.classList.contains('hidden')));
}

/** The heart rises, and becomes the balloon of the Hero's Boon window. */
export async function leadToHeroBoon(event, button, open) {
    if (leading) return;
    const plan = leadPlan({ reduced: prefersReducedMotion(), lite: isLitePower(), quick: event?.isTrusted === false });
    const heart = button.querySelector('.aw-boon__heart');
    // A heart at rest opens nothing: the app says why, the heart only sighs.
    if (plan.still || !heart || !button.classList.contains('aw-boon--ready')) { await open(); return; }
    const lifted = liftCharm(heart, 'heart', plan);
    throwRing(getLayer(), lifted.home, 'rgba(251, 113, 133, 0.85)', { size: 0.62, duration: 520 });
    let opened = false;
    try { opened = await openAfter(plan, open, 'bestow-boon-modal', scopeOf(button)); } catch (error) { lifted.sink(); throw error; }
    const balloon = document.querySelector('#bestow-boon-modal .pb-balloon');
    if (!opened || !balloon) { lifted.sink(); return; }

    const box = restingBox(balloon);
    const drop = new DOMMatrix(getComputedStyle(balloon).transform).m42;
    const target = { x: box.x + box.w / 2, y: box.y + box.h * 0.38 + drop };
    const waiting = balloon.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 9000 });
    await lifted.flyTo(target, { size: box.w * 0.46, lift: 70, turn: 0 });
    waiting.cancel();
    balloon.style.transformOrigin = '50% 38%';
    const swell = move(balloon, [
        { scale: '0.3', opacity: 0.6 },
        { scale: '1.09', opacity: 1, offset: 0.5 },
        { scale: '0.97', offset: 0.76 },
        { scale: '1' }
    ], 720);
    if (swell) swell.onfinish = () => { balloon.style.transformOrigin = ''; };
    if (!isOpen('bestow-boon-modal')) return;
    const layer = getLayer();
    throwPicture(layer, target, 'dust-creativity', 330, [
        { transform: 'scale(0.25)', opacity: 0 }, { transform: 'scale(0.85) rotate(12deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.1) rotate(22deg)', opacity: 0 }
    ], { duration: 780, easing: 'ease-out' });
}

/** The button's two stars fly to their places in the Teacher Boon sky. */
export async function leadToTeacherBoon(event, open) {
    if (leading) return;
    const button = document.getElementById('open-teacher-boon-btn');
    const plan = leadPlan({ reduced: prefersReducedMotion(), lite: isLitePower(), quick: event?.isTrusted === false });
    const stars = [...(button?.querySelectorAll('.aw-tboon__star') || [])];
    if (plan.still || stars.length < 2) { await open(); return; }
    const lifted = stars.map((star, i) => liftCharm(star, 'star', plan, { up: 15 + i * 9, grow: 1.3 }));
    let opened = false;
    try { opened = await openAfter(plan, open, 'teacher-boon-modal', scopeOf(button)); } catch (error) { lifted.forEach((s) => s.sink()); throw error; }
    const shell = document.getElementById('teacher-boon-shell');
    const places = [...document.querySelectorAll('#teacher-boon-stars .tb-star')];
    if (!opened || places.length < 2) { lifted.forEach((s) => s.sink()); return; }

    shell.classList.add('is-awaiting-stars');
    const boxes = places.map(restingBox);
    await Promise.all(lifted.map((star, i) => star.flyTo(
        { x: boxes[i].x + boxes[i].w / 2, y: boxes[i].y + boxes[i].h / 2 }, { size: boxes[i].w, lift: 40 + i * 50, turn: i ? 360 : -360, delay: i * 90 }
    )));
    shell.classList.remove('is-awaiting-stars');
    if (!isOpen('teacher-boon-modal')) return;
    places.forEach((place, i) => {
        popElement(place, 1.3);
        throwRing(getLayer(), { x: boxes[i].x + boxes[i].w / 2, y: boxes[i].y + boxes[i].h / 2 }, 'rgba(255, 232, 150, 0.95)', { size: 0.8, duration: 620 });
    });
}

/**
 * The sun leaves the "Welcome back!" button and waits over the hero while the gift is saved.
 * `go()` as the scene opens, `fizzle()` if it does not (safe after go()).
 */
export function leadToWelcome(button) {
    expectWelcome(button?.closest('.student-cloud-card')?.dataset.studentid);
    const plan = leadPlan({ reduced: prefersReducedMotion(), lite: isLitePower() });
    const sun = button?.querySelector('.aw-desk__sun');
    if (plan.still || !sun) return { go() {}, fizzle() {} };
    const face = button.closest('.student-cloud-card')?.querySelector('.aw-portrait')?.getBoundingClientRect();
    const from = sun.getBoundingClientRect();
    // It climbs until it stands beside the hero's face.
    const up = face ? Math.max(34, from.top + from.height / 2 - (face.top + face.height * 0.45)) : 34;
    const lifted = liftCharm(sun, 'sun', { ...plan, hold: 620 }, { up, grow: 1.35 });
    const layer = getLayer();
    throwRing(layer, lifted.home, 'rgba(255, 226, 130, 0.95)', { size: 1, duration: 620 });
    let done = false;
    // Light from where the sun left spreads over the cloud.
    if (face) {
        const x = face.left + face.width / 2;
        const y = face.top + face.height;
        run(spawn(layer, 'aw-fx-shine', x, y, { width: '26rem', height: '26rem', margin: '-13rem 0 0 -13rem' }), [
            { transform: 'scale(0.3)', opacity: 0 }, { transform: 'scale(0.8)', opacity: 0.7, offset: 0.4 }, { transform: 'scale(1.1)', opacity: 0 }
        ], { duration: 1100, delay: 120, easing: 'ease-out' });
    }
    const forget = () => expectWelcome('', 0);
    return {
        go() {
            if (done) return;
            done = true;
            // It goes down behind the hill where the scene's own sun is about to rise.
            lifted.soar({ x: window.innerWidth / 2, y: window.innerHeight * 0.93 }, 150, 880);
        },
        fizzle() {
            if (done) return;
            done = true;
            forget();
            lifted.sink();
        }
    };
}

// ───────────── A small answer for everything else ─────────────

const charmUp = (from, charm, { dx = 0, dy = -46, w = 20, delay = 0, duration = 820, turn = 40 } = {}) => {
    run(hangCharm(getLayer(), charm, { ...from, w }), [
        { transform: 'scale(0.3)', opacity: 0 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.55}px) scale(1.1) rotate(${turn * 0.4}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.8) rotate(${turn}deg)`, opacity: 0 }
    ], { duration, delay, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
};

const hop = (el, height = 8, turn = 0) => move(el, [
    { transform: 'none' }, { transform: `translateY(${-height}px) rotate(${turn}deg) scale(1.08)`, offset: 0.4 },
    { transform: `translateY(2px) rotate(${-turn / 3}deg) scale(0.98)`, offset: 0.75 }, { transform: 'none' }
], 520);

const ANSWERS = {
    // The heart at rest sighs; the ready one travels (leadToHeroBoon).
    heart(el) {
        if (el.classList.contains('aw-boon--ready')) return;
        move(el.querySelector('.aw-boon__heart'), [
            { transform: 'none' }, { transform: 'rotate(-10deg) scale(0.94)', offset: 0.25 }, { transform: 'rotate(8deg) scale(0.94)', offset: 0.5 },
            { transform: 'rotate(-4deg) translateY(3px) scale(0.92)', offset: 0.75 }, { transform: 'none' }
        ], 560);
    },
    attend: noteAttendancePress,
    // Taken back: today's stars leave the seal and wind into the arrow.
    undo(el, card) {
        const at = centerOf(el);
        move(el.querySelector('.aw-charm'), [{ transform: 'none' }, { transform: 'rotate(-360deg)' }], 760, { easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' });
        const tier = card?.querySelector('.aw-seal__tier, .aw-seal__row');
        const count = Math.min(5, Math.max(1, Math.round(Number(card?.querySelector('[id^="today-stars"]')?.textContent) || 1)));
        if (tier) {
            const box = tier.getBoundingClientRect();
            for (let i = 0; i < count; i += 1) {
                const home = { x: box.left + (box.width * (i + 0.5)) / count, y: box.top + box.height / 2 };
                run(hangCharm(getLayer(), 'star', { ...home, w: 30 }), arcFrames({ from: { x: 0, y: 0, s: 1.15 }, to: { x: at.x - home.x, y: at.y - home.y, s: 0.3 }, lift: 34, turn: -420 })
                    .map((f) => ({ ...f, opacity: f.offset > 0.85 ? 0.2 : 1 })), { duration: 640, delay: i * 85, easing: 'linear' });
            }
        }
        throwRing(getLayer(), at, 'rgba(244, 114, 132, 0.8)', { size: 0.5, delay: 520, duration: 420 });
    },
    // Putting a virtue down again: its light folds back in. (Picking one: ui/awardFx.js playVirtuePick.)
    virtue(el) {
        if (!el.classList.contains('active')) return;
        run(spawn(getLayer(), 'aw-fx-ring', ...Object.values(centerOf(el)), { borderColor: getComputedStyle(el).getPropertyValue('--v') || '#a78bfa' }), [
            { transform: 'translate(-50%, -50%) scale(0.8)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.9, offset: 0.4 },
            { transform: 'translate(-50%, -50%) scale(0.12)', opacity: 0 }
        ], { duration: 380, easing: 'ease-in' });
    },
    // Today: the sun comes up. Month: the moon rocks and lets three stars go. Total: a star goes round.
    sun(el) {
        const sigil = el.querySelector('.aw-tally__sigil');
        const at = centerOf(sigil);
        move(sigil, [{ transform: 'translateY(9px) scale(0.7)' }, { transform: 'translateY(-4px) scale(1.3)', offset: 0.5 }, { transform: 'none' }], 640);
        throwPicture(getLayer(), at, 'rays', 130, [
            { transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.15) rotate(48deg)', opacity: 0 }
        ], { duration: 760, easing: 'ease-out' });
    },
    moon(el) {
        const sigil = el.querySelector('.aw-tally__sigil');
        const at = centerOf(sigil);
        move(sigil, [{ transform: 'none' }, { transform: 'rotate(-24deg) scale(1.16)', offset: 0.28 }, { transform: 'rotate(16deg) scale(1.12)', offset: 0.6 }, { transform: 'none' }], 780, { easing: 'ease-in-out' });
        [-24, 4, 30].forEach((dx, i) => charmUp(at, 'star', { dx, dy: -34 - (i % 2) * 14, w: 13, delay: i * 70 }));
    },
    total(el) {
        const sigil = el.querySelector('.aw-tally__sigil');
        const box = el.getBoundingClientRect();
        move(sigil, [{ transform: 'none' }, { transform: 'rotate(200deg) scale(1.24)', offset: 0.5 }, { transform: 'rotate(360deg)' }], 800, { easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
        flyComet({ x: box.left + 8, y: box.top + box.height * 0.7 }, { x: box.right + 6, y: box.top - 8 }, 'gold', { lift: 16, scale: 0.5 });
    },
    purse(el) {
        const coin = el.querySelector('.aw-purse__coin');
        move(coin, [
            { transform: 'none' }, { transform: 'translateY(-26px) rotateY(540deg) scale(1.3)', offset: 0.5 }, { transform: 'translateY(0) rotateY(1080deg)', offset: 0.9 },
            { transform: 'translateY(-3px) rotateY(1080deg)', offset: 0.95 }, { transform: 'rotateY(1080deg)' }
        ], 760, { easing: 'ease-in-out' });
        move(el, [{ transform: 'none', offset: 0.85 }, { transform: 'scale(1.06, 0.94)', offset: 0.92 }, { transform: 'none' }], 860);
    },
    familiar(el) {
        hop(el, 14, -6);
        const at = centerOf(el);
        [-12, 12].forEach((dx, i) => charmUp({ x: at.x, y: at.y - 12 }, 'heart', { dx, dy: -44 - i * 8, w: 15, delay: 120 + i * 110, turn: dx }));
    },
    // The portrait already flies into the Hero Stage; its ring lets it go.
    face(el) {
        move(el.querySelector('.aw-portrait__ring'), [{ transform: 'none' }, { transform: 'rotate(150deg) scale(1.1)', offset: 0.5 }, { transform: 'rotate(360deg)' }], 760);
        throwRing(getLayer(), centerOf(el), 'rgba(255, 255, 255, 0.95)', { size: 1.05, duration: 560 });
    },
    honour(el) {
        hop(el, 6, -3);
        move(el.querySelector('.aw-charm'), [{ transform: 'none' }, { transform: 'scale(1.6) rotate(-16deg)', offset: 0.4 }, { transform: 'none' }], 620, { easing: SPRING });
    },
    seal(el) {
        el.querySelectorAll('.aw-seal__row i, .aw-seal__tier').forEach((star, i) => move(star, [
            { transform: 'none' }, { transform: 'translateY(-11px) rotate(36deg) scale(1.2)', offset: 0.4 }, { transform: 'rotate(72deg)' }
        ], 560, { delay: i * 80 }));
        move(el.querySelector('.aw-seal__gem'), [{ transform: 'none' }, { transform: 'rotate(-9deg) scale(1.08)', offset: 0.35 }, { transform: 'none' }], 520, { easing: SPRING });
    },
    // The lesson window's calendar leaf turns over.
    lesson(el) {
        move(el.querySelector('.aw-lesson__pic'), [{ transform: 'none' }, { transform: 'translateY(-5px) rotateY(180deg) scale(1.2)', offset: 0.5 }, { transform: 'rotateY(360deg)' }], 620);
    },
    // A star on the board sends a comet to the hero's own cloud (which then glows: ui/tabs/award.js).
    bead(el) {
        const star = el.querySelector('.aw-roll__star, .aw-roll__cloud');
        move(star, [{ transform: 'none' }, { transform: 'scale(1.9) rotate(72deg)', offset: 0.4 }, { transform: 'none' }], 520);
        const id = el.dataset.rollStudent;
        const face = id && document.querySelector(`.student-cloud-card[data-studentid="${CSS.escape(id)}"] .aw-portrait`);
        if (face && isOnScreen(face)) flyComet(centerOf(el), centerOf(face), 'gold', { lift: 30, scale: 0.8 });
    },
    crest(el) {
        move(el.querySelector('.aw-board__crest-star'), [{ transform: 'none' }, { transform: 'rotate(180deg) scale(1.3)', offset: 0.5 }, { transform: 'rotate(360deg)' }], 860, { easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
        throwPicture(getLayer(), centerOf(el), 'dust-gold', 210, [
            { transform: 'scale(0.25)', opacity: 0 }, { transform: 'scale(0.9) rotate(14deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.1) rotate(26deg)', opacity: 0 }
        ], { duration: 820, delay: 160, easing: 'ease-out' });
    },
    // The chosen class's cloud puffs apart as its own sky blows in.
    class(el) {
        const at = centerOf(el);
        for (const side of [-1, 1]) {
            run(hangCharm(getLayer(), 'cloud', { x: at.x + side * 34, y: at.y, w: 150 }), [
                { transform: 'scale(0.7)', opacity: 0 }, { transform: `translate(${side * 24}px, -6px) scale(1)`, opacity: 0.95, offset: 0.3 },
                { transform: `translate(${side * 130}px, -24px) scale(1.15)`, opacity: 0 }
            ], { duration: 860, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
        }
        hop(el.querySelector('.aw-class-cloud__logo'), 16, 8);
    },
    dock(el) {
        const step = Number(el.dataset.dockStep) || 0;
        move(el.querySelector('i') || el, [{ transform: 'none' }, { transform: step ? `translateX(${step * 7}px) scale(1.15)` : 'scale(1.35)', offset: 0.4 }, { transform: 'none' }], 340, { easing: SPRING });
    },
    // The cloud itself is soft: it gives a little under the finger.
    cloud(card) {
        move(card.querySelector('.aw-card__lift'), [
            { transform: 'none' }, { transform: 'scale(1.018, 0.974) translateY(4px)', offset: 0.3 }, { transform: 'scale(0.994, 1.014) translateY(-3px)', offset: 0.65 }, { transform: 'none' }
        ], 520, { easing: 'ease-in-out' });
    }
};

/** One listener for the whole tab, ahead of the ones that do the work, so it sees the page before they change it. */
export function bindAwardPresses(tab) {
    if (!tab || tab.dataset.pressesBound) return;
    tab.dataset.pressesBound = '1';
    // The window behind a heart is fetched as the pointer nears it, so the heart never waits in the air.
    tab.addEventListener('pointerover', (event) => {
        if (tab.dataset.boonWarm || !event.target.closest?.('.aw-boon--ready')) return;
        tab.dataset.boonWarm = '1';
        import('./modals/rankings.js').catch(quietly('ui/awardPress.js'));
    }, { passive: true });
    tab.addEventListener('click', (event) => {
        const press = pressOf(event.target);
        const answer = press && ANSWERS[press.kind];
        if (!answer || prefersReducedMotion()) return;
        try {
            answer(press.el, press.el.closest('.student-cloud-card'));
        } catch (error) {
            quietly('ui/awardPress.js')(error); // a press must always do its work
        }
    }, true);
}
