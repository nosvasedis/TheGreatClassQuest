// features/questRemote/remoteStageView.mjs — Quest Remote projector markup (pure strings, no DOM, no
// state): the binding rune circle, the star ribbon, the stage timer, the Blackout curtain and the
// Showdown Arena, in Home's painted village (remoteLandView.mjs; the hosts keep that layer between redraws).
// Styles: styles/quest_remote.css. Driven by remoteHost.js and showdown.js.

import { runeForCodeChar, formatTimerClock, showdownBarLevels, showdownStandings, showdownWinners, showdownAnswerer, showdownGoalText, showdownStarPlayers, showdownPlaces, showdownTieBreaks, ordinalPlace } from './remoteCore.mjs';
import { teamIconHtml } from '../../ui/teamIcons.mjs';
import { powerIconHtml } from '../../ui/powerIcons.mjs';
import { starTierHtml } from '../../ui/starTiers.mjs';
import { classLogoHtml } from '../../ui/classLogoRender.js';
import { charm } from './remoteCharms.mjs';

export function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
        .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const RING_RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

/** Golden rays that turn slowly behind something that shines. */
function raysHtml(cls = '') {
    return `<span class="qr-rays${cls ? ` ${cls}` : ''}" aria-hidden="true"></span>`;
}

/** The binding circle: an enamel astrolabe with the QR in its heart, a turning ring of runes, the 4-letter code. */
export function bindingHtml({ qrSvg = '', code = '', bound = false } = {}) {
    const runes = Array.from({ length: 24 }, (_, i) => `<span class="qr-ring__rune" style="--i:${i}">${RING_RUNES[i % RING_RUNES.length]}</span>`).join('');
    const codeHtml = String(code).split('').map((ch, i) => `<span class="qr-code__cell" style="--i:${i}"><b>${esc(ch)}</b><small aria-hidden="true">${runeForCodeChar(ch)}</small></span>`).join('');
    return `
    <div class="qr-bind__card">
        <div class="qr-circle${bound ? ' is-bound' : ''}">
            ${raysHtml('qr-circle__rays')}
            <div class="qr-circle__rim" aria-hidden="true"></div>
            <div class="qr-ring" aria-hidden="true">${runes}</div>
            <div class="qr-circle__halo" aria-hidden="true"></div>
            <div class="qr-circle__qr" data-qr-target>${qrSvg || '<span class="qr-circle__loading" role="img" aria-label="Drawing the circle"><i class="fas fa-spinner fa-spin" aria-hidden="true"></i></span>'}</div>
            <div class="qr-circle__seal" aria-hidden="true">${charm('wand')}</div>
            <span class="qr-circle__wand" aria-hidden="true">${charm('wand')}</span>
        </div>
        <div class="qr-bind__side">
        <button type="button" class="qr-bind__x" data-qr-close aria-label="Close"><i class="fas fa-times" aria-hidden="true"></i></button>
        <p class="qr-bind__eyebrow">Quest Remote</p>
        <h2 id="qr-bind-title" class="qr-bind__title qk-ribbon">${bound ? 'The Wand is awake' : 'Wake the Wand'}</h2>
        <p class="qr-bind__lead" data-qr-lead>${bound
        ? 'Your phone now commands this screen. Award stars, crown heroes, spin the wheel, run the show.'
        : 'Point your phone’s camera at the circle. Your phone becomes the Wand for this screen.'}</p>
        <div class="qr-code" role="img" aria-label="Wand code ${esc(String(code).split('').join(' '))}">${codeHtml}</div>
        <p class="qr-bind__status" data-qr-status role="status">${bound ? '<i class="fas fa-circle-check"></i> Bound to your phone' : '<span class="qr-dots" aria-hidden="true"><i></i><i></i><i></i></span> Waiting for your Wand…'}</p>
        <div class="qr-bind__actions">
            <button type="button" class="qr-btn qr-btn--ghost" data-qr-sleep><i class="fas fa-moon" aria-hidden="true"></i> Put the Wand to sleep</button>
            <button type="button" class="qr-btn qr-btn--gold" data-qr-close>${bound ? 'Begin' : 'Keep it waiting'}</button>
        </div>
        <p class="qr-bind__hint">No camera? On your phone, open <b>More › Quest Remote</b> and choose this screen.</p>
        </div>
    </div>`;
}

const RIBBON_VIRTUES = {
    teamwork: { name: 'Teamwork', icon: 'fa-users', color: '#8b5cf6' },
    creativity: { name: 'Creativity', icon: 'fa-lightbulb', color: '#ec4899' },
    respect: { name: 'Respect', icon: 'fa-hands-helping', color: '#10b981' },
    focus: { name: 'Focus', icon: 'fa-brain', color: '#f59e0b' }
};

/**
 * The star ribbon: drops over a covering window (Projector Mode, a show) when the Wand gives a star,
 * because the hero's Award Stars cloud is hidden underneath. The comet lands on [data-qr-ribbon-target].
 */
