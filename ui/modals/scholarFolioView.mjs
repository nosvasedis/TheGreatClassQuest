// ui/modals/scholarFolioView.mjs: the words and shapes of the Scholar's Folio (pure markup).
// The controller (ui/modals/studentAnalytics.js) gathers a `model` and puts these into the shell
// (templates/modals/studentAnalytics.js). Numbers: features/scholarFolioCore.mjs. Drawings:
// features/scholarFolioArt.mjs. Styles: styles/student_analytics.css.
//
// model = { student, classData, folio, usage, schemes, seals, starfall, gentle, range }
// `gentle` (Pre-Junior): words instead of marks, no places, nobody compared with the class.

import { heroFaceAttr } from '../core/heroFace.mjs';
import { honourIconHtml } from '../honourIcons.mjs';
import { getNearestQualitativeLabel } from '../../features/assessmentConfig.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { sealBadgeHtml } from '../../features/heroSealsView.mjs';
import { ORACLE_ORB } from '../../features/scholarStudyArt.mjs';
import { TRIAL_TYPES } from '../../features/trialTypesCore.mjs';
import { SCROLL_TIERS, esc, formatPct, ringGaugeSvg, tierForPercent } from '../../features/scholarScrollCore.mjs';
import { FOLIO_RANGES, folioHeadline, ordinal, oracleMarkdown, shortDate, trialGroups } from '../../features/scholarFolioCore.mjs';
import { folioIcon, journeySvg, signSvg } from '../../features/scholarFolioArt.mjs';

export const TIER_LABEL = Object.fromEntries(SCROLL_TIERS.map((t) => [t.key, t.label]));
const GENTLE_WORD = { high: 'Blooming', mid: 'Growing', low: 'Budding', none: '' };
export const ORACLE_PROMPTS = [
    { id: 'report', icon: 'family', title: 'Parent meeting notes', text: 'A warm, honest summary to share with the family.' },
    { id: 'plan', icon: 'balance', title: 'Next-step plan', text: 'Three classroom moves for the next two weeks.' },
    { id: 'struggle', icon: 'lens', title: 'Where it gets hard', text: 'The weakest papers, what they suggest, how to help.' },
    { id: 'story', icon: 'book', title: 'The story so far', text: 'The trajectory in five short bullets.' }
];

export function firstName(name) {
    return String(name || '').trim().split(/\s+/)[0] || 'This scholar';
}
export const pct0 = (v) => formatPct(v, 0);
/** Whole percent, unless rounding would carry it over a band line (79.6 shows as 79.6%, not 80%). */
export const bandSafePct = (v) => ([50, 80].some((line) => v < line && Math.round(v) >= line) ? formatPct(v, 1) : pct0(v));
const kindOf = (type) => (type === 'dictation' ? 'dictation' : 'test');
const periodText = (range) => (range === 'year' ? 'this year' : `in the ${FOLIO_RANGES[range].toLowerCase()}`);

/** "10 above class", "level with class": the gap to the class in words. */
function gapWords(delta) {
    if (!Number.isFinite(delta)) return '';
    const n = Math.abs(Math.round(delta));
    return n === 0 ? 'level with class' : `${n} ${delta > 0 ? 'above' : 'below'} class`;
}
const gapDir = (delta) => (!Number.isFinite(delta) || Math.round(delta) === 0 ? 'level' : (delta > 0 ? 'up' : 'down'));

/** "Great!!" next to a percent, when the class grades that kind in words. */
export function qualFor(model, kind, pct) {
    const { schemes, usage } = model;
    let scheme = null;
    if (kind === 'test' || kind === 'dictation') scheme = schemes[kind];
    else if (usage.tests && usage.dictations) scheme = schemes.test.mode === 'qualitative' && schemes.dictation.mode === 'qualitative' ? schemes.test : null;
    else scheme = usage.dictations ? schemes.dictation : schemes.test;
    if (!scheme || scheme.mode !== 'qualitative' || !Number.isFinite(pct)) return '';
    return getNearestQualitativeLabel(scheme, pct);
}

