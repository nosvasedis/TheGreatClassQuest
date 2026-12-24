// Hero's Boon, the window's markup: two floating isles joined by a bridge of hearts. The giver stands
// on the left, the hero who gets the gift on the right, and their name plates say exactly what the
// boon changes before it is sent. Pure strings, no app state (tests/hero-boon-view.test.mjs).
// Controller: ui/boonSponsorPicker.js. Styles: styles/hero_boon.css (.hb-*).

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
    : `<span class="${cls} ${cls}--initial" aria-hidden="true">${esc(String(person.name || '?').trim().charAt(0).toUpperCase())}</span>`);

// ---------------------------------------------------------------- the stage

/** Sunset above the clouds, with small isles far away. */
export function sunsetSceneSvg() {
    const cloud = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-70 24q-22-2-20-20t24-18q4-26 32-26 20 0 28 16 8-10 22-8 20 3 20 22 24-2 26 16t-20 18z" fill="${fill}"/>`;
    const islet = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 0q6 26 22 30 6 16 14 18 8-4 12-20 16-4 20-28z" fill="#8a5a86"/><path d="M-40 0q0-12 40-12t40 12q0 8-40 8T-40 0z" fill="#5fae7c"/><path d="M-10-10l12-26 12 26z" fill="#3f8f73"/></g>`;
    const star = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    return `<svg class="hb-scene" viewBox="0 0 1000 290" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs><linearGradient id="hb-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45307f"/><stop offset=".45" stop-color="#b4528f"/><stop offset=".8" stop-color="#ff9a7d"/><stop offset="1" stop-color="#ffd09a"/></linearGradient></defs>
        <path d="M0 0h1000v290H0z" fill="url(#hb-dusk)"/>
        <g fill="#fff2cf">${star(60, 36, 2.2)}${star(150, 74, 1.6)}${star(330, 30, 2)}${star(655, 44, 1.6)}${star(730, 22, 2.2)}${star(900, 60, 1.8)}${star(955, 26, 1.6)}</g>
        <g stroke="#2b0f14" stroke-width="3" stroke-linejoin="round">
            <circle cx="500" cy="214" r="62" fill="#ffe08a"/>
            <g stroke-width="2.4">${islet(402, 112, 0.5)}${islet(612, 92, 0.42)}${islet(42, 150, 0.6)}${islet(966, 138, 0.66)}</g>
            ${cloud(330, 214, 0.8, '#ffc4bd')}${cloud(676, 220, 0.86, '#ffc4bd')}
            <path d="M-10 262q40-34 90-14 30-30 80-10 40-26 88-2 46-22 90 2 50-24 100 0 46-26 96-2 44-24 92 0 48-24 96 0 40-26 92 0 44-20 92 4 40-14 114 22v60H-10z" fill="#fff0e6"/>
        </g></svg>`;
}

const ISLE = {
    giver: '<g transform="translate(182 34)"><path d="M-15-2h30v17h-30z" fill="#a5612d"/><path d="M-15-2q0-13 15-13T15-2z" fill="#c67a3a"/><circle cx="-7" cy="-14" r="5" fill="#ffd34d"/><circle cx="4" cy="-16" r="5" fill="#ffd34d"/><path d="M-4 1h8v7h-8z" fill="#ffd34d"/></g><g transform="translate(34 36)"><path d="M-3 0h6v10h-6z" fill="#7a4425"/><circle cy="-10" r="14" fill="#3fa36f"/></g>',
    receiver: '<g transform="translate(184 40)"><path d="M0 4v-46" fill="none"/><path d="M0-42h30l-8 11 8 11H0z" fill="#8a35c9"/><path d="M11-38l2 5 5 .4-4 3.400 1.400 5-4.400-2.800-4.400 2.800 1.400-5-4-3.400 5-.4z" fill="#ffd34d" stroke="none"/></g><g transform="translate(34 38)"><path d="M0 6V-8M14 8V-2" fill="none"/><circle cy="-11" r="6.500" fill="#ff6f91"/><circle cx="14" cy="-5" r="5.500" fill="#ffd34d"/></g>',
};
const isleSvg = (kind) => `<svg class="hb-isle__land" viewBox="0 0 220 120" aria-hidden="true" focusable="false"><g stroke="#2b0f14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M14 48q14 34 44 38 10 22 34 26 14 10 30-2 26-2 32-26 38-4 52-36z" fill="#9c6a52"/><path d="M52 66l10 14M104 70l-4 26M150 66l-8 16" fill="none" stroke="#6d4335"/>
    <path d="M6 44q0-20 104-20t104 20-104 20T6 44z" fill="#6cc27f"/><path d="M26 42q8-10 60-12" fill="none" stroke="#b5e8a8" stroke-width="4"/>${ISLE[kind]}</g></svg>`;

