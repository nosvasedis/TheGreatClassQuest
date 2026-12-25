// features/familiarParade.js — the Familiar Parade: after the Ceremony of the Month every hatched
// familiar in the class walks across a sunny meadow once, each in its own gait, with its name and its hero's
// name on a paper tag. Only the ones on the meadow exist on the page: each is made shortly before it steps
// on and taken away when it has passed, so a big class costs no more than a small one. Low-power machines
// show flat pictures that hop along, and reduced motion shows the companions standing in a row instead.

import * as state from '../state.js';
import { canUseFeature } from '../utils/subscription.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { ensureAudioReady, playFamiliarSound, prepareFamiliarSounds } from '../audio.js';
import { callSound } from '../utils/familiarSound/cues.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import { homePicture } from './familiarArt/places.js';
import { FAMILIAR_ICONS as ICON } from './familiarArt/icons.mjs';
import { FAMILIAR_TYPES, familiarArtSvg, playFamiliarCall } from './familiars.js';

let active = null;

const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The hatched familiars of a class, in roster order. */
export function paradeMembers(classId) {
    const scores = state.get('allStudentScores') || [];
    return (state.get('allStudents') || [])
        .filter((student) => student.classId === classId)
        .map((student) => ({ student, familiar: scores.find((score) => score.id === student.id)?.familiar }))
        .filter(({ familiar }) => familiar?.state === 'alive' && FAMILIAR_TYPES[familiar.typeId]);
}

/**
 * Start the parade. Returns false when there is nobody to parade.
 * @param {string} classId
 * @param {{ host?: HTMLElement, muted?: boolean }} [opts]
 */
export function startFamiliarParade(classId, { host = document.body, muted = false } = {}) {
    stopFamiliarParade();
    if (!canUseFeature('familiars')) return false;
    const members = paradeMembers(classId);
    if (!members.length) return false;

    let lite = false;
    try { lite = detectLowPowerTier(); } catch { lite = false; }
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const walk = lite ? 16 : 14;
    const gap = Math.max(1.5, Math.min(2.4, 44 / members.length));
    const shown = reduced ? members.slice(0, 10) : members;

    const layer = document.createElement('div');
    layer.className = `fam-parade${lite ? ' fam-parade--lite' : ''}`;
    layer.setAttribute('role', 'status');
    layer.innerHTML = `
        <div class="fam-parade__meadow" style="background-image:url('${homePicture('road')}')"></div>
        <div class="fam-parade__banner">${ICON.paw}The Familiar Parade${ICON.paw}</div>
        <div class="fam-parade__walkers"></div>
        <button type="button" class="fam-parade__skip">Skip parade</button>`;
    host.appendChild(layer);

    const timers = [];
    const parade = { layer, timers, hush: () => {} };
    const field = layer.querySelector('.fam-parade__walkers');
    const step = ({ student, familiar }, i) => {
        const firstName = String(student.name || '').split(' ')[0];
        const label = familiar.name ? `${familiar.name} · ${firstName}` : `${firstName}'s ${FAMILIAR_TYPES[familiar.typeId].name}`;
        const walker = document.createElement('div');
        walker.className = `fam-parade__walker${familiar.level >= 4 ? ' is-grown' : ''}`;
        walker.style.setProperty('--walk', `${walk}s`);
        walker.style.setProperty('--row', i % 3);
        walker.innerHTML = `<div class="fam-parade__pet">${familiarArtSvg(familiar, student.id, { mode: lite ? 'chip' : 'full', starbond: 0 })}</div><span class="fam-parade__name">${esc(label)}</span>`;
        const pet = walker.querySelector('familiar-art');
        if (pet && !reduced) pet.mood = 'walk';
        field.appendChild(walker);
        if (reduced) return;
        // It sets off once its picture is painted, on its own beat of the march.
        Promise.resolve(pet?.ready).catch(quietly('features/familiarParade.js')).then(() => {
            timers.push(setTimeout(() => walker.classList.add('is-off'), Math.max(0, born + startOf(i) * 1000 - performance.now())));
        });
        walker.addEventListener('animationend', (e) => { if (e.target === walker) walker.remove(); });
    };
    const born = performance.now();
    const startOf = (i) => 1.6 + i * gap;
    shown.forEach((member, i) => (reduced ? step(member, i) : timers.push(setTimeout(() => step(member, i), Math.max(0, startOf(i) - 1.6) * 1000))));
    if (!muted) {
        // A small march under the little feet, and every companion greets the class as it passes the middle.
        const mood = (i) => (i % 3 === 2 ? 'happy' : 'tiny');
        prepareFamiliarSounds(['parade', ...shown.slice(0, 24).map(({ familiar }, i) => callSound(familiar.typeId, familiar.level, mood(i)))]);
        ensureAudioReady().then(() => {
            if (active === parade) parade.hush = playFamiliarSound('parade', { loop: true, late: 4000 });
        }).catch(quietly('features/familiarParade.js'));
        if (!reduced) {
            shown.forEach(({ student, familiar }, i) => {
                timers.push(setTimeout(() => playFamiliarCall(familiar, student.id, mood(i)), (startOf(i) + walk * 0.42) * 1000));
            });
        }
    }
    const total = reduced ? 9 : startOf(shown.length - 1) + walk + 0.6;
    timers.push(setTimeout(() => stopFamiliarParade(), total * 1000));
    layer.querySelector('.fam-parade__skip').addEventListener('click', () => stopFamiliarParade());
    active = parade;
    return true;
}

export function stopFamiliarParade() {
    if (!active) return;
    const { layer, timers, hush } = active;
    active = null;
    timers.forEach(clearTimeout);
    hush(1);
    layer.classList.add('is-leaving');
    setTimeout(() => layer.remove(), 650);
}
