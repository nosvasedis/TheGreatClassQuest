// ui/herald.js
// ─── Lumi's ribbons: the app's notifications ─────────────────────────────────
// Every message in the app is one of these. Lumi, the guiding star, leaves her flight over the title (or the
// star she rests in) and unrolls a silk ribbon in the empty sky of the header, between the title and the
// controls, so the page below stays free. A gold thread along its hem burns down like a fuse; then she rolls
// it up and goes back to what she was doing. Her comings and goings: ui/lumiErrand.js.
// One ribbon is on show, the newest; up to two more wait behind it as folds, and fan out when the pointer,
// the keyboard or a tap on the count asks for them. A waiting ribbon keeps its time.
// Places, reading times and the queue: ui/heraldCore.mjs. Her faces: ui/heraldLumi.mjs.
// Look: styles/notifications.css. showToast and friends (ui/effects.js) are thin wrappers around notify().

import { heraldOverflow, heraldPlace, heraldReadingTime, heraldWasRead, isLongHerald } from './heraldCore.mjs';
import { HERALD_CLOSE, HERALD_SIGNS, LUMI_FACES } from './heraldLumi.mjs';
import { drag, goHome, hop, settle, visit } from './lumiErrand.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { getFamilyLang } from '../utils/familyLang.js';

const TONES = {
    success: { face: 'smile', title: 'Done', el: 'Έτοιμο' },
    error: { face: 'sorry', title: 'Oops', el: 'Ωχ' },
    warning: { face: 'alert', title: 'Heads up', el: 'Προσοχή' },
    info: { face: 'tell', title: 'Good to know', el: 'Να ξέρετε' },
    praise: { face: 'cheer', title: 'Well done', el: 'Μπράβο' },
    undo: { face: 'wink', title: 'Saved', el: 'Αποθηκεύτηκε' }
};
const EXIT_MS = 380;
const ROLL_UP_MS = 200;
const AGAIN_MS = 220;
const FAN_GAP = 10;
const LOOK_MS = 1000;
const SWIPE_PX = 46;

/** Open ribbons, oldest first; the last one is on show. */
let cards = [];
let fanned = false;
let fanTimer = 0;
let lookTimer = 0;
let place = null;
let weak = null;

const host = () => document.getElementById('toast-container');
const calmMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isWeak = () => { weak ??= detectLowPowerTier(); return weak || document.body.classList.contains('gcq-lite'); };
const front = () => cards[cards.length - 1] || null;
let joinTimer = 0;

function toneOf(type) {
    if (type === 'warn') return 'warning';
    return TONES[type] ? type : 'info';
}

/** Families read their own language; teachers and the Office read English. */
function defaultTitle(tone) {
    const family = document.getElementById('parent-screen');
    const inGreek = family && !family.classList.contains('hidden') && getFamilyLang() !== 'en';
    return inGreek ? TONES[tone].el : TONES[tone].title;
}

// ─── Finding the place ───────────────────────────────────────────────────────

const seen = (el) => {
    const box = el?.getBoundingClientRect();
    return box && box.width > 1 && box.height > 1 ? box : null;
};

/** The topmost thing at a point that is not a notification, nor the clouds of a page change passing by. */
function topmostAt(x, y, root) {
    return (document.elementsFromPoint?.(x, y) || []).find((el) => !root.contains(el) && !el.closest('.tab-cloud')) || null;
}

function headerOnShow(root) {
    const el = [...document.querySelectorAll('.gcq-sky-header, .m-header, .fp-header')].find(seen);
    const box = seen(el);
    if (!box || box.bottom < 40) return null;
    const title = seen(el.querySelector('h1'));
    const spots = [title && [title.left + title.width / 2, title.top + title.height / 2], [box.left + box.width * 0.97, box.top + box.height / 2]];
    if (!spots.some((p) => p && el.contains(topmostAt(p[0], p[1], root)))) return null;
    const tools = seen(el.querySelector('.gcq-header-controls'));
    return { el, top: box.top, bottom: box.bottom, left: title?.right ?? box.left, right: tools?.left ?? box.right };
}

/** Nothing but the back of a window (or nothing at all) where the ribbon would hang at the top. */
function topIsFree(root) {
    const { innerWidth: w, innerHeight: h } = window;
    const reach = Math.min(230, w / 2 - 20);
    return [-reach, -reach / 2, 0, reach / 2, reach].every((dx) => [28, 72].every((y) => {
        const el = topmostAt(w / 2 + dx, y, root);
        if (!el || el === document.body || el === document.documentElement) return true;
        const box = el.getBoundingClientRect();
        return box.width >= w * 0.9 && box.height >= h * 0.9;
    }));
}

