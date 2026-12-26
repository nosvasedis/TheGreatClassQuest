import { heroFaceAttr } from '../core/heroFace.mjs';
import { heroReacts } from '../core/heroReacts.js';
import { popIn, popAway } from '../windowMotion.js';
import '../../styles/quiz_of_the_week.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import { showAnimatedModal, hideModal } from './base.js';
import * as state from '../../state.js';
import { playQuizShowSfx, stopQuizShowSound, warmQuizShowAudio, ensureAudioReady } from '../../audio.js';
import {
    loadQuizForClass,
    getCurrentQuestion,
    getActiveTurn,
    hasResumableQuiz,
    handleAnswer,
    skipQuestion,
    getQuizProgress,
    finalizeQuiz,
    getQuizState
} from '../../features/quizOfTheWeek.js';
import { getPlayableQuizForClass, getQuizParticipationHistory } from '../../db/actions/quizOfTheWeek.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getAgeCategoryForLeague } from '../../utils.js';
import { prefetchSpeech, speakText, stopSpeech } from '../../features/tts.js';
import { countKinds, questionKind } from '../../features/quizKindsCore.mjs';
import { quizSpeechRate, quizVoiceFor } from '../../features/quizVoices.mjs';
import { QUIZ_SPIN_GAPS, QUIZ_SPIN_LAST_GAP } from '../../features/quizShowSounds.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { keepTheatreDressed, stopTheatre } from './quizTheatreArt.js';
import {
    CURTAIN_CLOSED,
    computeQuizTier,
    computeQuizTrail,
    quizIntroHtml,
    quizLoadErrorHtml,
    quizLoadingHtml,
    quizPauseCardHtml,
    quizResultsHtml,
    quizSaveErrorHtml,
    quizStageShellHtml,
    quizTallyHtml,
    quizTurnHtml,
    quizVerdictHtml
} from './quizStageMarkup.js';

const MODAL_ID = 'quiz-of-week-modal';
const LETTERS = ['A', 'B', 'C', 'D'];
let currentClassId = null;
let _justCompleted = false; // the quiz was finished during this opening of the stage
let answering = ''; // the hero in the spotlight
let screen = 'idle'; // intro | turn | tally | results
let busy = false; // an answer is being recorded
let timers = [];

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Read-only view of the show for the Quest Remote host console (it acts through the show's own keys). */
export function getQuizRemoteView() {
    const modal = document.getElementById(MODAL_ID);
    const open = Boolean(modal && !modal.classList.contains('hidden') && currentClassId);
    return { open, screen: open ? screen : 'idle', classId: open ? currentClassId : null, busy };
}

function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
}

function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
    document.getElementById('quiz-modal-inner')?.classList.remove('is-spinning', 'is-cheer');
}

function ensureModalInDOM() {
    const existing = document.getElementById(MODAL_ID);
    if (existing?.classList.contains('qs-backdrop')) return;
    existing?.remove();
    const div = document.createElement('div');
    div.innerHTML = quizStageShellHtml(MODAL_ID).trim();
    const modal = div.firstElementChild;
    document.body.appendChild(modal);
    // A click on the dimmed backdrop only closes the stage when nothing is at stake.
    modal.addEventListener('click', (e) => {
        if (e.target === modal) requestClose();
    });
}

function contentEl() {
    return document.getElementById('quiz-modal-content');
}

/** Stage lighting cues: 'is-spinning' while the roulette runs, 'is-cheer' for a moment after a right answer. */
function stageCue(name, on, ms = 0) {
    const stage = document.getElementById('quiz-modal-inner');
    if (!stage) return;
    stage.classList.remove(name);
    if (!on) return;
    void stage.offsetWidth;
    stage.classList.add(name);
    if (ms) later(() => stage.classList.remove(name), ms);
}

function setScreen(html, name) {
    const el = contentEl();
    if (!el) return null;
    screen = name;
    el.dataset.screen = name;
    // Playbill, waiting and tally play in front of the closed curtain; a question or the curtain call opens it.
    const stage = document.getElementById('quiz-modal-inner');
    if (stage) { stage.dataset.curtain = CURTAIN_CLOSED.has(name) ? 'closed' : 'open'; stage.dataset.screen = name; }
    el.innerHTML = html;
    document.getElementById('quiz-close-btn')?.addEventListener('click', requestClose);
    return el;
}

// =============================================================================
// PARTICLES & CONFETTI
// =============================================================================

