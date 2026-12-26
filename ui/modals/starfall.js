// ui/modals/starfall.js
// Starfall: each scholar's hero stands on the hill above the sleeping village with an empty lantern.
// A star breaks loose and hangs over them; on "Catch" the heroes lift their lanterns and the stars fall in.
// No Firebase here; the caller passes what happens on "bestow" and how to close.
import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { playStarfallSfx } from '../../audio.js';
import '../../styles/starfall.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import { SNOWY, villagePicture } from '../../features/homeVillagePicture.mjs';
import { knollSrc, starHeroSrc } from '../starHeroArt.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 0.5 -> "½", 1.5 -> "1½", 2 -> "2". */
export function formatStarAmount(amount) {
    const n = Math.round((Number(amount) || 0) * 2) / 2;
    const whole = Math.floor(n);
    const half = n - whole >= 0.5;
    if (!half) return String(whole);
    return whole ? `${whole}½` : '½';
}

const plural = (n) => (Math.round((Number(n) || 0) * 2) / 2 === 1 ? '' : 's');

const FACE_TONES = ['#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#f97316', '#6366f1', '#e11d48'];

// The scholar's portrait on the name plate at the hero's feet (initial when there is no avatar).
function faceHtml(student) {
    if (student.avatar) return `<span class="sfl-hero__face"><img src="${esc(student.avatar)}" alt="" loading="lazy" decoding="async"></span>`;
    const name = String(student.name || '?').trim();
    const tone = FACE_TONES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % FACE_TONES.length];
    return `<span${heroFaceAttr(student.studentId || student.id)} class="sfl-hero__face sfl-hero__face--letter" style="--tone:${tone}">${esc(name.charAt(0).toUpperCase())}</span>`;
}

const SPROUT = '<svg class="sfl-sprout" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V11" stroke="#2f9e57" stroke-width="3" stroke-linecap="round"/><path d="M12 13C4 13 2 8 2 3c7 0 10 4 10 10z" fill="#58cf7f"/><path d="M12 11c0-6 3-9 10-9 0 6-3 9-10 9z" fill="#9df0b4"/></svg>';

const AUTUMN = new Set(['october', 'november']);
/** This month's village by night, and the hilltop in front of it where the heroes stand. */
function paintNight() {
    const land = document.getElementById('starfall-land');
    if (!land) return;
    import('../../features/homeVillageArt.js').then(({ villageSrc }) => {
        const month = villagePicture(new Date().getMonth(), 'night');
        const look = month.split('-')[0];
        const ground = SNOWY.has(look) ? 'snow' : AUTUMN.has(look) ? 'autumn' : 'grass';
        land.innerHTML = `<img class="sfl-land__far" src="${villageSrc('realm', month)}" alt="" decoding="async"><img class="sfl-land__hill" src="${villageSrc('foot', month)}" alt="" decoding="async"><img class="sfl-land__knoll" src="${knollSrc(ground)}" alt="" decoding="async">`;
    }).catch(quietly('starfall land'));
}

/** Why this star fell, in a few words (the chip's tooltip and the single-scholar message). */
export function starfallReason(student = {}) {
    const jump = Math.round(Number(student.jump) || 0);
    if (student.kind === 'growth') {
        if (student.story === 'climb') return `Steady climb: three better papers in a row (+${jump} points)`;
        if (student.story === 'comeback') return `Comeback: +${jump} points after a hard paper`;
        return `Growth Starfall: about ${jump} points above their usual level`;
    }
    if (student.story === 'run') return 'Two strong dictations in a row';
    return student.trialType === 'dictation' ? 'A brilliant dictation' : 'A test at 95% or more';
}

const STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3.500l6.200 12.900 14.200 1.900-10.400 9.800 2.600 14.100L24 35.300l-12.600 6.900L14 28.100 3.600 18.300l14.200-1.900z" fill="url(#sfl-star-gold)" stroke="#ffd45e" stroke-width="3" stroke-linejoin="round"/><path d="M24 8l4.300 9.800L24 26zM24 26l-9.500-7.500 5-1z" fill="#fff" opacity=".45"/></svg>';

function heroHtml(student, index) {
    const growth = student.kind === 'growth';
    const pose = (name) => `<img class="sfl-hero__pose sfl-hero__pose--${name}" src="${starHeroSrc(name, student.guildId)}" alt="" decoding="async" draggable="false">`;
    const first = String(student.name || '').trim().split(/\s+/)[0] || '';
    return `
        <figure class="sfl-hero" style="--i:${Math.min(index, 14)};--sky:${(index * 5) % 3}" data-kind="${growth ? 'growth' : 'shine'}">
            <div class="sfl-hero__body" aria-hidden="true">
                <span class="sfl-hero__pool"></span>
                ${pose('wait')}${pose('raise')}${pose('lit')}
                <span class="sfl-hero__glow"></span>
                <span class="sfl-hero__star"><i class="sfl-hero__tail"></i>${STAR}</span>
                <span class="sfl-hero__plus">+${formatStarAmount(student.bonusAmount)} ★</span>
            </div>
            <figcaption class="sfl-hero__plate">
                ${faceHtml(student)}
                <span class="sfl-hero__words">
                    <span class="sfl-hero__name" title="${esc(student.name)}">${esc(first)}</span>
                    <span class="sfl-coin${growth ? ' starfall-growth-chip' : ''}" title="${esc(starfallReason(student))}">${growth ? SPROUT : ''}+${formatStarAmount(student.bonusAmount)} <b aria-hidden="true">★</b><span class="sr-only">${growth ? ' growth' : ''} bonus star${plural(student.bonusAmount)}</span></span>
                </span>
            </figcaption>
        </figure>`;
}

const TRIAL_WORDS = { test: 'test', dictation: 'dictation' };

const TRIAL_PLURAL = { test: 'tests', dictation: 'dictations' };

function delayedTrialWords(types = []) {
    const list = types.filter((t) => TRIAL_WORDS[t]);
    if (list.length === 1) return TRIAL_PLURAL[list[0]];
    return 'tests and dictations';
}

/**
 * Fills the Starfall window and wires its buttons. The caller then opens it (showAnimatedModal).
 * @param {{ mode: 'single'|'batch', students: Array<{studentId, name, bonusAmount, trialType?, kind?, jump?, avatar?}>,
 *           delayed?: { markedDay?: string, trialTypes?: string[] }, laterLabel?: string,
 *           onBestow: () => void, close: () => void }} opts
 *   delayed: the stars were earned while marking outside the lesson and waited for the class.
 */
export function prepareStarfall({ mode, students, onBestow, close, delayed = null, laterLabel = '' }) {
    const shell = document.getElementById('starfall-modal-content');
    if (!shell) return;
    const list = Array.isArray(students) ? students : [];
    const single = mode === 'single';
    const total = list.reduce((sum, s) => sum + (Number(s.bonusAmount) || 0), 0);
    const hasGrowth = list.some((s) => s.kind === 'growth');

    paintNight();
    shell.dataset.mode = single ? 'single' : 'batch';
    // One row while they fit, then two, then three; the hill scrolls after that.
    const rows = list.length > 14 ? 3 : list.length > 6 ? 2 : 1;
    shell.dataset.rows = String(rows);
    shell.style.setProperty('--sfl-rows', String(rows));
    shell.style.setProperty('--sfl-cols', String(Math.max(1, Math.ceil(Math.min(list.length, 21) / rows))));
    shell.dataset.delayed = delayed ? 'true' : 'false';
    shell.classList.remove('is-catching', 'is-caught', 'is-finale');

    // Names are called one by one: a slower roll for a few scholars, quicker for a crowd.
    const step = Math.max(0.09, Math.min(0.32, 2.2 / Math.max(1, list.length)));
    const shown = Math.min(list.length, 15);
    shell.style.setProperty('--sfl-step', `${step}s`);
    shell.style.setProperty('--sfl-after', `${(1.2 + shown * step + 0.25).toFixed(2)}s`);

    document.getElementById('starfall-single-view')?.classList.toggle('hidden', !single);
    document.getElementById('starfall-batch-view')?.classList.toggle('hidden', single);

    const title = document.getElementById('starfall-title');
    if (title) {
        title.textContent = delayed
            ? (list.length === 1 ? 'A star waited for you!' : 'The stars waited for you!')
            : (single ? 'A star is falling!' : 'Stars are falling!');
    }
    const waited = document.getElementById('starfall-waited');
    if (waited) {
        const day = delayed?.markedDay || '';
        waited.classList.toggle('hidden', !delayed);
        waited.querySelector('span:last-child').textContent = !day ? 'Kept safe in the sky until this lesson'
            : day === 'today' ? 'Kept safe in the sky since this morning\'s marking'
                : `Kept safe in the sky since ${day}`;
    }

    if (single) {
        const s = list[0] || {};
        const trial = TRIAL_WORDS[s.trialType] || 'trial';
        const msg = document.getElementById('starfall-message');
        if (msg) {
            const who = `<b id="starfall-student-name" class="sfl-name">${esc(s.name)}</b>`;
            const growthLine = s.story === 'climb'
                ? `${who} has done better on three ${TRIAL_PLURAL[s.trialType] || 'trials'} in a row`
                : s.story === 'comeback'
                    ? `${who} bounced back after a hard ${trial}`
                    : `${who} climbed far above their own usual level on this ${trial}`;
            msg.innerHTML = s.kind === 'growth'
                ? `${growthLine}, and a star slipped from the sky just for them.`
                : s.story === 'run'
                    ? `${who} wrote two strong dictations in a row, and a star slipped from the sky just for them.`
                    : `The stars noticed ${who}'s brilliant ${trial}, and one slipped from the sky just for them.`;
        }
    } else {
        const msg = document.querySelector('#starfall-batch-view .starfall-message');
        if (msg) {
            const lead = delayed
                ? `When your ${delayedTrialWords(delayed.trialTypes)} were marked, ${list.length === 1 ? 'one scholar' : `${list.length} scholars`} shone. The stars waited in the sky for this lesson.`
                : `${list.length} scholar${list.length === 1 ? '' : 's'} shone so brightly that stars slipped from the sky.`;
            msg.innerHTML = lead
                + (hasGrowth ? ` <span class="sfl-message__growth">${SPROUT} Growth stars are for scholars who beat their own usual level.</span>` : '');
        }
    }

    const hill = document.getElementById('starfall-batch-list');
    if (hill) {
        hill.innerHTML = list.map(heroHtml).join('');
        hill.parentElement.scrollTop = 0;
    }

    const prompt = document.getElementById('starfall-prompt');
    if (prompt) prompt.textContent = single ? 'Ready to catch it?' : 'Ready to catch them?';

    // Fresh buttons each time, so an earlier Starfall's handler never fires again.
    const oldConfirm = document.getElementById('starfall-confirm-btn');
    const confirmBtn = oldConfirm.cloneNode(true);
    oldConfirm.parentNode.replaceChild(confirmBtn, oldConfirm);
    confirmBtn.disabled = false;
    const label = confirmBtn.querySelector('.sfl-catch__label');
    const bestowText = `Catch ${formatStarAmount(total)} star${plural(total)}`;
    if (label) label.textContent = bestowText;
    const cancelBtn = document.getElementById('starfall-cancel-btn');
    if (cancelBtn) {
        cancelBtn.disabled = false;
        cancelBtn.textContent = laterLabel || 'Not this time';
        cancelBtn.onclick = () => (shell._sfRevealTimers || []).forEach(clearTimeout);
    }
    const finale = document.getElementById('starfall-finale');
    if (finale) {
        const count = list.length;
        finale.innerHTML = `<span class="sfl-finale__star" aria-hidden="true">★</span><span>${formatStarAmount(total)} star${plural(total)} caught by ${count === 1 ? esc(String(list[0]?.name || 'our scholar').split(/\s+/)[0]) : `${count} scholars`}!</span><span class="sfl-finale__star" aria-hidden="true">★</span>`;
    }

    confirmBtn.addEventListener('click', () => {
        if (shell.classList.contains('is-catching')) return;
        confirmBtn.disabled = true;
        if (cancelBtn) cancelBtn.disabled = true;
        shell.classList.add('is-catching');
        if (label) label.textContent = list.length === 1 ? 'Catching the star…' : 'Catching the stars…';
        catchStars(shell, () => {
            shell.classList.add('is-caught');
            if (label) label.textContent = list.length === 1 ? 'Caught!' : 'All caught!';
            playStarfallSfx('done');
            // The bonus is saved now; the window stays a moment so the class sees the finale.
            onBestow?.();
            requestAnimationFrame(() => shell.classList.add('is-finale'));
            setTimeout(() => close?.(), reducedMotion() ? 900 : 2300);
        });
    });

    // Replay the arrival each time it opens (animations start once the modal is shown).
    shell.classList.remove('is-arriving');
    void shell.offsetWidth;
    clearTimeout(shell._sfArriveTimer);
    (shell._sfRevealTimers || []).forEach(clearTimeout);
    shell._sfRevealTimers = [];
    if (!reducedMotion()) {
        shell.classList.add('is-arriving');
        const settle = (1.2 + shown * step + 1.4) * 1000;
        shell._sfArriveTimer = setTimeout(() => shell.classList.remove('is-arriving'), Math.max(3200, settle));
        // A soft twinkle as each star stops above its hero.
        for (let i = 0; i < shown; i++) {
            shell._sfRevealTimers.push(setTimeout(() => playStarfallSfx('reveal', { step: i }), (1.2 + i * step + 0.12) * 1000));
        }
    }
    playStarfallSfx('open');
}

/** The heroes lift their lanterns, then the stars fall in one after another. */
function catchStars(shell, done) {
    const heroes = [...shell.querySelectorAll('.sfl-hero')];
    const still = reducedMotion();
    const lift = still ? 0 : 420;
    const gap = still ? 0 : Math.max(70, Math.min(300, 1500 / Math.max(1, heroes.length)));
    const fall = still ? 0 : 520;
    heroes.forEach((hero, i) => {
        setTimeout(() => hero.classList.add('is-falling'), lift + i * gap);
        setTimeout(() => {
            hero.classList.add('is-caught');
            if (!still || i === 0) playStarfallSfx('catch', { step: i });
        }, lift + i * gap + fall);
    });
    // Plain timers, so nothing on screen can swallow the bonus.
    setTimeout(done, lift + Math.max(0, heroes.length - 1) * gap + fall + (still ? 200 : 520));
}
