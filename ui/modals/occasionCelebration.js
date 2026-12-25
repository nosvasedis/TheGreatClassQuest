// ui/modals/occasionCelebration.js
// Birthday and name-day bonus popups: a card with the month's painted land over a page of paper.
// A birthday has its party after dusk, round a cake whose candles the class blows out; a name day
// hangs an olive wreath in the morning sky and says "Χρόνια πολλά!".
// No Firebase here; the caller passes what happens on "gift" and how to close.
import { quietly } from '../../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { playOccasionSfx } from '../../audio.js';
import '../../styles/month_scene.css';
import '../../styles/occasion_celebration.css';
import { monthSceneHtml } from '../../features/calendarScene.mjs';
import { charmPicture } from '../dayCharms.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 1.5 -> "1½", 2.5 -> "2½", 2 -> "2". */
function starAmount(amount) {
    const n = Math.round((Number(amount) || 0) * 2) / 2;
    const whole = Math.floor(n);
    if (n - whole < 0.5) return String(whole);
    return whole ? `${whole}½` : '½';
}

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'our hero';

const BUNTING = ['#f472b6', '#facc15', '#38bdf8', '#a78bfa', '#4ade80', '#fb923c'];

function birthdayArt(name) {
    const piped = esc(firstName(name));
    const squeeze = firstName(name).length > 8 ? ' textLength="104" lengthAdjust="spacingAndGlyphs"' : '';
    const candles = [74, 100, 126].map((x, i) => `
        <g class="occ-candle" style="--i:${i}">
            <rect x="${x - 4}" y="36" width="8" height="31" rx="2.5" fill="url(#occ-candle-${i % 2 ? 'b' : 'a'})"/>
            <path d="M${x} 34v-5" stroke="#3b2a1a" stroke-width="1.4" stroke-linecap="round"/>
            <g class="occ-flame" transform="translate(${x} 27)">
                <ellipse class="occ-flame__halo" rx="13" ry="15" fill="url(#occ-flame-halo)"/>
                <path class="occ-flame__body" d="M0-13C4-7 6-3 6 1a6 6 0 0 1-12 0C-6-3-4-7 0-13z" fill="url(#occ-flame-fill)"/>
                <path d="M0-5c1.6 2.4 2.4 4 2.4 5.6a2.4 2.4 0 0 1-4.8 0C-2.4-1-1.6-2.6 0-5z" fill="#fff8d6"/>
            </g>
            <g class="occ-smoke" transform="translate(${x} 22)">
                <path d="M0 0c-4-5 4-8 0-13s4-8 0-13" fill="none" stroke="#e9d5ff" stroke-width="2.4" stroke-linecap="round"/>
            </g>
        </g>`).join('');
    const sprinkles = [[42, 122, '#facc15', 20], [60, 134, '#38bdf8', -30], [146, 132, '#4ade80', 40], [158, 122, '#fde68a', -10],
        [68, 88, '#f472b6', -35], [128, 91, '#38bdf8', 15], [112, 95, '#facc15', -20], [88, 95, '#4ade80', 30]]
        .map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="7" height="2.8" rx="1.4" fill="${c}" transform="rotate(${r} ${x + 3.5} ${y + 1.3})"/>`).join('');
    // Each tier is a drum: a side, the light that rounds it, and the icing that runs down from its top.
    const tier = (x, y, rx, h, side) => {
        const ry = rx * 0.17;
        const wall = `M${x - rx} ${y}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z`;
        const step = rx * 2 / 7;
        const drips = [9, 15, 8, 17, 10, 14, 8].map((d, i) => {
            const at = (k) => y + ry * Math.sqrt(Math.max(0, 1 - ((k * step - rx) / rx) ** 2));
            const [x1, x2, y1, y2] = [x + rx - i * step, x + rx - (i + 1) * step, at(7 - i), at(6 - i)];
            return `C${x1} ${y1 + d} ${x2} ${y2 + d} ${x2.toFixed(1)} ${(y2 + 3).toFixed(1)}`;
        }).join('');
        const icing = `M${x - rx} ${y}a${rx} ${ry} 0 0 1 ${rx * 2} 0v3${drips}z`;
        return `<path d="${wall}" fill="url(#${side})"/><path d="${wall}" fill="url(#occ-round)"/>
        <path d="${icing}" fill="#6b1840" opacity="0.22" transform="translate(0 3)"/>
        <path d="${icing}" fill="url(#occ-icing)"/><path d="${icing}" fill="url(#occ-round)" opacity="0.4"/>
        <ellipse cx="${x}" cy="${y}" rx="${rx - 3}" ry="${ry - 1.5}" fill="#fffdfb"/>`;
    };
    const cherries = [[40, 101], [160, 101], [52, 107], [148, 107]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="5" fill="url(#occ-cherry)"/><path d="M0-4q2-5 6-6" fill="none" stroke="#5b7f2c" stroke-width="1.3" stroke-linecap="round"/></g>`).join('');
    return `
    <svg class="occ-cake" viewBox="0 0 200 176" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="occ-tier-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f98bb4"/><stop offset="1" stop-color="#e0487f"/></linearGradient>
            <linearGradient id="occ-tier-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b6f7"/><stop offset="1" stop-color="#6d7fe0"/></linearGradient>
            <linearGradient id="occ-round" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a1236" stop-opacity="0.5"/><stop offset="0.2" stop-color="#ffffff" stop-opacity="0.1"/><stop offset="0.36" stop-color="#ffffff" stop-opacity="0.34"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#4a1236" stop-opacity="0.55"/></linearGradient>
            <linearGradient id="occ-icing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#ffe3e6"/></linearGradient>
            <linearGradient id="occ-plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b0721b"/><stop offset="0.35" stop-color="#ffeaa6"/><stop offset="0.6" stop-color="#f1c04f"/><stop offset="1" stop-color="#94590f"/></linearGradient>
            <radialGradient id="occ-cherry" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ff9aa2"/><stop offset="0.4" stop-color="#e02745"/><stop offset="1" stop-color="#8e0f2b"/></radialGradient>
            <linearGradient id="occ-candle-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9b43f"/><stop offset="0.35" stop-color="#fff3c4"/><stop offset="1" stop-color="#d98a1f"/></linearGradient>
            <linearGradient id="occ-candle-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4bb4e6"/><stop offset="0.35" stop-color="#e2f6ff"/><stop offset="1" stop-color="#1b86c4"/></linearGradient>
            <radialGradient id="occ-flame-halo"><stop offset="0" stop-color="#fff3b0" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffc861" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
            <linearGradient id="occ-flame-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff7a18"/></linearGradient>
            <radialGradient id="occ-cake-glow"><stop offset="0" stop-color="#ffdf94" stop-opacity="0.8"/><stop offset="0.5" stop-color="#ffc56b" stop-opacity="0.3"/><stop offset="1" stop-color="#ffc56b" stop-opacity="0"/></radialGradient>
            <radialGradient id="occ-cake-shade"><stop offset="0" stop-color="#0d0a24" stop-opacity="0.7"/><stop offset="1" stop-color="#0d0a24" stop-opacity="0"/></radialGradient>
        </defs>
        <circle class="occ-cake__glow" cx="100" cy="60" r="98" fill="url(#occ-cake-glow)"/>
        <ellipse cx="100" cy="167" rx="98" ry="9" fill="url(#occ-cake-shade)"/>
        <path d="M14 151a86 13 0 0 0 172 0v4a86 14 0 0 1-172 0z" fill="#8a5410"/>
        <ellipse cx="100" cy="151" rx="86" ry="13" fill="url(#occ-plate)"/>
        ${tier(100, 106, 68, 42, 'occ-tier-low')}
        ${cherries}
        ${tier(100, 66, 43, 34, 'occ-tier-top')}
        <text class="occ-cake__name" x="100" y="148" text-anchor="middle"${squeeze}>${piped}</text>
        ${sprinkles}
        ${candles}
    </svg>`;
}

