// /ui/modals/reports.js
import { hasLivingHero } from '../../features/heroForge/heroFacts.mjs';
import '../../styles/honour_window.css';
import '../../styles/weekly_report.css';
import '../../styles/certificate.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import * as constants from '../../constants.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getGuildById, getGuildEmblemUrl } from '../../features/guilds.js';
import { showAnimatedModal } from './base.js';
import { ensureHistoryLoaded } from '../../db/actions/index.js';
import { callGeminiApi } from '../../api.js';
import { requireEliteAI } from '../../utils/upgradePrompt.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getAssessmentValueLabel, getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { showToast } from '../effects.js';
import { auth } from '../../firebase.js';
import { getAwardLogMonthlyStarCredit } from '../../features/awardLogReasonMeta.js';
import { loadPdfTools } from '../../utils/lazyLibraries.js';
import { HERO_SKILL_TREE } from '../../features/heroSkillTree.js';
import { villagePicture } from '../../features/homeVillage.mjs';
import { villageSrc } from '../../features/homeVillageArt.js';
import { paintClassLogo, loadClassIcons } from '../classLogoRender.js';
import { honourIconHtml } from '../honourIcons.mjs';
import {
    buildCertificateModel,
    buildCertificatePrompt,
    certificateScene,
    certificateStyleVars,
    cleanCitation,
    escapeHtml,
    honourPicture,
    monthKeyOf,
    renderCertificateInner,
    suggestCitation,
    CERTIFICATE_WIDTH,
    CERTIFICATE_HEIGHT,
} from '../../features/certificateCore.mjs';

let currentCertStudentId = null;
let currentCertScope = 'monthly';

/** Paint the icons and the village of `month` into a window's shell (templates/modals/reports.js). */
function dressWindow(modalId, sceneId, month) {
    document.querySelectorAll(`#${modalId} [data-hw-icon]`).forEach((el) => {
        if (!el.firstElementChild) el.innerHTML = honourIconHtml(el.dataset.hwIcon);
    });
    const img = document.getElementById(sceneId);
    const src = villageSrc('realm', villagePicture(month, 'day'));
    if (!img || img.getAttribute('src') === src) return;
    img.classList.remove('is-in');
    img.onload = () => img.classList.add('is-in');
    img.src = src;
}

/** A button at work: the word changes, the icon breathes, a second press does nothing. Returns the undo. */
function busyButton(btn, word) {
    const label = btn.querySelector('.hw-btn__word');
    const idle = label?.textContent || '';
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    if (label) label.textContent = word;
    return () => {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        if (label) label.textContent = idle;
    };
}

// ─── Weekly Report ("The Week's Scroll") ────────────────────────────────────
// Numbers come from features/weeklyReportCore.mjs (Mon–Sun lesson week, compared with the week
// before); markup from ./weeklyReportView.mjs. The Oracle's reading is written on top and cached
// per class + week for this session. History holds ~30 days of award logs, so the week picker
// goes back at most three weeks (each week also needs the one before it).

const REPORT_MIN_OFFSET = -3;
const HISTORY_DAYS = 30; // db/actions/history.js
const TURN_PAUSE_MS = 900; // leafing through the weeks must not ask the Oracle about each one
const reportReadings = new Map();
const reportReadingsAsked = new Map();
let reportTurnTimer = 0;
let reportClassId = null;
let reportOffset = 0;
let reportModel = null;
let reportReadingState = { status: 'idle' };
let reportCore = null;
let reportView = null;

async function loadReportModules() {
    if (!reportCore || !reportView) {
        [reportCore, reportView] = await Promise.all([
            import('../../features/weeklyReportCore.mjs'),
            import('./weeklyReportView.mjs'),
        ]);
    }
    return { core: reportCore, view: reportView };
}

function reportReadingKey() {
    return reportModel ? reportCore.weeklyReadingKey(reportModel, {
        owner: [state.getSessionRevision(), state.get('currentUserId')],
        audience: utils.getLeagueAiAudience?.(reportModel.league) || 'young learners',
    }) : '';
}

function reportStudents() {
    return (state.get('allStudents') || []).filter((s) => s.classId === reportClassId && s.enrollmentStatus !== 'inactive');
}

function buildReportModelFor(classData, offset) {
    const week = reportCore.getReportWeek(new Date(), offset);
    // The first day whose award logs are wholly loaded: the day after the 30-day window opens.
    const historyStart = new Date();
    historyStart.setHours(0, 0, 0, 0);
    historyStart.setDate(historyStart.getDate() - HISTORY_DAYS + 1);
    return reportCore.buildWeeklyReportModel({
        classData,
        students: reportStudents(),
        awardLogs: state.get('allAwardLogs') || [],
        writtenScores: state.get('allWrittenScores') || [],
        attendance: state.get('allAttendanceRecords') || [],
        adventureLogs: state.get('allAdventureLogs') || [],
        week,
        historyStart,
        meetsOn: (day) => utils.doesClassMeetOnDate(classData.id, day, state.get('allSchoolClasses') || [],
            state.get('allScheduleOverrides') || [], state.get('schoolHolidayRanges') || [], state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}),
        starCredit: getAwardLogMonthlyStarCredit,
        // null (a "?" or an unreadable mark) must stay null: Number(null) would count it as 0%.
        scorePercent: (score) => getNormalizedPercentForScore(score, classData),
        scoreLabel: (score) => getAssessmentValueLabel(score, classData),
        youngLearners: utils.getAgeCategoryForLeague(classData.questLevel) === 'early',
    });
}

function setReportButtonsEnabled(enabled) {
    ['report-copy-btn', 'report-pdf-btn'].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) btn.disabled = !enabled;
    });
}

