// ui/modals/weeklyReportView.mjs
// Pure markup for the Weekly Report ("The Week's Scroll"): the window's body and the printed A4
// blocks. The model comes from features/weeklyReportCore.mjs; ui/modals/reports.js mounts it, wires
// the buttons and lays the printed blocks out on pages.

import { heroFaceAttr } from '../core/heroFace.mjs';
import { buildWeeklyHighlights, formatStars, joinWords, namesInFamilyNote } from '../../features/weeklyReportCore.mjs';
import { powerIconHtml } from '../powerIcons.mjs';
import { honourIconHtml as icon } from '../honourIcons.mjs';
import { escapeHtml } from '../../utils/html.mjs';

export const esc = escapeHtml;

function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toLocaleUpperCase() || '?';
}

function avatar(hero, size = 'md') {
    const letters = `<span${heroFaceAttr(hero.id)}>${esc(initials(hero.name))}</span>`;
    const img = hero.avatar && /^(https?:|data:image\/)/.test(hero.avatar)
        ? `<img src="${esc(hero.avatar)}" data-initials="${esc(initials(hero.name))}" alt="" loading="lazy" decoding="async">`
        : letters;
    return `<span class="wr-avatar wr-avatar--${size}" aria-hidden="true">${img}</span>`;
}

function changeChip(model) {
    if (!model.prevKnown || model.isEmpty) return '';
    if (model.starChange === null) return '<span class="wr-chip">a fresh start</span>';
    if (model.starChange === 0) return '<span class="wr-chip">same as before</span>';
    const up = model.starChange > 0;
    return `<span class="wr-chip"><b aria-hidden="true">${up ? '▲' : '▼'}</b> ${Math.abs(model.starChange)}% ${up ? 'up' : 'down'}</span>`;
}

function medal({ tone, sign, value, label, foot }) {
    return `<div class="wr-medal wr-medal--${tone}">
        <span class="wr-medal__icon">${sign}</span>
        <span class="wr-medal__text"><b class="wr-medal__value">${value}</b><span class="wr-medal__label">${label}</span></span>
        <span class="wr-medal__foot">${foot}</span>
    </div>`;
}

function medals(model) {
    const waiting = model.unseen.length;
    const list = [
        medal({
            tone: 'stars', sign: icon('⭐'), value: formatStars(model.totalStars), label: model.totalStars === 1 ? 'star earned' : 'stars earned',
            foot: `${changeChip(model)}${model.prevKnown ? `<span>${formatStars(model.prevStars)} ${model.prevSameDays ? 'by this day last week' : 'the week before'}</span>` : ''}`,
        }),
        medal({
            tone: 'lessons', sign: icon('📖'), value: model.lessonCount, label: model.lessonCount === 1 ? 'lesson' : 'lessons',
            foot: model.lessonCount ? `${formatStars(model.starsPerLesson)} stars a lesson` : 'none logged yet',
        }),
        medal({
            tone: 'heroes', sign: icon('🛡️'), value: `${model.noticed}<small>/${model.heroCount}</small>`, label: 'got a star',
            foot: !model.lessonCount ? 'no lessons yet' : waiting ? `${waiting} waiting` : 'everyone who came',
        }),
        medal({
            tone: 'here', sign: icon('🔔'), value: model.attendanceRate === null ? '–' : `${model.attendanceRate}<small>%</small>`, label: 'attendance',
            foot: model.absences === 0 ? 'no absences' : model.absences === 1 ? '1 absence' : `${model.absences} absences`,
        }),
    ];
    if (!model.youngLearners) {
        list.push(medal({
            tone: 'trials', sign: icon('📜'), value: model.trialAverage === null ? '–' : `${model.trialAverage}<small>%</small>`, label: 'trial average',
            foot: model.trials.length === 0 ? 'no trials' : model.trials.length === 1 ? '1 trial' : `${model.trials.length} trials`,
        }));
    }
    return `<section class="wr-medals" aria-label="The week in numbers">${list.join('')}</section>`;
}