/** A long saying under the title steps back while a ribbon hangs over it. */
function quoteMakesWay(header) {
    const quote = header?.el.querySelector('.gcq-quote');
    const box = place?.spot === 'sky' && seen(quote);
    document.querySelectorAll('.gcq-quote.is-making-way').forEach((el) => { if (el !== quote || !box) el.classList.remove('is-making-way'); });
    if (box) quote.classList.toggle('is-making-way', box.right > place.x + 24);
}

function findPlace(root) {
    const header = headerOnShow(root);
    const next = heraldPlace({
        width: window.innerWidth,
        phone: document.body.classList.contains('gcq-mobile') || window.innerWidth < 640,
        header,
        free: header ? true : topIsFree(root)
    });
    const moved = place && place.spot !== next.spot;
    place = next;
    root.dataset.spot = next.spot;
    root.style.setProperty('--hx', `${next.x}px`);
    root.style.setProperty('--hy', `${next.y}px`);
    root.style.setProperty('--hw', `${next.width}px`);
    quoteMakesWay(header);
    return moved;
}

function lookAgain() {
    const root = host();
    if (!root || !cards.length) return;
    if (findPlace(root) && !calmMotion()) front()?.el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    arrange();
}

function watchPlace(on) {
    if (on && !lookTimer) {
        lookTimer = setInterval(lookAgain, LOOK_MS);
        window.addEventListener('resize', lookAgain);
    } else if (!on && lookTimer) {
        clearInterval(lookTimer);
        lookTimer = 0;
        window.removeEventListener('resize', lookAgain);
        place = null;
        quoteMakesWay(null);
    }
}

// ─── The pile ────────────────────────────────────────────────────────────────

function foldsOf(root) {
    let folds = root.querySelector('.herald-folds');
    if (!folds) {
        folds = document.createElement('div');
        folds.className = 'herald-folds';
        folds.innerHTML = '<i></i><i></i><button type="button" class="herald-more"></button>';
        folds.querySelector('button').addEventListener('click', () => setFan(!fanned));
        root.appendChild(folds);
    }
    return folds;
}

/** Puts every ribbon where it belongs, and lets only the one on show spend its time. */
function arrange() {
    const root = host();
    if (!root) return;
    if (cards.length < 2) fanned = false;
    const up = place?.spot === 'corner' ? -1 : 1;
    const top = front();
    let y = 0;
    [...cards].reverse().forEach((card, i) => {
        const behind = i > 0 && !fanned;
        card.el.classList.toggle('is-behind', behind);
        card.el.inert = behind;
        card.el.style.setProperty('--y', `${behind ? 0 : y * up}px`);
        card.el.style.zIndex = String(20 - i);
        if (!behind) y += card.el.offsetHeight + FAN_GAP;
    });
    const waiting = Math.max(0, cards.length - 1);
    const folds = foldsOf(root);
    folds.hidden = !waiting || top.wait; // nothing hangs behind a ribbon that is not open yet
    if (waiting) {
        folds.style.setProperty('--fold', `${(fanned ? y - FAN_GAP : top.el.offsetHeight) * up}px`);
        folds.classList.toggle('is-fanned', fanned);
        folds.querySelectorAll('i').forEach((fold, i) => {
            const card = cards[cards.length - 2 - i];
            fold.className = card ? card.el.className.replace(/\b(?:herald|is-[\w-]+|herald--(?:long|sticky))(?=\s|$)/g, '').trim() : 'is-none';
        });
        const more = folds.querySelector('.herald-more');
        more.textContent = fanned ? 'Fold' : `+${waiting}`;
        more.setAttribute('aria-label', fanned ? 'Fold the messages' : `${waiting} more ${waiting === 1 ? 'message' : 'messages'}`);
        more.setAttribute('aria-expanded', String(fanned));
    }
    cards.forEach((card) => card.el.classList.toggle('is-hers', card === top && card.hers));
    settle();
    const rest = fanned || root.matches(':hover') || root.contains(document.activeElement);
    cards.forEach((card) => (card === top && !rest && !card.busy && !card.wait ? run(card) : hold(card)));
    watchPlace(cards.length > 0);
}

