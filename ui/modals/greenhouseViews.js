// ui/modals/greenhouseViews.js
// What the Class Chronicle draws, from one reading of the class (features/classGreenhouseCore.mjs
// #buildGreenhouse). No state, no listeners: ui/modals/classGreenhouse.js calls these and handles
// every press through data-gh-* attributes. Every word follows the advice language (tr).
//
//   The class     lanterns on ropes over an evening valley, one for each child: who needs you first,
//                 on their way, shining bright. The same space can show the class moves, the map, the
//                 notes or the numbers. Beside it: one thing for the next lesson, or the chosen child.
//   Next lesson   the plan in the order of a lesson: as they come in, while they work, who sits with whom.
//   Advice        the Oracle's pages for the class (Elite AI) on the left, a page or the free ideas on the right.

import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { dayLabel, needYouFirst, PROFILES, PROFILE_ORDER, ALMANAC_COUNSELS, spreadDots } from '../../features/classGreenhouseCore.mjs';
import { NOTE_DOMAINS } from '../../features/noteLexicon.mjs';
import { TECHNIQUES, PLAYBOOK_AREAS, getTechnique } from '../../features/classGreenhousePlaybook.mjs';
import { oracleMarkdown } from '../../features/scholarFolioCore.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import { powerIconHtml } from '../powerIcons.mjs';
import { growIcon, growMark } from '../growIcons.mjs';
import { deskIcon } from '../deskIcons.mjs';
import { eveningValley, lanternArt } from './greenhouseArt.mjs';
import { tr, labelOf, inSentence, adviceLocale } from '../../features/adviceLanguage.mjs';

/** "1 lesson / 3 lessons", in the advice language. */
const many = (n, en, el) => `${n} ${tr(n === 1 ? en : `${en}s`, n === 1 ? el[0] : el[1])}`;
const LESSONS = ['μάθημα', 'μαθήματα'];
export const faceHtml = (r) => (r.avatar ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : `<span${heroFaceAttr(r.id)}>${esc(r.first.charAt(0))}</span>`);
const nameBtn = (x) => `<button type="button" class="cg-name" data-gh-student="${esc(x.id)}">${esc(x.first)}</button>`;
const heading = (icon, text, extra = '') => `<h3 class="cg-h">${growIcon(icon)}<span>${text}</span>${extra}</h3>`;

/** The word for the class as a whole; the number behind it stays with the numbers. */
export const healthWord = (h) => (h == null ? '' : h >= 75 ? tr('Shining', 'Λάμπει') : h >= 55 ? tr('On its way', 'Ανεβαίνει') : h >= 40 ? tr('Needs care', 'Θέλει φροντίδα') : tr('Needs warmth', 'Θέλει ζεστασιά'));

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
    return `<div class="cg-empty">${eveningValley()}<div class="cg-empty__card">${lanternArt('planted')}<p class="cg-empty__title">${title}</p><p>${text}</p></div></div>`;
}

export const loadingHtml = () => `<div class="cg-empty cg-empty--wait" role="status">${eveningValley()}<div class="cg-empty__card">${lanternArt('planted')}<p class="cg-empty__title">${tr('Lighting the lanterns…', 'Ανάβουν τα φανάρια…')}</p><p>${tr('Reading the last six weeks of stars, papers and notes.', 'Αστέρια, γραπτά και σημειώσεις έξι εβδομάδων.')}</p></div></div>`;

// ------------------------------------------------------------------ the class

export const LOOKS = [
    { id: 'shelves', label: 'Lanterns', labelEl: 'Φανάρια', icon: 'lantern' },
    { id: 'moves', label: 'What to change', labelEl: 'Τι να αλλάξει', icon: 'bulb' },
    { id: 'notes', label: 'Your notes', labelEl: 'Σημειώσεις', icon: 'quill' },
    { id: 'map', label: 'Effort and results', labelEl: 'Προσπάθεια και γραπτά', icon: 'path' },
    { id: 'numbers', label: 'Stars and papers', labelEl: 'Αριθμοί', icon: 'up' }
];

