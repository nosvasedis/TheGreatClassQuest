// Home's words, tools and cards (computer and phone): the one next step, the
// school's numbers, the round tool buttons with the rest in a tray, and the storybook cards.
// The drawings are features/homeCharms.mjs.
// Pure markup from plain facts (features/homeSchoolFacts.mjs), styled by styles/home_village.css.
import { QUEST_MAP_ZONES } from './questMapZones.mjs';
import { PORTAL_SWIRL } from './questArt/questCrests.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';
import { formatCount } from './homeSchoolFacts.mjs';
import { charmHtml } from './homeCharms.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';
import { dayCharmHtml } from '../ui/dayCharms.mjs';

const STEP_CHARM = { now: 'lantern', next: 'hourglass', tell: 'quill', done: 'crown', rest: 'cottage', before: 'hourglass', roll: 'lantern', stars: 'star' };

/** The one next thing to do, with its green button. */
export function nextStepHtml(step, classId = '') {
    if (!step) return '';
    const cls = step.cls;
    const words = cls
        ? `<b><span aria-hidden="true">${classLogoHtml(cls.logo || '📚')}</span> ${esc(cls.name)}</b><small>${esc(step.lead)}${step.detail ? ` · ${esc(step.detail)}` : ''}</small>`
        : `<b>${esc(step.lead)}</b>${step.detail ? `<small>${esc(step.detail)}</small>` : ''}`;
    return `<div class="hv-next${step.button ? '' : ' is-plain'}" data-morph-key="next" data-step="${esc(step.kind)}">${charmHtml(STEP_CHARM[step.kind] || 'star')}<p class="hv-next__words">${words}</p>${step.button
        ? `<button type="button" class="hv-next__go shortcut-action-btn" data-action="open-${esc(step.act)}" data-id="${esc(cls?.id || classId)}">${esc(step.button)}</button>` : ''}</div>`;
}

const MEDALS = [
    { key: 'todayStars', tone: 'amber', words: () => 'stars today', more: (n) => (n.todayHeroes ? `${n.todayHeroes} ${n.todayHeroes === 1 ? 'hero' : 'heroes'} earned them` : '') },
    { key: 'monthStars', tone: 'sapphire', words: () => 'stars this month' },
    { key: 'heroes', tone: 'emerald', words: (n) => (n.heroes === 1 ? 'hero at school' : 'heroes at school') },
    { key: 'gold', tone: 'amethyst', words: () => 'gold in the treasury' }
];

/** The school's numbers, each on its own jewel in a gilt frame. */
export function schoolMedalsHtml(numbers) {
    return `<ul class="hv-medals" data-morph-key="medals" aria-label="The school's numbers">${MEDALS.map((m) => `
        <li class="hv-medal" data-tone="${m.tone}"${m.more?.(numbers) ? ` title="${esc(m.more(numbers))}"` : ''}>${charmHtml(m.key)}<span class="hv-medal__words"><b class="font-title">${formatCount(numbers[m.key])}</b><small>${esc(m.words(numbers))}</small></span></li>`).join('')}</ul>`;
}

/** A tool's enamel button face with its charm (its old icon stands in when nothing is drawn for it). */
const gemHtml = (t) => `<span class="hv-gem" data-tone="${esc(t.tone)}" aria-hidden="true">${charmHtml(t.id, { fallback: `<i class="fas ${esc(t.icon)}"></i>` })}</span>`;

const toolAttrs = (t, league = '') => (t.buttonId ? `id="${esc(t.buttonId)}"` : `data-action="${esc(t.action)}" data-id="${esc(t.classId || '')}" data-subtab="${esc(t.subtab || '')}" data-league="${esc(t.scoped ? league : '')}"`);

const orbHtml = (t, league) => `<button type="button" class="hv-orb${t.buttonId ? '' : ' shortcut-action-btn'}${t.shine ? ' is-shining' : ''}" ${toolAttrs(t, league)} title="${esc(t.hint)}">${gemHtml(t)}<span class="hv-orb__label">${esc(t.label)}</span></button>`;
const moreOrbHtml = (open) => `<button type="button" class="hv-orb hv-orb--more" data-home-more aria-expanded="${open}" aria-controls="home-more-tools">${gemHtml({ id: 'more', tone: 'bronze', icon: 'fa-ellipsis' })}<span class="hv-orb__label">More</span></button>`;
const trayHtml = (rest, { league, open }) => (rest.length ? `<div class="hv-tray" id="home-more-tools" style="--cols:${Math.min(3, rest.length)}"${open ? '' : ' hidden'}>${rest.map((t, i) => `<button type="button" class="hv-tray__tool shortcut-action-btn" style="--i:${i}" ${toolAttrs(t, league)}>${gemHtml(t)}<span><b>${esc(t.label)}</b><small>${esc(t.hint)}</small></span></button>`).join('')}</div>` : '');

