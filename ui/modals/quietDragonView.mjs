// ui/modals/quietDragonView.mjs — everything the Quiet Dragon writes on the screen (markup only: no
// state, no DOM). Controller: ui/modals/quietDragon.js · Look: styles/quiet_dragon.css.
//
// The way through it, one thing at a time:
//   1. The board: three choices (how quiet, how long, the gift) and one big button. Pressing a choice
//      turns the board to that question, answering it turns the board back. The first time ever, the
//      board asks the three questions one after the other.
//   2. The dragon listens to the room for three seconds.
//   3. The watch: the time left, eight gems to fill, one noise bar and one line of words.
//   4. The gift, or "The dragon woke up!".
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import {
    QUIET_LEVELS, QUIET_MINUTES, HOARD_GIFTS, HOARD_PIECES, CLASS_TREATS, CALIBRATE_SECONDS,
    levelByKey, hoardGiftByKey, formatClock
} from '../../features/quietDragonCore.mjs';

/** The questions of the first visit, in order. */
export const FIRST_STEPS = ['quiet', 'time', 'gift'];

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const icon = (name) => `<i class="fas fa-${name}" aria-hidden="true"></i>`;

/** The class's own picture; the controller swaps the emoji for the drawn icon when it has loaded. */
const logoHtml = (cls) => (cls?.logo ? `<span class="qdr-logo" data-qd-logo="${esc(cls.logo)}" aria-hidden="true">${esc(cls.logo)}</span>` : '');

// ─── Small drawings (no outlines: a light side and a shaded side) ────────────