/** Sag of the rope at t (0–1), in percent of the bridge's own height. */
const sag = (t) => 14 + 200 * t * (1 - t);

export function bridgeHtml() {
    const planks = Array.from({ length: 13 }, (_, i) => {
        const t = (i + 0.5) / 13;
        return `<path d="M${(t * 400 - 11).toFixed(1)} ${(sag(t) - 4).toFixed(1)}h22v13h-22z"/>`;
    }).join('');
    const hearts = [0.1, 0.28, 0.5, 0.72, 0.9].map((t, i) => `<i class="fas fa-heart hb-span__heart" style="left:${t * 100}%;top:${sag(t).toFixed(1)}%;--n:${i}"></i>`).join('');
    return `<svg viewBox="0 0 400 100" preserveAspectRatio="none" focusable="false"><g stroke="#2b0f14" stroke-width="2.5"><g fill="#d18f55">${planks}</g><path d="M0 14Q200 114 400 14" fill="none" stroke-width="5"/><path d="M0 14Q200 114 400 14" fill="none" stroke="#f3cf9a" stroke-width="2"/></g></svg>${hearts}`;
}

const GIFT = '<svg class="hb-gift__box" viewBox="0 0 80 84" aria-hidden="true" focusable="false"><g stroke="#2b0f14" stroke-width="3.500" stroke-linejoin="round"><path d="M40 24q-26 2-24-12 4-12 24 12 20-24 24-12 2 14-24 12z" fill="#ffd34d"/><path d="M12 38h56v42H12z" fill="#ee4767"/><path d="M6 24h68v16H6z" fill="#ff6b86"/><path d="M33 24h14v56H33z" fill="#ffd34d"/></g></svg>';

export function giftHtml(option, context) {
    return `${GIFT}<span class="hb-gift__tag">+${halfStars(boonOutcome(option, context).stars)}${STAR}</span>`;
}

const change = (icon, before, after, tail = '') => `<span class="hb-plate__change">${icon}<span>${before}</span><i class="fas fa-arrow-right" aria-hidden="true"></i><b>${after}</b>${tail}</span>`;

export function giverSlotHtml(option, context, name = '') {
    if (!option) {
        return `<span class="hb-medal hb-medal--empty" aria-hidden="true"><i class="fas fa-question"></i></span>${isleSvg('giver')}
            <span class="hb-plate"><span class="hb-plate__name">Who will give?</span><span class="hb-plate__change">Pick a hero below</span></span>`;
    }
    const o = boonOutcome(option, context);
    const line = o.pays || o.back
        ? change(GOLD_COIN_HTML, o.goldBefore, o.goldAfter, o.back ? `<em>${o.back} back</em>` : '')
        : '<span class="hb-plate__change"><b>Free boon</b> keeps all Gold</span>';
    return `<span class="hb-medal hb-medal--giver">${faceHtml(option, 'hb-medal__face')}</span>${isleSvg('giver')}
        <span class="hb-plate"><span class="hb-plate__name">${esc(name || option.name)}</span>${line}</span>`;
}

