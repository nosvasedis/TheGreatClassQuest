// features/familiarMoments.js — the big moments of a familiar's life, and how the class hears about them.
//
//   showFamiliarNotice()     one of Lumi's ribbons (ui/herald.js) in the familiar's own colours when it is
//                            ready to hatch or evolve, with its art and a "Watch it" button.
//   playFamiliarEvolution()  the Evolution Moment, at home: evening falls over the familiar's own place, the
//                            old form trembles in a gathering light, its shape flickers between the old
//                            and the new faster and faster, a flash, and the new form stands there while
//                            the home gets its new landmark. An egg loses its lid and somebody looks out.
//   bindFamiliarTips()       the familiar's own hover card (name, form, how far to the next one)
//                            instead of the browser's title box.
// Everything that moves is a transform or opacity; low-power machines get fewer particles and
// reduced motion jumps straight to the reveal. Styles: styles/familiar_moments.css.

import { quietly } from '../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import * as state from '../state.js';
import { ensureAudioReady, playFamiliarSound, prepareFamiliarSounds } from '../audio.js';
import { MOMENT, callSound, momentSounds } from '../utils/familiarSound/cues.mjs';
import { notify } from '../ui/herald.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import {
    FAMILIAR_MAX_LEVEL,
    FAMILIAR_TYPES,
    describeFamiliarForTip,
    familiarArtSvg,
    familiarStageName,
    getPendingFamiliarMoment,
    markFamiliarSeen,
    openFamiliarStatsOverlay,
    playFamiliarCall
} from './familiars.js';
import { habitatPlaces } from './familiarHabitat.mjs';
import { FAMILIAR_ICONS as ICON } from './familiarArt/icons.mjs';
import { FAMILIAR_TRICKS, FAMILIAR_TRICK_LEVEL } from './familiarForge.mjs';

let stylesRequested = false;
function ensureStyles() {
    if (stylesRequested || typeof document === 'undefined') return;
    stylesRequested = true;
    import('../styles/familiar_moments.css').catch((e) => console.warn('Familiar moment styles failed to load:', e));
}

let liteTier = null;
function isLite() {
    if (liteTier === null) {
        try { liteTier = detectLowPowerTier(); } catch { liteTier = false; }
    }
    return liteTier;
}
function reducedMotion() {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

// ─── Notices ──────────────────────────────────────────────────────────────────

const NOTICE_MS = 16000;

/** "a Snow Fox", "an Ancient Treant" */
const aOr = (name) => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

/**
 * Tell the class a familiar is ready for its moment.
 * @param {string} studentId
 * @param {object} familiar  the familiar with its new level
 */
export function showFamiliarNotice(studentId, familiar) {
    if (typeof document === 'undefined' || !familiar || !FAMILIAR_TYPES[familiar.typeId]) return;
    ensureStyles();
    const info = describeFamiliarForTip(studentId);
    const typeDef = FAMILIAR_TYPES[familiar.typeId];
    const level = Math.max(1, Math.min(FAMILIAR_MAX_LEVEL, Number(familiar.level) || 1));
    const seen = Math.max(0, Number(familiar.seenLevel) || 0);
    const hatch = seen === 0;
    const firstName = info?.firstName || 'A hero';
    const name = info?.name || typeDef.name;
    const before = hatch
        ? familiarArtSvg(familiar, studentId, { egg: true, progress: 100, mode: 'chip' })
        : familiarArtSvg(familiar, studentId, { level: seen, mode: 'chip' });
    const kicker = hatch ? 'An egg is cracking!' : level === FAMILIAR_MAX_LEVEL ? 'A Mythic evolution!' : 'Evolution time!';
    const line = hatch
        ? `${firstName}'s ${typeDef.name} egg is ready to hatch.`
        : `${firstName}'s ${name} is ready to become ${aOr(familiarStageName(familiar.typeId, level))}.`;

    const shown = notify({
        key: `familiar-${studentId}`,
        type: 'info',
        className: 'herald--familiar',
        mood: 'wow',
        title: esc(kicker),
        icon: before,
        message: esc(line),
        duration: NOTICE_MS,
        actions: [
            { label: 'Watch it', onClick: () => { playFamiliarEvolution(studentId); } },
            { label: 'Later', className: 'herald__action--ghost', onClick: () => {} }
        ]
    });
    if (!shown) return;
    shown.element.style.setProperty('--fam-color', typeDef.eggColor);
    shown.element.style.setProperty('--fam-accent', typeDef.eggAccent);

    ensureAudioReady().then(() => {
        playFamiliarSound(`notice_${familiar.typeId}`, { late: 1200 });
        setTimeout(() => {
            if (hatch) playFamiliarSound('egg_peep', { late: 900 });
            else playFamiliarCall({ ...familiar, level: seen }, studentId, 'curious');
        }, 620);
        // Somebody may press "Watch it" any moment now.
        prepareFamiliarSounds([...momentSounds(familiar.typeId, seen, level), callSound(familiar.typeId, level, 'grand')]);
    }).catch(quietly('features/familiarMoments.js'));
}

// ─── The Evolution Moment ─────────────────────────────────────────────────────

let activeMoment = null;

function particles(count, cls, spread = 1) {
    return Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 3) * 0.37;
        const d = (130 + (i * 53) % 120) * spread;
        return `<i class="${cls}" style="--i:${i};--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--rot:${(i * 47) % 360}deg"></i>`;
    }).join('');
}