export function classHtml(g, view) {
    if (!g.classReading.size) return emptyHtml(tr('No heroes in this class yet', 'Δεν υπάρχουν ακόμη ήρωες εδώ'), tr('Add students to the class and their lanterns are lit here.', 'Πρόσθεσε μαθητές στην τάξη και θα ανάψουν τα φανάρια τους.'));
    const picked = view.spotId && g.students.some((r) => r.id === view.spotId);
    return `<div class="cg-class${picked ? ' has-child' : ''}">
        <div class="cg-main">
            <section class="cg-look cg-look--${view.look}" aria-label="${labelOf(LOOKS.find((l) => l.id === view.look))}">${lookHtml(g, view)}</section>
            <nav class="cg-looks" aria-label="Look at the class another way">${LOOKS.map((l) => `
                <button type="button" class="cg-lookbtn${l.id === view.look ? ' is-on' : ''}" data-gh-look="${l.id}" aria-pressed="${l.id === view.look}">${growIcon(l.icon)}<span>${labelOf(l)}</span></button>`).join('')}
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

export function shelvesOf(g) {
    const care = needYouFirst(g.students);
    const rest = g.students.filter((r) => !care.includes(r));
    const bloom = rest.filter((r) => r.profile === 'bloom');
    const growing = rest.filter((r) => r.profile !== 'bloom');
    return [
        { id: 'care', label: tr('Need you first', 'Σε χρειάζονται πρώτα'), icon: 'heart', list: care },
        { id: 'growing', label: tr('On their way', 'Στον δρόμο τους'), icon: 'path', list: growing },
        { id: 'bloom', label: tr('Shining bright', 'Λάμπουν δυνατά'), icon: 'sun', list: bloom }
    ].filter((s) => s.list.length);
}

/** One festoon of lanterns. The rope is a parabola, and each lantern hangs where the rope is (--dip 0..1). */
function shelvesHtml(g, view) {
    const PER = typeof matchMedia === 'function' && matchMedia('(min-width: 1181px)').matches ? 10 : 8;
    const ropes = shelvesOf(g).flatMap((s) => {
        const lines = Math.ceil(s.list.length / PER);
        const per = Math.ceil(s.list.length / lines); // thirteen children hang as 7 and 6, never as 10 and 3
        return Array.from({ length: lines }, (_, i) => ({ ...s, first: i === 0, total: s.list.length, list: s.list.slice(i * per, (i + 1) * per) }));
    });
    let k = 0;
    const dip = (i, n) => { const t = (i + 0.5) / n; return (4 * t * (1 - t)).toFixed(3); };
    return `${eveningValley()}<div class="cg-shelves">${ropes.map((s) => `
        <section class="cg-shelf cg-shelf--${s.id}"${s.first ? ` aria-label="${s.label}: ${s.total}"` : ''}>
            <div class="cg-shelf__post">${s.first ? `<span class="cg-shelf__tag">${growIcon(s.icon)}<span>${s.label}</span><b>${s.total}</b></span>` : ''}</div>
            <div class="cg-shelf__row"><svg class="cg-shelf__rope" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 20 100 0"/></svg>${s.list.map((r, i) => `
                <button type="button" class="cg-plant${r.id === view.spotId ? ' is-picked' : ''}" data-gh-student="${esc(r.id)}" aria-pressed="${r.id === view.spotId}" aria-label="${esc(r.name)}: ${PROFILES[r.profile].label}" style="--k:${k++};--dip:${dip(i, s.list.length)}">
                    <span class="cg-plant__pot">${lanternArt(r.profile)}<span class="cg-plant__face">${faceHtml(r)}</span></span>
                    <span class="cg-plant__name">${esc(r.first)}</span>
                </button>`).join('')}
            </div>
        </section>`).join('')}</div>`;
}

/** One clear thing for the next lesson, and the first three children to think of. */
function nextThingHtml(g) {
    const p = g.plan;
    const move = p.classMove ? getTechnique(p.classMove.technique) : null;
    const area = move ? PLAYBOOK_AREAS.find((a) => a.id === move.area) : null;
    const focus = p.focus.slice(0, move ? 3 : 4);
    const thing = move
        ? { icon: area?.icon, title: esc(move.title), text: esc(move.how), why: `${tr('Because', 'Γιατί')}: ${esc(inSentence(p.classMove.title))}` }
        : { icon: 'sun', title: tr('Teach the lesson you planned', 'Κάνε το μάθημα που σχεδίασες'), text: tr('Nothing in the records asks for a change. Give a star to someone you have not noticed for a while.', 'Τίποτα δεν ζητάει αλλαγή. Δώσε ένα αστέρι σε κάποιον που έχεις καιρό να προσέξεις.'), why: '' };
    return `
        <section class="cg-thing">
            <p class="cg-kicker">${tr('One thing for the next lesson', 'Ένα πράγμα για το επόμενο μάθημα')}</p>
            <div class="cg-thing__top">${growIcon(thing.icon)}<h3 class="cg-thing__title">${thing.title}</h3></div>
            <p class="cg-thing__how">${thing.text}</p>
            ${thing.why ? `<p class="cg-thing__why">${thing.why}</p>` : ''}
            <div class="cg-thing__acts">
                <button type="button" class="dk-btn dk-btn--gold dk-btn--sm" data-gh-tab="lesson">${tr('See the whole plan', 'Δες όλο το σχέδιο')}</button>
                ${move ? `<button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-gh-packet="${move.id}">${tr('Why it works', 'Γιατί πετυχαίνει')}</button>` : ''}
            </div>
        </section>
        <section class="cg-first">
            ${heading('heart', tr('Who needs you first', 'Ποιος σε χρειάζεται πρώτα'))}
            ${focus.length ? `<ul class="cg-people">${focus.map((f) => { const r = g.students.find((x) => x.id === f.id); return `
                <li><button type="button" class="cg-person" data-gh-student="${esc(f.id)}"><span class="cg-face">${r ? faceHtml(r) : ''}</span><span class="cg-person__text"><b>${esc(f.first)}</b>${esc(f.action)}</span></button></li>`; }).join('')}</ul>` : '<p class="cg-calm">' + tr('Nobody is urgent this week. A good time to notice the quiet ones.', 'Τίποτα επείγον αυτή την εβδομάδα. Καλή στιγμή να προσέξεις τα ήσυχα παιδιά.') + '</p>'}
        </section>`;
}

/** The chosen child: how they are growing, what the records say, what to do next. */
function childHtml(r) {
    const profile = PROFILES[r.profile];
    const signals = r.signals.slice(0, 4);
    return `
        <article class="cg-child cg-tone--${r.profile}">
            <button type="button" class="cg-child__close" data-gh-unpick aria-label="${tr('Back to the whole class', 'Πίσω σε όλη την τάξη')}">${growMark('close')}</button>
            <header class="cg-child__head"><span class="cg-face cg-face--big">${faceHtml(r)}</span><div><h3 class="cg-child__name">${esc(r.name)}</h3><p class="cg-child__profile">${growIcon(profile.icon)}${esc(profile.label)}</p></div></header>
            <div class="cg-child__scroll">
                <p class="cg-child__meaning">${esc(profile.meaning)}</p>
                ${r.action ? `<div class="cg-child__next"><p class="cg-kicker">${r.signals.some((s) => s.id === 'care') ? tr('Today', 'Σήμερα') : tr('Next lesson', 'Επόμενο μάθημα')}</p><p>${esc(r.action)}</p></div>` : ''}
                ${signals.length ? `<ul class="cg-signals">${signals.map((s) => `<li>${growIcon(s.icon)}<span>${esc(s.text)}${s.quote ? `<q>${esc(s.quote)}</q>` : ''}</span></li>`).join('')}</ul>` : ''}
            </div>
            <footer class="cg-child__foot">
                <button type="button" class="dk-btn dk-btn--gold dk-btn--sm" data-gh-chronicle="${esc(r.id)}">${deskIcon('chronicle')}${tr('Open the Chronicle', 'Άνοιξε το Chronicle')}</button>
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
            <div><p class="cg-move__title">${esc(i.title)}${i.source === 'notes' ? `<span class="cg-from">${growIcon('quill')}${tr('from your notes', 'από τις σημειώσεις σου')}</span>` : ''}</p>
            <p class="cg-move__text">${linkNames(esc(i.text), g)}</p>
            ${i.techniques.length ? `<div class="cg-chips">${i.techniques.map(packetChip).join('')}</div>` : ''}</div>
        </li>`;
    return `<div class="cg-sheet">
        <ol class="cg-moves">${moves.map(item).join('')}</ol>
        ${rest.length ? `<details class="cg-more"><summary>${growMark('down')}${tr('Everything else worth knowing', 'Όλα τα άλλα που αξίζει να ξέρεις')} <b>${rest.length}</b></summary><ul class="cg-moves cg-moves--rest">${rest.map((i) => item(i)).join('')}</ul></details>` : ''}
    </div>`;
}

function numbersHtml(g) {
    const c = g.classReading;
    const trend = (x, unit = '') => (x == null || x === 0 ? '' : `<em class="cg-trend cg-trend--${x > 0 ? 'up' : 'down'}">${x > 0 ? tr('up', 'πάνω') : tr('down', 'κάτω')} ${Math.abs(x)}${unit}</em>`);
    const stat = (icon, value, label, foot = '') => `<div class="cg-stat">${growIcon(icon)}<p><b>${value}</b><span>${label}</span>${foot}</p></div>`;
    return `<div class="cg-sheet">
        <div class="cg-stats">
            ${stat('star', c.stars.perChildRecent ?? '–', tr('stars a child, a lesson', 'αστέρια ανά παιδί, το μάθημα'), trend(c.stars.trend == null ? null : Math.round(c.stars.trend * 100), '%'))}
            ${stat('pages', c.papers.classAvg != null ? `${c.papers.classAvg}%` : '–', tr('papers average', 'μέσος όρος γραπτών'), trend(c.papers.trend, tr(' points', ' μονάδες')))}
            ${stat('door', c.attendance.rate != null ? `${Math.round(c.attendance.rate * 100)}%` : '–', tr('attendance', 'παρουσίες'), c.attendance.worstWeekday ? `<em>${tr('lowest on', 'λιγότερες')} ${c.attendance.worstWeekday.day}</em>` : '')}
            ${stat('quill', tr(`${c.notes.noted} of ${c.size}`, `${c.notes.noted} από ${c.size}`), tr('with a recent note', 'με πρόσφατη σημείωση'))}
        </div>
        <div class="cg-two">
            <section>${heading('star', tr('What the stars are for', 'Γιατί δόθηκαν αστέρια'))}${virtueMixHtml(c.virtueMix, g.students)}</section>
            <section>${heading('pages', tr('Levels in the papers', 'Επίπεδα στα γραπτά'))}${bandsHtml(c.papers)}</section>
        </div>
        ${c.health != null ? `<p class="cg-hint">${tr(`All together the class shines at ${c.health} out of 100, from stars, papers and attendance in the last six weeks.`, `Όλα μαζί, η τάξη λάμπει ${c.health} στα 100, από αστέρια, γραπτά και παρουσίες έξι εβδομάδων.`)}</p>` : ''}
    </div>`;
}

function virtueMixHtml(mix, readings) {
    if (!mix.reduce((t, v) => t + v.stars, 0)) return `<p class="cg-hint">${tr('No stars for a virtue in the last six weeks yet.', 'Κανένα αστέρι για αρετή τις τελευταίες έξι εβδομάδες.')}</p>`;
    return `<ul class="cg-virtues">${mix.map((v) => {
        const top = readings.filter((r) => r.virtues[v.id] > 0).sort((a, b) => b.virtues[v.id] - a.virtues[v.id]).slice(0, 3);
        return `<li class="cg-virtue cg-virtue--${v.id}">${powerIconHtml(v.id)}<div><p><span>${v.label}</span><b>${Math.round(v.share * 100)}%</b></p><span class="cg-bar"><i style="--v:${Math.max(v.share, 0.01)}"></i></span><small>${top.length ? top.map(nameBtn).join(', ') : tr('nobody yet', 'κανείς ακόμη')}</small></div></li>`;
    }).join('')}</ul>`;
}

function bandsHtml(p) {
    if (!p.bands.some((b) => b.count)) return `<p class="cg-hint">${tr('No marked papers yet. Log a test or a dictation and the levels appear.', 'Δεν υπάρχουν βαθμοί ακόμη. Πέρασε ένα τεστ ή μια ορθογραφία και θα φανούν τα επίπεδα.')}</p>`;
    const max = Math.max(1, ...p.bands.map((b) => b.count));
    const foot = [p.testAvg != null ? `${tr('Tests', 'Τεστ')} ${p.testAvg}%` : '', p.dictationAvg != null ? `${tr('Dictations', 'Ορθογραφίες')} ${p.dictationAvg}%` : '', p.last ? `${tr('last', 'τελευταίο')}: “${esc(p.last.title || tr('paper', 'γραπτό'))}” ${p.last.avg}%` : ''].filter(Boolean).join(' · ');
    return `<div class="cg-bands">${p.bands.map((b) => `<div class="cg-band cg-band--${b.id}"><span class="cg-band__col"><i style="--v:${b.count / max}"></i></span><b>${b.count}</b><span>${b.label}</span></div>`).join('')}</div><p class="cg-hint">${foot}</p>`;
}

// ------------------------------------------------------------------ growth map

function mapHtml(g, view) {
    const c = g.classReading;
    return `<div class="cg-sheet cg-sheet--map">
        <p class="cg-hint">${tr('Further right: more stars in lessons. Higher: better papers than the class. Tap a face to see that child.', 'Πιο δεξιά: περισσότερα αστέρια. Πιο ψηλά: καλύτερα γραπτά από την τάξη. Πάτησε ένα πρόσωπο για να δεις το παιδί.')}</p>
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
    return `<svg class="cg-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="${tr('Effort and results of the class', 'Προσπάθεια και γραπτά της τάξης')}">
        <defs><clipPath id="cg-face-clip"><circle r="14"/></clipPath><clipPath id="cg-map-clip"><rect x="${L}" y="${T}" width="${iw}" height="${ih}" rx="18"/></clipPath></defs>
        <g clip-path="url(#cg-map-clip)">${cells}</g>
        ${label('roots', L + 12, T + 20, 'start')}${label('bloom', L + iw - 12, T + 20, 'end')}${label('tending', L + 12, T + ih - 10, 'start')}${label('reaching', L + iw - 12, T + ih - 10, 'end')}
        <text class="cg-axis" x="${L + iw / 2}" y="${H - 9}" text-anchor="middle">${tr('Stars in lessons, more this way', 'Αστέρια στο μάθημα, περισσότερα προς τα εδώ')} →</text>
        <text class="cg-axis" transform="translate(20 ${T + ih / 2}) rotate(-90)" text-anchor="middle">${tr('Papers, better this way', 'Γραπτά, καλύτερα προς τα εδώ')} →</text>
        ${dots}
    </svg>`;
}