/**
 * Lumi comes to the ribbon now on show, and it opens when she is there; its time starts then.
 * While the loading screen still has her it opens without her, and she joins as soon as she is home.
 */
function present(card, { after = 0, unroll = true } = {}) {
    const root = host();
    clearTimeout(joinTimer);
    const lead = visit(root, card.el.querySelector('.herald__seat'), {
        face: card.face, tone: card.tone, perched: card.own, below: place?.spot === 'corner', lite: isWeak(), after
    });
    card.hers = lead !== null;
    if (lead === null) joinTimer = setTimeout(() => { if (card === front()) present(card, { unroll: false }); }, AGAIN_MS);
    if (unroll) {
        const opens = Math.max(0, (lead ?? 0) - 90);
        card.el.style.setProperty('--lead', `${opens}ms`);
        play(card, opens + 1300);
        clearTimeout(card.waiting);
        card.wait = true;
        card.waiting = setTimeout(() => { card.wait = false; if (!card.gone) arrange(); }, opens + 260);
    }
    arrange();
}

function setFan(open) {
    clearTimeout(fanTimer);
    if (open === fanned) return;
    fanned = open && cards.length > 1;
    arrange();
}

function run(card) {
    card.el.classList.remove('is-paused');
    if (!card.left || card.timer) return;
    card.since = Date.now();
    card.timer = setTimeout(() => dismiss(card), card.left);
}

function hold(card) {
    card.el.classList.add('is-paused');
    if (!card.timer) return;
    clearTimeout(card.timer);
    card.timer = 0;
    const spent = Date.now() - card.since;
    card.shown += spent;
    card.left = Math.max(1200, card.left - spent);
}

function dismiss(card, reason = 'closed') {
    if (!card || card.gone) return;
    card.gone = true;
    clearTimeout(card.timer);
    clearTimeout(card.waiting);
    const wasFront = card === front();
    const hadFocus = card.el.contains(document.activeElement);
    cards = cards.filter((other) => other !== card);
    card.el.dataset.state = 'leaving';
    try { card.onDismiss?.(reason); } catch (error) { console.warn('Notification dismiss hook failed:', error); }
    if (hadFocus) document.activeElement?.blur?.();
    card.el.classList.remove('is-arriving');
    card.el.classList.add(wasFront || fanned ? 'is-leaving' : 'is-dropped');
    setTimeout(() => card.el.remove(), EXIT_MS);
    const next = front();
    arrange();
    if (!next) goHome();
    else if (wasFront && reason !== 'covered') present(next, { after: ROLL_UP_MS, unroll: !fanned });
}

/** Runs one entrance; the class goes when it is over, so fanning the pile never plays it twice. */
function play(card, lasts) {
    card.el.classList.remove('is-arriving');
    void card.el.offsetWidth;
    card.el.classList.add('is-arriving');
    clearTimeout(card.playing);
    card.playing = setTimeout(() => card.el.classList.remove('is-arriving'), lasts);
}

function bindHost(root) {
    if (root.__heralds) return;
    root.__heralds = true;
    // The pointer or the keyboard on a ribbon stops its time and shows the ones behind it.
    root.addEventListener('pointerover', (event) => { if (event.pointerType === 'mouse') { setFan(true); arrange(); } });
    const letGo = () => {
        clearTimeout(fanTimer);
        fanTimer = setTimeout(() => {
            if (root.matches(':hover') || root.contains(document.activeElement)) return;
            fanned = false;
            arrange();
        }, 260);
    };
    root.addEventListener('pointerleave', letGo);
    root.addEventListener('pointerout', letGo);
    root.addEventListener('focusin', (event) => { if (event.target.matches(':focus-visible')) setFan(true); arrange(); });
    root.addEventListener('focusout', letGo);
    root.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        const card = cards.find((c) => c.el.contains(event.target));
        if (!card || card.busy) return;
        event.stopPropagation();
        dismiss(card, 'closed');
    });
}