/** One mark in as few words as possible: the class's own word, a percent, or a gentle word. */
export function markWord(model, kind, pct) {
    if (!Number.isFinite(pct)) return '';
    return qualFor(model, kind, pct) || (model.gentle ? GENTLE_WORD[tierForPercent(pct)] : pct0(pct));
}
/** One trial's mark: the word it was given, whatever the class uses today. */
const trialWord = (model, t) => t.word || markWord(model, t.type, t.pct);
/** The mark as the class wrote it ("17/20", "Great!!"); a Pre-Junior number becomes a word. */
export function writtenMark(model, trial) {
    const word = trialWord(model, trial);
    return model.gentle ? word : (trial.display || word);
}
const placeText = (t) => (t.rank ? `${t.joint ? 'joint ' : ''}${ordinal(t.rank)} of ${t.of}` : '');

/** The hero class's sign. One place, so new class emblems can be dropped in here. */
const heroClassSign = (heroClass) => (HERO_CLASSES[heroClass] ? honourIconHtml(HERO_CLASSES[heroClass].icon, 'sf-sig') : '');

// ─── The top of the page ─────────────────────────────────────────────────────

export function emptyHtml({ title, text, action = '' }) {
    return `<div class="sf-empty">
        <div class="sf-empty__scene">${journeySvg([], { width: 560, height: 190, axis: [] }).svg}</div>
        <p class="sf-empty__title">${esc(title)}</p>
        <p class="sf-empty__text">${esc(text)}</p>
        ${action}
    </div>`;
}
const wholeYearButton = (range) => (range === 'year' ? '' : '<button type="button" class="sf-btn" data-sf-range="year">Show the whole year</button>');

/** A class with no tests and no dictations: its children are not waiting for a mark. */
export const keepsNoMarks = (model) => !model.usage.any && !model.folio.trials.length;

function medalHtml(model) {
    const { folio, range, gentle } = model;
    const avg = folio.avg.overall;
    const has = Number.isFinite(avg);
    const word = has ? (gentle ? markWord(model, 'overall', avg) : bandSafePct(avg)) : '';
    const under = !has ? (model.usage.any ? 'no marks yet' : 'no marks') : (gentle ? 'overall' : (qualFor(model, 'overall', avg) || 'average'));
    return `<div class="sf-medal${gentle ? ' sf-medal--word' : ''}" data-tier="${folio.tier}" title="${has ? `${gentle ? 'All results' : 'Average of every trial'}, ${esc(FOLIO_RANGES[range].toLowerCase())}` : 'No results yet'}">
        ${gentle || !has ? '' : `<span class="sf-medal__ring">${ringGaugeSvg(avg, { size: 104, stroke: 10 })}</span>`}
        <span class="sf-medal__face"><b class="${word.length > 5 ? 'is-long' : ''}">${has ? esc(word) : folioIcon('quill')}</b><small>${esc(under)}</small></span>
    </div>`;
}