export function starRibbonHtml({ name = 'Hero', avatar = '', stars = 0, reason = '', note = '' } = {}) {
    const v = RIBBON_VIRTUES[reason];
    const face = avatar
        ? `<img src="${esc(avatar)}" alt="" decoding="async">`
        : `<span>${esc(String(name).charAt(0).toUpperCase())}</span>`;
    const starRow = stars > 0
        ? `<span class="qr-ribbon__stars" data-qr-ribbon-target aria-label="${stars} star${stars === 1 ? '' : 's'}">${starTierHtml(Math.min(3, stars))}</span>`
        : `<span class="qr-ribbon__stars qr-ribbon__stars--note" data-qr-ribbon-target><i class="fas fa-wand-magic-sparkles"></i></span>`;
    return `
    <div class="qr-ribbon__band"${v ? ` style="--qr-virtue:${v.color}"` : ''}>
        <span class="qr-ribbon__face">${face}</span>
        <span class="qr-ribbon__text">
            <strong>${esc(name)}</strong>
            <small>${v ? `${powerIconHtml(reason)} ${v.name}` : esc(note)}</small>
        </span>
        ${starRow}
    </div>`;
}

const RING_R = 54;
export const TIMER_CIRCUMFERENCE = Math.round(2 * Math.PI * RING_R * 100) / 100;

/** The stage timer: a gilt pocket watch with an ember ring (CSS-animated, so no JavaScript runs per frame). */
export function timerHtml({ label = 'Timer', seconds = 30, remainingMs = seconds * 1000, paused = false } = {}) {
    const total = Math.max(1, seconds) * 1000;
    const done = Math.max(0, Math.min(1, 1 - remainingMs / total));
    return `
    <span class="qr-timer__crown" aria-hidden="true"></span>
    <div class="qr-timer__ring${paused ? ' is-paused' : ''}" style="--qr-dur:${(remainingMs / 1000).toFixed(2)}s;--qr-c:${TIMER_CIRCUMFERENCE};--qr-from:${(done * TIMER_CIRCUMFERENCE).toFixed(2)}">
        <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="qr-timer__track" cx="60" cy="60" r="${RING_R}"/>
            <circle class="qr-timer__run" cx="60" cy="60" r="${RING_R}"/>
        </svg>
        <div class="qr-timer__face">
            <span class="qr-timer__label">${esc(label)}</span>
            <strong class="qr-timer__clock" data-qr-clock>${formatTimerClock(remainingMs)}</strong>
        </div>
    </div>
    <div class="qr-timer__ctrl">
        <button type="button" data-qr-timer="toggle" aria-label="${paused ? 'Resume the timer' : 'Pause the timer'}"><i class="fas ${paused ? 'fa-play' : 'fa-pause'}" aria-hidden="true"></i></button>
        <button type="button" data-qr-timer="add" aria-label="Add 30 seconds">+30</button>
        <button type="button" data-qr-timer="stop" aria-label="Stop the timer"><i class="fas fa-stop" aria-hidden="true"></i></button>
    </div>`;
}

/** Blackout: velvet curtains with a calm "Eyes on me" seal. */
export function curtainHtml({ lite = false } = {}) {
    return `
    <div class="qr-curtain__half qr-curtain__half--l" aria-hidden="true"></div>
    <div class="qr-curtain__half qr-curtain__half--r" aria-hidden="true"></div>
    <div class="qr-curtain__pelmet" aria-hidden="true"></div>
    <div class="qr-curtain__seal">
        ${lite ? '' : raysHtml('qr-curtain__glow')}
        <span class="qr-curtain__gem qk-gem" data-tone="violet" aria-hidden="true">${charm('eye')}</span>
        <strong>Eyes on me</strong>
        <small>Click anywhere to lift the curtain</small>
    </div>`;
}

// ─── Showdown Arena ─────────────────────────────────────────────────────────

const FLOWER_STAGES = ['🌱', '🌿', '🌷', '🌸', '🌻', '🌺'];

/** The flower a Growth Festival team shows after `score` good answers (no number ever shown). */
export function growthFlower(score) {
    const n = Math.max(0, Math.floor(Number(score) || 0));
    return FLOWER_STAGES[Math.min(FLOWER_STAGES.length - 1, Math.floor(n / 2))];
}

/** The hot seat chip under a team: who answers this question ('' hides it). */
export function seatHtml(name) {
    return `<span class="qr-lane__seat" data-qr-seat${name ? '' : ' hidden'}><i class="fas fa-microphone" aria-hidden="true"></i><b>${esc(name)}</b></span>`;
}

const CREW_SHOWN = 10;

/** One hero's face: the avatar, or the first letter on the team's colour. The name is its tooltip. */
export function faceHtml(id, face, { cls = '', i = 0 } = {}) {
    const name = String(face?.name || 'Hero');
    const inner = face?.avatar
        ? `<img src="${esc(face.avatar)}" alt="" loading="lazy" decoding="async">`
        : `<span>${esc(name.charAt(0).toUpperCase())}</span>`;
    return `<li class="qr-face${cls}" data-qr-face="${esc(id)}" data-name="${esc(name)}" title="${esc(name)}" style="--i:${i}">${inner}<small class="qr-face__name">${esc(name)}</small></li>`;
}