function unlockLine(familiar, level, displayName) {
    const trick = FAMILIAR_TRICKS[familiar.typeId];
    if (level === FAMILIAR_TRICK_LEVEL && trick) return `New trick: <b>${esc(trick.name)}</b>. Once a month in the Quiz of the Week, ${esc(displayName)} ${esc(trick.verb)}.`;
    if (level === FAMILIAR_MAX_LEVEL) return `Mythic form! ${trick ? `${esc(trick.name)} now works <b>twice a month</b>, and ` : ''}every 150 stars together adds a Starbond mark.`;
    if (level === 1) return 'Give your new friend a true name in its Den.';
    if (level === 4) return 'One more form to go!';
    return 'Keep earning stars together to grow even stronger.';
}

/**
 * Play the moment for this student's familiar, if one is waiting (or replay its current form).
 * @param {string} studentId
 * @param {{ then?: 'den'|null }} [opts]  open the Den afterwards
 */
export function playFamiliarEvolution(studentId, { then = null } = {}) {
    const score = (state.get('allStudentScores') || []).find((s) => s.id === studentId);
    const familiar = score?.familiar;
    const typeDef = FAMILIAR_TYPES[familiar?.typeId];
    if (!familiar || !typeDef || familiar.state !== 'alive') {
        if (then === 'den') openFamiliarStatsOverlay(studentId, { skipMoment: true });
        return;
    }
    ensureStyles();
    closeMoment(true);

    const pending = getPendingFamiliarMoment(familiar) || { from: Math.max(0, (Number(familiar.level) || 1) - 1), to: Number(familiar.level) || 1 };
    const { from, to } = pending;
    const hatch = from === 0;
    const [buildUp, fanfare] = momentSounds(familiar.typeId, from, to);
    prepareFamiliarSounds([buildUp, fanfare, callSound(familiar.typeId, to, 'grand')]);
    const info = describeFamiliarForTip(studentId);
    const displayName = info?.name || typeDef.name;
    const firstName = info?.firstName || '';
    const newStage = familiarStageName(familiar.typeId, to);
    const lite = isLite();
    const reduced = reducedMotion();

    const oldArt = hatch
        ? familiarArtSvg(familiar, studentId, { egg: true, progress: 100, mode: 'full' })
        : familiarArtSvg(familiar, studentId, { level: from, mode: 'full', starbond: 0 });
    const newArt = familiarArtSvg(familiar, studentId, { level: to, mode: 'full' });
    const places = habitatPlaces(familiar.typeId);
    // White shapes of the two forms for the flicker (flat pictures: they cost nothing to fade).
    const shape = (level) => (level
        ? familiarArtSvg(familiar, studentId, { level, mode: 'chip', starbond: 0 })
        : familiarArtSvg(familiar, studentId, { egg: true, progress: 100, mode: 'chip' }));

    const layer = document.createElement('div');
    layer.className = `fem${hatch ? ' fem--hatch' : ''}${to === FAMILIAR_MAX_LEVEL ? ' fem--mythic' : ''}${lite ? ' fem--lite' : ''}${reduced ? ' fem--reduced' : ''}`;
    layer.dataset.famType = familiar.typeId;
    layer.dataset.phase = 'charge';
    layer.style.setProperty('--fam-color', typeDef.eggColor);
    layer.style.setProperty('--fam-accent', typeDef.eggAccent);
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', hatch ? `${firstName}'s familiar is hatching` : `${displayName} is evolving`);
    layer.innerHTML = `
        <div class="fem__place" aria-hidden="true"><img class="fem__view" alt=""><img class="fem__view fem__view--new" alt=""></div>
        <div class="fem__dusk" aria-hidden="true"></div>
        <div class="fem__rays" aria-hidden="true"></div>
        <div class="fem__stage" aria-hidden="true">
            <div class="fem__glow"></div>
            <div class="fem__gather">${particles(lite ? 10 : 22, 'fem__mote')}</div>
            <div class="fem__form fem__form--new">${newArt}</div>
            <div class="fem__form fem__form--old">${oldArt}</div>
            <div class="fem__form fem__shape fem__shape--old">${shape(from)}</div>
            <div class="fem__form fem__shape fem__shape--new">${shape(to)}</div>
            <div class="fem__flash"></div>
            <div class="fem__burst">${particles(lite ? 10 : 26, 'fem__spark', 1.7)}</div>
        </div>
        <header class="fem__title fem__title--before">
            <span>${hatch ? 'Crack... crack...' : 'What is happening?'}</span>
            <h2>${esc(hatch ? `${firstName}'s egg is hatching!` : `${displayName} is growing!`)}</h2>
        </header>
        <header class="fem__title fem__title--after">
            <span>${to === FAMILIAR_MAX_LEVEL ? 'Mythic form' : `Form ${to} of ${FAMILIAR_MAX_LEVEL}`}</span>
            <h2>${esc(hatch ? `Meet the ${newStage}!` : `${displayName} is ${aOr(newStage)}!`)}</h2>
        </header>
        <div class="fem__card">
            <p class="fem__home">${ICON.house}<span>${hatch ? 'Its first home:' : 'New at home:'} <b>${esc(places[to] || '')}</b></span></p>
            <p class="fem__news">${unlockLine(familiar, to, displayName)}</p>
            <div class="fem__actions">
                <button type="button" class="fem__btn fem__btn--main" data-act="done">${hatch ? 'Welcome!' : 'Hooray!'}</button>
                <button type="button" class="fem__btn" data-act="den">${ICON.paw} Open the Den</button>
            </div>
        </div>
        <button type="button" class="fem__skip">Skip</button>`;
    // Its home, as it was and as it will be.
    import('./familiarArt/places.js').then(({ homePicture }) => {
        [from, to].forEach((stage, i) => {
            const view = layer.querySelectorAll('.fem__view')[i];
            view.src = homePicture(`${familiar.typeId}-${stage}-day`);
            view.decode().then(() => view.classList.add('is-here')).catch(quietly('features/familiarMoments.js'));
        });
    }).catch(quietly('features/familiarMoments.js'));
    document.body.appendChild(layer);

    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    activeMoment = { layer, timers, studentId, then };
    let revealed = false;
    let hushBuildUp = () => {};
    const oldPet = layer.querySelector('.fem__form--old familiar-art');
    const newPet = layer.querySelector('.fem__form--new familiar-art');
    const cheer = () => { if (newPet) { newPet.mood = 'happy'; timers.push(setTimeout(() => { newPet.mood = 'idle'; }, 1300)); } };

    const reveal = () => {
        if (revealed) return;
        revealed = true;
        timers.forEach(clearTimeout);
        layer.dataset.phase = 'reveal';
        if (hatch && oldPet) oldPet.mood = 'open';
        if (!reduced) timers.push(setTimeout(cheer, hatch ? 1500 : MOMENT.call * 1000));
        markFamiliarSeen(studentId, to);
        hushBuildUp(0.4);
        playFamiliarSound(fanfare, { late: 900, sync: true });
        setTimeout(() => { if (activeMoment?.layer === layer) playFamiliarCall({ ...familiar, level: to }, studentId, 'grand'); }, MOMENT.call * 1000);
        setTimeout(() => layer.querySelector('[data-act="done"]')?.focus({ preventScroll: true }), 60);
    };

    layer.querySelector('.fem__skip').addEventListener('click', reveal);
    layer.querySelector('[data-act="done"]').addEventListener('click', () => {
        const goDen = activeMoment?.then === 'den';
        closeMoment();
        if (goDen) setTimeout(() => openFamiliarStatsOverlay(studentId, { skipMoment: true }), 380);
    });
    layer.querySelector('[data-act="den"]').addEventListener('click', () => {
        closeMoment();
        setTimeout(() => openFamiliarStatsOverlay(studentId, { skipMoment: true }), 380);
    });
    layer.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!revealed) reveal();
            else closeMoment();
        }
    });
    layer.tabIndex = -1;
    layer.focus({ preventScroll: true });

    if (reduced) {
        reveal();
        return;
    }
    // It begins when there is something to see and to hear; a slow picture never holds it up for long.
    const painted = Promise.race([Promise.all([oldPet?.ready, newPet?.ready]), new Promise((go) => { setTimeout(go, 3500); })]);
    Promise.all([ensureAudioReady().catch(() => false), painted]).catch(quietly('features/familiarMoments.js')).finally(() => {
        if (activeMoment?.layer !== layer || revealed) return;
        // One piece of music from the first tremble to the flash; the pictures follow its beats.
        hushBuildUp = playFamiliarSound(buildUp, { late: 2500, sync: true });
        at(MOMENT.morph * 1000, () => { layer.dataset.phase = 'morph'; });
        at(MOMENT.flash * 1000, () => { layer.dataset.phase = 'flash'; });
        at(MOMENT.reveal * 1000, reveal);
    });
}

function closeMoment(immediate = false) {
    if (!activeMoment) return;
    const { layer, timers } = activeMoment;
    activeMoment = null;
    timers.forEach(clearTimeout);
    if (immediate) { layer.remove(); return; }
    layer.classList.add('is-leaving');
    setTimeout(() => layer.remove(), 420);
}

// ─── Hover card ───────────────────────────────────────────────────────────────

let tipEl = null;
let tipFor = null;
let tipsBound = false;

function ensureTip() {
    if (tipEl?.isConnected) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'fam-tip';
    tipEl.setAttribute('role', 'tooltip');
    tipEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tipEl);
    return tipEl;
}

function tipHtml(info) {
    const pending = info.pending;
    let foot;
    if (info.familiar.state === 'egg') {
        foot = info.progress.remaining > 0
            ? `<div class="fam-tip__bar"><i style="width:${info.percent}%"></i></div><div class="fam-tip__note">${info.progress.remaining} more ${info.progress.remaining === 1 ? 'star' : 'stars'} to hatch</div>`
            : '<div class="fam-tip__note fam-tip__note--ready">Ready to hatch!</div>';
    } else if (pending) {
        foot = `<div class="fam-tip__note fam-tip__note--ready">${pending.from === 0 ? 'Ready to hatch!' : `Ready to become ${esc(aOr(familiarStageName(info.typeId, pending.to)))}!`} Tap to watch.</div>`;
    } else if (info.level >= FAMILIAR_MAX_LEVEL) {
        foot = `<div class="fam-tip__bar fam-tip__bar--gold"><i style="width:${Math.round((info.starbond.intoNext / info.starbond.step) * 100)}%"></i></div><div class="fam-tip__note">Mythic · Starbond ${info.starbond.marks}</div>`;
    } else {
        foot = `<div class="fam-tip__bar"><i style="width:${info.percent}%"></i></div><div class="fam-tip__note">${info.progress.remaining} more ${info.progress.remaining === 1 ? 'star' : 'stars'} to ${esc(info.nextName)}</div>`;
    }
    const form = info.familiar.state === 'egg' ? 'Egg' : `Form ${info.level} of ${FAMILIAR_MAX_LEVEL} · ${esc(info.stageName)}`;
    const art = pending
        ? familiarArtSvg(info.familiar, info.studentId, pending.from === 0 ? { egg: true, progress: 100, mode: 'chip' } : { level: pending.from, mode: 'chip' })
        : familiarArtSvg(info.familiar, info.studentId, { mode: 'chip' });
    return `
        <div class="fam-tip__art">${art}</div>
        <div>
            <div class="fam-tip__head"><span class="fam-tip__name">${esc(info.name)}</span>${info.shiny ? '<span class="fam-tip__shiny">Shiny</span>' : ''}</div>
            <div class="fam-tip__kind">${esc(info.kind)}${info.firstName ? ` · ${esc(info.firstName)}'s companion` : ''}</div>
            <div class="fam-tip__form">${form}</div>
            ${foot}
        </div>`;
}

function showTip(target) {
    const studentId = target?.dataset?.studentId;
    const info = studentId ? describeFamiliarForTip(studentId) : null;
    if (!info) return;
    const tip = ensureTip();
    tip.style.setProperty('--fam-color', info.color);
    tip.style.setProperty('--fam-accent', info.accent);
    tip.dataset.famType = info.typeId;
    tip.innerHTML = tipHtml({ ...info, studentId });
    tipFor = target;
    const r = target.getBoundingClientRect();
    tip.classList.add('is-measuring');
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    tip.classList.remove('is-measuring');
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(8, Math.min(window.innerWidth - tw - 8, left));
    let top = r.top - th - 10;
    let below = false;
    if (top < 8) { top = r.bottom + 10; below = true; }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.setProperty('--arrow-x', `${Math.round(r.left + r.width / 2 - left)}px`);
    tip.classList.toggle('is-below', below);
    tip.classList.add('is-on');
}

function hideTip() {
    tipFor = null;
    tipEl?.classList.remove('is-on');
}

/** One set of document listeners serves every familiar on every screen. */
export function bindFamiliarTips() {
    if (tipsBound || typeof document === 'undefined') return;
    tipsBound = true;
    ensureStyles();
    document.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'touch') return;
        const target = e.target.closest?.('[data-fam-tip]');
        if (target && target !== tipFor) showTip(target);
        else if (!target && tipFor) hideTip();
    });
    document.addEventListener('pointerdown', hideTip, true);
    document.addEventListener('scroll', hideTip, true);
    document.addEventListener('focusin', (e) => {
        const target = e.target.closest?.('[data-fam-tip]');
        if (target) showTip(target);
    });
    document.addEventListener('focusout', (e) => { if (e.target.closest?.('[data-fam-tip]')) hideTip(); });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const target = e.target.closest?.('.enlargeable-familiar[role="button"]');
        if (!target || e.target !== target) return;
        e.preventDefault();
        target.click();
    });
}
