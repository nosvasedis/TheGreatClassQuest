// features/familiarDen.js — the Familiar's home (the Den), loaded the first time a Den opens.
//
// The home fills the whole window: a sculpted place for the species and the form, by day or by night
// (features/familiarHabitat.mjs says which), dressed with three treasures of this child's own. The
// familiar lives in it: it walks, looks around, listens, plays, eats and naps, and answers a tap. Tap
// the ground and it comes; tap its food, its ball or its home and it goes to eat, play or nap.
//
// Its paper journal lies on the right: how it grows and its way from egg to last form, its trick, and
// its home. A press on the open bookmark folds the journal away, so the whole class sees the place.
// Phones get the place on top and the journal below.
//
// Everything that moves is a transform or opacity; weak machines get fewer drifting things.

import '../styles/familiar_den.css';
import { quietly } from '../utils/runtimeMetrics.js';
import * as state from '../state.js';
import { ensureAudioReady, playFamiliarSound, prepareFamiliarSounds } from '../audio.js';
import { STEP_EVERY, denSounds } from '../utils/familiarSound/cues.mjs';
import { FAMILIAR_MAX_LEVEL, FAMILIAR_STAGE_BOND } from './familiarProgression.mjs';
import {
    FAMILIAR_TRICKS,
    FAMILIAR_TRICK_LEVEL,
    familiarTricksPerMonth,
    familiarTricksUsed,
    isFamiliarTrickReady,
    familiarGrowthTraits
} from './familiarForge.mjs';
import {
    FAMILIAR_TYPES,
    FAMILIAR_DEN_THEMES,
    describeFamiliarForTip,
    familiarArtSvg,
    familiarLiteMode,
    familiarPrefersReducedMotion,
    familiarStageName,
    getFamiliarGenome,
    playFamiliarCall,
    saveFamiliarName,
    spawnFamiliarBurst
} from './familiars.js';
import {
    GROUND_Y,
    HABITAT_H,
    HOME_SPOT,
    MIDDLE_X,
    NEST_SPOT,
    TOY_SPOT,
    TREAT_SPOT,
    VIEW_W,
    VIEW_X,
    describeHabitat,
    habitatPlaces
} from './familiarHabitat.mjs';
import { STATION_BITES, familiarWords } from './familiarStations.mjs';
import { homePicture } from './familiarArt/places.js';
import { FAMILIAR_ICONS as ICON } from './familiarArt/icons.mjs';

// What the familiar says, and how each kind of line looks: a friendly speech bubble, a pink
// love bubble, a cream "yum" bubble with crumbs, a starburst shout, a dreamy thought cloud or a
// shy whisper (the egg). `icon` is one of our own signs, or the food itself. {hero} = the student's first name, {sound} = the species' own voice
// word, {food} = its favourite food.
const MOODS = {
    hello: { shape: 'talk', icon: 'spark', lines: ['Hi, {hero}!', 'You came back, {hero}!', '{sound} Hello!', 'Yay, it is {hero}!'] },
    pet: { shape: 'love', icon: 'heart', lines: ['Hehe, that tickles!', '{sound}', 'I love you, {hero}!', 'Again, again!', 'Best friends!'] },
    come: { shape: 'talk', icon: 'paw', lines: ['Coming!', 'On my way!', 'Here I am!', 'Wait for me!'] },
    eat: { shape: 'yum', icon: 'food', lines: ['Yum yum!', 'Munch munch!', 'Mmm, {food}!', 'So tasty!'] },
    full: { shape: 'love', icon: 'heart', lines: ['I am full! Thank you!', 'Best {food} ever!', 'Thank you, {hero}!'] },
    hungry: { shape: 'talk', icon: 'food', lines: ['More {food} soon!', 'All gone! They grow back soon.'] },
    play: { shape: 'burst', icon: 'spark', lines: ['Wheee!', 'Catch it!', 'Kick!', '{sound}', 'Fetch!'] },
    caught: { shape: 'burst', icon: 'cup', lines: ['Got it!', 'Again!', 'I win!', 'One more time!'] },
    sleep: { shape: 'think', icon: 'moon', lines: ['Zzz...', 'Sweet dreams...', 'Zzz... {food}... Zzz'] },
    wake: { shape: 'talk', icon: 'sun', lines: ['Good nap!', 'Yaaawn! Hi, {hero}!', 'I feel great!'] },
    egg: { shape: 'whisper', icon: 'egg', lines: ['tap... tap...', '*wobble wobble*', 'Is it time yet?', 'crack...?'] }
};

function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function scoreFor(studentId) {
    return (state.get('allStudentScores') || []).find((s) => s.id === studentId) || null;
}

/** Preview pages can pin the time, season and weather (window.__habitatOverride). */
function previewOverride() {
    try { return window.__habitatOverride || {}; } catch { return {}; }
}

function particlesHtml(list) {
    return list.map((p) => `<i class="hbp hbp--${p.kind}" style="left:${p.left}%;top:${p.top}%;--d:${p.dur}s;--dl:${p.delay}s;--s:${p.size};--dx:${p.drift}px"></i>`).join('');
}

