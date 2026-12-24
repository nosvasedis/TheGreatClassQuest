// /ui/modals/quizReview.js — optional teacher review of Quiz of the Week questions before they go live.
import '../../styles/quiz_review.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import { showToast } from '../effects.js';
import { escapeHtml } from '../../features/roles/shared.js';
import { QUIZ_MIN_QUESTIONS, QUIZ_OPTION_COUNT } from '../../features/quizReviewCore.mjs';
import { QUIZ_KIND_INFO, questionKind } from '../../features/quizKindsCore.mjs';
import { quizSpeechRate, quizVoiceFor } from '../../features/quizVoices.mjs';
import { joinGaps } from '../../utils/gapLine.mjs';
import { getAgeCategoryForLeague } from '../../utils.js';

const OVERLAY_ID = 'qow-review-overlay';
const LETTERS = ['A', 'B', 'C', 'D'];
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** One question, laid out as the class will meet it: the board on top, four enamel answers under it. */
function questionCardHtml(question, index, band = '') {
    const kind = questionKind(question);
    const voice = kind === 'listen' ? quizVoiceFor(question.id || question.listen, band) : null;
    const info = QUIZ_KIND_INFO[kind];
    const pictures = kind === 'picture' && Array.isArray(question.optionImages) ? question.optionImages : null;
    const options = Array.from({ length: QUIZ_OPTION_COUNT }, (_, i) => question.options?.[i] || '');
    const text = (value) => escapeHtml(joinGaps(value || ''));
    return `
        <article class="qr-card" data-review-card data-original-index="${index}" data-kind="${kind}" aria-label="Question ${index + 1}" hidden>
            <div class="qr-board">
                <p class="qr-board__tag"><i class="fas ${info.icon}" aria-hidden="true"></i> ${escapeHtml(info.label)}${question.carriedFrom ? '<span title="Missed last week, back for another try"><i class="fas fa-rotate" aria-hidden="true"></i> Missed last week</span>' : ''}</p>
                ${kind === 'listen' ? `
                <div class="qr-hears">
                    <button type="button" class="qr-hear" data-review-hear data-voice="${voice.id}" title="Hear ${escapeHtml(voice.name)} read it" aria-label="Hear it"><i class="fas fa-volume-high"></i></button>
                    <label class="qr-label">${escapeHtml(voice.name)} says this aloud. It is not shown on screen.
                        <textarea class="qr-input" rows="2" maxlength="280" data-field="listen">${text(question.listen)}</textarea>
                    </label>
                </div>` : ''}
                ${kind === 'fix' ? `
                <label class="qr-label">Sentence with the mistake (optional)
                    <input type="text" class="qr-input qr-input--broken" maxlength="200" value="${text(question.broken)}" data-field="broken" />
                </label>` : ''}
                <label class="qr-label qr-label--question"><span class="sr-only">Question on screen</span>
                    <textarea class="qr-input qr-input--question" rows="1" maxlength="300" data-field="question">${text(question.question)}</textarea>
                </label>
            </div>
            <p class="qr-hint">Tap a letter to choose the right answer.</p>
            <div class="qr-options${pictures ? ' qr-options--pictures' : ''}" role="radiogroup" aria-label="Answers for question ${index + 1}">
                ${options.map((option, i) => `
                <div class="qr-option${i === question.correctIndex ? ' is-correct' : ''}" data-gem="${'abcd'[i]}">
                    <label class="qr-option__gem" title="This is the right answer">
                        <input type="radio" name="qow-correct-${index}" value="${i}" ${i === question.correctIndex ? 'checked' : ''} data-field="correct" aria-label="${LETTERS[i]} is the right answer" />
                        <span aria-hidden="true">${LETTERS[i]}</span>
                    </label>
                    ${pictures?.[i] ? `<img src="${escapeHtml(pictures[i])}" alt="" loading="lazy" decoding="async" />` : ''}
                    <input type="text" class="qr-option__text" maxlength="160" value="${text(option)}" aria-label="Answer ${LETTERS[i]}"
                        placeholder="Answer ${LETTERS[i]}${i >= 2 && !pictures ? ' (optional)' : ''}" data-field="option" data-option-index="${i}" />
                    <span class="qr-option__tick" aria-hidden="true"><i class="fas fa-check"></i></span>
                </div>`).join('')}
            </div>
            ${pictures ? '<p class="qr-hint">The pictures stay as they were drawn. The class sees the names after the answer.</p>' : ''}
            <label class="qr-label qr-label--after">Shown after the answer (optional)
                <input type="text" class="qr-input" maxlength="200" value="${text(question.explanation)}" data-field="explanation" />
            </label>
        </article>`;
}

