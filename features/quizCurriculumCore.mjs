/**
 * Quiz of the Week: the saved plan (words, grammar, note) and the prompt made from it; quiz weeks.
 * What the plan is about comes from features/quizPlan.mjs. Quizzes made before 2027 may carry book
 * units or pages in their plan: they are still read, never made. Pure; no DOM or Firestore.
 * Covered by tests/quiz-curriculum-core.test.mjs.
 */
import { cleanCampfireText } from './heroCampfireCore.mjs';
import { buildKindsPromptBody, mixTotal } from './quizKindsCore.mjs';

export const QUIZ_WORD_CAP = 16;
export const QUIZ_EXAMPLE_CAP = 4;

/** Questions in a fresh quiz: proportional to class size, 5–15 (7 when the roster is unknown). */
export function expectedQuestionCount(enrolledCount) {
    if (!enrolledCount || enrolledCount <= 0) return 7;
    return Math.min(15, Math.max(5, Math.ceil(enrolledCount * 0.75)));
}

const STOP_WORDS = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'at', 'is', 'are', 'it', 'this', 'that', 'page', 'unit', 'lesson', 'exercise', 'ex', 'homework', 'read', 'write', 'learn', 'study', 'do']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_WEEK = /^(\d{4})-W(\d{2})$/;