function renderReportHeader(classData) {
    paintClassLogo(document.getElementById('report-modal-logo'), classData.logo || '📚');
    const sub = document.getElementById('report-modal-sub');
    if (sub) sub.textContent = `${classData.name}${classData.questLevel ? ` · ${classData.questLevel}` : ''}`;
    const week = reportCore.getReportWeek(new Date(), reportOffset);
    dressWindow('report-modal', 'report-scene', week.start.getMonth());
    const name = document.getElementById('report-week-name');
    const label = document.getElementById('report-week-label');
    if (name) name.textContent = week.name;
    if (label) label.textContent = week.label;
    const prev = document.getElementById('report-week-prev');
    const next = document.getElementById('report-week-next');
    if (prev) prev.disabled = reportOffset <= REPORT_MIN_OFFSET;
    if (next) next.disabled = reportOffset >= 0;
}

function renderReportBody() {
    const contentEl = document.getElementById('report-modal-content');
    if (!contentEl || !reportModel) return;
    contentEl.innerHTML = reportView.renderWeeklyReportMarkup(reportModel, reportReadingState, {
        canGoBack: reportOffset > REPORT_MIN_OFFSET,
        students: reportStudents(),
    });
    setReportButtonsEnabled(!reportModel.isEmpty);
}

function renderReportReading() {
    const body = document.getElementById('wr-reading-body');
    if (body) body.innerHTML = reportView.renderReadingMarkup(reportReadingState, { students: reportStudents() });
}

async function requestReportReading({ force = false } = {}) {
    if (!reportModel || reportModel.isEmpty) return;
    const key = reportReadingKey();
    if (!force && reportReadings.has(key)) {
        reportReadingState = { status: 'ready', reading: reportReadings.get(key) };
        renderReportReading();
        return;
    }
    if (!canUseFeature('eliteAI')) {
        reportReadingState = { status: 'locked' };
        renderReportReading();
        return;
    }
    reportReadingState = { status: 'loading' };
    renderReportReading();
    // One question per week: coming back to a week still being read waits for the same answer.
    let asked = reportReadingsAsked.get(key);
    if (!asked) {
        const { system, user } = reportCore.buildWeeklyReportPrompt(reportModel, {
            audience: utils.getLeagueAiAudience?.(reportModel.league) || 'young learners',
        });
        asked = callGeminiApi(system, user).then((text) => {
            const reading = reportCore.parseWeeklyReading(text);
            if (!reading) throw new Error('Empty reading');
            reportReadings.set(key, reading);
            return reading;
        }).finally(() => reportReadingsAsked.delete(key));
        reportReadingsAsked.set(key, asked);
    }
    let next;
    try {
        next = { status: 'ready', reading: await asked };
    } catch (error) {
        console.error('AI Report Generation Error:', error);
        // A new reading that fails keeps the one already written.
        next = reportReadings.has(key) ? { status: 'ready', reading: reportReadings.get(key) } : { status: 'error' };
        if (next.reading) showToast('The Oracle is resting. Your last reading is still here.', 'info');
    }
    if (key !== reportReadingKey()) return;
    reportReadingState = next;
    renderReportReading();
}

async function showReportWeek(offset, { opening = false } = {}) {
    const classData = (state.get('allTeachersClasses') || []).find((c) => c.id === reportClassId);
    if (!classData) return;
    const from = reportOffset;
    reportOffset = Math.max(REPORT_MIN_OFFSET, Math.min(0, offset));
    reportModel = buildReportModelFor(classData, reportOffset);
    const cached = reportReadings.get(reportReadingKey());
    reportReadingState = cached ? { status: 'ready', reading: cached } : { status: 'idle' };
    renderReportHeader(classData);
    renderReportBody();
    const contentEl = document.getElementById('report-modal-content');
    if (contentEl) {
        contentEl.scrollTop = 0;
        contentEl.style.setProperty('--turn', reportOffset < from ? -1 : 1);
        contentEl.classList.remove('is-turning');
        void contentEl.offsetWidth;
        if (!opening) contentEl.classList.add('is-turning');
    }
    window.clearTimeout(reportTurnTimer);
    if (cached || reportModel.isEmpty) return;
    if (opening) { requestReportReading(); return; }
    const key = reportReadingKey();
    reportTurnTimer = window.setTimeout(() => {
        const open = !document.getElementById('report-modal')?.classList.contains('hidden');
        if (open && key === reportReadingKey() && reportReadingState.status === 'idle') requestReportReading();
    }, TURN_PAUSE_MS);
}

async function copyToClipboard(text, okMessage) {
    try {
        await navigator.clipboard.writeText(text);
        showToast(okMessage, 'success');
    } catch (_) {
        showToast('Could not copy. Select the text and copy it by hand.', 'error');
    }
}

function wireReportModal() {
    const modal = document.getElementById('report-modal');
    if (!modal || modal.dataset.wrWired === '1') return;
    modal.dataset.wrWired = '1';
    document.getElementById('report-week-prev')?.addEventListener('click', () => showReportWeek(reportOffset - 1));
    document.getElementById('report-week-next')?.addEventListener('click', () => showReportWeek(reportOffset + 1));
    document.getElementById('report-copy-btn')?.addEventListener('click', () => {
        if (!reportModel) return;
        const reading = reportReadingState.status === 'ready' ? reportReadingState.reading : null;
        copyToClipboard(reportCore.buildWeeklyReportText(reportModel, reading, reportStudents()), 'Weekly report copied.');
    });
    document.getElementById('report-pdf-btn')?.addEventListener('click', () => downloadWeeklyReportPdf());
    modal.addEventListener('click', (event) => {
        const action = event.target.closest('[data-wr-action]')?.dataset.wrAction;
        if (action === 'reading') requestReportReading({ force: reportReadingState.status === 'ready' });
        else if (action === 'prev') showReportWeek(reportOffset - 1);
        else if (action === 'reload') openReport(reportClassId);
        else if (action === 'copy-family') {
            const note = reportReadingState.reading?.familyNote;
            const named = reportCore.namesInFamilyNote(note, reportStudents());
            if (named.length) showToast(`It names ${reportCore.joinWords(named)}. Take the name out before you send it to every family.`, 'info');
            else if (note) copyToClipboard(note, 'Family note copied.');
        }
    });
    modal.addEventListener('keydown', (event) => {
        if (event.target.closest('input, textarea, select')) return;
        if (event.key === 'ArrowLeft' && reportOffset > REPORT_MIN_OFFSET) showReportWeek(reportOffset - 1);
        else if (event.key === 'ArrowRight' && reportOffset < 0) showReportWeek(reportOffset + 1);
    });
}