// ------------------------------------------------------------------ what the notes say

const toneWord = (tone) => ({ worry: tr('worry', 'ανησυχία'), context: tr('background', 'ιστορικό'), better: tr('getting better', 'βελτιώνεται'), strength: tr('strength', 'δυνατό σημείο') })[tone];

/** One child on a theme row: coloured by tone, heavier when the note said it strongly. */
function kidChip(x, tone) {
    const strong = (x.intensity || 1) >= 2 && tone === 'worry';
    const when = x.last != null ? ` · ${dayLabel(x.last)}` : '';
    const by = x.source === 'ai' ? tr(' · read by the Oracle', ' · διαβάστηκε από το Oracle') : x.source === 'teacher' ? tr(' · set by you', ' · το όρισες εσύ') : '';
    const title = `${toneWord(tone)}${strong ? tr(', said strongly', ', έντονα') : ''}${x.count > 1 ? ` · ${x.count} ${tr('notes', 'σημειώσεις')}` : ''}${x.pattern === 'trait' ? tr(' · a pattern', ' · συχνά') : ''}${when}${by}${x.quote ? `\n“${x.quote}”` : ''}`;
    return `<button type="button" class="cg-kid cg-kid--${tone}${strong ? ' is-strong' : ''}" data-gh-student="${esc(x.id)}" title="${esc(title)}">${esc(x.first)}${x.source === 'ai' ? growIcon('orb') : x.source === 'teacher' ? growIcon('quill') : ''}</button>`;
}