function highlights(model) {
    const list = buildWeeklyHighlights(model);
    if (!list.length) return '';
    return `<ul class="wr-notes" aria-label="Worth knowing">${list.map((h) => `
        <li class="wr-note wr-note--${h.tone}">${powerIconHtml(h.power) || icon(h.icon)}<span>${esc(h.text)}</span></li>`).join('')}
    </ul>`;
}

const title = (sign, text, extra = '') => `<h3 class="wr-card__title">${icon(sign)}<span>${text}</span>${extra}</h3>`;

/** A hot-air balloon as over the Home village; its colours say which day it is, the day's stars ride on it. */
const BALLOONS = {
    peak: ['#fde68a', '#f59e0b', '#fff7d6', '#b45309'],
    day: ['#93c5fd', '#2563eb', '#eff6ff', '#1e3a8a'],
};
function balloon(kind) {
    const [light, main, stripe, deep] = BALLOONS[kind];
    return `<svg viewBox="0 0 48 64" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <path d="M17 43l2.500 9M31 43l-2.500 9" stroke="#8a5a24" stroke-width="1.200"/>
        <path d="M24 1.500c12.500 0 21 8.800 21 20.300C45 32 36 38.500 31.500 44h-15C12 38.500 3 32 3 21.800 3 10.300 11.500 1.500 24 1.500Z" fill="${main}"/>
        <path d="M24 1.500C13 5 11.500 28 18.500 44h-2C12 38.500 3 32 3 21.800 3 10.300 11.500 1.500 24 1.500Z" fill="${light}"/>
        <path d="M24 1.500c-7 6-7.500 29-3 42.500h6c4.500-13.500 4-36.500-3-42.500Z" fill="${stripe}"/>
        <path d="M24 1.500c11 3.500 12.500 26.500 5.500 42.500h2C36 38.500 45 32 45 21.800 45 10.300 36.500 1.500 24 1.500Z" fill="${deep}" opacity=".32"/>
        <path d="M8.500 18c1-6 4.500-10 9-11.800" stroke="#fff" stroke-opacity=".75" stroke-width="2.600" stroke-linecap="round"/>
        <rect x="16" y="42.500" width="16" height="2.800" rx="1.400" fill="${deep}"/>
        <path d="M18 52h12l-1.200 8a2.200 2.200 0 0 1-2.200 2h-5.200a2.200 2.200 0 0 1-2.200-2Z" fill="#b7793a"/><path d="M25 52h5l-1.200 8a2.200 2.200 0 0 1-2.200 2H25Z" fill="#85501f"/><rect x="17" y="51" width="14" height="2.600" rx="1.300" fill="#e2b06c"/>
    </svg>`;
}

function weekSky(model) {
    const max = Math.max(1, ...model.days.map((d) => d.stars));
    const days = model.days.map((d) => {
        const peak = d.stars > 0 && model.peakDay?.label === d.label;
        const cls = ['wr-day', d.lesson ? 'is-lesson' : '', d.future ? 'is-future' : '', peak ? 'is-peak' : ''].filter(Boolean).join(' ');
        let flight = '';
        if (d.stars > 0) {
            // The basket's height above the meadow is the day's stars: twice the stars, twice the rope.
            flight = `<span class="wr-day__rope" style="--h:${(d.stars / max).toFixed(3)}"></span>
                <span class="wr-day__balloon" style="--h:${(d.stars / max).toFixed(3)}">${balloon(peak ? 'peak' : 'day')}<b>${formatStars(d.stars)}</b></span>`;
        } else if (d.unlogged) flight = '<span class="wr-day__tag">not logged</span>';
        else if (d.lesson) flight = '<span class="wr-day__tag">no stars</span>';
        else if (d.scheduled) flight = '<span class="wr-day__tag wr-day__tag--soon">lesson</span>';
        return `<div class="${cls}">${flight}<span class="wr-day__label"><b>${d.label}</b> ${d.date}</span></div>`;
    }).join('');
    const spoken = model.days.map((d) => `${d.label} ${formatStars(d.stars)} stars${d.unlogged ? ', lesson not logged' : ''}`).join(', ');
    return `<section class="wr-card wr-card--sky">
        ${title('🎈', 'Stars through the week')}
        <div class="wr-days" role="img" aria-label="${esc(spoken)}">${days}</div>
        ${model.otherStars > 0 ? `<p class="wr-card__note">${formatStars(model.otherStars)} of them came from boons, quests and bonuses.</p>` : ''}
    </section>`;
}