export async function handleGenerateReport(classId) {
    if (!requireEliteAI({ feature: 'Weekly report' })) return;
    await openReport(classId);
}

async function openReport(classId) {
    const classData = (state.get('allTeachersClasses') || []).find(c => c.id === classId);
    if (!classData) return;
    reportClassId = classId;
    reportModel = null;
    window.clearTimeout(reportTurnTimer);
    const contentEl = document.getElementById('report-modal-content');
    if (contentEl) {
        contentEl.innerHTML = `<div class="wr-quiet">${honourIconHtml('📜', 'wr-quiet__icon')}<p>Gathering the week from the Quest Log…</p></div>`;
    }
    setReportButtonsEnabled(false);
    paintClassLogo(document.getElementById('report-modal-logo'), classData.logo || '📚');
    const sub = document.getElementById('report-modal-sub');
    if (sub) sub.textContent = classData.name;
    dressWindow('report-modal', 'report-scene', new Date().getMonth());
    if (document.getElementById('report-modal')?.classList.contains('hidden')) showAnimatedModal('report-modal');

    let ready = false;
    try {
        await Promise.all([ensureHistoryLoaded(), loadReportModules()]);
        ready = !!state.get('hasLoadedCalendarHistory');
    } catch (error) {
        console.error('Weekly report could not load:', error);
    }
    if (reportClassId !== classId) return;
    if (reportView) wireReportModal();
    if (!ready) {
        // Without the log every week would look empty, which is worse than saying so.
        if (contentEl) contentEl.innerHTML = reportView
            ? reportView.renderReportProblem()
            : '<div class="wr-quiet" role="alert"><p>The report could not load. Check the connection, close this window and try again.</p></div>';
        return;
    }

    // Early in the week there is often nothing yet: open on last week instead.
    const thisWeek = buildReportModelFor(classData, 0);
    await showReportWeek(thisWeek.isEmpty || thisWeek.lessonCount === 0 ? -1 : 0, { opening: true });
}

const imagesReady = (root, ms = 6000) => Promise.all([...root.querySelectorAll('img')].map((img) => {
    img.loading = 'eager';
    if (img.complete && img.naturalWidth) return null;
    return withTimeout(new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
    }), ms, null);
}));

/** Lay the report's blocks on A4 pages, a new page whenever the next block would be cut. */
async function layReportPages(host, model, reading, { portraits, scene, logo, students }) {
    const pages = [];
    const addPage = () => {
        host.insertAdjacentHTML('beforeend', reportView.renderReportPrintPage(model, { first: !pages.length, scene, logo }));
        const page = host.lastElementChild;
        page.style.setProperty('--cols', model.youngLearners ? 4 : 5);
        pages.push(page);
        return page.querySelector('.wr-page__body');
    };
    let body = addPage();
    for (const html of reportView.renderReportPrintBlocks(model, reading, students)) {
        body.insertAdjacentHTML('beforeend', html);
        const block = body.lastElementChild;
        block.querySelectorAll('.wr-avatar img').forEach((img) => {
            const picture = portraits.get(img.getAttribute('src'));
            if (picture) { img.src = picture; return; }
            const letters = document.createElement('span');
            letters.textContent = img.dataset.initials || '?';
            img.replaceWith(letters);
        });
        const over = block.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom + 0.5;
        if (over && body.childElementCount > 1) {
            body = addPage();
            body.appendChild(block);
        }
    }
    pages.forEach((page, i) => { page.querySelector('.wr-page__no').textContent = `Page ${i + 1} of ${pages.length}`; });
    await imagesReady(host);
    return pages;
}

async function downloadWeeklyReportPdf() {
    const btn = document.getElementById('report-pdf-btn');
    if (!btn || btn.disabled || !reportModel || reportModel.isEmpty) return;
    const model = reportModel;
    const students = reportStudents();
    const reading = reportReadingState.status === 'ready' ? reportReadingState.reading : null;
    const done = busyButton(btn, 'Preparing…');
    let host = null;
    try {
        const [{ html2canvas, jsPDF }, icons] = await Promise.all([loadPdfTools(), loadClassIcons(), waitForPrintFonts()]);
        const faces = [...new Set([...model.shining, ...model.unseen].map((h) => h.avatar).filter((src) => /^(https?:|data:image\/)/.test(src || '')))];
        const portraits = new Map(await Promise.all(faces.map(async (src) => [src, await portraitForPrint(src)])));
        host = document.createElement('div');
        Object.assign(host.style, { position: 'fixed', left: '-12000px', top: '0', width: '794px', pointerEvents: 'none', zIndex: '-1' });
        document.body.appendChild(host);
        const pages = await layReportPages(host, model, reading, {
            portraits, students,
            scene: villageSrc('realm', villagePicture(Number(model.week.key.slice(5, 7)) - 1, 'day')),
            logo: icons?.classIconSvg(model.classLogo) || escapeHtml(model.classLogo),
        });
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
        for (const [i, page] of pages.entries()) {
            const canvas = await html2canvas(page, { scale: 2.5, backgroundColor: '#fffdf8', logging: false, width: 794, height: 1123, windowWidth: 1280 });
            if (i > 0) pdf.addPage();
            pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
        }
        pdf.setProperties({ title: `${model.className}: Weekly Report ${model.week.label}`, creator: 'The Great Class Quest' });
        const safe = String(model.className).replace(/[^A-Za-z0-9Ͱ-ϿЀ-ӿ]+/g, '_').replace(/^_+|_+$/g, '') || 'Class';
        pdf.save(`${safe}_Weekly_Report_${model.week.key}.pdf`);
    } catch (error) {
        console.error('Weekly report PDF error:', error);
        showToast('Could not create the PDF.', 'error');
    } finally {
        host?.remove();
        done();
    }
}