const picture = (name, cls, style = '') => `<img class="${cls}" src="${esc(homePicture(name))}" alt="" draggable="false"${style ? ` style="${style}"` : ''}>`;

/** Its way from egg to last form: six little hills, each with its own picture. */
function wayHtml(familiar, studentId, typeDef, level, eggPercent) {
    return ['Egg', ...typeDef.levelNames].map((name, i) => {
        const status = i < level ? 'done' : i === level ? 'current' : i === level + 1 ? 'next' : 'locked';
        const art = i === 0
            ? familiarArtSvg(familiar, studentId, { egg: true, progress: level === 0 ? eggPercent : 0, mode: 'chip' })
            : familiarArtSvg(familiar, studentId, { egg: false, level: i, mode: 'chip', starbond: 0 });
        return `
            <li class="fdn-way__step is-${status}" style="--i:${i}">
                <span class="fdn-way__art">${art}</span>
                <span class="fdn-way__name">${esc(status === 'locked' ? '???' : name)}</span>
                <span class="fdn-way__need">${i ? `${FAMILIAR_STAGE_BOND[i]}${ICON.star}` : ''}</span>
            </li>`;
    }).join('');
}

/** Open (or toggle) the habitat for a student's familiar. */
export function renderFamiliarDen(studentId) {
    const scoreData = scoreFor(studentId);
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!scoreData?.familiar || !student) return;
    const familiar = scoreData.familiar;
    const typeDef = FAMILIAR_TYPES[familiar.typeId];
    if (!typeDef) return;

    const existing = document.querySelector('.familiar-stats-overlay');
    if (existing) {
        if (existing.dataset.studentId === studentId) {
            existing.querySelector('.fam-overlay-tap')?.click();
            return;
        }
        existing.remove();
    }

    const lite = familiarLiteMode();
    const still = familiarPrefersReducedMotion();
    const info = describeFamiliarForTip(studentId);
    const isEgg = familiar.state === 'egg';
    const level = isEgg ? 0 : info.level;
    const progress = info.progress;
    const progressPercent = info.percent;
    const isMaxLevel = progress.phase === 'max';
    const genome = getFamiliarGenome(familiar, studentId);
    const displayName = info.name;
    const heroFirst = info.firstName || 'friend';
    const kindLabel = genome?.preset?.label || typeDef.name;
    const speciesLabel = familiar.name ? `${typeDef.name} · ${kindLabel}` : kindLabel;
    const theme = FAMILIAR_DEN_THEMES[familiar.typeId] || { element: 'Arcane', burst: ['#fde68a'] };
    const trick = FAMILIAR_TRICKS[familiar.typeId];
    const trickReady = isFamiliarTrickReady(familiar);
    const tricksAllowed = familiarTricksPerMonth(familiar);
    const tricksLeft = Math.max(0, tricksAllowed - familiarTricksUsed(familiar));
    const seed = `${studentId}|${familiar.look?.seed || ''}`;
    const forced = previewOverride();
    const pinned = { time: forced.time || null, season: forced.season || null, weather: forced.weather || null };
    const habitat = describeHabitat({ typeId: familiar.typeId, stage: level, seed, lite, ...pinned });
    const places = habitatPlaces(familiar.typeId);
    const words = familiarWords(familiar.typeId);

    const progressSpan = Math.max(1, progress.max - progress.min);
    const progressDone = Math.max(0, Math.min(progressSpan, progress.current - progress.min));
    const nextStageName = isEgg ? familiarStageName(familiar.typeId, 1) : info.nextName;
    const nextArt = isMaxLevel ? '' : familiarArtSvg(familiar, studentId, { egg: false, level: level + 1, mode: 'chip', starbond: 0 });
    const traits = [...(genome?.traits || []).slice(1), ...(isEgg ? [] : familiarGrowthTraits(genome, level))]
        .map((t) => `<li class="fdn-trait${t === 'Shiny' ? ' fdn-trait--shiny' : ''}">${esc(t)}</li>`).join('');
    const starbond = info.starbond;
    const starbondMarks = Array.from({ length: Math.max(5, Math.min(10, starbond.marks + 1)) }, (_, i) =>
        `<span class="${i < starbond.marks ? 'is-lit' : ''}">${ICON.star}</span>`).join('');
    const bar = (percent, gold = false) => `<div class="fdn-bar${gold ? ' fdn-bar--gold' : ''}"><i style="--done:${Math.max(0, Math.min(100, percent)) / 100}"></i></div>`;

    const growPage = `
        ${isMaxLevel ? `
        <section class="fdn-next fdn-next--gold">
            <div class="fdn-next__art">${familiarArtSvg(familiar, studentId, { egg: false, level, mode: 'chip' })}</div>
            <div class="fdn-next__words">
                <div class="fdn-small">Mythic form</div>
                <div class="fdn-big">Starbond ${starbond.marks}</div>
                <div class="fdn-marks" aria-hidden="true">${starbondMarks}</div>
            </div>
            ${bar(Math.round((starbond.intoNext / starbond.step) * 100), true)}
            <p class="fdn-line">${starbond.step - starbond.intoNext} more stars together for the next Starbond mark</p>
        </section>` : `
        <section class="fdn-next">
            <div class="fdn-next__art is-secret">${nextArt}</div>
            <div class="fdn-next__words">
                <div class="fdn-small">${isEgg ? 'Hatches into' : 'Grows into'}</div>
                <div class="fdn-big">${esc(nextStageName)}</div>
                <div class="fdn-count"><b>${progressDone}</b> of ${progressSpan} ${ICON.star}</div>
            </div>
            ${bar(progressPercent)}
            <p class="fdn-line">${progress.remaining} more ${progress.remaining === 1 ? 'star' : 'stars'} to go${habitat.nextPlace ? `. Then its home gets the <b>${esc(habitat.nextPlace)}</b>` : ''}</p>
        </section>`}
        <section class="fdn-way" aria-label="From egg to last form">
            <h4 class="fdn-head">Growing up</h4>
            <ol class="fdn-way__list">${wayHtml(familiar, studentId, typeDef, level, progressPercent)}</ol>
        </section>
        <p class="fdn-together">${ICON.heart}<span><b>${info.bond}</b> stars together with ${esc(heroFirst)}</span></p>`;

    const trickOpen = level >= FAMILIAR_TRICK_LEVEL;
    const trickPage = trick ? `
        <section class="fdn-trick${trickOpen ? '' : ' is-locked'}">
            <div class="fdn-trick__art">${familiarArtSvg(familiar, studentId, { egg: false, level: Math.max(level, FAMILIAR_TRICK_LEVEL), mode: 'chip', starbond: 0 })}<span class="fdn-trick__sign">${trickOpen ? ICON.wand : ICON.lock}</span></div>
            <div class="fdn-small">${trickOpen ? 'Its trick' : `A trick to learn as ${esc(typeDef.levelNames[FAMILIAR_TRICK_LEVEL - 1])}`}</div>
            <div class="fdn-big">${esc(trick.name)}</div>
            <p class="fdn-text">${trickOpen
                ? `${tricksAllowed > 1 ? 'Twice' : 'Once'} a month in the Quiz of the Week, ${esc(displayName)} ${esc(trick.verb)}.`
                : `Once a month in the Quiz of the Week it ${esc(trick.verb)}. As ${esc(typeDef.levelNames[FAMILIAR_MAX_LEVEL - 1])}, twice a month.`}</p>
            ${trickOpen ? `<div class="fdn-stamp${trickReady ? ' is-ready' : ''}">${trickReady ? (tricksLeft > 1 ? `${tricksLeft} ready this month` : 'Ready this month') : 'Used this month. Back next month!'}</div>` : ''}
        </section>` : '<p class="fdn-text">This familiar has no trick yet.</p>';

    const cards = places.map((name, i) => {
        const status = i < level ? 'done' : i === level ? 'current' : i === level + 1 ? 'next' : 'locked';
        return `<li class="fdn-card is-${status}">${status === 'locked' ? `<span class="fdn-card__none">${ICON.lock}</span>` : picture(`${familiar.typeId}-${i}-card`, 'fdn-card__view')}<span class="fdn-card__name">${esc(status === 'locked' ? '???' : name)}</span></li>`;
    }).join('');
    const homePage = `
        <p class="fdn-quote">${esc(typeDef.personality)}</p>
        ${traits ? `<ul class="fdn-traits" aria-label="Its own look">${traits}</ul>` : ''}
        <section>
            <h4 class="fdn-head">${esc(habitat.home)}</h4>
            <p class="fdn-text">${esc(habitat.blurb)} Every new form makes its home grow.</p>
            <ol class="fdn-cards">${cards}</ol>
        </section>
        ${isEgg ? '<p class="fdn-line">This egg can be named after it hatches.</p>' : ''}`;

    const overlay = document.createElement('div');
    overlay.dataset.studentId = studentId;
    overlay.className = 'familiar-stats-overlay fdn-overlay';
    overlay.innerHTML = `
        <div class="fdn-shade"></div>
        <div class="fdn${isEgg ? ' is-egg' : ''}${lite ? ' fdn--lite' : ''}${still ? ' fdn--still' : ''}"
             data-fam-type="${esc(familiar.typeId)}" role="dialog" aria-modal="true" aria-label="${esc(`${displayName}'s home`)}">
            <section class="fdn-world" data-time="${habitat.time}" data-weather="${habitat.weather}">
                <div class="fdn-land">
                    ${picture(habitat.picture, 'fdn-view')}
                    ${habitat.treasures.map((t) => picture(`own_${t.name}`, 'fdn-own', `left:${(((t.x - t.size / 2 - VIEW_X) / VIEW_W) * 100).toFixed(2)}%;top:${(((t.y - t.size * 0.92) / HABITAT_H) * 100).toFixed(2)}%;width:${((t.size / VIEW_W) * 100).toFixed(2)}%;--hue:${t.hue}deg${t.flip ? ';transform:scaleX(-1)' : ''}`)).join('')}
                    <i class="fdn-light"></i>
                </div>
                <div class="fdn-drift" aria-hidden="true">${still ? '' : particlesHtml(habitat.particles)}</div>
                <button type="button" class="fdn-ground" aria-label="${isEgg ? 'Tap near the egg' : `Call ${esc(displayName)} here`}"></button>
                ${isEgg ? '' : `<div class="fdn-things">
                    <button type="button" class="fdn-home" data-station="home" aria-label="${esc(`Send ${displayName} home for a nap`)}"><span class="fdn-tag">Nap</span></button>
                    <i class="fdn-homeglow"></i>
                    <button type="button" class="fdn-snack" data-station="snack" aria-label="${esc(`Give ${displayName} a snack: ${words.food}`)}"><i class="fdn-dark"></i>${Array.from({ length: STATION_BITES }, (_, i) => picture(`bite_${familiar.typeId}`, 'fdn-bite', `--i:${i}`)).join('')}${picture(`bowl_${familiar.typeId}`, 'fdn-bowl')}<span class="fdn-tag">Snack</span></button>
                    <button type="button" class="fdn-toy" data-station="toy" aria-label="${esc(`Play ball with ${displayName}`)}"><i class="fdn-dark"></i><span class="fdn-toy__hop">${picture(`ball_${familiar.typeId}`, 'fdn-ball')}</span><span class="fdn-tag">Play</span></button>
                </div>`}
                <div class="fdn-walker">
                    <div class="fdn-say" aria-live="polite"></div>
                    <button type="button" class="fam-overlay-tap fdn-pet" aria-label="${esc(isEgg ? 'Listen to the egg' : `Pet ${displayName}`)}"><span class="fdn-body">${familiarArtSvg(familiar, studentId, { mode: 'full' })}</span></button>
                </div>
                ${isEgg ? `<div class="fdn-land fdn-rim" aria-hidden="true">${picture(habitat.picture, 'fdn-view')}</div>` : ''}
                <header class="fdn-place"><span>${esc(habitat.home)}</span><strong>${esc(habitat.place)}</strong></header>
                <div class="fdn-hint" aria-hidden="true">${isEgg ? 'Tap the egg to listen' : `Tap ${esc(displayName)}, its ${esc(words.food)}, its ball or its home`}</div>
            </section>

            <aside class="fdn-book">
                <div class="fdn-tabs" role="tablist" aria-label="Journal">
                    <button type="button" role="tab" class="fdn-tab is-on" data-tab="grow" aria-selected="true">${ICON.sprout}<span>Growth</span></button>
                    <button type="button" role="tab" class="fdn-tab" data-tab="trick" aria-selected="false">${ICON.wand}<span>Trick</span>${trickOpen && trickReady ? '<i class="fdn-tab__dot"></i>' : ''}</button>
                    <button type="button" role="tab" class="fdn-tab" data-tab="about" aria-selected="false">${ICON.house}<span>Home</span></button>
                </div>
                <div class="fdn-paper">
                    <div class="fdn-id">
                        <div class="fdn-kind">${esc(theme.element)} · <span class="fdn-species">${esc(speciesLabel)}</span></div>
                        <div class="fdn-name">
                            <h3 class="fdn-name__text">${esc(displayName)}</h3>
                            ${isEgg ? '' : `<button type="button" class="fdn-rename" aria-label="Give a true name" title="Give a true name">${ICON.pen}</button>`}
                        </div>
                        ${isEgg ? '' : `
                        <div class="fdn-naming" hidden>
                            <input type="text" class="fam-name-input" maxlength="24" value="${esc(familiar.name || '')}" placeholder="Give this familiar a name" aria-label="True name">
                            <button type="button" class="fam-name-save" data-student-id="${esc(studentId)}">Save</button>
                        </div>`}
                        <div class="fdn-form">${isEgg ? ICON.egg : level >= FAMILIAR_MAX_LEVEL ? ICON.crown : ICON.paw}${esc(info.stageName)}${level ? `<small>Form ${level} of ${FAMILIAR_MAX_LEVEL}</small>` : ''}</div>
                    </div>
                    <div class="fdn-pages">
                        <div class="fdn-page" data-pane="grow" role="tabpanel">${growPage}</div>
                        <div class="fdn-page" data-pane="trick" role="tabpanel" hidden>${trickPage}</div>
                        <div class="fdn-page" data-pane="about" role="tabpanel" hidden>${homePage}</div>
                    </div>
                </div>
            </aside>
            <button type="button" class="fam-overlay-close fdn-close" aria-label="Close">${ICON.close}</button>
        </div>`;

    document.body.appendChild(overlay);

    const card = overlay.querySelector('.fdn');
    const world = overlay.querySelector('.fdn-world');
    const lands = [...overlay.querySelectorAll('.fdn-land')];
    const book = overlay.querySelector('.fdn-book');
    const walker = overlay.querySelector('.fdn-walker');
    const body = overlay.querySelector('.fdn-body');
    const pet = body.querySelector('familiar-art');
    const bubble = overlay.querySelector('.fdn-say');
    const tapBtn = overlay.querySelector('.fam-overlay-tap');
    const things = overlay.querySelector('.fdn-things');
    const groundBtn = overlay.querySelector('.fdn-ground');
    // The place fades in once its picture is ready to show, never piece by piece.
    const view = overlay.querySelector('.fdn-view');
    view.decode().catch(() => {}).then(() => card.classList.add('is-here'));
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    let closed = false;

    // ─── Sound: everything comes from where it happens in the place ──────────
    const pitch = genome?.voice || 1;
    const panAt = (x) => Math.max(-0.6, Math.min(0.6, (x - MIDDLE_X) / 800));
    const sound = (name, x = null, options = {}) => (closed ? () => {} : playFamiliarSound(name, { ...options, pan: x === null ? 0 : panAt(x) }));
    const call = (mood, level = 1) => { if (!closed) playFamiliarCall(familiar, studentId, mood, { level, pan: panAt(walkerState.x) }); };
    let hushHome = () => {};
    let steps = 0;
    function stopSteps() { clearInterval(steps); steps = 0; }
    prepareFamiliarSounds(denSounds(familiar.typeId, level));

    // ─── Close ──────────────────────────────────────────────────────────────
    const onKey = (e) => { if (e.key === 'Escape') closeOverlay(); };
    let resizeObs = null;
    function closeOverlay() {
        if (closed) return;
        hushHome(0.4);
        sound('den_close');
        closed = true;
        stopSteps();
        timers.forEach(clearTimeout);
        timers.clear();
        document.removeEventListener('keydown', onKey);
        resizeObs?.disconnect();
        window.removeEventListener('resize', layout);
        overlay.classList.add('is-leaving');
        setTimeout(() => overlay.remove(), 340);
    }
    overlay.querySelector('.fdn-close').addEventListener('click', closeOverlay);
    overlay.querySelector('.fdn-shade').addEventListener('click', closeOverlay);
    document.addEventListener('keydown', onKey);

    // ─── Geometry: units to pixels. The middle of the home sits in the middle of the open part ──
    const geo = { s: 1, x0: 0, h: 1, open: 1 };
    const walkerState = { x: MIDDLE_X, size: 200 };
    function toPx(x) { return (x - geo.x0) * geo.s; }
    function toUnits(px) { return px / geo.s + geo.x0; }
    function visibleRange(margin = 120) {
        return [Math.max(150, geo.x0 + margin), Math.min(1500, geo.x0 + geo.open / geo.s - margin)];
    }
    function placeWalker(instant = false) {
        if (instant) walker.style.transition = 'none';
        walker.style.transform = `translate3d(${(toPx(walkerState.x) - walkerState.size / 2).toFixed(1)}px,0,0)`;
        if (instant) { void walker.offsetWidth; walker.style.transition = ''; }
    }
    function layout() {
        const w = world.clientWidth;
        const h = world.clientHeight;
        if (!w || !h) return;
        const below = getComputedStyle(card).flexDirection === 'column';
        geo.h = h;
        geo.open = below || card.classList.contains('is-folded') ? w : w - book.offsetWidth;
        geo.s = Math.max(h / HABITAT_H, w / VIEW_W);
        const middle = (below ? 850 : MIDDLE_X) - geo.open / geo.s / 2;
        geo.x0 = Math.max(VIEW_X, Math.min(VIEW_X + VIEW_W - w / geo.s, middle));
        lands.forEach((land) => {
            land.style.width = `${(VIEW_W * geo.s).toFixed(1)}px`;
            land.style.height = `${(HABITAT_H * geo.s).toFixed(1)}px`;
            land.style.transform = `translate3d(${toPx(VIEW_X).toFixed(1)}px,${(h - HABITAT_H * geo.s).toFixed(1)}px,0)`;
        });
        // Phones see the place by its height, so the familiar is drawn a little larger there.
        const units = (isEgg ? 250 : 262 + level * 26) * (below ? 1.3 : 1);
        walkerState.size = Math.round(Math.max(120, Math.min(units * geo.s, h * 0.56)));
        world.style.setProperty('--size', `${walkerState.size}px`);
        world.style.setProperty('--ground', `${((HABITAT_H - (isEgg ? 798 : GROUND_Y)) * geo.s - walkerState.size * 0.03).toFixed(1)}px`);
        const [lo, hi] = visibleRange(walkerState.size / geo.s / 2);
        walkerState.x = isEgg ? MIDDLE_X : Math.max(lo, Math.min(hi, walkerState.x));
        placeWalker(true);
        placeThings(true);
    }
    const mood = (name) => { if (pet) pet.mood = name; };

    // ─── Speech bubbles ─────────────────────────────────────────────────────
    let bubbleTimer = null;
    const fill = (text) => text.replace(/\{hero\}/g, heroFirst).replace(/\{sound\}/g, words.sound).replace(/\{food\}/g, words.food);
    function say(kind) {
        const m = MOODS[kind] || MOODS.pet;
        const wordsHtml = fill(pick(m.lines)).split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ');
        const zzz = m.shape === 'think' ? '<span class="fdn-say__zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>' : '';
        bubble.className = `fdn-say fdn-say--${m.shape}`;
        bubble.innerHTML = `<span class="fdn-say__icon">${m.icon === 'food' ? picture(`bite_${familiar.typeId}`, '') : ICON[m.icon]}</span><span class="fdn-say__text">${wordsHtml}</span>${zzz}`;
        void bubble.offsetWidth;
        bubble.classList.add('is-on');
        if (bubbleTimer) clearTimeout(bubbleTimer);
        bubbleTimer = later(() => bubble.classList.remove('is-on'), kind === 'sleep' ? 4200 : 2600);
    }
    let settle = null;
    /** One small act, then back to standing about. */
    function act(name, ms) {
        mood(name);
        if (settle) clearTimeout(settle);
        settle = later(() => { if (pet?.mood === name) mood('idle'); }, ms);
    }
    /** Answer a tap: a jump for joy, a shake or a twirl. */
    function react(kind) {
        const cls = kind || pick(['hop', 'twirl', 'shake']);
        if (!isEgg) act('happy', 1250);
        body.classList.remove('is-hop', 'is-twirl', 'is-shake');
        void body.offsetWidth;
        if (cls !== 'hop') body.classList.add(`is-${cls}`);
    }
    function hearts() {
        if (still) return;
        const pop = document.createElement('div');
        pop.className = 'fdn-hearts';
        pop.innerHTML = Array.from({ length: lite ? 3 : 5 }, (_, i) => `<i style="--n:${i};--x:${Math.round((Math.random() - 0.5) * 90)}px">${ICON.heart}</i>`).join('');
        walker.appendChild(pop);
        later(() => pop.remove(), 1700);
    }

    // ─── Walking ────────────────────────────────────────────────────────────
    let lastTouch = 0;
    /** The pictures look to the right; turned round they look to the left. */
    function turn(dir) { body.style.setProperty('--dir', dir); }
    let walkDone = null;
    function walkTo(x, then, loud = 1) {
        if (isEgg) return;
        getUp();
        const [lo, hi] = visibleRange(walkerState.size / geo.s / 2);
        const target = Math.max(lo, Math.min(hi, x));
        const distPx = Math.abs(toPx(target) - toPx(walkerState.x));
        if (distPx < 6) { then?.(); return; }
        const dur = still ? 0 : Math.max(0.5, Math.min(2.6, distPx / 230));
        walker.style.setProperty('--walk-dur', `${dur.toFixed(2)}s`);
        turn(target < walkerState.x ? -1 : 1);
        const from = walkerState.x;
        walkerState.x = target;
        mood('walk');
        placeWalker(false);
        // Little feet: one footfall each step of its own gait, left and right a touch different.
        stopSteps();
        if (dur) {
            const every = STEP_EVERY[familiar.typeId] || 0.3;
            const total = Math.max(1, Math.floor(dur / every));
            let n = 0;
            const step = () => {
                sound(`step_${familiar.typeId}`, from + (target - from) * (n / total), { rate: pitch * (n % 2 ? 1.06 : 0.97), level: loud, late: 90 });
                n += 1;
                if (n >= total) stopSteps();
            };
            steps = setInterval(step, every * 1000);
            step();
        }
        if (walkDone) clearTimeout(walkDone);
        walkDone = later(() => {
            stopSteps();
            mood('idle');
            then?.();
        }, dur * 1000 + 40);
    }
    /** A little nap in its own bed, all by itself. */
    function bedNap() {
        const [lo, hi] = visibleRange(walkerState.size / geo.s / 2);
        if (NEST_SPOT[0] < lo || NEST_SPOT[0] > hi) { act('sleep', 6000); say('sleep'); return; }
        walkTo(NEST_SPOT[0], () => {
            if (busy) return;
            walker.style.setProperty('--lift', `${((NEST_SPOT[1] - GROUND_Y) * geo.s).toFixed(1)}px`);
            act('sleep', 8000);
            say('sleep');
            call('sleepy', 0.6);
            settleBed = later(getUp, 8000);
        }, 0.5);
    }
    let settleBed = null;
    function getUp() {
        if (settleBed) clearTimeout(settleBed);
        settleBed = null;
        walker.style.removeProperty('--lift');
        if (pet?.mood === 'sleep') mood('idle');
    }
    function wander() {
        if (closed || isEgg || still) return;
        later(() => {
            if (closed) return;
            if (Date.now() - lastTouch > 5000 && !busy) {
                const [lo, hi] = visibleRange(walkerState.size / geo.s / 2 + 40);
                const roll = Math.random();
                if (roll < 0.1) react('hop');
                else if (roll < 0.25) act('listen', 2200);
                else if (roll < (habitat.time === 'night' ? 0.6 : 0.38)) bedNap();
                else walkTo(lo + Math.random() * (hi - lo), null, 0.5);
            }
            wander();
        }, 6000 + Math.random() * 5000);
    }

    // ─── Its things: the food, the ball and the home ─────────────────────────
    // Each one is a real thing in the place, and the familiar really does it: it eats the bites one
    // by one (they grow back), kicks the ball and chases it, or goes into its home for a nap while
    // the window glows.
    let busy = false;
    const toy = { x: TOY_SPOT[0] };
    let bitesLeft = STATION_BITES;
    const snackBtn = things?.querySelector('[data-station="snack"]');
    const toyBtn = things?.querySelector('[data-station="toy"]');
    const homeBtn = things?.querySelector('[data-station="home"]');
    const homeGlow = things?.querySelector('.fdn-homeglow');
    function placeAt(el, x, y, w, h, extra = '') {
        if (!el) return;
        el.style.width = `${(w * geo.s).toFixed(1)}px`;
        el.style.height = `${(h * geo.s).toFixed(1)}px`;
        el.style.transform = `translate3d(${(toPx(x) - (w * geo.s) / 2).toFixed(1)}px, ${(geo.h - (HABITAT_H - y) * geo.s - h * geo.s).toFixed(1)}px, 0)${extra}`;
    }
    function placeThings(instant = false) {
        if (!things) return;
        placeAt(snackBtn, TREAT_SPOT[0], TREAT_SPOT[1] + 8, 150, 120);
        placeAt(homeBtn, HOME_SPOT[0], HOME_SPOT[1] + 50, 230, 200);
        placeAt(homeGlow, HOME_SPOT[0], HOME_SPOT[1] + 40, 170, 170);
        if (instant) toyBtn.style.transition = 'none';
        placeAt(toyBtn, toy.x, TOY_SPOT[1], 100, 100);
        if (instant) { void toyBtn.offsetWidth; toyBtn.style.transition = ''; }
    }
    function setBites(n) {
        bitesLeft = n;
        snackBtn?.querySelectorAll('.fdn-bite').forEach((g, i) => g.classList.toggle('is-eaten', i >= n));
        snackBtn?.classList.toggle('is-empty', n === 0);
    }
    function doSnack() {
        if (bitesLeft === 0) { walkTo(TREAT_SPOT[0] + 150, () => { react('shake'); say('hungry'); call('curious'); busy = false; }); return; }
        walkTo(TREAT_SPOT[0] + 150, () => {
            turn(-1);
            mood('eat');
            say('eat');
            let n = bitesLeft;
            const chomp = () => {
                if (closed) return;
                n -= 1;
                setBites(n);
                crumbs();
                sound(`munch_${familiar.typeId}`, TREAT_SPOT[0], { rate: 0.94 + Math.random() * 0.12 });
                if (n > 0) { later(chomp, 750); return; }
                later(() => {
                    react('hop');
                    hearts();
                    say(n === 0 ? 'full' : 'eat');
                    sound('snack_done', TREAT_SPOT[0]);
                    later(() => call('happy'), 420);
                    busy = false;
                    if (n === 0) later(() => { setBites(STATION_BITES); sound('snack_back', TREAT_SPOT[0]); snackBtn?.classList.add('is-regrow'); later(() => snackBtn?.classList.remove('is-regrow'), 900); }, 9000);
                }, 500);
            };
            later(chomp, 450);
        });
    }
    function crumbs() {
        if (still || !snackBtn) return;
        const pop = document.createElement('span');
        pop.className = 'fdn-crumbs';
        pop.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
        snackBtn.appendChild(pop);
        later(() => pop.remove(), 900);
    }
    function doPlay() {
        const side = walkerState.x < toy.x ? -1 : 1;
        walkTo(toy.x + side * 120, () => {
            react('hop');
            // Kick the ball the other way, as far as the place allows.
            const [lo, hi] = visibleRange(80);
            const dir = -side;
            let target = toy.x + dir * (260 + Math.random() * 260);
            if (target < lo || target > hi) target = toy.x - dir * (260 + Math.random() * 200);
            target = Math.max(lo, Math.min(hi, target));
            const dur = still ? 0 : 1.3;
            toyBtn.style.setProperty('--kick-dur', `${dur}s`);
            toyBtn.style.setProperty('--spin', target > toy.x ? '1' : '-1');
            toy.x = target;
            toyBtn.classList.remove('is-kicked');
            void toyBtn.offsetWidth;
            toyBtn.classList.add('is-kicked');
            placeThings();
            sound('ball_kick', walkerState.x);
            if (dur) [0.42, 0.72, 0.94].forEach((k, i) => later(() => sound('ball_bounce', target, { level: 1 - i * 0.25, rate: 1 + i * 0.08 }), k * dur * 1000));
            say('play');
            later(() => {
                toyBtn.classList.remove('is-kicked');
                const back = walkerState.x < toy.x ? -1 : 1;
                walkTo(toy.x + back * 120, () => {
                    react(Math.random() < 0.5 ? 'twirl' : 'hop');
                    spawnFamiliarBurst(walker, familiar.typeId, theme.burst);
                    say('caught');
                    sound('ball_catch', toy.x);
                    later(() => call('happy'), 240);
                    busy = false;
                });
            }, dur * 1000 + 150);
        });
    }
    function doNap() {
        walkTo(HOME_SPOT[0], () => {
            walker.classList.add('is-going-in');
            sound('nest_in', HOME_SPOT[0]);
            later(() => {
                homeGlow?.classList.add('is-on');
                say('sleep');
                call('sleepy');
            }, 650);
            later(() => {
                if (closed) return;
                homeGlow?.classList.remove('is-on');
                walker.classList.remove('is-going-in');
                walker.classList.add('is-coming-out');
                say('wake');
                sound('nest_out', HOME_SPOT[0]);
                later(() => call('wake'), 200);
                later(() => { walker.classList.remove('is-coming-out'); react('hop'); busy = false; }, 700);
            }, 5200);
        });
    }
    things?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-station]');
        if (!btn) return;
        e.stopPropagation();
        lastTouch = Date.now();
        if (busy) return;
        busy = true;
        ensureAudioReady().catch(() => false);
        say('come');
        call('curious');
        const kind = btn.dataset.station;
        if (kind === 'snack') doSnack();
        else if (kind === 'toy') doPlay();
        else doNap();
    });

    // Tap the ground: the familiar comes over.
    groundBtn.addEventListener('click', (e) => {
        lastTouch = Date.now();
        if (isEgg) { tapBtn.click(); return; }
        if (busy) return;
        const r = world.getBoundingClientRect();
        say('come');
        call('tiny');
        walkTo(toUnits(e.clientX - r.left));
    });

    // Tap the familiar: the old Den's play reaction, voice and burst.
    tapBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        lastTouch = Date.now();
        await ensureAudioReady().catch(() => false);
        if (isEgg) {
            react('shake');
            say('egg');
            sound('egg_knock', null, { rate: 0.95 + Math.random() * 0.1 });
            if (Math.random() < 0.6) later(() => sound('egg_peep', null, { rate: pitch }), 380);
            return;
        }
        if (walker.classList.contains('is-going-in')) return;
        react();
        hearts();
        say('pet');
        spawnFamiliarBurst(walker, familiar.typeId, theme.burst);
        call(Math.random() < 0.7 ? 'happy' : 'hello');
    });

    // It looks at the pointer when it has nothing else to do.
    if (!lite && !still && !isEgg) {
        world.addEventListener('pointermove', (e) => {
            if (busy || (pet?.mood !== 'idle' && pet?.mood !== 'look')) return;
            const box = walker.getBoundingClientRect();
            const near = (v, a, size) => Math.max(-1, Math.min(1, (v - (a + size / 2)) / (size * 1.4)));
            const facing = Number(body.style.getPropertyValue('--dir')) || 1;
            pet.style.setProperty('--fc-px', (near(e.clientX, box.left, box.width) * facing).toFixed(2));
            pet.style.setProperty('--fc-py', near(e.clientY, box.top, box.height).toFixed(2));
            act('look', 1600);
        });
    }

    // ─── The journal: bookmarks turn the page; the open one folds it away ─────
    const tabs = [...overlay.querySelectorAll('.fdn-tab')];
    tabs.forEach((tab) => tab.addEventListener('click', () => {
        sound('den_page');
        const folded = card.classList.contains('is-folded');
        const fold = !folded && tab.classList.contains('is-on') && getComputedStyle(card).flexDirection !== 'column';
        card.classList.toggle('is-folded', fold);
        overlay.querySelector('.fdn-paper').inert = fold;
        if (folded || fold) layout();
        tabs.forEach((t) => { const on = t === tab; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
        overlay.querySelectorAll('.fdn-page').forEach((page) => { page.hidden = page.dataset.pane !== tab.dataset.tab; });
    }));

    // ─── True name ──────────────────────────────────────────────────────────
    const renameBtn = overlay.querySelector('.fdn-rename');
    const nameRow = overlay.querySelector('.fdn-naming');
    const nameInput = overlay.querySelector('.fam-name-input');
    const saveBtn = overlay.querySelector('.fam-name-save');
    if (renameBtn && nameRow) {
        renameBtn.addEventListener('click', () => {
            nameRow.hidden = !nameRow.hidden;
            if (!nameRow.hidden) nameInput?.focus();
        });
    }
    if (saveBtn && nameInput) {
        const commitName = async () => {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving...';
            try {
                await saveFamiliarName(studentId, nameInput.value);
                const now = scoreFor(studentId)?.familiar;
                const shown = now?.name || typeDef.name;
                overlay.querySelector('.fdn-name__text').textContent = shown;
                overlay.querySelector('.fdn-species').textContent = now?.name ? `${typeDef.name} · ${kindLabel}` : kindLabel;
                nameRow.hidden = true;
                sound('name_saved');
                later(() => call('happy'), 900);
                hearts();
                react('hop');
            } catch (error) {
                console.warn('Familiar name could not be saved:', error);
            } finally {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save';
            }
        };
        saveBtn.addEventListener('click', (e) => { e.stopPropagation(); commitName(); });
        nameInput.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.stopPropagation();
            commitName();
        });
    }

    // ─── Start ──────────────────────────────────────────────────────────────
    layout();
    if (typeof ResizeObserver === 'function') {
        resizeObs = new ResizeObserver(() => layout());
        resizeObs.observe(world);
    } else {
        window.addEventListener('resize', layout);
    }
    if (!isEgg) {
        later(() => say('hello'), 700);
        wander();
    }
    // Its place breathes in with the species' own little tune, then somebody says hello.
    ensureAudioReady().then(() => {
        hushHome = sound(`home_${familiar.typeId}`, null, { late: 1500 });
        if (isEgg) later(() => sound('egg_knock'), 1500);
        else later(() => call('hello'), 900);
    }).catch(quietly('features/familiarDen.js'));
}
