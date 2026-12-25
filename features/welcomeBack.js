// Welcome Back: the whole sky turns when a teacher welcomes a hero back after an absence.
// The rain stops, the grey clouds part, the sun climbs behind the hero, a rainbow arcs over them
// and the bonus stars drop in one by one, each on its own note.
// Every animation is transform/opacity only (no animated filters) so it stays smooth on
// classroom laptops. Loaded on demand, so none of this sits in the startup bundle.
// The portrait, title and gift pill are the award moments' own (styles/award_moments.css);
// the beats are shared with the music (MOMENT_BEATS.welcome in utils/awardSound/cues.mjs).

import '../styles/award_moments.css';
import '../styles/welcome_back.css';
import { playSound } from '../audio.js';
import { MOMENT_BEATS } from '../utils/awardSound/cues.mjs';
import { takeStage } from '../ui/awardStage.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { heroFaceAttr } from '../ui/core/heroFace.mjs';

const MODAL_ID = 'welcome-back-modal';
const SHOW_MS = 6800;
const EXIT_MS = 380;

let closeTimer = null;
let activeClose = null;

function messageFor(stars) {
    if (stars >= 2) return 'The rain has cleared and the whole class is glad you are back.';
    if (stars >= 1.5) return 'The sky looks brighter with you here again.';
    return 'We are so glad you are back. The sun came out just for you!';
}

const STAR_PATH = 'M12 1.8l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.56l-6.18 3.25L7 13.93 2 9.06l6.91-1z';

function starToken(i, half) {
    const clip = half ? `<clipPath id="wb-half-${i}"><rect x="0" y="0" width="12" height="24"/></clipPath>` : '';
    return `<span class="wb-token${half ? ' wb-token--half' : ''}" style="--i:${i}">
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <defs>${clip}</defs>
            <path class="wb-token__ghost" d="${STAR_PATH}"/>
            <path class="wb-token__fill" d="${STAR_PATH}" ${half ? `clip-path="url(#wb-half-${i})"` : ''}/>
        </svg>
    </span>`;
}

function starTokens(stars) {
    const whole = Math.floor(stars);
    const half = stars - whole >= 0.5;
    const out = [];
    for (let i = 0; i < whole; i++) out.push(starToken(i, false));
    if (half) out.push(starToken(whole, true));
    return { html: out.join(''), count: out.length };
}

/** "½", "1", "1½", "2" */
const amountText = (stars) => `${Math.floor(stars) || ''}${stars % 1 >= 0.5 ? '½' : ''}`;

function rainDrops(n) {
    return Array.from({ length: n }, (_, i) => `<i style="left:${((i * 61) % 100)}%;top:${((i * 47 + (i * i) % 13) % 100) - 25}%;animation-delay:-${((i * 0.13) % 0.6).toFixed(2)}s"></i>`).join('');
}

function cloudSvg(cls) {
    const shape = 'M30 82a24 24 0 0 1 2-47.8A32 32 0 0 1 92 26a26 26 0 0 1 40 17 20 20 0 0 1-2 39z';
    return `<svg class="wb-cloud ${cls}" viewBox="0 0 160 90" aria-hidden="true">
        <path fill="url(#wb-grey)" d="${shape}"/>
        <path class="wb-cloud__white" fill="url(#wb-white)" d="${shape}"/>
    </svg>`;
}

const RAINBOW = [['#ff6f7d', 0], ['#ffa24f', 1], ['#ffdc55', 2], ['#6fdc8c', 3], ['#5bb8ff', 4], ['#a98bff', 5]];

const flower = (x, y, color) => `<g transform="translate(${x} ${y})"><circle cx="-3" cy="0" r="2.6" fill="${color}"/><circle cx="3" cy="0" r="2.6" fill="${color}"/><circle cx="0" cy="-3" r="2.6" fill="${color}"/><circle cx="0" cy="3" r="2.6" fill="${color}"/><circle r="2" fill="#ffe27a"/></g>`;

