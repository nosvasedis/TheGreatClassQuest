// /ui/modals/studentAnalytics.js
// The Scholar's Folio: the window that opens when you click a scholar on the Honour
// Roll (Scholar's Scroll), in the class roster, on Hero stats or the Hero Stage.
//
//   Top      portrait, class and hero class; the average and one sentence that says how the
//            child is doing; the arrows that walk through the class; print and spreadsheet.
//   Overview the child's road (every trial a stone, the class a ridge behind it), the best,
//            the latest and both kinds of trial, and what the results say in plain words.
//   Trials   every paper by month, the averages by kind, and the papers still without a mark.
//   Seals    the Seal Book: the child's Hero Seals, pressed and still to find
//            (features/heroSealsCore.mjs; pressed by features/heroSeals.js).
//   Oracle   Elite AI: parent-meeting notes, a next-step plan and free questions,
//            built from the same numbers.
//
// This file gathers the records, listens and moves things. Words and shapes: scholarFolioView.mjs;
// numbers: features/scholarFolioCore.mjs (pure, tested); drawings: features/scholarFolioArt.mjs.
// A page is drawn when it is first looked at. Everything that moves is a transform or opacity;
// .sf--lite (low-power machines) and reduced motion skip it, and .sf--still (live refreshes)
// never replays it. Shell: templates/modals/studentAnalytics.js · styles/student_analytics.css

import { readNote } from '../../features/classGreenhouseNotes.mjs';
import '../../styles/student_analytics.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { callGeminiApi } from '../../api.js';
import {
    getAssessmentSchemeForClass,
    getAssessmentValueLabel,
    getClassAssessmentUsage,
    getNormalizedPercentForScore
} from '../../features/assessmentConfig.js';
import { ORACLE_ORB } from '../../features/scholarStudyArt.mjs';
import { TRIAL_TYPE_GUIDE, normalizeTrialType } from '../../features/trialTypesCore.mjs';
import { FOLIO_RANGES, buildFolio, folioCsv, folioRangeStart, shortDate } from '../../features/scholarFolioCore.mjs';
import { folioIcon, journeySvg } from '../../features/scholarFolioArt.mjs';
import { ORACLE_PROMPTS, TIER_LABEL, firstName, headHtml, journeyOptions, keepsNoMarks, oracleHtml, overviewHtml, pct0, printHtml, rangeHtml, tipHtml, trialsHtml } from './scholarFolioView.mjs';
import { showToast } from '../effects.js';
import { hideModal, showAnimatedModal } from './base.js';
import { requireEliteAI } from '../../utils/upgradePrompt.js';
import { canUseFeature } from '../../utils/subscription.js';
import { fetchAllTrialsForClass } from '../../db/queries.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import '../../styles/hero_seals.css';
import { buildSealBookView, sealPicture } from '../../features/heroSealsCore.mjs';
import { pickedStoryHtml, sealBadgeHtml, sealBookPanelHtml } from '../../features/heroSealsView.mjs';
import { ensureHeroSealsForClass, getSealOutlook } from '../../features/heroSeals.js';

const MODAL_ID = 'student-analytics-modal';
const LITE = (() => { try { return detectLowPowerTier(); } catch { return false; } })();
/** The lands far below the sheet, as behind the pressing of a Hero Seal. */
const LAND = sealPicture('far-land');
const TABS = ['overview', 'trials', 'seals', 'oracle'];
/** Pre-Junior: words instead of marks, no places, nobody compared with the class. */
const isGentle = (classData) => ['Pre-Junior', 'Nursery'].includes(classData?.questLevel);

/** Whole-year trials per class, fetched on demand. */
const yearCache = new Map();

const view = {
    open: false,
    studentId: null,
    trigger: null,
    order: [],
    tab: 'overview',
    range: '3m',
    filter: 'all',
    sort: 'newest',
    model: null,
    sealPick: '',
    yearLoading: false,
    chartPoints: [],
    resizeObserver: null,
    refreshTimer: 0,
    /** Pages whose drawing is up to date. */
    drawn: new Set()
};