// ─── Hero Certificate ────────────────────────────────────────────────────────
// The page itself is modelled and drawn by features/certificateCore.mjs; this file gathers the
// records, runs the Herald's Folio modal (live preview + Oracle citation) and prints the PDF.

const CERT_CITATION_MAX = 320;
const certCitations = new Map();
const certAsked = new Set();
const certErrors = new Map();
let certModel = null;
let certAssets = {};
let certRenderToken = 0;
let certPreviewObserver = null;

/** Words belong to one hero and one period: the page on the desk, never the tab just pressed. */
function certCitationKey(model = certModel) {
    return model ? `${model.studentId}:${model.scope}:${model.monthKey || model.periodLabel}` : '';
}

function getCertCitation() {
    return certCitations.get(certCitationKey()) || '';
}

const isCertAsking = () => certAsked.has(certCitationKey());

/** July and August hold no lessons, so September has no last month to honour. */
function lastCertMonth(now = new Date()) {
    const month = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return [6, 7].includes(month.getMonth()) ? null : month;
}

function withTimeout(promise, ms, fallback) {
    return Promise.race([
        Promise.resolve(promise).catch(() => fallback),
        new Promise((resolve) => window.setTimeout(() => resolve(fallback), ms)),
    ]);
}

function formatCertSchoolYear() {
    const key = state.getActiveSchoolYearKey?.() || '';
    const m = /^(\d{4})\D+(\d{4})$/.exec(String(key));
    return m ? `${m[1]}–${m[2].slice(2)}` : '';
}

async function loadCertificateOaths() {
    if (!state.get('hasLoadedEmberOaths')) {
        try {
            const { loadEmberOaths } = await import('../../db/actions/emberOaths.js');
            await withTimeout(loadEmberOaths(), 3000, null);
        } catch (_) {
            // Hero Campfire is a Pro feature; without it there are simply no oaths to print.
        }
    }
    return state.get('allEmberOaths') || [];
}

async function loadCertificateProdigyWins(student) {
    try {
        const { getProdigyCountsForClass } = await import('../../features/prodigyYear.js');
        const result = await withTimeout(getProdigyCountsForClass(student.classId), 6000, null);
        return Number(result?.winCounts?.get(student.id)) || 0;
    } catch (_) {
        return 0;
    }
}

/** What a finished month needs that is not kept in memory: its saved stars and its award logs. */
async function loadFinishedMonth(student, month) {
    const { fetchLogsForMonth } = await import('../../db/queries.js');
    const [logs, saved] = await Promise.all([
        fetchLogsForMonth(month.getFullYear(), month.getMonth() + 1).catch(() => []),
        state.fetchMonthlyHistory(monthKeyOf(month)).catch(() => ({})),
    ]);
    return { logs: (logs || []).filter((log) => log.studentId === student.id), stars: saved?.[student.id] ?? null };
}

/** The teacher's open app holds three months of trials; a whole year asks for the hero's own. */
async function loadYearTrials(student) {
    const { fetchAllWrittenScoresForStudent } = await import('../../db/queries.js');
    return withTimeout(fetchAllWrittenScoresForStudent(student.id), 6000, []);
}

const mergeById = (...lists) => [...new Map(lists.flat().map((row, i) => [row.id || `row-${i}`, row])).values()];

async function buildCurrentCertificateModel(student, studentClass, period) {
    const scope = period === 'alltime' ? 'alltime' : 'monthly';
    const now = new Date();
    const month = (period === 'lastmonth' && lastCertMonth(now)) || now;
    const [oaths, prodigyWins, familiarTypes, finished, yearTrials] = await Promise.all([
        loadCertificateOaths(),
        scope === 'alltime' ? loadCertificateProdigyWins(student) : 0,
        import('../../features/familiars.js').then((m) => m.FAMILIAR_TYPES).catch(() => ({})),
        month === now ? null : withTimeout(loadFinishedMonth(student, month), 8000, null),
        scope === 'alltime' ? loadYearTrials(student).catch(() => []) : [],
    ]);
    const heroClass = student.heroClass || '';
    const yearKey = /^(\d{4})/.exec(String(state.getActiveSchoolYearKey?.() || ''));
    return buildCertificateModel({
        scope,
        now,
        month,
        archivedStars: finished?.stars ?? null,
        yearStart: yearKey ? `${yearKey[1]}-09-01` : '',
        student,
        studentClass,
        scoreData: (state.get('allStudentScores') || []).find((sc) => sc.id === student.id) || null,
        ageCategory: utils.getAgeCategoryForLeague(studentClass.questLevel),
        awardLogs: mergeById(finished?.logs || [], state.get('allAwardLogs') || []),
        writtenScores: mergeById(yearTrials || [], state.get('allWrittenScores') || []),
        oaths,
        prodigyWins,
        guild: student.guildId ? getGuildById(student.guildId) || null : null,
        heroDef: heroClass ? HERO_CLASSES[heroClass] || null : null,
        heroTree: heroClass ? HERO_SKILL_TREE[heroClass] || null : null,
        familiarTypes,
        scorePercent: (score) => getNormalizedPercentForScore(score, studentClass),
        scoreLabel: (score) => getAssessmentValueLabel(score, studentClass),
        teacherName: state.get('currentTeacherName') || '',
        schoolName: state.get('schoolName') || '',
        schoolYearLabel: formatCertSchoolYear(),
    });
}

