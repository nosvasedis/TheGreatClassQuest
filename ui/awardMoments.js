// Award Stars: the two big moments after an award.
// - The Hero's Boon: over the meadow of its window (ui/modals/heroBoonView.mjs), a classmate's heart flies
//   to the receiver's balloon, opens into a wreath of hearts and lifts it. It starts on the tap and waits over the receiver until the save
//   answers, so a refused boon fades instead of celebrating.
// - The Hero of the Day bonus: under a night sky the crown falls onto the hero, a gold laurel grows
//   around them, and the bonus star flies home into today's tally.
// Everything is transform and opacity on small elements in the shared award layer
// (ui/awardFx.js); glows are pre-drawn gradients. Reduced motion keeps only sound and the
// notification; weak laptops get fewer particles. The notification waits until the stage is empty.
// Styles: styles/award_moments.css (.amx-*), loaded with this module.
// Sounds: utils/awardSound/ (the beats they share: MOMENT_BEATS in cues.mjs).

import '../styles/award_stars.css';
import { quietly } from '../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import '../styles/award_moments.css';
import { playSound } from '../audio.js';
import { MOMENT_BEATS } from '../utils/awardSound/cues.mjs';
import { notify } from './effects.js';
import { takeStage, whenStageClears } from './awardStage.mjs';
import { formatBoonStars } from './boonSponsorPicker.js';
import { balloonSvg } from './modals/heroBoonView.mjs';
import { boonMeadowSvg } from './boonMeadow.mjs';
import { PEER_BOON_BASE_STARS } from '../features/heroClasses.js';
import { getLayer, prefersReducedMotion, isLitePower, centerOf, spawn, run, popElement, isOnScreen } from './awardFx.js';
import { heroFaceAttr } from './core/heroFace.mjs';

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'Hero';