/** One theme: its name, then the children (worries first, then better, then strengths). */
function themeHtml(c) {
    const openTone = c.kind === 'context' ? 'context' : 'worry';
    const chips = [...c.open.map((x) => kidChip(x, openTone)), ...c.improving.map((x) => kidChip(x, 'better')), ...c.strong.map((x) => kidChip(x, 'strength'))];
    const SHOWN = 6;
    return `<li class="cg-theme"><p class="cg-theme__name">${growIcon(c.icon)}${esc(c.label)}</p>
        <div class="cg-kids">${chips.slice(0, SHOWN).join('')}${chips.length > SHOWN ? `<details><summary>+${chips.length - SHOWN}</summary>${chips.slice(SHOWN).join('')}</details>` : ''}</div></li>`;
}

function notesHtml(g, view) {
    const ch = g.classReading.chronicle;
    if (!ch.written) return `<div class="cg-sheet cg-sheet--none">${growIcon('book')}<p class="cg-empty__title">${tr('No notes for this class yet', 'Καμία σημείωση για την τάξη ακόμη')}</p><p>${tr('Write a line or two in a child\'s Chronicle: spelling, shyness, a love of football, who argues with whom. Your notes become groups, buddies and lesson ideas here.', 'Γράψε μία ή δύο γραμμές στο Chronicle ενός παιδιού: ορθογραφία, ντροπή, αγάπη για την μπάλα, ποιος τσακώνεται με ποιον. Εδώ γίνονται ομάδες, ζευγάρια και ιδέες για το μάθημα.')}</p></div>`;
    const t = ch.tone || {};
    const tones = [['worry', tr('worries', 'ανησυχίες')], ['mixed', tr('mixed', 'ανάμεικτες')], ['good', tr('good news', 'καλά νέα')], ['neutral', tr('plain', 'ουδέτερες')]].filter(([k]) => t[k]);
    const mix = ch.languageMix || {};
    const langs = [['el', tr('Greek', 'ελληνικά')], ['en', tr('English', 'αγγλικά')], ['greeklish', 'Greeklish'], ['mixed', tr('mixed', 'ανάμεικτα')]].filter(([k]) => mix[k]).map(([k, label]) => `${mix[k]} ${label}`);
    const round = view.aiRound;
    const facts = [
        langs.length ? `${tr('Read in', 'Διαβάστηκαν')}: ${langs.join(', ')}` : '',
        ch.corrected ? tr(`${ch.corrected} corrected by you`, `${ch.corrected} διορθωμένες από εσένα`) : '',
        ch.aiRead ? tr(`${ch.aiRead} read more deeply by the Oracle`, `${ch.aiRead} διαβασμένες πιο βαθιά από το Oracle`) : '',
        round?.next && round.pending ? tr(`Next deep reading ${esc(round.next)} (${round.pending} waiting)`, `Επόμενη βαθιά ανάγνωση ${esc(round.next)} (${round.pending} περιμένουν)`) : ''
    ].filter(Boolean);
    // Feelings stay in their own group: a highlight is for a small-group move, never a group of anxious children.
    const shared = ch.clusters.filter((c) => c.kind !== 'context' && c.kind !== 'strength' && c.group !== 'wellbeing' && c.open.length >= 2).slice(0, 3);
    const byDomain = new Map(NOTE_DOMAINS.map((d) => [d.id, []]));
    ch.clusters.forEach((c) => byDomain.get(c.domain === 'background' ? 'feelings' : c.domain)?.push(c));
    const columns = NOTE_DOMAINS.filter((d) => d.id !== 'background' && byDomain.get(d.id).length);
    const ROWS = 4;
    const block = (icon, label, items) => (items ? `<div class="cg-fact">${growIcon(icon)}<div><h4>${label}</h4><p>${items}</p></div></div>` : '');
    const duo = (x) => `<span class="cg-duo">${nameBtn({ id: x.a, first: x.aFirst })} ${tr('and', 'και')} ${nameBtn({ id: x.b, first: x.bFirst })}</span>`;
    return `<div class="cg-sheet">
        <div class="cg-notes__top">
            <p class="cg-notes__count"><b>${ch.written}</b> ${ch.written === 1 ? tr('note', 'σημείωση') : tr('notes', 'σημειώσεις')}</p>
            ${ch.recent && tones.length ? `<div class="cg-tones"><div class="cg-tones__bar" role="img" aria-label="${tr('Last six weeks', 'Τελευταίες έξι εβδομάδες')}: ${tones.map(([k, l]) => `${t[k]} ${l}`).join(', ')}">${tones.map(([k]) => `<i class="is-${k}" style="flex-grow:${t[k]}"></i>`).join('')}</div><p>${tones.map(([k, l]) => `<span class="is-${k}"><i></i>${t[k]} ${l}</span>`).join('')}</p></div>` : ''}
        </div>
        ${shared.length ? `<div class="cg-shared">${shared.map((c) => `
            <article class="cg-share"><p class="cg-share__title">${growIcon(c.icon)}<span>${esc(c.label)}<small>${tr(`shared by ${c.open.length}`, `σε ${c.open.length} παιδιά`)}</small></span></p>
            <div class="cg-kids">${c.open.slice(0, 6).map((x) => kidChip(x, 'worry')).join('')}${c.open.length > 6 ? `<span class="cg-plus">+${c.open.length - 6}</span>` : ''}</div>
            ${c.techniques[0] ? packetChip(c.techniques[0]) : ''}</article>`).join('')}</div>` : ''}
        ${columns.length ? `<div class="cg-domains">${columns.map((d) => {
        const rows = byDomain.get(d.id);
        return `<section class="cg-domain"><h4>${growIcon(d.icon)}${esc(labelOf(d))}</h4><ul>${rows.slice(0, ROWS).map(themeHtml).join('')}</ul>
            ${rows.length > ROWS ? `<details class="cg-more"><summary>${growMark('down')}${rows.length - ROWS} ${tr('more', 'ακόμη')}</summary><ul>${rows.slice(ROWS).map(themeHtml).join('')}</ul></details>` : ''}</section>`;
    }).join('')}</div>` : `<p class="cg-hint">${tr('The notes so far do not name a clear pattern yet.', 'Οι σημειώσεις δεν δείχνουν ακόμη κάτι κοινό.')}</p>`}
        <p class="cg-key"><span class="cg-kid cg-kid--worry">${toneWord('worry')}</span><span class="cg-kid cg-kid--better">${toneWord('better')}</span><span class="cg-kid cg-kid--strength">${toneWord('strength')}</span>${tr('Rest on a name to see your own words.', 'Στάσου σε ένα όνομα για να δεις τα δικά σου λόγια.')}</p>
        <div class="cg-facts">
            ${block('heart', tr('What they love', 'Τι αγαπούν'), ch.interests.slice(0, 6).map((i) => `<span class="cg-like">${classLogoHtml(i.icon || '')}${esc(labelOf(i))} <small>${i.children.map((x) => esc(x.first)).join(', ')}</small></span>`).join(''))}
            ${block('apart', tr('Keep apart', 'Χωριστά'), ch.friction.slice(0, 4).map(duo).join(''))}
            ${block('people', tr('Good together', 'Καλά μαζί'), ch.warm.slice(0, 4).map(duo).join(''))}
            ${block('speech', tr('Ask how it is going', 'Ρώτα πώς πάει'), ch.followUps.map((f) => `<span class="cg-duo">${nameBtn(f)} <small>${esc(inSentence(f.label))}, ${daysAgo(f.daysAgo)}</small></span>`).join(''))}
            ${block('quill', tr('No note yet', 'Χωρίς σημείωση'), ch.unwritten.slice(0, 10).map(nameBtn).join(', ') + (ch.unwritten.length > 10 ? ` +${ch.unwritten.length - 10}` : ''))}
        </div>
        ${facts.length ? `<p class="cg-hint">${facts.join(' · ')}. ${tr('A wrong reading can be put right under the note in the child\'s Chronicle.', 'Μια λάθος ανάγνωση διορθώνεται κάτω από τη σημείωση, στο Chronicle του παιδιού.')}</p>` : ''}
    </div>`;
}