/** The little cue cards down the side: one per question, ticked once it has been read. */
function railItemHtml(question, index) {
    return `<li><button type="button" class="qr-cue" data-review-go="${index}" title="${escapeHtml(QUIZ_KIND_INFO[questionKind(question)].label)}">
        <span class="qr-cue__num"></span><i class="fas ${QUIZ_KIND_INFO[questionKind(question)].icon}" aria-hidden="true"></i>
        <span class="qr-cue__text">${escapeHtml(joinGaps(question.question || question.listen || ''))}</span><span class="qr-cue__seen" aria-hidden="true"><i class="fas fa-check"></i></span></button></li>`;
}

function readQuestionsFromDom(overlay, originals) {
    return [...overlay.querySelectorAll('[data-review-card]')].map((card, index) => {
        const original = originals[Number(card.dataset.originalIndex)] || {};
        const options = [...card.querySelectorAll('[data-field="option"]')].map((input) => input.value);
        const checked = card.querySelector('[data-field="correct"]:checked');
        const listen = card.querySelector('[data-field="listen"]');
        const broken = card.querySelector('[data-field="broken"]');
        return {
            ...original,
            id: `q${index + 1}`,
            question: card.querySelector('[data-field="question"]').value,
            options,
            correctIndex: checked ? Number(checked.value) : 0,
            explanation: card.querySelector('[data-field="explanation"]').value,
            ...(listen ? { listen: listen.value } : {}),
            ...(broken ? { broken: broken.value } : {})
        };
    });
}

function closeOverlay() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) return;
    overlay.classList.add('is-closing');
    import('../../features/tts.js').then(({ stopSpeech }) => stopSpeech()).catch(quietly('ui/modals/quizReview.js'));
    document.removeEventListener('keydown', overlay._escHandler);
    window.setTimeout(() => overlay.remove(), 220);
}

/**
 * Open the review editor for this week's quiz.
 * @param {string} classId
 * @param {{ onSaved?: (result: { status: string, questionCount: number }) => void, quiz?: object }} [opts]
 *   `quiz` skips the fetch when the caller already has this week's quiz document.
 */
