// ui/modals/leagueSheet.js
// Moves the Quest League picker. It is no window on top of the page: a rail grows out of the league
// button, and a painted sheet comes down from it, out of the race header itself. Picking a league sends
// its sign up into that button while the sheet goes home and, on Team Quest, the old map is already
// rolling itself up; the board changes league once the sheet has gone (a redraw would freeze its motion).
// On phones and tablets the sheet comes up from the bottom edge. Transform and opacity only.
// Markup: leaguePickerView.mjs + templates/modals/base.js. Styles: styles/league_controls.css.
import * as state from '../../state.js';
import { QUEST_LEAGUE_DEFINITIONS } from '../../constants.js';
import { quietly } from '../../utils/runtimeMetrics.js';
import { villagePicture } from '../../features/homeVillage.mjs';
import { villageSrc } from '../../features/homeVillageArt.js';
import { leaguePickerFollowHtml, renderLeaguePickerHtml } from './leaguePickerView.mjs';

const OPEN_MS = 640;
const CLOSE_MS = 300;
const FLY_MS = 480;
// Where the app itself changes to its phone layout: the race header is too narrow there for seven banners.
const PHONE = 1024;

const modal = () => document.getElementById('league-picker-modal');
const part = (name) => modal().querySelector(`.lp-${name}`);
const list = () => document.getElementById('league-picker-list');
const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const onPhone = () => window.innerWidth < PHONE;

let isOpen = false;
let running = [];
/** The league change, kept back until everything has come to rest. */
let waiting = null;
let opener = null;
let wired = false;

function settle() {
    const change = waiting;
    waiting = null;
    change?.();
}

function play(node, frames, options) {
    const motion = node.animate(frames, { fill: 'both', ...options });
    running.push(motion);
    return motion;
}
function rest() {
    running.forEach((motion) => motion.cancel());
    running = [];
}
/** Resolves when it ends, is cancelled, or the browser forgets it (a hidden window). */
const ended = (motion, ms) => Promise.race([motion.finished.catch(() => {}), new Promise((done) => setTimeout(done, ms + 400))]);

/** The first picture of a new screen is the slow one: the motion waits, held at its start, until it has been drawn. */
function afterDrawing(go) {
    let gone = false;
    const once = () => { if (!gone) { gone = true; go(); } };
    requestAnimationFrame(() => requestAnimationFrame(once));
    setTimeout(once, 260);
}

/** The map's painter works in the background on a first visit; it rests while the sheet is out. */
function easeMapPainter(on) {
    if (document.getElementById('class-leaderboard-tab')?.classList.contains('hidden')) return;
    import('../../features/questWorld/worldPainter.js').then((painter) => painter.easePainter(on)).catch(quietly('ui/modals/leagueSheet.js painter'));
}

// ── What it shows ──

function paint() {
    const classes = state.get('allSchoolClasses') || [];
    const own = state.get('allTeachersClasses') || [];
    const classId = state.get('globalSelectedClassId');
    list().innerHTML = renderLeaguePickerHtml({
        definitions: QUEST_LEAGUE_DEFINITIONS,
        currentLeague: state.getLeaderboardEffectiveLeague(),
        classes,
        mine: new Set(own.map((c) => c.id))
    });
    part('head__follow').innerHTML = leaguePickerFollowHtml({
        activeClass: classId ? classes.find((c) => c.id === classId) || own.find((c) => c.id === classId) : null,
        peeking: Boolean(state.get('leaderboardLeagueOverride'))
    });
}

/** The village of this month, hour and weather, as Home shows it. */
function hangLand() {
    const sky = document.documentElement.dataset;
    const name = villagePicture(new Date().getMonth(), sky.wxLight || 'day', sky.wxTone || 'fair');
    modal().dataset.light = name.split('-')[1];
    const picture = part('land');
    const src = villageSrc('wide', name);
    if (picture.getAttribute('src') === src) return;
    picture.classList.remove('is-ready');
    picture.src = src;
    picture.decode().then(() => picture.classList.add('is-ready')).catch(() => {});
}

// ── Where it hangs ──

