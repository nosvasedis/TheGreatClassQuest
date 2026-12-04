// ui/modals/trainingMilestone.js — the Training Grounds milestone star.
// Two rounds won in a game offer the class its bonus star. Each game asks in its own place:
// the dragon's lair (Vanishing Hoard), the night sea chart (Torn Map), the stone council hall
// (Round Table) and the rose loom (Story Weavers). The card stays open while the stars are
// written, shows how many heroes got theirs, and offers Try again for any still waiting.
// Loaded on demand with its CSS, so none of it is in the startup bundle.
import '../../styles/training_milestone.css';
import { TRAINING_GAMES, TRAINING_BONUS_STARS } from '../../features/trainingGroundsCore.mjs';
import { playSound } from '../../audio.js';

const COPY = Object.freeze({
    hoard: {
        kicker: 'The Vanishing Hoard',
        title: "The dragon's eye is dazzled!",
        line: 'Two rounds won with sharp eyes. A Focus Star rises out of the hoard.',
        ok: 'Lift the star from the hoard',
        busy: 'The star is climbing out of the gold…',
        done: 'The dragon blinks. Every hero keeps a Focus Star!'
    },
    map: {
        kicker: 'The Torn Map',
        title: 'The map is whole!',
        line: 'Two riddles solved together. The route ends where the Teamwork Star waits.',
        ok: 'Follow the route to the star',
        busy: 'Sailing the route…',
        done: 'Land ahoy! Every hero keeps a Teamwork Star!'
    },
    council: {
        kicker: 'The Round Table',
        title: 'The council honours you',
        line: 'Two councils where every voice was heard. The candles light a Respect Star.',
        ok: 'Light the Respect Star',
        busy: 'Lighting the candles…',
        done: 'The hall glows. Every hero keeps a Respect Star!'
    },
    story: {
        kicker: 'Story Weavers',
        title: 'A new chapter is woven',
        line: 'Two more pages in your story. The loom spins a Creativity Star from its threads.',
        ok: 'Weave the Creativity Star',
        busy: 'The loom is weaving…',
        done: 'Woven in! Every hero keeps a Creativity Star!'
    }
});

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => String(n);

// ─── Scenes (inline SVG, transforms and opacity only) ───────────────────────

function hoardScene() {
    const coins = [];
    const rows = [[-150, 160, 9], [-120, 150, 8], [-80, 140, 7], [-50, 130, 6], [-20, 122, 4]];
    rows.forEach(([x0, y, n], r) => {
        for (let i = 0; i < n; i++) {
            const x = x0 + i * (Math.abs(x0) * 2 / Math.max(1, n - 1)) + (r % 2 ? 6 : 0);
            coins.push(`<ellipse cx="${200 + x}" cy="${y + (i % 2) * 3}" rx="13" ry="5.2"/>`);
        }
    });
    const gems = [['#f43f5e', 120, 134], ['#22d3ee', 270, 128], ['#a3e635', 196, 118], ['#c084fc', 150, 146], ['#fb923c', 250, 150]]
        .map(([c, x, y]) => `<path d="M${x},${y - 7} l6,7 l-6,7 l-6,-7z" fill="${c}"/>`).join('');
    return `<svg class="tgm-scene tgm-scene--hoard" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
            <radialGradient id="tgm-lava" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="#fb923c" stop-opacity=".75"/><stop offset=".5" stop-color="#b91c1c" stop-opacity=".28"/><stop offset="1" stop-color="#1c0a05" stop-opacity="0"/></radialGradient>
            <linearGradient id="tgm-coin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#b45309"/></linearGradient>
            <radialGradient id="tgm-iris" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fef08a"/><stop offset=".6" stop-color="#f59e0b"/><stop offset="1" stop-color="#9a3412"/></radialGradient>
        </defs>
        <rect width="400" height="200" fill="url(#tgm-lava)" class="tgm-hoard__glow"/>
        <path class="tgm-hoard__roof" d="M0,0 H400 V18 L384,40 L372,18 L352,56 L336,20 L318,34 L300,16 L280,48 L262,18 L240,30 L222,14 L190,26 L170,12 L150,44 L132,16 L110,30 L92,14 L70,52 L52,18 L34,36 L16,16 L0,30 Z"/>
        <g class="tgm-hoard__eye">
            <path d="M136,58 Q200,14 264,58 Q200,102 136,58 Z" fill="#1c0a05" stroke="#7c2d12" stroke-width="3"/>
            <ellipse cx="200" cy="58" rx="30" ry="30" fill="url(#tgm-iris)" class="tgm-hoard__iris"/>
            <ellipse cx="200" cy="58" rx="5" ry="24" fill="#1c0a05" class="tgm-hoard__pupil"/>
            <path class="tgm-hoard__lid" d="M134,58 Q200,12 266,58 Q200,12 134,58 Z" fill="#431407"/>
        </g>
        <g class="tgm-hoard__pile" fill="url(#tgm-coin)" stroke="#78350f" stroke-width="1.2">${coins.join('')}</g>
        <g class="tgm-hoard__gems">${gems}</g>
        <g class="tgm-hoard__embers">${[60, 110, 300, 340, 180, 230].map((x, i) => `<circle cx="${x}" cy="190" r="${1.6 + (i % 3) * .6}" style="--i:${i}"/>`).join('')}</g>
    </svg>`;
}

