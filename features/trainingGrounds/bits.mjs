// /features/trainingGrounds/bits.mjs: small markup pieces every game's board shares. Pure.
import { TRAINING_GAMES, knotsTied, milestoneLine } from '../trainingGroundsCore.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { emblemSvg } from './places.mjs';
import { clockGoneMs, clockSeconds } from './roundClock.mjs';

export const esc = (value) => escapeHtml(String(value ?? ''));

export const icon = (name) => `<i class="fas ${name}" aria-hidden="true"></i>`;

/** The one next step: big, gold, the same in every place. */
export function cta(label, action, { icon: name = 'fa-play', tone = '', extra = '' } = {}) {
    return `<button type="button" class="tg-cta${tone ? ` tg-cta--${tone}` : ''}" data-tg-action="${action}"${extra}>${icon(name)}<span>${label}</span></button>`;
}

export function ghost(label, action, name = 'fa-rotate', extra = '') {
    return `<button type="button" class="tg-ghost" data-tg-action="${action}"${extra}>${icon(name)}<span>${label}</span></button>`;
}

/** A − 6 + stepper. */
export function stepper(value, action, { less, more, min = false, max = false, extra = '' }) {
    const btn = (d, label, off, name) => `<button type="button" class="tg-step" data-tg-action="${action}" data-d="${d}"${extra} aria-label="${label}"${off ? ' disabled' : ''}>${icon(name)}</button>`;
    return `<span class="tg-stepper">${btn(-1, less, min, 'fa-minus')}<strong>${value}</strong>${btn(1, more, max, 'fa-plus')}</span>`;
}

/** Sentence starters as speech bubbles. */
export function sayHtml(frames = [], label = 'Say it') {
    if (!frames.length) return '';
    return `<div class="tg-say"><span class="tg-say__label">${icon('fa-comment')} ${label}</span>${frames.map((f, i) => `<span class="tg-say__bubble" style="--i:${i}">${esc(f)}</span>`).join('')}</div>`;
}

/**
 * A burning fuse with the seconds beside it. The fuse is one moving layer whose start is put back
 * by the time already gone, so a redraw never gives time back. `kept` by the board's refresh.
 */
export function clockHtml(clock, now, { label = 'seconds left' } = {}) {
    if (!clock) return '';
    return `<div class="tg-clock" data-morph-key="${clock.id}" data-tg-clock="${clock.id}" style="--secs:${clock.total}ms;--gone:-${Math.round(clockGoneMs(clock, now))}ms" role="timer" aria-label="${label}">
        <span class="tg-clock__n" data-tg-countdown>${clockSeconds(clock, now)}</span>
        <span class="tg-clock__fuse" aria-hidden="true"><i></i></span>
    </div>`;
}

export function knotsHtml(rounds) {
    const into = knotsTied(rounds);
    return [0, 1].map((i) => `<span class="sw-knot${i < into ? ' is-tied' : ''}"></span>`).join('');
}

/** The thread to the next star: two knots, then the star. */
export function milestoneHtml(gameKey, rounds, { countedToday = false } = {}) {
    return `<span class="tg-thread${knotsTied(rounds) ? ' is-close' : ''}" aria-hidden="true">${knotsHtml(rounds)}<span class="tg-thread__star">${icon('fa-star')}</span></span>
        <span class="tg-knotbar__text">${milestoneLine(gameKey, rounds)}</span>${countedToday
        ? `<span class="tg-knotbar__today">${icon('fa-check')} Today’s round is won. More rounds today are practice.</span>` : ''}`;
}

export function resultNote(result, line) {
    if (!result?.success) return line;
    if (!result.counted) return `${line} Practice round: today’s knot was already tied.`;
    return `${line} ${result.starMoment ? 'Two rounds won: a Star moment!' : 'A knot is tied toward the next Star.'}`;
}

const KEEPS = { story: 'storybook', hoard: 'vault', map: 'map', council: 'banner' };

export function noClassHtml(gameKey) {
    return `<div class="tg-empty">
        <span class="tg-empty__emblem">${emblemSvg(gameKey)}</span>
        <p class="tg-empty__title">Choose a class to open ${esc(TRAINING_GAMES[gameKey].name)}</p>
        <p class="tg-empty__sub">Use the class menu at the top of the page. Each class keeps its own ${KEEPS[gameKey]} and its own Star knots.</p>
    </div>`;
}

/** Shown for a moment while the league's words, riddles and questions load. */
export function loadingStageHtml(gameKey) {
    return `<div class="tg-empty tg-empty--loading" role="status">
        <span class="tg-empty__emblem">${emblemSvg(gameKey)}</span>
        <p class="tg-empty__title">${{ hoard: 'The magpie is counting its treasure…', map: 'Unrolling the sea chart…', council: 'Lighting the council hall…' }[gameKey] || 'One moment…'}</p>
    </div>`;
}

export function loadFailedHtml(gameKey) {
    return `<div class="tg-empty tg-empty--failed" role="alert">
        <span class="tg-empty__emblem">${emblemSvg(gameKey)}</span>
        <p class="tg-empty__title">This game could not be opened</p>
        <p class="tg-empty__sub">The connection dropped while it was loading. Nothing the class has won is lost.</p>
        <div class="tg-foot">${cta('Try again', 'reload', { icon: 'fa-rotate' })}</div>
    </div>`;
}

/** The picture + words layout of a game's home and of its results. */
export function sceneSplit({ art, kicker, title, body = '', foot = '', className = '' }) {
    return `<div class="tg-split ${className}">
        <div class="tg-split__art">${art}</div>
        <div class="tg-split__copy">
            <p class="tg-kicker">${kicker}</p>
            <p class="tg-title">${title}</p>
            ${body}
            ${foot ? `<div class="tg-foot">${foot}</div>` : ''}
        </div>
    </div>`;
}