export function headHtml(model, { position = 0, total = 1, prev = null, next = null } = {}) {
    const { student, classData, folio, gentle } = model;
    const name = String(student.name || '');
    const longest = Math.max(0, ...name.split(/[\s-]+/).map((w) => w.length));
    const size = name.length > 34 || longest > 16 ? 'xl' : (name.length > 20 || longest > 12 ? 'l' : 'm');
    const head = keepsNoMarks(model)
        ? { mood: 'start', title: `${firstName(name)}’s story is in the seals`, line: 'This class keeps no marks. The Seal Book shows the way.' }
        : folioHeadline(folio, firstName(name));
    const avg = folio.avg.overall;
    const facts = [];
    if (!gentle && Number.isFinite(avg)) {
        if (folio.rank && folio.rankOf >= 2) {
            const joint = folio.tiedWith > 0;
            facts.push(folio.rank === 1
                ? `<span class="sf-fact">${folioIcon('crown')}${joint ? 'Joint top of the class' : 'Top of the class'}</span>`
                : `<span class="sf-fact">${folioIcon('class')}${joint ? 'Joint ' : ''}${ordinal(folio.rank)} of ${folio.rankOf}</span>`);
        }
        if (Number.isFinite(folio.classAvg.overall) && folio.rankOf >= 2) {
            const gap = avg - folio.classAvg.overall;
            facts.push(`<span class="sf-fact" data-dir="${gapDir(gap)}">${gapWords(gap)}</span>`);
        }
        facts.push(`<span class="sf-fact" data-tier="${folio.tier}">${esc(TIER_LABEL[folio.tier])}</span>`);
    }
    const turn = (who, sign, word, key) => `<button type="button" class="sf-round" data-sf-goto="${esc(who.id)}" title="${word}: ${esc(who.name)} (${key})" aria-label="${word} scholar, ${esc(who.name)}">${signSvg(sign)}</button>`;
    return `
        <div class="sf-who" data-sf-turn>
            <div class="sf-portrait">${student.avatar
        ? `<img src="${esc(student.avatar)}" alt="" decoding="async">`
        : `<span${heroFaceAttr(student.id)} class="sf-portrait__initial">${esc(name.charAt(0) || '?')}</span>`}</div>
            <div class="sf-who__words">
                <h2 id="sf-name" class="sf-name" data-size="${size}">${esc(name)}</h2>
                <p class="sf-meta"><span>${honourIconHtml(classData?.logo || '📜', 'sf-sig')}${esc(classData?.name || 'Class')}</span>${student.heroClass && HERO_CLASSES[student.heroClass] ? `<span>${heroClassSign(student.heroClass)}${esc(student.heroClass)}</span>` : ''}</p>
            </div>
        </div>
        <div class="sf-verdict" data-sf-turn>
            ${medalHtml(model)}
            <div class="sf-verdict__words">
                <p class="sf-verdict__title">${folio.trials.length ? folioIcon({ up: 'up', down: 'support', level: 'level', start: 'star' }[head.mood]) : ''}<span>${esc(head.title)}</span></p>
                <p class="sf-verdict__line">${esc(head.line)}</p>
                ${facts.length ? `<p class="sf-facts">${facts.join('')}</p>` : ''}
            </div>
        </div>
        <div class="sf-side">
            ${total > 1 ? `<div class="sf-pager" role="group" aria-label="Browse scholars">${turn(prev, 'left', 'Previous', '←')}<span><b>${position + 1}</b> of ${total}</span>${turn(next, 'right', 'Next', '→')}</div>` : ''}
            <div class="sf-tools">
                <button type="button" class="sf-tool" data-sf-act="print" title="Print, or save as PDF">${folioIcon('print')}<span>Print</span></button>
                <button type="button" class="sf-tool" data-sf-act="csv" title="Download as a spreadsheet (CSV)">${folioIcon('sheet')}<span>Spreadsheet</span></button>
            </div>
        </div>`;
}

export function rangeHtml(range, loading = false) {
    return Object.entries(FOLIO_RANGES).map(([key, label]) => {
        const busy = key === 'year' && loading;
        return `<button type="button" class="sf-seg__btn${range === key ? ' is-active' : ''}" data-sf-range="${key}" aria-pressed="${range === key}"${busy ? ' aria-busy="true"' : ''}>${busy ? 'Opening…' : label.replace('Last ', '')}</button>`;
    }).join('');
}

// ─── Overview ────────────────────────────────────────────────────────────────

/** The lines of the sky: percents, or the class's own words when everything is marked in words. */
export function journeyAxis(model) {
    const kinds = ['test', 'dictation'].filter((k) => model.folio.counts[k] > 0);
    const schemes = kinds.map((k) => model.schemes[k]);
    if (schemes.length && schemes.every((s) => s?.mode === 'qualitative')) {
        return (schemes[0].scale || []).map((s) => ({ at: s.normalizedPercent, text: s.label }));
    }
    if (model.gentle) return [];
    return [100, 80, 50].map((at) => ({ at, text: `${at}%` }));
}
export const journeyOptions = (model) => ({ axis: journeyAxis(model), wordsOf: (t) => trialWord(model, t), showClass: !model.gentle });