/** Leaves along an arc from `from` to `to` degrees around (100,100), radius r. */
function oliveBranch(from, to, side) {
    const r = 78;
    const count = 9;
    let out = '';
    for (let k = 0; k < count; k += 1) {
        const a = (from + (to - from) * (k / (count - 1))) * Math.PI / 180;
        const x = 100 + r * Math.cos(a);
        const y = 100 + r * Math.sin(a);
        const tangent = (a * 180 / Math.PI) + 90 * side;
        [-1, 1].forEach((lr) => {
            const tilt = tangent + lr * 34;
            const fill = lr < 0 ? 'url(#occ-leaf-a)' : 'url(#occ-leaf-b)';
            out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(1)})"><ellipse class="occ-leaf" style="--k:${k}" cx="9" cy="0" rx="11" ry="4.2" fill="${fill}"/></g>`;
        });
        if (k % 3 === 1) {
            const ox = 100 + (r - 9) * Math.cos(a);
            const oy = 100 + (r - 9) * Math.sin(a);
            out += `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${tangent.toFixed(1)})"><ellipse class="occ-olive" style="--k:${k}" rx="4.4" ry="5.6" fill="url(#occ-olive)"/></g>`;
        }
    }
    return out;
}

function namedayArt(student) {
    const face = student?.avatar
        ? `<img src="${esc(student.avatar)}" alt="" decoding="async">`
        : `<span${heroFaceAttr(student?.id)}>${esc(firstName(student?.name).charAt(0).toUpperCase())}</span>`;
    return `
    <div class="occ-wreath" aria-hidden="true">
        <svg viewBox="0 0 200 200" focusable="false">
            <defs>
                <linearGradient id="occ-leaf-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3b86c"/><stop offset="1" stop-color="#5f7a2e"/></linearGradient>
                <linearGradient id="occ-leaf-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3d39a"/><stop offset="1" stop-color="#7f9645"/></linearGradient>
                <linearGradient id="occ-bow-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7db4f8"/><stop offset="0.45" stop-color="#2f6bd0"/><stop offset="1" stop-color="#17408f"/></linearGradient>
                <radialGradient id="occ-olive" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#8a7bb0"/><stop offset="1" stop-color="#3b2f5c"/></radialGradient>
            </defs>
            <circle cx="100" cy="100" r="78" fill="none" stroke="#6b7f35" stroke-width="2.2" opacity="0.7"/>
            ${oliveBranch(112, 250, 1)}
            ${oliveBranch(68, -70, -1)}
            <g class="occ-bow" transform="translate(100 180)">
                <path d="M0 0c-14-12-28-10-26 0s16 8 26 0z" fill="url(#occ-bow-lit)"/>
                <path d="M0 0c14-12 28-10 26 0s-16 8-26 0z" fill="url(#occ-bow-lit)"/>
                <path d="M-3 2l-10 20 7-3 4 7zM3 2l10 20-7-3-4 7z" fill="#1e40af"/>
                <circle r="5" fill="url(#occ-bow-lit)" stroke="#cfe3ff" stroke-width="0.8"/>
            </g>
        </svg>
        <div class="occ-wreath__face">${face}</div>
    </div>`;
}