/** From the race header if it can be seen, or from the app's header; never lower than the sheet has room for. */
function place() {
    const root = modal();
    const board = document.querySelector('.app-tab:not(.hidden) .qh');
    const at = board?.getBoundingClientRect();
    const roof = document.getElementById('award-header-atmosphere')?.getBoundingClientRect().bottom || 0;
    root.dataset.theme = board?.classList.contains('qh--crown') ? 'crown' : 'road';
    root.classList.toggle('is-phone', onPhone());
    const win = part('window');
    win.style.cssText = '';
    if (onPhone()) return;
    const width = Math.min((at?.width || 1100) - 40, window.innerWidth - 32);
    const left = at ? at.left + (at.width - width) / 2 : (window.innerWidth - width) / 2;
    // The window is wider than the sheet by the room its shadow needs.
    const room = parseFloat(getComputedStyle(win).paddingLeft);
    win.style.width = `${width + 2 * room}px`;
    win.style.left = `${left - room}px`;
    const lowest = window.innerHeight - part('sheet').offsetHeight - 16;
    const top = Math.max(8, roof - 4, Math.min((at?.bottom || 0) - 6, lowest));
    win.style.top = `${top}px`;
    part('veil').style.setProperty('--lp-from', `${top}px`);
    win.style.setProperty('--lp-max', `${window.innerHeight - top - 12}px`);
    const rail = part('rail');
    rail.style.cssText = `left:${left - 14}px;top:${top - 6}px;width:${width + 28}px`;
    const button = opener?.getBoundingClientRect();
    if (button?.width) rail.style.transformOrigin = `${button.left + button.width / 2 - left + 14}px 50%`;
}

// ── Motion ──

const away = () => (onPhone() ? 'translateY(104%)' : 'translateY(-104%)');