function wayHtml({ attrs = '', icon, label, value, note, i }) {
    return `<${attrs ? `button type="button" ${attrs}` : 'div'} class="sf-way" style="--i:${i}">
        ${folioIcon(icon)}
        <span class="sf-way__label">${label}</span>
        <b class="sf-way__value">${esc(value)}</b>
        <span class="sf-way__note">${note}</span>
    </${attrs ? 'button' : 'div'}>`;
}

/** Under the road: the best stone, the newest one, and how each kind goes. All lead to the Trials. */
function waysHtml(model) {
    const { folio, usage, gentle } = model;
    const { best, latest } = folio;
    const items = [
        { attrs: `data-sf-trial="${best.index}" title="Show this trial"`, icon: 'medal', label: 'Best result', value: trialWord(model, best), note: `${esc(best.name)}${best.title ? ` <i>${shortDate(best.time)}</i>` : ''}` },
        { attrs: `data-sf-trial="${latest.index}" title="Show this trial"`, icon: kindOf(latest.type), label: `Latest ${kindOf(latest.type)}`, value: trialWord(model, latest), note: `${esc(latest.name)}${!gentle && Number.isFinite(latest.delta) ? ` <i>${gapWords(latest.delta)}</i>` : (latest.title ? ` <i>${shortDate(latest.time)}</i>` : '')}` },
        ...['test', 'dictation'].filter((k) => (k === 'test' ? usage.tests : usage.dictations) || folio.counts[k] > 0).map((k) => {
            const n = folio.counts[k];
            return {
                attrs: n ? `data-sf-tab="trials" data-sf-kind="${k}" title="Show the ${k}s"` : '',
                icon: k,
                label: `All ${k}s`,
                value: n ? markWord(model, k, folio.avg[k]) : 'None yet',
                note: n ? `${n} paper${n === 1 ? '' : 's'}${!gentle && Number.isFinite(folio.classAvg[k]) ? `, class ${esc(markWord(model, k, folio.classAvg[k]))}` : ''}` : 'Waiting for a first one'
            };
        })
    ];
    return `<div class="sf-ways" data-count="${items.length}">${items.map((item, i) => wayHtml({ ...item, i })).join('')}</div>`;
}

function notesHtml(model) {
    const { folio, student, starfall } = model;
    const line = (icon, text, attrs = '') => `<li>${folioIcon(icon)}<span>${esc(text)}${attrs}</span></li>`;
    const group = (tone, title, icon) => {
        const items = folio.insights.filter((i) => i.tone === tone);
        const extra = [];
        if (tone === 'calm') {
            const n = folio.absences.length;
            if (n < 2) extra.push(line('calendar', n ? 'Absent once in the last 30 days.' : 'No absences in the last 30 days.'));
            if (starfall > 0) extra.push(line('star', `Starfall this month: +${starfall} star${starfall === 1 ? '' : 's'} from the Scholar’s Bonus.`));
        }
        if (!items.length && !extra.length) return '';
        return `<div class="sf-notes__group" data-tone="${tone}"><h4>${folioIcon(icon)}${title}</h4><ul>${items.map((i) => line(i.icon, i.text, i.about === 'missed' ? ' <button type="button" class="sf-link" data-sf-tab="trials" data-sf-focus="missed">Show them</button>' : '')).join('')}${extra.join('')}</ul></div>`;
    };
    return `<section class="sf-notes" aria-label="What the results say about ${esc(firstName(student.name))}" data-selectable>
        ${group('good', 'Shining', 'sun')}${group('watch', 'Keep an eye on', 'eye')}${group('calm', 'Worth knowing', 'quill')}
    </section>`;
}