/** The hero's own hatched companion as a finished picture, so it prints and saves with the page. */
async function drawFamiliar(student) {
    const familiar = (state.get('allStudentScores') || []).find((sc) => sc.id === student.id)?.familiar;
    if (!familiar?.typeId || familiar.state === 'egg') return '';
    try {
        const [{ getFamiliarGenome }, { familiarPictureData }] = await Promise.all([import('../../features/familiars.js'), import('../../features/familiarArt/element.js')]);
        return `<img alt="" src="${await familiarPictureData(getFamiliarGenome(familiar, student.id), familiar.level || 1)}">`;
    } catch (_) {
        return '';
    }
}

/** A Living Hero is painted anew for the paper: large, sharp, in the clothes earned until today. */
async function drawHero(student) {
    if (!hasLivingHero(student)) return '';
    try {
        const [{ heroPicture }, { heroNow }] = await Promise.all([import('../../features/heroArt/element.js'), import('../../features/heroForge/heroClothes.js')]);
        const blob = await heroPicture(heroNow(student.id), 1000, { keep: true });
        return await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    } catch (_) {
        return '';
    }
}

async function resolveCertAssets(model, student) {
    const scene = certificateScene(model);
    const emblem = student.guildId ? getGuildEmblemUrl(student.guildId) : '';
    return {
        avatar: await drawHero(student) || model.avatar || '',
        scene: villageSrc('realm', villagePicture(scene.month, scene.light)),
        familiarSvg: await drawFamiliar(student),
        guildEmblem: emblem ? new URL(emblem, document.baseURI).href : '',
    };
}

function updateCertTabs() {
    const tabs = Object.fromEntries(['monthly', 'lastmonth', 'alltime'].map((id) => [id, document.getElementById(`cert-tab-${id}`)]));
    const last = lastCertMonth();
    const monthName = (date) => date.toLocaleDateString('en-GB', { month: 'long' });
    tabs.monthly?.querySelector('b')?.replaceChildren(monthName(new Date()));
    if (last) tabs.lastmonth?.querySelector('b')?.replaceChildren(monthName(last));
    tabs.lastmonth?.classList.toggle('hidden', !last);
    Object.entries(tabs).forEach(([scope, tab]) => {
        if (!tab) return;
        const active = scope === currentCertScope;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.onclick = () => { if (!active) handleGenerateCertificate(null, scope); };
    });
}

/** Paint #certificate-template (the print source) and mirror it, id-free, into the preview. */
function renderCertificatePage() {
    const tpl = document.getElementById('certificate-template');
    if (!tpl || !certModel) return;
    tpl.className = `gcq-cert gcq-cert--${certModel.band}`;
    tpl.setAttribute('style', certificateStyleVars(certModel));
    tpl.innerHTML = renderCertificateInner(certModel, {
        citation: getCertCitation(),
        placeholder: isCertAsking() ? 'The Oracle is writing…' : 'Your words of praise go here.',
        assets: certAssets,
    });
    fitCertificateText(tpl);
    renderCertificatePreview();
}

/** Shrink the one-line names and titles, then the words of praise, until each fits its place. */
function fitCertificateText(root) {
    const shrink = (el, floor, tooBig) => {
        el.style.fontSize = '';
        let size = parseFloat(window.getComputedStyle(el).fontSize) || 0;
        const min = size * floor;
        while (size > min && tooBig(el)) {
            size -= 1;
            el.style.fontSize = `${size}px`;
        }
    };
    root.querySelectorAll('.gcq-cert__name, .gcq-cert__sign-name, .gcq-cert__banner-in b, .gcq-cert__honour-value').forEach((el) => el.classList.toggle('is-greek', /[\u0370-\u03ff\u1f00-\u1fff]/.test(el.textContent)));
    root.querySelectorAll('.gcq-cert__name, .gcq-cert__title, .gcq-cert__sign-name').forEach((el) => shrink(el, 0.4, () => el.scrollWidth > el.clientWidth + 1));
    root.querySelectorAll('.gcq-cert__banner-in b').forEach((el) => shrink(el, 0.6, () => el.scrollWidth > el.clientWidth + 1 || el.offsetHeight > 40));
    root.querySelectorAll('.gcq-cert__honour-value').forEach((el) => shrink(el, 0.7, () => el.offsetHeight > 40));
    root.querySelectorAll('.gcq-cert__citation').forEach((el) => shrink(el, 0.6, () => el.offsetHeight > el.parentElement.clientHeight));
}

function renderCertificatePreview() {
    const tpl = document.getElementById('certificate-template');
    const preview = document.getElementById('cert-preview');
    if (!tpl || !preview) return;
    const clone = tpl.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    clone.setAttribute('aria-hidden', 'true');
    preview.replaceChildren(clone);
    fitCertificatePreview();
}

function fitCertificatePreview() {
    const preview = document.getElementById('cert-preview');
    const page = preview?.firstElementChild;
    if (!preview || !page) return;
    const scale = preview.clientWidth / CERTIFICATE_WIDTH;
    if (scale > 0) page.style.transform = `scale(${scale})`;
}

function renderCertificateHonoursList(model) {
    return model.allHonours.map((h) => `
        <li>
            <span class="cert-h-icon" aria-hidden="true">${honourPicture(h, certAssets)}</span>
            <span class="cert-h-text">
                <span class="cert-h-value">${escapeHtml(h.value)}</span>
                <span class="cert-h-label">${escapeHtml(h.label)}</span>
            </span>
        </li>`).join('');
}

