// The card half of the app-wide tooltips (ui/questTips.js wakes it on the first hover; the Award Stars
// roll and star badges come through ui/awardRollTip.js). There is one tip on the page, a small piece
// of the Home screen: cream paper in a gold rim, a velvet ribbon with the name, and a jewel seal
// holding a drawn charm. The nearest ancestor that matches a rule below picks the seal and the velvet
// (shields in the Guild Hall, a flame at the Campfire…); dark places get night paper.
// Styles: styles/quest_tips.css.
import '../styles/quest_tips.css';
import { navIconSvg } from './navIcons.mjs';
import { charmSrc, draw, shade, glint } from '../features/homeCharms.mjs';

/** Class-name prefix (`hd-` matches hd-btn, hd-stage…). */
const pre = (...names) => names.map((n) => `[class^="${n}-"],[class*=" ${n}-"]`).join(',');

// Order matters only when one element matches several rules; the nearest ancestor always wins.
const LOOKS = [
    ['cloud', '#bottom-nav-bar'],
    ['market', '#shop-tab,#shop-purchase-modal,.mm-keeper-float,.mm-ledger'],
    ['satchel', `#trophy-room-modal,${pre('tr')}`],
    ['ember', `#hero-campfire-scene,[class*="campfire"],${pre('cf', 'eo')}`],
    ['dragon', pre('qd')],
    ['quiz', `${pre('qs', 'qow', 'qwk')},#quiz-week-trigger-btn`],
    ['arena', pre('hd', 'qr-sd', 'fw', 'fpk', 'tm', 'sfl', 'bp', 'special-quest')],
    ['raid', pre('rr', 'raid')],
    ['portal', pre('cp', 'ps')],
    ['ceremony', `#ceremony-screen,#grand-guild-ceremony-screen,${pre('cer', 'grd', 'gdn', 'sq')}`],
    ['projector', `#dynamic-wallpaper-screen,.wall-remote,${pre('qw', 'qr-face')}`],
    ['sky', `#award-stars-tab,${pre('aw')}`],
    ['greenhouse', '.gh-overlay,.hc-greenhouse-link'],
    ['guild', `#guilds-tab,#guild-heroes-modal,#sorting-quiz-modal,${pre('gsp', 'guild')}`],
    ['standings', `#student-leaderboard-tab :is([class^="qh-"],[class*=" qh-"]),#class-leaderboard-tab,#student-leaderboard-tab,#global-leaderboard-modal,#prodigy-modal,#teacher-boon-modal,${pre('hcs', 'hl', 'hoh', 'ph', 'tb', 'hb')}`],
    ['map', `#league-archive-modal,#league-picker-modal,${pre('la', 'mj', 'ro', 'tq', 'qh', 'lp')}`],
    ['scholar', `#scholars-scroll-tab,#scroll-test-desk,#student-analytics-modal,#trial-history-modal,#bulk-trial-modal,${pre('sf', 'ss', 'sdy', 'th', 'ag')}`],
    ['diary', `#adventure-log-tab,#logbook-modal,#hero-chronicle-modal,#note-modal,${pre('hc-entry', 'hc-read', 'hco', 'al', 'diary', 'qc-log')}`],
    ['calendar', `#calendar-tab,#day-planner-modal,#attendance-chronicle-modal,#edit-class-modal,${pre('qc-day', 'qc-lesson', 'qc-daynav', 'qc-ribbon', 'm-cal', 'ar', 'cc', 'wr')},.qc-dayname`],
    ['story', `#reward-ideas-tab,#story-input-modal,#story-reveal-modal,#storybook-viewer-modal,#story-archive-modal,${pre('sw')}`],
    ['passport', `#edit-student-modal,${pre('sp')}`],
    ['office', `#secretary-screen,${pre('office', 'secretary-shell')}`],
    ['family', `#parent-screen,${pre('fp')}`],
    ['classes', `${pre('mc', 'cw')}`],
    ['header', '.gcq-sky-header,.m-header-btn'],
    ['home', `#about-tab,${pre('hv', 'home', 'greeting', 'gs', 'weather', 'wx', 'schedule-card')}`],
];
const SELECTOR = LOOKS.map(([, s]) => s).join(',');
const LOOK_NAMES = new Set(LOOKS.map(([n]) => n).concat('quest'));
const lookCache = new WeakMap();

