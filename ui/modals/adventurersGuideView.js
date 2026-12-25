// ui/modals/adventurersGuideView.js: markup of the Adventurer's Guide. Pure functions of the
// content (config/guide/adventurersGuide.js) and what the school's plan opens; no app state, no DOM.
import {
    CLASS_DAY, GUIDE_CHAPTERS, HEADER_KEYS, LESSON_ROUTE, NAMES_APART, PLAN_TIERS, THREE_RACES
} from '../../config/guide/adventurersGuide.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { guideArt } from './guideArt.mjs';
import { indexGuide, markWords, searchGuide } from './guideSearch.mjs';

const PLAN_NAME = { starter: 'Starter', pro: 'Pro', elite: 'Elite' };

/** Extra pages the search can find that are not entries. */
const PAGE_KEYS = {
    start: { line: 'A lesson from start to finish, names that sound alike, and the header buttons', keys: 'begin beginning first lesson help new teacher difference names header buttons αρχή βοήθεια' },
    plans: { line: 'What each plan opens', keys: 'subscription price upgrade tier starter pro elite locked unlock συνδρομή πλάνο' },
    welcome: { line: 'How our quest works', keys: 'start begin help' }
};

/** Opens everything on a school's plan: the real feature flag when the entry names one. */
export function guideAccess(canUse, planTier = 'starter') {
    const rank = ['starter', 'pro', 'elite'];
    return (entry) => (entry.feature ? canUse(entry.feature) : rank.indexOf(entry.tier) <= rank.indexOf(planTier));
}

/** The chapters a reader sees. Children never read about something their school does not have. */
export function guideChapters(audience, isOpen = () => true) {
    const chapters = GUIDE_CHAPTERS[audience] || GUIDE_CHAPTERS.teacher;
    if (audience !== 'class') return chapters;
    return chapters
        .map((chapter) => (chapter.entries ? { ...chapter, entries: chapter.entries.filter(isOpen) } : chapter))
        .filter((chapter) => !chapter.entries || chapter.entries.length);
}

export function findGuideChapter(chapters, chapterId) {
    return chapters.find((chapter) => chapter.id === chapterId) || chapters[0];
}

/** { entry, chapter, at } for an entry id, wherever it lives; null when it is not in this reader's guide. */
export function findGuideEntry(chapters, entryId) {
    for (const chapter of chapters) {
        const at = (chapter.entries || []).findIndex((entry) => entry.id === entryId);
        if (at >= 0) return { entry: chapter.entries[at], chapter, at };
    }
    return null;
}

export function indexGuideChapters(chapters) {
    return indexGuide(chapters.flatMap((chapter) => (chapter.entries
        ? chapter.entries.map((entry) => ({
            id: entry.id, chapter, entry, name: entry.name, line: entry.line, where: entry.where || '',
            keys: `${entry.keys || ''} ${chapter.title}`, body: [...entry.how, entry.why || ''].join(' ')
        }))
        : [{ id: chapter.id, chapter, name: chapter.title, line: PAGE_KEYS[chapter.id]?.line || chapter.intro, keys: PAGE_KEYS[chapter.id]?.keys || '' }])));
}

export { searchGuide };

// ── Around the book ──────────────────────────────────────────────────────────

export function buildGuideIndexHtml(chapters) {
    return chapters.map((chapter) => `
        <button type="button" class="ag-tab" data-ag-chapter="${esc(chapter.id)}">
            ${guideArt(chapter.art)}<span>${esc(chapter.title)}</span>
        </button>`).join('');
}

export function buildGuidePlanHtml(planTier) {
    return `<button type="button" class="ag-plan" data-ag-chapter="plans" aria-label="${PLAN_NAME[planTier]} plan. See what each plan opens">
        ${guideArt('key')}<span>${PLAN_NAME[planTier]} plan</span></button>`;
}

export function buildGuideHeadHtml({ art, title, intro }) {
    return `${guideArt(art, 'ag-head__art')}
        <div class="ag-head__words"><h3 class="ag-head__title">${esc(title)}</h3><p class="ag-head__intro" role="status">${esc(intro)}</p></div>`;
}

// ── Pages of the book ────────────────────────────────────────────────────────

const lockChip = (entry) => `<span class="ag-lock">${guideArt('lock')}${PLAN_NAME[entry.tier]}</span>`;

function tileHtml(entry, { open, name = esc(entry.name), line = esc(entry.line), index = 0 }) {
    return `<button type="button" class="ag-tile${open ? '' : ' is-locked'}" data-ag-entry="${esc(entry.id)}" style="--i:${index}">
        ${guideArt(entry.art)}
        <span class="ag-tile__words"><strong>${name}</strong><span>${line}</span></span>
        ${open ? '' : lockChip(entry)}
    </button>`;
}