/** The team's heroes under its name (the hot seat hero ringed); a long team ends in "+N" naming the rest. */
export function crewHtml(sd, team, index, faceOf = () => null) {
    if (team.dragon) return '<ul class="qr-lane__crew qr-lane__crew--dragon" aria-hidden="true"><li class="qr-face qr-face--dragon"><span>🐉</span></li></ul>';
    const members = team.members || [];
    if (!members.length) return '';
    const seated = showdownAnswerer(sd, index);
    // the hot seat hero is never hidden behind "+N"
    const order = seated ? [seated, ...members.filter((id) => id !== seated)] : members;
    const shown = order.length > CREW_SHOWN + 1 ? order.slice(0, CREW_SHOWN) : order;
    const rest = order.slice(shown.length);
    const faces = shown.map((id, i) => faceHtml(id, faceOf(id), { cls: id === seated ? ' is-seat' : '', i })).join('');
    const restNames = rest.map((id) => faceOf(id)?.name || 'Hero').join(', ');
    const more = rest.length ? `<li class="qr-face qr-face--more" data-name="${esc(restNames)}" title="${esc(restNames)}" style="--i:${shown.length}"><span>+${rest.length}</span></li>` : '';
    return `<ul class="qr-lane__crew" aria-label="${esc(team.name)}: ${esc(order.map((id) => faceOf(id)?.name || 'Hero').join(', '))}" style="--n:${shown.length + (rest.length ? 1 : 0)}">${faces}${more}</ul>`;
}

/** How each game introduces itself on the projector: the eyebrow, its drawing on its enamel, and the one-line rule. */
export const SHOWDOWN_MODE_LOOKS = Object.freeze({
    race: { eyebrow: 'Showdown Arena', charm: 'balloon', tone: 'sapphire', rule: '' },
    tug: { eyebrow: 'Tug of War', charm: 'rope', tone: 'emerald', rule: 'Every point pulls the rope your way' },
    survivor: { eyebrow: 'Survivor', charm: 'heart', tone: 'violet', rule: 'A wrong answer costs a heart · the last team standing wins' },
    treasure: { eyebrow: 'Treasure Showdown', charm: 'chest', tone: 'teal', rule: 'Every point opens a chest: coins, a steal, or a double' }
});

const MODE_SPLASH = {
    race: { title: 'The Race' },
    tug: { title: 'Tug of War' },
    survivor: { title: 'Survivor' },
    treasure: { title: 'Treasure Hunt' }
};

/** The game's title card as the arena opens: what this game is and how to win, in one line. */
export function modeSplashHtml(sd) {
    if (!sd || sd.growth) return '';
    const r = sd.rules || {};
    const mode = MODE_SPLASH[r.mode] ? r.mode : 'race';
    const look = MODE_SPLASH[mode];
    const rule = mode === 'tug' ? `Every point pulls the rope your way · pull ${r.tugN} ahead to win`
        : mode === 'survivor' ? `${r.lives} heart${r.lives === 1 ? '' : 's'} each · a wrong answer costs one · the last team standing wins`
            : mode === 'treasure' ? 'Every point opens a treasure chest: coins, a double, or a steal'
                : r.goal === 'points' ? `Climb to ${r.goalN} first` : r.goal === 'questions' ? `${r.goalN} questions · the most points wins` : 'Answer right, climb higher · the most points wins';
    return `<div class="qr-splash qr-splash--${mode}" data-qr-splash aria-hidden="true">
        ${raysHtml('qr-splash__rays')}
        <span class="qr-splash__icon qk-gem" data-tone="${SHOWDOWN_MODE_LOOKS[mode].tone}">${charm(SHOWDOWN_MODE_LOOKS[mode].charm)}</span>
        <b class="qr-splash__title qk-ribbon">${esc(look.title)}</b>
        <span class="qr-splash__rule">${esc(rule)}</span>
    </div>`;
}

/** Survivor: a team's hearts (full ones first, lost ones as cracked outlines). */
export function heartsHtml(lives, max) {
    const n = Math.max(0, Math.min(5, Number(max) || 0));
    if (!n) return '';
    const left = Math.max(0, Math.min(n, Number(lives) || 0));
    const hearts = Array.from({ length: n }, (_, i) => `<i class="qr-heart${i < left ? (left === 1 ? ' is-last' : '') : ' is-lost'}" style="--i:${i}"><i class="fas ${i < left ? 'fa-heart' : 'fa-heart-crack'}"></i></i>`).join('');
    return `<span class="qr-lane__hearts" data-qr-hearts aria-label="${left} heart${left === 1 ? '' : 's'} left">${hearts}</span>`;
}

const CHEST_LOOKS = {
    coins: { icon: 'fa-coins', tone: 'gold' },
    double: { icon: 'fa-gem', tone: 'gem' },
    steal: { icon: 'fa-hand-sparkles', tone: 'steal' }
};

