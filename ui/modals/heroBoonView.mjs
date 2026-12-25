// Hero's Boon, the window's markup: the hero who needs a lift waits in a hot-air balloon, and a
// classmate's kindness makes it rise. The page keeps the class in two plain groups: who can give, and
// who can't give now, sorted by the reason. Pure strings, no app state (tests/hero-boon-view.test.mjs).
// Controller: ui/boonSponsorPicker.js. Styles: styles/hero_boon.css (.pb-*) on the frame of styles/boons.css (.tb-*).

import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';

const STATUS_ORDER = { free: 0, ready: 1, locked: 2, away: 3 };
const STAR = '<i class="fas fa-star" aria-hidden="true"></i>';

export const canGive = (o) => o.status === 'free' || o.status === 'ready';

/** Free boons first, then the fullest purse: the easiest givers stand in front. */
export function sortGivers(options = []) {
    return [...options].sort((a, b) => (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) || (b.gold - a.gold) || a.name.localeCompare(b.name));
}

/** 5.5 → "5½", 0.5 → "½" */
export function halfStars(value) {
    const n = Math.round((Number(value) || 0) * 2) / 2;
    const whole = Math.floor(n);
    return n > whole ? `${whole || ''}½` : String(whole);
}

const starsInWords = (n) => (n === 0.5 ? 'half a star' : `${halfStars(n)} ${n === 1 ? 'star' : 'stars'}`);

/** First names; two heroes who share one also get the first letter of their surname. */
export function shortNames(people = []) {
    const parts = people.map((p) => String(p.name || '').trim().split(/\s+/));
    const count = new Map();
    for (const [first] of parts) count.set(first, (count.get(first) || 0) + 1);
    return new Map(people.map((p, i) => {
        const [first, ...rest] = parts[i];
        const last = rest[rest.length - 1];
        return [p.id, count.get(first) > 1 && last ? `${first} ${last.charAt(0)}.` : first];
    }));
}

/** What the boon does to both heroes: the same sums as features/heroClasses.js#computePeerBoonSettlement. */
export function boonOutcome(option, { cost = 15, baseStars = 0.5, receiver = null } = {}) {
    const stars = baseStars + (option?.extraStars || 0);
    const before = Number(receiver?.monthlyStars) || 0;
    const back = option?.patronGoldBack || 0;
    const pays = option?.status === 'free' ? 0 : cost;
    return {
        stars,
        starsBefore: before,
        starsAfter: before + stars,
        pays,
        back,
        goldBefore: option?.gold ?? 0,
        goldAfter: Math.max(0, (option?.gold ?? 0) - pays + back),
    };
}

const faceHtml = (person, cls) => (person.avatar
    ? `<img src="${esc(person.avatar)}" alt="" class="${cls}" decoding="async">`
    : `<span${heroFaceAttr(person.id)} class="${cls} ${cls}--initial" aria-hidden="true">${esc(String(person.name || '?').trim().charAt(0).toUpperCase())}</span>`);

// ---------------------------------------------------------------- the stage