function spawnSparkleBurst(originEl) {
    if (!originEl || reducedMotion()) return;
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#fbbf24', '#f59e0b', '#fde68a', '#a78bfa', '#38bdf8', '#4ade80', '#fb7185'];
    for (let i = 0; i < 14; i++) {
        const el = document.createElement('div');
        el.className = 'quiz-sparkle-particle';
        const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 55 + Math.random() * 60;
        el.style.cssText = `left:${cx - 4}px;top:${cy - 4}px;background:${colors[Math.floor(Math.random() * colors.length)]};--sx:${Math.cos(angle) * dist}px;--sy:${Math.sin(angle) * dist}px;animation-duration:${0.55 + Math.random() * 0.35}s;animation-delay:${Math.random() * 0.1}s;`;
        document.body.appendChild(el);
        el.addEventListener('animationend', () => el.remove(), { once: true });
    }
}

function spawnParticleBurst(triggerEl) {
    if (!triggerEl || reducedMotion()) return;
    const rect = triggerEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.12;
    const cy = rect.top + rect.height / 2;
    const colors = ['#34d399', '#6ee7b7', '#fde68a', '#fbbf24', '#ffffff'];
    for (let i = 0; i < 10; i++) {
        const el = document.createElement('div');
        el.className = 'quiz-particle';
        const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
        const dist = 34 + Math.random() * 46;
        el.style.cssText = `left:${cx - 3}px;top:${cy - 3}px;background:${colors[i % colors.length]};--px:${Math.cos(angle) * dist}px;--py:${Math.sin(angle) * dist}px;`;
        document.body.appendChild(el);
        el.addEventListener('animationend', () => el.remove(), { once: true });
    }
}

function spawnConfetti(tier) {
    if (reducedMotion()) return;
    const tierColors = {
        legendary: ['#fbbf24', '#f59e0b', '#fde68a', '#d97706', '#ffffff', '#ffe566', '#fef08a'],
        epic: ['#a78bfa', '#8b5cf6', '#c4b5fd', '#7c3aed', '#e9d5ff', '#fde68a', '#fff'],
        rare: ['#7dd3fc', '#38bdf8', '#e0f2fe', '#fde68a', '#fff']
    };
    const colors = tierColors[tier] || tierColors.legendary;
    const count = tier === 'legendary' ? 60 : tier === 'epic' ? 40 : 24;
    const shapes = ['circle', 'circle', 'square', 'square', 'star'];
    for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'quiz-confetti-piece';
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const size = 6 + Math.random() * 11;
        const dur = 1.2 + Math.random() * 1.4;
        const delay = Math.random() * 0.9;
        const shapeCSS = shape === 'circle' ? 'border-radius:50%;'
            : shape === 'square' ? 'border-radius:2px;'
                : 'clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);';
        el.style.cssText = `left:${5 + Math.random() * 90}vw;top:-12px;width:${size}px;height:${size}px;background:${colors[Math.floor(Math.random() * colors.length)]};${shapeCSS}--cr:${Math.random() * 720 - 360}deg;--cd:${dur}s;--cdel:${delay}s;`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), (dur + delay) * 1000 + 300);
    }
}

function animateCount(el, to, duration) {
    const target = Number(to);
    if (!Number.isFinite(target) || reducedMotion()) return;
    const isFloat = !Number.isInteger(target);
    const start = performance.now();
    el.textContent = '0';
    function step(now) {
        if (!document.contains(el)) return;
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = target * eased;
        el.textContent = isFloat ? current.toFixed(1) : String(Math.round(current));
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = String(to);
    }
    requestAnimationFrame(step);
}

// =============================================================================
// SCREENS
// =============================================================================

function presentContestants(qs) {
    const students = state.get('allStudents') || [];
    return (qs?.studentPool || [])
        .map((id) => students.find((s) => s.id === id))
        .filter(Boolean)
        .map((s) => ({ id: s.id, name: s.name, avatar: s.avatar || null }))
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

function describeTopic(curriculum) {
    if (!curriculum) return '';
    const type = curriculum.type ? curriculum.type.charAt(0).toUpperCase() + curriculum.type.slice(1) : '';
    const cats = (curriculum.categories || []).slice(0, 3).join(', ');
    return [type, cats].filter(Boolean).join(' · ');
}

function renderIntroScreen(quiz, qs, { resume = false } = {}) {
    const progress = getQuizProgress(currentClassId);
    const html = quizIntroHtml({
        questionCount: qs.totalQuestions,
        contestants: presentContestants(qs),
        absentCount: qs.absentCount || 0,
        topic: describeTopic(quiz?.curriculum),
        kinds: countKinds(qs.questions),
        resume: resume && progress
            ? { questionNumber: Math.min(progress.answeredCount + 1, progress.totalQuestions), total: progress.totalQuestions }
            : null
    });
    if (!setScreen(html, 'intro')) return;
    const begin = document.getElementById('quiz-begin-btn');
    begin?.addEventListener('click', () => {
        stopSpeech();
        playQuizShowSfx('open');
        showNextQuestion({ resume });
    }, { once: true });
    // Listen and choose needs the projector's speakers: one press checks them before the show.
    const soundBtn = document.getElementById('quiz-sound-check');
    soundBtn?.addEventListener('click', (event) => {
        // After a mouse click, Enter should still raise the curtain rather than test again.
        if (event.detail) soundBtn.blur();
        const label = soundBtn.querySelector('span');
        soundBtn.classList.add('is-speaking');
        const done = (text) => {
            soundBtn.classList.remove('is-speaking');
            if (label) label.textContent = text;
        };
        // A different narrator greets the class each time, a taste of this week's cast.
        const voice = quizVoiceFor(`sound-check-${Date.now()}`, speechBand());
        let heard = '';
        speakText(`Ready, Quest Heroes? I'm ${voice.name}. Listen carefully!`, {
            rate: speechRate(),
            voice: voice.id,
            boost: true,
            onStart: (info) => { heard = info?.speaker || ''; },
            onEnd: () => done(heard ? `Sound is working: ${heard} spoke` : 'Sound is working'),
            onError: () => done('No sound: check the speakers')
        });
    });
}

// =============================================================================
// LISTEN AND CHOOSE
// =============================================================================

function speechBand() {
    const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === currentClassId);
    return getAgeCategoryForLeague(classData?.questLevel);
}