function lookFor(el) {
    if (lookCache.has(el)) return lookCache.get(el);
    let look = 'quest';
    const forced = el.closest('[data-gtip-look]')?.dataset.gtipLook;
    if (forced && LOOK_NAMES.has(forced)) look = forced;
    else {
        const host = el.closest(SELECTOR);
        if (host) look = LOOKS.find(([, s]) => host.matches(s))?.[0] || look;
    }
    lookCache.set(el, look);
    return look;
}

/** The charm in each place's seal (drawn in features/homeCharms.mjs). */
const SEALS = {
    quest: 'star', cloud: 'star', market: 'stall', satchel: 'chest', ember: 'flame', dragon: 'egg', quiz: 'question',
    arena: 'swords', raid: 'castle', portal: 'jewels', ceremony: 'crown', projector: 'bulb', sky: 'star',
    greenhouse: 'sprout', guild: 'shields', standings: 'medal', map: 'compass', scholar: 'scroll', diary: 'book',
    calendar: 'calendar', story: 'target', passport: 'helm', office: 'quill', family: 'heart', classes: 'faces',
    header: 'lantern', home: 'cottage'
};
const SPROUT = `${shade(32, 58, 16)}<path d="M29.500 58C30 46 30 38 31 28H35C34.500 38 35 47 35.500 58Z" fill="{emerald}"/><path d="M33 34C20 36 9 28 8 13C22 12 33 20 33 34Z" fill="{emerald}"/><path d="M33 40C33 26 43 17 57 18C57 32 47 41 33 40Z" fill="{emerald}"/>${glint(18, 20, 5, 2.4, 38, 0.55)}${glint(47, 25, 5, 2.2, -36, 0.55)}`;
let sproutSrc = '';
const FA_CHARMS = { 'fa-trophy': 'crown', 'fa-seedling': 'sprout' };

function charmImg(name) {
    if (name === 'sprout') sproutSrc ||= draw(SPROUT);
    const src = name === 'sprout' ? sproutSrc : name.startsWith('data:') ? name : charmSrc(name);
    return src ? `<img src="${src}" alt="" draggable="false">` : '';
}

/** The picture in the seal: what the element names, else its own drawn icon, else the place's charm. */
function sealFor(target, look) {
    const { gtipIcon: icon = '', gtipCharm: charm = '', gtipSignCharm: sign = '' } = target.dataset;
    if (sign) return charmImg(sign);
    const named = navIconSvg(icon) || charmImg(charm || FA_CHARMS[icon] || '')
        || (/^fa-[\w-]+$/.test(icon) ? `<i class="fas ${icon}"></i>` : '');
    if (named) return named;
    const own = target.querySelectorAll('img.hv-charm, .aw-charm, .gcq-pi');
    // (a moon over its cloud lends the moon; a whole card full of charms lends none)
    if (own.length === 1 || own.length === 2) {
        const copy = own[0].cloneNode(true);
        copy.removeAttribute('id');
        copy.removeAttribute('style');
        return copy.outerHTML;
    }
    return charmImg(SEALS[look] || 'star');
}

const KEY_HINT = /\s*\((Esc|Space|Enter|Tab|[←→↑↓]|[A-Z])\)\s*$/;

/** Splits "Unity Seal: +1 Crown when…" into a heading and a line, and "(Esc)" into a key chip. */
function parts(text) {
    let rest = text;
    let key = '';
    const k = rest.match(KEY_HINT);
    if (k) { key = k[1]; rest = rest.slice(0, k.index).trim(); }
    let head = '';
    let body = rest;
    const m = rest.match(/^(.{2,42}?)(?::\s| — | · )(.{3,})$/s);
    if (m && !/\d$/.test(m[1].trim()) && !/^\d/.test(m[2])) { head = m[1].trim(); body = m[2].trim(); }
    else if (m && rest.length > 48) { head = m[1].trim(); body = m[2].trim(); }
    if (head) body = body.charAt(0).toUpperCase() + body.slice(1);
    return { head, body, key };
}

