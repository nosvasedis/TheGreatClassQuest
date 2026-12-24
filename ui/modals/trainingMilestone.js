// ui/modals/trainingMilestone.js: the Training Grounds milestone star.
// Two rounds won in a game offer the class its bonus star, in that game's own painted place
// (features/trainingGrounds/places.mjs): the magpie's nest, the night sea, the council hall or the
// weaver's cottage. The window stays open while the stars are written, shows how many heroes got
// theirs, and offers Try again for any still waiting. Loaded on demand with its CSS.
import '../../styles/training_grounds.css';
import '../../styles/training_milestone.css';
import { TRAINING_GAMES, TRAINING_BONUS_STARS } from '../../features/trainingGroundsCore.mjs';
import { placeHtml } from '../../features/trainingGrounds/places.mjs';
import { tableSvg } from '../../features/trainingGrounds/councilView.mjs';
import { playSound } from '../../audio.js';

const COPY = Object.freeze({
    hoard: {
        title: 'A gift from the magpie!',
        line: 'Two rounds won with sharp eyes. The shiniest treasure in the nest is yours.',
        ok: 'Take the star',
        busy: 'The star is rising out of the nest…',
        done: 'It is yours! Every hero keeps a Focus Star.'
    },
    map: {
        title: 'A star on the horizon!',
        line: 'Two riddles solved together. The course is set for the Teamwork Star.',
        ok: 'Sail to the star',
        busy: 'Full sail ahead…',
        done: 'Land ahoy! Every hero keeps a Teamwork Star.'
    },
    council: {
        title: 'The council honours you!',
        line: 'Two councils where every voice was heard. The candles light a Respect Star.',
        ok: 'Light the star',
        busy: 'The candles burn brighter…',
        done: 'The hall glows! Every hero keeps a Respect Star.'
    },
    story: {
        title: 'A star in the weaving!',
        line: 'Two more pages in your story. The loom has spun a Creativity Star from its threads.',
        ok: 'Weave the star',
        busy: 'The shuttle flies…',
        done: 'Woven in! Every hero keeps a Creativity Star.'
    }
});

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => String(n);

/** The weaver's loom: a wooden frame, the warp, and five bright threads the shuttle draws in. */
function loomSvg() {
    const warp = Array.from({ length: 19 }, (_, i) => `<path d="M${66 + i * 20.500} 44V268"/>`).join('');
    const wefts = ['#ffd267', '#7fd1c1', '#f58fb4', '#c49bf0', '#ffb07a'].map((c, i) => `<path class="tgm-weft" style="--i:${i}" d="M60 ${190 + i * 16}Q150 ${180 + i * 16} 250 ${190 + i * 16}T440 ${188 + i * 16}" stroke="${c}"/>`).join('');
    return `<svg class="tgm-loom" viewBox="0 0 500 320" aria-hidden="true" focusable="false"><path d="M50 34H450V276H50Z" fill="#5a1f3c" fill-opacity=".42"/><g fill="none" stroke="#fff1d6" stroke-opacity=".75" stroke-width="3">${warp}</g><g fill="none" stroke-width="12" stroke-linecap="round">${wefts}</g>
        <g fill="#a5642f" stroke="#4e2710" stroke-width="6" stroke-linejoin="round"><path d="M28 14H56V310H28ZM444 14H472V310H444Z"/><path d="M12 22H488V52H12ZM12 266H488V292H12Z"/></g>
        <g class="tgm-shuttle"><path d="M70 176Q110 154 150 176Q110 198 70 176Z" fill="#ffd267" stroke="#4e2710" stroke-width="5"/><circle cx="110" cy="176" r="7" fill="#d63a76"/></g></svg>`;
}

/** What stands in front of each place, holding the star. */
const PROPS = { hoard: () => '', map: () => '', council: () => `<div class="tgm__prop">${tableSvg(6, { label: 'The Round Table' })}</div>`, story: () => `<div class="tgm__prop">${loomSvg()}</div>` };