function renderCertificateInscriptionCard() {
    const citation = getCertCitation();
    const asking = isCertAsking();
    const first = escapeHtml(certModel.name.split(/\s+/)[0]);
    const problem = certErrors.get(certCitationKey());
    const error = problem ? `<p class="cert-inscription__error" role="alert">${escapeHtml(problem)}</p>` : '';
    const ask = (words) => `<button id="generate-cert-btn" type="button" class="hw-btn hw-btn--violet" ${asking ? 'disabled aria-busy="true"' : ''}>${honourIconHtml('🔮')}${asking ? 'The Oracle is writing…' : words}</button>`;
    if (!certCitations.has(certCitationKey())) {
        return `
            <h3 class="cert-card__label">${honourIconHtml('✒️')}Words of praise</h3>
            <p class="cert-inscription__intro">The Oracle can write a short text from ${first}'s ${certModel.scope === 'monthly' ? 'month' : 'year'}, in words that suit ${certModel.league ? `${escapeHtml(certModel.league)}` : 'the class'}. Or write your own. You can change every word before you save.</p>
            <div class="cert-inscription__actions">${ask('Ask the Oracle')}
            <button id="own-cert-btn" type="button" class="hw-btn hw-btn--ivory" ${asking ? 'disabled' : ''}>${honourIconHtml('✒️')}Write my own</button></div>
            ${error}`;
    }
    return `
        <label class="cert-card__label" for="cert-inscription-input">${honourIconHtml('✒️')}Words of praise</label>
        <textarea id="cert-inscription-input" class="cert-inscription__input" maxlength="${CERT_CITATION_MAX}" spellcheck="true" ${asking ? 'readonly' : ''}>${escapeHtml(citation)}</textarea>
        <div class="cert-inscription__meta"><span>The page changes as you type.</span><span id="cert-inscription-count">${citation.length}/${CERT_CITATION_MAX}</span></div>
        <div class="cert-inscription__actions">${ask('Ask for new words')}</div>
        ${error}`;
}

function updateCertificateFoot() {
    const ready = !!getCertCitation().trim() && !isCertAsking();
    document.getElementById('download-certificate-btn')?.classList.toggle('hidden', !ready);
    const hint = document.getElementById('certificate-foot-hint');
    if (hint) hint.textContent = ready ? 'One A4 page, landscape. Ready to print or send.' : 'Add the words of praise, then save the page as a PDF.';
    document.getElementById('cert-preview')?.classList.toggle('is-inscribing', isCertAsking());
}

function renderCertificateFolio() {
    const contentEl = document.getElementById('certificate-modal-content');
    if (!contentEl || !certModel) return;
    const studentLine = document.getElementById('certificate-modal-student');
    if (studentLine) studentLine.textContent = `${certModel.name} · ${certModel.className}`;
    dressWindow('certificate-modal', 'certificate-scene', certificateScene(certModel).month);
    const listed = certModel.allHonours.length;

    contentEl.innerHTML = `
        <div class="cert-desk">
            <div id="cert-preview" class="cert-preview is-new" role="img" aria-label="${escapeHtml(`Preview of ${certModel.name}'s ${certModel.title}`)}"></div>
        </div>
        <aside class="cert-scribe">
            <section id="cert-inscription" class="cert-card cert-inscription">${renderCertificateInscriptionCard()}</section>
            <section class="cert-card">
                <h3 class="cert-card__label">${honourIconHtml('🏅')}Honours on the page</h3>
                ${listed ? `<ul class="cert-honours-list">${renderCertificateHonoursList(certModel)}</ul>` : ''}
                <p class="cert-honours-note">${listed ? (certModel.scope === 'monthly' ? `Counted from ${escapeHtml(certModel.periodLabel)} only.` : 'Counted across the whole school year.')
                    : `Nothing is logged for ${escapeHtml(certModel.periodLabel)} yet.${certModel.thisMonth && certModel.scope === 'monthly' && lastCertMonth() ? ' Last month may be the one you want.' : ''}`}${listed > certModel.honours.length ? ' The first six are printed.' : ''}</p>
            </section>
        </aside>`;

    wireCertificateInscription();
    renderCertificatePage();

    certPreviewObserver?.disconnect();
    const preview = document.getElementById('cert-preview');
    if (preview && typeof ResizeObserver !== 'undefined') {
        certPreviewObserver = new ResizeObserver(() => fitCertificatePreview());
        certPreviewObserver.observe(preview);
    }
    updateCertificateFoot();
}

function refreshCertificateInscription() {
    const card = document.getElementById('cert-inscription');
    if (!card || !certModel) return;
    card.innerHTML = renderCertificateInscriptionCard();
    wireCertificateInscription();
    renderCertificatePage();
    updateCertificateFoot();
}

function wireCertificateInscription() {
    const genBtn = document.getElementById('generate-cert-btn');
    if (genBtn) genBtn.onclick = () => executeCertificateGeneration();
    const ownBtn = document.getElementById('own-cert-btn');
    if (ownBtn) ownBtn.onclick = () => {
        // Saving a certificate belongs to the same plan as the Oracle's words.
        if (!requireEliteAI({ feature: 'Certificate text' })) return;
        certErrors.delete(certCitationKey());
        certCitations.set(certCitationKey(), suggestCitation(certModel));
        refreshCertificateInscription();
        const box = document.getElementById('cert-inscription-input');
        box?.focus();
        box?.select();
    };
    const input = document.getElementById('cert-inscription-input');
    if (!input) return;
    let frame = 0;
    input.addEventListener('input', () => {
        const value = input.value.replace(/\s+/g, ' ').trimStart();
        certCitations.set(certCitationKey(), value);
        const count = document.getElementById('cert-inscription-count');
        if (count) count.textContent = `${value.length}/${CERT_CITATION_MAX}`;
        updateCertificateFoot();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => renderCertificatePage());
    });
}

/** `period`: 'monthly' (this month), 'lastmonth' or 'alltime'. */
export async function handleGenerateCertificate(studentId, period = 'monthly') {
    const token = ++certRenderToken;
    if (studentId) currentCertStudentId = studentId;
    currentCertScope = ['alltime', 'lastmonth'].includes(period) ? period : 'monthly';
    await ensureHistoryLoaded();
    if (token !== certRenderToken) return;

    const student = (state.get('allStudents') || []).find(s => s.id === currentCertStudentId);
    const studentClass = (state.get('allSchoolClasses') || []).find(c => c.id === student?.classId);
    if (!student || !studentClass) return;
    updateCertTabs();

    const modal = document.getElementById('certificate-modal');
    const contentEl = document.getElementById('certificate-modal-content');
    document.getElementById('download-certificate-btn')?.classList.add('hidden');
    // The old page leaves the desk at once, so nothing typed meanwhile can land on the new one.
    certModel = null;
    certPreviewObserver?.disconnect();
    if (contentEl) contentEl.innerHTML = `<div class="cert-desk cert-desk--waiting"><p>Gathering ${escapeHtml(student.name.split(/\s+/)[0])}'s deeds…</p></div>`;
    const hint = document.getElementById('certificate-foot-hint');
    if (hint) hint.textContent = '';
    if (modal?.classList.contains('hidden')) {
        dressWindow('certificate-modal', 'certificate-scene', new Date().getMonth());
        showAnimatedModal('certificate-modal');
    }

    try {
        const model = await buildCurrentCertificateModel(student, studentClass, currentCertScope);
        const assets = await resolveCertAssets(model, student);
        await withTimeout(waitForPrintFonts(), 2500, null); // sizes are fitted to the real letters
        if (token !== certRenderToken) return;
        certModel = model;
        certAssets = assets;
        renderCertificateFolio();
        if (contentEl) contentEl.scrollTop = 0;
    } catch (error) {
        console.error('Certificate could not be prepared:', error);
        if (token === certRenderToken && contentEl) contentEl.innerHTML = '<div class="cert-desk cert-desk--waiting"><p role="alert">The certificate could not be prepared. Check the connection and choose the period again.</p></div>';
    }
}