export function receiverSlotHtml(receiver, option, context, name = '') {
    const o = boonOutcome(option, { ...context, receiver });
    // On the month's last lesson the month's stars stay secret until the Ceremony.
    const line = receiver.monthSealed
        ? '<span class="hb-plate__change"><i class="fas fa-lock" aria-hidden="true"></i>Month sealed</span>'
        : option
            ? change(STAR, halfStars(o.starsBefore), halfStars(o.starsAfter), '<span class="hb-plate__when">this month</span>')
            : `<span class="hb-plate__change">${STAR}<b>${halfStars(o.starsBefore)}</b> this month</span>`;
    return `<span class="hb-medal hb-medal--receiver">${faceHtml(receiver, 'hb-medal__face')}</span>${isleSvg('receiver')}
        <span class="hb-plate"><span class="hb-plate__name">${esc(name || receiver.name)}</span>${line}</span>`;
}

// ---------------------------------------------------------------- the page

export function heartsLeftHtml(used, cap) {
    const left = Math.max(0, cap - used);
    const hearts = Array.from({ length: cap }, (_, i) => `<i class="fas fa-heart${i < left ? '' : ' is-used'}" aria-hidden="true"></i>`).join('');
    return `<span class="hb-today__hearts">${hearts}</span><span>${left} of ${cap} left today</span>`;
}

function tileHtml(option, name, selected) {
    const purse = option.status === 'free' ? '<span class="hb-tile__free">Free boon</span>' : `<span class="hb-tile__purse">${GOLD_COIN_HTML}${option.gold}</span>`;
    const says = `${option.name}, ${option.status === 'free' ? 'free boon' : `${option.gold} Gold`}${option.patronGoldBack ? `, Patron: gets ${option.patronGoldBack} Gold back` : ''}`;
    return `<button type="button" role="radio" class="hb-tile${selected ? ' is-selected' : ''}" data-id="${esc(option.id)}" aria-checked="${selected}" aria-label="${esc(says)}" tabindex="-1">
        ${option.patronGoldBack ? `<span class="hb-tile__patron" title="Patron: gets ${option.patronGoldBack} Gold back">+${option.patronGoldBack} back</span>` : ''}
        ${faceHtml(option, 'hb-tile__face')}<span class="hb-tile__name${name.length > 9 ? ' is-long' : ''}">${esc(name)}</span>${purse}</button>`;
}

const restHtml = (option, name) => `<li class="hb-rest hb-rest--${option.status}">${faceHtml(option, 'hb-rest__face')}<span><b>${esc(name)}</b>${esc(option.status === 'away' ? 'Away today' : option.reason)}</span></li>`;

/** Everyone who can give as big tiles; the rest below, each with the reason in plain words. */
export function giversHtml(sorted, { selectedId = '', query = '', names = shortNames(sorted), cost = 15 } = {}) {
    const q = query.trim().toLowerCase();
    const shown = sorted.filter((o) => !q || o.name.toLowerCase().includes(q));
    const able = shown.filter(canGive);
    const rest = shown.filter((o) => !canGive(o));
    let empty = '';
    if (!sorted.length) empty = 'There are no other heroes in this class yet.';
    else if (!shown.length) empty = 'No classmate by that name.';
    else if (!sorted.some(canGive)) empty = `Nobody can give a boon right now. It takes ${cost} Gold or a free boon.`;
    return `${empty ? `<p class="hb-empty">${empty}</p>` : ''}
        ${able.length ? `<div class="hb-tiles" role="radiogroup" aria-labelledby="boon-sender-label">${able.map((o) => tileHtml(o, names.get(o.id), o.id === selectedId)).join('')}</div>` : ''}
        ${rest.length ? `<h4 class="hb-rest-title">Can’t give this time</h4><ul class="hb-rests">${rest.map((o) => restHtml(o, names.get(o.id))).join('')}</ul>` : ''}`;
}

/** The whole gift in one sentence, beside the button that sends it. */
export function boonSentence(option, context, giver, receiver) {
    if (!option) return `A boon costs the giver ${context.cost ?? 15} Gold and brings ${receiver} ${starsInWords(context.baseStars ?? 0.5)}.`;
    const o = boonOutcome(option, context);
    const pays = o.pays ? `${giver} gives ${o.pays} Gold${o.back ? ` and gets ${o.back} back` : ''}.` : `${giver}’s boon is free${o.back ? `, and brings back ${o.back} Gold` : ''}.`;
    return `${pays} ${receiver} gets ${starsInWords(o.stars)}.`;
}