/** The Seal Book's own door, for a child whose class keeps no marks. */
function sealDoorHtml(model) {
    const { seals, student } = model;
    const latest = seals.latest;
    return `<button type="button" class="sf-door" data-sf-tab="seals">${sealBadgeHtml(latest?.id, 84)}<span><b>${latest ? esc(latest.name) : `${esc(firstName(student.name))}’s Seal Book`}</b>${latest ? `Latest of ${seals.earnedCount} Hero Seal${seals.earnedCount === 1 ? '' : 's'}` : 'See which Hero Seals are close'}</span></button>`;
}

export function overviewHtml(model) {
    const { folio, usage, student, classData, range, gentle } = model;
    const name = firstName(student.name);
    if (!folio.trials.length) {
        const off = !usage.any;
        return `<div class="sf-start">
            ${off
        ? emptyHtml({ title: `${classData?.name || 'This class'} keeps no marks`, text: 'Tests and dictations are switched off for this class. The secretary can turn them on in Grading.' })
        : emptyHtml({ title: `No results for ${name} ${periodText(range)}`, text: range === 'year' ? 'Log a test or dictation on the Scholar’s Scroll and the first stone appears here.' : 'Try a longer period, or log a trial on the Scholar’s Scroll.', action: wholeYearButton(range) })}
            <div class="sf-start__side">${sealDoorHtml(model)}${notesHtml(model)}</div>
        </div>`;
    }
    const kinds = ['test', 'dictation'].filter((k) => folio.counts[k]);
    return `<div class="sf-glance">
        <section class="sf-journey">
            <div class="sf-legend" aria-hidden="true">
                ${kinds.map((k) => `<span><i class="sf-key sf-key--${k}"></i>${TRIAL_TYPES[k].label}</span>`).join('')}
                ${folio.trials.some((t) => t.isBest) ? `<span>${folioIcon('star')}Personal best</span>` : ''}
                ${!gentle && folio.trials.some((t) => Number.isFinite(t.classAvg)) ? '<span><i class="sf-key sf-key--class"></i>Class on the same paper</span>' : ''}
            </div>
            <div class="sf-chart" id="sf-chart">
                <div class="sf-chart__canvas" id="sf-chart-canvas"></div>
                <div class="sf-chart__tip" id="sf-chart-tip" role="status" aria-live="polite"></div>
            </div>
            ${waysHtml(model)}
        </section>
        ${notesHtml(model)}
    </div>`;
}

export function tipHtml(model, trial) {
    const mark = writtenMark(model, trial);
    const percent = pct0(trial.pct);
    return `<span class="sf-tip__kind">${folioIcon(kindOf(trial.type))}${TRIAL_TYPES[kindOf(trial.type)].label}, ${shortDate(trial.time, true)}</span>
        <b class="sf-tip__name">${esc(trial.name)}</b>
        <span class="sf-tip__score" data-tier="${trial.tier}"><b>${esc(mark)}</b>${!model.gentle && mark !== percent ? percent : ''}</span>
        ${model.gentle ? '' : `<span>${Number.isFinite(trial.classAvg) ? `Class ${pct0(trial.classAvg)}, ${gapWords(trial.delta)}${trial.rank ? `<br>${placeText(trial)}` : ''}` : 'Only result on this paper'}</span>`}`;
}

// ─── Trials ──────────────────────────────────────────────────────────────────

function meterHtml(pct, tier, classAvg) {
    return `<span class="sf-meter"><i class="sf-meter__fill" data-tier="${tier}" style="--w:${(Math.max(3, pct) / 100).toFixed(3)}"></i>${Number.isFinite(classAvg) ? `<i class="sf-meter__class" style="left:${classAvg.toFixed(1)}%"></i>` : ''}</span>`;
}