export async function executeCertificateGeneration() {
    if (!requireEliteAI({ feature: 'Certificate text' })) return;
    if (!certModel || isCertAsking()) return;

    const model = certModel;
    const key = certCitationKey(model);
    certAsked.add(key);
    certErrors.delete(key);
    refreshCertificateInscription();

    try {
        const { system, user } = buildCertificatePrompt(model);
        const text = cleanCitation(await callGeminiApi(system, user), CERT_CITATION_MAX);
        if (!text) throw new Error('Empty citation');
        certCitations.set(key, text);
    } catch (error) {
        console.error("AI Certificate Generation Error:", error);
        certErrors.set(key, 'The Oracle could not write just now. Try again, or write your own words.');
    } finally {
        certAsked.delete(key);
        // Only the page still on the desk is redrawn; another hero's answer waits in its place.
        if (certModel && certCitationKey() === key) refreshCertificateInscription();
    }
}

function certFileName(model) {
    const safe = (value) => String(value || '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9Ͱ-ϿЀ-ӿ]+/g, '_').replace(/^_+|_+$/g, '');
    const suffix = model.scope === 'monthly' ? `Monthly_Quest_${model.periodLabel}` : `Legends_Journey_${model.periodLabel}`;
    return `${safe(model.name) || 'Hero'}_${safe(suffix)}.pdf`;
}

async function waitForPrintFonts() {
    if (!document.fonts?.load) return;
    const faces = ['400 40px "Fredoka One"', '400 20px "Fredoka"', '500 16px "Fredoka"', '600 16px "Fredoka"', '400 20px "Open Sans"', '600 16px "Open Sans"'];
    // The Greek letters are their own file.
    await withTimeout(Promise.all(faces.flatMap((f) => [document.fonts.load(f), document.fonts.load(f, 'Ελληνικά')].map((p) => p.catch(() => null)))), 4000, null);
}

const blobToDataURL = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
});

/** A picture as data, so the PDF may use it (Firebase Storage goes through the worker proxy). The address itself when it cannot be read. */
async function toDataURL(url) {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const isFirebaseStorageUrl = url.startsWith('gs://') || url.includes('firebasestorage.googleapis.com');
    if (isFirebaseStorageUrl && constants.certificateImageProxyUrl) {
        const workerProxyUrl = `${constants.certificateImageProxyUrl}/storage-proxy?url=${encodeURIComponent(url)}`;
        try {
            const [idToken, appCheckHeaders] = await Promise.all([
                auth?.currentUser?.getIdToken?.().catch(() => ''),
                import('../../firebaseAppCheck.js')
                    .then(({ getAppCheckHeader }) => getAppCheckHeader())
                    .catch(() => ({}))
            ]);
            const proxiedResponse = await fetch(workerProxyUrl, {
                headers: idToken ? { 'x-firebase-token': idToken, ...appCheckHeaders } : {},
            });
            if (!proxiedResponse.ok) throw new Error(`Proxy status ${proxiedResponse.status}`);
            return await blobToDataURL(await proxiedResponse.blob());
        } catch (proxyError) {
            console.warn('Worker storage proxy unavailable for image URL:', url, proxyError);
            return url;
        }
    }
    try {
        const response = await fetch(new URL(url, window.location.href).toString());
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await blobToDataURL(await response.blob());
    } catch (e) {
        console.warn("Could not convert image to DataURL:", url, e);
        return url;
    }
}