/**
 * Treasure: the chest that pops open over a lane after a point. chest: { kind, amount }; `from` names the
 * team a steal took its coin from.
 */
export function chestHtml(chest, { from = '' } = {}) {
    if (!chest) return '';
    const look = CHEST_LOOKS[chest.kind] || CHEST_LOOKS.coins;
    const prize = chest.kind === 'double' ? '×2 next point'
        : chest.kind === 'steal' ? `Steal! +1${from ? ` from ${from}` : ''}`
            : `+${chest.amount} coin${chest.amount === 1 ? '' : 's'}`;
    const coins = chest.kind === 'coins' ? Array.from({ length: Math.min(3, chest.amount) + 2 }, (_, i) => `<i style="--i:${i}"></i>`).join('') : '';
    return `<div class="qr-chest qr-chest--${look.tone}" aria-hidden="true">
        <span class="qr-chest__glow"></span>
        <span class="qr-chest__coins">${coins}</span>
        <span class="qr-chest__box"><span class="qr-chest__lid"></span><span class="qr-chest__gold"></span><span class="qr-chest__lock"></span></span>
        <span class="qr-chest__prize"><i class="fas ${look.icon}"></i> ${esc(prize)}</span>
    </div>`;
}

/**
 * A lane's place chip: 1st (gold), 2nd (silver), 3rd (bronze), then plain. `place` 0 hides it (nothing
 * has happened yet). A team over the line of a race wears its place for good (`done`).
 */
export function placeChipHtml(place, { done = false } = {}) {
    const p = Number(place) || 0;
    const tone = p >= 1 && p <= 3 ? ` is-p${p}` : '';
    return `<span class="qr-lane__place${tone}${done ? ' is-done' : ''}" data-qr-place data-place="${p}"${p ? '' : ' hidden'} aria-label="${p ? `${ordinalPlace(p)} place` : ''}">${done ? '<i class="fas fa-flag-checkered" aria-hidden="true"></i>' : ''}<b>${p ? ordinalPlace(p) : ''}</b></span>`;
}

/** The Race's hot-air balloon, in the team's colour, with its badge on the envelope and a burner that flares on a point. */
function balloonHtml(badge) {
    return `<svg class="qr-balloon" viewBox="0 0 120 164" aria-hidden="true">
            <defs>
                <radialGradient id="qrBalloonLight" cx=".34" cy=".2" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".72"/><stop offset=".34" stop-color="#fff" stop-opacity=".12"/><stop offset=".62" stop-color="#1a0d2e" stop-opacity="0"/><stop offset="1" stop-color="#1a0d2e" stop-opacity=".5"/></radialGradient>
                <linearGradient id="qrBalloonGold" x2="0" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#f0b441"/><stop offset="1" stop-color="#a9681a"/></linearGradient>
                <linearGradient id="qrBalloonWicker" x2="1"><stop stop-color="#d99b55"/><stop offset=".45" stop-color="#b87436"/><stop offset="1" stop-color="#6d3f19"/></linearGradient>
            </defs>
            <path d="M43 118L50 143M77 118L70 143M56 120V143M64 120V143" stroke="#7a5128" stroke-width="1.700" fill="none"/>
            <path class="qr-balloon__flame" d="M60 140C52 134 55 128 60 119C65 128 68 134 60 140Z" fill="#ffd34d"/>
            <path d="M60 3C95 3 117 30 117 60C117 86 91 103 78 120H42C29 103 3 86 3 60C3 30 25 3 60 3Z" fill="var(--qr-team)"/>
            <path d="M60 3C74 3 83 30 83 60C83 86 74 103 69 120H51C46 103 37 86 37 60C37 30 46 3 60 3Z" fill="#fff6df" opacity=".88"/>
            <path d="M60 3C66 3 70 30 70 60C70 86 66 103 63.500 120H56.500C54 103 50 86 50 60C50 30 54 3 60 3Z" fill="var(--qr-team)"/>
            <path d="M14 88C40 99 80 99 106 88C101 95 95 101 90 106C72 112 48 112 30 106C25 101 19 95 14 88Z" fill="url(#qrBalloonGold)"/>
            <path d="M60 3C95 3 117 30 117 60C117 86 91 103 78 120H42C29 103 3 86 3 60C3 30 25 3 60 3Z" fill="url(#qrBalloonLight)"/>
            <rect x="41" y="117" width="38" height="5.600" rx="2.800" fill="url(#qrBalloonGold)"/>
            <path d="M46 142H74L71.500 160C71.300 162 48.700 162 48.500 160Z" fill="url(#qrBalloonWicker)"/>
            <path d="M47 148H73M47.700 154H72.300" stroke="#5b3413" stroke-opacity=".35" stroke-width="1.600"/>
            <rect x="44" y="140" width="32" height="4.600" rx="2.300" fill="url(#qrBalloonGold)"/>
        </svg><span class="qr-lane__runner" aria-hidden="true">${badge}</span>`;
}