function mapScene() {
    const rose = Array.from({ length: 8 }, (_, i) => {
        const long = i % 2 === 0;
        return `<path d="M0,0 L${long ? 6 : 4},-${long ? 10 : 6} L0,-${long ? 46 : 28} L-${long ? 6 : 4},-${long ? 10 : 6} Z" transform="rotate(${i * 45})" fill="${long ? (i === 0 ? '#fb7185' : '#fde68a') : '#93c5fd'}" opacity="${long ? 1 : .8}"/>`;
    }).join('');
    return `<svg class="tgm-scene tgm-scene--map" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><pattern id="tgm-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20,0 V20 H0" fill="none" stroke="#93c5fd" stroke-opacity=".14" stroke-width="1"/></pattern></defs>
        <rect width="400" height="200" fill="url(#tgm-grid)"/>
        <g class="tgm-map__rose" transform="translate(200 92)"><circle r="54" fill="none" stroke="#fde68a" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="3 5"/><circle r="40" fill="none" stroke="#fde68a" stroke-opacity=".25"/><g class="tgm-map__rose-spin">${rose}</g></g>
        <g class="tgm-map__pieces">
            <path class="tgm-map__piece tgm-map__piece--a" d="M96,128 L200,124 L204,152 L196,176 L92,178 Z"/>
            <path class="tgm-map__piece tgm-map__piece--b" d="M200,124 L304,130 L308,176 L196,176 L204,152 Z"/>
            <path class="tgm-map__route" d="M112,166 C140,140 160,170 186,150 S240,136 262,158 S290,150 292,140" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-dasharray="5 5" stroke-linecap="round"/>
            <path class="tgm-map__x" d="M286,134 l12,12 M298,134 l-12,12" stroke="#e11d48" stroke-width="3.4" stroke-linecap="round"/>
        </g>
        <g class="tgm-map__waves" fill="none" stroke="#7dd3fc" stroke-opacity=".5" stroke-width="2" stroke-linecap="round">
            <path d="M22,60 q10,-8 20,0 t20,0"/><path d="M330,48 q10,-8 20,0 t20,0"/><path d="M30,150 q10,-8 20,0 t20,0"/><path d="M336,160 q10,-8 20,0 t20,0"/>
        </g>
        <g class="tgm-map__ship" transform="translate(56 92)"><path d="M-14,4 L14,4 L9,12 L-9,12 Z" fill="#fde68a"/><path d="M0,4 V-18 L12,0 Z" fill="#fff7ed"/><path d="M-1,-16 L-11,1 L-1,1 Z" fill="#e0f2fe"/></g>
    </svg>`;
}