/** A natural pace, with a little more time for the younger leagues. */
function speechRate() {
    return quizSpeechRate(speechBand());
}

/** Each Listen and choose question has its own narrator, the same on every replay. */
function questionVoice(question) {
    return quizVoiceFor(question?.id || question?.listen, speechBand());
}

/** Speak the hidden words of a Listen and choose question. The class hears them; the screen never shows them until the question is over. */
function speakListen(question) {
    if (questionKind(question) !== 'listen' || !question.listen || screen !== 'turn') return;
    const btn = document.getElementById('quiz-listen-btn');
    const help = document.querySelector('[data-quiz-listen-help]');
    help?.classList.add('hidden');
    btn?.classList.add('is-loading');
    const narrator = document.querySelector('[data-quiz-narrator]');
    const started = speakText(question.listen, {
        rate: speechRate(),
        voice: questionVoice(question).id,
        boost: true,
        onStart: (info) => {
            btn?.classList.remove('is-loading');
            btn?.classList.add('is-speaking');
            // Name the narrator only when that voice really spoke (not the backup voice).
            if (narrator && info?.speaker) {
                narrator.querySelector('b').textContent = info.speaker;
                narrator.classList.remove('hidden');
            }
        },
        onEnd: () => btn?.classList.remove('is-speaking', 'is-loading'),
        onError: () => {
            btn?.classList.remove('is-speaking', 'is-loading');
            if (!help || screen !== 'turn') return;
            help.innerHTML = 'The sound did not play. Press <kbd>L</kbd> to try again, or <button type="button" class="qs-linkish" data-quiz-show-words>show the words</button> and read them aloud.';
            help.classList.remove('hidden');
            help.querySelector('[data-quiz-show-words]')?.addEventListener('click', () => revealHeard(), { once: true });
        }
    });
    if (!started) btn?.classList.remove('is-loading');
}

function revealHeard() {
    document.querySelector('[data-quiz-heard]')?.classList.remove('hidden');
    document.querySelector('[data-quiz-listen-help]')?.classList.add('hidden');
}

/** Once a question is over, show what was heard and the names under the pictures. */
function revealQuestionAnswers(question) {
    if (questionKind(question) === 'listen') revealHeard();
    document.querySelector('.qs-answers--pictures')?.classList.add('is-resolved');
}

/** A picture that will not load shows its name instead, so the question can still be played. */
function guardPictures() {
    document.querySelectorAll('.qs-answer--picture img').forEach((img) => {
        const frame = img.closest('.qs-answer__pic');
        const fail = () => {
            frame?.classList.remove('is-loading');
            img.closest('.qs-answer')?.classList.add('is-broken');
        };
        if (img.complete) {
            if (img.naturalWidth === 0 && img.getAttribute('src')) fail();
            return;
        }
        // Still on its way (a slow school connection): a soft shimmer instead of a blank card.
        frame?.classList.add('is-loading');
        img.addEventListener('load', () => frame?.classList.remove('is-loading'), { once: true });
        img.addEventListener('error', fail, { once: true });
    });
}

/** "Brilliant!" stamped over the question card for a moment. */
function stampCorrect(firstTry) {
    const cue = document.querySelector('.qs-cue');
    if (!cue || reducedMotion()) return;
    cue.querySelector('.qs-stamp')?.remove();
    const stamp = document.createElement('span');
    stamp.className = `qs-stamp${firstTry ? '' : ' qs-stamp--rescue'}`;
    stamp.setAttribute('aria-hidden', 'true');
    stamp.innerHTML = firstTry ? '<i class="fas fa-star"></i>Brilliant!' : '<i class="fas fa-hands-holding-circle"></i>Rescued!';
    cue.appendChild(stamp);
    stamp.addEventListener('animationend', () => stamp.remove(), { once: true });
}