// ------------------------------------------------------------------ next lesson

const daysAgo = (n) => tr(`${n} days ago`, `πριν από ${n} μέρες`);
const needWord = (id) => tr(...({
    newcomer: ['new to the class', 'νέο στην τάξη'], shy: ['shy to speak', 'ντρέπεται να μιλήσει'], worry: ['needs a calm start', 'θέλει ήρεμη αρχή'],
    support: ['learning support', 'υποστήριξη'], listening: ['instructions', 'οδηγίες'], reading: ['reading', 'ανάγνωση']
}[id] || [id, id]));

/** Every box a teacher can tick, so the one counter is right. */
export const planTicks = (p) => [
    ...p.welcome.map((x) => `welcome-${x.id}`), ...p.spotlight.map((x) => `shine-${x.id}`), ...p.focus.map((f) => `focus-${f.id}`),
    ...p.noteGroups.map((x) => `group-${x.id}`), ...p.followUps.map((f) => `follow-${f.id}`), ...p.catchUps.map((x) => `catch-${x.id}`), ...p.buddies.map((b) => `buddy-${b.child.id}`)
];

export function progressText(p, ticks) {
    const all = planTicks(p);
    const done = all.filter((id) => ticks[id]).length;
    return !all.length ? '' : done === all.length ? tr('Everything done. Every lantern is lit!', 'Όλα έγιναν. Όλα τα φανάρια φέγγουν!') : tr(`${done} of ${all.length} done`, `${done} από ${all.length} έγιναν`);
}