/** Silence is a feather, whispers a small bubble, soft voices two bubbles. */
export function levelIcon(key) {
    const bubble = (x, y, w, h, a, b) => `<path d="M${x + 5} ${y} H${x + w - 5} Q${x + w} ${y} ${x + w} ${y + 5} V${y + h - 5} Q${x + w} ${y + h} ${x + w - 5} ${y + h} H${x + 11} L${x + 5} ${y + h + 5} V${y + h} Q${x} ${y + h} ${x} ${y + h - 5} V${y + 5} Q${x} ${y} ${x + 5} ${y} Z" fill="${a}"/><path d="M${x + 5} ${y} H${x + w - 5} Q${x + w} ${y} ${x + w} ${y + 5} V${y + h * 0.45} H${x} V${y + 5} Q${x} ${y} ${x + 5} ${y} Z" fill="${b}"/>`;
    const dots = (x, y, c) => [0, 5, 10].map((d) => `<circle cx="${x + d}" cy="${y}" r="1.7" fill="${c}"/>`).join('');
    if (key === 'test') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M33 5 C19 5 9 14 9 27 L8 33 C22 33 33 22 33 5 Z" fill="#8fd8f5"/><path d="M33 5 C19 5 9 14 9 27 L8 33 C14 24 23 14 33 5 Z" fill="#e4f8ff"/><path d="M33 5 C22 14 12 25 6 36" fill="none" stroke="#4d9fc9" stroke-width="1.6" stroke-linecap="round"/></svg>';
    if (key === 'soft') return `<svg viewBox="0 0 40 40" aria-hidden="true">${bubble(14, 5, 22, 15, '#a78bfa', '#c9b8ff')}${bubble(4, 16, 23, 15, '#7fdcd2', '#c8fbf4')}${dots(10.5, 23.5, '#1f6f7a')}</svg>`;
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${bubble(7, 9, 26, 18, '#7fdcd2', '#c8fbf4')}${dots(15, 18, '#1f6f7a')}</svg>`;
}

export function giftIcon(key) {
    if (key === 'gold') return `<span class="qdr-coin">${GOLD_COIN_HTML}</span>`;
    if (key === 'stars') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 L25 14.4 L37.3 15.6 L28 23.8 L30.7 36 L20 29.6 L9.3 36 L12 23.8 L2.7 15.6 L15 14.4 Z" fill="#f2a93b"/><path d="M20 3 L25 14.4 L37.3 15.6 L20 21 Z" fill="#ffe28a"/><path d="M20 3 L15 14.4 L2.7 15.6 L20 21 Z" fill="#fff0b8"/><path d="M2.7 15.6 L20 21 L12 23.8 Z" fill="#ffd25e"/><path d="M12 23.8 L20 21 L9.3 36 Z" fill="#ffc146"/></svg>';
    if (key === 'quest') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 35 C3 27 14 28 20 28 C27 28 37 28 37 35 Z" fill="#5cb58d"/><path d="M3 35 C5 29 14 30 20 30 C27 30 35 30 37 35 Z" fill="#8fdcb1"/><rect x="11" y="5" width="3" height="26" rx="1.5" fill="#a86c3a"/><path d="M14 6 C20 3 26 10 34 6 V19 C26 23 20 16 14 19 Z" fill="#e5533d"/><path d="M14 6 C20 3 26 10 34 6 V11 C26 15 20 8 14 11 Z" fill="#ff8a6b"/></svg>';
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="17" width="28" height="19" rx="3" fill="#c0567c"/><rect x="6" y="17" width="14" height="19" rx="3" fill="#e0749a"/><rect x="4" y="11" width="32" height="8" rx="2.5" fill="#f08fb0"/><rect x="17" y="11" width="6" height="25" fill="#ffd970"/><path d="M20 11 C11 11 9 3 14 3 C18 3 20 8 20 11 C20 8 22 3 26 3 C31 3 29 11 20 11 Z" fill="#ffc94a"/></svg>';
}

/** The dragon's eye: the lid lifts as it comes closer to waking (the noise bar, and the woke card wide open). */
export const eyeHtml = (cls = '') => `<span class="qdr-eye ${cls}" aria-hidden="true"><i class="qdr-eye__pupil"></i><i class="qdr-eye__lid" data-qd-lid></i></span>`;

/** Digits in equal boxes, so the clock never shivers as it counts. */
export const clockHtml = (text) => [...String(text)].map((ch) => (ch === ':' ? '<i class="is-colon">:</i>' : `<i>${esc(ch)}</i>`)).join('');

// ─── The board ───────────────────────────────────────────────────────────────

export function prizeLabel(key, amount) {
    if (key === 'gold') return `+${amount} Gold`;
    if (key === 'stars') return `+${amount === 0.5 ? '½' : amount} star`;
    if (key === 'quest') return `+${amount} Team Quest`;
    return '';
}

/** What the gift tile says: the prize, the treat, or both. */
export function giftWords(gift) {
    const prize = prizeLabel(gift.hoard.key, gift.hoard.amount);
    if (prize) return { main: prize, small: gift.treat ? `and ${gift.treat}` : gift.hoard.key === 'quest' ? 'for the whole class' : 'for every hero here' };
    return { main: gift.treat || 'Choose a gift', small: gift.treat ? 'from you, in person' : '' };
}

function pick(page, picture, question, main, small = '') {
    return `<button type="button" class="qdr-pick" data-qd-page="${page}">
        <span class="qdr-pick__art">${picture}</span>
        <span class="qdr-pick__words"><small>${question}</small><strong>${main}</strong>${small ? `<em>${small}</em>` : ''}</span>
        ${icon('chevron-right')}
    </button>`;
}

function boardHtml({ cls, here, classCount, level, minutes, gift, ready }) {
    const l = levelByKey(level);
    const g = giftWords(gift);
    const klass = `${logoHtml(cls)}<strong>${esc(cls?.name || 'Choose a class')}</strong>${cls ? `<small>${plural(here, 'hero', 'heroes')} here</small>` : ''}`;
    return `
    ${classCount > 1 || !cls ? `<button type="button" class="qdr-class" data-qd-page="class" title="Change class">${klass}${icon('chevron-down')}</button>` : `<p class="qdr-class">${klass}</p>`}
    <div class="qdr-picks">
        ${pick('quiet', levelIcon(l.key), 'How quiet?', esc(l.name), esc(l.hint))}
        ${pick('time', `<b class="qdr-minutes">${minutes}</b>`, 'How long?', plural(minutes, 'minute'))}
        ${pick('gift', giftIcon(gift.hoard.key), 'The gift', esc(g.main), esc(g.small))}
    </div>
    <button type="button" class="qdr-btn qdr-btn--gold qdr-btn--big" data-qd="start" ${ready ? '' : 'disabled'}>${icon('moon')}<span data-qd-start-label>Start the quiet time</span></button>
    <p class="qdr-mic">${icon('microphone')} The microphone only measures how loud the room is. Nothing is recorded.</p>`;
}

function option({ attr, on, art, name, hint = '' }) {
    return `<button type="button" class="qdr-option${on ? ' is-on' : ''}" ${attr} aria-pressed="${on}">
        <span class="qdr-pick__art">${art}</span><span class="qdr-pick__words"><strong>${name}</strong>${hint ? `<em>${hint}</em>` : ''}</span>
        <span class="qdr-tick">${icon('check')}</span></button>`;
}

const PAGES = {
    class: {
        title: 'Which class?',
        body: ({ classes, cls }) => `<div class="qdr-options qdr-options--scroll">${classes.map((c) => option({ attr: `data-qd-class-pick="${esc(c.id)}"`, on: c.id === cls?.id, art: logoHtml(c) || icon('users'), name: esc(c.name || 'Class') })).join('') || '<p class="qdr-empty">Add a class first, in My Classes.</p>'}</div>`
    },
    quiet: {
        title: 'How quiet?',
        body: ({ level }) => `<div class="qdr-options">${QUIET_LEVELS.map((l) => option({ attr: `data-qd-level="${l.key}"`, on: l.key === level, art: levelIcon(l.key), name: esc(l.name), hint: esc(l.hint) })).join('')}</div>`
    },
    time: {
        title: 'How long?',
        body: ({ minutes }) => `
        <div class="qdr-times" role="group" aria-label="Minutes">${QUIET_MINUTES.map((m) => `<button type="button" class="qdr-time${m === minutes ? ' is-on' : ''}" data-qd-minutes="${m}" aria-pressed="${m === minutes}"><strong>${m}</strong><small>min</small></button>`).join('')}</div>
        <div class="qdr-stepper">
            <button type="button" class="qdr-round" data-qd="minus" aria-label="One minute less" ${minutes <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
            <span class="qdr-stepper__value" aria-live="polite"><strong data-qd-minutes-value>${minutes}</strong><small data-qd-minutes-word>${minutes === 1 ? 'minute' : 'minutes'}</small></span>
            <button type="button" class="qdr-round" data-qd="plus" aria-label="One minute more" ${minutes >= 60 ? 'disabled' : ''}>${icon('plus')}</button>
        </div>
        <button type="button" class="qdr-btn qdr-btn--gold" data-qd="page-done"><span>That's right</span></button>`
    },
    gift: {
        title: 'What does it give?',
        body: ({ gift }) => `<div class="qdr-prizes">
            ${HOARD_GIFTS.filter((g) => g.amounts.length).map((g) => `<div class="qdr-prize${gift.hoard.key === g.key ? ' is-on' : ''}">
                <span class="qdr-pick__art">${giftIcon(g.key)}</span>
                <span class="qdr-pick__words"><strong>${{ gold: 'Gold', stars: 'Star', quest: 'Team Quest' }[g.key]}</strong><em>${g.key === 'quest' ? 'for the class' : 'for each hero'}</em></span>
                <span class="qdr-prize__amounts">${g.amounts.map((a) => { const on = gift.hoard.key === g.key && gift.hoard.amount === a; return `<button type="button" class="qdr-amount${on ? ' is-on' : ''}" data-qd-hoard="${g.key}" data-qd-amount="${a}" aria-pressed="${on}" aria-label="${prizeLabel(g.key, a)}">+${a === 0.5 ? '½' : a}</button>`; }).join('')}</span>
            </div>`).join('')}
            <button type="button" class="qdr-prize qdr-prize--treat${gift.treat ? ' is-on' : ''}" data-qd-page="treat">
                <span class="qdr-pick__art">${giftIcon('none')}</span>
                <span class="qdr-pick__words"><strong>${gift.treat ? esc(gift.treat) : 'A treat from you'}</strong><em>${gift.treat ? 'you give it in person' : 'a game, a song, a story…'}</em></span>
                ${icon('chevron-right')}
            </button>
        </div>`
    },
    treat: {
        title: 'A treat from you',
        body: ({ gift, customTreat }) => {
            const own = gift.treat && !CLASS_TREATS.includes(gift.treat);
            return `<div class="qdr-treats">
                ${CLASS_TREATS.map((t) => `<button type="button" class="qdr-treat${gift.treat === t ? ' is-on' : ''}" data-qd-treat="${esc(t)}" aria-pressed="${gift.treat === t}">${esc(t)}</button>`).join('')}
                <label class="qdr-treat qdr-treat--own${own ? ' is-on' : ''}">${icon('pen')}<input type="text" maxlength="80" data-qd-treat-input value="${esc(own ? gift.treat : customTreat)}" placeholder="Write your own…" aria-label="Your own treat"></label>
            </div>
            <label class="qdr-only"><input type="checkbox" data-qd-only ${gift.hoard.key === 'none' ? 'checked' : ''}> <span>Only the treat, no Gold or stars</span></label>
            <div class="qdr-row">
                <button type="button" class="qdr-btn" data-qd-treat="">No treat</button>
                <button type="button" class="qdr-btn qdr-btn--gold" data-qd="page-done"><span>Done</span></button>
            </div>`;
        }
    }
};