function laneHtml(sd, team, index, level, nameOf, faceOf, place = 0) {
    const style = `--qr-team:${esc(team.color)};--qr-level:${level.toFixed(3)};--i:${index}`;
    const badge = team.emoji ? teamIconHtml(team.emoji) : esc(team.shape);
    const got = sd.roundScorers?.includes(index) ? ' is-got' : '';
    const dragon = team.dragon ? ' qr-lane--dragon' : '';
    // every lane keeps the chip's row (an empty one stays invisible), so the bars line up
    const seat = sd.rules?.hotseat ? seatHtml(team.dragon ? '' : nameOf(showdownAnswerer(sd, index))) : '';
    const crew = crewHtml(sd, team, index, faceOf);
    if (sd.growth) {
        return `<li class="qr-lane qr-lane--growth${got}${dragon}" data-team="${index}" style="${style}">
            <div class="qr-lane__pot" aria-hidden="true"><span class="qr-lane__flower" data-qr-flower>${growthFlower(team.score)}</span></div>
            <div class="qr-lane__name"><span class="qr-lane__badge">${badge}</span>${esc(team.name)}</div>
            ${crew}${seat}
        </li>`;
    }
    const mode = sd.rules?.mode || 'race';
    const finish = sd.rules?.goal === 'points' && mode !== 'survivor' ? `<span class="qr-lane__finish" aria-hidden="true">${charm('star')}</span>` : '';
    const out = team.out ? ' is-out' : '';
    const done = team.done ? ' is-done' : '';
    return `<li class="qr-lane${got}${dragon}${out}${done}" data-team="${index}" style="${style}">
        ${placeChipHtml(place, { done: team.done })}
        <div class="qr-lane__track">${finish}<div class="qr-lane__bar">${mode === 'race' ? balloonHtml(badge) : ''}</div>
            ${team.streak >= 2 ? `<span class="qr-lane__streak" aria-label="${team.streak} in a row"><i class="fas fa-fire"></i>${team.streak}</span>` : ''}
            <span class="qr-lane__tick" aria-hidden="true"><i class="fas fa-check"></i></span>
            ${mode === 'survivor' ? `<span class="qr-lane__crest" aria-hidden="true">${badge}</span>` : ''}
            ${mode === 'survivor' ? heartsHtml(team.lives, sd.rules.lives) : ''}
            ${mode === 'treasure' ? `<span class="qr-lane__dbl" data-qr-dbl${team.dbl ? '' : ' hidden'}><i class="fas fa-gem" aria-hidden="true"></i>×2</span>` : ''}
            ${mode === 'survivor' ? `<span class="qr-lane__stamp" data-qr-stamp${team.out ? '' : ' hidden'}>Out</span>` : ''}
        </div>
        <div class="qr-lane__score" data-qr-score>${team.score}</div>
        <div class="qr-lane__name"><span class="qr-lane__badge">${badge}</span>${esc(team.name)}</div>
        ${crew}${seat}
    </li>`;
}

const CARD_MARKS = ['▲', '◆', '●', '■'];

/**
 * The question card of a deck show: the question, up to four options (A–D with game-show shapes), and,
 * once revealed, the right one lit with a line of why. card: { q, opts[], correct, why, src, n, total, revealed }.
 */
export function deckCardHtml(card) {
    if (!card) return '';
    const opts = (card.opts || []).slice(0, 4).map((t, i) => {
        const state = card.revealed ? (i === card.correct ? ' is-right' : ' is-out') : '';
        return `<li class="qr-card__opt qr-card__opt--${i}${state}" style="--i:${i}"><span class="qr-card__mark" aria-hidden="true">${CARD_MARKS[i]}</span><b>${String.fromCharCode(65 + i)}</b><span class="qr-card__text">${esc(t)}</span></li>`;
    }).join('');
    return `<div class="qr-card__inner">
        <p class="qr-card__src"><i class="fas fa-${card.tag === 'quiz' ? 'scroll' : card.tag === 'grammar' ? 'hammer' : 'book-open'}" aria-hidden="true"></i> ${esc(card.src || 'Question')}${card.total ? ` · ${card.n} of ${card.total}` : ''}</p>
        <p class="qr-card__q">${esc(card.q)}</p>
        <ol class="qr-card__opts" style="--n:${Math.min(4, (card.opts || []).length)}">${opts}</ol>
        <p class="qr-card__why"${card.revealed && card.why ? '' : ' hidden'}><i class="fas fa-lightbulb" aria-hidden="true"></i> ${esc(card.why || '')}</p>
    </div>`;
}

/** The answer clock: a ring that empties second by second (a CSS variable, no per-frame work). */
export function clockHtml(left, total) {
    const k = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
    return `<div class="qr-sd__count${left <= 3 ? ' is-low' : ''}" data-qr-count style="--k:${k.toFixed(3)}" role="timer" aria-label="${left} seconds left"><b data-qr-count-n>${left}</b></div>`;
}

/**
 * Tug of War: the two teams face each other across a rope. The knot sits in the middle and slides a
 * step towards a team for every point it leads by; across a team's line (tugN ahead) it wins.
 */
