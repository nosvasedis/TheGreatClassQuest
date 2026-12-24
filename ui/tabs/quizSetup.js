/**
 * Teacher Settings → Quiz of the Week.
 * The page leads with where this week's quiz stands (Plan → Create → Check → Play)
 * and what to do next. Below it the plan: topics, words and grammar to tap on the left, and on the right
 * the ticket that prints what the quiz is about, with the one button that makes it.
 * Wording and markup: ui/tabs/quizSetupView.mjs. What a plan is: features/quizPlan.mjs.
 */
import '../../styles/teacher_settings.css';
import '../../styles/quiz_setup.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { showToast } from '../effects.js';
import { askConfirm } from '../modals/base.js';
import { canUseFeature } from '../../utils/subscription.js';
import { paintClassLogo } from '../classLogoRender.js';
import { targetWeekMonday } from '../../features/quizCurriculumCore.mjs';
import { buildQuizPlan, canCreateQuiz, choiceFromCurriculum, curriculumFromPlan } from '../../features/quizPlan.mjs';
import { leagueGrammar, leagueWordTopics } from '../../features/leagueTopics/index.mjs';
import { loadClassMet } from '../../features/classWordsSource.js';
import { describeKindMix, quizAgeBand, quizKindMix } from '../../features/quizKindsCore.mjs';
import {
    QUIZ_TYPES,
    describeQuizWeek,
    escapeQuizText,
    expectedQuestionCount,
    pickChipsHtml,
    planSummaryText,
    planTicketHtml,
    quizFactsHtml,
    quizHistoryHtml,
    quizTrackHtml,
    topicTilesHtml,
    weekRangeLabel
} from './quizSetupView.mjs';

// ── Page state (one page, re-rendered whenever the header class changes) ──
let listenersBound = false;
let renderToken = 0;
// What the teacher has tapped and typed for the class on screen (see features/quizPlan.mjs).
let choice = choiceFromCurriculum(null);
let metWords = [];
let planOpen = true;
let currentQuiz = null;
let generatingClassId = null;
let lastError = { classId: null, text: '' };
let carryCandidates = [];
let carryClassId = null;

const $ = (id) => document.getElementById(id);
const show = (el, on) => el?.classList.toggle('hidden', !on);
const quizActions = () => import('../../db/actions/quizOfTheWeek.js');