function councilScene() {
    const petals = Array.from({ length: 12 }, (_, i) => {
        const colors = ['#f43f5e', '#3b82f6', '#facc15', '#22c55e'];
        return `<path d="M0,-6 Q9,-22 0,-38 Q-9,-22 0,-6 Z" transform="rotate(${i * 30})" fill="${colors[i % 4]}" style="--i:${i}"/>`;
    }).join('');
    const candles = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.06 + 0.88 * (i / 8));
        const x = 200 - Math.cos(a) * 150;
        const y = 162 + Math.sin(a) * 18;
        return `<g class="tgm-council__candle" style="--i:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
            <rect x="-4" y="-18" width="8" height="18" rx="2" fill="#fef3c7"/>
            <ellipse class="tgm-council__halo" cx="0" cy="-26" rx="12" ry="12" fill="#fde68a"/>
            <path class="tgm-council__flame" d="M0,-32 C5,-26 4,-21 0,-19 C-4,-21 -5,-26 0,-32 Z" fill="#f59e0b"/>
        </g>`;
    }).join('');
    const banner = (x, color, flip) => `<g transform="translate(${x} 0)"><g class="tgm-council__banner${flip ? ' is-r' : ''}"><rect x="-3" y="0" width="34" height="4" rx="2" fill="#a16207"/><path d="M0,4 H28 V82 L14,70 L0,82 Z" fill="${color}"/><circle cx="14" cy="32" r="8" fill="none" stroke="#fde68a" stroke-width="2.4"/><path d="M14,26 l2,4 4,.5 -3,3 .8,4.5 -3.8,-2 -3.8,2 .8,-4.5 -3,-3 4,-.5z" fill="#fde68a"/></g></g>`;
    return `<svg class="tgm-scene tgm-scene--council" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><radialGradient id="tgm-window" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient></defs>
        <path d="M120,200 V90 Q120,22 200,22 Q280,22 280,90 V200" fill="none" stroke="#475569" stroke-width="10" opacity=".55"/>
        <g class="tgm-council__rays" fill="#fde68a"><path d="M200,70 L120,200 H160 Z"/><path d="M200,70 L190,200 H214 Z"/><path d="M200,70 L240,200 H280 Z"/></g>
        <g class="tgm-council__window" transform="translate(200 70)">
            <circle r="50" fill="url(#tgm-window)" class="tgm-council__glow"/>
            <circle r="42" fill="#1e293b" stroke="#94a3b8" stroke-width="4"/>
            <g class="tgm-council__petals">${petals}</g>
            <circle r="7" fill="#fde68a"/>
        </g>
        ${banner(38, '#7f1d1d', false)}${banner(334, '#1e3a8a', true)}
        <ellipse class="tgm-council__table" cx="200" cy="176" rx="168" ry="28" fill="#5b3714" stroke="#3f2508" stroke-width="3"/>
        <ellipse cx="200" cy="172" rx="150" ry="20" fill="#7c4a1c"/>
        ${candles}
    </svg>`;
}