/** The setup board: the three choices, or one question. `first` = the first visit's walk through. */
export function setupHtml(model) {
    const page = PAGES[model.page];
    const step = model.first ? FIRST_STEPS.indexOf(model.page) : -1;
    const error = model.error ? `<p class="qdr-error" role="alert">${esc(model.error)}</p>` : '';
    if (!page) return `<div class="qdr-page">${error}${boardHtml(model)}</div>`;
    const canGoBack = !(model.first && step <= 0);
    return `<div class="qdr-page qdr-page--${model.page}">
        <div class="qdr-page__head">
            ${canGoBack ? `<button type="button" class="qdr-round qdr-round--back" data-qd="page-back" aria-label="Back">${icon('arrow-left')}</button>` : ''}
            <h3>${page.title}</h3>
            ${step >= 0 ? `<span class="qdr-steps" aria-label="Step ${step + 1} of ${FIRST_STEPS.length}">${FIRST_STEPS.map((_, i) => `<i class="${i <= step ? 'is-on' : ''}"></i>`).join('')}</span>` : ''}
        </div>
        ${error}${page.body(model)}
    </div>`;
}

// ─── The stage's own words ───────────────────────────────────────────────────

/** The big title beside the sleeping dragon (setup only). */
export const titleHtml = () => `
    <header class="qdr-title">
        <h2>The Quiet Dragon</h2>
        <p>Keep the room calm while it sleeps, and it leaves a gift.</p>
    </header>`;