export function lessonHtml(g, ticks) {
    if (!g.classReading.size) return emptyHtml(tr('No heroes in this class yet', 'Δεν υπάρχουν ακόμη ήρωες εδώ'), tr('Add students to the class and the plan writes itself.', 'Πρόσθεσε μαθητές και το σχέδιο γράφεται μόνο του.'));
    const p = g.plan;
    const face = (id) => { const r = g.students.find((x) => x.id === id); return r ? `<span class="cg-face cg-face--small">${faceHtml(r)}</span>` : ''; };
    const tick = (id, html, who = '') => `<div class="cg-tick"><label><input type="checkbox" data-gh-tick="${esc(id)}"${ticks[id] ? ' checked' : ''}><span class="cg-tick__box">${growMark('check')}</span><span class="cg-sr">${tr('Done', 'Έγινε')}</span></label>${who ? face(who) : ''}<div class="cg-tick__text">${html}</div></div>`;
    const part = (icon, title, hint, body) => (body ? `<section class="cg-part"><h4>${growIcon(icon)}${title}</h4>${hint ? `<p class="cg-hint">${hint}</p>` : ''}${body}</section>` : '');
    const column = (n, title, body, calm) => `<section class="cg-step cg-step--${n}"><h3 class="cg-step__title"><span aria-hidden="true">${n}</span>${title}</h3><div class="cg-step__body">${body || `<p class="cg-calm">${calm}</p>`}</div></section>`;
    const move = p.classMove ? getTechnique(p.classMove.technique) : null;
    const area = move ? PLAYBOOK_AREAS.find((a) => a.id === move.area) : null;

    const arrive = part('door', tr('Welcome back', 'Καλωσόρισμα'), '', p.welcome.map((x) => tick(`welcome-${x.id}`, `${nameBtn(x)}<small>${x.streak > 1 ? tr(`missed ${x.streak} lessons`, `έλειψε ${x.streak} μαθήματα`) : tr('missed the last lesson', 'έλειπε στο προηγούμενο')}</small>`, x.id)).join(''))
        + part('star', tr('Catch them shining', 'Βρες τη στιγμή που λάμπουν'), tr('One star each in the first ten minutes, for something real.', 'Ένα αστέρι στο καθένα στα πρώτα δέκα λεπτά, για κάτι αληθινό.'), p.spotlight.map((x) => tick(`shine-${x.id}`, `${nameBtn(x)}<small>${x.lessonsWithoutStar ? `${many(x.lessonsWithoutStar, 'lesson', LESSONS)} ${tr('without a star', 'χωρίς αστέρι')}` : tr('quiet lately', 'ησυχία τελευταία')}</small>`, x.id)).join(''))
        + part('bulb', tr('Words for a warm-up', 'Λέξεις για ζέσταμα'), tr('From what your notes say they love.', 'Από όσα αγαπούν, κατά τις σημειώσεις σου.'), p.hooks.map((h) => `<div class="cg-hook"><p>${classLogoHtml(h.icon || '')}<b>${esc(h.label)}</b><small>${esc(h.children.join(', '))}</small></p>${h.words.length ? `<p class="cg-hook__words">${h.words.map((w) => `<span>${esc(w)}</span>`).join('')}</p>` : ''}</div>`).join(''));
    const work = part('heart', tr('Need you first', 'Σε χρειάζονται πρώτα'), '', p.focus.map((f) => tick(`focus-${f.id}`, `${f.action.includes(f.first) ? esc(f.action).replace(esc(f.first), nameBtn(f)) : `${nameBtn(f)}: ${esc(inSentence(f.action))}`}<small>${esc(f.reason)}</small>`, f.id)).join(''))
        + part('group', tr('Ten minutes with a small group', 'Δέκα λεπτά με μικρή ομάδα'), tr('The same skill comes up in your notes.', 'Η ίδια δεξιότητα εμφανίζεται στις σημειώσεις.'), p.noteGroups.map((gr) => tick(`group-${gr.id}`, `<b class="cg-tick__name">${growIcon(gr.icon)}${esc(gr.label)}</b>${gr.slip ? `<small class="cg-slip"><b>${esc(gr.slip.label)}</b> ${esc(gr.slip.move)}</small>` : ''}<span class="cg-kids">${gr.members.map((m) => kidChip(m, 'worry')).join('')}</span>${gr.technique ? packetChip(gr.technique) : ''}`)).join(''))
        + part('speech', tr('Ask how it is going', 'Ρώτα πώς πάει'), tr('You wrote these down, then nothing more.', 'Τα έγραψες και μετά τίποτα.'), p.followUps.map((f) => tick(`follow-${f.id}`, `${nameBtn(f)}<small>${esc(inSentence(f.label))}, ${daysAgo(f.daysAgo)}</small><q>${esc(f.quote)}</q>`, f.id)).join(''))
        + part('pages', tr('Papers to catch up', 'Γραπτά που λείπουν'), '', p.catchUps.map((x) => tick(`catch-${x.id}`, `${nameBtn(x)}<small>${esc(x.papers.slice(0, 2).join(', '))}${x.papers.length > 2 ? ` +${x.papers.length - 2}` : ''}</small>`, x.id)).join(''));
    const seats = part('apart', tr('Keep apart', 'Χωριστά'), '', p.keepApart.map((k) => `<p class="cg-pair cg-pair--apart">${face(k.a.id)}${nameBtn(k.a)}${growIcon('apart')}${face(k.b.id)}${nameBtn(k.b)}</p>`).join(''))
        + part('people', tr('Buddies for pair work', 'Βοηθοί στα ζευγάρια'), '', p.buddies.map((b) => tick(`buddy-${b.child.id}`, `<span>${nameBtn(b.helper)} ${tr('with', 'με')} ${nameBtn(b.child)}</span><small>${esc(inSentence(b.helper.why))} · ${esc(needWord(b.child.need))}</small>`)).join(''))
        + (p.crews ? `<details class="cg-more"><summary>${growMark('down')}${growIcon('layers')}${tr('One task at three levels', 'Μία άσκηση σε τρία επίπεδα')}</summary><p class="cg-hint">${tr('Grouped by papers, for one activity. Guilds stay as they are.', 'Με βάση τα γραπτά, για μία άσκηση. Τα guilds μένουν όπως είναι.')}</p>${p.crews.map((c) => `<div class="cg-crew cg-crew--${c.id}"><p><b>${c.label}</b>${esc(c.hint)}</p><p class="cg-crew__who">${c.members.map((m) => `${nameBtn(m)}<small>${m.avg}%</small>`).join('')}</p>${packetChip(c.technique)}</div>`).join('')}</details>` : '')
        + (p.pairs ? `<details class="cg-more"><summary>${growMark('down')}${growIcon('people')}${tr('Partners for the whole class', 'Ζευγάρια για όλη την τάξη')}</summary><p class="cg-hint">${tr('Stronger papers beside middle ones, so the gap is small enough to help.', 'Δυνατά γραπτά δίπλα σε μεσαία, ώστε η απόσταση να βοηθάει.')}${p.keepApart.length ? tr(' Nobody you keep apart sits together.', ' Όσοι πρέπει να είναι χωριστά δεν κάθονται μαζί.') : ''}</p><p class="cg-partners">${p.pairs.map((pair) => `<span>${pair.map(nameBtn).join(' + ')}</span>`).join('')}</p></details>` : '');

    return `<div class="cg-lesson">
        <header class="cg-plan">
            ${growIcon(move ? area?.icon : 'sun')}
            <div class="cg-plan__text"><p class="cg-kicker">${tr('One thing for everyone', 'Ένα πράγμα για όλους')}${move ? `. ${tr('Because', 'Γιατί')}: ${esc(inSentence(p.classMove.title))}` : ''}</p><h3>${move ? esc(move.title) : tr('Teach the lesson you planned', 'Κάνε το μάθημα που σχεδίασες')}</h3><p>${move ? esc(move.how) : tr('Nothing in the records asks for a change this week.', 'Τίποτα δεν ζητάει αλλαγή αυτή την εβδομάδα.')}</p></div>
            <div class="cg-plan__acts">${move ? `<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-gh-packet="${move.id}">${tr('Why it works', 'Γιατί πετυχαίνει')}</button>` : ''}<button type="button" class="dk-btn dk-btn--sm" data-gh-copy-plan>${growIcon('pages')}${tr('Copy the plan', 'Αντιγραφή')}</button><p class="cg-progress" aria-live="polite">${progressText(p, ticks)}</p></div>
        </header>
        <div class="cg-steps">
            ${column(1, tr('As they come in', 'Όταν μπαίνουν'), arrive, tr('Everyone was here and everyone was noticed lately.', 'Ήρθαν όλοι και τους πρόσεξες όλους τελευταία.'))}
            ${column(2, tr('While they work', 'Όσο δουλεύουν'), work, tr('Nobody is urgent. A good lesson to stretch the strongest.', 'Τίποτα επείγον. Καλό μάθημα για να δώσεις προκλήσεις.'))}
            ${column(3, tr('Who sits with whom', 'Ποιος κάθεται με ποιον'), seats, tr('No pairs to think about yet. Notes and papers will suggest some.', 'Δεν υπάρχουν ζευγάρια ακόμη. Θα τα προτείνουν οι σημειώσεις και τα γραπτά.'))}
        </div>
    </div>`;
}

