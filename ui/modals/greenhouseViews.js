// ui/modals/greenhouseViews.js
// What the Class Greenhouse draws, from one reading of the class (features/classGreenhouseCore.mjs
// #buildGreenhouse). No state, no listeners: ui/modals/classGreenhouse.js calls these and handles
// every press through data-gh-* attributes.
//
//   The class     the glass house: one plant for each child on two or three shelves (who needs you,
//                 growing, in bloom). The same space can show the class moves, the growth map, the
//                 notes or the numbers. Beside it: one thing for the next lesson, or the chosen child.
//   Next lesson   the plan in the order of a lesson: as they come in, while they work, who sits with whom.
//   Advice        the Gardener's Almanac (Elite AI) on the left, its page or the free ideas on the right.

import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { dayLabel, PROFILES, PROFILE_ORDER, ALMANAC_COUNSELS, spreadDots } from '../../features/classGreenhouseCore.mjs';
import { NOTE_DOMAINS } from '../../features/noteLexicon.mjs';
import { TECHNIQUES, PLAYBOOK_AREAS, getTechnique } from '../../features/classGreenhousePlaybook.mjs';
import { oracleMarkdown } from '../../features/scholarFolioCore.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import { powerIconHtml } from '../powerIcons.mjs';
import { growIcon, growMark } from '../growIcons.mjs';
import { deskIcon } from '../deskIcons.mjs';
import { glassHouse, plantArt } from './greenhouseArt.mjs';

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const faceHtml = (r) => (r.avatar ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : `<span${heroFaceAttr(r.id)}>${esc(r.first.charAt(0))}</span>`);
const nameBtn = (x) => `<button type="button" class="cg-name" data-gh-student="${esc(x.id)}">${esc(x.first)}</button>`;
const heading = (icon, text, extra = '') => `<h3 class="cg-h">${growIcon(icon)}<span>${text}</span>${extra}</h3>`;

/** The word for the class as a whole; the number behind it stays with the numbers. */
export const healthWord = (h) => (h == null ? '' : h >= 75 ? 'Thriving' : h >= 55 ? 'Growing' : h >= 40 ? 'Needs care' : 'Needs tending');