/** The spotlight has landed (or there was nothing to spin): the turn can begin. */
function beginTurn(turn) {
    playQuizShowSfx('land', { passed: (turn.attemptNumber || 1) > 1 });
    offerFamiliarTrick(turn);
    // Let the "ta-daa" ring out before the question is spoken, so the words are heard clearly.
    if (questionKind(turn.question) === 'listen') later(() => speakListen(turn.question), reducedMotion() ? 300 : 1250);
}

function renderTurn(turn) {
    const qs = getQuizState(currentClassId);
    const progress = getQuizProgress(currentClassId);
    if (!qs || !progress) return;
    const q = turn.question;
    const triedIndexes = (turn.triedAnswers || [])
        .map((answer) => (q.options || []).indexOf(answer))
        .filter((i) => i >= 0);
    const pool = presentContestants(qs);
    const roll = !reducedMotion() && pool.length > 1 && turn.student;

    answering = turn.student?.id || '';
    const html = quizTurnHtml({
        question: q,
        questionNumber: progress.answeredCount + 1,
        total: progress.totalQuestions,
        attemptNumber: turn.attemptNumber || 1,
        student: turn.student,
        stars: turn.score?.totalStars || 0,
        trail: computeQuizTrail(qs.answeredQuestions, qs.attempts),
        firstTryCount: progress.correctFirstTry,
        triedIndexes,
        rolling: Boolean(roll)
    });
    if (!setScreen(html, 'turn')) return;
    busy = false;

    playQuizShowSfx('question');
    const stage = contentEl();
    stage.querySelectorAll('.qs-answer').forEach((btn) => btn.addEventListener('click', () => handleMcqAnswer(btn, q)));
    document.getElementById('quiz-skip-btn')?.addEventListener('click', handleSkip);
    // The next spoken question is fetched while this one plays.
    const nextListen = (qs.remainingQuestions || []).find((other) => other !== q && questionKind(other) === 'listen' && other.listen);
    if (nextListen) prefetchSpeech(nextListen.listen, { voice: questionVoice(nextListen).id });
    if (questionKind(q) === 'listen') {
        prefetchSpeech(q.listen, { voice: questionVoice(q).id });
        document.getElementById('quiz-listen-btn')?.addEventListener('click', () => {
            if (busy || document.querySelector('.qs-podium')?.classList.contains('is-rolling')) return;
            speakListen(q);
        });
    }
    guardPictures();

    if (roll) spinSpotlight(pool, turn);
    else beginTurn(turn);
}

/**
 * A grown Familiar (form 3+) can help its hero once a month, twice at its Mythic form: its trick takes away one wrong answer.
 * Only offered while at least two wrong answers are still open, so a real choice remains.
 */
async function offerFamiliarTrick(turn) {
    const studentId = turn?.student?.id;
    const question = turn?.question;
    if (!studentId || !question || !canUseFeature('familiars')) return;
    let fam;
    try { fam = await import('../../features/familiars.js'); } catch { return; }
    const ready = fam.getReadyFamiliarTrick(studentId);
    const stage = contentEl();
    const podium = stage?.querySelector('.qs-podium');
    if (!ready || screen !== 'turn' || !podium || stage.querySelector('.qs-familiar-trick')) return;
    const openWrong = () => [...stage.querySelectorAll('.qs-answer')]
        .filter((b) => !b.disabled && Number(b.dataset.answerIndex) !== question.correctIndex);
    if (openWrong().length < 2) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qs-familiar-trick';
    btn.innerHTML = `<span class="qs-familiar-trick__pet">${fam.familiarArtSvg(ready.familiar, studentId, { mode: 'chip' })}</span>`
        + `<span>${escapeAttr(ready.name)}'s ${escapeAttr(ready.trick.name)}${ready.left > 1 ? ` <small class="qs-familiar-trick__left">×${ready.left}</small>` : ''}</span>`;
    podium.insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', async () => {
        if (busy || btn.disabled) return;
        const choices = openWrong();
        if (choices.length < 2) { btn.remove(); return; }
        btn.disabled = true;
        const used = await fam.useFamiliarTrick(studentId);
        if (!used || screen !== 'turn') { btn.disabled = false; return; }
        const gone = choices[Math.floor(Math.random() * choices.length)];
        gone.disabled = true;
        gone.setAttribute('aria-disabled', 'true');
        gone.classList.add('is-tried', 'is-trick-gone');
        btn.querySelector('span:last-child').textContent = `${ready.name} ${ready.trick.verb}!`;
        later(() => btn.remove(), 2600);
    });
}