/** An animation that stays on its element (the scene removes everything at the end). */
function hold(el, keyframes, options) {
    return el?.animate?.(keyframes, { fill: 'both', ...options }) || null;
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** One fixed scene inside the award layer; removing it removes every piece at once. */
function openScene(kind) {
    const scene = spawn(getLayer(), `amx-scene amx-scene--${kind}`, 0, 0);
    scene.amxLeave = takeStage();
    return scene;
}

function closeScene(scene, duration = 420) {
    if (!scene) return;
    scene.amxLeave();
    if (!scene.isConnected) return;
    const anim = scene.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-in', fill: 'forwards' });
    if (anim) anim.finished.then(() => scene.remove()).catch(() => scene.remove());
    else scene.remove();
}

/** Leaves (or hearts) set around a portrait, growing in one after the other from the bottom up. */
function wreathHtml(kind, count, from, step) {
    return `<span class="amx-wreath amx-wreath--${kind}">${Array.from({ length: count * 2 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const n = Math.floor(i / 2);
        const angle = side * (168 - n * (kind === 'laurel' ? 138 : 168) / (count - 1));
        return `<i style="--a:${angle.toFixed(1)}deg;--s:${side};--w:${Math.round((from + n * step) * 1000)}ms"></i>`;
    }).join('')}</span>`;
}

function faceHtml(person) {
    const face = person?.avatar
        ? `<img src="${esc(person.avatar)}" alt="" decoding="async">`
        : `<b${heroFaceAttr(person?.id || person?.studentId)}>${esc(String(person?.name || '?').charAt(0).toUpperCase())}</b>`;
    return `<span class="amx-medal__face">${face}</span>`;
}

function heartBurst(parent, at, count, { spread = [70, 170], rise = 120, kinds = ['rose', 'pink', 'white'], delay = 0 } = {}) {
    for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        const dist = spread[0] + Math.random() * (spread[1] - spread[0]);
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist * 0.8;
        const size = 0.55 + Math.random() * 0.75;
        const tilt = (Math.random() - 0.5) * 50;
        const heart = spawn(parent, `amx-heart amx-heart--${kinds[i % kinds.length]}`, at.x, at.y);
        run(heart, [
            { transform: `translate(-50%, -50%) scale(0.2) rotate(0deg)`, opacity: 0 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${size * 1.15}) rotate(${tilt}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy - rise}px)) scale(${size * 0.7}) rotate(${-tilt}deg)`, opacity: 0 }
        ], { duration: 1300 + Math.random() * 700, delay: delay + Math.random() * 120, easing: 'cubic-bezier(0.15, 0.7, 0.35, 1)' });
    }
}

function twinkles(parent, at, count, radius, delay = 0) {
    for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = radius * (0.35 + Math.random() * 0.65);
        const t = spawn(parent, 'amx-twinkle', at.x + Math.cos(a) * r, at.y + Math.sin(a) * r);
        const s = 0.5 + Math.random() * 0.9;
        run(t, [
            { transform: 'translate(-50%, -50%) scale(0) rotate(0deg)', opacity: 0 },
            { transform: `translate(-50%, -50%) scale(${s}) rotate(45deg)`, opacity: 1, offset: 0.4 },
            { transform: 'translate(-50%, -50%) scale(0) rotate(90deg)', opacity: 0 }
        ], { duration: 700 + Math.random() * 400, delay: delay + Math.random() * 600, easing: 'ease-in-out' });
    }
}

function ring(parent, at, className, scale, duration, delay = 0) {
    const el = spawn(parent, `amx-ring ${className}`, at.x, at.y);
    run(el, [
        { transform: 'translate(-50%, -50%) scale(0.15)', opacity: 1 },
        { transform: `translate(-50%, -50%) scale(${scale})`, opacity: 0 }
    ], { duration, delay, easing: 'cubic-bezier(0.1, 0.6, 0.3, 1)' });
}

/** A point on the quadratic arc from a to b that rises `lift` px. */
function arcPoint(a, b, lift, t) {
    const cx = (a.x + b.x) / 2;
    const cy = Math.min(a.y, b.y) - lift;
    const u = 1 - t;
    return {
        x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
        y: u * u * a.y + 2 * u * t * cy + t * t * b.y
    };
}

// ───────────── The Hero's Boon ─────────────

/** The window's balloon under ids of its own: the window may still be fading out with the same drawing. */
const BALLOON = balloonSvg().replace(/(id="|#)pb-/g, '$1amxb-');

function cardFor(studentId) {
    if (!studentId) return null;
    return document.querySelector(`.student-cloud-card[data-studentid="${CSS.escape(studentId)}"]`);
}

/**
 * The boon leaves the giver the moment the teacher confirms.
 * @param {{ giver: {id, name, avatar}, receiver: {id, name, avatar}, origin?: {x, y} }} people
 * @returns {{ land: (result: {stars?: number}) => void, fizzle: () => void }}
 */
export function startBoonMoment({ giver, receiver, origin } = {}) {
    playSound('boon_launch');
    if (prefersReducedMotion()) {
        return {
            land: () => playSound('boon_land'),
            fizzle: () => playSound('boon_fizzle')
        };
    }

    const lite = isLitePower();
    const narrow = window.innerWidth < 640;
    const scene = openScene('boon');
    let settled = false;
    const giverName = esc(firstName(giver?.name));
    const receiverName = esc(firstName(receiver?.name));

    const figure = (person, name, role) => `<span class="amx-figure amx-figure--${role}">
            ${role === 'receiver' ? `<span class="amx-halo"></span><span class="amx-balloon">${BALLOON}</span>` : ''}
            <span class="amx-medal amx-medal--${role}">${faceHtml(person)}</span>
            <span class="amx-plate">${name}</span>
        </span>`;
    scene.innerHTML = `
        <span class="amx-meadow">${boonMeadowSvg()}</span>
        <span class="amx-boonstage">
            <span class="amx-title amx-title--boon"><small>A gift between classmates</small><strong>Hero’s Boon</strong></span>
            <span class="amx-pair">${figure(giver, giverName, 'giver')}${figure(receiver, receiverName, 'receiver')}</span>
            <span class="amx-words">
                <span class="amx-words__line"><b>${giverName}</b> is sending a boon to <b>${receiverName}</b></span>
            </span>
        </span>`;
    hold(scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });

    // The tap itself: a little puff of hearts from the button.
    if (origin) heartBurst(scene, origin, lite ? 5 : 9, { spread: [30, 80], rise: 60 });

    // Every place is read once, before anything flies.
    const giverEl = scene.querySelector('.amx-medal--giver');
    const receiverEl = scene.querySelector('.amx-medal--receiver');
    const stage = { giver: centerOf(giverEl), receiver: centerOf(receiverEl) };
    const medalRadius = receiverEl.offsetHeight / 2;

    // The giver's heart beats twice, then the boon heart rises out of it.
    hold(giverEl.querySelector('.amx-medal__face'), [
        { transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.15 }, { transform: 'scale(1)', offset: 0.3 },
        { transform: 'scale(1.08)', offset: 0.45 }, { transform: 'scale(1)', offset: 0.65 }, { transform: 'scale(1)' }
    ], { duration: 900, delay: 420, easing: 'ease-in-out' });

    const lift = narrow ? 46 : 70;
    const hover = { x: stage.receiver.x, y: stage.receiver.y - medalRadius - (narrow ? 26 : 34) };
    const heart = spawn(scene, 'amx-bigheart', stage.giver.x, stage.giver.y);
    const path = [];
    const steps = 16;
    for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const p = arcPoint(stage.giver, hover, lift, t);
        const tilt = Math.sin(t * Math.PI) * (hover.x > stage.giver.x ? 16 : -16);
        path.push({
            transform: `translate(calc(-50% + ${p.x - stage.giver.x}px), calc(-50% + ${p.y - stage.giver.y}px)) scale(${1 + Math.sin(t * Math.PI) * 0.25}) rotate(${tilt}deg)`,
            offset: 0.3 + t * 0.7
        });
    }
    const flight = hold(heart, [
        { transform: 'translate(-50%, -50%) scale(0.1)', opacity: 0, offset: 0 },
        { transform: 'translate(-50%, calc(-50% - 10px)) scale(1.25)', opacity: 1, offset: 0.14 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.24 },
        ...path.map((k) => ({ ...k, opacity: 1 }))
    ], { duration: 1900, delay: 900, easing: 'cubic-bezier(0.45, 0.05, 0.4, 1)' });

    // A trail of little hearts and sparkles that light up as the boon passes.
    const trailCount = lite ? 9 : 17;
    for (let i = 1; i <= trailCount; i += 1) {
        const t = i / (trailCount + 1);
        const p = arcPoint(stage.giver, hover, lift, t);
        const passAt = 900 + 1900 * (0.3 + t * 0.7 * 0.92);
        const bit = spawn(scene, i % 3 === 0 ? 'amx-twinkle' : `amx-heart amx-heart--${i % 2 ? 'pink' : 'white'} amx-heart--tiny`, p.x, p.y);
        run(bit, [
            { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 1, offset: 0.15 },
            { transform: 'translate(-50%, calc(-50% + 4px)) scale(0.9)', opacity: 0.85, offset: 0.55 },
            { transform: 'translate(-50%, calc(-50% + 22px)) scale(0.5)', opacity: 0 }
        ], { duration: 1500, delay: passAt, easing: 'ease-out' });
    }
    setTimeout(() => { if (scene.isConnected) playSound('boon_fly'); }, 1420);

    // Arrived and still saving: the heart hovers over the receiver and keeps beating.
    let beating = null;
    const arrived = flight ? flight.finished.catch(quietly('ui/awardMoments.js')) : wait(2800);
    arrived.then(() => {
        if (settled || !heart.isConnected) return;
        beating = hold(heart, [
            { transform: `translate(calc(-50% + ${hover.x - stage.giver.x}px), calc(-50% + ${hover.y - stage.giver.y}px)) scale(1)` },
            { transform: `translate(calc(-50% + ${hover.x - stage.giver.x}px), calc(-50% + ${hover.y - stage.giver.y - 6}px)) scale(1.12)`, offset: 0.2 },
            { transform: `translate(calc(-50% + ${hover.x - stage.giver.x}px), calc(-50% + ${hover.y - stage.giver.y}px)) scale(1)`, offset: 0.4 },
            { transform: `translate(calc(-50% + ${hover.x - stage.giver.x}px), calc(-50% + ${hover.y - stage.giver.y}px)) scale(1)` }
        ], { duration: 820, iterations: Infinity, easing: 'ease-in-out' });
    });
    const safety = setTimeout(() => api.fizzle(), 12000);

    const finish = (delay) => setTimeout(() => closeScene(scene, 520), delay);

    const api = {
        land(result = {}) {
            if (settled) return;
            settled = true;
            clearTimeout(safety);
            arrived.then(() => {
                if (!scene.isConnected) return;
                beating?.cancel();
                const dx = stage.receiver.x - stage.giver.x;
                const dy = stage.receiver.y - stage.giver.y;
                const hx = hover.x - stage.giver.x;
                const hy = hover.y - stage.giver.y;
                const dive = hold(heart, [
                    { transform: `translate(calc(-50% + ${hx}px), calc(-50% + ${hy}px)) scale(1)`, opacity: 1 },
                    { transform: `translate(calc(-50% + ${hx}px), calc(-50% + ${hy - 18}px)) scale(1.35)`, opacity: 1, offset: 0.35 },
                    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.35)`, opacity: 0.9 }
                ], { duration: 420, easing: 'cubic-bezier(0.55, 0, 0.75, 0.4)' });
                const burst = () => {
                    heart.remove();
                    playSound('boon_land');
                    const at = stage.receiver;
                    const flash = spawn(scene, 'amx-flash amx-flash--rose', at.x, at.y);
                    run(flash, [
                        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
                        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1, offset: 0.2 },
                        { transform: 'translate(-50%, -50%) scale(1.7)', opacity: 0 }
                    ], { duration: 900, easing: 'ease-out' });
                    ring(scene, at, 'amx-ring--rose', 2.4, 800);
                    ring(scene, at, 'amx-ring--gold', 3.2, 1050, 140);
                    heartBurst(scene, at, lite ? 12 : 26, { spread: [110, narrow ? 170 : 260], rise: 130, kinds: ['rose', 'pink', 'white', 'gold'] });
                    if (!lite) twinkles(scene, at, 12, 190, 100);
                    const loved = receiverEl.closest('.amx-figure');
                    loved.classList.add('is-loved');
                    // Kindness is what makes it rise.
                    hold(loved, [
                        { transform: 'none' }, { transform: 'translateY(1.4vh)', offset: 0.12 }, { transform: 'translateY(-7.5vh)' }
                    ], { duration: 2300, delay: 120, easing: 'cubic-bezier(0.35, 0, 0.3, 1)' });
                    receiverEl.insertAdjacentHTML('beforebegin', wreathHtml('hearts', lite ? 6 : 8, 0.12, 0.05));
                    hold(receiverEl.querySelector('.amx-medal__face'), [
                        { transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.3 },
                        { transform: 'scale(0.96)', offset: 0.6 }, { transform: 'scale(1.03)', offset: 0.8 }, { transform: 'scale(1)' }
                    ], { duration: 760, easing: 'ease-out' });
                    const stars = Number(result.stars);
                    const gift = esc(formatBoonStars(stars > 0 ? stars : PEER_BOON_BASE_STARS));
                    scene.querySelector('.amx-words').innerHTML = `<span class="amx-gift amx-gift--boon"><b>${gift}</b><i class="amx-gift__star"></i><span>for ${receiverName}, from ${giverName}</span></span>`;
                    showLoveOnCard(receiver?.id, lite, 2700);
                    finish(2700);
                };
                if (dive) dive.finished.then(burst).catch(burst);
                else burst();
            });
        },
        fizzle() {
            if (settled) return;
            settled = true;
            clearTimeout(safety);
            arrived.then(() => {
                if (!scene.isConnected) return;
                beating?.cancel();
                playSound('boon_fizzle');
                const hx = hover.x - stage.giver.x;
                const hy = hover.y - stage.giver.y;
                hold(heart, [
                    { transform: `translate(calc(-50% + ${hx}px), calc(-50% + ${hy}px)) scale(1) rotate(0deg)`, opacity: 1 },
                    { transform: `translate(calc(-50% + ${hx}px), calc(-50% + ${hy + 40}px)) scale(0.5) rotate(-18deg)`, opacity: 0 }
                ], { duration: 700, easing: 'ease-in' });
                finish(500);
            });
        }
    };
    return api;
}