function markup(firstName, stars, avatar, low, studentId = '') {
    const tokens = starTokens(stars);
    const name = esc(firstName);
    return `
    <div class="wb-sky" aria-hidden="true">
        <svg width="0" height="0"><defs>
            <linearGradient id="wb-grey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b9bb3"/><stop offset="1" stop-color="#5b6b85"/></linearGradient>
            <linearGradient id="wb-white" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#ffffff"/><stop offset="1" stop-color="#d5ecfb"/></linearGradient>
            <linearGradient id="wb-hill-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9e88b"/><stop offset="1" stop-color="#63c376"/></linearGradient>
            <linearGradient id="wb-hill-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fdc72"/><stop offset="1" stop-color="#2f9f5e"/></linearGradient>
        </defs></svg>
        <span class="wb-sky__storm"></span>
        <span class="wb-sky__day"></span>
        <span class="wb-sun"><span class="wb-sun__rays"></span><span class="wb-sun__disc"></span></span>
        <svg class="wb-rainbow" viewBox="0 0 400 200">
            ${RAINBOW.map(([color, i]) => `<path d="M${10 + i * 11} 200a${190 - i * 11} ${190 - i * 11} 0 0 1 ${380 - i * 22} 0" stroke="${color}"/>`).join('')}
        </svg>
        <svg class="wb-hills" viewBox="0 0 1000 220" preserveAspectRatio="none">
            <path fill="url(#wb-hill-a)" d="M0 74C150 16 300 30 480 74s330 6 520-34v180H0z"/>
            <path fill="url(#wb-hill-b)" d="M0 142c190-70 380-62 560-22s300 22 440-12v112H0z"/>
        </svg>
        <svg class="wb-flowers" viewBox="0 0 1000 120" preserveAspectRatio="xMidYMax slice">
            ${[[60, 74, '#fff'], [128, 98, '#ffb3cb'], [205, 70, '#fff'], [268, 104, '#ffd3e0'], [742, 100, '#fff'], [806, 76, '#ffb3cb'], [872, 104, '#fff'], [940, 78, '#ffd3e0']].map((f) => flower(...f)).join('')}
        </svg>
        ${cloudSvg('wb-cloud--l')}${cloudSvg('wb-cloud--r')}
        <span class="wb-rain">${rainDrops(low ? 22 : 56)}</span>
        <span class="wb-bird wb-bird--1"><svg viewBox="0 0 24 10"><path d="M1 8q5-7 11 0q6-7 11 0"/></svg></span>
        <span class="wb-bird wb-bird--2"><svg viewBox="0 0 24 10"><path d="M1 8q5-7 11 0q6-7 11 0"/></svg></span>
    </div>
    <div class="wb-stage" role="dialog" aria-modal="true" aria-labelledby="wb-name">
        <h2 id="wb-name" class="amx-title wb-title"><small>Welcome back</small><strong>${name}!</strong></h2>
        <span class="amx-medal wb-medal"><span class="amx-medal__face">${avatar ? `<img src="${esc(avatar)}" alt="" decoding="async">` : `<b${heroFaceAttr(studentId)} aria-hidden="true">${esc(firstName.charAt(0).toUpperCase())}</b>`}</span></span>
        <div class="wb-tokens" aria-hidden="true">${tokens.html}</div>
        <p class="wb-card"><b>+${amountText(stars)} bonus ${stars > 1 ? 'stars' : 'star'}</b><span>${messageFor(stars)}</span></p>
        <p class="wb-hint">Tap anywhere to continue</p>
    </div>`;
}

function close(modal) {
    if (!modal.isConnected || modal.classList.contains('is-leaving')) return;
    clearTimeout(closeTimer);
    modal.classList.add('is-leaving');
    document.removeEventListener('keydown', activeClose);
    activeClose = null;
    modal.wbLeave?.();
    setTimeout(() => modal.remove(), EXIT_MS);
}

/**
 * Show the Welcome Back scene for a returning student.
 * `hold: true` keeps it open (used by the preview harness for screenshots).
 */
export function showWelcomeBack(firstName, stars, { avatar = '', studentId = '', hold = false } = {}) {
    const amount = Math.max(0.5, Number(stars) || 0.5);
    clearTimeout(closeTimer);
    if (activeClose) document.removeEventListener('keydown', activeClose);
    const old = document.getElementById(MODAL_ID);
    old?.wbLeave?.();
    old?.remove();

    const low = detectLowPowerTier();
    const beat = MOMENT_BEATS.welcome;
    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = `wb-modal${low ? ' wb-modal--low' : ''}`;
    modal.innerHTML = markup(String(firstName || 'Hero'), amount, avatar, low, studentId);
    for (const [name, seconds] of Object.entries(beat)) modal.style.setProperty(`--${name}`, `${seconds}s`);
    modal.style.setProperty('--tokens', String(Math.ceil(amount)));
    modal.wbLeave = takeStage();
    document.body.appendChild(modal);
    playSound(`welcome_back_${Math.max(1, Math.min(3, Math.ceil(amount)))}`);

    modal.addEventListener('click', () => close(modal));
    activeClose = (e) => { if (e.key === 'Escape' || e.key === 'Enter') close(modal); };
    document.addEventListener('keydown', activeClose);
    if (!hold) closeTimer = setTimeout(() => close(modal), SHOW_MS);
    return modal;
}