function cardHtml(type, student, bonus) {
    const name = student?.name || 'Our hero';
    const first = firstName(name);
    const stars = starAmount(bonus);
    const today = new Date();
    const scene = (night) => monthSceneHtml(today.getMonth(), { progress: today.getDate() / 31, night });
    const actions = (icon, label) => `
            <div class="occ-actions">
                <button type="button" class="occ-gift" data-occ-gift>
                    <span class="occ-gift__icon" aria-hidden="true">${icon}</span>
                    <span class="occ-gift__label">${label}</span>
                    <span class="occ-gift__stars">+${stars} ${charmPicture('star')}<span class="sr-only"> stars</span></span>
                </button>
                <button type="button" class="occ-later" data-occ-later>Not today</button>
            </div>`;
    if (type === 'birthday') {
        const bunting = BUNTING.concat(BUNTING).map((c, i) => `<i style="--c:${c};--i:${i}"></i>`).join('');
        return `
        <div class="occ-scene">
            ${scene(true)}
            <div class="occ-bunting" aria-hidden="true">${bunting}</div>
            <div class="occ-stage">
                ${birthdayArt(name)}
                <div class="occ-burst" aria-hidden="true"></div>
            </div>
        </div>
        <div class="occ-page">
            <p class="occ-eyebrow">It's a birthday!</p>
            <h2 id="occ-title" class="occ-title">Happy Birthday, <span class="occ-title__name">${esc(first)}!</span></h2>
            <p class="occ-line"><b>${esc(name)}</b> is a year older today. Sing together, make a wish, and send a gift from the whole class.</p>${actions(charmPicture('present'), 'Blow out the candles')}
        </div>`;
    }
    return `
        <div class="occ-scene">
            ${scene(false)}
            <div class="occ-stage">
                ${namedayArt(student)}
                <div class="occ-burst" aria-hidden="true"></div>
            </div>
        </div>
        <div class="occ-page">
            <p class="occ-eyebrow" lang="el">Χρόνια πολλά!</p>
            <h2 id="occ-title" class="occ-title">Happy Name Day, <span class="occ-title__name">${esc(first)}!</span></h2>
            <p class="occ-line">In Greece a name day is like a second birthday. Wish <b>${esc(name)}</b> “many happy years” and send a gift from the class.</p>${actions(charmPicture('branch'), 'Wish <span lang="el">Χρόνια πολλά</span>')}
        </div>`;
}