function powers(model) {
    const max = Math.max(1, ...model.virtues.map((v) => v.stars));
    const rows = model.virtues.map((v) => {
        const diff = Math.round((v.stars - v.prevStars) * 4) / 4;
        const trend = !model.prevKnown || diff === 0 ? '' : `<small>${diff > 0 ? '+' : '−'}${formatStars(Math.abs(diff))}</small>`;
        return `<li class="wr-power wr-power--${v.id}">
            <span class="wr-power__icon">${powerIconHtml(v.id)}</span>
            <span class="wr-power__name">${v.label}${model.leadVirtue?.id === v.id ? icon('👑', 'wr-power__crown') : ''}</span>
            <span class="wr-power__value">${formatStars(v.stars)}${trend}</span>
            <span class="wr-track"><span style="--w:${Math.max(0, Math.round((v.stars / max) * 100))}%"></span></span>
        </li>`;
    }).join('');
    return `<section class="wr-card">
        ${title('🧭', 'The four virtues')}
        <ul class="wr-powers">${rows}</ul>
        ${model.prevKnown ? `<p class="wr-card__note">Small numbers: change from ${model.prevSameDays ? 'the same days last week' : 'the week before'}.</p>` : ''}
    </section>`;
}

function shiningCard(model) {
    const shining = model.shining.length
        ? `<ol class="wr-shining">${model.shining.map((h, i) => `
            <li class="wr-shine wr-shine--${i + 1}">
                ${avatar(h, i === 0 ? 'lg' : 'md')}
                <b class="wr-shine__name">${esc(h.firstName)}</b>
                <span class="wr-shine__meta">${h.stars === null ? '' : `${formatStars(h.stars)} ${icon('⭐')}`}${h.topVirtue ? powerIconHtml(h.topVirtue) : ''}</span>
            </li>`).join('')}</ol>`
        : '<p class="wr-card__lead">No stars awarded yet this week.</p>';
    const crowns = model.crowns.length
        ? `<div class="wr-crowns">${icon('👑')}<span class="wr-crowns__label">Heroes of the Day</span>
            ${model.crowns.map((c) => `<span class="wr-crown"><b>${esc(c.day)}</b> ${esc(c.name)}</span>`).join('')}</div>`
        : '';
    return `<section class="wr-card">
        ${title('☀️', 'Shining this week')}
        ${shining}
        ${crowns}
    </section>`;
}

function waitingCard(model) {
    const body = model.unseen.length
        ? `<p class="wr-card__lead">They came, but have no star yet. One small, specific word of praise next lesson goes a long way.</p>
           <div class="wr-waiting">${model.unseen.map((h) => `<span class="wr-waiting__hero">${avatar(h, 'sm')}<span>${esc(h.firstName)}${h.quietBefore ? '<small>two weeks</small>' : ''}</span></span>`).join('')}</div>`
        : `<p class="wr-all-seen">${icon(model.lessonCount ? '🏅' : '⏳')}<span>${model.lessonCount ? 'Every hero who came earned a star.' : 'No lessons logged yet.'}</span></p>`;
    const absent = model.frequentAbsent.length
        ? `<p class="wr-absent">${icon('🔔')}<span>Missed two lessons or more: <b>${model.frequentAbsent.map((h) => `${esc(h.firstName)} (${h.absences})`).join(', ')}</b></span></p>`
        : '';
    return `<section class="wr-card">
        ${title('🏮', 'Waiting to be noticed')}
        ${body}
        ${absent}
    </section>`;
}