/** The element's words: a title box ("Name: what it does") or data-tip-title + data-tip. */
function wordsOf({ gtip, gtipSign, tipTitle = '', tip = '' }) {
    // Something waits in this tab (ui/cloudSigns.js): that comes before the tab's own story.
    if (gtipSign) return parts(gtipSign);
    if (gtip) return parts(gtip);
    return tipTitle ? { head: tipTitle, body: tip, key: '' } : { head: '', body: tip, key: '' };
}

/** A guild, hero class or tool lends the ribbon its own colour; anything can name one in data-gtip-ink. */
function inkOf(target) {
    const el = target.closest('[data-gtip-ink],[style*="--g:"],[style*="--crm-guild"],[style*="--gc:"],[style*="--c:"]');
    if (el?.dataset.gtipInk) return el.dataset.gtipInk;
    const style = getComputedStyle(el || target);
    for (const name of el ? ['--g', '--crm-guild', '--gc', '--c'] : ['--tool-ink']) {
        const value = style.getPropertyValue(name).trim();
        if (value) return value;
    }
    return '';
}

const TAIL = '<svg class="qtip__tail" viewBox="0 0 36 19" aria-hidden="true"><path class="qtip__tail-rim" d="M0 0C9 0 12 6 15.500 14.500Q18 20 20.500 14.500C24 6 27 0 36 0Z"/><path class="qtip__tail-gilt" d="M1.500 0C10 0 13 6 16.200 13.200Q18 17.400 19.800 13.200C23 6 26 0 34.500 0Z"/><path class="qtip__tail-paper" d="M4 -1C12.500 0 14.500 5 17 10.600Q18 12.800 19 10.600C21.500 5 23.500 0 32 -1Z"/></svg>';

let tipEl = null;
let tipFor = null;
let lastBox = null;
let hiddenAt = 0;
let glide = null;
const GLIDE_WITHIN = 420;

const part = (name) => tipEl.querySelector(`.qtip__${name}`);

function ensureTip(host) {
    if (!tipEl) {
        tipEl = document.createElement('div');
        tipEl.id = 'gcq-quest-tip';
        tipEl.setAttribute('role', 'tooltip');
        tipEl.innerHTML = `<span class="qtip__pop">${TAIL}<span class="qtip__card"><b class="qtip__ribbon"><span class="qtip__head"></span></b>`
            + '<span class="qtip__copy"><span class="qtip__body"></span><span class="qtip__hint"></span><span class="qtip__note"></span></span>'
            + '<kbd class="qtip__key"></kbd><span class="qtip__rich"></span></span>'
            + '<span class="qtip__seal" aria-hidden="true"><span class="qtip__charm"></span><i class="qtip__spark"></i></span></span>';
    }
    // Modal <dialog>s and full-screen scenes sit in the top layer, so the tip has to live inside them.
    if (tipEl.parentNode !== host) host.appendChild(tipEl);
    return tipEl;
}

function hostFor(el) {
    let dialog = el.closest('dialog[open]');
    if (!dialog) {
        try { dialog = el.closest(':popover-open'); } catch { dialog = null; }
    }
    const full = document.fullscreenElement;
    if (dialog) return dialog;
    if (full && full.contains(el)) return full;
    return document.body;
}