/** After the boon lands: a soft shower of hearts over the receiver's cloud, if it is in view. */
function showLoveOnCard(studentId, lite, delay) {
    const card = cardFor(studentId);
    if (!card || !isOnScreen(card)) return;
    const portrait = card.querySelector('.aw-portrait') || card;
    const at = centerOf(portrait);
    setTimeout(() => {
        const layer = getLayer();
        heartBurst(layer, at, lite ? 6 : 12, { spread: [40, 110], rise: 90, kinds: ['rose', 'pink', 'white'] });
        popElement(card.querySelector('.aw-tally__item--month'), 1.14);
        popElement(portrait, 1.08);
    }, delay);
}

const heraldFace = (person, cls = '') => `<span class="amx-herald-face ${cls}">${person?.avatar
    ? `<img src="${esc(person.avatar)}" alt="" decoding="async">`
    : esc(String(person?.name || '?').charAt(0).toUpperCase())}</span>`;

/** The boon's notification in the app's normal notification stack, once the scene has left. */
export function announceBoon({ giverName, receiverName, giverAvatar = '', receiverAvatar = '', stars, patronGoldBack = 0 }) {
    const patron = patronGoldBack > 0
        ? `<span class="amx-herald-sub"><i class="fas fa-hand-holding-heart" aria-hidden="true"></i> Patron’s thanks: ${esc(firstName(giverName))} gets ${esc(patronGoldBack)} Gold back</span>`
        : '';
    whenStageClears(() => notify({
        type: 'praise',
        className: 'herald--boon',
        mood: 'love',
        title: 'Hero’s Boon',
        icon: `<span class="amx-herald-pair">${heraldFace({ name: giverName, avatar: giverAvatar })}<span class="amx-herald-heart"></span>${heraldFace({ name: receiverName, avatar: receiverAvatar })}</span>`,
        message: `<b>${esc(firstName(giverName))}</b> gave <b>${esc(firstName(receiverName))}</b> <b class="amx-herald-gift">${esc(formatBoonStars(stars))} ★</b>${patron}`,
        duration: 6500
    }));
}