/** Oracle answers per scholar, kept while the app is open. */
const oracleLog = new Map();
let oracleBusy = false;
let wired = false;

const $ = (id) => document.getElementById(id);
const motionOff = () => LITE || document.documentElement.dataset.wxLite === '1' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function findClass(classId) {
    return (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || null;
}

function toDate(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    if (Number.isFinite(value?.seconds)) return new Date(value.seconds * 1000);
    return null;
}

// ─── Data ────────────────────────────────────────────────────────────────────

function scoreDocsFor(classId) {
    const live = (state.get('allWrittenScores') || []).filter((s) => s.classId === classId);
    if (view.range !== 'year' || !yearCache.has(classId)) return live;
    const merged = new Map();
    yearCache.get(classId).forEach((doc) => { if (doc?.id) merged.set(doc.id, doc); });
    live.forEach((doc) => { if (doc?.id) merged.set(doc.id, doc); });
    return [...merged.values()];
}

function collect(studentId) {
    const students = state.get('allStudents') || [];
    const student = students.find((s) => s.id === studentId);
    if (!student) return null;
    const classData = findClass(student.classId);
    const classmates = students.filter((s) => s.classId === student.classId);
    const usage = getClassAssessmentUsage(classData);

    const entries = [];
    scoreDocsFor(student.classId).forEach((doc) => {
        if (doc.type !== 'test' && doc.type !== 'dictation') return;
        const date = utils.parseFlexibleDate(doc.date);
        const pct = getNormalizedPercentForScore(doc, classData);
        if (!date || !Number.isFinite(pct)) return;
        entries.push({
            id: doc.id,
            studentId: doc.studentId,
            type: normalizeTrialType(doc.type),
            title: String(doc.title || '').trim(),
            date: doc.date,
            time: date.getTime(),
            pct,
            display: getAssessmentValueLabel(doc, classData),
            word: String(doc.scoreQualitative || '').trim()
        });
    });

    const monthAgo = Date.now() - 30 * 86400000;
    const absenceDates = (state.get('allAttendanceRecords') || [])
        .filter((r) => r.studentId === studentId && r.classId === student.classId)
        .map((r) => r.date)
        .filter((d) => (utils.parseFlexibleDate(d)?.getTime() || 0) >= monthAgo);

    const starfall = (state.get('allAwardLogs') || [])
        .filter((l) => l.studentId === studentId && l.reason === 'scholar_s_bonus' && !/Celebration!/.test(String(l.note || '')))
        .reduce((sum, l) => sum + (Number(l.stars) || 0), 0);

    const folio = buildFolio({
        studentId,
        firstName: firstName(student.name),
        classStudentIds: classmates.map((s) => s.id),
        entries,
        usage,
        since: folioRangeStart(view.range),
        joinedAt: toDate(student.createdAt),
        absenceDates,
        gentle: isGentle(classData)
    });

    const schemes = { test: getAssessmentSchemeForClass(classData, 'test'), dictation: getAssessmentSchemeForClass(classData, 'dictation') };
    const heroSeals = (state.get('allStudentScores') || []).find((s) => s.id === studentId)?.heroSeals || null;
    const seals = buildSealBookView({ student, heroSeals, outlook: getSealOutlook(studentId) });
    return { student, classData, usage, folio, starfall, schemes, seals, gentle: isGentle(classData), range: view.range };
}

/** The pager follows the Honour Roll when opened from it, otherwise the class A–Z. */
function scholarOrder(student, trigger) {
    if (trigger?.closest?.('#scholars-scroll-tab')) {
        const ids = [...new Set([...document.querySelectorAll('#scroll-performance-chart .chart-label-button[data-student-id]')]
            .map((el) => el.dataset.studentId))];
        if (ids.includes(student.id)) return ids;
    }
    return (state.get('allStudents') || [])
        .filter((s) => s.classId === student.classId)
        .sort((a, b) => String(a.name).localeCompare(String(b.name)))
        .map((s) => s.id);
}

// ─── Pages ───────────────────────────────────────────────────────────────────

function renderHead(model) {
    const { student, folio, seals } = model;
    const total = view.order.length;
    const position = view.order.indexOf(student.id);
    const neighbour = (step) => {
        const id = view.order[(position + step + total) % total];
        return { id, name: (state.get('allStudents') || []).find((s) => s.id === id)?.name || '' };
    };
    $('sf-head').innerHTML = headHtml(model, { position, total, ...(total > 1 ? { prev: neighbour(-1), next: neighbour(1) } : {}) });
    $('sf-trial-count').textContent = folio.trials.length ? String(folio.trials.length) : '';
    $('sf-seal-mark').innerHTML = sealBadgeHtml(seals.latest?.id, 34);
    $('sf-seal-count').textContent = seals.earnedCount ? String(seals.earnedCount) : '';
    $('sf-oracle-lock').hidden = canUseFeature('eliteAI');
}

function renderRange() {
    $('sf-range').innerHTML = rangeHtml(view.range, view.yearLoading);
}

function renderOverview(model) {
    $('sf-panel-overview').innerHTML = overviewHtml(model);
    drawChart(model);
}

function renderTrials(model) {
    if (view.filter !== 'all' && !model.folio.counts[view.filter]) view.filter = 'all';
    $('sf-panel-trials').innerHTML = trialsHtml(model, { filter: view.filter, sort: view.sort });
}

/** The road is drawn at the room it has, so it fills a projector and still fits a phone. */
function drawChart(model) {
    const canvas = $('sf-chart-canvas');
    if (!canvas || !canvas.clientWidth) return;
    const size = { width: canvas.clientWidth, height: canvas.clientHeight || 230 };
    const { svg, points } = journeySvg(model.folio.trials, { ...size, ...journeyOptions(model) });
    canvas.innerHTML = svg;
    canvas.dataset.size = `${size.width}x${size.height}`;
    view.chartPoints = points;
    hideTip();
}

/** Has the road's room changed enough to draw it again? */
function chartOutgrown() {
    const canvas = $('sf-chart-canvas');
    if (!canvas?.clientWidth) return false;
    const [w, h] = String(canvas.dataset.size || '0x0').split('x').map(Number);
    return Math.abs(canvas.clientWidth - w) > 4 || Math.abs(canvas.clientHeight - h) > 4;
}

/** On a phone the whole sheet scrolls, elsewhere only the page under the tabs. */
function scroller() {
    const body = $('sf-body');
    return getComputedStyle(body).overflowY === 'visible' ? $('sf-card') : body;
}

/** A new page starts at its top; on a phone that is just under the tabs. */
function toPageTop(smooth = false) {
    const el = scroller();
    const top = el.id === 'sf-card' ? Math.min(el.scrollTop, $('sf-head').offsetHeight) : 0;
    el.scrollTo({ top, behavior: smooth && !motionOff() ? 'smooth' : 'auto' });
}

function hideTip() {
    $('sf-chart-tip')?.classList.remove('is-on');
    $('sf-chart')?.classList.remove('is-hovering');
    document.querySelectorAll('#sf-chart .sf-road__mark.is-hot').forEach((m) => m.classList.remove('is-hot'));
}

function showTip(index) {
    const trial = view.model?.folio.trials[index];
    const point = view.chartPoints[index];
    const tip = $('sf-chart-tip');
    const chart = $('sf-chart');
    if (!trial || !point || !tip || !chart) return;
    document.querySelectorAll('#sf-chart .sf-road__mark.is-hot').forEach((m) => m.classList.remove('is-hot'));
    chart.querySelector(`.sf-road__mark[data-index="${index}"]`)?.classList.add('is-hot');
    const guide = chart.querySelector('.sf-road__guide');
    if (guide) guide.style.transform = `translateX(${point.x}px)`;
    chart.classList.add('is-hovering');
    tip.innerHTML = tipHtml(view.model, trial);
    const canvasW = $('sf-chart-canvas')?.clientWidth || chart.clientWidth;
    const tipW = tip.offsetWidth || 200;
    const left = Math.max(4, Math.min(canvasW - tipW - 4, point.x - tipW / 2));
    const above = point.y > (tip.offsetHeight || 80) + 24;
    tip.style.transform = `translate(${left}px, ${above ? point.y - (tip.offsetHeight || 80) - 18 : point.y + 20}px)`;
    tip.classList.add('is-on');
}

function nearestPoint(clientX) {
    const canvas = $('sf-chart-canvas');
    if (!canvas || !view.chartPoints.length) return -1;
    const box = canvas.getBoundingClientRect();
    // A projector shows the sheet enlarged: back to the drawing's own pixels.
    const x = (clientX - box.left) * (canvas.clientWidth / (box.width || 1));
    let best = -1;
    let bestD = Infinity;
    view.chartPoints.forEach((p, i) => {
        const d = Math.abs(p.x - x);
        if (d < bestD) { bestD = d; best = i; }
    });
    return bestD <= 40 ? best : -1;
}

// ─── Oracle ──────────────────────────────────────────────────────────────────

function renderOracle(model) {
    $('sf-panel-oracle').innerHTML = oracleHtml(model, { log: oracleLog.get(model.student.id) || [], busy: oracleBusy, open: canUseFeature('eliteAI') });
}

function oracleContext(model) {
    const { folio, student, classData } = model;
    const name = firstName(student.name);
    const notes = (state.get('allHeroChronicleNotes') || [])
        .filter((n) => n.studentId === student.id && n.noteText && !readNote({ ...n, text: n.noteText }).unsafe) // features/chronicleSafeguard.mjs: never to an AI
        .slice(-3)
        .map((n) => `- ${String(n.noteText).slice(0, 240)}`);
    const trials = folio.trials.slice(-20).map((t) => `- ${shortDate(t.time, true)} · ${t.type} · ${t.name}: ${t.display || pct0(t.pct)} (${pct0(t.pct)})${Number.isFinite(t.classAvg) ? `, class ${pct0(t.classAvg)}, place ${t.rank} of ${t.of}` : ''}${t.isBest ? ', personal best' : ''}`);
    return `Scholar: ${name}
Class: ${classData?.name || 'Unknown'}
Period: ${FOLIO_RANGES[view.range]}
Average: ${pct0(folio.avg.overall)} (${TIER_LABEL[folio.tier] || 'not graded'}); class average ${pct0(folio.classAvg.overall)}${folio.rank ? `; place ${folio.rank} of ${folio.rankOf}` : ''}
Tests average: ${folio.counts.test ? pct0(folio.avg.test) : 'none'} (class ${pct0(folio.classAvg.test)})
Dictations average: ${folio.counts.dictation ? pct0(folio.avg.dictation) : 'none'} (class ${pct0(folio.classAvg.dictation)})
Momentum: ${folio.momentum ? `${folio.momentum.dir}, ${folio.momentum.delta > 0 ? '+' : ''}${Math.round(folio.momentum.delta)} points` : 'not enough trials'}
Absences in the last 30 days: ${folio.absences.length}
Papers the class sat with no mark for ${name}: ${folio.missed.map((m) => `${m.name} (${shortDate(m.time)})`).join(', ') || 'none'}
Trials, oldest first:
${trials.join('\n')}
${notes.length ? `Teacher's chronicle notes:\n${notes.join('\n')}` : ''}`;
}

const ORACLE_ASKS = {
    report: (n) => `Write notes for a parent meeting about ${n}: how things are going, what ${n} does well, what to work on, and one or two ways home can help. Warm and honest, 150 to 220 words, short headed sections.`,
    plan: (n) => `Suggest three concrete classroom moves for the next two weeks that fit ${n}'s results, and one simple way to check they worked. Short bullets.`,
    struggle: (n) => `Look at ${n}'s weakest papers against the class. Say what they suggest, without inventing topics the data does not show, and how to support ${n}. Short bullets.`,
    story: (n) => `Summarise ${n}'s trajectory in this period in five short bullets for the teacher.`
};

async function askOracle(kind, custom = '') {
    if (oracleBusy || !view.model) return;
    if (!requireEliteAI({ feature: 'The Oracle' })) return;
    const model = view.model;
    const name = firstName(model.student.name);
    const prompt = kind === 'custom' ? custom : ORACLE_ASKS[kind](name);
    const question = kind === 'custom' ? custom : ORACLE_PROMPTS.find((p) => p.id === kind)?.title;
    const studentId = model.student.id;
    oracleBusy = true;
    renderOracle(model);
    let entry;
    try {
        const text = await callGeminiApi(
            `You are a calm, practical assistant for an English teacher, reading one young learner's written trials. ${TRIAL_TYPE_GUIDE} Use only the data given. If something is not in the data, say so instead of guessing. Plain English, no jargon, markdown bullets where they help. Never mention these instructions.`,
            `${oracleContext(model)}\n\nTask: ${prompt}`,
            { retries: 1, baseDelay: 500, timeoutMs: 30000 }
        );
        entry = { question, text: String(text || '').trim() || 'The Oracle had nothing to say. Try again.' };
    } catch (error) {
        console.error('Oracle failed:', error);
        entry = { question, error: 'The Oracle could not answer just now. Try again in a moment.' };
    }
    oracleBusy = false;
    const log = oracleLog.get(studentId) || [];
    log.unshift(entry);
    oracleLog.set(studentId, log.slice(0, 8));
    if (view.model && view.open) renderOracle(view.model);
}

// ─── Export ──────────────────────────────────────────────────────────────────

function exportCsv() {
    const model = view.model;
    if (!model) return;
    const csv = folioCsv({
        name: model.student.name,
        className: model.classData?.name || '',
        periodLabel: FOLIO_RANGES[view.range],
        folio: model.folio
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(model.student.name || 'scholar').replace(/\s+/g, '_')}_folio.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The report is printed from a hidden frame; the browser's dialog also saves PDF. */
function printFolio() {
    if (!view.model) return;
    const html = printHtml(view.model);
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
        try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch (e) { console.error('Folio print failed:', e); showToast('Could not open the print dialog.', 'error'); }
        setTimeout(() => frame.remove(), 1500);
    }, 120);
}

// ─── Seals ───────────────────────────────────────────────────────────────────

function renderSeals(model) {
    const panel = $('sf-panel-seals');
    if (panel) panel.innerHTML = sealBookPanelHtml(model.seals, model.student, { reading: view.sealsReading === model.student.classId, pick: view.sealPick });
}

/** Another place on the Seal Book's road was pressed: its story comes up on top. */
function pickSeal(id) {
    const panel = $('sf-panel-seals');
    const story = panel?.querySelector('[data-seal-story]');
    if (!story || !view.model) return;
    view.sealPick = id;
    story.innerHTML = pickedStoryHtml(view.model.seals, id);
    panel.querySelectorAll('.sbk-place').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.sealPick === id)));
    if (story.getBoundingClientRect().top < scroller().getBoundingClientRect().top) toPageTop(true);
}