function kindCardHtml(model, kind, active) {
    const { folio, gentle } = model;
    const all = kind === 'all';
    const n = folio.counts[kind];
    const mine = all ? folio.avg.overall : folio.avg[kind];
    const cls = all ? folio.classAvg.overall : folio.classAvg[kind];
    const best = all ? null : folio.trials.filter((t) => t.type === kind).reduce((b, t) => (!b || t.pct >= b.pct ? t : b), null);
    return `<button type="button" class="sf-kind${active ? ' is-active' : ''}" data-sf-filter="${kind}" aria-pressed="${active}"${n ? '' : ' disabled'}>
        ${folioIcon(all ? 'scroll' : kind)}
        <span class="sf-kind__name">${all ? 'All trials' : TRIAL_TYPES[kind].plural}<small>${n ? `${n} paper${n === 1 ? '' : 's'}` : 'none yet'}</small></span>
        <b>${Number.isFinite(mine) ? esc(markWord(model, all ? 'overall' : kind, mine)) : ''}</b>
        ${n && !gentle ? `${meterHtml(mine, tierForPercent(mine), folio.rankOf >= 2 ? cls : NaN)}<small class="sf-kind__foot">${Number.isFinite(cls) && folio.rankOf >= 2 ? `Class ${esc(markWord(model, all ? 'overall' : kind, cls))}` : ''}${best ? `<span>Best ${esc(trialWord(model, best))}</span>` : ''}</small>` : ''}
    </button>`;
}

function trialRowHtml(model, t, i) {
    const { gentle } = model;
    const date = new Date(t.time);
    const mark = writtenMark(model, t);
    const percent = pct0(t.pct);
    const badges = [
        !gentle && t.isTop ? `<span>${folioIcon('crown')}Top of class</span>` : '',
        t.isBest ? `<span>${folioIcon('medal')}Personal best</span>` : '',
        t.type === 'test' && t.pct >= 95 ? `<span>${folioIcon('star')}Starfall mark</span>` : ''
    ].join('');
    return `<li class="sf-trial${gentle ? ' sf-trial--gentle' : ''}" data-tier="${t.tier}" data-index="${t.index}" style="--i:${Math.min(i, 14)}">
        ${folioIcon(kindOf(t.type))}
        <span class="sf-trial__main"><b class="sf-trial__name">${esc(t.title || TRIAL_TYPES[kindOf(t.type)].label)}</b>
            <span class="sf-trial__sub"><time datetime="${esc(t.date)}">${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</time>${!gentle && t.rank ? `<span>${placeText(t)}</span>` : ''}</span>
            ${badges ? `<span class="sf-trial__badges">${badges}</span>` : ''}</span>
        ${gentle ? '' : `<span class="sf-trial__bar">${meterHtml(t.pct, t.tier, t.classAvg)}<small>${Number.isFinite(t.classAvg) ? `Class ${pct0(t.classAvg)}` : 'Only result on this paper'}</small></span>`}
        <span class="sf-trial__score"><b>${esc(mark)}</b>${!gentle && mark !== percent ? `<small>${percent}</small>` : ''}</span>
        ${gentle ? '' : `<span class="sf-trial__gap" data-dir="${gapDir(t.delta)}" title="Points against the class average of this paper">${gapWords(t.delta)}</span>`}
    </li>`;
}

