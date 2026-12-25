// The Award Stars tips: a hero's name tag above a star of the roll, the day's chips, and the three
// little skies of the Today / Month / Total badges (features/awardStarTips.mjs). They wear the app's
// one tooltip (ui/questTipsCard.js). Words come from data-tip-name / -note / -hint / -avatar; a target
// with data-tip-build="<kind>" gets its card from a builder, built on demand.
import '../styles/award_stars.css';
import '../styles/award_star_tips.css';
import { showTipCard, hideQuestTip, questTipTarget, tipSealHtml } from './questTipsCard.js';
import { tipFaceHtml } from '../features/awardStarTips.mjs';

const SKY_DELAY = 150;
const TARGETS = '[data-tip-name], [data-tip-build]';
const builders = new Map();
let mine = null;
let hiddenAt = 0;
let hoverTimer = 0;
let touchTimer = 0;

/** build(target) returns { html, tone } or null. */
export function registerAwardTipBuilder(kind, build) {
    builders.set(kind, build);
}

function cardFor(target) {
    const { tipBuild, tipName = '', tipNote = '', tipHint = '', tipAvatar = '' } = target.dataset;
    if (tipBuild) {
        const built = builders.get(tipBuild)?.(target);
        return built ? { look: 'sky', rich: built.html, cls: `qtip--asky is-${built.tone || 'ledger'}` } : null;
    }
    if (!tipName) return null;
    const bead = target.classList.contains('aw-roll__bead');
    const status = bead ? [...target.classList].find((c) => /^is-(shining|waiting|returning|away)$/.test(c)) : '';
    return {
        look: 'sky', head: tipName, body: tipNote, hint: tipHint, cls: status ? `qtip--hero ${status}` : '',
        seal: bead ? tipFaceHtml(tipName, tipAvatar) : tipSealHtml(target, 'sky')
    };
}

export function showAwardRollTip(target, options) {
    clearTimeout(hoverTimer);
    const card = target?.isConnected ? cardFor(target) : null;
    if (!card) return;
    mine = target;
    showTipCard(target, card, options);
    // A portrait that fails to load falls back to the hero's initial.
    document.querySelectorAll('#gcq-quest-tip img.asky-face').forEach((img) => {
        img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'asky-face asky-face--initial', textContent: img.dataset.initial }));
    });
}

const isOpen = () => Boolean(mine) && questTipTarget() === mine;

/** Redraws the open tip when its card's data arrives late (a month's log loading). */
export function refreshAwardRollTip(target) {
    if (target && target === mine && isOpen()) showAwardRollTip(target, { still: true });
}

export function hideAwardRollTip(target) {
    clearTimeout(hoverTimer);
    if (!mine || (target && target !== mine)) return;
    if (isOpen()) hideQuestTip();
    mine = null;
    hiddenAt = performance.now();
}

/** Hover, keyboard focus and a touch all show the tip; leaving, blur or scrolling hide it. */
export function bindAwardRollTips(root) {
    const pick = (event) => event.target.closest?.(TARGETS);
    root.addEventListener('pointerover', (event) => {
        if (event.pointerType === 'touch') return;
        const target = pick(event);
        if (!target || (target === mine && isOpen())) return;
        clearTimeout(hoverTimer);
        // A sky waits a breath, so a mouse crossing the cloud on its way to a virtue opens nothing.
        if (target.dataset.tipBuild && performance.now() - hiddenAt > 400) hoverTimer = setTimeout(() => showAwardRollTip(target), SKY_DELAY);
        else showAwardRollTip(target);
    });
    root.addEventListener('pointerout', (event) => {
        const target = pick(event);
        if (!target || event.pointerType === 'touch' || target.contains(event.relatedTarget)) return;
        clearTimeout(hoverTimer);
        hideAwardRollTip(target);
    });
    root.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch') return;
        const target = pick(event);
        if (!target) return;
        showAwardRollTip(target);
        clearTimeout(touchTimer);
        touchTimer = setTimeout(() => hideAwardRollTip(target), target.dataset.tipBuild ? 5000 : 1800);
    });
    root.addEventListener('focusin', (event) => { const t = pick(event); if (t && !(t === mine && isOpen())) showAwardRollTip(t); });
    root.addEventListener('focusout', (event) => { const t = pick(event); if (t) hideAwardRollTip(t); });
    window.addEventListener('scroll', () => hideAwardRollTip(), { passive: true, capture: true });
}