function storyScene() {
    const warp = Array.from({ length: 21 }, (_, i) => `<line x1="${20 + i * 18}" y1="18" x2="${20 + i * 18}" y2="196"/>`).join('');
    const wefts = ['#f9a8d4', '#fcd34d', '#c4b5fd', '#f472b6', '#fde68a'].map((c, i) =>
        `<path class="tgm-loom__weft" style="--i:${i}" d="M10,${120 + i * 14} C90,${110 + i * 14} 140,${132 + i * 14} 200,${120 + i * 14} S330,${108 + i * 14} 390,${122 + i * 14}" stroke="${c}"/>`).join('');
    return `<svg class="tgm-scene tgm-scene--story" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect x="8" y="10" width="384" height="10" rx="5" fill="#9d174d" opacity=".75"/>
        <g class="tgm-loom__warp" stroke="#fbcfe8" stroke-opacity=".32" stroke-width="1.4">${warp}</g>
        <g class="tgm-loom__wefts" fill="none" stroke-width="5" stroke-linecap="round">${wefts}</g>
        <g class="tgm-loom__shuttle"><path d="M-26,0 Q0,-9 26,0 Q0,9 -26,0 Z" fill="#fde68a" stroke="#a16207" stroke-width="1.5"/><circle r="3" fill="#be185d"/></g>
        <g class="tgm-loom__quill" transform="translate(322 104) rotate(28)"><path d="M0,0 C14,-14 30,-40 22,-64 C10,-48 2,-24 0,0 Z" fill="#fff1f2" stroke="#f9a8d4" stroke-width="1.4"/><path d="M0,0 L18,-54" stroke="#f9a8d4" stroke-width="1"/><path d="M0,0 l-2,8" stroke="#831843" stroke-width="2.2" stroke-linecap="round"/></g>
        <path class="tgm-loom__ink" d="M236,112 C256,92 272,118 290,100 S314,96 320,104" fill="none" stroke="#fcd34d" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
}

const SCENES = { hoard: hoardScene, map: mapScene, council: councilScene, story: storyScene };

function starSvg(gameKey) {
    return `<svg class="tgm-star" viewBox="-60 -60 120 120" aria-hidden="true">
        <defs><linearGradient id="tgm-star-${gameKey}" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" class="tgm-star__hi"/><stop offset="1" class="tgm-star__lo"/></linearGradient></defs>
        <g class="tgm-star__rays">${Array.from({ length: 12 }, (_, i) => `<rect x="-2" y="-58" width="4" height="${i % 2 ? 12 : 20}" rx="2" transform="rotate(${i * 30})"/>`).join('')}</g>
        <path class="tgm-star__body" fill="url(#tgm-star-${gameKey})" d="M0,-44 L12.6,-15.8 L43.4,-13.6 L19.9,6.9 L27.2,37 L0,20.6 L-27.2,37 L-19.9,6.9 L-43.4,-13.6 L-12.6,-15.8 Z"/>
        <path class="tgm-star__shine" d="M-4,-30 L4,-30 L1,-14 Z" fill="#fff" opacity=".7"/>
    </svg>`;
}

/**
 * Opens the milestone card for one game. `award()` pays the class and resolves
 * { paid, missed, waitingNames }; the card shows the outcome and offers Try again.
 */
export function showTrainingMilestone({ gameKey, className = '', heroCount = 0, awayNames = [], award, onClose = null }) {
    const game = TRAINING_GAMES[gameKey] || TRAINING_GAMES.story;
    const key = game.key;
    const copy = COPY[key];
    document.querySelector('.tgm')?.remove();

    const root = document.createElement('div');
    root.className = 'tgm';
    root.dataset.game = key;
    root.dataset.phase = 'ask';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'tgm-title');
    const heroes = heroCount ? `${heroCount} hero${heroCount === 1 ? '' : 'es'}` : 'every hero';
    root.innerHTML = `
        <div class="tgm__veil"></div>
        <section class="tgm__card">
            <div class="tgm__stage">
                ${SCENES[key]()}
                <div class="tgm__star-wrap">${starSvg(key)}<span class="tgm__amount">+${fmt(TRAINING_BONUS_STARS)}</span></div>
                <div class="tgm__sparks" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
            </div>
            <div class="tgm__body">
                <p class="tgm__kicker"><span>${esc(copy.kicker)}</span></p>
                <h2 class="tgm__title" id="tgm-title">${esc(copy.title)}</h2>
                <p class="tgm__line">${esc(copy.line)}</p>
                <p class="tgm__gift"><b>+${fmt(TRAINING_BONUS_STARS)} ${esc(game.skillLabel)} Star</b> for ${esc(heroes)}${className ? ` in <span class="tgm__class">${esc(className)}</span>` : ''}</p>
                ${awayNames.length ? `<p class="tgm__away"><span aria-hidden="true">☁️</span> Away today, no star: ${awayNames.map(esc).join(', ')}</p>` : ''}
                <p class="tgm__note">A bonus star: it adds to the month and the total, never to today's stars.</p>
                <p class="tgm__status" aria-live="polite"></p>
                <div class="tgm__actions">
                    <button type="button" class="tgm__btn tgm__btn--ok" data-tgm="ok">${esc(copy.ok)}</button>
                    <button type="button" class="tgm__btn tgm__btn--later" data-tgm="later">Not now</button>
                </div>
            </div>
        </section>`;
    document.body.appendChild(root);
    const okBtn = root.querySelector('[data-tgm="ok"]');
    const laterBtn = root.querySelector('[data-tgm="later"]');
    const status = root.querySelector('.tgm__status');
    let closing = false;
    let busy = false;
    let closeTimer = 0;

    const close = () => {
        if (closing || busy) return;
        closing = true;
        clearTimeout(closeTimer);
        document.removeEventListener('keydown', onKey);
        root.classList.add('is-leaving');
        setTimeout(() => root.remove(), 420);
        if (typeof onClose === 'function') onClose();
    };
    const onKey = (event) => {
        if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    laterBtn.addEventListener('click', () => { playSound('click'); close(); });
    root.querySelector('.tgm__veil').addEventListener('click', () => { if (root.dataset.phase !== 'busy') close(); });

    okBtn.addEventListener('click', async () => {
        if (busy) return;
        if (root.dataset.phase === 'done') { close(); return; }
        busy = true;
        root.dataset.phase = 'busy';
        okBtn.disabled = true;
        laterBtn.disabled = true;
        status.textContent = copy.busy;
        let result = null;
        try {
            result = await award();
        } catch (error) {
            console.error('Training Grounds milestone award failed:', error);
            result = { paid: 0, missed: heroCount || 1 };
        }
        busy = false;
        okBtn.disabled = false;
        laterBtn.disabled = false;
        const missed = Number(result?.missed) || 0;
        const paid = Number(result?.paid) || 0;
        if (missed > 0) {
            root.dataset.phase = 'waiting';
            const names = Array.isArray(result?.waitingNames) && result.waitingNames.length ? ` (${result.waitingNames.join(', ')})` : '';
            status.textContent = `${paid ? `${paid} hero${paid === 1 ? '' : 'es'} got the star. ` : ''}${missed} still waiting${names}. Check the connection and try again: nobody gets it twice.`;
            okBtn.textContent = 'Try again';
            laterBtn.textContent = 'Later';
            okBtn.focus();
            return;
        }
        root.dataset.phase = 'done';
        status.textContent = paid ? copy.done : 'Every hero already has this star.';
        okBtn.textContent = 'Wonderful!';
        laterBtn.classList.add('hidden');
        okBtn.focus();
        closeTimer = setTimeout(close, 5200);
    });

    requestAnimationFrame(() => {
        root.classList.add('is-open');
        okBtn.focus({ preventScroll: true });
    });
    playSound('magic_chime');
    return { close, root };
}

/**
 * Offers the class its milestone star for one game. `round` is the round (or story page) count
 * that reached the milestone: with the day it names the milestone, so a retry pays nobody twice.
 */
export async function offerTrainingMilestoneStar({ gameKey, classId, round = 0 }) {
    const [state, actions] = await Promise.all([import('../../state.js'), import('../../db/actions/trainingBonus.js')]);
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    const { here, away } = actions.trainingBonusRoll(classId);
    const heroCount = here.length;
    const awayNames = away.map((s) => String(s.name || '').split(' ')[0]).filter(Boolean);
    const milestoneKey = actions.trainingMilestoneKey(classId, gameKey, round || Date.now());
    return showTrainingMilestone({
        gameKey,
        className: cls?.name || '',
        heroCount,
        awayNames,
        award: () => actions.awardTrainingBonusToClass(classId, gameKey, { milestoneKey, quiet: true })
    });
}