/**
 * A few big round buttons; everything else waits in the tray behind "More".
 * `front` names the ids that stay out, in order.
 */
export function toolOrbsHtml(tools, { front = [], league = '', open = false } = {}) {
    const out = front.map((id) => tools.find((t) => t.id === id)).filter(Boolean);
    const rest = tools.filter((t) => !out.includes(t));
    return { orbs: `<div class="hv-orbs" data-morph-key="orbs">${out.map((t) => orbHtml(t, league)).join('')}${rest.length ? moreOrbHtml(open) : ''}</div>`, tray: trayHtml(rest, { league, open }) };
}

/**
 * The computer's tools, standing at the two edges of the village where nothing is hidden behind them.
 * `left` and `right` name ids in order of choice; each side takes the first `room` it finds, and "More" closes the right.
 */
export function toolEdgesHtml(tools, { left = [], right = [], room = 4, league = '', open = false } = {}) {
    const pick = (ids, n) => ids.map((id) => tools.find((t) => t.id === id)).filter(Boolean).slice(0, n);
    const a = pick(left, room); const b = pick(right.filter((id) => !a.some((t) => t.id === id)), room - 1);
    const rest = tools.filter((t) => !a.includes(t) && !b.includes(t));
    const side = (key, inner) => `<div class="hv-orbs" data-morph-key="orbs-${key}">${inner}</div>`;
    return { left: side('left', a.map((t) => orbHtml(t, league)).join('')), right: side('right', b.map((t) => orbHtml(t, league)).join('') + (rest.length ? moreOrbHtml(open) : '')), tray: trayHtml(rest, { league, open }) };
}

/** A card's velvet ribbon: its drawing and its name. */
const ribbonTitle = (charm, words) => `<h3 class="hv-card__title">${charmHtml(charm)}<span>${words}</span></h3>`;

/** The window at the top of a card: a piece of the painted village (`landHtml`), under the same sky. */
const cardScene = (landHtml) => (landHtml ? `<div class="hv-card__scene" aria-hidden="true">${landHtml}</div>` : '');

const RACE_STOPS = QUEST_MAP_ZONES.filter((z) => z.minPercent > 0).map((z) => `<span class="hv-track__stop" data-zone="${z.id}" style="--at:${z.minPercent / 100}"></span>`).join('');

/** The race to the Crystal Portal, past the map's own milestones: each class against its own goal, so small and big classes race fairly. */
export function raceCardHtml(rows, { landHtml = '' } = {}) {
    const body = rows.length ? `<ol class="hv-race">${rows.map((r) => `
        <li class="${r.mine ? 'is-mine' : ''}${r.percent >= 100 ? ' is-home' : ''}"><span class="hv-race__place" data-place="${r.place}">${r.place}</span><span class="hv-race__name">${esc(r.name)}${r.mine ? '<small>yours</small>' : ''}</span><b>${r.percent}%</b>
            <span class="hv-track" style="--share:${Math.min(1, r.percent / 100).toFixed(3)}" aria-hidden="true"><span class="hv-bar"><i></i></span><span class="hv-track__run"><span class="hv-track__rider">${classLogoHtml(r.logo || '📚')}</span></span>${RACE_STOPS}<img class="hv-track__end" src="${r.percent >= 100 ? PORTAL_SWIRL.open : PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async"></span></li>`).join('')}</ol>`
        : '<p class="hv-card__quiet">The race starts with the first stars of the month.</p>';
    return `<section class="hv-card hv-card--race">${cardScene(landHtml)}${ribbonTitle('flags', 'The race to the Portal')}<div class="hv-card__body">${body}</div></section>`;
}

/** A diary page's own picture, when it has one that is finished. */
const diaryPicture = (log) => (['removed', 'failed', 'generating'].includes(log?.artworkStatus) ? '' : log?.imageUrl || log?.imageBase64 || '');