export function tugHtml(sd, { nameOf = () => '', faceOf = () => null } = {}) {
    const [a, b] = sd.teams;
    const n = sd.rules.tugN;
    const pull = showdownBarLevels(sd)[0];
    const side = (team, i) => {
        const seat = sd.rules?.hotseat ? seatHtml(team.dragon ? '' : nameOf(showdownAnswerer(sd, i))) : '';
        return `<div class="qr-tug__side qr-tug__side--${i ? 'b' : 'a'}${sd.roundScorers?.includes(i) ? ' is-got' : ''}" data-team="${i}" style="--qr-team:${esc(team.color)};--i:${i}">
            <div class="qr-lane__score" data-qr-score>${team.score}</div>
            <div class="qr-lane__name"><span class="qr-lane__badge">${team.emoji ? teamIconHtml(team.emoji) : esc(team.shape)}</span>${esc(team.name)}</div>
            ${team.streak >= 2 ? `<span class="qr-lane__streak" aria-label="${team.streak} in a row"><i class="fas fa-fire"></i>${team.streak}</span>` : ''}
            ${crewHtml(sd, team, i, faceOf)}${seat}
        </div>`;
    };
    // a notch for every step of the way to each team's line
    const ticks = Array.from({ length: n * 2 - 1 }, (_, k) => {
        const step = k - (n - 1);
        return `<i class="${step === 0 ? 'is-mid' : ''}" style="--x:${(50 + (step / n) * 38).toFixed(2)}%"></i>`;
    }).join('');
    return `<section class="qr-tug" data-qr-tug style="--pull:${pull.toFixed(3)};--qr-a:${esc(a.color)};--qr-b:${esc(b.color)}">
        ${side(a, 0)}
        <div class="qr-tug__field" aria-hidden="true">
            <span class="qr-tug__zone qr-tug__zone--a"></span><span class="qr-tug__zone qr-tug__zone--b"></span>
            <span class="qr-tug__ticks">${ticks}</span>
            <span class="qr-tug__line qr-tug__line--a"></span><span class="qr-tug__line qr-tug__line--b"></span>
            <span class="qr-tug__mark"><span class="qr-tug__rope"></span><span class="qr-tug__knot qk-gem" data-tone="ruby"><i class="fas fa-flag"></i></span></span>
            <span class="qr-tug__end qr-tug__end--a">${a.emoji ? teamIconHtml(a.emoji) : esc(a.shape)}</span>
            <span class="qr-tug__end qr-tug__end--b">${b.emoji ? teamIconHtml(b.emoji) : esc(b.shape)}</span>
        </div>
        ${side(b, 1)}
    </section>`;
}

/** Each lane's place while the show runs (0s before anything has happened, and in the Garden). */
export function livePlaces(sd) {
    if (!sd || sd.growth || !showdownWinners(sd).length) return (sd?.teams || []).map(() => 0);
    // a team still on 0 has no place to show yet (four teams "2nd" on nothing says nothing); Survivor's hearts always count
    const survivor = sd.rules?.mode === 'survivor';
    return showdownPlaces(sd).map((p, i) => (survivor || sd.teams[i].score > 0 || sd.teams[i].done ? p : 0));
}

/** A class's title with its own logo drawn, not typed ("📚 Junior B · Tuesday"). */
function titleHtml(title) {
    const [, logo, rest] = /^(\p{Extended_Pictographic}\S*)\s+(.+)$/u.exec(String(title ?? '')) || [];
    return logo ? `${classLogoHtml(logo)} ${esc(rest)}` : esc(title);
}