/** Game-show roulette: names flicker under the spotlight, then land on the hero the fair rotation already chose. */
function spinSpotlight(pool, turn) {
    const podium = document.querySelector('.qs-podium');
    const nameEl = podium?.querySelector('[data-quiz-contestant]');
    if (!podium || !nameEl) return;
    const others = pool.filter((s) => s.id !== turn.student.id);
    const steps = QUIZ_SPIN_GAPS;
    let index = Math.floor(Math.random() * others.length);
    stageCue('is-spinning', true);
    let elapsed = 0;
    steps.forEach((gap, i) => {
        elapsed += gap;
        // Each name gets a tick, and a snare roll fills the wait for the next one.
        const untilNext = (steps[i + 1] ?? QUIZ_SPIN_LAST_GAP) / 1000;
        later(() => {
            if (!document.contains(nameEl)) return;
            playQuizShowSfx('flick', { step: i, steps: steps.length, gap: untilNext });
            index = (index + 1 + Math.floor(Math.random() * Math.max(1, others.length - 1))) % others.length;
            nameEl.textContent = others[index]?.name || '…';
            nameEl.classList.remove('is-flick');
            void nameEl.offsetWidth;
            nameEl.classList.add('is-flick');
        }, elapsed);
        if (i === steps.length - 1) {
            later(() => landSpotlight(podium, turn), elapsed + QUIZ_SPIN_LAST_GAP);
        }
    });
}

function landSpotlight(podium, turn) {
    stageCue('is-spinning', false);
    if (!document.contains(podium)) return;
    const passed = (turn.attemptNumber || 1) > 1;
    podium.querySelector('[data-quiz-contestant]').textContent = turn.student?.name || 'Hero';
    podium.querySelector('.qs-podium__call').textContent = passed ? 'The question passes to' : 'In the spotlight';
    const ring = podium.querySelector('.qs-podium__ring');
    if (ring) {
        const avatar = turn.student?.avatar
            ? `<span class="qs-podium__avatar"><img src="${escapeAttr(turn.student.avatar)}" alt=""></span>`
            : `<span${heroFaceAttr(turn.student?.id)} class="qs-podium__avatar qs-podium__avatar--initial" aria-hidden="true">${escapeAttr((turn.student?.name || '?').trim().charAt(0).toUpperCase())}</span>`;
        ring.innerHTML = avatar;
    }
    podium.classList.remove('is-rolling');
    podium.classList.add('is-landed', 'is-landing');
    beginTurn(turn);
}

function renderTallyScreen() {
    setScreen(quizTallyHtml(), 'tally');
}

function renderResultsScreen(results, { replay = false } = {}) {
    clearTimers();
    if (!replay) _justCompleted = true;
    const el = setScreen(quizResultsHtml(results, { replay }), 'results');
    if (!el) return;
    const stage = document.getElementById('quiz-results-stage');
    const finish = document.getElementById('quiz-finish-btn');
    finish?.addEventListener('click', () => closeQuizModal(!replay), { once: true });

    // A tap anywhere on the curtain call skips the staged reveal.
    stage?.addEventListener('pointerdown', () => stage.classList.add('is-instant'), { once: true });

    const tier = results.rewards?.tier || results.tier || computeQuizTier(results.firstTryCorrectPct);
    playQuizShowSfx(replay ? 'replay' : 'fanfare', { tier });
    const counters = el.querySelectorAll('[data-count-to]');
    counters.forEach((node, i) => later(() => animateCount(node, node.dataset.countTo, 900 + i * 120), 420));
    if (counters.length && !reducedMotion()) later(() => playQuizShowSfx('count', { seconds: (900 + (counters.length - 1) * 120) / 1000 }), 420);
    if (!replay && ['legendary', 'epic', 'rare'].includes(tier)) {
        later(() => { spawnConfetti(tier); playQuizShowSfx('confetti'); }, 650);
        if (tier === 'legendary') later(() => { spawnConfetti(tier); playQuizShowSfx('confetti'); }, 1400);
    }
}

// =============================================================================
// ANSWERS
// =============================================================================