function arrive() {
    const root = modal();
    if (reduced()) {
        play(root, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 }).finished.then(rest).catch(() => {});
        return;
    }
    root.classList.add('is-arriving');
    play(part('veil'), [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    if (!onPhone()) play(part('rail'), [{ transform: 'scaleX(.04)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
    // Past its place by a finger's breadth, then home: the sheet has spare cloth above the rail for that.
    play(part('sheet'), [
        { transform: away(), easing: 'cubic-bezier(.2,.75,.3,1)' },
        { transform: `translateY(${onPhone() ? -6 : 9}px)`, offset: 0.68, easing: 'ease-in-out' },
        { transform: 'none' }
    ], { duration: OPEN_MS, delay: onPhone() ? 0 : 90 }).finished.then(() => {
        rest();
        setTimeout(() => { if (isOpen) root.classList.remove('is-arriving'); }, 700);
    }).catch(() => {});
    const held = [...running];
    held.forEach((motion) => motion.pause());
    root.classList.add('is-held');
    afterDrawing(() => {
        root.classList.remove('is-held');
        // Closed again meanwhile: those motions are gone, and playing them would bring the sheet back.
        if (isOpen) held.forEach((motion) => { if (running.includes(motion)) motion.play(); });
    });
}

function leave() {
    if (reduced()) return play(modal(), [{ opacity: 1 }, { opacity: 0 }], { duration: 130 });
    const sheet = part('sheet');
    // A press while it is still on its way takes it up from where it is.
    const from = getComputedStyle(sheet).transform;
    rest();
    play(part('veil'), [{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE_MS, easing: 'ease-in-out' });
    if (!onPhone()) play(part('rail'), [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: 'scaleX(.04)', opacity: 0 }], { duration: 240, delay: CLOSE_MS - 90, easing: 'cubic-bezier(.5,0,.75,0)' });
    return play(sheet, [{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: away() }], { duration: CLOSE_MS, easing: 'cubic-bezier(.45,0,.8,.4)' });
}

/** The league's sign leaves its medal and lands in the header's league button. */
async function flySign(banner) {
    const sign = banner.querySelector('.league-sign');
    const goal = opener?.querySelector('[data-qh-league]');
    const to = goal?.getBoundingClientRect();
    const roof = document.getElementById('award-header-atmosphere')?.getBoundingClientRect().bottom || 0;
    if (!sign || !to?.width || to.top < roof - 12 || to.top > window.innerHeight) return;
    const from = sign.getBoundingClientRect();
    const flyer = sign.cloneNode();
    flyer.className = 'lp-flyer';
    flyer.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    document.body.append(flyer);
    sign.style.opacity = '0';
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    const end = (to.width * 0.8) / from.width;
    const frames = Array.from({ length: 21 }, (_, i) => {
        const t = i / 20;
        const e = t * t * (3 - 2 * t);
        const size = 1 + (end - 1) * e + 0.4 * Math.sin(Math.PI * t) * (1 - t);
        return { transform: `translate(${(dx * e).toFixed(1)}px, ${(dy * e - Math.sin(Math.PI * t) * 30).toFixed(1)}px) scale(${size.toFixed(3)}) rotate(${(Math.sin(Math.PI * t) * -12).toFixed(1)}deg)` };
    });
    await ended(flyer.animate(frames, { duration: FLY_MS, fill: 'both' }), FLY_MS);
    // The button takes the new sign in the next moment; until then the flown one stands in its place.
    setTimeout(() => flyer.remove(), 90);
    opener.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
}

// ── Open, close, choose ──

/** Its picture, fetched and unpacked while the app is idle, so the first press shows the village at once. */
export function warmLeagueSheet() {
    if (modal() && !onPhone()) hangLand();
}

export function openLeagueSheet() {
    if (isOpen || !modal()) return;
    settle();
    wire();
    rest();
    opener = document.querySelector('.app-tab:not(.hidden) .qh__pick');
    const root = modal();
    root.classList.remove('is-leaving', 'is-arriving');
    // The list outlives each opening, and with it the lock of the last choice.
    list().classList.remove('is-selecting');
    paint();
    hangLand();
    root.classList.remove('hidden');
    place();
    isOpen = true;
    easeMapPainter(true);
    opener?.setAttribute('aria-expanded', 'true');
    arrive();
    list().scrollTop = 0;
    (list().querySelector('.is-current') || list().querySelector('.league-select-btn'))?.focus({ preventScroll: true });
}

/** `after`: something still on its way (the sign); the board is left alone until it has landed too. */
export function closeLeagueSheet({ after = null } = {}) {
    if (!isOpen) return Promise.resolve();
    isOpen = false;
    const root = modal();
    root.classList.remove('is-arriving');
    root.classList.add('is-leaving');
    opener?.setAttribute('aria-expanded', 'false');
    if (root.contains(document.activeElement)) opener?.focus({ preventScroll: true });
    return ended(leave(), CLOSE_MS).then(() => after).then(() => {
        if (isOpen) return;
        root.classList.add('hidden');
        root.classList.remove('is-leaving');
        rest();
        easeMapPainter(false);
        settle();
    });
}

function choose(league, banner = null) {
    if (!isOpen || list().classList.contains('is-selecting')) return;
    const before = state.getLeaderboardEffectiveLeague();
    list().classList.add('is-selecting');
    banner?.classList.add('is-selected');
    if (league === before) { closeLeagueSheet(); return; }
    waiting = () => state.setLeaderboardLeagueOverride(league);
    // Going back to the class in the header: the map only rolls up if that really is another league.
    if (!document.getElementById('class-leaderboard-tab')?.classList.contains('hidden') && (league || state.get('globalSelectedClassId'))) {
        import('../../features/worldMap.js').then((map) => map.rollUpLivingQuestMap()).catch(quietly('ui/modals/leagueSheet.js map'));
    }
    closeLeagueSheet({ after: banner && !reduced() ? flySign(banner) : null });
}

function onKey(event) {
    if (!isOpen) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeLeagueSheet();
        return;
    }
    const root = modal();
    if (event.key === 'Tab') {
        const stops = [...root.querySelectorAll('button')];
        const edge = event.shiftKey ? stops[0] : stops.at(-1);
        if (document.activeElement === edge || !root.contains(document.activeElement)) {
            event.preventDefault();
            (event.shiftKey ? stops.at(-1) : stops[0]).focus();
        }
        return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    const banners = [...root.querySelectorAll('.league-select-btn')];
    const at = banners.indexOf(document.activeElement);
    event.preventDefault();
    event.stopPropagation();
    banners[at < 0 ? 0 : (at + step + banners.length) % banners.length].focus();
}

function wire() {
    if (wired) return;
    wired = true;
    modal().addEventListener('click', (event) => {
        if (event.target.closest('.lp-veil')) { closeLeagueSheet(); return; }
        const banner = event.target.closest('.league-select-btn');
        if (banner) choose(banner.dataset.league, banner);
        else if (event.target.closest('.league-match-active-btn')) choose(null);
    });
    // Capture: the sheet answers its keys before the app's own shortcuts hear them.
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', () => { if (isOpen) { rest(); modal().classList.remove('is-arriving'); place(); } });
}