/** On a touch screen a ribbon is flicked away, up or to a side. */
function bindSwipe(card) {
    const { el } = card;
    let start = null;
    el.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' || card.busy) return;
        start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });
    el.addEventListener('pointermove', (event) => {
        if (!start || event.pointerId !== start.id) return;
        const dx = event.clientX - start.x;
        const dy = Math.min(0, event.clientY - start.y);
        if (Math.hypot(dx, dy) < 6) return;
        el.classList.add('is-dragged');
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        if (card === front()) drag(dx, dy);
        el.style.opacity = String(Math.max(0.25, 1 - Math.hypot(dx, dy) / 220));
    });
    const end = (event) => {
        if (!start || event.pointerId !== start.id) return;
        const far = event.type === 'pointerup' && Math.hypot(event.clientX - start.x, Math.min(0, event.clientY - start.y)) > SWIPE_PX;
        const from = start;
        start = null;
        el.classList.remove('is-dragged');
        if (card === front()) drag(far ? event.clientX - from.x : 0, far ? Math.min(0, event.clientY - from.y) : 0, far);
        if (far) { dismiss(card, 'closed'); return; }
        el.style.transform = '';
        el.style.opacity = '';
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
}

// ─── One ribbon ──────────────────────────────────────────────────────────────

const buttonInner = (a) => `${a.icon ? `<i class="fas ${a.icon}" aria-hidden="true"></i>` : ''}<span>${a.label}</span>`;

function ribbonHtml({ tone, title, icon, message, action, choices, closeLabel, duration }) {
    // On the pearl: the news's own picture, or its sign for the ribbons Lumi is not sitting on.
    const emblem = `<span class="herald__pearl${icon ? '' : ' herald__pearl--sign'}"><span class="herald__gem-core">${icon || HERALD_SIGNS[tone]}</span></span><span class="herald__seat"></span>`;
    return `
        <span class="herald__shade" aria-hidden="true"></span>
        <span class="herald__tail herald__tail--l" aria-hidden="true"></span><span class="herald__tail herald__tail--r" aria-hidden="true"></span>
        <div class="herald__silk">
            <div class="herald__body">
                <span class="herald__kicker">${title}</span>
                <span class="herald__message">${message}</span>
                ${choices.length ? `<span class="herald__actions">${choices.map((a, i) =>
                    `<button type="button" class="herald__action${a.className ? ` ${a.className}` : ''}" data-herald-choice="${i}">${buttonInner(a)}</button>`).join('')}</span>` : ''}
            </div>
            ${action ? `<button type="button" class="herald__action herald__action--one">${buttonInner(action)}</button>` : ''}
            <button type="button" class="herald__close" aria-label="${closeLabel}">${HERALD_CLOSE}</button>
            <span class="herald__hem" aria-hidden="true"></span>
            ${duration ? `<span class="herald__fuse" style="--burn:${duration}ms" aria-hidden="true"><i></i><b></b></span>` : ''}
            <span class="herald__roll" aria-hidden="true"></span>
        </div>
        <div class="herald__gem${icon ? ' herald__gem--own' : ''}" aria-hidden="true"><span class="herald__rays"></span>${emblem}</div>`;
}

const handle = (card) => ({ element: card.el, dismiss: (reason = 'code') => dismiss(card, reason) });

/**
 * Show a notification.
 * @param {object} options
 * @param {string} options.message        Message (HTML allowed; escape user text first).
 * @param {'success'|'error'|'warning'|'info'|'praise'|'undo'} [options.type]
 * @param {'smile'|'cheer'|'wow'|'love'|'sorry'|'alert'|'tell'|'wink'} [options.mood]
 *        How Lumi feels about it, when the type alone does not say (default: from the type).
 * @param {string} [options.title]        Short line above the message.
 * @param {string} [options.icon]         Emoji or icon HTML for the pearl (default: Lumi with a small sign).
 * @param {number} [options.duration]     Milliseconds before it leaves (0 = stays).
 * @param {string} [options.key]          Replaces any open notification with the same key.
 * @param {{label: string, icon?: string, busyLabel?: string, onClick: Function}} [options.action]
 * @param {Array<{label: string, icon?: string, busyLabel?: string, className?: string, onClick: Function}>} [options.actions]
 *        A row of choices under the message. An onClick that resolves to false keeps the notification open.
 * @param {boolean} [options.sticky]      Stays until a choice or the ×: no timer, never pushed out by newer ones.
 * @param {string} [options.className]    Extra class on the notification (its own silk or look).
 * @param {string} [options.closeLabel]   Screen-reader name of the × (default "Dismiss").
 * @param {Function} [options.onDismiss]  Called once when it leaves, with 'closed' (the ×), 'action', 'replaced' or 'code'.
 * @returns {{ dismiss: Function, element: HTMLElement } | null}
 */