/** The arena. `nameOf(id)` gives a hero's first name (hot seat), `faceOf(id)` { name, avatar } for the crews, `card` the deck's question. */
export function showdownHtml(sd, { secondsLeft = null, secondsTotal = 0, nameOf = () => '', faceOf = () => null, card = null } = {}) {
    if (!sd) return '';
    const levels = showdownBarLevels(sd);
    const mode = sd.rules?.mode || 'race';
    const look = SHOWDOWN_MODE_LOOKS[mode] || SHOWDOWN_MODE_LOOKS.race;
    const tug = mode === 'tug' && sd.teams.length === 2;
    const lanes = tug ? tugHtml(sd, { nameOf, faceOf })
        : `<ol class="qr-sd__lanes${sd.teams.length > 4 ? ' is-many' : ''}" style="--n:${sd.teams.length}">${sd.teams.map((t, i) => laneHtml(sd, t, i, levels[i], nameOf, faceOf, livePlaces(sd)[i])).join('')}</ol>`;
    const everyone = sd.rules?.style === 'all';
    const how = sd.rules?.hotseat ? 'The hero at the microphone answers for the team'
        : everyone ? 'Every team writes its answer: the Wand gives the points' : 'Answer out loud: the Wand gives the point';
    const foot = look.rule ? `${look.rule} · ${how.charAt(0).toLowerCase()}${how.slice(1)}` : how;
    return `
    <header class="qr-sd__head">
        <h2 class="qr-sd__title qk-ribbon"><span class="qr-sd__gem qk-gem" data-tone="${sd.growth ? 'rose' : look.tone}" aria-hidden="true">${charm(sd.growth ? 'bloom' : look.charm)}</span>${titleHtml(sd.title)}</h2>
        <div class="qr-sd__slip"><p class="qr-sd__eyebrow">${sd.growth ? 'Garden Showdown' : look.eyebrow}</p>
        ${sd.growth ? `<p class="qr-sd__round">${sd.rules?.goal === 'questions' ? `<span data-qr-goal>${esc(showdownGoalText(sd))}</span> · ` : ''}Every good answer helps your flower grow</p>`
        : `<p class="qr-sd__round"><span data-qr-goal>${esc(showdownGoalText(sd))}</span>${sd.rules?.goal === 'points' ? ` · Question <b data-qr-round>${sd.round}</b>` : ''}</p>`}</div>
        <p class="qr-sd__golden" data-qr-golden${sd.golden ? '' : ' hidden'}><i class="fas fa-coins" aria-hidden="true"></i> ${sd.growth ? 'Golden question · flowers grow twice' : 'Golden question · double points'}</p>
        <p class="qr-sd__blind" data-qr-blind${sd.blind && !sd.growth ? '' : ' hidden'}><i class="fas fa-eye-slash" aria-hidden="true"></i> Scores hidden · the big reveal comes at the end</p>
        ${secondsLeft != null ? clockHtml(secondsLeft, secondsTotal || secondsLeft) : ''}
    </header>
    <section class="qr-card" data-qr-card${card ? '' : ' hidden'}>${deckCardHtml(card)}</section>
    ${lanes}
    <p class="qr-sd__foot">${esc(foot)}</p>`;
}

/** The finale: a podium and the star players (or, for Growth Festival, the whole garden in bloom: everyone wins). */
export function showdownFinaleHtml(sd, { nameOf = () => '', faceOf = () => null } = {}) {
    if (!sd) return '';
    if (sd.growth) {
        return `
        <div class="qr-sd__finale qr-sd__finale--growth">
            <h2 class="qr-sd__title qk-ribbon">What a garden!</h2>
            <ul class="qr-garden">${sd.teams.map((t, i) => `<li style="--qr-team:${esc(t.color)};--i:${i}"><span class="qr-garden__flower">${growthFlower(t.score + 4)}</span><b>${esc(t.name)}</b>${finaleFaces(t, faceOf)}</li>`).join('')}</ul>
            <p class="qr-sd__foot">Every team helped the garden grow.</p>
        </div>`;
    }
    const standings = showdownStandings(sd);
    const winners = new Set(showdownWinners(sd));
    const top = standings.slice(0, 3);
    // podium order: 2nd, 1st, 3rd
    const order = [top[1], top[0], top[2]].filter(Boolean);
    const step = (t) => `<li class="qr-podium__step qr-podium__step--${t.place}" style="--qr-team:${esc(t.color)}">
        <span class="qr-podium__badge">${t.place === 1 ? `${raysHtml('qr-podium__rays')}<span class="qr-podium__crown">${charm('crown')}</span>` : ''}<span>${t.emoji ? teamIconHtml(t.emoji) : esc(t.shape)}</span></span>
        <b class="qr-podium__name">${esc(t.name)}</b>
        ${sd.rules?.mode === 'survivor' ? heartsHtml(t.lives, sd.rules.lives) : ''}
        ${t.place === 1 ? finaleFaces(t, faceOf) : ''}
        <span class="qr-podium__score">${t.score}</span>
        <span class="qr-podium__block"><small>${ordinalPlace(t.place)}</small>${podiumLine(sd, t)}</span>
    </li>`;
    const champion = standings.filter((t) => winners.has(t.index)).map((t) => esc(t.name)).join(' & ');
    const ties = showdownTieBreaks(sd).map((b) => `<li><i class="fas fa-stopwatch" aria-hidden="true"></i> ${esc(sd.teams[b.first].name)} and ${esc(sd.teams[b.second].name)} both have ${b.score}: <b>${esc(sd.teams[b.first].name)} got there first</b></li>`).join('');
    const rest = standings.slice(3);
    const dragonWon = standings.some((t) => t.dragon && winners.has(t.index)) && winners.size === 1;
    const stars = showdownStarPlayers(sd).slice(0, 3);
    return `
    <div class="qr-sd__finale">
        <p class="qr-sd__eyebrow">${dragonWon ? 'The Dragon wins this time' : FINALE_EYEBROW[sd.rules?.mode] || 'Showdown champions'}</p>
        <h2 class="qr-sd__title qk-ribbon"><span class="qr-sd__gem qk-gem" data-tone="gold" aria-hidden="true">${charm('trophy')}</span>${champion || 'A draw!'}</h2>
        <ol class="qr-podium">${order.map(step).join('')}</ol>
        ${rest.length ? `<ol class="qr-field" aria-label="The rest of the field">${rest.map((t, i) => `<li style="--qr-team:${esc(t.color)};--i:${i}"><span class="qr-field__place">${ordinalPlace(t.place)}</span><span class="qr-field__badge">${t.emoji ? teamIconHtml(t.emoji) : esc(t.shape)}</span><b>${esc(t.name)}</b><span class="qr-field__score">${t.score}</span></li>`).join('')}</ol>` : ''}
        ${ties ? `<ul class="qr-tiebreak">${ties}</ul>` : ''}
        ${stars.length ? `<div class="qr-stars"><p class="qr-stars__title">Star players</p>
            <ul>${stars.map((p, i) => `<li style="--i:${i}">${starFace(p.id, faceOf)}<b>${esc(nameOf(p.id) || 'Hero')}</b><span>${p.pts}</span></li>`).join('')}</ul></div>` : ''}
    </div>`;
}