// ─── Render orchestration ────────────────────────────────────────────────────

function setTab(tab, { focus = false } = {}) {
    if (tab !== view.tab) toPageTop();
    view.tab = tab;
    $('sf-card').dataset.page = tab;
    document.querySelectorAll('#student-analytics-modal [data-sf-tab].sf-tab').forEach((btn) => {
        const on = btn.dataset.sfTab === tab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
        if (on && focus) btn.focus();
    });
    const range = $('sf-range');
    if (range) range.hidden = tab === 'seals' || Boolean(view.model && keepsNoMarks(view.model));
    TABS.forEach((name) => {
        const panel = $(`sf-panel-${name}`);
        if (!panel) return;
        const on = name === tab;
        panel.hidden = !on;
        if (on && !motionOff()) {
            panel.classList.remove('is-entering');
            void panel.offsetWidth;
            panel.classList.add('is-entering');
        }
    });
    if (view.model) drawPage(tab);
    if (tab === 'overview' && view.model && chartOutgrown()) drawChart(view.model);
}

const PAGES = { overview: renderOverview, trials: renderTrials, seals: renderSeals, oracle: renderOracle };

/** Draws one page if its numbers have moved on since it was last drawn. */
function drawPage(tab) {
    if (view.drawn.has(tab)) return;
    view.drawn.add(tab);
    PAGES[tab](view.model);
}