// ------------------------------------------------------------------ advice

export function counselHtml(g, view, { elite, asked }) {
    return `<div class="cg-advice">
        <aside class="cg-almanac">
            <header>${growIcon('orb')}<div><h3>${tr('Ask the Oracle', 'Ρώτα το Oracle')}</h3><p>${elite ? tr('Pages written for this whole class', 'Σελίδες γραμμένες για όλη την τάξη') : tr('Written pages, part of the Elite plan', 'Γραπτές σελίδες, με το Elite')}</p></div></header>
            <div class="cg-counsels">${ALMANAC_COUNSELS.map((c) => `
                <button type="button" class="cg-counsel" data-gh-counsel="${c.id}">${growIcon(c.icon)}<span><b>${labelOf(c)}</b><small>${tr(c.hint, c.hintEl)}</small></span>${elite ? '' : deskIcon('lock', 'cg-lock')}</button>`).join('')}
            </div>
            <form class="cg-ask" autocomplete="off"><label for="gh-ask-input">${tr('Your own question', 'Δική σου ερώτηση')}</label><div><input id="gh-ask-input" class="dk-field" type="text" maxlength="300" placeholder="${tr('How do I help the quiet ones?', 'Πώς βοηθάω τα ήσυχα παιδιά;')}"><button type="submit" class="dk-btn dk-btn--gold" aria-label="${tr('Ask the Oracle', 'Ρώτα το Oracle')}">${growIcon('send')}</button></div></form>
            ${asked.length ? `<div class="cg-asked"><p>${tr('Asked today', 'Σημερινές ερωτήσεις')}</p>${asked.map((a, i) => `<button type="button" data-gh-asked="${i}">${esc(a.question)}</button>`).join('')}</div>` : ''}
            <p class="cg-hint">${tr('It sees numbers and note themes, never your words and nothing about home or health.', 'Βλέπει αριθμούς και θέματα, ποτέ τα λόγια σου και τίποτα για το σπίτι ή την υγεία.')}</p>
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
        <header class="cg-ideas__head"><h3>${mine ? tr('Ideas picked for this class', 'Ιδέες διαλεγμένες για αυτή την τάξη') : tr('All the ideas', 'Όλες οι ιδέες')}</h3><p>${mine ? tr('Small things to try, matched to what your records show.', 'Μικρά πράγματα για δοκιμή, ταιριασμένα με όσα δείχνουν τα στοιχεία.') : tr(`${many(shown.length, 'idea', ['', ''])} to try. Each takes a few minutes.`, `${shown.length} ιδέες για δοκιμή. Θέλουν λίγα λεπτά η καθεμία.`)}</p></header>
        <div class="cg-filters" role="group" aria-label="${tr('Which ideas', 'Ποιες ιδέες')}">${list.length ? filter('mine', tr('For this class', 'Για την τάξη'), 'star') : ''}${filter('all', `${tr('All', 'Όλες')} ${TECHNIQUES.length}`, 'box')}${PLAYBOOK_AREAS.map((a) => filter(a.id, a.label, a.icon)).join('')}</div>
        <div class="cg-packets">${shown.map(({ t, because }) => packetCard(t, because)).join('')}</div>
    </div>`;
}