function selectedClass() {
    const classId = state.get('globalSelectedClassId');
    if (!classId) return null;
    return (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || null;
}

function enrolledCount(classId) {
    return (state.get('allStudents') || []).filter((s) => s.classId === classId).length;
}

/** The class's next lesson in the quiz's target week (today included while the lesson is still on). */
function nextLessonThisWeek(classData) {
    if (!classData) return null;
    const todayIso = utils.getLocalIsoDateString();
    const monday = targetWeekMonday(todayIso);
    const [y, m, d] = monday.split('-').map(Number);
    const start = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endMinutes = utils.parseClockToMinutes(classData.timeEnd);
    const classes = state.get('allSchoolClasses') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    const endDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    for (let i = 0; i < 7; i++) {
        const day = new Date(start);
        day.setDate(start.getDate() + i);
        if (day < today) continue;
        if (day.getTime() === today.getTime() && endMinutes != null && (now.getHours() * 60 + now.getMinutes()) > endMinutes) continue;
        if (utils.doesClassMeetOnDate(classData.id, day, classes, overrides, holidays, endDates)) {
            return { date: day, timeStart: classData.timeStart || '' };
        }
    }
    return null;
}

// ── Remembered per-class choices for the two switches ──
const QOW_PREF_PREFIX = 'gcq_qow_pref_';

function readQuizPref(classId, key) {
    try {
        return localStorage.getItem(`${QOW_PREF_PREFIX}${key}_${classId}`) === '1';
    } catch {
        return false;
    }
}

function writeQuizPref(classId, key, value) {
    try {
        localStorage.setItem(`${QOW_PREF_PREFIX}${key}_${classId}`, value ? '1' : '0');
    } catch {
        /* storage unavailable: the switch still works for this visit */
    }
}

// ── The plan: what is tapped on the left is printed on the ticket on the right ──
const league = () => selectedClass()?.questLevel || 'A';
const currentPlan = () => buildQuizPlan({ league: league(), ...choice });

function toggleIn(list, id) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** Draws the shelves for this class (on arrival, or when a saved plan comes back). */
function renderShelves() {
    const { fresh, earlier } = leagueGrammar(league());
    $('qwk-topics').innerHTML = topicTilesHtml(leagueWordTopics(league()), choice.topicIds);
    $('qwk-met').innerHTML = pickChipsHtml(metWords.map((w) => ({ id: w, label: w })), choice.metWords, 'met');
    show($('qwk-met-shelf'), metWords.length > 0);
    $('qwk-grammar').innerHTML = pickChipsHtml(fresh, choice.grammarIds, 'grammar');
    $('qwk-grammar-earlier').innerHTML = pickChipsHtml(earlier, choice.grammarIds, 'grammar');
    show($('qwk-grammar-more'), earlier.length > 0);
    setEarlierOpen(earlier.some((g) => choice.grammarIds.includes(g.id)));
    $('qwk-own').value = choice.own;
    $('qwk-note').value = choice.note;
    renderTicket();
}

function setEarlierOpen(open) {
    $('qwk-grammar-earlier').hidden = !open;
    $('qwk-grammar-more').setAttribute('aria-expanded', String(open));
}

/** Only the ticket is redrawn while the teacher chooses, so nothing they are touching moves. */
function renderTicket() {
    const classData = selectedClass();
    const body = $('qwk-ticket-body');
    if (!classData || !body) return;
    const plan = currentPlan();
    const count = expectedQuestionCount(enrolledCount(classData.id));
    const carried = selectedCarryQuestions().length;
    // The formats the quiz writer will use for this league (younger leagues hear and see more).
    const mix = quizKindMix({ count: Math.max(0, count - carried), band: quizAgeBand(utils.getAgeCategoryForLeague(classData.questLevel)), type: plan.type });
    body.innerHTML = planTicketHtml(plan, { count, carried, formats: describeKindMix(mix) });
    renderTypePicker(plan.type);
    const met = $('qwk-met-all');
    if (met) met.textContent = metWords.every((w) => choice.metWords.includes(w)) ? 'Take none' : 'Take all';
    const ok = canCreateQuiz(plan, carried);
    $('quiz-generate-btn')?.classList.toggle('is-waiting', !ok);
    if (ok) show($('quiz-validation-msg'), false);
}

function renderTypePicker(type) {
    const wrap = $('qwk-type');
    if (!wrap) return;
    if (!wrap.children.length) {
        wrap.innerHTML = QUIZ_TYPES.map((t) => `<button type="button" role="radio" class="qwk-type__opt" data-type="${t.id}" title="${t.hint}">${t.label}</button>`).join('');
    }
    [...wrap.children].forEach((b) => b.setAttribute('aria-checked', String(b.dataset.type === type)));
}

// ── Last week's missed questions (optional) ──
function renderCarryList(preselectedIds = null) {
    const list = $('quiz-carry-list');
    const summary = $('quiz-carry-summary');
    if (!list || !summary) return;
    const hasAny = carryCandidates.length > 0;
    show(list.parentElement?.querySelector('.qwk-words__tools'), hasAny);
    if (!hasAny) {
        list.innerHTML = '';
        summary.textContent = carryClassId
            ? 'Every question last time was answered. Nothing to bring back.'
            : 'There is no finished quiz yet for this class.';
        return;
    }
    const preselected = preselectedIds ? new Set(preselectedIds) : null;
    summary.textContent = `${carryCandidates.length} question${carryCandidates.length === 1 ? '' : 's'} missed last time. Tick the ones to bring back.`;
    list.innerHTML = carryCandidates.map(({ stat, question }, index) => {
        const checked = preselected ? preselected.has(stat.questionId) : true;
        const wrong = stat.topWrongAnswer
            ? `<span class="qwk-carry__wrong">Most chose “${escapeQuizText(stat.topWrongAnswer)}”</span>`
            : `<span class="qwk-carry__wrong">${stat.asked ? 'Missed on the first try' : 'Skipped'}</span>`;
        return `
            <label class="qwk-carry__item">
                <input type="checkbox" class="qwk-carry__check" data-carry-index="${index}"${checked ? ' checked' : ''} />
                <span class="qwk-carry__copy">
                    <span class="qwk-carry__question">${question.kind === 'listen' && question.listen ? `<i class="fas fa-ear-listen" aria-hidden="true"></i> “${escapeQuizText(question.listen)}”` : escapeQuizText(question.question)}</span>
                    <span class="qwk-carry__meta"><span class="qwk-carry__answer"><i class="fas fa-check" aria-hidden="true"></i> ${escapeQuizText(question.correctAnswer)}</span>${wrong}</span>
                </span>
            </label>`;
    }).join('');
}

async function loadCarryCandidates(classId, preselectedIds = null) {
    const panel = $('quiz-carry-panel');
    if (!panel) return;
    show(panel, true);
    const summary = $('quiz-carry-summary');
    if (summary) summary.textContent = 'Looking for last week\'s quiz…';
    const list = $('quiz-carry-list');
    if (list) list.innerHTML = '';
    try {
        const { getPreviousQuizReview } = await quizActions();
        const review = await getPreviousQuizReview(classId);
        if (state.get('globalSelectedClassId') !== classId) return;
        carryClassId = review ? classId : null;
        carryCandidates = review?.carryCandidates || [];
    } catch (error) {
        console.warn('Could not load last week\'s quiz review:', error);
        carryClassId = null;
        carryCandidates = [];
    }
    renderCarryList(preselectedIds);
    renderTicket();
}

function selectedCarryQuestions() {
    if (!$('quiz-carry-toggle')?.checked) return [];
    return [...document.querySelectorAll('#quiz-carry-list .qwk-carry__check:checked')]
        .map((input) => carryCandidates[Number(input.dataset.carryIndex)]?.question)
        .filter(Boolean);
}

// ── The "This week" card ──
function renderWeek() {
    const classData = selectedClass();
    if (!classData) return;
    const classId = classData.id;
    const generating = generatingClassId === classId;
    const error = lastError.classId === classId ? lastError.text : '';
    const model = describeQuizWeek({ quiz: currentQuiz, nextLesson: nextLessonThisWeek(classData), generating, error });

    const card = $('qwk-week');
    if (card) card.dataset.tone = model.tone;
    const icon = $('qwk-week-icon');
    if (icon) icon.textContent = model.icon;
    const todayIso = utils.getLocalIsoDateString();
    const monday = targetWeekMonday(todayIso);
    const eyebrow = $('qwk-week-eyebrow');
    if (eyebrow) eyebrow.textContent = `${monday > todayIso ? 'Next week' : 'This week'} · ${weekRangeLabel(monday)}`;
    const title = $('qwk-week-title');
    if (title) title.textContent = model.title;
    const sub = $('qwk-week-sub');
    if (sub) sub.textContent = model.sub;
    const track = $('qwk-track');
    if (track) track.innerHTML = quizTrackHtml(model.phase, { skippedCheck: currentQuiz ? !currentQuiz.reviewBeforeLive : false });
    const facts = $('qwk-week-facts');
    if (facts) facts.innerHTML = quizFactsHtml(model.facts);
    show(facts, model.facts.length > 0);
    show($('qwk-gen'), generating);

    const actions = new Set(model.actions);
    const reviewBtn = $('quiz-review-btn');
    show(reviewBtn, actions.has('review') || actions.has('edit'));
    reviewBtn?.classList.toggle('gcq-btn--quiet', !actions.has('review'));
    const reviewLabel = $('quiz-review-btn-label');
    if (reviewLabel) reviewLabel.textContent = actions.has('review') ? 'Check & approve' : 'Read & edit the questions';
    reviewBtn?.querySelector('i')?.setAttribute('class', actions.has('review') ? 'fas fa-eye' : 'fas fa-pen-to-square');
    show($('qwk-results-btn'), actions.has('results'));
    show($('quiz-reset-btn'), actions.has('reset') && !generating);
    show($('qwk-play-btn'), false);
    if (actions.has('play')) {
        import('../../features/quizOfTheWeek.js')
            .then(({ shouldShowQuizButton }) => shouldShowQuizButton(classId))
            .then((verdict) => {
                if (state.get('globalSelectedClassId') === classId) show($('qwk-play-btn'), verdict === 'show');
            })
            .catch(quietly('ui/tabs/quizSetup.js'));
    }
}

// ── The plan card: open, folded to a summary, or locked once played ──
function renderPlan() {
    const classData = selectedClass();
    if (!classData) return;
    const status = currentQuiz?.status || 'none';
    const hasQuestions = (currentQuiz?.questions || []).length > 0;
    const locked = status === 'completed' || status === 'active';
    const generating = generatingClassId === classData.id;
    const mode = locked ? 'locked' : (planOpen ? 'open' : 'closed');
    const plan = $('qwk-plan');
    if (plan) plan.dataset.mode = mode;

    show($('qwk-plan-form'), mode === 'open');
    show($('qwk-plan-locked'), mode === 'locked');
    const summary = $('qwk-plan-summary');
    const summaryText = currentQuiz?.curriculum ? planSummaryText(currentQuiz.curriculum) : '';
    if (summary) summary.textContent = summaryText;
    show(summary, mode !== 'open' && Boolean(summaryText));
    const title = $('qwk-plan-title');
    if (title) title.textContent = hasQuestions || locked ? 'This week\'s plan' : 'Plan the quiz';

    const toggle = $('qwk-plan-toggle');
    show(toggle, !locked && hasQuestions && !generating);
    const toggleLabel = toggle?.querySelector('span');
    if (toggleLabel) toggleLabel.textContent = planOpen ? 'Keep this quiz' : 'Change the plan';
    toggle?.querySelector('i')?.setAttribute('class', planOpen ? 'fas fa-chevron-up' : 'fas fa-sliders');

    const btn = $('quiz-generate-btn');
    const label = $('quiz-generate-btn-label');
    if (btn) {
        btn.disabled = generating;
        btn.querySelector('i')?.setAttribute('class', generating ? 'fas fa-spinner fa-spin' : hasQuestions ? 'fas fa-rotate-right' : 'fas fa-wand-magic-sparkles');
    }
    if (label) label.textContent = generating ? 'Creating…' : hasQuestions ? 'Make new questions' : 'Create the quiz';
    const replace = $('qwk-replace-note');
    show(replace, hasQuestions && !generating);
    if (replace) replace.textContent = `This replaces the ${currentQuiz?.questions?.length || 0} questions you have now.`;
    renderTicket();
}

async function renderHistory(classId) {
    const area = $('quiz-history-area');
    const list = $('quiz-history-list');
    try {
        const { getQuizHistory } = await quizActions();
        const history = (await getQuizHistory(classId, 7))
            .filter((h) => !(currentQuiz?.status === 'completed' && h.weekKey === currentQuiz.weekKey))
            .slice(0, 6);
        if (state.get('globalSelectedClassId') !== classId) return;
        if (list) list.innerHTML = quizHistoryHtml(history);
        show(area, history.length > 0);
    } catch (error) {
        console.warn('Could not load quiz history:', error);
        show(area, false);
    }
}

async function refreshQuiz(classId) {
    try {
        const { getQuizForClass } = await quizActions();
        const quiz = await getQuizForClass(classId);
        if (state.get('globalSelectedClassId') !== classId) return;
        currentQuiz = quiz;
    } catch (error) {
        console.warn('Could not load this week\'s quiz:', error);
    }
    renderWeek();
    renderPlan();
}

// ── Whole page for the header class ──
async function syncToHeaderClass() {
    const token = ++renderToken;
    const classData = selectedClass();
    const chip = $('qwk-class-chip');
    show($('qwk-no-class'), !classData);
    show($('qwk-body'), Boolean(classData));
    show(chip, Boolean(classData));
    show($('quiz-validation-msg'), false);
    if (!classData) {
        currentQuiz = null;
        return;
    }
    const classId = classData.id;
    const logo = $('qwk-class-logo');
    if (logo) paintClassLogo(logo, classData.logo || '📚');
    const name = $('qwk-class-name');
    if (name) name.textContent = classData.name || 'Class';
    const meta = $('qwk-class-meta');
    if (meta) {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const schedule = (classData.scheduleDays || []).map((d) => days[d] || d).join(', ');
        const time = classData.timeStart ? `${classData.timeStart}${classData.timeEnd ? `–${classData.timeEnd}` : ''}` : '';
        meta.textContent = [classData.questLevel, schedule, time].filter(Boolean).join(' · ');
    }

    const [met, quiz] = await Promise.all([
        loadClassMet(classId).catch(() => ({ words: [] })),
        quizActions().then(({ getQuizForClass }) => getQuizForClass(classId)).catch(() => null)
    ]);
    if (token !== renderToken) return;
    metWords = met.words.map((w) => w.w).slice(0, 16);
    currentQuiz = quiz;
    // A saved plan reopens as it was made; a new one starts empty, so nothing is guessed.
    choice = choiceFromCurriculum(quiz?.curriculum, league());
    metWords = [...new Set([...choice.metWords, ...metWords])];
    renderShelves();

    // This week's saved choice wins, otherwise the teacher's last choice for this class.
    const savedCarry = Array.isArray(quiz?.carryForward) ? quiz.carryForward : null;
    const reviewToggle = $('quiz-review-toggle');
    if (reviewToggle) {
        reviewToggle.checked = typeof quiz?.reviewBeforeLive === 'boolean' ? quiz.reviewBeforeLive : readQuizPref(classId, 'review');
    }
    const carryToggle = $('quiz-carry-toggle');
    if (carryToggle) carryToggle.checked = savedCarry ? savedCarry.length > 0 : readQuizPref(classId, 'carry');
    carryCandidates = [];
    carryClassId = null;
    if (carryToggle?.checked) {
        const preselected = savedCarry?.length ? savedCarry.map((q) => q.carriedFrom?.questionId).filter(Boolean) : null;
        loadCarryCandidates(classId, preselected);
    } else {
        show($('quiz-carry-panel'), false);
    }

    const hasQuestions = (quiz?.questions || []).length > 0;
    planOpen = !hasQuestions || generatingClassId === classId;
    renderWeek();
    renderPlan();
    renderHistory(classId);
}

// ── Actions ──
async function generate() {
    const classData = selectedClass();
    if (!classData || generatingClassId) return;
    const classId = classData.id;
    const plan = currentPlan();
    const carryForward = selectedCarryQuestions();
    const reviewBeforeLive = Boolean($('quiz-review-toggle')?.checked);
    const warn = $('quiz-validation-msg');
    if (!canCreateQuiz(plan, carryForward.length)) {
        if (warn) warn.textContent = 'Tap a topic, or write what the quiz is about.';
        show(warn, true);
        $('qwk-topics')?.querySelector('button')?.focus();
        return;
    }
    show(warn, false);
    const curriculum = curriculumFromPlan(plan, league());

    generatingClassId = classId;
    lastError = { classId: null, text: '' };
    renderWeek();
    renderPlan();
    setGenStep(1);
    const fill = document.querySelector('#qwk-gen .qwk-gen__fill');
    if (fill) { fill.style.animation = 'none'; void fill.offsetHeight; fill.style.animation = ''; }
    $('qwk-week')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });

    let result = null;
    try {
        const { saveQuizCurriculum, generateQuizQuestions } = await quizActions();
        await saveQuizCurriculum(classId, {
            type: curriculum.type,
            categories: curriculum.categories,
            keywords: curriculum.keywords,
            cover: curriculum.cover,
            note: curriculum.note,
            lessonFocus: curriculum.lessonFocus,
            questLevel: classData.questLevel || 'A',
            reviewBeforeLive,
            carryForward
        });
        result = await generateQuizQuestions(classId, { onProgress: showGenProgress });
        setGenStep(3);
        await new Promise((r) => setTimeout(r, 600));
    } catch (error) {
        console.error('Quiz generation failed:', error);
        lastError = { classId, text: String(error?.message || '').slice(0, 180) };
    }
    generatingClassId = null;
    if (state.get('globalSelectedClassId') !== classId) {
        if (result) showToast('This week\'s quiz is ready for the other class.', 'success');
        return;
    }
    planOpen = Boolean(lastError.text);
    await refreshQuiz(classId);
    renderHistory(classId);
    if (result?.status === 'review') openReview(classId);
    else if (result) showToast(`Quiz ready: ${result.questionCount} questions.`, 'success');
    // Say so when the painter could not finish a picture question (it plays as Listen and choose).
    if (result?.pictureMisses > 0) {
        const n = result.pictureMisses;
        showToast(`${n} picture question${n === 1 ? '' : 's'} could not get all four pictures, so ${n === 1 ? 'it plays' : 'they play'} as Listen and choose.`, 'info');
    }
}