function renderAll({ still = false } = {}) {
    const model = collect(view.studentId);
    if (!model) return false;
    view.model = model;
    $(MODAL_ID).classList.toggle('sf--still', still);
    renderHead(model);
    renderRange();
    // A live refresh leaves an open Oracle alone: a question may be half written there.
    const keep = still && view.drawn.has('oracle');
    view.drawn = new Set(keep ? ['oracle'] : []);
    drawPage(view.tab);
    if (!still) scroller().scrollTop = 0;
    return true;
}

function scheduleRefresh() {
    if (!view.open) return;
    clearTimeout(view.refreshTimer);
    view.refreshTimer = setTimeout(() => {
        if (!view.open) return;
        const el = scroller();
        const top = el.scrollTop;
        if (!renderAll({ still: true })) { closeStudentAnalyticsModal(); return; }
        el.scrollTop = top;
    }, 300);
}

async function switchTo(studentId) {
    if (!studentId || studentId === view.studentId || view.switching) return;
    view.switching = true;
    const pos = view.order.indexOf(view.studentId);
    const next = view.order.indexOf(studentId);
    const dir = next > pos || (pos === view.order.length - 1 && next === 0) ? 1 : -1;
    const card = $('sf-card');
    const parts = [...card.querySelectorAll('[data-sf-turn], .sf-panel:not([hidden])')];
    if (!motionOff()) {
        await Promise.all(parts.map((el) => el.animate(
            [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-18 * dir}px)` }],
            { duration: 140, easing: 'ease-in', fill: 'forwards' }
        ).finished.catch(quietly('ui/modals/studentAnalytics.js'))));
    }
    view.studentId = studentId;
    view.sealPick = '';
    renderAll();
    const freshParts = [...card.querySelectorAll('[data-sf-turn], .sf-panel:not([hidden])')];
    if (!motionOff()) {
        freshParts.forEach((el) => {
            el.getAnimations().forEach((a) => a.cancel());
            el.animate(
                [{ opacity: 0, transform: `translateX(${18 * dir}px)` }, { opacity: 1, transform: 'none' }],
                { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
        });
    } else {
        freshParts.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    }
    $(MODAL_ID).dataset.studentId = studentId;
    view.switching = false;
}

async function setRange(range) {
    if (!FOLIO_RANGES[range] || range === view.range) return;
    const classId = view.model?.student.classId;
    if (range === 'year' && classId && !yearCache.has(classId)) {
        view.yearLoading = true;
        renderRange();
        try {
            yearCache.set(classId, await fetchAllTrialsForClass(classId));
        } catch (error) {
            console.error('Whole-year trials failed:', error);
            showToast('Could not load the whole year. Try again.', 'error');
            view.yearLoading = false;
            renderRange();
            return;
        } finally {
            view.yearLoading = false;
        }
        if (!view.open) return;
    }
    view.range = range;
    renderAll();
    setTab(view.tab);
}

// ─── Wiring ──────────────────────────────────────────────────────────────────

function onClick(e) {
    const t = e.target;
    if (t.closest('[data-sf-close]')) { closeStudentAnalyticsModal(); return; }
    const go = t.closest('[data-sf-goto]');
    if (go) { void switchTo(go.dataset.sfGoto); return; }
    const tab = t.closest('[data-sf-tab]');
    if (tab) {
        if (tab.dataset.sfKind) { view.filter = tab.dataset.sfKind; view.drawn.delete('trials'); }
        setTab(tab.dataset.sfTab);
        if (tab.dataset.sfFocus === 'missed') $('sf-missed')?.scrollIntoView({ block: 'start', behavior: motionOff() ? 'auto' : 'smooth' });
        return;
    }
    const seal = t.closest('[data-seal-pick]');
    if (seal) { pickSeal(seal.dataset.sealPick); return; }
    const range = t.closest('[data-sf-range]');
    if (range) { void setRange(range.dataset.sfRange); return; }
    const filter = t.closest('[data-sf-filter]');
    if (filter) { view.filter = filter.dataset.sfFilter; renderTrials(view.model); return; }
    const sort = t.closest('[data-sf-sort]');
    if (sort) { view.sort = sort.dataset.sfSort; renderTrials(view.model); return; }
    const trial = t.closest('[data-sf-trial]');
    if (trial) { revealTrial(Number(trial.dataset.sfTrial)); return; }
    const prompt = t.closest('[data-sf-prompt]');
    if (prompt) { void askOracle(prompt.dataset.sfPrompt); return; }
    const copy = t.closest('[data-sf-copy]');
    if (copy) { void copyAnswer(Number(copy.dataset.sfCopy)); return; }
    const act = t.closest('[data-sf-act]')?.dataset.sfAct;
    if (act === 'csv') exportCsv();
    else if (act === 'print') printFolio();
    else if (act === 'upgrade') requireEliteAI({ feature: 'The Oracle' });
}

function revealTrial(index) {
    if (!Number.isFinite(index)) return;
    view.filter = 'all';
    view.drawn.delete('trials');
    setTab('trials');
    const row = document.querySelector(`#sf-panel-trials .sf-trial[data-index="${index}"]`);
    if (!row) return;
    row.scrollIntoView({ block: 'center', behavior: motionOff() ? 'auto' : 'smooth' });
    row.classList.remove('is-flash');
    void row.offsetWidth;
    row.classList.add('is-flash');
}

async function copyAnswer(i) {
    const entry = (oracleLog.get(view.studentId) || [])[i];
    if (!entry?.text) return;
    try {
        await navigator.clipboard.writeText(entry.text);
        showToast('Copied.', 'success');
    } catch {
        showToast('Could not copy. Select the text instead.', 'error');
    }
}

function onKey(e) {
    if (!view.open) return;
    // Only when the folio is the top layer (a prompt opened over it keeps its own keys).
    const overlay = $(MODAL_ID);
    const active = document.activeElement;
    if (active && active !== document.body && !overlay.contains(active)) return;
    if (e.key === 'Escape') {
        e.stopPropagation();
        closeStudentAnalyticsModal();
        return;
    }
    const inField = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if (inField) return;
    const onTab = e.target.closest?.('.sf-tab');
    if (onTab && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const tabs = TABS;
        const i = tabs.indexOf(view.tab);
        setTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], { focus: true });
        e.preventDefault();
        return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && view.order.length > 1) {
        const pos = view.order.indexOf(view.studentId);
        const step = e.key === 'ArrowRight' ? 1 : -1;
        void switchTo(view.order[(pos + step + view.order.length) % view.order.length]);
        e.preventDefault();
        e.stopPropagation();
    }
}

function wire() {
    if (wired) return;
    wired = true;
    const overlay = $(MODAL_ID);
    if (!overlay) return;
    overlay.classList.toggle('sf--lite', LITE);
    overlay.querySelector('.sf-overlay__bg').style.backgroundImage = `url("${LAND}")`;
    overlay.querySelectorAll('[data-sf-art]').forEach((seat) => { seat.innerHTML = seat.dataset.sfArt === 'orb' ? ORACLE_ORB : folioIcon(seat.dataset.sfArt); });
    $('sf-oracle-lock').innerHTML = folioIcon('lock');
    overlay.addEventListener('click', onClick);
    overlay.addEventListener('submit', (e) => {
        if (e.target.id !== 'sf-oracle-form') return;
        e.preventDefault();
        const input = $('sf-oracle-input');
        const q = input?.value.trim();
        if (!q) { input?.focus(); return; }
        void askOracle('custom', q);
    });
    document.addEventListener('keydown', onKey, true);

    const chartEvents = (type, handler) => overlay.addEventListener(type, (e) => {
        if (!e.target.closest?.('#sf-chart')) return;
        handler(e);
    });
    chartEvents('pointermove', (e) => {
        const i = nearestPoint(e.clientX);
        if (i < 0) hideTip(); else showTip(i);
    });
    chartEvents('click', (e) => {
        const i = nearestPoint(e.clientX);
        if (i >= 0 && e.pointerType !== 'touch') revealTrial(i);
        else if (i >= 0) showTip(i);
    });
    overlay.addEventListener('pointerleave', (e) => { if (e.target === overlay) hideTip(); });
    overlay.addEventListener('pointerout', (e) => {
        if (e.target.closest?.('#sf-chart') && !e.relatedTarget?.closest?.('#sf-chart')) hideTip();
    });

    if ('ResizeObserver' in window) {
        let frame = 0;
        view.resizeObserver = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                if (view.open && view.model && view.tab === 'overview' && chartOutgrown()) {
                    overlay.classList.add('sf--still');
                    drawChart(view.model);
                }
            });
        });
        view.resizeObserver.observe($('sf-body'));
    }

    state.subscribe(['allWrittenScores', 'allAttendanceRecords', 'allAwardLogs', 'allStudents', 'allStudentScores'], scheduleRefresh);
}