function place(tip, target, look) {
    const r = target.getBoundingClientRect();
    const margin = 6;
    // A cloud with a sign on it (ui/cloudSigns.js): the tip opens above the sign.
    const sign = look === 'cloud' ? target.querySelector(':scope > .cloud-sign img') : null;
    const gap = (look === 'cloud' ? 9 : 3) + (sign ? Math.max(0, r.top - sign.getBoundingClientRect().top - 6) : 0);
    tip.classList.remove('is-below');
    tip.style.left = '0px';
    tip.style.top = '0px';
    // Inside a transformed dialog "fixed" is relative to the dialog: measure where 0,0 lands.
    const offset = tip.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const above = r.top - tip.offsetHeight - gap;
    // Header icons sit at the top of the screen: their tips hang below. With room on neither side, the
    // roomier one wins.
    const below = look === 'header' ? r.bottom + gap + tip.offsetHeight < vh - margin
        : above < margin && vh - r.bottom > r.top;
    tip.classList.toggle('is-below', below);
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const top = below ? Math.min(r.bottom + gap, vh - h - margin) : Math.max(above, margin);
    const middle = r.left + r.width / 2;
    const left = Math.max(Math.min(middle - w / 2, vw - w - margin), margin);
    tip.style.left = `${Math.round(left - offset.left)}px`;
    tip.style.top = `${Math.round(top - offset.top)}px`;
    tip.style.setProperty('--qtip-x', `${Math.round(Math.min(Math.max(middle - left, 34), w - 34))}px`);
    return { left, top, w, h, below };
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Shows the tip over `target`.
 * card: { look, ink, head, body, hint, note, key, seal (markup), rich (markup instead of words), cls }
 * still: redraw in place (its words changed), without the entrance.
 */
export function showTipCard(target, card, { still = false } = {}) {
    const { look = 'quest', ink = '', head = '', body = '', hint = '', note = '', key = '', seal = '', rich = '', cls = '' } = card;
    const near = lastBox && (tipFor || performance.now() - hiddenAt < GLIDE_WITHIN) ? lastBox : null;
    const tip = ensureTip(hostFor(target));
    glide?.cancel();
    glide = null;
    tip.className = `qtip qtip--${look}${cls ? ` ${cls}` : ''}`;
    const flags = { 'has-head': head && !rich, 'has-body': body || hint || note, 'has-key': key, 'has-note': note, 'has-hint': hint, 'is-rich': rich, 'is-long': `${head}${body}`.length > 90 };
    for (const [name, on] of Object.entries(flags)) tip.classList.toggle(name, !!on);
    part('head').textContent = head;
    part('body').textContent = body;
    part('hint').textContent = hint;
    part('note').textContent = note;
    part('key').textContent = key;
    part('rich').innerHTML = rich;
    part('charm').innerHTML = rich ? '' : seal || charmImg(SEALS[look] || 'star');
    if (ink) tip.style.setProperty('--qtip-ink', ink);
    else tip.style.removeProperty('--qtip-ink');
    tip.classList.toggle('has-ink', !!ink);

    if (tipFor && tipFor !== target) undescribe();
    tipFor = target;
    const said = target.getAttribute('aria-label');
    if (!target.hasAttribute('aria-describedby') && said !== target.dataset.gtip) target.setAttribute('aria-describedby', tip.id);

    const box = place(tip, target, look);
    const dx = near ? near.left + near.w / 2 - (box.left + box.w / 2) : 0;
    const dy = near ? near.top + near.h - (box.top + box.h) : 0;
    // From one icon to its neighbour the tip glides over instead of starting again.
    const slides = near && near.below === box.below && !still && Math.hypot(dx, dy) < 460 && !calm() && typeof tip.animate === 'function';
    lastBox = box;
    tip.classList.toggle('is-moved', !!slides || still);
    tip.classList.toggle('is-still', still);
    void tip.offsetWidth; // start the entrance again
    tip.classList.add('is-on');
    if (slides) glide = tip.animate([{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
}

export function showQuestTip(target) {
    const words = target ? wordsOf(target.dataset) : null;
    if (!words || !(words.head || words.body)) return;
    const look = lookFor(target);
    showTipCard(target, { ...words, look, ink: inkOf(target), note: target.dataset.gtipNote || '', seal: sealFor(target, look) });
}

/** The seal's picture for a target, for tips that bring their own words. */
export function tipSealHtml(target, look) {
    return sealFor(target, look);
}

function undescribe() {
    if (tipFor?.getAttribute('aria-describedby') === tipEl?.id) tipFor.removeAttribute('aria-describedby');
}

export function hideQuestTip() {
    if (!tipEl || !tipFor) return;
    tipEl.classList.remove('is-on');
    undescribe();
    tipFor = null;
    hiddenAt = performance.now();
}

/** The element the open tip belongs to, or null. */
export function questTipTarget() {
    return tipFor;
}