const GEN_STEP_LABELS = { 1: 'Writing questions', 2: 'Drawing pictures', 3: 'Saving to the class' };

/** Live progress while the quiz is made: which part is being written, how many pictures are drawn. */
function showGenProgress({ stage, done = 0, total = 0 } = {}) {
    const step = stage === 'pictures' ? 2 : stage === 'saving' ? 3 : 1;
    setGenStep(step);
    const el = document.querySelector(`#qwk-gen [data-gen-step="${step}"]`);
    if (!el) return;
    if (stage === 'writing' && total > 1) el.textContent = `Writing questions (${Math.min(done, total)} of ${total} parts done)`;
    else if (stage === 'pictures' && total) el.textContent = `Drawing pictures ${done} of ${total}`;
}

function setGenStep(n) {
    if (n === 1) {
        document.querySelectorAll('#qwk-gen [data-gen-step]').forEach((el) => { el.textContent = GEN_STEP_LABELS[el.dataset.genStep] || el.textContent; });
    }
    document.querySelectorAll('#qwk-gen [data-gen-step]').forEach((el) => {
        const step = Number(el.dataset.genStep);
        el.classList.toggle('is-done', step < n);
        el.classList.toggle('is-now', step === n);
    });
}

async function openReview(classId) {
    const { openQuizReviewEditor } = await import('../modals/quizReview.js');
    openQuizReviewEditor(classId, { onSaved: () => refreshQuiz(classId) });
}