/** The diary's own paragraphs, each with air around it (the diary text keeps them as line breaks). */
export const storyParagraphs = (html = '') => html.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${p}</p>`).join('');

/** A story too long to show whole at first. */
export const isLongStory = (textHtml = '') => textHtml.replace(/<[^>]*>/g, '').length > 420;

/** The newest diary page, as this week's story. `textHtml` is already safe markup. */
export function storyCardHtml(story, textHtml = '', { landHtml = '', open = false } = {}) {
    if (!story) return `<section class="hv-card hv-card--story">${cardScene(landHtml)}${ribbonTitle('book', "This week's story")}<div class="hv-card__body"><p class="hv-card__quiet">No diary page yet this week. The first one will be told here.</p></div></section>`;
    const { cls, log, date } = story;
    const picture = diaryPicture(log);
    const long = isLongStory(textHtml);
    return `<section class="hv-card hv-card--story${open ? ' is-told' : ''}">${picture ? `<div class="hv-card__scene hv-card__scene--photo" aria-hidden="true"><img src="${esc(picture)}" alt="" loading="lazy" decoding="async"></div>` : cardScene(landHtml)}${ribbonTitle('book', "This week's story")}
        <div class="hv-card__body"><p class="hv-card__by"><span aria-hidden="true">${classLogoHtml(cls.logo || '📚')}</span> ${esc(cls.name)} · ${esc(date.toLocaleDateString('en-GB', { weekday: 'long' }))}</p>
        <div class="hv-story${long ? ' is-long' : ''}" id="home-story" data-dt="home:${esc(log.id)}">${textHtml}</div>${long ? `<button type="button" class="hv-story__more" data-home-story aria-controls="home-story" aria-expanded="${open}">${open ? 'Fold the page' : 'Read the whole page'}</button>` : ''}</div></section>`;
}

const LANTERNS = 14;
const DAY_MS = 86400000;

/** The next two weeks as lanterns on a string; the days with something coming are lit. */
function garlandHtml(items, now) {
    const lit = new Map();
    items.forEach((x) => { if (x.inDays < LANTERNS) { const d = Math.max(0, x.inDays); if (!lit.has(d)) lit.set(d, x); } });
    // Two swags from three nails: how far each lantern hangs down (0 to 1).
    const sag = (d) => Math.sin((((d + 0.5) / LANTERNS * 2) % 1) * Math.PI);
    return `<div class="hv-garland" aria-hidden="true"><svg viewBox="0 0 200 40" preserveAspectRatio="none"><path d="M0 4Q50 40 100 4Q150 40 200 4" pathLength="1"/></svg>${Array.from({ length: LANTERNS }, (_, d) => {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
        const what = lit.get(d);
        return `<span class="hv-lamp${what ? ' is-lit' : ''}${d === 0 ? ' is-today' : ''}" style="--x:${((d + 0.5) / LANTERNS * 100).toFixed(2)}%;--sag:${sag(d).toFixed(3)};--i:${d}"><i>${what ? dayCharmHtml(what.icon || '✨') : ''}</i><small>${day.toLocaleDateString('en-GB', { weekday: 'narrow' })}<b>${day.getDate()}</b></small></span>`;
    }).join('')}</div>`;
}

/** What is coming: holidays, special days, tests, events, birthdays. */
export function soonCardHtml(items, now = new Date()) {
    return `<section class="hv-card hv-card--soon"><div class="hv-card__scene hv-card__scene--dusk">${garlandHtml(items, now)}</div>${ribbonTitle('lantern', 'Coming soon')}<div class="hv-card__body">${items.length
        ? `<ul class="hv-soon">${items.map((x) => {
            const day = new Date(now.getTime() + Math.max(0, x.inDays) * DAY_MS);
            return `<li${x.inDays <= 0 ? ' class="is-today"' : ''}><span class="hv-soon__leaf" aria-hidden="true"><small>${day.toLocaleDateString('en-GB', { month: 'short' })}</small><b>${day.getDate()}</b></span><span class="hv-soon__name">${esc(x.title)}${x.detail ? `<small>${esc(x.detail)}</small>` : ''}</span><span class="hv-soon__when">${esc(x.when)}</span><span class="hv-soon__icon" aria-hidden="true">${dayCharmHtml(x.icon || '✨')}</span></li>`;
        }).join('')}</ul>`
        : '<p class="hv-card__quiet">Two calm weeks ahead. Nothing on the calendar yet.</p>'}</div></section>`;
}

/** Every lesson of a very full day, when the village has more lessons than houses. */
export function allLessonsHtml(rows, mineIds) {
    return `<section class="hv-card hv-card--lessons" id="home-all-lessons" tabindex="-1">${ribbonTitle('cottage', "All of today's lessons")}<div class="hv-card__body hv-lessons">${rows.map(({ cls: c, status, label }) => `
        <button type="button" class="hv-lesson schedule-class-peek-btn is-${status}${mineIds.has(c.id) ? ' is-mine' : ''}" data-id="${esc(c.id)}"><b>${esc(c.timeStart || 'Today')}</b><span><span aria-hidden="true">${classLogoHtml(c.logo || '📚')}</span> ${esc(c.name)}</span><small>${esc(label || c.createdBy?.name || '')}</small></button>`).join('')}</div></section>`;
}

/** The few words of a special day or a day without lessons; its name hangs over the village (homeVillage.mjs#buntingHtml). */
export function dayTaleHtml(day) {
    if (!day || !(day.words || day.next)) return '';
    return `<div class="hv-tale" data-morph-key="tale"><span class="hv-tale__icon" aria-hidden="true">${dayCharmHtml(day.icon)}</span><p>${esc(day.words)}${day.next ? ` <span class="hv-tale__next">${esc(day.next.label)}: <b>${esc(day.next.when)}</b></span>` : ''}</p></div>`;
}

/** Award Stars among a class's tools. */
export const awardStarsTool = (classId) => ({ id: 'award-stars', icon: 'fa-star', label: 'Award Stars', hint: 'Stars for today', tone: 'gold', action: 'open-stars', classId });

/** The homework page: what was set, a test on the way, a photocopy. */
export function homeworkPageHtml(homework, test) {
    const copies = homework?.photocopies; const pages = copies?.pages?.length || 0;
    const words = homework?.text || (test ? 'A test is coming.' : 'No homework at the moment.');
    return `<span>${esc(words)}</span>${test ? `
        <span class="hv-tag" data-tone="${esc(test.tone || 'amber')}"><i class="fas fa-${esc(test.icon)}" aria-hidden="true"></i> ${esc(test.testData.title)} · ${esc(test.statusLabel)}</span>
        <small>${esc(test.detailLabel)} · ${esc(test.chipLabel)}</small>` : ''}${pages || copies?.files?.length ? `
        <span class="hv-tag" data-tone="sky"><i class="fas fa-copy" aria-hidden="true"></i> Photocopy${pages ? ` · ${pages} ${pages === 1 ? 'page' : 'pages'}` : ''}</span>` : ''}`;
}

/** The phone's tools: three big ones and "More", with the rest in the same tray as the computer's. */
export function toolGridHtml(tools, options) {
    const { orbs, tray } = toolOrbsHtml(tools, options);
    return `<div class="hv-tools">${orbs}${tray}</div>`;
}

/** Today's lessons for a thumb: gold for your own (press to enter), wood for a colleague's (press to look). */
export function phoneLessonsHtml(rows, mineIds, activeId = '') {
    if (!rows.length) return '';
    return `<section aria-label="Today's lessons"><h2 class="hv-heading">Today's lessons</h2><div class="hv-plates">${rows.map(({ cls: c, status, next, label, progress }) => {
        const mine = mineIds.has(c.id);
        const when = status === 'now' ? `now · ${label}` : status === 'past' ? 'done' : next ? label : '';
        return `<button type="button" class="hv-sign is-${status}${mine ? ' is-mine' : ''}${c.id === activeId ? ' is-here' : ''}" ${mine ? 'data-m-quick-class' : 'data-m-peek-class'}="${esc(c.id)}">
            <b class="hv-plate__at">${esc(c.timeStart || 'Today')}</b><span class="hv-sign__name"><span aria-hidden="true">${classLogoHtml(c.logo || '📚')}</span> ${esc(c.name)}</span><span class="hv-sign__time">${esc([mine ? 'with you' : `with ${c.createdBy?.name || 'a colleague'}`, when].filter(Boolean).join(' · '))}</span>${status === 'now' ? `<span class="hv-bar" aria-hidden="true"><i style="--share:${progress.toFixed(3)}"></i></span>` : ''}</button>`;
    }).join('')}</div></section>`;
}