let landReady = null;
/** The picture behind the window and the portrait are there before the window is; a slow line waits no longer than a blink. */
function picturesReady(student) {
    const load = (src) => { const img = new Image(); img.src = src; return img.decode().catch(() => {}); };
    landReady ||= load(LAND);
    return Promise.race([Promise.all([landReady, student.avatar ? load(student.avatar) : null]), new Promise((done) => { setTimeout(done, 220); })]);
}

/** Preview pages hand in made-up records here instead of reading the school's. */
export function primeFolioYear(classId, docs) { yearCache.set(classId, docs); }
export function primeFolioOracle(studentId, entry) { oracleLog.set(studentId, [entry]); }

export async function openStudentAnalyticsModal(studentId, triggerElement = null, { tab = '', seal = '' } = {}) {
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!student) {
        showToast('Student not found.', 'error');
        return;
    }
    import('../../db/listeners.js').then((m) => m.ensureHeroChronicleNotesListener?.()).catch(quietly('ui/modals/studentAnalytics.js'));
    wire();
    await picturesReady(student);
    const reopen = view.open;
    view.studentId = studentId;
    view.sealPick = seal;
    view.trigger = triggerElement || view.trigger;
    view.order = scholarOrder(student, triggerElement);
    view.filter = 'all';
    if (!reopen) {
        view.tab = 'overview';
        view.sort = 'newest';
    }
    if (TABS.includes(tab)) view.tab = tab;
    // Bring the class's Seal Books up to date (the panel refreshes when they land).
    if (view.sealsReading !== student.classId && !(state.get('allStudentScores') || []).find((s) => s.id === studentId)?.heroSeals?.book) {
        view.sealsReading = student.classId;
    }
    ensureHeroSealsForClass(student.classId).catch(quietly('ui/modals/studentAnalytics.js')).finally(() => {
        if (view.sealsReading === student.classId) view.sealsReading = '';
        scheduleRefresh();
    });
    const overlay = $(MODAL_ID);
    overlay.dataset.studentId = studentId;
    overlay.classList.remove('sf--still');
    view.open = true;
    if (!reopen) {
        overlay.classList.add('sf--entering');
        clearTimeout(view.enterTimer);
        view.enterTimer = setTimeout(() => overlay.classList.remove('sf--entering'), 1400);
    }
    view.drawn.clear();
    showAnimatedModal(MODAL_ID);
    renderAll();
    setTab(view.tab);
    if (!reopen) setTimeout(() => overlay.querySelector('.sf-close')?.focus({ preventScroll: true }), 60);
}

export function closeStudentAnalyticsModal() {
    if (!view.open) return;
    view.open = false;
    clearTimeout(view.refreshTimer);
    hideTip();
    hideModal(MODAL_ID);
    const trigger = view.trigger;
    view.trigger = null;
    if (trigger?.isConnected && trigger.focus) setTimeout(() => trigger.focus({ preventScroll: true }), 360);
}
