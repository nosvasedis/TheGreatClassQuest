// Home's shelf and cards under the village (computer and phone): the one next step, the
// school's numbers, the round tool buttons with the rest in a tray, and the paper cards.
// Pure markup from plain facts (features/homeSchoolFacts.mjs), styled by styles/home_village.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { formatCount } from './homeSchoolFacts.mjs';

/** The one next thing to do, with its green button. */
export function nextStepHtml(step, classId = '') {
    if (!step) return '';
    const cls = step.cls;
    const words = cls
        ? `<b><span aria-hidden="true">${esc(cls.logo || '📚')}</span> ${esc(cls.name)}</b><small>${esc(step.lead)}${step.detail ? ` · ${esc(step.detail)}` : ''}</small>`
        : `<b>${esc(step.lead)}</b>${step.detail ? `<small>${esc(step.detail)}</small>` : ''}`;
    return `<div class="hv-next" data-step="${esc(step.kind)}"><p class="hv-next__words">${words}</p>${step.button
        ? `<button type="button" class="hv-next__go shortcut-action-btn" data-action="open-${esc(step.act)}" data-id="${esc(cls?.id || classId)}">${esc(step.button)}</button>` : ''}</div>`;
}

const MEDALS = [
    { key: 'todayStars', icon: 'fa-sun', tone: 'amber', words: (n) => `stars today${n.todayHeroes ? `, ${n.todayHeroes} ${n.todayHeroes === 1 ? 'hero' : 'heroes'}` : ''}` },
    { key: 'monthStars', icon: 'fa-star', tone: 'gold', words: () => 'stars this month' },
    { key: 'heroes', icon: 'fa-user-group', tone: 'emerald', words: (n) => (n.heroes === 1 ? 'hero at school' : 'heroes at school') },
    { key: 'gold', icon: 'fa-coins', tone: 'violet', words: () => 'gold in the treasury' }
];

/** The school's numbers on gilt medallions. */
export function schoolMedalsHtml(numbers) {
    return `<ul class="hv-medals" aria-label="The school's numbers">${MEDALS.map((m) => `
        <li class="hv-medal"><span class="hv-gem" data-tone="${m.tone}" aria-hidden="true"><i class="fas ${m.icon}"></i></span><span class="hv-medal__words"><b class="font-title">${formatCount(numbers[m.key])}</b><small>${esc(m.words(numbers))}</small></span></li>`).join('')}</ul>`;
}

const toolAttrs = (t, league = '') => (t.buttonId ? `id="${esc(t.buttonId)}"` : `data-action="${esc(t.action)}" data-id="${esc(t.classId || '')}" data-subtab="${esc(t.subtab || '')}" data-league="${esc(t.scoped ? league : '')}"`);

/**
 * A few big round buttons; everything else waits in the tray behind "More".
 * `front` names the ids that stay out, in order.
 */
export function toolOrbsHtml(tools, { front = [], league = '', open = false } = {}) {
    const out = front.map((id) => tools.find((t) => t.id === id)).filter(Boolean);
    const rest = tools.filter((t) => !out.includes(t));
    const orbs = out.map((t) => `<button type="button" class="hv-orb${t.buttonId ? '' : ' shortcut-action-btn'}${t.shine ? ' is-shining' : ''}" ${toolAttrs(t, league)} title="${esc(t.hint)}"><span class="hv-gem" data-tone="${esc(t.tone)}" aria-hidden="true"><i class="fas ${esc(t.icon)}"></i></span><span class="hv-orb__label">${esc(t.label)}</span></button>`).join('');
    const more = rest.length ? `<button type="button" class="hv-orb hv-orb--more" data-home-more aria-expanded="${open}" aria-controls="home-more-tools"><span class="hv-gem" data-tone="bronze" aria-hidden="true"><i class="fas fa-ellipsis"></i></span><span class="hv-orb__label">More</span></button>` : '';
    const tray = rest.length ? `<div class="hv-tray" id="home-more-tools"${open ? '' : ' hidden'}>${rest.map((t, i) => `<button type="button" class="hv-tray__tool shortcut-action-btn" style="--i:${i}" ${toolAttrs(t, league)}><span class="hv-gem" data-tone="${esc(t.tone)}" aria-hidden="true"><i class="fas ${esc(t.icon)}"></i></span><span><b>${esc(t.label)}</b><small>${esc(t.hint)}</small></span></button>`).join('')}</div>` : '';
    return { orbs: `<div class="hv-orbs">${orbs}${more}</div>`, tray };
}