function trialsCard(model) {
    if (!model.trials.length) return '';
    const rows = model.trials.map((t) => `
        <li class="wr-trial">
            ${icon(/dict/i.test(t.type) ? '✒️' : '📝', 'wr-trial__icon')}
            <span class="wr-trial__name">${esc(t.title)}<small>${t.typeLabel && t.typeLabel !== t.title ? `${esc(t.typeLabel)} · ` : ''}${t.count} ${t.count === 1 ? 'hero' : 'heroes'}</small></span>
            ${t.average === null
                ? `<span class="wr-trial__value">${esc(t.sampleLabel || 'logged')}</span>`
                : `<span class="wr-track wr-track--gold"><span style="--w:${t.average}%"></span></span><span class="wr-trial__value">${t.average}%<small>best ${t.best}%</small></span>`}
        </li>`).join('');
    return `<section class="wr-card wr-card--wide">
        ${title('📚', "Scholar's desk")}
        <ul class="wr-trials">${rows}</ul>
    </section>`;
}

function readingParts(reading, { students = [], print = false } = {}) {
    const paragraphs = reading.story ? reading.story.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join('') : '';
    const list = (items, sign, text) => items.length
        ? `<div class="wr-list"><h5>${icon(sign)}${text}</h5><ul>${items.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`
        : '';
    const q = reading.miniQuest;
    const line = (label, text) => (text ? `<p><b>${label}</b><span>${esc(text)}</span></p>` : '');
    const named = namesInFamilyNote(reading.familyNote, students);
    return {
        story: `${reading.headline ? `<h4 class="wr-reading__headline">${esc(reading.headline)}</h4>` : ''}<div class="wr-reading__story">${paragraphs}</div>`,
        lists: reading.wins.length || reading.watch.length ? `<div class="wr-lists">${list(reading.wins, '🏆', 'Wins')}${list(reading.watch, '🔭', 'To watch')}</div>` : '',
        quest: q ? `<div class="wr-quest">
            <span class="wr-quest__seal">${icon('🗺️')}</span>
            <div><p class="wr-quest__kicker">Mini-Quest for next week</p>
            <h4 class="wr-quest__name">${esc(q.name)}</h4>
            ${line('Goal', q.goal)}${line('How to win', q.howToWin)}${line('Reward', q.reward)}</div>
        </div>` : '',
        family: reading.familyNote ? `<div class="wr-family">
            <div class="wr-family__head"><h5>${icon('house')}Note for families</h5>
            ${print ? '' : `<button type="button" class="hw-btn hw-btn--ivory hw-btn--sm" data-wr-action="copy-family">${icon('copy')}Copy</button>`}</div>
            <p>${esc(reading.familyNote)}</p>
            ${named.length ? `<p class="wr-family__warn">${icon('🔔')}<span>It names ${joinWords(named.map(esc))}. Take the name out before you send it to every family.</span></p>` : ''}
        </div>` : '',
    };
}

/** The Oracle's reading. state: { status: 'idle'|'loading'|'ready'|'error'|'locked', reading } */
export function renderReadingMarkup(readingState = {}, { students = [] } = {}) {
    const { status, reading } = readingState;
    if (status === 'locked') {
        return `<div class="wr-reading__line">${icon('🗝️')}<p>The Oracle's reading is part of the Elite plan.</p></div>`;
    }
    if (status === 'loading') {
        return `<div class="wr-reading__loading" aria-live="polite">
            <p>The Oracle is reading the week…</p>
            <span class="wr-shimmer" style="--w:62%"></span><span class="wr-shimmer" style="--w:94%"></span><span class="wr-shimmer" style="--w:71%"></span>
        </div>`;
    }
    if (status === 'error' || (status === 'ready' && !reading)) {
        return `<div class="wr-reading__line" role="alert">
            ${icon('🌙')}
            <p><b>The Oracle is resting.</b> The numbers above are complete. Try the reading again in a moment.</p>
            <button type="button" class="hw-btn hw-btn--ivory" data-wr-action="reading">${icon('redo')}Try again</button>
        </div>`;
    }
    if (status !== 'ready') {
        return `<div class="wr-reading__line">${icon('✨')}<p>What does the week say about your class?</p><button type="button" class="hw-btn hw-btn--violet" data-wr-action="reading">${icon('🔮')}Ask the Oracle</button></div>`;
    }
    const parts = readingParts(reading, { students });
    return `${parts.story}${parts.lists}${parts.quest}${parts.family}
        <div class="wr-reading__again"><button type="button" class="hw-btn hw-btn--ivory hw-btn--sm" data-wr-action="reading">${icon('redo')}Write a new reading</button></div>`;
}

