// ui/core/itemUseRite.js — the moment a hero uses something from their Satchel.
// The item window (itemWindowView.mjs) turns its page, in three beats: ask ("Use the Time Warp
// Hourglass?"), wake (light circles the relic while the use is saved), reveal (the relic becomes
// light and returns as a gold medal, with what it did). It also explains, kindly, when something
// cannot be used right now. Opened from the close-up it takes over the very same window
// (handWindowOver); opened from the Satchel's Use button it comes in by itself.
// Used by features/powerUps.js (relics). Styles: item_window.css + item_use.css (lazy).
import '../../styles/item_window.css';
import '../../styles/item_use.css';
import '../../styles/legendary_relics.css';
import './relicAurora.js';
import { closeButton, escItem as esc, faceHtml, firstName, kickerHtml, momentHtml, riteLook, sceneHtml, titleHtml } from './itemWindowView.mjs';
import { flyOntoStage, pictureReady, standInForLostPicture } from './itemWindowMotion.js';
import { itemSign } from './itemArt.mjs';
import { legendaryArtUrl } from '../../features/legendaryArt.mjs';

const OVERLAY_ID = 'item-use-rite';
const AUTO_CLOSE_MS = 9000;

const FX_HTML = `
    <span class="iur-fx" aria-hidden="true">
        <span class="iur-orbit">${Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45}deg"></i>`).join('')}</span>
        <span class="iur-shock"></span>
        <span class="iur-medal"></span>
        <span class="iur-sparks">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${Math.round((i / 14) * 360)}deg;--d:${((i % 4) * 0.06).toFixed(2)}s;--r:${11 + (i % 3) * 2.4}em"></i>`).join('')}</span>
    </span>
    <span class="iur-flash" aria-hidden="true"></span>`;

let active = null;
let handed = null;

/** The close-up gives its open window away: the next Use moment starts in its place. */
export function handWindowOver(from) {
    handed = from;
}

function closeRite() {
    if (!active) return;
    const { overlay, onKey, timer, previousFocus } = active;
    active = null;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    overlay.classList.remove('is-open', 'is-settled');
    overlay.classList.add('is-leaving');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) overlay.remove();
    else setTimeout(() => overlay.remove(), 260);
    try { previousFocus?.focus?.({ preventScroll: true }); } catch (_) { /* ignore */ }
}

/**
 * Open the rite.
 * @param {{ kind?: 'relic'|'keepsake', student: {name:string,avatar?:string},
 *   item: {name:string, icon?:string, image?:string, artId?:string, tier?:string},
 *   question?: string, effect?: string, note?: string, confirmLabel?: string, cancelLabel?: string,
 *   blocked?: string, blockedTitle?: string,
 *   onConfirm?: () => Promise<{ ok: boolean, message?: string, feedback?: {icon?:string,title?:string,body?:string} }>,
 *   onCancel?: () => void }} opts
 */
export function openItemUseRite(opts) {
    if (active) closeRite();
    const {
        kind = 'relic', student = {}, item = {}, question = '', effect = '', note = '',
        confirmLabel = 'Use it', cancelLabel = 'Keep it', blocked = '', blockedTitle = '',
        onConfirm = null, onCancel = null,
    } = opts || {};
    const look = riteLook({ kind, itemId: item.artId || item.id, tier: item.tier });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before = handed?.overlay?.isConnected ? handed : null;
    handed = null;

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = `itw-overlay iur-overlay iur--${kind}${blocked ? ' is-blocked' : ''}`;
    overlay.style.setProperty('--tone', look.tone);
    overlay.style.setProperty('--deep', look.deep);
    const sign = { relic: 'relic', keepsake: 'flame' }[kind] || item.tier || 'chest';
    overlay.innerHTML = `
        <span class="itw-veil"></span>
        <div class="itw-card" role="dialog" aria-modal="true" aria-labelledby="iur-title" aria-describedby="iur-effect">
            <div class="itw-stage" data-itw-stage>${sceneHtml({ ...item, kind }, look)}${FX_HTML}</div>
            <div class="itw-paper is-fresh">
                <div class="itw-words">
                    ${kickerHtml(look.kicker, sign)}
                    ${titleHtml('iur-title', blocked ? (blockedTitle || 'Not just yet') : question)}
                    ${faceHtml(student, `for <b>${esc(student?.name || 'this hero')}</b>`)}
                    <p id="iur-effect" class="itw-story">${esc(blocked || effect)}</p>
                    ${note && !blocked ? momentHtml({ tone: 'spare', text: note }).replace('class="', 'data-iur-note class="') : ''}
                    <p class="iur-error" role="alert" hidden></p>
                </div>
                <div class="itw-actions" data-iur-actions>
                    ${blocked
        ? '<button type="button" class="itw-btn itw-btn--gold" data-iur="close"><span>Okay</span></button>'
        : `<button type="button" class="itw-btn itw-btn--gold" data-iur="confirm">${itemSign('use')}<span>${esc(confirmLabel)}</span></button>
                    <button type="button" class="itw-btn itw-btn--quiet" data-iur="cancel"><span>${esc(cancelLabel)}</span></button>`}
                </div>
                ${closeButton('data-iur="close"')}
                <span class="iur-wick" aria-hidden="true"></span>
            </div>
        </div>`;
    (document.fullscreenElement || document.body).appendChild(overlay);

    const card = overlay.querySelector('.itw-card');
    const stage = overlay.querySelector('[data-itw-stage]');
    const title = () => overlay.querySelector('#iur-title');
    const effectEl = overlay.querySelector('#iur-effect');
    const noteEl = overlay.querySelector('[data-iur-note]');
    const errorEl = overlay.querySelector('.iur-error');
    const actions = overlay.querySelector('[data-iur-actions]');
    let phase = blocked ? 'blocked' : 'ask';
    standInForLostPicture(stage.querySelector('.itw-scene'), { ...item, kind }, look);
    const say = (text) => { title().outerHTML = titleHtml('iur-title', text); };

    const state = {
        overlay,
        previousFocus: before ? before.previousFocus : document.activeElement,
        timer: 0,
        onKey: (e) => {
            if (e.key === 'Escape' && phase !== 'working') { e.preventDefault(); dismiss(); }
            if (e.key === 'Tab') {
                const focusables = [...card.querySelectorAll('button:not([disabled])')];
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        },
    };
    active = state;
    document.addEventListener('keydown', state.onKey, true);

    function dismiss() {
        if (phase === 'working') return;
        if (phase === 'ask') onCancel?.();
        closeRite();
    }

    function startWick() {
        if (reduced) return;
        card.classList.add('has-wick');
        card.style.setProperty('--iur-wick', `${AUTO_CLOSE_MS}ms`);
        state.timer = setTimeout(() => { if (active === state) closeRite(); }, AUTO_CLOSE_MS);
    }
    card.addEventListener('pointerenter', () => {
        if (phase !== 'done') return;
        clearTimeout(state.timer);
        card.classList.add('is-paused');
    });

    async function confirm() {
        if (phase !== 'ask' || !onConfirm) return;
        phase = 'working';
        overlay.classList.add('is-working');
        const btn = actions.querySelector('[data-iur="confirm"]');
        overlay.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        if (btn) btn.innerHTML = `${itemSign('use', 'iur-turning')}<span>Waking…</span>`;
        const started = Date.now();
        let outcome;
        try {
            outcome = await onConfirm();
        } catch (error) {
            console.error(error);
            outcome = { ok: false, message: 'The magic fizzled out. Try again.' };
        }
        // let the light circle for a breath, so the reveal reads as earned
        const wait = reduced ? 0 : Math.max(0, 650 - (Date.now() - started));
        await new Promise((r) => setTimeout(r, wait));
        if (active !== state) return;
        overlay.classList.remove('is-working');
        overlay.querySelector('.itw-close').disabled = false;

        if (!outcome?.ok) {
            phase = 'error';
            overlay.classList.add('is-error');
            say('Not this time');
            noteEl?.remove();
            errorEl.textContent = outcome?.message || 'The magic fizzled out. Try again.';
            errorEl.hidden = false;
            actions.innerHTML = '<button type="button" class="itw-btn itw-btn--gold" data-iur="close"><span>Close</span></button>';
            actions.querySelector('button')?.focus();
            return;
        }

        phase = 'done';
        const fb = outcome.feedback || {};
        const drawing = stage.querySelector('.itw-drawing, .itw-chest, .itw-picture');
        if (drawing) overlay.querySelector('.iur-medal').appendChild(drawing.cloneNode(true));
        say(fb.title || 'The magic worked!');
        effectEl.textContent = fb.body || effect;
        noteEl?.remove();
        overlay.classList.add('is-done');
        actions.innerHTML = `<button type="button" class="itw-btn itw-btn--gold" data-iur="close">${itemSign('star')}<span>Wonderful!</span></button>`;
        actions.querySelector('button')?.focus({ preventScroll: true, focusVisible: false });
        startWick();
    }

    overlay.addEventListener('click', (e) => {
        const action = e.target.closest('[data-iur]')?.dataset.iur;
        if (action === 'confirm') confirm();
        else if (action === 'cancel' || action === 'close') dismiss();
        else if (e.target.classList.contains('itw-veil')) dismiss();
    });

    const focusMain = () => (actions.querySelector('[data-iur="confirm"]') || actions.querySelector('button'))?.focus({ preventScroll: true, focusVisible: false });
    if (before) {
        // Same window, same place: only the words on the paper change.
        overlay.classList.add('is-handed', 'is-open', 'is-settled');
        before.overlay.remove();
        focusMain();
    } else {
        pictureReady(legendaryArtUrl(item.artId) || item.image, 300).then(() => {
            if (active !== state) return;
            overlay.querySelector('.itw-paper').style.setProperty('--wait', '0.3s');
            flyOntoStage({ overlay, stage, reduced }).then(() => { if (active === state) focusMain(); });
        });
    }
    return { close: closeRite, firstName: firstName(student.name) };
}