function formatLocal(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseIsoDate(isoDate) {
    const match = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function addDays(isoDate, days) {
    const date = parseIsoDate(isoDate);
    if (!date) return '';
    date.setDate(date.getDate() + Number(days || 0));
    return formatLocal(date);
}

/** ISO week key matching features/guildScoring.js#getISOWeekKey. */
export function isoWeekKey(isoDate) {
    const date = parseIsoDate(isoDate);
    if (!date) return '';
    const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function mondayFromIsoWeekKey(weekKey) {
    const match = String(weekKey || '').match(ISO_WEEK);
    if (!match) return '';
    const year = Number(match[1]);
    const week = Number(match[2]);
    const jan4 = new Date(year, 0, 4);
    const jan4Day = jan4.getDay() || 7;
    return formatLocal(new Date(year, 0, 4 - (jan4Day - 1) + (week - 1) * 7));
}

/**
 * Monday of the quiz's target ISO week. Mon–Fri → this week's Monday;
 * Sat–Sun → next week's Monday (weekend prep for the coming first lesson).
 */
export function targetWeekMonday(isoDate) {
    const date = parseIsoDate(isoDate);
    if (!date) return '';
    const day = date.getDay();
    if (day === 0) date.setDate(date.getDate() + 1);
    else if (day === 6) date.setDate(date.getDate() + 2);
    else date.setDate(date.getDate() - (day - 1));
    return formatLocal(date);
}

function cleanWord(raw) {
    const word = cleanCampfireText(String(raw ?? ''), 40).replace(/^[\s"'“”‘’(]+|[\s"'“”‘’).,;:!?]+$/g, '');
    const key = word.toLowerCase();
    const parts = word.split(/\s+/);
    if (!word || word.length < 2 || word.length > 28 || /\d/.test(word) || STOP_WORDS.has(key)) return '';
    if (parts.length > 3) return '';
    return word;
}

export function curateQuizWords(sources = [], cap = QUIZ_WORD_CAP) {
    const seen = new Set();
    const out = [];
    for (const list of sources) {
        for (const raw of (Array.isArray(list) ? list : [])) {
            const word = cleanWord(raw);
            if (!word) continue;
            const key = word.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            out.push(word);
            if (out.length >= cap) return out;
        }
    }
    return out;
}

function uniqueStrings(list) {
    const seen = new Set();
    const out = [];
    for (const raw of list) {
        const text = cleanCampfireText(raw, 120);
        if (!text) continue;
        const key = text.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(text);
    }
    return out;
}

export function hasUsableLessonFocus(focus) {
    return Boolean(focus && ((Array.isArray(focus.words) && focus.words.length) || (Array.isArray(focus.grammarPoints) && focus.grammarPoints.length)));
}

export function sanitizeLessonFocus(raw = {}) {
    const words = curateQuizWords([Array.isArray(raw.words) ? raw.words : []], QUIZ_WORD_CAP);
    const units = (Array.isArray(raw.units) ? raw.units : []).slice(0, 6).map((unit) => ({
        bookId: cleanCampfireText(unit?.bookId, 80),
        unit: Number(unit?.unit) || null,
        title: cleanCampfireText(unit?.title, 120),
        theme: cleanCampfireText(unit?.theme, 120),
        grammar: cleanCampfireText(unit?.grammar, 120),
        bigQuestion: cleanCampfireText(unit?.bigQuestion, 120),
        bookTitle: cleanCampfireText(unit?.bookTitle, 80),
        kind: cleanCampfireText(unit?.kind, 40)
    })).filter((unit) => unit.bookId);
    const grammarPoints = uniqueStrings(raw.grammarPoints || []).slice(0, 12);
    const examples = (Array.isArray(raw.examples) ? raw.examples : []).slice(0, QUIZ_EXAMPLE_CAP)
        .map((item) => ({
            word: cleanCampfireText(item?.word, 40),
            example: cleanCampfireText(item?.example, 120)
        }))
        .filter((item) => item.word && item.example && words.some((word) => word.toLowerCase() === item.word.toLowerCase()));
    const windowMeta = raw.window && typeof raw.window === 'object' ? {
        from: ISO_DATE.test(raw.window.from || '') ? raw.window.from : '',
        to: ISO_DATE.test(raw.window.to || '') ? raw.window.to : '',
        sinceWeekKey: String(raw.window.sinceWeekKey || '').slice(0, 12),
        lessonCount: Number(raw.window.lessonCount) || 0
    } : { from: '', to: '', sinceWeekKey: '', lessonCount: 0 };
    const source = ['manual', 'book-pages', 'topics'].includes(raw.source) ? raw.source : 'book-atlas';
    const note = cleanCampfireText(raw.note, 240);
    // Book pages an older plan was made from, with a readable label.
    const picks = (Array.isArray(raw.picks) ? raw.picks : []).slice(0, 3).map((pick) => ({
        bookId: cleanCampfireText(pick?.bookId, 80),
        component: cleanCampfireText(pick?.component, 40) || 'sb',
        unit: Number(pick?.unit) || null,
        pageText: cleanCampfireText(pick?.pageText, 40),
        label: cleanCampfireText(pick?.label, 160)
    })).filter((pick) => pick.bookId);
    const payload = {
        source,
        window: windowMeta,
        units,
        words,
        grammarPoints,
        examples,
        type: ['grammar', 'vocabulary', 'mix'].includes(raw.type) ? raw.type : 'mix',
        categories: uniqueStrings(raw.categories || []).slice(0, 8),
        keywords: words.join(', '),
        note
    };
    if (source === 'book-pages') payload.picks = picks;
    if (source === 'topics') {
        payload.topics = (Array.isArray(raw.topics) ? raw.topics : []).slice(0, 12)
            .map((t) => ({ id: cleanCampfireText(t?.id, 40), label: cleanCampfireText(t?.label, 60) })).filter((t) => t.id);
        payload.grammarIds = uniqueStrings(raw.grammarIds || []).slice(0, 12);
        payload.met = curateQuizWords([raw.met], QUIZ_WORD_CAP);
        payload.own = curateQuizWords([raw.own], QUIZ_WORD_CAP);
    }
    return payload;
}

export function formatQuizFocusForPrompt(focus = {}) {
    const words = Array.isArray(focus.words) ? focus.words.filter(Boolean) : [];
    const grammar = Array.isArray(focus.grammarPoints) ? focus.grammarPoints.filter(Boolean) : [];
    const themes = uniqueStrings((Array.isArray(focus.units) ? focus.units : [])
        .map((unit) => unit.bigQuestion || unit.theme || unit.title));
    const examples = (Array.isArray(focus.examples) ? focus.examples : []).slice(0, QUIZ_EXAMPLE_CAP);
    const note = cleanCampfireText(focus.note, 240);
    const picks = (Array.isArray(focus.picks) ? focus.picks : []).map((pick) => cleanCampfireText(pick?.label, 160)).filter(Boolean);
    const lines = [];
    if (picks.length) lines.push(`Book pages the class worked on: ${picks.join('; ')}.`);
    const topics = (Array.isArray(focus.topics) ? focus.topics : []).map((t) => cleanCampfireText(t?.label, 60)).filter(Boolean);
    if (topics.length) lines.push(`Topics: ${topics.join('; ')}.`);
    if (themes.length) lines.push(`Lesson theme: ${themes.join('; ')}.`);
    if (grammar.length) lines.push(`Grammar: ${grammar.join('; ')}.`);
    if (words.length) lines.push(`Words to ask about (USE THESE, do not add others): ${words.join(', ')}.`);
    if (examples.length) {
        lines.push(`Classroom examples: ${examples.map((item) => `${item.word}: ${item.example}`).join(' / ')}.`);
    }
    if (note) lines.push(`Teacher note: ${note}.`);
    return lines.join('\n');
}

/**
 * Grammar Forge anchors for the prompt (features/grammarForge: forgeAnchors): the rule in a line,
 * model sentences to match in level, and the slips Greek-speaking children make, as wrong options.
 */
export function formatGrammarAnchors(anchors) {
    if (!anchors) return '';
    const list = (key, n) => (Array.isArray(anchors[key]) ? anchors[key] : []).map((t) => cleanCampfireText(t, 200)).filter(Boolean).slice(0, n);
    const rules = list('rules', 3);
    const examples = list('examples', 6);
    const slips = list('slips', 6);
    const lines = [];
    if (rules.length) lines.push(`Grammar rules as the class learns them: ${rules.join(' / ')}`);
    if (examples.length) lines.push(`Model sentences at the right level: ${examples.join(' ')}`);
    if (slips.length) lines.push(`Typical mistakes of Greek-speaking learners (good wrong options, never right answers): ${slips.join('; ')}.`);
    return lines.join('\n');
}

/**
 * The user prompt for one AI request. `mix` says how many of each question kind to write
 * (see features/quizKindsCore.mjs); without it the request is all classic choice questions.
 */
export function buildQuizGenerationUserPrompt({ curriculum = {}, ageDesc = 'primary learners', questionCount = 7, band = 'mid', mix = null, avoid = [], anchors = null, share = '' } = {}) {
    const subject = curriculum.type === 'grammar' ? 'English grammar'
        : curriculum.type === 'vocabulary' ? 'English vocabulary'
            : 'English (grammar and vocabulary mixed)';
    const focus = curriculum.lessonFocus;
    const grounded = focus && ['topics', 'book-atlas', 'book-pages'].includes(focus.source) && (hasUsableLessonFocus(focus) || focus.note);
    // A described quiz: what the teacher wants covered leads; older plans kept it in `keywords`.
    const cover = cleanCampfireText(curriculum.cover ?? curriculum.keywords ?? '', 400);
    const note = curriculum.cover != null ? cleanCampfireText(curriculum.note, 240) : '';
    const focusBlock = grounded
        ? formatQuizFocusForPrompt({ ...focus, note: focus.note || '' })
        : [
            cover ? `The teacher wants this quiz to cover: "${cover}".` : '',
            (curriculum.categories || []).length ? `Topics: ${(curriculum.categories || []).join(', ')}.` : '',
            note ? `Teacher note: ${note}.` : ''
        ].filter(Boolean).join('\n');
    const anchorBlock = curriculum.type === 'vocabulary' ? '' : formatGrammarAnchors(anchors);
    const groundingRules = grounded
        ? `- Vocabulary questions test only the listed words. Never invent a vocabulary item that is not in that list.
- Grammar questions test the listed grammar, using the listed words in sentences and answers when you can.
- Do not drift into unrelated topics.`
        : '- Every question tests exactly what the teacher asked the quiz to cover (and the listed topics). Nothing else.';
    return buildKindsPromptBody({
        subject,
        focusBlock: [focusBlock, anchorBlock].filter(Boolean).join('\n'),
        groundingRules: share ? `${groundingRules}\n- ${share}` : groundingRules,
        ageDesc,
        band,
        mix: mix && mixTotal(mix) > 0 ? mix : { choice: Math.max(1, Number(questionCount) || 7) },
        avoid
    });
}