function tilesHtml(entries, isOpen) {
    return `<div class="ag-tiles">${entries.map((entry, index) => tileHtml(entry, { open: isOpen(entry), index })).join('')}</div>`;
}

/** A small link to another entry; plain words when this reader's guide does not hold it. */
function chipHtml(chapters, isOpen, id, label = '') {
    const found = findGuideEntry(chapters, id);
    if (!found) return '';
    const open = isOpen(found.entry);
    return `<button type="button" class="ag-chip${open ? '' : ' is-locked'}" data-ag-entry="${esc(id)}">
        ${guideArt(found.entry.art)}<span>${esc(label || found.entry.name)}</span>${open ? '' : guideArt('lock', 'ag-chip__lock')}</button>`;
}

function momentsHtml({ chapters, moments }) {
    if (!moments.length) return '';
    return `<section class="ag-now"><h4 class="ag-h">Right now</h4>${moments.map((moment) => {
        const { entry } = findGuideEntry(chapters, moment.entry) || {};
        return entry ? `<button type="button" class="ag-now__row" data-ag-entry="${esc(entry.id)}">
            ${guideArt(entry.art)}<span><strong>${esc(entry.name)}</strong><small>${esc(moment.text)}</small></span>${guideArt('turn', 'ag-go')}</button>` : '';
    }).join('')}</section>`;
}

function stopsHtml(stops, { chapters, isOpen }) {
    return `<ol class="ag-road">${stops.map((stop) => {
        const found = findGuideEntry(chapters, stop.entry);
        const words = `${guideArt(stop.art)}<span><strong>${esc(stop.title)}</strong><small>${esc(stop.text)}</small></span>`;
        return `<li>${found
            ? `<button type="button" class="ag-stop" data-ag-entry="${esc(stop.entry)}">${words}${isOpen(found.entry) ? '' : lockChip(found.entry)}</button>`
            : `<div class="ag-stop">${words}</div>`}</li>`;
    }).join('')}</ol>`;
}

function teacherStartHtml(context) {
    const { chapters, isOpen } = context;
    return `<div class="ag-spread">
        <div class="ag-leaf">
            <h4 class="ag-h">A lesson, from start to finish</h4>
            ${stopsHtml(LESSON_ROUTE, context)}
        </div>
        <div class="ag-leaf">
            ${momentsHtml(context)}
            <h4 class="ag-h">Names that sound alike</h4>
            <div class="ag-pairs">${NAMES_APART.map((pair) => `<div class="ag-pair">
                <button type="button" data-ag-entry="${esc(pair.aEntry)}"><strong>${esc(pair.a)}</strong><small>${esc(pair.aNote)}</small></button>
                ${guideArt('apart')}
                <button type="button" data-ag-entry="${esc(pair.bEntry)}"><strong>${esc(pair.b)}</strong><small>${esc(pair.bNote)}</small></button>
            </div>`).join('')}</div>
        </div>
        <section class="ag-wide"><h4 class="ag-h">The three races</h4>
            <div class="ag-races">${THREE_RACES.map((race) => {
                const found = findGuideEntry(chapters, race.entry);
                return `<button type="button" class="ag-race" data-ag-entry="${esc(race.entry)}">${guideArt(race.art)}
                    <strong>${esc(race.name)}</strong><span>${esc(race.who)}</span><small>${esc(race.when)}</small>
                    <em>${esc(race.crown)}</em>${found && !isOpen(found.entry) ? lockChip(found.entry) : ''}</button>`;
            }).join('')}</div>
        </section>
        <section class="ag-wide"><h4 class="ag-h">The buttons at the top of the app</h4>
            <div class="ag-keys">${HEADER_KEYS.map((key) => {
                const words = `${guideArt(key.art)}<strong>${esc(key.name)}</strong>${key.note ? `<small>${esc(key.note)}</small>` : ''}`;
                return key.entry ? `<button type="button" class="ag-key" data-ag-entry="${esc(key.entry)}">${words}</button>` : `<div class="ag-key">${words}</div>`;
            }).join('')}</div>
        </section>
    </div>`;
}

function classWelcomeHtml(context) {
    return `<div class="ag-spread">
        <div class="ag-leaf"><h4 class="ag-h">A day in the Quest</h4>${stopsHtml(CLASS_DAY, context)}</div>
        <div class="ag-leaf"><h4 class="ag-h">What do you want to know?</h4>
            <div class="ag-doors">${context.chapters.filter((chapter) => chapter.entries).map((chapter) => `
                <button type="button" class="ag-door" data-ag-chapter="${esc(chapter.id)}">${guideArt(chapter.art)}<strong>${esc(chapter.title)}</strong></button>`).join('')}</div>
        </div>
    </div>`;
}