async function handleMcqAnswer(btn, question) {
    if (busy || btn.disabled) return;
    const podium = document.querySelector('.qs-podium');
    if (podium?.classList.contains('is-rolling')) return; // wait for the spotlight to land
    busy = true;
    stopSpeech();
    document.getElementById('quiz-listen-btn')?.classList.remove('is-speaking', 'is-loading');
    const stage = contentEl();
    stage.querySelectorAll('.qs-answer').forEach((b) => { b.disabled = true; });
    document.getElementById('quiz-skip-btn')?.classList.add('hidden');

    const answerIndex = parseInt(btn.dataset.answerIndex, 10);
    const isCorrect = answerIndex === question.correctIndex;
    const selectedAnswer = btn.dataset.answerText || String(answerIndex);
    const turnAttempt = (getQuizState(currentClassId)?.attempts || []).filter((a) => a.questionId === question.id).length + 1;

    btn.classList.add('is-picked');
    if (isCorrect) {
        btn.classList.add('is-correct');
        playQuizShowSfx('cheer', { firstTry: turnAttempt === 1 });
        spawnParticleBurst(btn);
        stageCue('is-cheer', true, 1600);
        stampCorrect(turnAttempt === 1);
    } else {
        btn.classList.add('is-wrong');
        playQuizShowSfx('buzz');
    }

    const result = await handleAnswer(currentClassId, selectedAnswer, isCorrect);
    if (screen !== 'turn') return;
    refreshTrail();

    let verdict;
    if (isCorrect || !result?.questionPassedToNextStudent) revealQuestionAnswers(question);
    if (isCorrect) {
        stage.classList.add('is-solved');
        verdict = quizVerdictHtml({ kind: 'correct', attemptNumber: turnAttempt, explanation: question.explanation });
    } else if (result?.questionPassedToNextStudent) {
        later(() => playQuizShowSfx('pass'), 450);
        verdict = quizVerdictHtml({ kind: 'pass' });
    } else {
        stage.querySelector(`.qs-answer[data-answer-index="${question.correctIndex}"]`)?.classList.add('is-reveal');
        later(() => playQuizShowSfx('missed'), 550);
        verdict = quizVerdictHtml({
            kind: 'missed',
            correctLetter: LETTERS[question.correctIndex] || '',
            correctAnswer: question.options?.[question.correctIndex] || '',
            explanation: question.explanation
        });
    }
    heroReacts(answering, !isCorrect ? 'wrong' : turnAttempt === 1 ? 'right' : 'rescue', stage.querySelector('.qs-podium'));
    showVerdict(verdict, isCorrect ? 'correct' : result?.questionPassedToNextStudent ? 'pass' : 'missed');
    showNextAction(result, isCorrect);
}

function refreshTrail() {
    const qs = getQuizState(currentClassId);
    const progress = getQuizProgress(currentClassId);
    if (!qs || !progress) return;
    const trail = computeQuizTrail(qs.answeredQuestions, qs.attempts);
    document.querySelectorAll('.qs-trail .qs-pip').forEach((pip, i) => {
        const outcome = trail[i];
        if (!outcome || pip.classList.contains(`is-${outcome}`)) return;
        pip.className = `qs-pip is-${outcome} is-new`;
    });
    const score = document.querySelector('.qs-score strong');
    if (score) score.textContent = String(progress.correctFirstTry);
}

function showVerdict(html, kind) {
    const area = document.getElementById('quiz-explanation-area');
    if (!area) return;
    area.innerHTML = html;
    area.className = `qs-verdict qs-verdict--${kind}`;
    area.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
}

function showNextAction(result, isCorrect) {
    const nextBtn = document.getElementById('quiz-next-btn');
    if (!nextBtn) return;
    document.querySelector('.qs-foot .qs-keys')?.replaceChildren(Object.assign(document.createElement('span'), { innerHTML: '<kbd>Enter</kbd> to continue' }));

    const isComplete = result?.isComplete || false;
    const [icon, label] = isComplete
        ? ['fa-trophy', 'See the results']
        : (isCorrect || result?.questionResolved)
            ? ['fa-arrow-right', 'Next question']
            : ['fa-people-arrows', 'Pass to another hero'];
    nextBtn.innerHTML = `<i class="fas ${icon}"></i><span>${label}</span>`;
    nextBtn.classList.remove('hidden');
    nextBtn.classList.add('is-arriving');
    nextBtn.addEventListener('click', () => (isComplete ? finishQuiz() : showNextQuestion()), { once: true });
}

function handleSkip() {
    if (busy) return;
    stopSpeech();
    const progress = skipQuestion(currentClassId);
    if (!progress) return;
    playQuizShowSfx('skip');
    if (progress.isComplete) finishQuiz();
    else showNextQuestion();
}

// =============================================================================
// QUESTION FLOW
// =============================================================================

function showNextQuestion({ resume = false } = {}) {
    clearTimers();
    stopSpeech();
    const turn = (resume && getActiveTurn(currentClassId)) || getCurrentQuestion(currentClassId);
    if (!turn) {
        finishQuiz();
        return;
    }
    renderTurn(turn);
}

async function finishQuiz() {
    const progress = getQuizProgress(currentClassId);
    if (!progress?.isComplete || screen === 'tally' || screen === 'results') return;
    clearTimers();
    renderTallyScreen();
    if (!reducedMotion()) playQuizShowSfx('tally', { seconds: 1.4 });
    const classId = currentClassId;
    const [results] = await Promise.all([
        finalizeQuiz(classId).catch((error) => {
            console.error('Quiz: the curtain call could not be prepared', error);
            return null;
        }),
        new Promise((r) => setTimeout(r, reducedMotion() ? 200 : 1500))
    ]);
    if (currentClassId !== classId) return;
    if (results?.saveFailed) {
        renderSaveError();
        return;
    }
    if (results) {
        import('../../features/classWordsSource.js').then((m) => m.forgetClassWords()).catch(quietly('ui/modals/quizOfTheWeek.js'));
        renderResultsScreen(results);
    }
}