/** The race to the castle: each class against its own goal, so small and big classes race fairly. */
export function raceCardHtml(rows) {
    const body = rows.length ? `<ol class="hv-race">${rows.map((r) => `
        <li class="${r.mine ? 'is-mine' : ''}${r.percent >= 100 ? ' is-home' : ''}"><span class="hv-race__place">${r.place}</span><span class="hv-race__name"><span aria-hidden="true">${esc(r.logo || '📚')}</span> ${esc(r.name)}${r.mine ? '<small>yours</small>' : ''}</span><b>${r.percent}%</b><span class="hv-bar" aria-hidden="true"><i style="--share:${Math.min(1, r.percent / 100).toFixed(3)}"></i></span></li>`).join('')}</ol>`
        : '<p class="hv-card__quiet">The race starts with the first stars of the month.</p>';
    return `<section class="hv-card hv-card--race"><h3 class="hv-card__title">The race to the castle</h3>${body}</section>`;
}

/** The newest diary page, as this week's story. `textHtml` is already safe markup. */
export function storyCardHtml(story, textHtml = '') {
    if (!story) return '<section class="hv-card hv-card--story"><h3 class="hv-card__title">This week\'s story</h3><p class="hv-card__quiet">No diary page yet this week. The first one will be told here.</p></section>';
    const { cls, log, date } = story;
    return `<section class="hv-card hv-card--story"><h3 class="hv-card__title">This week's story</h3>
        <p class="hv-card__by"><span aria-hidden="true">${esc(cls.logo || '📚')}</span> ${esc(cls.name)} · ${esc(date.toLocaleDateString('en-GB', { weekday: 'long' }))}</p>
        <div class="hv-story" data-dt="home:${esc(log.id)}">${textHtml}</div></section>`;
}

/** What is coming: holidays, special days, tests, events, birthdays. */
export function soonCardHtml(items) {
    return `<section class="hv-card hv-card--soon"><h3 class="hv-card__title">Coming soon</h3>${items.length
        ? `<ul class="hv-soon">${items.map((x) => `<li${x.inDays <= 0 ? ' class="is-today"' : ''}><span class="hv-soon__icon" aria-hidden="true">${esc(x.icon || '✨')}</span><span class="hv-soon__name">${esc(x.title)}${x.detail ? `<small>${esc(x.detail)}</small>` : ''}</span><span class="hv-soon__when">${esc(x.when)}</span></li>`).join('')}</ul>`
        : '<p class="hv-card__quiet">Two calm weeks ahead. Nothing on the calendar yet.</p>'}</section>`;
}

/** Every lesson of a very full day, when the village has more lessons than houses. */
export function allLessonsHtml(rows, mineIds) {
    return `<section class="hv-card hv-card--lessons" id="home-all-lessons" tabindex="-1"><h3 class="hv-card__title">All of today's lessons</h3><div class="hv-lessons">${rows.map(({ cls: c, status, label }) => `
        <button type="button" class="hv-lesson schedule-class-peek-btn is-${status}${mineIds.has(c.id) ? ' is-mine' : ''}" data-id="${esc(c.id)}"><b>${esc(c.timeStart || 'Today')}</b><span><span aria-hidden="true">${esc(c.logo || '📚')}</span> ${esc(c.name)}</span><small>${esc(label || c.createdBy?.name || '')}</small></button>`).join('')}</div></section>`;
}

/** The signpost on the green when nobody has a lesson: why, and when the next one is. */
export function restSignHtml(empty, nextLabel = '') {
    return `<section class="hv-rest" data-rest-kind="${esc(empty.kind)}"><span class="hv-rest__icon" aria-hidden="true">${esc(empty.icon || '⛺')}</span><div><p class="hv-rest__eyebrow">${esc(empty.eyebrow || 'No lessons today')}</p><h2 class="hv-rest__title">${esc(empty.title)}</h2><p>${esc(empty.message || '')}</p>${nextLabel ? `<p class="hv-rest__next">${empty.scene === 'summer' ? 'Quests resume' : 'Next lessons'}: <b>${esc(nextLabel)}</b></p>` : ''}</div></section>`;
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
            <b class="hv-plate__at">${esc(c.timeStart || 'Today')}</b><span class="hv-sign__name"><span aria-hidden="true">${esc(c.logo || '📚')}</span> ${esc(c.name)}</span><span class="hv-sign__time">${esc([mine ? 'with you' : `with ${c.createdBy?.name || 'a colleague'}`, when].filter(Boolean).join(' · '))}</span>${status === 'now' ? `<span class="hv-bar" aria-hidden="true"><i style="--share:${progress.toFixed(3)}"></i></span>` : ''}</button>`;
    }).join('')}</div></section>`;
}