export async function openQuizReviewEditor(classId, { onSaved, quiz: preloadedQuiz = null } = {}) {
    if (!classId) return;
    const { getQuizForClass, saveReviewedQuestions } = await import('../../db/actions/quizOfTheWeek.js');
    const quiz = preloadedQuiz || await getQuizForClass(classId);
    if (!quiz?.questions?.length) {
        showToast('Generate this week\'s quiz first.', 'info');
        return;
    }
    if (quiz.status === 'completed' || quiz.status === 'active') {
        showToast('This quiz has already been played, so its questions are locked.', 'info');
        return;
    }

    document.getElementById(OVERLAY_ID)?.remove();
    const classData = (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    const band = getAgeCategoryForLeague(classData?.questLevel);
    const inReview = quiz.status === 'review';
    const originals = quiz.questions.map((question) => ({ ...question }));

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'qr-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'qow-review-title');
    const about = (quiz.curriculum?.categories || []).join(', ') || quiz.curriculum?.note || '';
    overlay.innerHTML = `
        <div class="qr-panel">
            <header class="qr-head">
                <span class="qr-head__bulbs" aria-hidden="true"></span>
                <div>
                    <p class="qr-head__class">${escapeHtml(`${classData?.logo || ''} ${classData?.name || ''}`.trim())}</p>
                    <h2 id="qow-review-title" tabindex="-1">${inReview ? 'Check this week’s quiz' : 'This week’s questions'}</h2>
                    <p class="qr-head__about">${about ? `About: <strong>${escapeHtml(about)}</strong>` : 'Read each question as the class will see it.'}</p>
                </div>
                <button type="button" class="gcq-close gcq-close--dark" data-review-close aria-label="Close without saving" title="Close without saving"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>
            <ol class="qr-rail" data-review-rail aria-label="Questions">${originals.map(railItemHtml).join('')}</ol>
            <div class="qr-desk" data-review-list>
                ${originals.map((question, index) => questionCardHtml(question, index, band)).join('')}
            </div>
            <footer class="qr-foot">
                <button type="button" class="qr-delete" data-review-delete><i class="fas fa-trash-can" aria-hidden="true"></i><span>Remove this question</span></button>
                <p class="qr-error hidden" data-review-error role="alert"></p>
                <p class="qr-count" data-review-count aria-live="polite"></p>
                <button type="button" class="gcq-btn gcq-btn--quiet" data-review-save>${inReview ? 'Save for later' : 'Save changes'}</button>
                <button type="button" class="gcq-btn gcq-btn--gold" data-review-next><span>Next question</span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>
                ${inReview ? '<button type="button" class="gcq-btn gcq-btn--go" data-review-approve><i class="fas fa-circle-check" aria-hidden="true"></i><span>Approve the quiz</span></button>' : ''}
            </footer>
        </div>`;
    document.body.appendChild(overlay);

    const list = overlay.querySelector('[data-review-list]');
    const rail = overlay.querySelector('[data-review-rail]');
    const countEl = overlay.querySelector('[data-review-count]');
    const errorEl = overlay.querySelector('[data-review-error]');
    const nextBtn = overlay.querySelector('[data-review-next]');
    const cards = () => [...list.querySelectorAll('[data-review-card]')];
    const cue = (card) => rail.querySelector(`[data-review-go="${card.dataset.originalIndex}"]`);
    let current = null;

    const grow = (area) => { area.style.height = 'auto'; area.style.height = `${area.scrollHeight + 2}px`; };
    const refresh = () => {
        const all = cards();
        all.forEach((card, i) => { cue(card).querySelector('.qr-cue__num').textContent = String(i + 1); });
        const at = all.indexOf(current), unread = all.filter((card) => !card.dataset.seen).length;
        countEl.textContent = `Question ${at + 1} of ${all.length}`;
        // One clear next step: read on while something is unread, then approve.
        nextBtn.hidden = !unread && inReview;
        nextBtn.disabled = all.length < 2;
        overlay.querySelector('.qr-panel').classList.toggle('is-read', !unread);
        const approveBtn = overlay.querySelector('[data-review-approve]');
        approveBtn?.classList.toggle('gcq-btn--quiet', unread > 0);
        approveBtn?.classList.toggle('gcq-btn--go', !unread);
    };
    const show = (card, direction = 1) => {
        if (!card) return;
        cards().forEach((other) => { other.hidden = other !== card; });
        rail.querySelectorAll('[aria-current]').forEach((item) => item.removeAttribute('aria-current'));
        current = card;
        card.dataset.seen = '1';
        const item = cue(card);
        item.setAttribute('aria-current', 'true');
        item.classList.add('is-seen');
        item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        list.scrollTop = 0;
        card.querySelectorAll('textarea').forEach(grow);
        if (!reduced()) card.animate([{ opacity: 0, transform: `translateX(${direction * 40}px) rotate(${direction * 0.6}deg)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        stopVoice();
        refresh();
    };
    const stopVoice = () => import('../../features/tts.js').then(({ stopSpeech }) => stopSpeech()).catch(quietly('ui/modals/quizReview.js'));
    const fail = (message) => { errorEl.textContent = message; errorEl.classList.remove('hidden'); };

    rail.addEventListener('click', (event) => {
        const item = event.target.closest('[data-review-go]');
        const card = item && list.querySelector(`[data-original-index="${item.dataset.reviewGo}"]`);
        if (card && card !== current) show(card, cards().indexOf(card) > cards().indexOf(current) ? 1 : -1);
    });
    nextBtn.addEventListener('click', () => {
        const all = cards(), at = all.indexOf(current);
        const ahead = [...all.slice(at + 1), ...all.slice(0, at)];
        show(ahead.find((card) => !card.dataset.seen) || ahead[0]);
    });
    list.addEventListener('change', (event) => {
        if (!event.target.matches('[data-field="correct"]')) return;
        event.target.closest('[data-review-card]').querySelectorAll('.qr-option').forEach((row) => row.classList.toggle('is-correct', row.contains(event.target)));
    });
    list.addEventListener('input', (event) => {
        if (event.target.matches('textarea')) grow(event.target);
        if (event.target.matches('[data-field="question"]')) cue(current).querySelector('.qr-cue__text').textContent = event.target.value;
    });
    list.addEventListener('click', (event) => {
        const hear = event.target.closest('[data-review-hear]');
        if (!hear) return;
        const words = hear.closest('[data-review-card]').querySelector('[data-field="listen"]').value;
        const rest = () => hear.classList.remove('is-speaking');
        hear.classList.add('is-speaking');
        import('../../features/tts.js').then(({ speakText }) => speakText(words, { rate: quizSpeechRate(band), voice: hear.dataset.voice || '', boost: true, onEnd: rest, onError: rest })).catch(rest);
    });
    overlay.querySelector('[data-review-delete]').addEventListener('click', () => {
        const all = cards();
        if (all.length <= QUIZ_MIN_QUESTIONS) { fail(`A quiz needs at least ${QUIZ_MIN_QUESTIONS} questions.`); return; }
        errorEl.classList.add('hidden');
        const at = all.indexOf(current);
        cue(current).closest('li').remove();
        current.remove();
        show(cards()[Math.min(at, all.length - 2)]);
    });

    overlay.querySelectorAll('[data-review-close]').forEach((btn) => btn.addEventListener('click', closeOverlay));
    overlay._escHandler = (event) => {
        if (event.key === 'Escape') closeOverlay();
    };
    document.addEventListener('keydown', overlay._escHandler);

    const save = async (approve) => {
        const buttons = overlay.querySelectorAll('[data-review-save], [data-review-approve]');
        buttons.forEach((btn) => { btn.disabled = true; });
        overlay.querySelector(approve ? '[data-review-approve]' : '[data-review-save]').setAttribute('aria-busy', 'true');
        errorEl.classList.add('hidden');
        try {
            const result = await saveReviewedQuestions(classId, readQuestionsFromDom(overlay, originals), { approve });
            showToast(approve ? 'Quiz approved: it is ready to play on the first lesson day. ✨' : 'Questions saved.', 'success');
            closeOverlay();
            onSaved?.(result);
        } catch (error) {
            fail(error?.message || 'Could not save the questions.');
        } finally {
            buttons.forEach((btn) => { btn.disabled = false; btn.removeAttribute('aria-busy'); });
        }
    };
    overlay.querySelector('[data-review-save]')?.addEventListener('click', () => save(false));
    overlay.querySelector('[data-review-approve]')?.addEventListener('click', () => save(true));

    show(cards()[0]);
    overlay.querySelector('#qow-review-title').focus({ preventScroll: true });
}