/** The rewards could not be saved (usually no connection): nothing was paid, so the show can simply try again. */
function renderSaveError() {
    stopQuizShowSound();
    if (!setScreen(quizSaveErrorHtml(), 'save-error')) return;
    document.getElementById('quiz-save-retry-btn')?.addEventListener('click', () => finishQuiz(), { once: true });
    document.getElementById('quiz-save-later-btn')?.addEventListener('click', () => closeQuizModal(false), { once: true });
}

// =============================================================================
// PAUSE / CLOSE / KEYBOARD
// =============================================================================

function requestClose() {
    if (screen === 'tally') return; // rewards are being written
    if (screen === 'turn') {
        openPauseCard();
        return;
    }
    closeQuizModal(screen === 'results' && _justCompleted);
}

function openPauseCard() {
    stopSpeech();
    document.getElementById('quiz-listen-btn')?.classList.remove('is-speaking', 'is-loading');
    const stage = document.getElementById('quiz-modal-inner');
    if (!stage || document.getElementById('quiz-pause-card')) return;
    stage.insertAdjacentHTML('beforeend', quizPauseCardHtml());
    playQuizShowSfx('pause');
    const card = document.getElementById('quiz-pause-card');
    popIn(card);
    document.getElementById('quiz-pause-stay')?.addEventListener('click', () => {
        closePauseCard();
        playQuizShowSfx('resume');
    });
    document.getElementById('quiz-pause-leave')?.addEventListener('click', () => {
        closePauseCard();
        closeQuizModal(false);
    });
    card?.addEventListener('click', (e) => {
        if (e.target !== card) return;
        closePauseCard();
        playQuizShowSfx('resume');
    });
}

function closePauseCard() {
    popAway(document.getElementById('quiz-pause-card'));
}

function onKeydown(e) {
    const modal = document.getElementById(MODAL_ID);
    if (!modal || modal.classList.contains('hidden') || e.defaultPrevented) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (document.getElementById('quiz-pause-card')) {
        if (e.key === 'Escape') { e.preventDefault(); closePauseCard(); playQuizShowSfx('resume'); }
        return;
    }
    if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
    }
    if (screen === 'turn') {
        const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
        const idx = map[String(e.key).toLowerCase()];
        if (idx != null) {
            const btn = document.querySelector(`.qs-answer[data-answer-index="${idx}"]`);
            if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
            return;
        }
        if (String(e.key).toLowerCase() === 'l') {
            const listen = document.getElementById('quiz-listen-btn');
            if (listen && !busy) { e.preventDefault(); listen.click(); }
            return;
        }
    }
    if (e.key === 'Enter' || e.key === 'ArrowRight') {
        // Enter on a focused button already clicks it.
        if (e.key === 'Enter' && e.target?.closest?.('button')) return;
        const primary = ['quiz-next-btn', 'quiz-begin-btn', 'quiz-finish-btn', 'quiz-save-retry-btn']
            .map((id) => document.getElementById(id))
            .find((btn) => btn && !btn.classList.contains('hidden'));
        if (primary) { e.preventDefault(); primary.click(); }
    }
}

// =============================================================================
// MODAL OPEN / CLOSE
// =============================================================================

const LOAD_FAILURES = {
    no_questions: 'This week\u2019s quiz has no questions yet. Create it in Settings \u203a Quiz.',
    no_students: 'This class has no students yet.',
    all_absent: 'Everyone is marked absent today, so there is nobody to call to the stage.'
};

let openToken = 0;

/** Tick the opening curtain's steps (0 = fetching questions, 3 = all ready). */
function setLoadingStep(done) {
    document.querySelectorAll('.qs-loading__step').forEach((el, i) => {
        const state = i < done ? 'done' : i === done ? 'now' : 'next';
        if (el.classList.contains(`is-${state}`)) return;
        el.className = `qs-loading__step is-${state}`;
        if (state === 'done') el.querySelector('.qs-loading__dot i')?.setAttribute('class', 'fas fa-check');
    });
}

function showLoadError(classId, message) {
    if (!setScreen(quizLoadErrorHtml(message), 'error')) return;
    document.getElementById('quiz-retry-btn')?.addEventListener('click', () => openQuizModal(classId), { once: true });
}

/** Fetch the first spoken question before the curtain rises, so the first Listen turn starts at once. */
function warmFirstVoices(qs) {
    const listens = (qs?.remainingQuestions || []).filter((q) => questionKind(q) === 'listen' && q.listen).slice(0, 2);
    listens.forEach((q) => prefetchSpeech(q.listen, { voice: questionVoice(q).id }));
}

