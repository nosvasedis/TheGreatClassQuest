// features/trialHistory.js — the Trial History window. The teacher walks through the months of the
// year: the newest are already in the app, an older one is read for this class when it is reached
// (scrolling on, or a tap on the road) and kept for the session. Months: trialMonths*.js.
// Markup: trialHistoryView.mjs · styles/trial_history.css · PDF: trialHistoryPdf.js
import '../styles/trial_history.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { showToast } from '../ui/effects.js';
import * as modals from '../ui/modals/index.js';
import {
    getAssessmentSchemeForClass, getAssessmentValueLabel, getClassAssessmentUsage, getNearestQualitativeLabel,
    getNormalizedPercentForScore, isUnmarkableScore
} from './assessmentConfig.js';
import { SCROLL_TIERS, formatPct, groupTrialSessions, mean, tierForPercent } from './scholarScrollCore.mjs';
import { avatarMarkup, findScrollClass, openSingleTrialEditModal } from './scholarScroll.js';
import { folioIcon } from './scholarFolioArt.mjs';
import { studySign } from './scholarStudyArt.mjs';
import { EARLIER, monthBounds, monthKeyOf, monthName, monthRoad, monthsText } from './trialMonthsCore.mjs';
import { noteTrialsChanged, onTrialsChanged, trialMonths, trialYearStart } from './trialMonths.js';
import { historyEmptyHtml, kindTabHtml, monthsHtml, roadHtml, scholarsHtml, searchedHtml, segHtml } from './trialHistoryView.mjs';

const $ = (id) => document.getElementById(id);
const byName = (a, b) => a.localeCompare(b);
const dwell = 220; // ms a closed folder must stay in view before it opens

const view = {
    classId: null,
    mode: 'trial',       // 'trial' = by paper · 'student' = one line per scholar
    order: 'name',       // 'name' | 'score-desc' | 'score-asc'
    query: '',
    opened: new Map(),   // paper key → true/false, as the teacher left it
    failed: new Set(),
    here: '',
    moved: false         // the teacher scrolled since the last month opened
};

const isGentle = (classData) => ['Pre-Junior', 'Nursery'].includes(classData?.questLevel);
const timeOf = (score) => utils.parseFlexibleDate(score.date)?.getTime() ?? null;
const kindNow = () => document.querySelector('#trial-history-view-toggle .active-toggle')?.dataset.view || 'test';
const isOpen = () => !$('trial-history-modal')?.classList.contains('hidden');
const liveRows = (classId) => (state.get('allWrittenScores') || []).filter((s) => s.classId === classId && s.date);

/** The months, newest first, with the rows of those at hand. */
function readRoad(classId) {
    const start = trialYearStart();
    const live = new Map();
    liveRows(classId).forEach((row) => {
        const time = timeOf(row);
        if (time === null) return;
        const key = time < start.getTime() ? EARLIER : monthKeyOf(new Date(time));
        if (!live.has(key)) live.set(key, []);
        live.get(key).push(row);
    });
    const wholeYearOnly = state.get('schoolYearState')?.enforceActiveYearQueries === true;
    return monthRoad({ start, extra: [...live.keys()].filter((k) => k !== EARLIER), withEarlier: !wholeYearOnly }).map((m) => {
        const has = m.live || trialMonths.has(classId, m.key);
        const rows = new Map();
        if (has) {
            // The live copy of a mark wins over the one read with its month.
            trialMonths.rows(classId, m.key).forEach((row) => rows.set(row.id, row));
            (live.get(m.key) || []).forEach((row) => rows.set(row.id, row));
        }
        return {
            key: m.key,
            name: monthName(m.key, { start }),
            title: monthName(m.key, { start, year: true }),
            state: has ? 'open' : trialMonths.isReading(classId, m.key) ? 'reading' : view.failed.has(m.key) ? 'failed' : 'closed',
            rows: [...rows.values()]
        };
    });
}