/** What the class watches: time, gems, noise, one line of words. */
export function watchHtml() {
    const gems = Array.from({ length: HOARD_PIECES }, (_, i) => `<i class="qdr-gem" data-pip="${i + 1}" style="left:${((i + 1) / HOARD_PIECES) * 100}%"><b></b></i>`).join('');
    return `
    <section class="qdr-watch" aria-label="Quiet time">
        <p class="qdr-watch__time"><strong data-qd-left aria-label="Time left">${clockHtml('15:00')}</strong><span data-qd-left-label>to go</span></p>
        <div class="qdr-road" aria-hidden="true"><span class="qdr-road__fill" data-qd-road></span>${gems}</div>
        <div class="qdr-noise">
            ${eyeHtml()}
            <div class="qdr-noise__bar">
                <div class="qdr-noise__track" role="meter" aria-label="How loud the room is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-qd-meter>
                    <span class="qdr-noise__rail" data-qd-rail><i></i></span>
                </div>
                <div class="qdr-noise__zones" aria-hidden="true"><b>Calm</b><b>Careful</b><b>Too loud</b></div>
            </div>
        </div>
        <p class="qdr-words" data-qd-mood aria-live="polite">Fast asleep…</p>
    </section>`;
}

/** The teacher's buttons: three, with the rarely used ones behind "More". */
export function dockHtml() {
    return `
    <div class="qdr-dock" role="toolbar" aria-label="Quiet Dragon controls">
        <div class="qdr-more" data-qd-more hidden>
            <p>How deeply it sleeps</p>
            <div class="qdr-more__depth">
                <button type="button" class="qdr-round" data-qd="tune-down" title="Lighter sleep: it wakes more easily (↓)" aria-label="Lighter sleep">${icon('minus')}</button>
                <span class="qdr-depth" data-qd-depth aria-hidden="true">${'<i></i>'.repeat(7)}</span>
                <button type="button" class="qdr-round" data-qd="tune-up" title="Deeper sleep: it wakes less easily (↑)" aria-label="Deeper sleep">${icon('plus')}</button>
            </div>
            <div class="qdr-more__ends" aria-hidden="true"><span>wakes easily</span><span>sleeps deeply</span></div>
            <button type="button" class="qdr-btn" data-qd="fullscreen" title="Full screen (F)">${icon('expand')}<span>Full screen</span></button>
        </div>
        <button type="button" class="qdr-ctl qdr-ctl--hold" data-qd="hold" title="Stop listening while you speak (Space)" aria-pressed="false">${icon('person-chalkboard')}<span data-qd-hold-label>I'm speaking</span></button>
        <button type="button" class="qdr-ctl" data-qd="more" aria-expanded="false" title="More">${icon('sliders')}<span>More</span></button>
        <button type="button" class="qdr-ctl" data-qd="end" title="End the quiet time (Esc)">${icon('stop')}<span>End</span></button>
    </div>`;
}