export async function openQuizModal(classId) {
    const token = ++openToken;
    const stale = () => token !== openToken || currentClassId !== classId;
    currentClassId = classId;
    _justCompleted = false;
    busy = false;
    clearTimers();
    closePauseCard();
    ensureModalInDOM();
    // The stage opens at once with a curtain that says what is happening; the fetching follows.
    const triggerBtn = document.getElementById('quiz-week-trigger-btn');
    const resumable = hasResumableQuiz(classId);
    const opening = Boolean(document.getElementById(MODAL_ID)?.classList.contains('hidden'));
    if (opening) showStage(triggerBtn);
    // Opened by a tap, so the browser lets the show's sounds start now (on the very first open the
    // sound engine is still starting: the curtain waits for it instead of staying silent). Then the
    // show's sounds are recorded while the curtain is up.
    ensureAudioReady().then((ok) => {
        if (!ok) return;
        if (opening && token === openToken) playQuizShowSfx('curtain');
        warmQuizShowAudio();
    }).catch(quietly('ui/modals/quizOfTheWeek.js'));
    setScreen(quizLoadingHtml({ done: resumable ? 2 : 0 }), 'loading');

    // Everything the stage needs is asked for together.
    const participation = resumable ? null : getQuizParticipationHistory(classId, 10).catch(() => []);
    let quiz;
    try {
        quiz = await getPlayableQuizForClass(classId);
    } catch (error) {
        console.error('Quiz stage: could not fetch the quiz', error);
        if (!stale()) showLoadError(classId, 'The quiz could not be fetched. Please check the connection and try again.');
        return;
    }
    if (stale()) return;

    // Finished this week: reopen the curtain call as it stood.
    if (quiz?.status === 'completed' && quiz.results) {
        renderResultsScreen(quiz.results, { replay: true });
        return;
    }

    // Paused earlier in this page session: offer to carry on.
    if (resumable) {
        renderIntroScreen(quiz, getQuizState(classId), { resume: true });
        return;
    }

    setLoadingStep(1);
    let loaded;
    try {
        loaded = await loadQuizForClass(classId, { quiz, participationHistory: participation });
    } catch (error) {
        console.error('Quiz stage: could not set up the show', error);
        loaded = 'error';
    }
    if (stale()) return;
    if (loaded !== true) {
        showLoadError(classId, LOAD_FAILURES[loaded] || 'The show could not be set up. Please try again.');
        return;
    }
    setLoadingStep(2);
    const qs = getQuizState(classId);
    warmFirstVoices(qs);
    // A beat for the lights, so the curtain never flickers past on a fast connection.
    await new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : 250));
    if (stale()) return;
    setLoadingStep(3);
    renderIntroScreen(quiz, qs);
}

function showStage(triggerBtn) {
    showAnimatedModal(MODAL_ID);
    const theatre = document.getElementById('quiz-modal-inner');
    theatre.classList.toggle('is-lite', (() => { try { return detectLowPowerTier(); } catch { return false; } })());
    keepTheatreDressed(theatre);
    document.removeEventListener('keydown', onKeydown);
    document.addEventListener('keydown', onKeydown);
    spawnSparkleBurst(triggerBtn);
    const inner = document.getElementById('quiz-modal-inner');
    if (inner && !reducedMotion()) {
        inner.classList.remove('qs-stage--entering');
        void inner.offsetWidth;
        inner.classList.add('qs-stage--entering');
        inner.addEventListener('animationend', () => inner.classList.remove('qs-stage--entering'), { once: true });
    }
}

export function closeQuizModal(wasCompleted = false) {
    clearTimers();
    stopSpeech();
    stopQuizShowSound();
    stopTheatre();
    closePauseCard();
    document.removeEventListener('keydown', onKeydown);
    hideModal(MODAL_ID);

    if (wasCompleted || _justCompleted) animateButtonCompletion();

    _justCompleted = false;
    currentClassId = null;
    screen = 'idle';
}

function animateButtonCompletion() {
    const wrap = document.querySelector('.quiz-week-btn-wrap');
    const btn = document.querySelector('.quiz-week-btn');
    if (!btn || !wrap || btn.classList.contains('quiz-btn-completed')) return;

    btn.classList.add('quiz-btn-completing');
    setTimeout(() => {
        const icon = btn.querySelector('.quiz-week-btn__gem i');
        if (icon) icon.className = 'fas fa-check';
        const title = btn.querySelector('.quiz-week-btn__title');
        if (title) title.textContent = 'See the results';
        btn.title = 'See this week’s quiz results';
        btn.classList.add('quiz-btn-completed');
        btn.classList.remove('quiz-btn-completing');
    }, 420);
}

function escapeAttr(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