/** First names in a sentence become links to that child. */
export function linkNames(html, g) {
    if (!g) return html;
    const counts = new Map();
    g.students.forEach((r) => counts.set(r.first, (counts.get(r.first) || 0) + 1));
    const byFirst = new Map(g.students.filter((r) => counts.get(r.first) === 1 && r.first.length >= 2).map((r) => [r.first, r.id]));
    if (!byFirst.size) return html;
    const names = [...byFirst.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(?<![\\p{L}])(${names.join('|')})(?![\\p{L}])`, 'gu');
    // Only text between tags, never inside an attribute or an existing button.
    let insideButton = 0;
    return html.split(/(<[^>]+>)/).map((part) => {
        if (part.startsWith('<')) {
            if (/^<button\b/i.test(part)) insideButton += 1;
            if (/^<\/button>/i.test(part)) insideButton = Math.max(0, insideButton - 1);
            return part;
        }
        if (insideButton) return part;
        return part.replace(re, (name) => `<button type="button" class="cg-name" data-gh-student="${esc(byFirst.get(name))}">${name}</button>`);
    }).join('');
}

export function emptyHtml(title, text) {
    return `<div class="cg-empty">${glassHouse()}<div class="cg-empty__card">${plantArt('planted')}<p class="cg-empty__title">${title}</p><p>${text}</p></div></div>`;
}

export const loadingHtml = () => `<div class="cg-empty cg-empty--wait" role="status">${glassHouse()}<div class="cg-empty__card">${plantArt('planted')}<p class="cg-empty__title">Walking along the shelves…</p><p>Reading the last six weeks of stars, papers and notes.</p></div></div>`;

// ------------------------------------------------------------------ the class

export const LOOKS = [
    { id: 'shelves', label: 'Plants', icon: 'sprout' },
    { id: 'moves', label: 'What to change', icon: 'bulb' },
    { id: 'notes', label: 'Your notes', icon: 'quill' },
    { id: 'map', label: 'Growth map', icon: 'path' },
    { id: 'numbers', label: 'Stars and papers', icon: 'up' }
];

export function classHtml(g, view) {
    if (!g.classReading.size) return emptyHtml('No heroes in this class yet', 'Add students to the class and their plants appear here.');
    const picked = view.spotId && g.students.some((r) => r.id === view.spotId);
    return `<div class="cg-class${picked ? ' has-child' : ''}">
        <div class="cg-main">
            <section class="cg-look cg-look--${view.look}" aria-label="${LOOKS.find((l) => l.id === view.look)?.label || ''}">${lookHtml(g, view)}</section>
            <nav class="cg-looks" aria-label="Look at the class another way">${LOOKS.map((l) => `
                <button type="button" class="cg-lookbtn${l.id === view.look ? ' is-on' : ''}" data-gh-look="${l.id}" aria-pressed="${l.id === view.look}">${growIcon(l.icon)}<span>${l.label}</span></button>`).join('')}
            </nav>
        </div>
        <aside class="cg-side" aria-live="polite">${sideHtml(g, view)}</aside>
    </div>`;
}

export const lookHtml = (g, view) => ({ shelves: shelvesHtml, moves: movesHtml, map: mapHtml, notes: notesHtml, numbers: numbersHtml }[view.look] || shelvesHtml)(g, view);
export const sideHtml = (g, view) => {
    const r = view.spotId ? g.students.find((x) => x.id === view.spotId) : null;
    return r ? childHtml(r) : nextThingHtml(g);
};

/** Shelf one holds at most six: the children a teacher can really look after first. */
export function shelvesOf(g) {
    const care = g.students.filter((r) => r.signals.some((s) => s.sev >= 2)).slice(0, 6);
    const rest = g.students.filter((r) => !care.includes(r));
    const bloom = rest.filter((r) => r.profile === 'bloom');
    const growing = rest.filter((r) => r.profile !== 'bloom');
    return [
        { id: 'care', label: 'Need you first', icon: 'water', list: care },
        { id: 'growing', label: 'Growing', icon: 'sprout', list: growing },
        { id: 'bloom', label: 'In full bloom', icon: 'sun', list: bloom }
    ].filter((s) => s.list.length);
}

function shelvesHtml(g, view) {
    const PER = typeof matchMedia === 'function' && matchMedia('(min-width: 1181px)').matches ? 12 : 8;
    const planks = shelvesOf(g).flatMap((s) => {
        const out = [];
        for (let i = 0; i < s.list.length; i += PER) out.push({ ...s, first: i === 0, total: s.list.length, list: s.list.slice(i, i + PER) });
        return out;
    });
    let k = 0;
    return `${glassHouse()}<div class="cg-shelves" style="--planks:${planks.length}">${planks.map((s) => `
        <section class="cg-shelf cg-shelf--${s.id}"${s.first ? ` aria-label="${s.label}: ${s.total}"` : ''}>
            <div class="cg-shelf__row">${s.list.map((r) => `
                <button type="button" class="cg-plant${r.id === view.spotId ? ' is-picked' : ''}" data-gh-student="${esc(r.id)}" aria-pressed="${r.id === view.spotId}" aria-label="${esc(r.name)}: ${PROFILES[r.profile].label}" style="--k:${k++}">
                    <span class="cg-plant__pot">${plantArt(r.profile)}<span class="cg-plant__face">${faceHtml(r)}</span></span>
                    <span class="cg-plant__name">${esc(r.first)}</span>
                </button>`).join('')}
            </div>
            <div class="cg-shelf__plank">${s.first ? `<span class="cg-shelf__tag">${growIcon(s.icon)}${s.label}<b>${s.total}</b></span>` : ''}</div>
        </section>`).join('')}</div>`;
}

/** One clear thing for the next lesson, and the first three children to think of. */
function nextThingHtml(g) {
    const p = g.plan;
    const move = p.classMove ? getTechnique(p.classMove.technique) : null;
    const area = move ? PLAYBOOK_AREAS.find((a) => a.id === move.area) : null;
    const focus = p.focus.slice(0, move ? 3 : 4);
    const thing = move
        ? { icon: area?.icon, title: esc(move.title), text: esc(move.how), why: `Because: ${esc(p.classMove.title.toLowerCase())}` }
        : { icon: 'sun', title: 'Teach the lesson you planned', text: 'Nothing in the records asks for a change. Give a star to someone you have not noticed for a while.', why: '' };
    return `
        <section class="cg-thing">
            <p class="cg-kicker">One thing for the next lesson</p>
            <div class="cg-thing__top">${growIcon(thing.icon)}<h3 class="cg-thing__title">${thing.title}</h3></div>
            <p class="cg-thing__how">${thing.text}</p>
            ${thing.why ? `<p class="cg-thing__why">${thing.why}</p>` : ''}
            <div class="cg-thing__acts">
                <button type="button" class="dk-btn dk-btn--gold dk-btn--sm" data-gh-tab="lesson">See the whole plan</button>
                ${move ? `<button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-gh-packet="${move.id}">Why it works</button>` : ''}
            </div>
        </section>
        <section class="cg-first">
            ${heading('water', 'Who needs you first')}
            ${focus.length ? `<ul class="cg-people">${focus.map((f) => { const r = g.students.find((x) => x.id === f.id); return `
                <li><button type="button" class="cg-person" data-gh-student="${esc(f.id)}"><span class="cg-face">${r ? faceHtml(r) : ''}</span><span class="cg-person__text"><b>${esc(f.first)}</b>${esc(f.action)}</span></button></li>`; }).join('')}</ul>` : '<p class="cg-calm">Nobody is urgent this week. A good time to notice the quiet ones.</p>'}
        </section>`;
}

/** The chosen child: how they are growing, what the records say, what to do next. */
function childHtml(r) {
    const profile = PROFILES[r.profile];
    const signals = r.signals.slice(0, 4);
    return `
        <article class="cg-child cg-tone--${r.profile}">
            <button type="button" class="cg-child__close" data-gh-unpick aria-label="Back to the whole class">${growMark('close')}</button>
            <header class="cg-child__head"><span class="cg-face cg-face--big">${faceHtml(r)}</span><div><h3 class="cg-child__name">${esc(r.name)}</h3><p class="cg-child__profile">${growIcon(profile.icon)}${esc(profile.label)}</p></div></header>
            <div class="cg-child__scroll">
                <p class="cg-child__meaning">${esc(profile.meaning)}</p>
                ${r.action ? `<div class="cg-child__next"><p class="cg-kicker">Next lesson</p><p>${esc(r.action)}</p></div>` : ''}
                ${signals.length ? `<ul class="cg-signals">${signals.map((s) => `<li>${growIcon(s.icon)}<span>${esc(s.text)}${s.quote ? `<q>${esc(s.quote)}</q>` : ''}</span></li>`).join('')}</ul>` : ''}
            </div>
            <footer class="cg-child__foot">
                <button type="button" class="dk-btn dk-btn--gold dk-btn--sm" data-gh-chronicle="${esc(r.id)}">${deskIcon('chronicle')}Open the Chronicle</button>
                <button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-gh-oracle="${esc(r.id)}">Oracle</button>
            </footer>
        </article>`;
}

function movesHtml(g) {
    const c = g.classReading;
    const all = c.insights.filter((i) => i.id !== 'healthy' && i.tone !== 'info');
    const moves = (all.length ? all : c.insights).slice(0, 3);
    const rest = c.insights.filter((i) => !moves.includes(i));
    const item = (i, k) => `
        <li class="cg-move cg-move--${i.tone}">
            ${k != null ? `<span class="cg-move__num" aria-hidden="true">${k + 1}</span>` : ''}
            <div><p class="cg-move__title">${esc(i.title)}${i.source === 'notes' ? `<span class="cg-from">${growIcon('quill')}from your notes</span>` : ''}</p>
            <p class="cg-move__text">${linkNames(esc(i.text), g)}</p>
            ${i.techniques.length ? `<div class="cg-chips">${i.techniques.map(packetChip).join('')}</div>` : ''}</div>
        </li>`;
    return `<div class="cg-sheet">
        <ol class="cg-moves">${moves.map(item).join('')}</ol>
        ${rest.length ? `<details class="cg-more"><summary>${growMark('down')}Everything else the greenhouse sees <b>${rest.length}</b></summary><ul class="cg-moves cg-moves--rest">${rest.map((i) => item(i)).join('')}</ul></details>` : ''}
    </div>`;
}

function numbersHtml(g) {
    const c = g.classReading;
    const trend = (x, unit = '') => (x == null || x === 0 ? '' : `<em class="cg-trend cg-trend--${x > 0 ? 'up' : 'down'}">${x > 0 ? 'up' : 'down'} ${Math.abs(x)}${unit}</em>`);
    const stat = (icon, value, label, foot = '') => `<div class="cg-stat">${growIcon(icon)}<p><b>${value}</b><span>${label}</span>${foot}</p></div>`;
    return `<div class="cg-sheet">
        <div class="cg-stats">
            ${stat('star', c.stars.perChildRecent ?? '–', 'stars a child, a lesson', trend(c.stars.trend == null ? null : Math.round(c.stars.trend * 100), '%'))}
            ${stat('pages', c.papers.classAvg != null ? `${c.papers.classAvg}%` : '–', 'papers average', trend(c.papers.trend, ' points'))}
            ${stat('door', c.attendance.rate != null ? `${Math.round(c.attendance.rate * 100)}%` : '–', 'attendance', c.attendance.worstWeekday ? `<em>lowest on ${c.attendance.worstWeekday.day}s</em>` : '')}
            ${stat('quill', `${c.notes.noted} of ${c.size}`, 'with a recent note')}
        </div>
        <div class="cg-two">
            <section>${heading('star', 'What the stars are for')}${virtueMixHtml(c.virtueMix, g.students)}</section>
            <section>${heading('pages', 'Levels in the papers')}${bandsHtml(c.papers)}</section>
        </div>
        ${c.health != null ? `<p class="cg-hint">All together, class health is ${c.health} out of 100, from stars, papers and attendance in the last six weeks.</p>` : ''}
    </div>`;
}

function virtueMixHtml(mix, readings) {
    if (!mix.reduce((t, v) => t + v.stars, 0)) return '<p class="cg-hint">No stars for a virtue in the last six weeks yet.</p>';
    return `<ul class="cg-virtues">${mix.map((v) => {
        const top = readings.filter((r) => r.virtues[v.id] > 0).sort((a, b) => b.virtues[v.id] - a.virtues[v.id]).slice(0, 3);
        return `<li class="cg-virtue cg-virtue--${v.id}">${powerIconHtml(v.id)}<div><p><span>${v.label}</span><b>${Math.round(v.share * 100)}%</b></p><span class="cg-bar"><i style="--v:${Math.max(v.share, 0.01)}"></i></span><small>${top.length ? top.map(nameBtn).join(', ') : 'nobody yet'}</small></div></li>`;
    }).join('')}</ul>`;
}

function bandsHtml(p) {
    if (!p.bands.some((b) => b.count)) return '<p class="cg-hint">No marked papers yet. Log a test or a dictation and the levels appear.</p>';
    const max = Math.max(1, ...p.bands.map((b) => b.count));
    const foot = [p.testAvg != null ? `Tests ${p.testAvg}%` : '', p.dictationAvg != null ? `Dictations ${p.dictationAvg}%` : '', p.last ? `last: “${esc(p.last.title || 'paper')}” ${p.last.avg}%` : ''].filter(Boolean).join(' · ');
    return `<div class="cg-bands">${p.bands.map((b) => `<div class="cg-band cg-band--${b.id}"><span class="cg-band__col"><i style="--v:${b.count / max}"></i></span><b>${b.count}</b><span>${b.label}</span></div>`).join('')}</div><p class="cg-hint">${foot}</p>`;
}

// ------------------------------------------------------------------ growth map

function mapHtml(g, view) {
    const c = g.classReading;
    return `<div class="cg-sheet cg-sheet--map">
        <p class="cg-hint">Further right: more stars in lessons. Higher: better papers than the class. Tap a face to see that child.</p>
        ${growthMapSvg(g, view.spotId)}
        <p class="cg-legend">${PROFILE_ORDER.filter((p) => c.profiles[p]).map((p) => `<span class="cg-tone--${p}" title="${esc(PROFILES[p].meaning)}"><i></i>${PROFILES[p].label} <b>${c.profiles[p]}</b></span>`).join('')}</p>
    </div>`;
}

function growthMapSvg(g, spotId) {
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 860px)').matches;
    const W = phone ? 480 : 900, H = 400, L = 34, R = 10, T = 8, B = 32;
    const iw = W - L - R, ih = H - T - B;
    const px = (x) => L + x * iw;
    const py = (y) => T + (1 - y) * ih;
    // Spread overlapping faces apart (pure maths in classGreenhouseCore), never onto an axis.
    const pos = spreadDots(g.students.map((r) => ({ x: px(r.map.x), y: py(r.map.y) })), { x0: L + 22, x1: L + iw - 22, y0: T + 44, y1: T + ih - 46 }, 42);
    const spots = g.students.map((r, i) => ({ r, x: pos[i].x, y: pos[i].y }));
    // Put each name where it touches no other face or name: below, above, right, then left.
    const qw = (t) => t.length * 8;
    const boxes = [ // the corner names stay readable too
        { x0: L + 6, x1: L + 12 + qw(PROFILES.roots.label), y0: T + 2, y1: T + 24 },
        { x0: L + iw - 12 - qw(PROFILES.bloom.label), x1: L + iw - 6, y0: T + 2, y1: T + 24 },
        { x0: L + 6, x1: L + 12 + qw(PROFILES.tending.label), y0: T + ih - 24, y1: T + ih - 2 },
        { x0: L + iw - 12 - qw(PROFILES.reaching.label), x1: L + iw - 6, y0: T + ih - 24, y1: T + ih - 2 }
    ];
    const hits = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)
        || spots.some((s) => s.x + 17 > b.x0 && s.x - 17 < b.x1 && s.y + 17 > b.y0 && s.y - 17 < b.y1 && !(s.x === b.cx && s.y === b.cy));
    const labels = spots.map(({ r, x, y }) => {
        const w = r.first.length * 7.6 + 4;
        const options = [
            { dx: 0, dy: 32, anchor: 'middle', x0: x - w / 2, x1: x + w / 2, y0: y + 19, y1: y + 35 },
            { dx: 0, dy: -22, anchor: 'middle', x0: x - w / 2, x1: x + w / 2, y0: y - 35, y1: y - 19 },
            { dx: 21, dy: 5, anchor: 'start', x0: x + 19, x1: x + 21 + w, y0: y - 8, y1: y + 8 },
            { dx: -21, dy: 5, anchor: 'end', x0: x - 21 - w, x1: x - 19, y0: y - 8, y1: y + 8 }
        ].map((o) => ({ ...o, cx: x, cy: y }));
        const inside = (o) => o.x0 >= 2 && o.x1 <= W - 2 && o.y0 >= 2 && o.y1 <= H - 20;
        const pick = options.find((o) => !hits(o) && inside(o)) || options.find(inside) || options[1];
        boxes.push(pick);
        return pick;
    });
    const dots = spots.map(({ r, x, y }, i) => {
        const lab = labels[i];
        const initials = r.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
        return `
            <g class="cg-dot cg-tone--${r.profile}${r.map.achKnown ? '' : ' is-unknown'}${r.id === spotId ? ' is-picked' : ''}" data-gh-student="${esc(r.id)}" role="button" tabindex="0" aria-label="${esc(r.name)}: ${PROFILES[r.profile].label}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
                <circle class="cg-dot__light" r="25"/><ellipse class="cg-dot__shade" cy="17" rx="13" ry="4"/><circle class="cg-dot__ring" r="17"/>
                ${r.avatar ? `<image href="${esc(r.avatar)}" x="-14" y="-14" width="28" height="28" clip-path="url(#cg-face-clip)" preserveAspectRatio="xMidYMid slice"/>` : `<circle r="14" fill="#fff"/><text class="cg-dot__ini" y="5">${esc(initials)}</text>`}
                <text class="cg-dot__name" x="${lab.dx}" y="${lab.dy}" text-anchor="${lab.anchor}">${esc(r.first)}</text>
                <title>${esc(r.name)} · ${PROFILES[r.profile].label}${r.profileWhy ? ` · ${esc(r.profileWhy)}` : ''}</title>
            </g>`;
    }).join('');
    // Shaded exactly as the profiles are decided: the middle third is ±0.35 sd on each axis (mapScale).
    const grid = [['roots', 'bloom', 'bloom'], ['roots', 'steady', 'bloom'], ['tending', 'reaching', 'reaching']];
    const cells = grid.map((row, ri) => row.map((profile, ci) => `<rect class="cg-cell cg-tone--${profile}" x="${px(ci / 3).toFixed(1)}" y="${(T + (ri * ih) / 3).toFixed(1)}" width="${(iw / 3 + 0.5).toFixed(1)}" height="${(ih / 3 + 0.5).toFixed(1)}"/>`).join('')).join('');
    const label = (p, x, y, anchor) => `<text class="cg-cell__name" x="${x}" y="${y}" text-anchor="${anchor}">${PROFILES[p].label}</text>`;
    return `<svg class="cg-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Growth map of the class">
        <defs><clipPath id="cg-face-clip"><circle r="14"/></clipPath><clipPath id="cg-map-clip"><rect x="${L}" y="${T}" width="${iw}" height="${ih}" rx="18"/></clipPath></defs>
        <g clip-path="url(#cg-map-clip)">${cells}</g>
        ${label('roots', L + 12, T + 20, 'start')}${label('bloom', L + iw - 12, T + 20, 'end')}${label('tending', L + 12, T + ih - 10, 'start')}${label('reaching', L + iw - 12, T + ih - 10, 'end')}
        <text class="cg-axis" x="${L + iw / 2}" y="${H - 9}" text-anchor="middle">Stars in lessons, more this way →</text>
        <text class="cg-axis" transform="translate(20 ${T + ih / 2}) rotate(-90)" text-anchor="middle">Papers, better this way →</text>
        ${dots}
    </svg>`;
}

// ------------------------------------------------------------------ what the notes say

const TONE_WORD = { worry: 'worry', context: 'background', better: 'getting better', strength: 'strength' };

/** One child on a theme row: coloured by tone, heavier when the note said it strongly. */
function kidChip(x, tone) {
    const strong = (x.intensity || 1) >= 2 && tone === 'worry';
    const when = x.last != null ? ` · ${dayLabel(x.last)}` : '';
    const by = x.source === 'ai' ? ' · read by the Oracle' : x.source === 'teacher' ? ' · set by you' : '';
    const title = `${TONE_WORD[tone]}${strong ? ', said strongly' : ''}${x.count > 1 ? ` · ${x.count} notes` : ''}${x.pattern === 'trait' ? ' · a pattern' : ''}${when}${by}${x.quote ? `\n“${x.quote}”` : ''}`;
    return `<button type="button" class="cg-kid cg-kid--${tone}${strong ? ' is-strong' : ''}" data-gh-student="${esc(x.id)}" title="${esc(title)}">${esc(x.first)}${x.source === 'ai' ? growIcon('orb') : x.source === 'teacher' ? growIcon('quill') : ''}</button>`;
}

/** One theme: its name, then the children (worries first, then better, then strengths). */
function themeHtml(c) {
    const openTone = c.kind === 'context' ? 'context' : 'worry';
    const chips = [...c.open.map((x) => kidChip(x, openTone)), ...c.improving.map((x) => kidChip(x, 'better')), ...c.strong.map((x) => kidChip(x, 'strength'))];
    const SHOWN = 6;
    return `<li class="cg-theme"><p class="cg-theme__name"${c.labelEl ? ` title="${esc(c.labelEl)}"` : ''}>${growIcon(c.icon)}${esc(c.label)}</p>
        <div class="cg-kids">${chips.slice(0, SHOWN).join('')}${chips.length > SHOWN ? `<details><summary>+${chips.length - SHOWN}</summary>${chips.slice(SHOWN).join('')}</details>` : ''}</div></li>`;
}

function notesHtml(g, view) {
    const ch = g.classReading.chronicle;
    if (!ch.written) return `<div class="cg-sheet cg-sheet--none">${growIcon('book')}<p class="cg-empty__title">No notes for this class yet</p><p>Write a line or two in a child's Chronicle: spelling, shyness, a love of football, who argues with whom. The greenhouse turns your notes into groups, buddies and lesson ideas.</p></div>`;
    const t = ch.tone || {};
    const tones = [['worry', 'worries'], ['mixed', 'mixed'], ['good', 'good news'], ['neutral', 'plain']].filter(([k]) => t[k]);
    const mix = ch.languageMix || {};
    const langs = [['el', 'Greek'], ['en', 'English'], ['greeklish', 'Greeklish'], ['mixed', 'mixed']].filter(([k]) => mix[k]).map(([k, label]) => `${mix[k]} ${label}`);
    const round = view.aiRound;
    const facts = [
        langs.length ? `Read in ${langs.join(', ')}` : '',
        ch.corrected ? `${ch.corrected} corrected by you` : '',
        ch.aiRead ? `${ch.aiRead} read more deeply by the Oracle` : '',
        round?.next && round.pending ? `Next deep reading ${esc(round.next)} (${many(round.pending, 'note')} waiting)` : ''
    ].filter(Boolean);
    // Feelings stay in their own group: a highlight is for a small-group move, never a group of anxious children.
    const shared = ch.clusters.filter((c) => c.kind !== 'context' && c.kind !== 'strength' && c.group !== 'wellbeing' && c.open.length >= 2).slice(0, 3);
    const byDomain = new Map(NOTE_DOMAINS.map((d) => [d.id, []]));
    ch.clusters.forEach((c) => byDomain.get(c.domain === 'background' ? 'feelings' : c.domain)?.push(c));
    const columns = NOTE_DOMAINS.filter((d) => d.id !== 'background' && byDomain.get(d.id).length);
    const ROWS = 4;
    const block = (icon, label, items) => (items ? `<div class="cg-fact">${growIcon(icon)}<div><h4>${label}</h4><p>${items}</p></div></div>` : '');
    const duo = (x) => `<span class="cg-duo">${nameBtn({ id: x.a, first: x.aFirst })} and ${nameBtn({ id: x.b, first: x.bFirst })}</span>`;
    return `<div class="cg-sheet">
        <div class="cg-notes__top">
            <p class="cg-notes__count"><b>${ch.written}</b> ${ch.written === 1 ? 'note' : 'notes'}</p>
            ${ch.recent && tones.length ? `<div class="cg-tones"><div class="cg-tones__bar" role="img" aria-label="Last six weeks: ${tones.map(([k, l]) => `${t[k]} ${l}`).join(', ')}">${tones.map(([k]) => `<i class="is-${k}" style="flex-grow:${t[k]}"></i>`).join('')}</div><p>${tones.map(([k, l]) => `<span class="is-${k}"><i></i>${t[k]} ${l}</span>`).join('')}</p></div>` : ''}
        </div>
        ${shared.length ? `<div class="cg-shared">${shared.map((c) => `
            <article class="cg-share"><p class="cg-share__title">${growIcon(c.icon)}<span>${esc(c.label)}<small>shared by ${c.open.length}</small></span></p>
            <div class="cg-kids">${c.open.slice(0, 6).map((x) => kidChip(x, 'worry')).join('')}${c.open.length > 6 ? `<span class="cg-plus">+${c.open.length - 6}</span>` : ''}</div>
            ${c.techniques[0] ? packetChip(c.techniques[0]) : ''}</article>`).join('')}</div>` : ''}
        ${columns.length ? `<div class="cg-domains">${columns.map((d) => {
        const rows = byDomain.get(d.id);
        return `<section class="cg-domain"><h4>${growIcon(d.icon)}${esc(d.label)}</h4><ul>${rows.slice(0, ROWS).map(themeHtml).join('')}</ul>
            ${rows.length > ROWS ? `<details class="cg-more"><summary>${growMark('down')}${rows.length - ROWS} more</summary><ul>${rows.slice(ROWS).map(themeHtml).join('')}</ul></details>` : ''}</section>`;
    }).join('')}</div>` : '<p class="cg-hint">The notes so far do not name a clear pattern yet.</p>'}
        <p class="cg-key"><span class="cg-kid cg-kid--worry">worry</span><span class="cg-kid cg-kid--better">getting better</span><span class="cg-kid cg-kid--strength">strength</span>Rest on a name to see your own words.</p>
        <div class="cg-facts">
            ${block('heart', 'What they love', ch.interests.slice(0, 6).map((i) => `<span class="cg-like">${classLogoHtml(i.icon || '')}${esc(i.label)} <small>${i.children.map((x) => esc(x.first)).join(', ')}</small></span>`).join(''))}
            ${block('apart', 'Keep apart', ch.friction.slice(0, 4).map(duo).join(''))}
            ${block('people', 'Good together', ch.warm.slice(0, 4).map(duo).join(''))}
            ${block('speech', 'Ask how it is going', ch.followUps.map((f) => `<span class="cg-duo">${nameBtn(f)} <small>${esc(f.label.toLowerCase())}, ${f.daysAgo} days ago</small></span>`).join(''))}
            ${block('quill', 'No note yet', ch.unwritten.slice(0, 10).map(nameBtn).join(', ') + (ch.unwritten.length > 10 ? ` +${ch.unwritten.length - 10}` : ''))}
        </div>
        ${facts.length ? `<p class="cg-hint">${facts.join(' · ')}. A wrong reading can be put right under the note in the child's Chronicle.</p>` : ''}
    </div>`;
}

// ------------------------------------------------------------------ next lesson

const NEED_WORDS = { newcomer: 'new to the class', shy: 'shy to speak', worry: 'needs a calm start', support: 'learning support', listening: 'instructions', reading: 'reading' };

/** Every box a teacher can tick, so the one counter is right. */
export const planTicks = (p) => [
    ...p.welcome.map((x) => `welcome-${x.id}`), ...p.spotlight.map((x) => `shine-${x.id}`), ...p.focus.map((f) => `focus-${f.id}`),
    ...p.noteGroups.map((x) => `group-${x.id}`), ...p.followUps.map((f) => `follow-${f.id}`), ...p.catchUps.map((x) => `catch-${x.id}`), ...p.buddies.map((b) => `buddy-${b.child.id}`)
];

export function progressText(p, ticks) {
    const all = planTicks(p);
    const done = all.filter((id) => ticks[id]).length;
    return !all.length ? '' : done === all.length ? 'Everything done. Well tended!' : `${done} of ${all.length} done`;
}

export function lessonHtml(g, ticks) {
    if (!g.classReading.size) return emptyHtml('No heroes in this class yet', 'Add students to the class and the plan writes itself.');
    const p = g.plan;
    const face = (id) => { const r = g.students.find((x) => x.id === id); return r ? `<span class="cg-face cg-face--small">${faceHtml(r)}</span>` : ''; };
    const tick = (id, html, who = '') => `<div class="cg-tick"><label><input type="checkbox" data-gh-tick="${esc(id)}"${ticks[id] ? ' checked' : ''}><span class="cg-tick__box">${growMark('check')}</span><span class="cg-sr">Done</span></label>${who ? face(who) : ''}<div class="cg-tick__text">${html}</div></div>`;
    const part = (icon, title, hint, body) => (body ? `<section class="cg-part"><h4>${growIcon(icon)}${title}</h4>${hint ? `<p class="cg-hint">${hint}</p>` : ''}${body}</section>` : '');
    const column = (n, title, body, calm) => `<section class="cg-step cg-step--${n}"><h3 class="cg-step__title"><span aria-hidden="true">${n}</span>${title}</h3><div class="cg-step__body">${body || `<p class="cg-calm">${calm}</p>`}</div></section>`;
    const move = p.classMove ? getTechnique(p.classMove.technique) : null;
    const area = move ? PLAYBOOK_AREAS.find((a) => a.id === move.area) : null;

    const arrive = part('door', 'Welcome back', '', p.welcome.map((x) => tick(`welcome-${x.id}`, `${nameBtn(x)}<small>${x.streak > 1 ? `missed ${x.streak} lessons` : 'missed the last lesson'}</small>`, x.id)).join(''))
        + part('star', 'Catch them shining', 'One star each in the first ten minutes, for something real.', p.spotlight.map((x) => tick(`shine-${x.id}`, `${nameBtn(x)}<small>${x.lessonsWithoutStar ? `${many(x.lessonsWithoutStar, 'lesson')} without a star` : 'quiet lately'}</small>`, x.id)).join(''))
        + part('bulb', 'Words for a warm-up', 'From what your notes say they love.', p.hooks.map((h) => `<div class="cg-hook"><p>${classLogoHtml(h.icon || '')}<b>${esc(h.label)}</b><small>${esc(h.children.join(', '))}</small></p>${h.words.length ? `<p class="cg-hook__words">${h.words.map((w) => `<span>${esc(w)}</span>`).join('')}</p>` : ''}</div>`).join(''));
    const work = part('water', 'Tend first', '', p.focus.map((f) => tick(`focus-${f.id}`, `${esc(f.action).replace(esc(f.first), nameBtn(f))}<small>${esc(f.reason)}</small>`, f.id)).join(''))
        + part('group', 'Ten minutes with a small group', 'The same skill comes up in your notes.', p.noteGroups.map((gr) => tick(`group-${gr.id}`, `<b class="cg-tick__name">${growIcon(gr.icon)}${esc(gr.label)}</b><span class="cg-kids">${gr.members.map((m) => kidChip(m, 'worry')).join('')}</span>${gr.technique ? packetChip(gr.technique) : ''}`)).join(''))
        + part('speech', 'Ask how it is going', 'You wrote these down, then nothing more.', p.followUps.map((f) => tick(`follow-${f.id}`, `${nameBtn(f)}<small>${esc(f.label.toLowerCase())}, ${f.daysAgo} days ago</small><q>${esc(f.quote)}</q>`, f.id)).join(''))
        + part('pages', 'Papers to catch up', '', p.catchUps.map((x) => tick(`catch-${x.id}`, `${nameBtn(x)}<small>${esc(x.papers.slice(0, 2).join(', '))}${x.papers.length > 2 ? ` +${x.papers.length - 2}` : ''}</small>`, x.id)).join(''));
    const seats = part('apart', 'Keep apart', '', p.keepApart.map((k) => `<p class="cg-pair cg-pair--apart">${face(k.a.id)}${nameBtn(k.a)}${growIcon('apart')}${face(k.b.id)}${nameBtn(k.b)}</p>`).join(''))
        + part('people', 'Buddies for pair work', '', p.buddies.map((b) => tick(`buddy-${b.child.id}`, `<span>${nameBtn(b.helper)} with ${nameBtn(b.child)}</span><small>${esc(b.helper.why.toLowerCase())} · ${esc(NEED_WORDS[b.child.need] || b.child.need)}</small>`)).join(''))
        + (p.crews ? `<details class="cg-more"><summary>${growMark('down')}${growIcon('layers')}One task at three levels</summary><p class="cg-hint">Grouped by papers, for one activity. Guilds stay as they are.</p>${p.crews.map((c) => `<div class="cg-crew cg-crew--${c.id}"><p><b>${c.label}</b>${esc(c.hint)}</p><p class="cg-crew__who">${c.members.map((m) => `${nameBtn(m)}<small>${m.avg}%</small>`).join('')}</p>${packetChip(c.technique)}</div>`).join('')}</details>` : '')
        + (p.pairs ? `<details class="cg-more"><summary>${growMark('down')}${growIcon('people')}Partners for the whole class</summary><p class="cg-hint">Stronger papers beside middle ones, so the gap is small enough to help${p.keepApart.length ? '. Nobody you keep apart sits together' : ''}.</p><p class="cg-partners">${p.pairs.map((pair) => `<span>${pair.map(nameBtn).join(' + ')}</span>`).join('')}</p></details>` : '');

    return `<div class="cg-lesson">
        <header class="cg-plan">
            ${growIcon(move ? area?.icon : 'sun')}
            <div class="cg-plan__text"><p class="cg-kicker">${move ? `One thing for everyone, because of ${esc(p.classMove.title.toLowerCase())}` : 'One thing for everyone'}</p><h3>${move ? esc(move.title) : 'Teach the lesson you planned'}</h3><p>${move ? esc(move.how) : 'Nothing in the records asks for a change this week.'}</p></div>
            <div class="cg-plan__acts">${move ? `<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-gh-packet="${move.id}">Why it works</button>` : ''}<button type="button" class="dk-btn dk-btn--sm" data-gh-copy-plan>${growIcon('pages')}Copy the plan</button><p class="cg-progress" aria-live="polite">${progressText(p, ticks)}</p></div>
        </header>
        <div class="cg-steps">
            ${column(1, 'As they come in', arrive, 'Everyone was here and everyone was noticed lately.')}
            ${column(2, 'While they work', work, 'Nobody is urgent. A good lesson to stretch the strongest.')}
            ${column(3, 'Who sits with whom', seats, 'No pairs to think about yet. Notes and papers will suggest some.')}
        </div>
    </div>`;
}

// ------------------------------------------------------------------ advice

export function counselHtml(g, view, { elite, asked }) {
    return `<div class="cg-advice">
        <aside class="cg-almanac">
            <header>${growIcon('book')}<div><h3>The Gardener's Almanac</h3><p>${elite ? 'Advice written for this class' : 'Written advice, part of the Elite plan'}</p></div></header>
            <div class="cg-counsels">${ALMANAC_COUNSELS.map((c) => `
                <button type="button" class="cg-counsel" data-gh-counsel="${c.id}">${growIcon(c.icon)}<span><b>${c.label}</b><small>${c.hint}</small></span>${elite ? '' : deskIcon('lock', 'cg-lock')}</button>`).join('')}
            </div>
            <form class="cg-ask" autocomplete="off"><label for="gh-ask-input">Ask about the class</label><div><input id="gh-ask-input" class="dk-field" type="text" maxlength="300" placeholder="How do I help the quiet ones?"><button type="submit" class="dk-btn dk-btn--gold" aria-label="Ask the Almanac">${growIcon('send')}</button></div></form>
            ${asked.length ? `<div class="cg-asked"><p>Asked today</p>${asked.map((a, i) => `<button type="button" data-gh-asked="${i}">${esc(a.question)}</button>`).join('')}</div>` : ''}
            <p class="cg-hint">It sees numbers and note themes, never your words and nothing about home or health.</p>
        </aside>
        <main class="cg-page" aria-live="polite" tabindex="-1">${ideasHtml(g, view)}</main>
    </div>`;
}

/** The free half: ideas picked for this class, then the whole shelf. */
export function ideasHtml(g, view) {
    const picked = new Map();
    g.classReading.insights.forEach((i) => i.techniques.forEach((id) => { if (!picked.has(id)) picked.set(id, i.title); }));
    g.plan.focus.forEach((f) => { if (f.technique && !picked.has(f.technique)) picked.set(f.technique, f.first); });
    const list = [...picked.entries()].slice(0, 6).map(([id, because]) => ({ t: getTechnique(id), because })).filter((x) => x.t);
    const mine = view.areaFilter === 'mine' && list.length;
    const shown = mine ? list : TECHNIQUES.filter((t) => view.areaFilter === 'all' || view.areaFilter === 'mine' || t.area === view.areaFilter).map((t) => ({ t, because: '' }));
    const filter = (id, label, icon) => { const on = id === (mine ? 'mine' : view.areaFilter === 'mine' ? 'all' : view.areaFilter); return `<button type="button" class="cg-filter${on ? ' is-on' : ''}" data-gh-area="${id}" aria-pressed="${on}">${icon ? growIcon(icon) : ''}${label}</button>`; };
    return `<div class="cg-ideas">
        <header class="cg-ideas__head"><h3>${mine ? 'Ideas picked for this class' : 'The seed drawer'}</h3><p>${mine ? 'Small things to try, matched to what your records show.' : `${many(shown.length, 'idea')} to try. Each takes a few minutes.`}</p></header>
        <div class="cg-filters" role="group" aria-label="Which ideas">${list.length ? filter('mine', 'For this class', 'star') : ''}${filter('all', `All ${TECHNIQUES.length}`, 'box')}${PLAYBOOK_AREAS.map((a) => filter(a.id, a.label, a.icon)).join('')}</div>
        <div class="cg-packets">${shown.map(({ t, because }) => packetCard(t, because)).join('')}</div>
    </div>`;
}

export function almanacPageHtml({ counselId, question, content, createdAt, stale }, g) {
    const counsel = ALMANAC_COUNSELS.find((c) => c.id === counselId);
    const when = createdAt ? new Date(createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
    const again = counsel ? `data-gh-counsel="${counselId}" data-gh-fresh="1"` : `data-gh-question-fresh="${esc(question)}"`;
    return `<article class="cg-entry">
        <header><button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-gh-ideas>${growMark('back')}Ideas</button>${when ? `<p>Written ${when}, shared with the school</p>` : ''}</header>
        <h3>${growIcon(counsel ? counsel.icon : 'speech')}<span>${esc(counsel ? counsel.label : question)}</span></h3>
        ${stale ? `<div class="cg-stale"><p>New records have come in since this page was written.</p><button type="button" class="dk-btn dk-btn--sm" ${again}>${counsel ? 'Write a fresh page' : 'Answer it again'}</button></div>` : ''}
        <div class="cg-entry__text">${linkNames(oracleMarkdown(content), g)}</div>
    </article>`;
}

export const almanacWaitHtml = (text, failed = false) => `<div class="cg-wait${failed ? ' is-failed' : ''}">${failed ? growIcon('rain') : plantArt('planted')}<p>${esc(text)}</p>${failed ? `<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-gh-ideas>Back to the ideas</button>` : ''}</div>`;

// ------------------------------------------------------------------ seed packets

export function packetChip(id) {
    const t = getTechnique(id);
    if (!t) return '';
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<button type="button" class="cg-chip" data-gh-packet="${t.id}">${growIcon(area?.icon)}${esc(t.title)}</button>`;
}

function packetCard(t, because = '') {
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<button type="button" class="cg-packet cg-area--${t.area}" data-gh-packet="${t.id}"><span class="cg-packet__art">${growIcon(area?.icon)}</span><span class="cg-packet__text"><b>${esc(t.title)}</b><span>${esc(t.how)}</span><small>${because ? `For: ${esc(because)}` : esc(area?.label || '')} · ${esc(t.time)}</small></span></button>`;
}

/** The opened packet: what to do, what grows, and where the app helps. */
export function packetWindow(t) {
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<div class="cg-seed cg-area--${t.area}" role="dialog" aria-modal="true" aria-labelledby="cg-seed-title">
        <div class="cg-seed__front">${growIcon(area?.icon)}<p>${esc(area?.label || '')}</p><h3 id="cg-seed-title">${esc(t.title)}</h3><span>${esc(t.time)}</span></div>
        <div class="cg-seed__back">
            <section><h4>What to do</h4><p>${esc(t.how)}</p></section>
            <section><h4>What grows</h4><p>${esc(t.why)}</p></section>
            ${t.tool ? `<section class="cg-seed__tool">${growIcon('tool')}<p><b>In the app:</b> ${esc(t.tool)}</p></section>` : ''}
            <button type="button" class="dk-btn dk-btn--gold" data-gh-close-packet>Got it</button>
        </div>
    </div>`;
}