// ───────────── The Hero of the Day bonus ─────────────

/**
 * The reigning Hero of the Day has just earned their first stars today, and the +1 bonus with them.
 * @param {{ studentId: string, name: string, avatar?: string }} hero
 */
export function playHeroBonusMoment({ studentId, name, avatar } = {}) {
    playSound('hero_crown');
    const card = cardFor(studentId);
    if (prefersReducedMotion()) {
        announceHeroBonus(name, avatar);
        popElement(card?.querySelector('.aw-tally__item--today'), 1.08);
        return;
    }

    const beat = MOMENT_BEATS.hero;
    const at = (seconds) => seconds * 1000;
    const lite = isLitePower();
    const scene = openScene('hero');
    announceHeroBonus(name, avatar);
    scene.innerHTML = `
        <span class="amx-night"></span><span class="amx-stars"></span><span class="amx-shafts"></span>
        <span class="amx-herostage">
            <span class="amx-title amx-title--hero"><small>The crown goes to</small><strong>Hero of the Day</strong></span>
            <span class="amx-throne">
                <span class="amx-glory"></span>
                ${wreathHtml('laurel', lite ? 8 : 11, beat.laurel, 0.05)}
                <span class="amx-medal amx-medal--hero">${faceHtml({ name, avatar })}</span>
                <span class="amx-crown"></span>
            </span>
            <span class="amx-ribbon"><b>${esc(firstName(name))}</b></span>
            <span class="amx-gift amx-gift--hero"><b>+1</b><i class="amx-gift__star"></i><span>Hero’s Bonus</span></span>
        </span>`;
    const el = (selector) => scene.querySelector(selector);
    hold(scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });

    // Every place is read once, before anything moves.
    const crown = el('.amx-crown');
    const medal = el('.amx-medal--hero');
    const crownAt = centerOf(crown);
    const medalAt = centerOf(medal);
    const giftAt = centerOf(el('.amx-gift__star'));
    const tally = card && isOnScreen(card) ? card.querySelector('.aw-tally__item--today') : null;
    const target = tally ? centerOf(tally.querySelector('.aw-tally__sigil') || tally) : medalAt;

    const rise = 'cubic-bezier(0.2, 1.2, 0.35, 1)';
    hold(medal, [{ transform: 'translateY(26px) scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: 80, easing: rise });

    // The crown falls out of the light, turning a little, and lands with weight.
    const fall = crownAt.y + 110;
    const drop = at(beat.crown) - 200;
    hold(crown, [
        { transform: `translateY(${-fall}px) rotate(-22deg) scale(1.35)`, opacity: 0 },
        { transform: `translateY(${-fall * 0.8}px) rotate(-16deg) scale(1.32)`, opacity: 1, offset: 0.15 },
        { transform: 'none', opacity: 1 }
    ], { duration: drop, delay: 200, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' });
    setTimeout(() => {
        if (!scene.isConnected) return;
        crown.animate?.([
            { transform: 'none' }, { transform: 'translateY(9px) scale(1.12, 0.84)', offset: 0.18 },
            { transform: 'translateY(-15px) rotate(-3deg) scale(0.97, 1.05)', offset: 0.45 },
            { transform: 'translateY(2px) scale(1.03, 0.97)', offset: 0.75 }, { transform: 'none' }
        ], { duration: 720, easing: 'ease-out' });
        hold(el('.amx-medal--hero .amx-medal__face'), [
            { transform: 'none' }, { transform: 'translateY(8px) scale(1.03, 0.95)', offset: 0.2 },
            { transform: 'translateY(-3px) scale(1.03)', offset: 0.55 }, { transform: 'none' }
        ], { duration: 700, easing: 'ease-out' });
        const flash = spawn(scene, 'amx-flash amx-flash--gold', medalAt.x, crownAt.y);
        run(flash, [
            { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 1, offset: 0.18 },
            { transform: 'translate(-50%, -50%) scale(2.3)', opacity: 0 }
        ], { duration: 900, easing: 'ease-out' });
        ring(scene, medalAt, 'amx-ring--gold', 2.9, 950);
        ring(scene, medalAt, 'amx-ring--gold amx-ring--wide', 3.4, 1200, 130);
        goldConfetti(scene, crownAt, lite ? 14 : 34);
        if (!lite) twinkles(scene, medalAt, 14, 230, 150);
    }, at(beat.crown));

    const arrive = (selector, seconds, from) => hold(el(selector), [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: at(seconds), easing: rise });
    hold(el('.amx-glory'), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: at(beat.crown), easing: 'ease-out' });
    arrive('.amx-title--hero', beat.crown + 0.12, 'translateY(18px) scale(0.86)');
    arrive('.amx-ribbon', beat.crown + 0.3, 'scale(0.2, 0.8)');
    arrive('.amx-gift--hero', beat.gift, 'translateY(16px) scale(0.6)');

    // The night lifts, and the bonus star flies home into the hero's own cloud.
    const starAnim = (() => {
        const star = spawn(scene, 'amx-bonus-star', giftAt.x, giftAt.y);
        const dx = target.x - giftAt.x;
        const dy = target.y - giftAt.y;
        const move = (x, y, scale, turn) => `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(${scale}) rotate(${turn}deg)`;
        const flight = run(star, [
            { transform: move(0, 0, 0.6, 0), opacity: 0 },
            { transform: move(0, -34, 1.5, 70), opacity: 1, offset: 0.25 },
            { transform: move(dx * 0.35, dy * 0.3 - 70, 1.35, 170), opacity: 1, offset: 0.55 },
            { transform: move(dx * 0.75, dy * 0.75 - 40, 1, 280), opacity: 1, offset: 0.8 },
            { transform: move(dx, dy, 0.55, 360), opacity: 1 }
        ], { duration: at(beat.home - beat.fly), delay: at(beat.fly), easing: 'cubic-bezier(0.4, 0, 0.5, 1)', fill: 'forwards' });
        if (flight) star.style.opacity = '0';
        return flight;
    })();
    if (tally) {
        const away = { duration: 520, delay: at(beat.fly) + 120, easing: 'ease-in', fill: 'forwards' };
        for (const selector of ['.amx-night', '.amx-stars', '.amx-shafts']) hold(el(selector), [{ opacity: 1 }, { opacity: 0 }], away);
        hold(el('.amx-herostage'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) scale(0.94)', opacity: 0 }], away);
    }
    const landStar = () => {
        if (!scene.isConnected) return;
        ring(scene, target, 'amx-ring--gold amx-ring--small', 1.9, 620);
        twinkles(scene, target, lite ? 4 : 9, 60);
        popElement(tally, 1.26);
        (tally ? card : null)?.querySelector('.aw-card__lift')?.animate?.([
            { transform: 'none' },
            { transform: 'translateY(6px) scale(1.02, 0.98)', offset: 0.2 },
            { transform: 'translateY(-10px) scale(1.03)', offset: 0.5 },
            { transform: 'none' }
        ], { duration: 820, easing: 'ease-out' });
    };
    if (starAnim) starAnim.finished.then(landStar).catch(landStar);

    setTimeout(() => closeScene(scene, 420), at(tally ? beat.home + 0.7 : beat.end));
}

function goldConfetti(parent, at, count) {
    const kinds = ['amx-coin', 'amx-mini-star', 'amx-coin', 'amx-mini-star amx-mini-star--white'];
    for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
        const dist = 90 + Math.random() * 170;
        const dx = Math.cos(angle) * dist;
        const up = Math.sin(angle) * dist;
        const fall = 160 + Math.random() * 180;
        const spin = (Math.random() - 0.5) * 720;
        const scale = 0.6 + Math.random() * 0.7;
        const bit = spawn(parent, kinds[i % kinds.length], at.x, at.y);
        run(bit, [
            { transform: 'translate(-50%, -50%) scale(0.3) rotate(0deg)', opacity: 0 },
            { transform: `translate(calc(-50% + ${dx * 0.8}px), calc(-50% + ${up}px)) scale(${scale}) rotate(${spin * 0.4}deg)`, opacity: 1, offset: 0.3 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${up + fall}px)) scale(${scale * 0.8}) rotate(${spin}deg)`, opacity: 0 }
        ], { duration: 1400 + Math.random() * 800, delay: Math.random() * 120, easing: 'cubic-bezier(0.2, 0.6, 0.6, 1)' });
    }
}

/** The Hero of the Day bonus in the app's normal notification stack, once the scene has left. */
export function announceHeroBonus(name, avatar = '') {
    whenStageClears(() => notify({
        type: 'praise',
        className: 'herald--hero',
        mood: 'wow',
        title: 'Hero of the Day',
        icon: `<span class="amx-herald-crowned">${heraldFace({ name, avatar })}<span class="amx-herald-crown"></span></span>`,
        message: `<b>${esc(firstName(name))}</b> wears the crown: <b class="amx-herald-gift">+1 ★</b> bonus today`,
        duration: 6500
    }));
}

// ───────────── The Teacher Boon ─────────────

/** The teacher's own figure stands beside the hero, points the way for the stars, then cheers. */
async function standTeacher(scene, teacher, beat) {
    try {
        const [, { normalizeTeacher }] = await Promise.all([import('../features/heroArt/element.js'), import('../functions/livingHero/teacher.mjs')]); if (!scene.isConnected) return;
        const figure = document.createElement('living-hero'); if (isLitePower()) figure.classList.add('lh--lite'); const master = normalizeTeacher(teacher); figure.hero = master; figure.setAttribute('aria-hidden', 'true'); scene.querySelector('.amx-master').append(figure);
        await figure.ready; figure.parentElement.classList.add('is-here'); figure.play(master.look.greeting); setTimeout(() => figure.isConnected && figure.play('cheer'), Math.max(0, beat.second * 1000 + 500));
    } catch (error) { quietly('teacher figure at the boon')(error); }
}

/**
 * The month's gift from the teacher, just saved: two stars come down to the chosen hero.
 * @param {{ name: string, avatar?: string, reason?: string, stars?: number, withNotice?: boolean }} gift
 * @returns {boolean} whether a scene was drawn (never with reduced motion)
 */
export function playTeacherBoonMoment({ name, avatar, reason = '', stars = 2, withNotice = true, teacher = null } = {}) {
    playSound('teacher_boon');
    const said = () => withNotice && whenStageClears(() => notify({
        type: 'praise',
        className: 'herald--hero',
        mood: 'cheer',
        title: 'Teacher Boon',
        icon: heraldFace({ name, avatar }),
        message: `<b>${esc(firstName(name))}</b> receives <b class="amx-herald-gift">+${esc(stars)} ★</b>`,
        duration: 6500
    }));
    if (prefersReducedMotion()) { said(); return false; }

    const beat = MOMENT_BEATS.teacher;
    const lite = isLitePower();
    const scene = openScene('teacher');
    said();
    scene.innerHTML = `
        <span class="amx-night amx-night--teacher"></span><span class="amx-stars"></span><span class="amx-shafts"></span>
        <span class="amx-herostage">
            <span class="amx-title amx-title--hero"><small>From your teacher, once a month</small><strong>Teacher Boon</strong></span>
            <span class="amx-throne amx-throne--teacher">
                <span class="amx-glory"></span>
                ${wreathHtml('laurel', lite ? 8 : 11, beat.second, 0.045)}
                <span class="amx-medal amx-medal--hero">${faceHtml({ name, avatar })}</span>
                <span class="amx-giftstar amx-giftstar--l"></span><span class="amx-giftstar amx-giftstar--r"></span>
            </span>
            <span class="amx-ribbon"><b>${esc(firstName(name))}</b></span>
            <span class="amx-gift amx-gift--hero"><b>+${esc(stars)}</b><i class="amx-gift__star"></i>${reason ? `<span class="amx-gift__why">${esc(reason)}</span>` : ''}</span>
        </span>${teacher?.look ? '<span class="amx-master"></span>' : ''}`;
    if (teacher?.look) void standTeacher(scene, teacher, beat);
    const el = (selector) => scene.querySelector(selector);
    const rise = 'cubic-bezier(0.2, 1.2, 0.35, 1)';
    hold(scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    const arrive = (selector, seconds, from) => hold(el(selector), [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: seconds * 1000, easing: rise });
    arrive('.amx-title--hero', 0.1, 'translateY(18px) scale(0.86)');
    arrive('.amx-medal--hero', 0.05, 'translateY(26px) scale(0.5)');
    arrive('.amx-ribbon', 0.3, 'scale(0.2, 0.8)');
    arrive('.amx-gift--hero', beat.second + 0.35, 'translateY(16px) scale(0.6)');
    hold(el('.amx-glory'), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: beat.second * 1000, easing: 'ease-out' });

    const medalAt = centerOf(el('.amx-medal--hero'));
    for (const [side, landsAt] of [['l', beat.first], ['r', beat.second]]) {
        const star = el(`.amx-giftstar--${side}`);
        const at = centerOf(star);
        const lean = side === 'l' ? -1 : 1;
        hold(star, [
            { transform: `translate(${lean * 90}px, ${-at.y - 90}px) rotate(${lean * 200}deg) scale(1.5)`, opacity: 0 },
            { transform: `translate(${lean * 60}px, ${-at.y * 0.6}px) rotate(${lean * 130}deg) scale(1.4)`, opacity: 1, offset: 0.3 },
            { transform: 'none', opacity: 1 }
        ], { duration: 440, delay: landsAt * 1000 - 440, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' });
        setTimeout(() => {
            if (!scene.isConnected) return;
            star.animate?.([{ transform: 'none' }, { transform: 'scale(1.28)', offset: 0.3 }, { transform: 'scale(0.95)', offset: 0.65 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
            ring(scene, at, 'amx-ring--gold', 1.5, 700);
            twinkles(scene, at, lite ? 4 : 8, 90);
            if (side === 'l') return;
            ring(scene, medalAt, 'amx-ring--gold amx-ring--wide', 3.2, 1100, 80);
            goldConfetti(scene, medalAt, lite ? 14 : 34);
        }, landsAt * 1000);
    }
    setTimeout(() => closeScene(scene, 480), 4600);
    return true;
}