const CONFETTI = {
    birthday: ['#f472b6', '#facc15', '#38bdf8', '#a78bfa', '#4ade80', '#fb923c', '#ffffff'],
    nameday: ['#1d4ed8', '#3b82f6', '#ffffff', '#facc15', '#93c5fd', '#7f9645'],
};

/** Confetti and a few gold stars burst out of the cake or the wreath. */
function burst(shell, type) {
    const host = shell.querySelector('.occ-burst');
    if (!host || reducedMotion() || typeof host.animate !== 'function') return;
    const colors = CONFETTI[type] || CONFETTI.birthday;
    const pieces = 44;
    for (let k = 0; k < pieces; k += 1) {
        const bit = document.createElement('i');
        const leaf = type === 'nameday' && k % 4 === 0;
        bit.className = leaf ? 'occ-bit occ-bit--leaf' : (k % 7 === 0 ? 'occ-bit occ-bit--star' : 'occ-bit');
        if (!leaf && k % 7 !== 0) bit.style.background = colors[k % colors.length];
        host.appendChild(bit);
        const angle = (-90 + (Math.random() - 0.5) * 150) * Math.PI / 180;
        const dist = 90 + Math.random() * 130;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        const spin = (Math.random() - 0.5) * 900;
        const anim = bit.animate([
            { transform: 'translate(0,0) rotate(0deg) scale(0.4)', opacity: 0 },
            { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) rotate(${spin * 0.5}deg) scale(1)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${dx}px, ${dy + 120}px) rotate(${spin}deg) scale(0.9)`, opacity: 0 },
        ], { duration: 1500 + Math.random() * 700, delay: Math.random() * 160, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'both' });
        anim.onfinish = () => bit.remove();
    }
}

/**
 * Fills the celebration card and wires its buttons. The caller then opens it (showAnimatedModal).
 * @param {{ type: 'birthday'|'nameday', student: {name, avatar?}, bonus: number,
 *           onGift: () => (Promise|void), close: () => void }} opts
 */
export function prepareOccasionCelebration({ type, student, bonus, onGift, close }) {
    const modal = document.getElementById('celebration-bonus-modal');
    const shell = document.getElementById('celebration-bonus-content');
    if (!modal || !shell) return;
    const kind = type === 'nameday' ? 'nameday' : 'birthday';
    modal.dataset.occasion = kind;
    shell.className = `occ-card occ-card--${kind} pop-in`;
    shell.innerHTML = cardHtml(kind, student, bonus);

    const gift = shell.querySelector('[data-occ-gift]');
    const later = shell.querySelector('[data-occ-later]');
    const label = gift?.querySelector('.occ-gift__label');
    const labelHtml = label?.innerHTML || '';

    later?.addEventListener('click', () => close?.());
    gift?.addEventListener('click', () => {
        if (shell.classList.contains('is-giving')) return;
        shell.classList.add('is-giving');
        gift.disabled = true;
        if (later) later.disabled = true;
        if (label) label.innerHTML = kind === 'birthday' ? 'Make a wish…' : '<span lang="el">Χρόνια πολλά!</span>';
        playOccasionSfx(kind, 'gift');
        burst(shell, kind);
        // The gift is saved after the song; the save closes the card. If it fails, the card stays usable.
        setTimeout(() => {
            Promise.resolve(onGift?.()).catch(quietly('ui/modals/occasionCelebration.js')).finally(() => {
                setTimeout(() => {
                    if (modal.classList.contains('hidden')) return;
                    shell.classList.remove('is-giving');
                    gift.disabled = false;
                    if (later) later.disabled = false;
                    if (label) label.innerHTML = labelHtml;
                }, 4000);
            });
        }, reducedMotion() ? 200 : 1900);
    });

    shell.classList.remove('is-arriving');
    void shell.offsetWidth;
    if (!reducedMotion()) {
        shell.classList.add('is-arriving');
        clearTimeout(shell._occArriveTimer);
        shell._occArriveTimer = setTimeout(() => shell.classList.remove('is-arriving'), 2400);
    }
    playOccasionSfx(kind, 'open');
}