/** Opens one month in place. Nothing else on the page moves while it is on its way. */
async function openMonth(classId, key) {
    const failures = view.failed;
    const session = state.getSessionRevision(), year = state.getActiveSchoolYearKey();
    const stillOpen = () => failures === view.failed && view.classId === classId && isOpen()
        && state.getSessionRevision() === session && state.getActiveSchoolYearKey() === year;
    failures.delete(key);
    view.moved = false;
    const job = trialMonths.open(classId, key);
    if (stillOpen()) renderTrialHistoryContent(classId, kindNow());
    try {
        await job;
    } catch (error) {
        if (!stillOpen()) return;
        console.warn('Trial month could not be read:', error);
        failures.add(key);
    }
    if (stillOpen()) renderTrialHistoryContent(classId, kindNow());
}

function goToMonth(key) {
    const host = $('trial-history-content');
    const section = host?.querySelector(`[data-month="${CSS.escape(key)}"]`);
    if (section) host.scrollTop += section.getBoundingClientRect().top - host.getBoundingClientRect().top - 4;
    markHere(key);
}

function markHere(key) {
    if (!key || view.here === key) return;
    view.here = key;
    document.querySelectorAll('#trial-history-road .th-stop').forEach((stop) => {
        const btn = stop.querySelector('[data-th-month]');
        const on = btn?.dataset.thMonth === key;
        stop.classList.toggle('is-here', on);
        if (on) { btn.setAttribute('aria-current', 'true'); btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else btn?.removeAttribute('aria-current');
    });
}

/** Follows the page: which month is on top, and whether the next closed folder has been reached. */
let reachTimer = 0;
function follow() {
    const host = $('trial-history-content');
    if (!host || view.mode !== 'trial' || view.query) return;
    const box = host.getBoundingClientRect();
    const sections = [...host.querySelectorAll('[data-month]')];
    const atEnd = host.scrollHeight > host.clientHeight + 4 && host.scrollTop + host.clientHeight >= host.scrollHeight - 2;
    const top = atEnd ? null : sections.find((s) => s.getBoundingClientRect().bottom > box.top + 40);
    if (top) markHere(top.dataset.month);

    clearTimeout(reachTimer);
    if (!view.moved) return;
    reachTimer = setTimeout(() => {
        const folder = host.querySelector('.th-folder.is-next:not(.is-failed)');
        const key = folder?.dataset.thMonth;
        if (!key || key === EARLIER || !isOpen() || view.mode !== 'trial' || view.query) return;
        const r = folder.getBoundingClientRect();
        if (r.top < host.getBoundingClientRect().bottom - 24) void openMonth(view.classId, key);
    }, dwell);
}

function buildTools() {
    $('trial-history-mode-toggle').innerHTML = segHtml('mode', [['trial', 'By trial'], ['student', 'By scholar']], view.mode, 'Arrange');
    $('trial-history-sort-row').innerHTML = segHtml('order', [['name', 'A to Z'], ['score-desc', 'Highest'], ['score-asc', 'Lowest']], view.order, 'Order of scholars');
}

/** @param {{ paper?: string }} [options] a paper to show opened (its key on the Scholar's Scroll line) */
export function openTrialHistoryModal(classId, options = {}) {
    if (!classId) return;
    const classData = findScrollClass(classId);
    if (!classData) return;
    Object.assign(view, { classId, mode: 'trial', order: 'name', query: '', here: '', moved: false });
    view.opened = new Map();
    view.failed = new Set();

    const modal = $('trial-history-modal');
    modal.dataset.classId = classId;
    $('trial-history-class').textContent = `${classData.logo || ''} ${classData.name || ''}`.trim();

    const usage = getClassAssessmentUsage(classData);
    const live = liveRows(classId);
    const showTests = usage.tests || live.some((s) => s.type === 'test');
    const showDictations = usage.dictations || live.some((s) => s.type === 'dictation');
    const paperKind = String(options.paper || '').split('|')[0];
    const kind = ['test', 'dictation'].includes(paperKind) ? paperKind : (showTests ? 'test' : 'dictation');
    if (options.paper) view.opened.set(options.paper, true);

    const kinds = $('trial-history-view-toggle');
    kinds.innerHTML = `${showTests ? kindTabHtml('test', 'Tests', kind === 'test') : ''}${showDictations ? kindTabHtml('dictation', 'Dictations', kind === 'dictation') : ''}`;
    const redraw = () => renderTrialHistoryContent(classId, kindNow());
    kinds.onclick = (e) => {
        const btn = e.target.closest('.toggle-btn');
        if (!btn || btn.classList.contains('active-toggle')) return;
        kinds.querySelectorAll('.toggle-btn').forEach((b) => {
            b.classList.toggle('active-toggle', b === btn);
            b.setAttribute('aria-selected', String(b === btn));
        });
        view.moved = false;
        redraw();
        $('trial-history-content').scrollTop = 0;
    };

    buildTools();
    $('trial-history-controls-container').onclick = (e) => {
        const btn = e.target.closest('[data-mode], [data-order]');
        if (!btn) return;
        if (btn.dataset.mode) { view.mode = btn.dataset.mode; view.moved = false; } else view.order = btn.dataset.order;
        buildTools();
        redraw();
    };

    const search = $('trial-history-search');
    search.value = '';
    search.oninput = () => { view.query = search.value.trim(); redraw(); };

    const pressMonth = (key) => {
        const month = readRoad(classId).find((m) => m.key === key);
        if (!month) return;
        const opening = view.opened;
        const go = () => { if (isOpen() && opening === view.opened && view.mode === 'trial' && !view.query) goToMonth(key); };
        if (month.state === 'open') { go(); return; }
        if (month.state === 'reading') return;
        const job = openMonth(classId, key);
        go();
        void job.then(go);
    };
    $('trial-history-road').onclick = (e) => {
        const btn = e.target.closest('[data-th-month]');
        if (btn) pressMonth(btn.dataset.thMonth);
    };

    const content = $('trial-history-content');
    content.onclick = (e) => {
        const bin = e.target.closest('.delete-trial-btn');
        if (bin) {
            const id = bin.dataset.trialId;
            import('../db/actions/index.js').then((actions) => actions.handleDeleteTrial(id, () => noteTrialsChanged({ classId, removed: [id] })));
            return;
        }
        const pen = e.target.closest('.edit-trial-btn');
        if (pen) { openSingleTrialEditModal(classId, pen.dataset.trialId); return; }
        const folder = e.target.closest('[data-th-month]');
        if (folder) { pressMonth(folder.dataset.thMonth); return; }
        if (e.target.closest('[data-th-clear-search]')) {
            search.value = '';
            view.query = '';
            redraw();
            search.focus();
            return;
        }
        const head = e.target.closest('.th-trial__head');
        if (!head) return;
        const key = head.closest('.th-trial').dataset.key;
        view.opened.set(key, head.getAttribute('aria-expanded') !== 'true');
        redraw();
        content.querySelector(`.th-trial[data-key="${CSS.escape(key)}"] .th-trial__head`)?.focus({ preventScroll: true });
    };
    // Only the teacher's own movement opens the next folder, never the page settling by itself.
    const moved = () => { view.moved = true; follow(); };
    content.onwheel = (e) => { if (e.deltaY > 0) moved(); };
    content.ontouchmove = moved;
    content.onpointerdown = (e) => { if (e.target === content) view.moved = true; }; // the scrollbar
    content.onkeydown = (e) => { if (['PageDown', 'ArrowDown', 'End', ' '].includes(e.key) && !e.target.closest('button')) moved(); };
    content.onscroll = follow;

    const actions = $('trial-history-actions');
    actions.innerHTML = `<button id="trial-history-export-btn" type="button" class="th-btn" title="Make a PDF of tests, dictations or one scholar's marks">${folioIcon('print')}<span>PDF</span></button>`;
    $('trial-history-export-btn').onclick = () => openExportSheet(classId, classData, { showTests, showDictations });

    renderTrialHistoryContent(classId, kind);
    content.scrollTop = 0;
    markHere(view.here || monthKeyOf(new Date()));
    modals.showAnimatedModal('trial-history-modal');
    if (options.paper) void showPaper(classId, options.paper);
}

/** The paper picked on the wall; it can hang in the month the app holds only the end of. */
async function showPaper(classId, paper) {
    const find = () => $('trial-history-content').querySelector(`.th-trial[data-key="${CSS.escape(paper)}"]`);
    const key = paper.match(/\d{4}-\d{2}(?=-\d{2})/)?.[0];
    if (!find() && key && readRoad(classId).some((m) => m.key === key && m.state === 'closed')) await openMonth(classId, key);
    requestAnimationFrame(() => find()?.scrollIntoView({ block: 'center' }));
}

// A mark corrected, added or deleted anywhere: the open window follows.
onTrialsChanged(({ classId }) => {
    if (isOpen() && view.classId === classId) renderTrialHistoryContent(classId, kindNow());
});

/** PDF: loads the sheet and its tools only when pressed, and reads only the months the period needs. */
async function openExportSheet(classId, classData, { showTests, showDictations }) {
    const btn = $('trial-history-export-btn');
    if (btn) btn.disabled = true;
    const rowsAtHand = () => readRoad(classId).flatMap((m) => m.rows);
    /** Months of the period that are still closed. No start = everything there is. */
    const missing = (from) => readRoad(classId).filter((m) => m.state !== 'open' && (!from || (m.key !== EARLIER && monthBounds(m.key).to > utils.getLocalIsoDateString(from))));
    try {
        const { openTrialHistoryExport } = await import('./trialHistoryPdf.js');
        const fullClass = findScrollClass(classId) || classData;
        const pctCache = new Map();
        openTrialHistoryExport({
            mount: document.querySelector('#trial-history-modal .th-book'),
            classData: fullClass,
            view: kindNow(),
            kindsAvailable: [showTests && 'test', showDictations && 'dictation'].filter(Boolean),
            students: state.get('allStudents') || [],
            loadedScores: rowsAtHand,
            needsMonths: (from) => missing(from).length > 0,
            fetchMonths: async (from) => {
                await Promise.all(missing(from).map((m) => trialMonths.open(classId, m.key)));
                if (isOpen()) renderTrialHistoryContent(classId, kindNow());
                return rowsAtHand();
            },
            pctOf: (score) => {
                if (!pctCache.has(score.id)) {
                    const p = getNormalizedPercentForScore(score, fullClass);
                    pctCache.set(score.id, Number.isFinite(p) ? p : null);
                }
                return pctCache.get(score.id);
            },
            labelOf: (score) => getAssessmentValueLabel(score, fullClass),
            timeOf,
            isUnmarkable: isUnmarkableScore,
            teacherName: state.get('currentTeacherName') || '',
            schoolName: state.get('schoolName') || '',
            toast: showToast
        });
    } catch (err) {
        console.error('Trial History export failed to open:', err);
        showToast('Could not open the PDF export. Please try again.', 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

export function renderTrialHistoryContent(classId, kind) {
    const content = $('trial-history-content');
    if (!content || view.classId !== classId) return;
    const classData = findScrollClass(classId);
    const gentle = isGentle(classData);
    const students = state.get('allStudents') || [];
    const studentById = new Map(students.map((s) => [s.id, s]));
    const currentUserId = state.get('currentUserId');
    const scheme = getAssessmentSchemeForClass(classData, kind);
    const markOf = (pct) => {
        if (!Number.isFinite(pct)) return '–';
        if (scheme?.mode === 'qualitative') return getNearestQualitativeLabel(scheme, pct);
        return gentle ? SCROLL_TIERS.find((t) => t.key === tierForPercent(pct))?.label || '' : formatPct(pct, 0);
    };
    const pctOf = (score) => {
        const p = getNormalizedPercentForScore(score, classData);
        return Number.isFinite(p) ? p : null;
    };
    const describe = (score) => {
        const pct = pctOf(score);
        const unmarkable = isUnmarkableScore(score);
        const raw = getAssessmentValueLabel(score);
        const student = studentById.get(score.studentId);
        return {
            score, pct, unmarkable, student,
            name: student?.name || 'Former scholar',
            label: gentle && !unmarkable && !score.scoreQualitative ? markOf(pct) : (raw || (pct !== null ? formatPct(pct, 0) : '–')),
            mine: score.teacherId === currentUserId,
            time: timeOf(score),
            title: score.title || (kind === 'dictation' ? 'Dictation' : 'Test')
        };
    };
    const order = {
        name: (a, b) => byName(a.name, b.name),
        'score-desc': (a, b) => ((b.pct ?? -1) - (a.pct ?? -1)) || byName(a.name, b.name),
        'score-asc': (a, b) => ((a.pct ?? 101) - (b.pct ?? 101)) || byName(a.name, b.name)
    }[view.order];

    const months = readRoad(classId);
    const open = months.filter((m) => m.state === 'open');
    const rows = open.flatMap((m) => m.rows).filter((s) => s.type === kind);
    // Grouped over all open months at once, so a makeup in the next month still joins its paper.
    let sessions = groupTrialSessions(rows, timeOf).sort((a, b) => (b.time ?? 0) - (a.time ?? 0));
    const start = trialYearStart();
    const monthOf = (s) => {
        if (s.time && s.time < start.getTime()) return EARLIER;
        const key = s.time ? monthKeyOf(new Date(s.time)) : months[0].key;
        return months.some((m) => m.key === key) ? key : EARLIER;
    };
    const perMonth = new Map();
    sessions.forEach((s) => { const key = monthOf(s); perMonth.set(key, (perMonth.get(key) || 0) + 1); });
    const roadMonths = months.map((m) => ({ ...m, count: perMonth.get(m.key) || 0 }));
    const span = monthsText(open.map((m) => m.key), start);

    if (!view.here) view.here = months[0].key;
    $('trial-history-road').innerHTML = roadHtml(roadMonths, { kind, here: view.mode === 'trial' ? view.here : '' });
    const avg = mean(rows.map(pctOf));
    $('trial-history-summary').textContent = sessions.length
        ? `${sessions.length} ${kind}${sessions.length === 1 ? '' : 's'} from ${span}${gentle || avg === null ? '' : `, average ${markOf(avg)}`}`
        : `Showing ${span}`;

    const q = view.query.toLowerCase();
    const next = roadMonths.find((m) => m.state !== 'open');
    const helpers = { kind, avatar: avatarMarkup, gentle, markOf, span };
    const keep = content.scrollTop;
    let html = '';

    if (view.mode === 'student') {
        const marks = new Map();
        rows.map(describe).forEach((r) => marks.set(r.score.studentId, [...(marks.get(r.score.studentId) || []), r]));
        const cards = students.filter((s) => s.classId === classId || marks.has(s.id)).map((student) => {
            const list = (marks.get(student.id) || []).sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
            const pcts = list.map((m) => m.pct).filter((p) => p !== null);
            return { student, name: student.name || '', marks: list, pcts, avg: mean(pcts), pct: mean(pcts) };
        }).filter((c) => !q || c.name.toLowerCase().includes(q) || c.marks.some((m) => m.title.toLowerCase().includes(q)));
        const withMarks = cards.filter((c) => c.marks.length).sort(order);
        const without = cards.filter((c) => !c.marks.length).map((c) => c.student);
        if (cards.length) html = scholarsHtml(withMarks, without, helpers);
    } else {
        if (q) {
            sessions = sessions.map((s) => {
                if ((s.title || kind).toLowerCase().includes(q)) return s;
                const hits = s.scores.filter((score) => (studentById.get(score.studentId)?.name || '').toLowerCase().includes(q));
                return hits.length ? { ...s, scores: hits, filtered: true } : null;
            }).filter(Boolean);
        }
        sessions = sessions.map((s, i) => ({
            ...s,
            month: monthOf(s),
            open: view.opened.get(s.key) ?? (q ? i < 6 : i === 0 && !view.opened.size),
            results: s.scores.map((score) => ({ ...describe(score), later: score.date !== s.date ? timeOf(score) : null })).sort(order)
        }));
        const sections = roadMonths.map((m) => ({ ...m, sessions: sessions.filter((s) => s.month === m.key) }));
        if (q) html = sessions.length ? monthsHtml(sections.filter((m) => m.sessions.length), helpers) : '';
        else html = monthsHtml(sections, helpers);
    }
    if (!html) {
        html = historyEmptyHtml({
            mood: 'calm', title: 'Nothing found', text: `Nothing matches “${view.query}”.`,
            action: `<button type="button" class="th-btn" data-th-clear-search>${studySign('close')}<span>Clear search</span></button>`
        });
    }
    if (q || view.mode === 'student') html += searchedHtml({ span, next, search: Boolean(q) }); // here months never open by themselves
    content.innerHTML = html;
    content.scrollTop = keep;
}