/** After the reward: the stars landed on monthly and total stars (today's stars stay free). */
export function paidBannerHtml(paid, stars, { podium = false } = {}) {
    const n = Math.max(0, Number(paid) || 0);
    const k = Math.max(1, Math.min(3, Number(stars) || 1));
    const tiers = podium ? [k, Math.max(1, k - 1), Math.max(1, k - 2)].map((x, i) => `${i + 1}${['st', 'nd', 'rd'][i]} ${'★'.repeat(x)}`).join(' · ') : '';
    const text = !n ? 'These heroes already have their Showdown stars'
        : podium ? `Podium stars for ${n} hero${n === 1 ? '' : 'es'} · ${tiers}`
            : `${'★'.repeat(k)} Showdown stars for ${n} hero${n === 1 ? '' : 'es'}`;
    return `<p class="qr-sd__paid" data-qr-paid role="status"><b>${esc(text)}</b><small>Added to this month's and all-time stars · today's stars are still to earn</small></p>`;
}

/** Under a podium place: how the team got there (crossed the line 2nd, knocked out last, still standing). */
function podiumLine(sd, t) {
    const mode = sd.rules?.mode;
    if (mode === 'survivor') return `<em>${!t.out ? 'still standing' : t.place === 2 ? 'last to fall' : 'knocked out'}</em>`;
    if (sd.rules?.goal === 'points' && mode !== 'tug' && !sd.growth) return t.done ? '<em><i class="fas fa-flag-checkered" aria-hidden="true"></i> over the line</em>' : '';
    return '';
}

const FINALE_EYEBROW = { tug: 'Tug of War champions', survivor: 'Last team standing', treasure: 'Treasure champions' };

/** The winners' faces on the podium (up to 12; the names are the tooltips). */
function finaleFaces(team, faceOf) {
    if (team.dragon || !team.members?.length) return '';
    return `<ul class="qr-podium__crew">${team.members.slice(0, 12).map((id, i) => faceHtml(id, faceOf(id), { i })).join('')}</ul>`;
}

function starFace(id, faceOf) {
    const f = faceOf(id);
    return f?.avatar ? `<span class="qr-stars__face"><img src="${esc(f.avatar)}" alt="" decoding="async"></span>` : '';
}

// ─── Charms (Sound Charms, Look here, Spotlight) ────────────────────────────

/** The comic word a Sound Charm bursts onto the projector ("TA-DAA!"), with a ring of rays. */
export function charmBurstHtml({ word = '', icon = 'fa-wand-magic-sparkles', from = '#f59e0b', to = '#fde047' } = {}) {
    return `<div class="qr-charm__burst" style="--qr-from:${esc(from)};--qr-to:${esc(to)}">
        ${raysHtml('qr-charm__rays')}
        <span class="qr-charm__word"><i class="fas ${esc(icon)}" aria-hidden="true"></i> ${esc(word)}</span>
    </div>`;
}

/** "Look here": a pulsing beacon of rings where the teacher pointed on the Wand's map. */
export function beaconHtml() {
    return `<span class="qr-beacon__ring" aria-hidden="true"></span>
        <span class="qr-beacon__ring qr-beacon__ring--2" aria-hidden="true"></span>
        <span class="qr-beacon__core" aria-hidden="true">${charm('star')}</span>
        <span class="qr-beacon__label">Look here!</span>`;
}

/** Hero Spotlight: the room dims, a beam falls on one hero ("your turn"). */
export function spotlightHtml({ name = 'Hero', avatar = '', line = 'Your turn!' } = {}) {
    const face = avatar
        ? `<img src="${esc(avatar)}" alt="" decoding="async">`
        : `<span>${esc(String(name).charAt(0).toUpperCase())}</span>`;
    return `<div class="qr-spot__beam" aria-hidden="true"></div>
    <div class="qr-spot__motes" aria-hidden="true">${'<i></i>'.repeat(8)}</div>
    <div class="qr-spot__stage">
        <span class="qr-spot__portrait">${raysHtml('qr-spot__rays')}<span class="qr-spot__face">${face}</span></span>
        <strong class="qr-spot__name">${esc(name)}</strong>
        <span class="qr-spot__line"><i class="fas fa-star" aria-hidden="true"></i> ${esc(line)} <i class="fas fa-star" aria-hidden="true"></i></span>
    </div>
    <p class="qr-spot__hint">Click anywhere to close</p>`;
}