export function notify(options = {}) {
    const root = host();
    if (!root) return null;
    bindHost(root);

    const tone = toneOf(options.type);
    const sticky = Boolean(options.sticky);
    const message = String(options.message ?? '');
    const duration = sticky || options.duration === 0 ? 0 : heraldReadingTime(message, options.duration ?? 3000, tone);
    const action = options.action || null;
    const choices = Array.isArray(options.actions) ? options.actions.filter(Boolean) : [];

    // The very same plain message again: Lumi gives a hop and the ribbon gets its full time back.
    const plain = !options.key && !action && !options.actions && !options.onDismiss && !sticky;
    const said = plain ? `${tone}|${options.title || ''}|${message}` : '';
    const twin = said && cards.find((card) => card.said === said);
    const last = front();
    if (twin) {
        hold(twin);
        twin.left = duration;
        twin.shown = 0;
        cards = [...cards.filter((card) => card !== twin), twin];
        if (last === twin) { hop(); arrange(); } else present(twin);
        return handle(twin);
    }

    // Newer words for a ribbon already on show: they change in Lumi's hands, without rolling it up and out again.
    const older = options.key ? cards.filter((card) => card.key === options.key) : [];
    const swap = Boolean(last && !last.wait && older.includes(last));
    // The one on show has been read: it makes room instead of coming back.
    if (last?.said && !last.sticky && !last.gone) {
        hold(last);
        if (heraldWasRead(last.shown, last.duration)) dismiss(last, 'covered');
    }

    const el = document.createElement('div');
    el.className = ['herald', `herald--${tone}`, action && isLongHerald(message) && 'herald--long', sticky && 'herald--sticky', options.className].filter(Boolean).join(' ');
    el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    if (options.key) el.dataset.key = options.key;
    el.innerHTML = ribbonHtml({
        tone, message, action, choices, duration,
        title: options.title || defaultTitle(tone),
        icon: options.icon || '',
        closeLabel: options.closeLabel || 'Dismiss'
    });
    const card = {
        el, tone, said, sticky, duration, key: options.key || '', left: duration, shown: 0, since: 0, timer: 0, busy: false, gone: false, wait: !swap, own: Boolean(options.icon), hers: false, face: LUMI_FACES.includes(options.mood) ? options.mood : TONES[tone].face,
        onDismiss: typeof options.onDismiss === 'function' ? options.onDismiss : null
    };

    el.querySelector('.herald__close').addEventListener('click', (event) => {
        event.stopPropagation();
        if (!card.busy) dismiss(card, 'closed');
    });

    // While an action works, every button waits (the × too), so a choice cannot be taken twice.
    const runAction = async (btn, a) => {
        if (card.busy || card.gone) return;
        const buttons = [...el.querySelectorAll('button')];
        const original = btn.innerHTML;
        card.busy = true;
        buttons.forEach((b) => { b.disabled = true; });
        btn.innerHTML = `<i class="fas fa-spinner fa-spin" aria-hidden="true"></i><span>${a.busyLabel || 'Working...'}</span>`;
        el.classList.add('is-busy');
        hold(card);
        const restore = () => {
            card.busy = false;
            buttons.forEach((b) => { b.disabled = false; });
            btn.innerHTML = original;
            el.classList.remove('is-busy');
            if (!card.gone) arrange();
        };
        try {
            const keepOpen = (await a.onClick?.()) === false;
            if (keepOpen) restore();
            else dismiss(card, 'action');
        } catch (error) {
            console.error('Notification action failed:', error);
            restore();
            notify({ type: 'error', message: error?.message || 'That did not work. Please try again.' });
        }
    };
    const one = el.querySelector('.herald__action--one');
    one?.addEventListener('click', (event) => { event.stopPropagation(); runAction(one, action); });
    el.querySelectorAll('[data-herald-choice]').forEach((btn) => btn.addEventListener('click', (event) => {
        event.stopPropagation();
        runAction(btn, choices[Number(btn.dataset.heraldChoice)]);
    }));
    bindSwipe(card);

    if (!cards.length) findPlace(root);
    root.classList.toggle('is-lite', isWeak());
    cards.push(card);
    root.appendChild(el);
    older.forEach((old) => dismiss(old, 'replaced'));
    heraldOverflow(cards).map((i) => cards[i]).forEach((old) => dismiss(old, 'replaced'));
    present(card, { unroll: !swap });
    return handle(card);
}