const readingHead = `<div class="wr-reading__head"><span class="wr-reading__orb">${icon('🔮')}</span><h3 id="wr-reading-title" class="wr-reading__title">The Oracle's reading</h3></div>`;

export function renderWeeklyReportMarkup(model, readingState = {}, { canGoBack = false, students = [] } = {}) {
    if (model.isEmpty) {
        const missed = model.days.filter((d) => d.unlogged);
        return `<div class="wr-quiet">
            ${icon('🕯️', 'wr-quiet__icon')}
            <h3>A quiet page</h3>
            <p>No stars, diary pages, trials or absences are logged for ${esc(model.className)} on ${esc(model.week.label)}.${missed.length ? ` The timetable has a lesson on ${joinWords(missed.map((d) => `${d.label} ${d.date}`))}.` : ''}</p>
            ${canGoBack ? `<button type="button" class="hw-btn hw-btn--ivory" data-wr-action="prev">${icon('left')}See the week before</button>` : ''}
        </div>`;
    }
    return `
        ${medals(model)}
        ${highlights(model)}
        <div class="wr-grid">
            ${weekSky(model)}
            ${powers(model)}
            ${shiningCard(model)}
            ${waitingCard(model)}
            ${trialsCard(model)}
        </div>
        <section class="wr-reading" aria-labelledby="wr-reading-title">
            ${readingHead}
            <div id="wr-reading-body" class="wr-reading__body">${renderReadingMarkup(readingState, { students })}</div>
        </section>`;
}

/** Something that could not be loaded: never shown as an empty week. */
export function renderReportProblem() {
    return `<div class="wr-quiet" role="alert">
        ${icon('🌙', 'wr-quiet__icon')}
        <h3>The Quest Log did not answer</h3>
        <p>The week's records could not be read, so no numbers are shown. Check the connection and try again.</p>
        <button type="button" class="hw-btn hw-btn--ivory" data-wr-action="reload">${icon('redo')}Try again</button>
    </div>`;
}

/** The printed report, cut into blocks that never break across two pages. */
export function renderReportPrintBlocks(model, reading = null, students = []) {
    const row = (...cards) => `<div class="wr-grid">${cards.join('')}</div>`;
    const blocks = [
        medals(model),
        highlights(model),
        row(weekSky(model), powers(model)),
        row(shiningCard(model), waitingCard(model)),
        model.trials.length ? row(trialsCard(model)) : '',
    ];
    if (reading) {
        const parts = readingParts(reading, { print: true, students });
        blocks.push(`<section class="wr-reading">${readingHead}${parts.story}</section>`, parts.lists, parts.quest, parts.family);
    }
    return blocks.filter(Boolean);
}

/** One A4 page: the painted head on the first, a slim one after it. `{ pageHtml, body }` slots are filled by reports.js. */
export function renderReportPrintPage(model, { first = false, scene = '', logo = '' } = {}) {
    return `<div class="wr-page${first ? ' wr-page--first' : ''}">
        <header class="wr-page__head">
            ${first && scene ? `<div class="wr-page__scene"><img src="${esc(scene)}" alt=""></div>` : ''}
            <span class="wr-page__logo">${logo}</span>
            <div class="wr-page__titles"><h1>${esc(model.className)}</h1><p>${first ? 'Weekly Report' : 'Weekly Report, continued'}${model.league ? ` · ${esc(model.league)}` : ''}</p></div>
            <span class="wr-page__week">${esc(model.week.label)}</span>
        </header>
        <div class="wr-page__body"></div>
        <footer class="wr-page__foot"><span>The Great Class Quest</span><span class="wr-page__no"></span></footer>
    </div>`;
}