// ─── Cards ───────────────────────────────────────────────────────────────────

export function calibrateHtml({ radius, length }) {
    return `
    <div class="qdr-hearing">
        <div class="qdr-hearing__count">
            <svg viewBox="0 0 70 70" aria-hidden="true"><circle class="qdr-hearing__track" cx="35" cy="35" r="${radius}"/><circle class="qdr-hearing__fill" cx="35" cy="35" r="${radius}" data-qd-cal-ring style="stroke-dasharray:${length.toFixed(1)};stroke-dashoffset:${length.toFixed(1)}"/></svg>
            <strong data-qd-cal-count>${CALIBRATE_SECONDS}</strong>
        </div>
        <div><h3>Shhh… not a sound</h3><p>The dragon is learning how your quiet room sounds.</p></div>
        <span class="qdr-hearing__bars" aria-hidden="true" data-qd-bars>${'<i></i>'.repeat(9)}</span>
    </div>`;
}

export function endHtml(calmSeconds) {
    const done = Math.floor((calmSeconds || 0) / 60);
    return `
    <div class="qdr-card">
        <h3>Stop the quiet time?</h3>
        <p>${done ? `The class has been calm for <b>${plural(done, 'minute')}</b>.` : 'The dragon has only just fallen asleep.'}</p>
        <div class="qdr-stack">
            <button type="button" class="qdr-btn qdr-btn--gold qdr-btn--big" data-qd="resume">${icon('moon')}<span>Keep going</span></button>
            <button type="button" class="qdr-btn" data-qd="gift-now">${icon('gift')}<span>Stop and give the gift</span></button>
            <button type="button" class="qdr-btn" data-qd="close"><span>Stop with no gift</span></button>
        </div>
    </div>`;
}

const wayOut = (from) => (from === 'wallpaper' ? 'Back to the projector' : 'Close');

export function wokeHtml({ calm, goal, from }) {
    return `
    <div class="qdr-card qdr-card--woke">
        ${eyeHtml('qdr-eye--big')}
        <h3>The dragon woke up!</h3>
        <p>It got too loud, so there is no gift this time.</p>
        <p class="qdr-card__score"><strong>${formatClock(calm)}</strong> calm, out of ${formatClock(goal)}</p>
        <div class="qdr-stack">
            <button type="button" class="qdr-btn qdr-btn--gold qdr-btn--big" data-qd="again">${icon('rotate-left')}<span>Try again</span></button>
            <button type="button" class="qdr-btn" data-qd="close"><span>${wayOut(from)}</span></button>
        </div>
    </div>`;
}

/** First names for the hero roll (a last-name initial when two heroes share a first name). */
export function heroLabels(heroes) {
    const counts = new Map();
    heroes.forEach((h) => counts.set(h.first, (counts.get(h.first) || 0) + 1));
    return heroes.map((h) => {
        if (counts.get(h.first) < 2) return { id: h.id, label: h.first };
        const last = String(h.name || '').trim().split(/\s+/).slice(1).join(' ');
        return { id: h.id, label: last ? `${h.first} ${last.charAt(0)}.` : h.first };
    });
}

/** Seconds between two names lighting up: the whole roll takes 1.4 s at most. */
export const rollStep = (n) => Math.min(0.09, 1.4 / Math.max(1, n));

function rollHtml(gift, heroes) {
    if (!heroes.length) return '';
    const mark = gift.hoard.key === 'gold' ? GOLD_COIN_HTML : gift.hoard.key === 'stars' ? icon('star') : '';
    const step = rollStep(heroes.length);
    return `<ul class="qdr-roll${heroes.length > 16 ? ' qdr-roll--many' : ''}" aria-label="Heroes who were here">${heroLabels(heroes).map((h, i) => `<li style="--i:${(i * step).toFixed(3)}s">${esc(h.label)}${mark}</li>`).join('')}</ul>`;
}