async function resetQuiz() {
    const classId = state.get('globalSelectedClassId');
    if (!classId) return;
    if (!await askConfirm({ title: 'Delete this week’s quiz?', message: 'Its questions are removed for this class. You can plan a new one.', confirmText: 'Delete', cancelText: 'Keep it' })) return;
    const btn = $('quiz-reset-btn');
    if (btn) btn.disabled = true;
    try {
        const { deleteQuizForClass } = await quizActions();
        await deleteQuizForClass(classId);
        lastError = { classId: null, text: '' };
        await syncToHeaderClass();
    } catch (error) {
        console.error('Failed to delete quiz:', error);
        showToast('Could not delete the quiz: ' + (error.message || 'unknown error'), 'error');
    }
    if (btn) btn.disabled = false;
}

function bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    const form = $('qwk-plan-form');

    $('qwk-type')?.addEventListener('click', (e) => {
        const opt = e.target.closest('.qwk-type__opt');
        if (!opt) return;
        choice.type = opt.dataset.type;
        renderTicket();
    });
    $('qwk-type')?.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        const opts = [...$('qwk-type').querySelectorAll('.qwk-type__opt')];
        const i = opts.findIndex((b) => b.getAttribute('aria-checked') === 'true');
        const next = opts[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? opts.length - 1 : 1)) % opts.length];
        e.preventDefault();
        next?.click();
        next?.focus();
    });
    form?.addEventListener('change', (e) => {
        if (e.target.matches('.qwk-carry__check')) renderTicket();
    });
    form?.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-topic], [data-met], [data-grammar]');
        const drop = e.target.closest('[data-drop-word]');
        if (pick) {
            const { topic, met, grammar } = pick.dataset;
            if (topic) choice.topicIds = toggleIn(choice.topicIds, topic);
            else if (met) choice.metWords = toggleIn(choice.metWords, met);
            else choice.grammarIds = toggleIn(choice.grammarIds, grammar);
            // Choosing something again brings back the words taken off the ticket.
            choice.without = [];
            pick.setAttribute('aria-pressed', String(pick.getAttribute('aria-pressed') !== 'true'));
            renderTicket();
        } else if (drop) {
            choice.without = [...choice.without, drop.dataset.dropWord];
            renderTicket();
        }
    });
    $('qwk-met-all')?.addEventListener('click', () => {
        const all = metWords.every((w) => choice.metWords.includes(w));
        choice.metWords = all ? [] : [...metWords];
        choice.without = [];
        document.querySelectorAll('#qwk-met [data-met]').forEach((b) => b.setAttribute('aria-pressed', String(!all)));
        renderTicket();
    });
    $('qwk-grammar-more')?.addEventListener('click', () => setEarlierOpen($('qwk-grammar-earlier').hidden));
    $('qwk-own')?.addEventListener('input', (e) => { choice.own = e.target.value; renderTicket(); });
    $('qwk-note')?.addEventListener('input', (e) => { choice.note = e.target.value; renderTicket(); });

    $('quiz-review-toggle')?.addEventListener('change', (e) => {
        const classId = state.get('globalSelectedClassId');
        if (classId) writeQuizPref(classId, 'review', e.target.checked);
    });
    $('quiz-carry-toggle')?.addEventListener('change', (e) => {
        const classId = state.get('globalSelectedClassId');
        if (!classId) return;
        writeQuizPref(classId, 'carry', e.target.checked);
        if (e.target.checked) loadCarryCandidates(classId);
        else show($('quiz-carry-panel'), false);
        renderTicket();
    });
    $('quiz-carry-all-btn')?.addEventListener('click', () => {
        document.querySelectorAll('#quiz-carry-list .qwk-carry__check').forEach((input) => { input.checked = true; });
        renderTicket();
    });
    $('quiz-carry-none-btn')?.addEventListener('click', () => {
        document.querySelectorAll('#quiz-carry-list .qwk-carry__check').forEach((input) => { input.checked = false; });
        renderTicket();
    });

    $('qwk-plan-toggle')?.addEventListener('click', () => {
        planOpen = !planOpen;
        renderPlan();
        if (planOpen) $('qwk-plan')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    });
    $('quiz-generate-btn')?.addEventListener('click', generate);
    $('quiz-reset-btn')?.addEventListener('click', resetQuiz);
    $('quiz-review-btn')?.addEventListener('click', () => {
        const classId = state.get('globalSelectedClassId');
        if (classId) openReview(classId);
    });
    const openStage = async () => {
        const classId = state.get('globalSelectedClassId');
        if (!classId) return;
        const { openQuizModal } = await import('../modals/quizOfTheWeek.js');
        openQuizModal(classId);
    };
    $('qwk-play-btn')?.addEventListener('click', openStage);
    $('qwk-results-btn')?.addEventListener('click', openStage);
}

export async function renderQuizOptionsUi() {
    const content = $('options-quiz-content');
    const hasQuiz = canUseFeature('quizOfTheWeek');
    show($('options-quiz-locked'), !hasQuiz);
    show(content, hasQuiz);
    if (!hasQuiz || !content) return;
    bindListeners();
    await syncToHeaderClass();
}