function plansHtml({ chapters, isOpen, planTier }) {
    return `<div class="ag-plans">${PLAN_TIERS.map((plan) => `
        <section class="ag-tier ag-tier--${plan.tier}${plan.tier === planTier ? ' is-yours' : ''}">
            <header>${guideArt(plan.art)}<div><h4>${esc(plan.name)}</h4><p>${esc(plan.line)}</p></div>${plan.tier === planTier ? '<span class="ag-yours">Your plan</span>' : ''}</header>
            <div class="ag-chips">${plan.entries.map((id) => chipHtml(chapters, isOpen, id)).join('')}</div>
        </section>`).join('')}</div>`;
}

const SPECIAL = { 'teacher-start': teacherStartHtml, 'class-welcome': classWelcomeHtml, plans: plansHtml };

/** context: { chapters, isOpen, planTier, moments } */
export function buildGuideChapterHtml(chapter, context) {
    return chapter.special ? SPECIAL[chapter.special](context) : tilesHtml(chapter.entries, context.isOpen);
}

/** One entry across two pages: what it is and where, then how it works. */
export function buildGuideEntryHtml(entryId, { chapters, isOpen, tabId = '', backLabel = '' }) {
    const { entry, chapter, at } = findGuideEntry(chapters, entryId);
    const open = isOpen(entry);
    const total = chapter.entries.length;
    const here = entry.go && entry.go === `tab:${tabId}`;
    const action = !open
        ? `<button type="button" class="ag-cta is-locked" data-ag-chapter="plans">${guideArt('lock')}<span>Opens with ${PLAN_NAME[entry.tier]}</span></button>`
        : (entry.go ? `<button type="button" class="ag-cta" data-ag-go="${esc(entry.go)}"><span>${here ? 'Back to this screen' : 'Take me there'}</span>${guideArt('next')}</button>` : '');
    const see = (entry.see || []).map((id) => chipHtml(chapters, isOpen, id)).join('');
    const turn = (step, word) => {
        const next = chapter.entries[at + step];
        return next ? `<button type="button" class="ag-turn ag-turn--${word}" data-ag-turn="${step}" data-ag-entry="${esc(next.id)}">${guideArt('turn')}<span>${esc(next.name)}</span></button>` : '<span></span>';
    };
    return `<article class="ag-spread ag-entry">
        <div class="ag-leaf ag-entry__face">
            <button type="button" class="ag-back" data-ag-back>${guideArt('turn')}<span>${esc(backLabel || chapter.title)}</span></button>
            <div class="ag-entry__art">${guideArt(entry.art)}</div>
            <h4 class="ag-entry__name">${esc(entry.name)}</h4>
            <p class="ag-entry__line">${esc(entry.line)}</p>
            ${entry.where ? `<p class="ag-entry__where">${guideArt('pin')}<span>${esc(entry.where)}</span></p>` : ''}
            ${action}
        </div>
        <div class="ag-leaf">
            <h5 class="ag-h">How it works</h5>
            <ol class="ag-how">${entry.how.map((step) => `<li><span>${esc(step)}</span></li>`).join('')}</ol>
            ${entry.why ? `<p class="ag-why">${guideArt('bulb')}<span>${esc(entry.why)}</span></p>` : ''}
            ${see ? `<h5 class="ag-h">See also</h5><div class="ag-chips">${see}</div>` : ''}
        </div>
        <nav class="ag-turns" aria-label="Pages of this chapter">${turn(-1, 'back')}<span class="ag-turns__at">${at + 1} of ${total}</span>${turn(1, 'on')}</nav>
    </article>`;
}

export function buildGuideSearchHtml(pages, query, isOpen) {
    if (!pages.length) {
        return `<div class="ag-none">${guideArt('search')}<h4>Nothing by that name</h4><p>Try one word, like "gold", "homework" or "teams".</p></div>`;
    }
    return `<div class="ag-tiles">${pages.map((page, index) => {
        const name = markWords(page.name, query, esc);
        const line = markWords(page.line, query, esc);
        if (page.entry) return tileHtml(page.entry, { open: isOpen(page.entry), name, line, index });
        return `<button type="button" class="ag-tile" data-ag-chapter="${esc(page.chapter.id)}" style="--i:${index}">${guideArt(page.chapter.art)}
            <span class="ag-tile__words"><strong>${name}</strong><span>${line}</span></span></button>`;
    }).join('')}</div>`;
}