export function giftStatusHtml(gift, result, heroCount) {
    const none = gift.hoard.key === 'none';
    const say = (cls, i, text) => `<span class="qdr-status ${cls}">${icon(i)} ${text}</span>`;
    if (!result) return say('is-pending', 'feather-pointed', 'Saving…');
    const paid = result.paid || result.alreadyPaid;
    if (!paid && result.stale) return say('is-bad', 'box-archive', 'The app was updated during the quiet time. The gift is kept safe: refresh and it is saved.');
    if (!paid && none) return say('is-bad', 'triangle-exclamation', 'Not saved yet. It is kept safe and saved the next time the app opens, or try again now.');
    if (none) return say('is-ok', 'circle-check', 'Saved in the class log');
    if (!paid) {
        const some = result.heroes > 0 ? ` ${result.heroes} of ${heroCount} heroes have theirs.` : '';
        return say('is-bad', 'triangle-exclamation', `Not everything could be saved yet.${some} The rest is kept safe and saved the next time the app opens, or try again now.`);
    }
    if (gift.hoard.key === 'quest') return say('is-ok', 'circle-check', 'Added to this month’s Team Quest');
    return say('is-ok', 'circle-check', `Given to ${plural(result.heroes || heroCount, 'hero', 'heroes')}`);
}

export function giftActionsHtml(result, from) {
    const failed = result && !(result.paid || result.alreadyPaid);
    if (failed && result.stale) return `<button type="button" class="qdr-btn qdr-btn--gold" data-qd="refresh-pay">${icon('rotate')}<span>Refresh and save</span></button>`;
    return `${failed ? `<button type="button" class="qdr-btn qdr-btn--gold" data-qd="retry-pay">${icon('rotate')}<span>Try again</span></button>` : ''}
        <button type="button" class="qdr-btn${failed ? '' : ' qdr-btn--gold'}" data-qd="close"><span>${wayOut(from)}</span></button>`;
}

export function giftHtml({ gift, minutes, early, heroes, from, result = null }) {
    const { key, amount } = gift.hoard;
    const title = hoardGiftByKey(key).key === 'none' ? esc(gift.treat) : prizeLabel(key, amount);
    const who = { gold: 'for every hero here', stars: 'for every hero here', quest: 'for the whole class', none: 'from your teacher' }[key];
    return `
    <div class="qdr-card qdr-card--gift">
        <span class="qdr-prizeart" aria-hidden="true">${giftIcon(key)}</span>
        <h3>The dragon leaves a gift!</h3>
        <p class="qdr-card__prize${key === 'none' ? ' is-long' : ''}"><strong>${title}</strong><span>${who}</span></p>
        <p>${plural(minutes, 'calm minute')}. ${early ? 'Well done!' : 'It never woke.'}</p>
        ${rollHtml(gift, heroes)}
        ${gift.treat && key !== 'none' ? `<p class="qdr-card__treat"><span class="qdr-pick__art">${giftIcon('none')}</span><span>and <b>${esc(gift.treat)}</b></span></p>` : ''}
        <p class="qdr-card__status" data-qd-status aria-live="polite">${giftStatusHtml(gift, result, heroes.length)}</p>
        <div class="qdr-row" data-qd-gift-actions>${giftActionsHtml(result, from)}</div>
    </div>`;
}

/** The last ten calm seconds: ten gems around a great golden number. */
export function finaleHtml({ seconds, radius, length }) {
    const gems = Array.from({ length: seconds }, (_, i) => `<i style="--i:${i}"><b></b></i>`).join('');
    return `
    <div class="qdr-finale" data-qd-finale aria-hidden="true">
        <div class="qdr-finale__shade"></div>
        <div class="qdr-finale__stage">
            <div class="qdr-finale__dial">
                <span class="qdr-finale__halo"></span>
                <svg viewBox="0 0 200 200"><circle class="qdr-finale__track" cx="100" cy="100" r="${radius}"/><circle class="qdr-finale__fill" data-qd-finale-fill cx="100" cy="100" r="${radius}" style="stroke-dasharray:${length.toFixed(1)};stroke-dashoffset:0"/></svg>
                <div class="qdr-finale__gems" data-qd-finale-gems>${gems}</div>
                <span class="qdr-finale__wave" data-qd-finale-wave></span>
                <div class="qdr-finale__num" data-qd-finale-num></div>
            </div>
            <p class="qdr-finale__line" data-qd-finale-line>Not a sound…</p>
        </div>
        <span class="qdr-finale__flash"></span>
    </div>`;
}