/** A golden afternoon: clouds, far hills, a river and the meadow the balloon leaves from. */
export function meadowSceneSvg() {
    const cloud = (x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}"><path d="M-66 20q-22-2-20-19t23-16q5-26 32-26 19 0 27 15 9-9 22-7 19 3 19 21 23-1 25 15t-20 17z" fill="url(#pb-cloud)"/></g>`;
    const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-3 0h6v18h-6z" fill="#7a4e33"/><circle cy="-12" r="18" fill="#3f8f5f"/><circle cx="-5" cy="-17" r="12" fill="#6cb872"/><circle cx="-7" cy="-21" r="6" fill="#a5d98a"/></g>`;
    const bloom = (x, y, fill) => `<circle cx="${x}" cy="${y}" r="3" fill="${fill}"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r="1.100" fill="#fff" opacity=".8"/>`;
    return `<svg class="pb-clouds" viewBox="0 0 440 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
            <defs><linearGradient id="pb-cloud" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffe2dc"/></linearGradient></defs>
            ${cloud(70, 120, 0.8, 0.9)}${cloud(392, 178, 0.95, 0.9)}${cloud(44, 300, 0.62, 0.75)}${cloud(410, 350, 0.55, 0.7)}</svg>
        <svg class="tb-hill" viewBox="0 0 440 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="pb-far" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8fb4dc"/><stop offset="1" stop-color="#ffd8bf"/></linearGradient>
            <linearGradient id="pb-mid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8ec58f"/><stop offset="1" stop-color="#cfe0a0"/></linearGradient>
            <linearGradient id="pb-near" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a9d873"/><stop offset=".4" stop-color="#69b266"/><stop offset="1" stop-color="#38845a"/></linearGradient>
            <linearGradient id="pb-river" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0d2"/><stop offset="1" stop-color="#7cc4e8"/></linearGradient>
            <linearGradient id="pb-wall" x1="0" x2="1"><stop stop-color="#fff6e2"/><stop offset="1" stop-color="#e0b98c"/></linearGradient>
        </defs>
        <path d="M0 130L54 92 96 118 150 70 204 112 252 84 300 116 350 62 402 108 440 88V240H0Z" fill="url(#pb-far)"/>
        <path d="M150 70L204 112 184 116 164 96ZM350 62L402 108 380 112 364 90Z" fill="#fff5ea" opacity=".65"/>
        <path d="M0 176Q70 128 150 160T300 156 440 160V280H0Z" fill="url(#pb-mid)"/>
        <path d="M196 158Q250 176 214 200T250 262H306Q246 216 252 196T214 158Z" fill="url(#pb-river)"/>
        <g transform="translate(346 134)"><path d="M-9 30L-6-4H6L9 30Z" fill="url(#pb-wall)"/><path d="M-8-3Q0-15 8-3Z" fill="#c8506a"/><path d="M-3 30v-9h6v9z" fill="#8a5638"/><g stroke="#8a5638" stroke-width="1.500"><path d="M0-2L17-15M0-2L13 15M0-2L-17 11M0-2L-13-19"/></g><path d="M4-6l12-12 3 4L7-3zM3 2l9 15-4 2L0 3zM-4 0l-15 9-2-4 15-8zM-2-5L-12-21l4-2L2-7z" fill="#fffaf0"/></g>
        ${tree(34, 172, 0.8)}${tree(62, 166, 0.56)}${tree(412, 178, 0.74)}
        <path d="M0 252Q110 196 220 200T440 236V330H0Z" fill="url(#pb-near)"/><path d="M8 250Q112 200 220 204T432 238" fill="none" stroke="#e6f7b0" stroke-width="3" opacity=".7"/>
        ${bloom(52, 258, '#ff8fab')}${bloom(66, 268, '#ffd75e')}${bloom(90, 252, '#fff')}${bloom(352, 250, '#ffd75e')}${bloom(372, 264, '#ff8fab')}${bloom(396, 252, '#c4a7ff')}${bloom(410, 278, '#fff')}${bloom(28, 284, '#c4a7ff')}</svg>`;
}

/** The balloon: silk panels lit from the upper left. The hero's medal sits on its front. */
export function balloonSvg() {
    const rope = (x1, x2) => `<path d="M${x1} 240L${x2} 283"/>`;
    return `<svg class="pb-balloon__silk" viewBox="0 0 240 324" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="pb-rose" x1="0" x2="1"><stop stop-color="#ff9db0"/><stop offset=".4" stop-color="#ee5677"/><stop offset="1" stop-color="#a92350"/></linearGradient>
            <linearGradient id="pb-cream" x1="0" x2="1"><stop stop-color="#fffdf3"/><stop offset=".55" stop-color="#ffeec6"/><stop offset="1" stop-color="#e3ae78"/></linearGradient>
            <linearGradient id="pb-gold" x1="0" x2="1"><stop stop-color="#ffe894"/><stop offset=".55" stop-color="#ffc845"/><stop offset="1" stop-color="#d98b22"/></linearGradient>
            <radialGradient id="pb-shine" cx=".3" cy=".22" r=".85"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#7a1846" stop-opacity="0"/><stop offset="1" stop-color="#5e1040" stop-opacity=".42"/></radialGradient>
            <linearGradient id="pb-wicker" x1="0" x2="1"><stop stop-color="#e9b678"/><stop offset=".5" stop-color="#c48748"/><stop offset="1" stop-color="#7f4d26"/></linearGradient>
        </defs>
        <g fill="none" stroke="#8a5c36" stroke-width="2.200">${rope(94, 98)}${rope(112, 113)}${rope(128, 127)}${rope(146, 142)}</g>
        <path d="M120 6C192 6 234 56 234 112 234 170 178 212 152 242H88C62 212 6 170 6 112 6 56 48 6 120 6Z" fill="url(#pb-rose)"/>
        <path d="M120 6C172 14 204 62 204 112 204 170 164 212 144 242H96C76 212 36 170 36 112 36 62 68 14 120 6Z" fill="url(#pb-cream)"/>
        <path d="M120 6C152 18 172 62 172 112 172 170 146 212 134 242H106C94 212 68 170 68 112 68 62 88 18 120 6Z" fill="url(#pb-rose)"/>
        <path d="M120 6C134 20 142 62 142 112 142 170 130 212 126 242H114C110 212 98 170 98 112 98 62 106 20 120 6Z" fill="url(#pb-gold)"/>
        <path d="M120 6C192 6 234 56 234 112 234 170 178 212 152 242H88C62 212 6 170 6 112 6 56 48 6 120 6Z" fill="url(#pb-shine)"/>
        <path d="M85 236h70l-5 14H90Z" fill="url(#pb-gold)"/>
        <path class="pb-flame" d="M120 280C106 270 105 258 112 256 117 255 120 260 120 262 120 260 123 255 128 256 135 258 134 270 120 280Z" fill="#ff5f80"/>
        <path d="M94 284h52l-5 32q-1 6-7 6h-28q-6 0-7-6Z" fill="url(#pb-wicker)"/><path d="M97 296h46M99 307h42" stroke="#6f4120" stroke-width="1.500" opacity=".5"/><rect x="90" y="280" width="60" height="8" rx="4" fill="#f3cd96"/><rect x="90" y="284" width="60" height="4" rx="2" fill="#a8703a" opacity=".6"/></svg>`;
}

const GIFT_HEART = '<svg viewBox="0 0 100 92" aria-hidden="true" focusable="false"><defs><linearGradient id="pb-heart" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb0c0"/><stop offset=".4" stop-color="#f7527a"/><stop offset="1" stop-color="#b41c4c"/></linearGradient></defs><path d="M50 90C16 64 4 46 4 28 4 13 15 3 28 3 38 3 46 9 50 18 54 9 62 3 72 3 85 3 96 13 96 28 96 46 84 64 50 90Z" fill="url(#pb-heart)"/><path d="M16 30C16 20 22 14 30 13" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/></svg>';

/** The heart that goes up to the balloon, with the stars it brings, and small ones behind it. */
export function giftHtml(option, context) {
    const trail = [0, 1, 2, 3, 4].map((n) => `<i class="fas fa-heart" style="--n:${n}"></i>`).join('');
    return `<span class="pb-trail">${trail}</span><span class="pb-gift__heart">${GIFT_HEART}</span><span class="pb-gift__tag">+${halfStars(boonOutcome(option, context).stars)}${STAR}</span>`;
}

const change = (icon, before, after, tail = '') => `<span class="tb-plate__line">${icon}${before}<i class="fas fa-arrow-right" aria-hidden="true"></i><b>${after}</b>${tail}</span>`;

export function giverSlotHtml(option, context, name = '') {
    if (!option) {
        return `<span class="tb-medal tb-medal--empty" aria-hidden="true"><i class="fas fa-question"></i></span>
            <span class="tb-plate"><span class="tb-plate__name">Who will give?</span></span>`;
    }
    const o = boonOutcome(option, context);
    const line = o.pays || o.back
        ? change(GOLD_COIN_HTML, o.goldBefore, o.goldAfter, o.back ? `<em>${o.back} back</em>` : '')
        : '<span class="tb-plate__line"><b>Free boon</b> keeps all Gold</span>';
    return `<span class="tb-medal">${faceHtml(option, 'tb-medal__face')}</span>
        <span class="tb-plate"><span class="tb-plate__name">${esc(name || option.name)}</span>${line}</span>`;
}

export function receiverSlotHtml(receiver, option, context, name = '') {
    const o = boonOutcome(option, { ...context, receiver });
    // On the month's last lesson the month's stars stay secret until the Ceremony.
    const line = receiver.monthSealed
        ? '<span class="tb-plate__line"><i class="fas fa-lock" aria-hidden="true"></i>Month sealed</span>'
        : option
            ? change(STAR, halfStars(o.starsBefore), halfStars(o.starsAfter))
            : `<span class="tb-plate__line">${STAR}<b>${halfStars(o.starsBefore)}</b> this month</span>`;
    return `<span class="tb-medal pb-balloon__medal">${faceHtml(receiver, 'tb-medal__face')}</span>
        <span class="tb-plate"><span class="tb-plate__name">${esc(name || receiver.name)}</span>${line}</span>`;
}

// ---------------------------------------------------------------- the page

export function heartsLeftHtml(used, cap) {
    const left = Math.max(0, cap - used);
    const hearts = Array.from({ length: cap }, (_, i) => `<i class="fas fa-heart${i < left ? '' : ' is-used'}" aria-hidden="true"></i>`).join('');
    return `<span class="pb-today__hearts">${hearts}</span><span>${left} of ${cap} left today</span>`;
}

function tileHtml(option, name, selected) {
    const purse = option.status === 'free' ? '<span class="pb-free">Free boon</span>' : `<span class="tb-hero__stars">${GOLD_COIN_HTML}${option.gold}</span>`;
    const says = `${option.name}, ${option.status === 'free' ? 'free boon' : `${option.gold} Gold`}${option.patronGoldBack ? `, Patron: gets ${option.patronGoldBack} Gold back` : ''}`;
    return `<button type="button" role="radio" class="tb-hero${selected ? ' is-selected' : ''}" data-id="${esc(option.id)}" aria-checked="${selected}" aria-label="${esc(says)}" title="${esc(option.name)}" tabindex="-1">
        ${faceHtml(option, 'tb-hero__face')}<span class="tb-hero__name${name.length > 9 ? ' is-long' : ''}">${esc(name)}</span>${purse}
        ${option.patronGoldBack ? `<span class="pb-patron" title="Patron: gets ${option.patronGoldBack} Gold back">+${option.patronGoldBack} back</span>` : ''}</button>`;
}

/** The heroes who can give, as big bright tiles. */
export function giversHtml(sorted, { selectedId = '', query = '', names = shortNames(sorted), cost = 15 } = {}) {
    const able = sorted.filter(canGive);
    const q = query.trim().toLowerCase();
    const shown = able.filter((o) => !q || o.name.toLowerCase().includes(q));
    if (!sorted.length) return '<p class="tb-empty">There are no other heroes in this class yet.</p>';
    if (!able.length) return `<p class="tb-empty">Nobody can give a boon right now. It takes ${cost} Gold or a free boon.</p>`;
    if (!shown.length) return '<p class="tb-empty">Nobody by that name can give now.</p>';
    return `<div class="pb-tiles${able.length <= 9 ? ' pb-tiles--roomy' : ''}" role="radiogroup" aria-labelledby="boon-can-title">${shown.map((o) => tileHtml(o, names.get(o.id), o.id === selectedId)).join('')}</div>`;
}

/** The heroes who can't give now, one group per reason. `why`: 'gold' | 'last'; status 'away' is its own. */
export function restHtml(sorted, { names = shortNames(sorted), receiverName = '', cost = 15 } = {}) {
    const rest = sorted.filter((o) => !canGive(o));
    const groups = [
        ['gold', GOLD_COIN_HTML, 'Need more Gold'],
        ['last', '<i class="fas fa-heart" aria-hidden="true"></i>', `Gave ${receiverName || 'this hero'} the last one`],
        ['away', '<i class="fas fa-moon" aria-hidden="true"></i>', 'Away today']
    ];
    return groups.map(([why, icon, title]) => {
        const inGroup = rest.filter((o) => (o.status === 'away' ? 'away' : o.why || 'gold') === why);
        if (!inGroup.length) return '';
        return `<section class="pb-why pb-why--${why}"><h5>${icon}${esc(title)}</h5><ul>${inGroup.map((o) => `<li>${faceHtml(o, 'pb-why__face')}<span>${esc(names.get(o.id))}</span>${why === 'gold' ? `<b>${o.gold} of ${cost}</b>` : ''}</li>`).join('')}</ul></section>`;
    }).join('');
}

/** The whole gift in one sentence, beside the button that sends it. */
export function boonSentence(option, context, giver, receiver) {
    if (!option) return `A boon costs the giver ${context.cost ?? 15} Gold and brings ${receiver} ${starsInWords(context.baseStars ?? 0.5)}.`;
    const o = boonOutcome(option, context);
    const pays = o.pays ? `${giver} gives ${o.pays} Gold${o.back ? ` and gets ${o.back} back` : ''}.` : `${giver}’s boon is free${o.back ? `, and brings back ${o.back} Gold` : ''}.`;
    return `${pays} ${receiver} gets ${starsInWords(o.stars)}.`;
}