/** A portrait the report's PDF can print, or '' (the hero's initials are printed instead). */
async function portraitForPrint(src) {
    const data = await withTimeout(toDataURL(src), 6000, '');
    return String(data).startsWith('data:') ? data : '';
}

export async function downloadCertificateAsPdf() {
    const btn = document.getElementById('download-certificate-btn');
    if (!certModel || !btn) return;
    const citation = getCertCitation().trim();
    if (!citation) {
        showToast('Add the words of praise first.', 'info');
        return;
    }
    if (btn.disabled) return;
    const model = certModel;
    const done = busyButton(btn, 'Sealing the page…');

    let captureHost = null;
    try {
        // Make sure the print source carries the final (possibly edited) citation.
        certCitations.set(certCitationKey(), citation);
        renderCertificatePage();

        const [{ html2canvas, jsPDF }] = await Promise.all([loadPdfTools(), waitForPrintFonts()]);
        const certificateElement = document.getElementById('certificate-template');

        const waitForImageReady = (imgEl) => new Promise((resolve) => {
            if (!imgEl || !imgEl.src || imgEl.style.display === 'none') return resolve();
            if (imgEl.complete && imgEl.naturalWidth > 0) return resolve();
            const done = () => resolve();
            imgEl.addEventListener('load', done, { once: true });
            imgEl.addEventListener('error', done, { once: true });
            window.setTimeout(done, 4000);
        });

        const loadImageElement = (src) => new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = (err) => reject(err);
            img.src = src;
        });

        // Re-draw an image the way CSS shows it (circle crop, cover or contain) for the PDF stamp.
        const toStampPng = async (src, fit, boxW, boxH) => {
            try {
                const loaded = await loadImageElement(await toDataURL(src));
                const sw = Math.max(1, loaded.naturalWidth || loaded.width || 1);
                const sh = Math.max(1, loaded.naturalHeight || loaded.height || 1);
                const px = 4; // stamp at 4× CSS px for crisp print
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(boxW * px));
                canvas.height = Math.max(1, Math.round(boxH * px));
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                if (fit === 'contain') {
                    const s = Math.min(canvas.width / sw, canvas.height / sh);
                    const w = sw * s, h = sh * s;
                    ctx.drawImage(loaded, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
                } else {
                    if (fit === 'circle') {
                        ctx.beginPath();
                        ctx.arc(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) / 2, 0, Math.PI * 2);
                        ctx.closePath();
                        ctx.clip();
                    }
                    const s = Math.max(canvas.width / sw, canvas.height / sh);
                    const w = sw * s, h = sh * s;
                    ctx.drawImage(loaded, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
                }
                return canvas.toDataURL('image/png');
            } catch (_) {
                return '';
            }
        };

        // Render from a detached clone so the live preview never flickers.
        captureHost = document.createElement('div');
        Object.assign(captureHost.style, {
            position: 'fixed', left: '-12000px', top: '0', width: `${CERTIFICATE_WIDTH}px`, height: `${CERTIFICATE_HEIGHT}px`,
            overflow: 'hidden', pointerEvents: 'none', zIndex: '-1',
        });
        const captureTemplate = certificateElement.cloneNode(true);
        captureTemplate.removeAttribute('id');
        captureHost.appendChild(captureTemplate);
        document.body.appendChild(captureHost);

        const imageNodes = [...captureTemplate.querySelectorAll('img')].filter((img) => img.getAttribute('src') && img.style.display !== 'none');
        await Promise.all(imageNodes.map(async (img) => {
            img.loading = 'eager';
            img.decoding = 'sync';
            if (!img.src.startsWith('data:')) img.src = await toDataURL(img.src);
        }));
        await Promise.all(imageNodes.map(waitForImageReady));

        const canvas = await html2canvas(captureTemplate, {
            scale: 2.5,
            useCORS: true,
            allowTaint: false,
            logging: false,
            imageTimeout: 20000,
            backgroundColor: model.palette.paper,
            width: CERTIFICATE_WIDTH,
            height: CERTIFICATE_HEIGHT,
        });

        const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, pageW, pageH);

        // Stamp the pictures on top at full resolution, in case html2canvas dropped a cross-origin one.
        const certRect = captureTemplate.getBoundingClientRect();
        const mmX = pageW / (certRect.width || CERTIFICATE_WIDTH);
        const mmY = pageH / (certRect.height || CERTIFICATE_HEIGHT);
        for (const el of captureTemplate.querySelectorAll('img[data-cert-stamp]')) {
            if (!el.src || el.style.display === 'none') continue;
            const cs = window.getComputedStyle(el);
            const inset = (side) => (parseFloat(cs[`border${side}Width`]) || 0) + (parseFloat(cs[`padding${side}`]) || 0);
            const box = el.getBoundingClientRect();
            const x = box.left + inset('Left') - certRect.left;
            const y = box.top + inset('Top') - certRect.top;
            const w = box.width - inset('Left') - inset('Right');
            const h = box.height - inset('Top') - inset('Bottom');
            if (w <= 0 || h <= 0) continue;
            const png = await toStampPng(el.src, el.dataset.certStamp, w, h);
            if (!png) continue;
            try {
                pdf.addImage(png, 'PNG', x * mmX, y * mmY, w * mmX, h * mmY);
            } catch (_) {
                // A failed stamp still leaves html2canvas's own drawing underneath.
            }
        }

        pdf.setProperties({
            title: `${model.name}: ${model.title}`,
            subject: `${model.eyebrow} · ${model.periodLabel}`,
            author: model.teacherName || 'The Great Class Quest',
            creator: 'The Great Class Quest',
        });
        pdf.save(certFileName(model));
    } catch (error) {
        console.error("Error generating PDF:", error);
        showToast('Could not generate PDF.', 'error');
    } finally {
        if (captureHost && captureHost.parentNode) captureHost.parentNode.removeChild(captureHost);
        done();
    }
}