const STAR_PATH = 'M0 -46L13.500 -17L45 -14L21 8L28 39L0 22L-28 39L-21 8L-45 -14L-13.500 -17Z';
const starHtml = `<div class="tgm__star"><svg class="tgm__rays" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -56L9 -98H-9Z" transform="rotate(${i * 30})"/>`).join('')}</svg>
    <svg class="tgm__gem" viewBox="-56 -56 112 112" aria-hidden="true" focusable="false"><path d="${STAR_PATH}" fill="#ffc531" stroke="var(--tg-line)" stroke-width="7" stroke-linejoin="round"/><path d="M0 -46L13.500 -17L0 0L-13.500 -17ZM45 -14L21 8L0 0L13.500 -17ZM28 39L0 22V0L21 8Z" fill="#ffe27a"/><path d="M-45 -14L-13.500 -17L0 0L-21 8ZM-28 39L-21 8L0 0V22Z" fill="#f59a1c"/><path d="${STAR_PATH}" fill="none" stroke="var(--tg-line)" stroke-width="5" stroke-linejoin="round"/></svg>
    <span class="tgm__amount">+${fmt(TRAINING_BONUS_STARS)}</span></div>`;

/**
 * Opens the milestone card for one game. `award()` pays the class and resolves
 * { paid, missed, waitingNames }; the card shows the outcome and offers Try again.
 */
export function showTrainingMilestone({ gameKey, className = '', heroCount = 0, award, onClose = null }) {
    const game = TRAINING_GAMES[gameKey] || TRAINING_GAMES.story;
    const key = game.key;
    const copy = COPY[key];
    document.querySelector('.tgm')?.remove();

    const root = document.createElement('div');
    root.className = 'tgm';
    root.dataset.game = key;
    root.dataset.tgLook = key;
    root.dataset.phase = 'ask';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'tgm-title');
    const heroes = heroCount ? `${heroCount} hero${heroCount === 1 ? '' : 'es'}` : 'every hero';
    // One little star flies out for every hero (a full class fits), so each child can find their own.
    const flying = Math.min(24, Math.max(6, heroCount || 12));
    root.innerHTML = `
        <div class="tgm__veil"></div>
        <section class="tgm__window tg-stage" data-phase="result">
            ${placeHtml(key)}
            <div class="tgm__scene">${PROPS[key]()}${starHtml}
                <div class="tgm__flight" aria-hidden="true">${Array.from({ length: flying }, (_, i) => `<i class="fas fa-star" style="--a:${(-165 + (360 * i) / flying).toFixed(1)}deg;--d:${12 + ((i * 7) % 5) * 3}rem;--i:${i}"></i>`).join('')}</div>
            </div>
            <div class="tgm__words">
                <div class="tgm__copy">
                    <h2 class="tgm__title" id="tgm-title">${esc(copy.title)}</h2>
                    <p class="tgm__line">${esc(copy.line)}</p>
                    <p class="tgm__status" aria-live="polite"></p>
                </div>
                <div class="tgm__give">
                    <p class="tgm__gift"><b>+${fmt(TRAINING_BONUS_STARS)} ${esc(game.skillLabel)} Star</b> for ${esc(heroes)}${className ? ` in ${esc(className)}` : ''}</p>
                    <div class="tgm__actions">
                        <button type="button" class="tg-cta" data-tgm="ok">${esc(copy.ok)}</button>
                        <button type="button" class="tg-ghost" data-tgm="later">Not now</button>
                    </div>
                    <p class="tgm__note">A bonus star: it adds to the month and the total, never to today's stars.</p>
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
    // Heroes absent today are simply left out (never named here).
    const heroCount = actions.trainingBonusRoll(classId).here.length;
    const milestoneKey = actions.trainingMilestoneKey(classId, gameKey, round || Date.now());
    return showTrainingMilestone({
        gameKey,
        className: cls?.name || '',
        heroCount,
        award: () => actions.awardTrainingBonusToClass(classId, gameKey, { milestoneKey, quiet: true })
    });
}