export function trialsHtml(model, { filter = 'all', sort = 'newest' } = {}) {
    const { folio, student, range, gentle } = model;
    if (!folio.trials.length && !folio.missed.length) {
        return emptyHtml({ title: 'No trials here yet', text: `Nothing graded for ${firstName(student.name)} ${periodText(range)}.`, action: wholeYearButton(range) });
    }
    const kinds = ['test', 'dictation'].filter((k) => folio.counts[k]);
    let at = 0;
    const groups = trialGroups(folio.trials, { filter, sort }).map((g) => `<section class="sf-month"><h3>${esc(g.label)}</h3><ol>${g.trials.map((t) => trialRowHtml(model, t, at++)).join('')}</ol></section>`).join('');
    return `<div class="sf-trials">
        <aside class="sf-trials__side">
            <div class="sf-kinds" role="group" aria-label="Show">${(kinds.length > 1 ? ['all', ...kinds] : kinds).map((k) => kindCardHtml(model, k, filter === k || kinds.length === 1)).join('')}</div>
            ${folio.missed.length ? `<section class="sf-missed" id="sf-missed"><h3>${folioIcon('hourglass')}No mark yet</h3>
                <ul>${folio.missed.map((m) => `<li>${folioIcon(kindOf(m.type))}<span><b>${esc(m.name)}</b>${shortDate(m.time)}${gentle ? '' : `, class ${esc(markWord(model, m.type, m.classAvg))}`}</span></li>`).join('')}</ul>
                <p>Most of the class sat ${folio.missed.length === 1 ? 'this paper' : 'these papers'}.${folio.missed.some((m) => m.type === 'test') ? ' Tests can be made up from the Test desk on the Scholar’s Scroll.' : ''}</p></section>` : ''}
        </aside>
        <div class="sf-trials__list" data-selectable>
            ${folio.trials.length > 1 ? `<div class="sf-seg sf-sort" role="group" aria-label="Order">${[['newest', 'Newest first'], ['oldest', 'Oldest first'], ['best', 'Best first']].map(([val, text]) => `<button type="button" class="sf-seg__btn${val === sort ? ' is-active' : ''}" data-sf-sort="${val}" aria-pressed="${val === sort}">${text}</button>`).join('')}</div>` : ''}
            ${groups || `<p class="sf-quiet">No marks for ${esc(firstName(student.name))} ${periodText(range)}.</p>`}
        </div>
    </div>`;
}

// ─── Oracle ──────────────────────────────────────────────────────────────────

const orb = `<span class="sf-orb" aria-hidden="true">${ORACLE_ORB}</span>`;

function answerHtml(entry, i) {
    return `<article class="sf-letter${entry.error ? ' sf-letter--error' : ''}">
        <header><h3>${esc(entry.question)}</h3>${entry.error ? '' : `<button type="button" class="sf-tool sf-tool--sm" data-sf-copy="${i}" title="Copy this answer">${folioIcon('copy')}<span>Copy</span></button>`}</header>
        <div data-selectable>${entry.error ? `<p>${esc(entry.error)}</p>` : oracleMarkdown(entry.text)}</div>
    </article>`;
}

export function oracleHtml(model, { log = [], busy = false, open = true } = {}) {
    const name = firstName(model.student.name);
    if (!open) {
        return `<div class="sf-locked">${orb}
            <p class="sf-empty__title">The Oracle reads the folio for you</p>
            <p class="sf-empty__text">Parent-meeting notes, a next-step plan and answers to your own questions, written from ${esc(name)}’s results. Part of the Elite plan.</p>
            <button type="button" class="sf-btn sf-btn--wax" data-sf-act="upgrade">See Elite</button>
        </div>`;
    }
    if (!model.folio.trials.length) return emptyHtml({ title: 'Nothing to read yet', text: `The Oracle needs at least one graded trial for ${name}.` });
    const off = busy ? ' disabled' : '';
    return `<div class="sf-oracle">
        <div class="sf-oracle__ask">
            <div class="sf-oracle__intro">${orb}<div><h3>Ask the Oracle</h3><p>Written from the results on this folio (${esc(FOLIO_RANGES[model.range].toLowerCase())}). Read it before you share it.</p></div></div>
            <div class="sf-prompts">${ORACLE_PROMPTS.map((p, i) => `<button type="button" class="sf-prompt" data-sf-prompt="${p.id}" style="--i:${i}"${off}>${folioIcon(p.icon)}<span><b>${p.title}</b>${p.text}</span></button>`).join('')}</div>
            <form class="sf-question" id="sf-oracle-form">
                <label class="sr-only" for="sf-oracle-input">Your question about ${esc(name)}</label>
                <input id="sf-oracle-input" type="text" autocomplete="off" maxlength="400" placeholder="Your own question about ${esc(name)}"${off}>
                <button type="submit" class="sf-btn sf-btn--wax"${off}>Ask</button>
            </form>
        </div>
        <div class="sf-oracle__log" id="sf-oracle-log" aria-live="polite">
            ${busy ? `<div class="sf-letter sf-letter--writing">${folioIcon('quill', 'sf-writing')}<span>The Oracle is writing…</span></div>` : ''}
            ${log.map(answerHtml).join('')}
            ${busy || log.length ? '' : `<div class="sf-letter sf-letter--blank">${folioIcon('quill')}<p>Pick a question. The answer is written here.</p></div>`}
        </div>
    </div>`;
}