export function almanacPageHtml({ counselId, question, content, createdAt, stale }, g) {
    const counsel = ALMANAC_COUNSELS.find((c) => c.id === counselId);
    const when = createdAt ? new Date(createdAt).toLocaleDateString(adviceLocale(), { day: 'numeric', month: 'long' }) : '';
    const again = counsel ? `data-gh-counsel="${counselId}" data-gh-fresh="1"` : `data-gh-question-fresh="${esc(question)}"`;
    return `<article class="cg-entry">
        <header><button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-gh-ideas>${growMark('back')}${tr('Ideas', 'Ιδέες')}</button>${when ? `<p>${tr(`Written ${when}, shared with the school`, `Γράφτηκε ${when}, κοινή για το σχολείο`)}</p>` : ''}</header>
        <h3>${growIcon(counsel ? counsel.icon : 'speech')}<span>${esc(counsel ? labelOf(counsel) : question)}</span></h3>
        ${stale ? `<div class="cg-stale"><p>${tr('New records have come in since this page was written.', 'Από τότε που γράφτηκε, ήρθαν νέα στοιχεία.')}</p><button type="button" class="dk-btn dk-btn--sm" ${again}>${counsel ? tr('Write a fresh page', 'Γράψε νέα σελίδα') : tr('Answer it again', 'Απάντησε ξανά')}</button></div>` : ''}
        <div class="cg-entry__text">${linkNames(oracleMarkdown(content), g)}</div>
    </article>`;
}

export const almanacWaitHtml = (text, failed = false) => `<div class="cg-wait${failed ? ' is-failed' : ''}">${failed ? growIcon('rain') : lanternArt('planted')}<p>${esc(text)}</p>${failed ? `<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-gh-ideas>${tr('Back to the ideas', 'Πίσω στις ιδέες')}</button>` : ''}</div>`;

// ------------------------------------------------------------------ teaching ideas

export function packetChip(id) {
    const t = getTechnique(id);
    if (!t) return '';
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<button type="button" class="cg-chip" data-gh-packet="${t.id}">${growIcon(area?.icon)}${esc(t.title)}</button>`;
}

function packetCard(t, because = '') {
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<button type="button" class="cg-packet cg-area--${t.area}" data-gh-packet="${t.id}"><span class="cg-packet__art">${growIcon(area?.icon)}</span><span class="cg-packet__text"><b>${esc(t.title)}</b><span>${esc(t.how)}</span><small>${because ? `${tr('For', 'Για')}: ${esc(because)}` : esc(area?.label || '')} · ${esc(t.time)}</small></span></button>`;
}

/** The opened idea: what to do, why it works, and where the app helps. */
export function packetWindow(t) {
    const area = PLAYBOOK_AREAS.find((a) => a.id === t.area);
    return `<div class="cg-seed cg-area--${t.area}" role="dialog" aria-modal="true" aria-labelledby="cg-seed-title">
        <div class="cg-seed__front">${growIcon(area?.icon)}<p>${esc(area?.label || '')}</p><h3 id="cg-seed-title">${esc(t.title)}</h3><span>${esc(t.time)}</span></div>
        <div class="cg-seed__back">
            <section><h4>${tr('What to do', 'Τι κάνεις')}</h4><p>${esc(t.how)}</p></section>
            <section><h4>${tr('Why it works', 'Γιατί πετυχαίνει')}</h4><p>${esc(t.why)}</p></section>
            ${t.tool ? `<section class="cg-seed__tool">${growIcon('tool')}<p><b>${tr('In the app', 'Στην εφαρμογή')}:</b> ${esc(t.tool)}</p></section>` : ''}
            <button type="button" class="dk-btn dk-btn--gold" data-gh-close-packet>${tr('Got it', 'Εντάξει')}</button>
        </div>
    </div>`;
}