// ─── Print ───────────────────────────────────────────────────────────────────

/** A clean one-page report; the browser's dialog also saves it as PDF. */
export function printHtml(model, today = new Date()) {
    const { folio, student, classData, range, gentle } = model;
    const chart = folio.trials.length ? journeySvg(folio.trials, { width: 700, height: 240, ...journeyOptions(model) }).svg : '';
    const head = folioHeadline(folio, firstName(student.name));
    const cells = (list, tag) => `<tr>${list.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
    const columns = gentle ? ['Date', 'Kind', 'Trial', 'Result'] : ['Date', 'Kind', 'Trial', 'Mark', '%', 'Class', 'Place'];
    const rows = folio.trials.slice().reverse().map((t) => cells([
        esc(shortDate(t.time, true)), TRIAL_TYPES[kindOf(t.type)].label, esc(t.name), esc(writtenMark(model, t)),
        ...(gentle ? [] : [pct0(t.pct), Number.isFinite(t.classAvg) ? pct0(t.classAvg) : '', placeText(t)])
    ], 'td')).join('');
    const stat = (label, value) => `<div><span class="k">${label}</span><b>${value}</b></div>`;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(student.name)} · Scholar’s Folio</title>
    <style>
        @page { margin: 14mm; }
        body { font: 12px/1.45 Fredoka, 'Open Sans', Arial, sans-serif; color: #3a2616; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        h1 { font-size: 24px; margin: 0; } .k { font-size: 11px; font-weight: 600; color: #8a5a1c; margin: 0 0 4px; }
        .meta { color: #6b4a2d; margin: 2px 0 10px; } .said { margin: 0; font-size: 14px; }
        .stats { display: flex; gap: 22px; margin: 10px 0 14px; padding: 10px 0; border-block: 1px solid #e6cf9f; }
        .stats b { display: block; font-size: 18px; } ul { margin: 4px 0 12px 16px; padding: 0; } li { margin: 2px 0; }
        table { width: 100%; font: inherit; border-collapse: collapse; margin-top: 8px; } th, td { text-align: left; padding: 4px 6px; border-bottom: 1px solid #efe2c6; } th { color: #8a5a1c; font-weight: 600; } tr { break-inside: avoid; }
        svg { width: 100%; height: auto; } .sf-road__guide { display: none; }
    </style></head><body>
        <p class="k">Scholar’s Folio · ${esc(FOLIO_RANGES[range])}</p>
        <h1>${esc(student.name)}</h1>
        <p class="meta">${esc(classData?.name || '')} · printed ${esc(today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
        ${folio.trials.length ? `<p class="said"><b>${esc(head.title)}.</b> ${esc(head.line)}</p>` : ''}
        <div class="stats">
            ${Number.isFinite(folio.avg.overall) ? stat(gentle ? 'Overall' : 'Average', esc(gentle ? markWord(model, 'overall', folio.avg.overall) : bandSafePct(folio.avg.overall))) : ''}
            ${!gentle && Number.isFinite(folio.classAvg.overall) ? stat('Class average', pct0(folio.classAvg.overall)) : ''}
            ${!gentle && folio.rank ? stat('Place', `${ordinal(folio.rank)} of ${folio.rankOf}`) : ''}
            ${stat('Trials', folio.trials.length)}${stat('Absences (30 days)', folio.absences.length)}
        </div>
        ${chart}
        ${folio.insights.length ? `<p class="k" style="margin-top:12px">What the results say</p><ul>${folio.insights.map((i) => `<li>${esc(i.text)}</li>`).join('')}</ul>` : ''}
        ${rows ? `<table><thead>${cells(columns, 'th')}</thead><tbody>${rows}</tbody></table>` : ''}
    </body></html>`;
}
