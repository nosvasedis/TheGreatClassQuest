// /ui/modals/heroOracle.js
// The Oracle page of the Hero's Chronicle.
//
//   Reading    opens first, free and instant: what the notes say about this child, read on
//              this computer (features/chronicleReadingCore.mjs): threads to pick up, bright
//              spots, what was tried and whether it helped, background to handle with care,
//              notes against numbers, classmates and passions, and what the notes miss.
//   Counsels   Elite AI (Teaching Plan, Deep Reading, Hero's Goal, Parent Summary): each reads
//              the teacher's own notes plus that reading, and cites the notes it rests on.
//              Answers are kept in daily_cache/oracle_<teacher>_<student>_<counsel> with a
//              fingerprint of the records, so every computer opens the same page without a new
//              AI call; only "Write a fresh counsel" asks again.
//   Ask        a free question about the child, answered from the same brief.
//
// Markup: templates/modals/hero.js (#hero-chronicle-content-oracle) · styles: styles/hero_oracle.css

import '../../styles/desk.css';
import '../../styles/chronicle.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { db, doc, getDoc, setDoc } from '../../firebase.js';
import { dataPath } from '../../utils/tenant.mjs';
import { callGeminiApi } from '../../api.js';
import { getQuestLeagueDefinition } from '../../constants.js';
import { getClassAssessmentUsage, getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { TRIAL_TYPE_GUIDE, normalizeTrialType } from '../../features/trialTypesCore.mjs';
import { buildFolio, oracleMarkdown } from '../../features/scholarFolioCore.mjs';
import { esc } from '../../features/scholarScrollCore.mjs';
import { noteTheme } from '../../features/classGreenhouseNotes.mjs';
import { buildChronicleReading, oracleBrief, readingFingerprint, readOracleNote, themeMeta, TREND_LABEL } from '../../features/chronicleReadingCore.mjs';
import { ORACLE_COUNSELS, ORACLE_PARENT_PROMPT, ORACLE_SYSTEM_PROMPT, getCounsel, questionTask } from '../../features/heroOracleCounsels.mjs';
import { canUseFeature } from '../../utils/subscription.js';
import { cachedClassRole, classBriefFor, classRoleFor, classSectionHtml } from './chronicleClassRibbon.js';
import { requireEliteAI } from '../../utils/upgradePrompt.js';
import { publishParentSummary as publishParentSummaryToRuntime } from '../../utils/adminRuntime.js';
import { showToast } from '../effects.js';
import { growIcon, growMark } from '../growIcons.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import '../../styles/hero_oracle.css';

const OUTPUT_ID = 'hero-chronicle-ai-output';
const PROMPT_VERSION = 'oracle-v3';
const VIRTUE_IDS = ['teamwork', 'creativity', 'respect', 'focus'];
const OUTCOME = {
    helping: { label: 'Seems to help', tone: 'good' },
    'not-yet': { label: 'Not yet', tone: 'worry' },
    unclear: { label: 'Mixed so far', tone: 'mixed' },
    'no-word-yet': { label: 'No later note', tone: 'quiet' }
};
const CROSS = {
    agree: { icon: 'check', label: 'Notes and numbers agree' },
    disagree: { icon: 'scale', label: 'Notes and numbers disagree' },
    unseen: { icon: 'eye', label: 'In the numbers, not in the notes' },
    quiet: { icon: 'clock', label: 'No note for a while' }
};
const COUNSEL_ICON = { teacher: 'board', analysis: 'glass', goal: 'target', parent: 'envelope' };

const view = {
    studentId: null,
    model: null,       // { student, first, reading, fingerprint, league, ageGroup, heroClass, oaths }
    showing: 'reading',
    busy: false,
    answers: new Map() // studentId → [{ question, text }]
};

const $ = (id) => document.getElementById(id);
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'This hero';

function findClass(classId) {
    return (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || null;
}

const timeOf = (value) => {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate().getTime();
    if (value instanceof Date) return value.getTime();
    if (Number.isFinite(value?.seconds)) return value.seconds * 1000;
    return null;
};

// ------------------------------------------------------------------ the records

/** Papers, stars and attendance for one child, in the shape the reading expects. */
function collectNumbers(student, classmates) {
    const numbers = { trials: null, stars: null, absences30: 0, missedPapers: 0 };
    const monthAgo = Date.now() - 30 * 86400000;
    try {
        const classData = findClass(student.classId);
        const usage = getClassAssessmentUsage(classData);
        const entries = [];
        (state.get('allWrittenScores') || []).forEach((s) => {
            if (s.classId !== student.classId || (s.type !== 'test' && s.type !== 'dictation')) return;
            const date = utils.parseFlexibleDate(s.date);
            const pct = getNormalizedPercentForScore(s, classData);
            if (!date || !Number.isFinite(pct)) return;
            entries.push({ id: s.id, studentId: s.studentId, type: normalizeTrialType(s.type), title: String(s.title || '').trim(), date: s.date, time: date.getTime(), pct });
        });
        const absenceDates = (state.get('allAttendanceRecords') || [])
            .filter((r) => r.studentId === student.id && r.classId === student.classId)
            .map((r) => r.date)
            .filter((d) => (utils.parseFlexibleDate(d)?.getTime() || 0) >= monthAgo);
        const folio = buildFolio({
            studentId: student.id,
            firstName: firstName(student.name),
            classStudentIds: classmates.map((s) => s.id).concat(student.id),
            entries,
            usage,
            joinedAt: timeOf(student.createdAt),
            absenceDates
        });
        numbers.absences30 = folio.absences.length;
        numbers.missedPapers = folio.missed.length;
        if (folio.counts.all) {
            numbers.trials = {
                count: folio.counts.all,
                avg: folio.avg.overall, classAvg: folio.classAvg.overall,
                testAvg: folio.avg.test, classTestAvg: folio.classAvg.test,
                dictAvg: folio.avg.dictation, classDictAvg: folio.classAvg.dictation,
                momentum: folio.momentum,
                recent: folio.trials.slice(-4).map((t) => `${t.name} ${Math.round(t.pct)}%${Number.isFinite(t.classAvg) ? ` (class ${Math.round(t.classAvg)}%)` : ''}`)
            };
        }
    } catch (error) {
        console.warn('Oracle: papers could not be read', error);
    }
    const logs = (state.get('allAwardLogs') || []).filter((l) => l.studentId === student.id);
    if (logs.length) {
        const byVirtue = Object.fromEntries(VIRTUE_IDS.map((v) => [v, 0]));
        let total = 0;
        let recent30 = 0;
        logs.forEach((l) => {
            const stars = Number(l.stars) || 0;
            if (stars <= 0) return;
            total += stars;
            if (VIRTUE_IDS.includes(l.reason)) byVirtue[l.reason] += stars;
            if ((utils.parseFlexibleDate(l.date)?.getTime() || 0) >= monthAgo) recent30 += stars;
        });
        const recentNotes = logs
            .filter((l) => String(l.note || '').trim() && VIRTUE_IDS.includes(l.reason))
            .sort((a, b) => (utils.parseFlexibleDate(b.date)?.getTime() || 0) - (utils.parseFlexibleDate(a.date)?.getTime() || 0))
            .slice(0, 5)
            .map((l) => `${l.reason}: ${String(l.note).trim().slice(0, 90)}`);
        numbers.stars = { total, recent30, byVirtue, recentNotes };
    }
    return numbers;
}

let oathsPromise = null;
async function oathsFor(studentId) {
    if (!canUseFeature('heroCampfire')) return [];
    try {
        let all = state.get('allEmberOaths');
        if (!Array.isArray(all) || !all.length) {
            oathsPromise = oathsPromise || import('../../db/actions/emberOaths.js').then((m) => m.loadEmberOaths());
            all = await oathsPromise;
        }
        return (all || []).filter((o) => o.studentId === studentId);
    } catch {
        return [];
    }
}

function buildModel(studentId, oaths = []) {
    const students = state.get('allStudents') || [];
    const student = students.find((s) => s.id === studentId);
    if (!student) return null;
    const classmates = students.filter((s) => s.classId === student.classId && s.id !== studentId);
    const notes = (state.get('allHeroChronicleNotes') || []).filter((n) => n.studentId === studentId);
    const first = firstName(student.name);
    const numbers = collectNumbers(student, classmates);
    const reading = buildChronicleReading({ notes, firstName: first, classmates, numbers });
    const classData = findClass(student.classId);
    const league = classData?.questLevel || '';
    const oathKey = oaths.map((o) => `${o.id}:${o.status}`).join(',');
    return {
        student,
        first,
        reading,
        oaths,
        league,
        ageGroup: getQuestLeagueDefinition(league)?.ageGroup || '',
        heroClass: student.heroClass || '',
        fingerprint: readingFingerprint(reading, `${PROMPT_VERSION}|${oathKey}`)
    };
}

// ------------------------------------------------------------------ the story line above the notes

/** The child's story in up to three short sentences: what needs help, what goes well, what they love. */
function storyLine(reading) {
    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const bright = reading.brightSpots[0];
    const n = esc(reading.firstName);
    return [
        open[0] ? `To help ${n} with: <b>${esc(open[0].label.toLowerCase())}</b>${open[0].count > 1 ? ` (${open[0].count} notes)` : ''}.` : '',
        bright ? (bright.trend === 'easing' ? `Getting better: <b>${esc(bright.label.toLowerCase())}</b>.` : `A strength: <b>${esc(bright.label.toLowerCase())}</b>.`) : '',
        reading.passions[0] ? `Loves <b>${esc(reading.passions[0].label.toLowerCase())}</b>.` : ''
    ].filter(Boolean).join(' ') || `${reading.noteCount === 1 ? 'One note' : `${reading.noteCount} notes`} so far. Name a skill or a habit and ${n}'s story gets clearer.`;
}

/** The top of the Notes page. No AI, no fetching. */
export function storyHtml(studentId) {
    const { reading } = buildModel(studentId) || {};
    if (!reading?.noteCount) return '';
    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const action = open[0] && noteTheme(open[0].id)?.action;
    const move = typeof action === 'function' ? action(reading.firstName) : '';
    return `<p class="hc-story__say">${storyLine(reading)}</p>
        ${move ? `<p class="hc-story__next">${growIcon('bulb')}<span>${esc(move)}</span></p>` : ''}
        <button type="button" class="hc-story__more" data-story-more>Read the whole story${growMark('go')}</button>`;
}

// ------------------------------------------------------------------ the reading page

const pill = (trend) => `<span class="hco-pill hco-pill--${trend}">${esc(TREND_LABEL[trend] || trend)}</span>`;
const cite = (reading, ref) => {
    const note = reading.notes.find((n) => n.ref === ref);
    if (!note) return '';
    const when = note.time ? new Date(note.time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
    return `<button type="button" class="hco-cite" data-note-id="${esc(note.id || '')}" title="${esc(`${when} · ${note.text.slice(0, 160)}`)}">${esc(ref)}</button>`;
};
const quote = (reading, mention) => `<blockquote class="hco-quote">“${esc(mention.quote)}” ${cite(reading, mention.ref)}</blockquote>`;

const dayOf = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function threadHtml(reading, t, tone) {
    const latest = t.mentions[t.mentions.length - 1];
    const meta = noteTheme(t.id);
    const move = tone === 'worry' && typeof meta?.action === 'function' ? meta.action(reading.firstName) : '';
    const older = t.count > 1 && t.mentions[0].ref !== latest.ref;
    return `
        <li class="hco-thread hco-thread--${tone}">
            ${growIcon(t.icon)}
            <div>
                <p class="hco-thread__head"><b>${esc(t.label)}</b>${pill(t.trend)}</p>
                ${quote(reading, latest)}
                ${older ? `<p class="hco-thread__first">First on ${esc(dayOf(t.firstTime))}: “${esc(t.mentions[0].quote)}” ${cite(reading, t.mentions[0].ref)}</p>` : ''}
                ${move ? `<p class="hco-thread__move">${growIcon('bulb')}<span>${esc(move)}</span></p>` : ''}
            </div>
        </li>`;
}

const section = (id, title, icon, body) => `<section class="hco-sec hco-sec--${id}"><h4 class="hco-h">${growIcon(icon)}<span>${title}</span></h4>${body}</section>`;
/** A part that waits folded, with how much is inside. */
const fold = (id, title, icon, count, body) => `<details class="hco-fold" data-fold="${id}"><summary>${growIcon(icon)}<span>${title}</span>${count ? `<small>${count}</small>` : ''}${growMark('down')}</summary><div>${body}</div></details>`;

function readingHtml(model) {
    const { reading } = model;
    const n = esc(reading.firstName);
    const tones = [['good', 'encouraging'], ['mixed', 'mixed'], ['worry', 'worried'], ['neutral', 'plain']].filter(([k]) => reading.tone[k]);
    const last = reading.daysSinceNote == null ? '' : reading.daysSinceNote === 0 ? 'last one today' : reading.daysSinceNote === 1 ? 'last one yesterday' : `last one ${reading.daysSinceNote} days ago`;
    const lede = `
        <header class="hco-lede">${growIcon('orb')}<div>
            <p class="hco-headline">${reading.noteCount ? storyLine(reading) : esc(reading.headline)}</p>
            ${reading.writtenCount && tones.length ? `<div class="hco-tone"><span class="hco-tone__bar" role="img" aria-label="${tones.map(([k, l]) => `${reading.tone[k]} ${l}`).join(', ')}">${tones.map(([k]) => `<i class="is-${k}" style="flex-grow:${reading.tone[k]}"></i>`).join('')}</span><span>${tones.map(([k, l]) => `${reading.tone[k]} ${l}`).join(', ')} ${reading.writtenCount === 1 ? 'note' : 'notes'}${last ? ` · ${last}` : ''}</span></div>` : ''}
        </div></header>`;
    const nudge = reading.balance === 'only-worries' ? `So far the notes hold only worries. Write one thing ${n} did well this week: plans are built on strengths.`
        : reading.balance === 'only-praise' ? `So far the notes hold only praise. If something is hard for ${n}, one line about it helps to plan the next step.` : '';

    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const main = [
        open.length ? section('open', 'What needs you', 'water', `<ul class="hco-threads">${open.slice(0, 2).map((t) => threadHtml(reading, t, 'worry')).join('')}</ul>${open.length > 2 ? fold('open', 'More to follow up', 'clipboard', open.length - 2, `<ul class="hco-threads">${open.slice(2, 6).map((t) => threadHtml(reading, t, 'worry')).join('')}</ul>`) : ''}`) : '',
        reading.brightSpots.length ? section('bright', 'What is going well', 'sun', `<ul class="hco-threads">${reading.brightSpots.slice(0, 3).map((t) => threadHtml(reading, t, 'good')).join('')}</ul>`) : '',
        nudge ? `<p class="hco-nudge">${growIcon('scale')}<span>${nudge}</span></p>` : ''
    ].join('');

    const folds = [];
    if (reading.background.length) folds.push(fold('care', 'Handle with care', 'heart', reading.background.length, `<p class="hco-hint">Background you wrote for yourself. The Parent Summary never mentions it.</p><ul class="hco-threads">${reading.background.map((t) => threadHtml(reading, t, 'care')).join('')}</ul>`));
    if (reading.tried.length) folds.push(fold('tried', 'What you have tried', 'repeat', reading.tried.length, `<ul class="hco-tried">${reading.tried.slice(-5).reverse().map((t) => {
        const o = OUTCOME[t.outcome];
        return `<li><p>“${esc(t.text)}” ${cite(reading, t.ref)}</p><p><span class="hco-pill hco-pill--${o.tone}">${o.label}</span>${t.followedBy.slice(-3).map((r) => cite(reading, r)).join(' ')}</p></li>`;
    }).join('')}</ul>`));
    if (reading.cross.length) folds.push(fold('cross', 'Notes beside the numbers', 'up', reading.cross.length, `<ul class="hco-cross">${reading.cross.map((x) => `<li title="${esc(CROSS[x.kind]?.label || '')}">${x.kind === 'agree' ? growIcon('people') : growIcon(CROSS[x.kind]?.icon || 'eye')}<span>${esc(x.text)}</span></li>`).join('')}</ul>`));
    if (reading.people.length || reading.passions.length) {
        const people = reading.people.slice(0, 5).map((p) => {
            const kind = p.friction > p.warm ? 'worry' : p.warm ? 'good' : 'plain';
            return `<span class="hco-chip hco-chip--${kind}">${growIcon(kind === 'worry' ? 'apart' : 'people')}${esc(p.first)} <small>${kind === 'worry' ? 'friction' : kind === 'good' ? 'good together' : 'named together'}</small></span>`;
        }).join('');
        const passions = reading.passions.map((p) => `<span class="hco-chip" title="${esc((p.words || []).slice(0, 6).join(', '))}">${classLogoHtml(p.icon || '')}${esc(p.label)}</span>`).join('');
        folds.push(fold('loves', 'Classmates and passions', 'heart', reading.people.length + reading.passions.length, `<div class="hco-chips">${people}${passions}</div>${passions ? '<p class="hco-hint">Use a passion in an example sentence, a reading text or a speaking task.</p>' : ''}`));
    }
    if (reading.keptOaths.length) folds.push(fold('oaths', 'Promises kept', 'fire', reading.keptOaths.length, `<ul class="hco-oaths">${reading.keptOaths.slice(-3).reverse().map((o) => `<li>${esc(o.text.replace(/^Kept (?:a promise|[^:]+): /, ''))}</li>`).join('')}</ul>`));
    if (reading.gaps.length) folds.push(fold('gaps', 'Not in your notes yet', 'quill', reading.gaps.length, `<p class="hco-hint">Press one to write about it.</p><div class="hco-gaps">${reading.gaps.map((g) => `<button type="button" class="hco-gap" data-gap-ask="${esc(g.ask)}"><b>${esc(g.label)}</b><span>${esc(g.ask)}</span></button>`).join('')}</div>`));
    if (reading.themes.length > 2) folds.push(fold('themes', 'Everything your notes mention', 'layers', reading.themes.length, `<div class="hco-chips">${reading.themes.map((t) => `<span class="hco-chip hco-chip--${t.kind === 'context' ? 'care' : t.lastTone === 'worry' ? 'worry' : 'good'}" title="${esc(TREND_LABEL[t.trend] || '')}">${growIcon(t.icon)}${esc(t.label)} <small>${t.count}</small></span>`).join('')}</div>`));

    const answers = view.answers.get(model.student.id) || [];
    return `<div class="hco-reading">
        ${lede}
        ${answers.length ? `<div class="hco-asked-list">${answers.map((a) => answerBlock(model, a.question, a.text)).join('')}</div>` : ''}
        <div class="hco-cols">
            <div class="hco-col">${main || `<p class="hco-nudge">${growIcon('quill')}<span>Name a skill or a habit in your notes (spelling, speaking, homework) and it is followed here.</span></p>`}</div>
            <div class="hco-col"><div class="hco-class-slot" data-class-slot>${classSectionHtml(cachedClassRole(model.student.id))}</div></div>
        </div>
        ${folds.length ? `<div class="hco-folds">${folds.join('')}</div>` : ''}
        <p class="hco-hint hco-foot">Read on this computer from your notes, papers and stars. No AI was used for this page.</p>
    </div>`;
}

function answerBlock(model, question, text) {
    return `<article class="hco-asked"><h4 class="hco-h">${growIcon('speech')}<span>${esc(question)}</span></h4><div class="hco-answer__text">${answerMarkup(model, text)}</div></article>`;
}

/** Markdown with every [N3] turned into a chip that opens the note it cites. */
function answerMarkup(model, text) {
    const html = oracleMarkdown(text);
    return html.replace(/\[((?:N\d+)(?:\s*[,;]\s*N\d+)*)\]/g, (_, refs) => refs.split(/\s*[,;]\s*/).map((ref) => cite(model.reading, ref) || esc(ref)).join(''));
}

export function renderOracleReading(studentId) {
    const out = $(OUTPUT_ID);
    if (!out) return;
    bindOracle();
    view.studentId = studentId;
    view.showing = 'reading';
    view.model = buildModel(studentId, view.model?.student?.id === studentId ? view.model.oaths : []);
    if (!view.model) return;
    out.dataset.view = 'reading';
    out.innerHTML = readingHtml(view.model);
    markChosen(null);
    if (!cachedClassRole(studentId)) {
        classRoleFor(studentId).then((role) => {
            const slot = out.querySelector('[data-class-slot]');
            if (!role || !slot || view.studentId !== studentId || out.dataset.view !== 'reading' || slot.childElementCount) return;
            slot.innerHTML = classSectionHtml(role);
            slot.classList.add('is-arriving');
        });
    }
    // Oaths arrive a moment later; they only change the fingerprint and the AI brief.
    oathsFor(studentId).then((oaths) => {
        if (view.studentId !== studentId || !oaths.length || view.model?.oaths?.length) return;
        view.model = buildModel(studentId, oaths);
    });
}

/** Called when the notes change: keeps an open reading page up to date. */
export function refreshOracleReading(studentId) {
    const out = $(OUTPUT_ID);
    if (!out || view.studentId !== studentId || out.dataset.view !== 'reading' || view.busy) return;
    const scroll = out.scrollTop;
    const unfolded = [...out.querySelectorAll('.hco-fold[open]')].map((d) => d.dataset.fold);
    renderOracleReading(studentId);
    unfolded.forEach((id) => { const d = out.querySelector(`.hco-fold[data-fold="${id}"]`); if (d) d.open = true; });
    out.scrollTop = scroll;
}

function markChosen(counselId) {
    document.querySelectorAll('#hero-chronicle-content-oracle .ai-insight-btn').forEach((btn) => {
        btn.classList.toggle('is-chosen', btn.dataset.type === counselId);
    });
}

// ------------------------------------------------------------------ counsels

function counselRef(studentId, counselId) {
    const teacher = state.get('currentUserId') || 'teacher';
    return doc(db, dataPath('daily_cache'), `oracle_${teacher}_${studentId}_${counselId}`);
}

function thinking(text) {
    const out = $(OUTPUT_ID);
    if (!out) return;
    out.dataset.view = 'thinking';
    out.innerHTML = `<div class="hc-oracle-empty is-thinking">${growIcon('orb')}<p>${esc(text)}</p></div>`;
}

function failed(text) {
    const out = $(OUTPUT_ID);
    if (!out) return;
    out.dataset.view = 'error';
    out.innerHTML = `
        <div class="hc-oracle-empty is-error">
            ${growIcon('rain')}
            <p>${esc(text)}</p>
            <button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-oracle-back>Back to the story</button>
        </div>`;
}

async function writeCounsel(model, counsel) {
    const brief = oracleBrief(model.reading, {
        audience: counsel.audience || 'teacher',
        league: model.league,
        ageGroup: model.ageGroup,
        heroClass: model.heroClass,
        oaths: model.oaths
    });
    // Teacher counsels also see the child's place in the class plan; the parent summary never does.
    const classLines = counsel.audience === 'parent' ? '' : await classBriefFor(model.student.id);
    const system = counsel.audience === 'parent' ? ORACLE_PARENT_PROMPT : `${ORACLE_SYSTEM_PROMPT}\n\n${TRIAL_TYPE_GUIDE}`;
    const content = String(await callGeminiApi(
        system,
        `Here is ${model.first}'s record.\n\n${brief}${classLines ? `\n\n${classLines}` : ''}\n\n---\n${counsel.task(model.first)}`,
        { maxTokens: counsel.maxTokens || 1000, timeoutMs: 60000 }
    ) || '').trim();
    if (!content) throw new Error('The Oracle returned an empty page.');
    return content;
}

/** Opens a counsel: the stored page when there is one, otherwise a new one (shared by every computer). */
async function getCounselPage(studentId, counselId, { fresh = false } = {}) {
    const counsel = getCounsel(counselId);
    const model = buildModel(studentId, await oathsFor(studentId));
    if (!counsel || !model) throw new Error('This hero could not be found.');
    view.model = model;
    const ref = counselRef(studentId, counselId);
    if (!fresh) {
        const snap = await getDoc(ref).catch(() => null);
        const data = snap?.exists?.() ? snap.data() : null;
        if (data?.content) return { content: data.content, createdAt: data.createdAt, noteCount: data.noteCount, stale: data.fingerprint !== model.fingerprint, counsel, model };
    }
    const content = await writeCounsel(model, counsel);
    const createdAt = Date.now();
    await setDoc(ref, {
        type: 'hero_oracle', studentId, counsel: counselId, content, fingerprint: model.fingerprint, createdAt,
        noteCount: model.reading.noteCount, teacherId: state.get('currentUserId') || ''
    }).catch((e) => console.warn('Oracle page could not be shared:', e?.message));
    return { content, createdAt, noteCount: model.reading.noteCount, stale: false, counsel, model };
}

function showCounselPage(page) {
    const out = $(OUTPUT_ID);
    if (!out) return;
    const { counsel, model } = page;
    const when = page.createdAt ? new Date(page.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
    out.dataset.view = 'answer';
    view.showing = counsel.id;
    out.innerHTML = `
        <article class="hco-answer">
            <header class="hco-answer__bar">
                <button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-oracle-back>${growMark('back')}The story</button>
                <p>${[when ? `Written ${esc(when)}` : '', page.noteCount ? `from ${page.noteCount} note${page.noteCount === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ')}</p>
            </header>
            <h3 class="hco-answer__title">${growIcon(COUNSEL_ICON[counsel.id])}<span>${esc(counsel.label)} for ${esc(model.first)}</span></h3>
            ${page.stale ? `
                <div class="hco-stale">
                    <p>New notes or results have come in since this page was written.</p>
                    <button type="button" class="dk-btn dk-btn--sm" data-oracle-fresh="${counsel.id}">Write it again</button>
                </div>` : ''}
            <div class="hco-answer__text">${answerMarkup(model, page.content)}</div>
            ${counsel.id === 'parent' ? `<p class="hco-answer__note">${growIcon('house')}<span>Not sent yet. “Publish to Parent Portal” sends it to the family.</span></p>` : ''}
        </article>`;
    out.scrollTop = 0;
}

/** Preview pages only: a finished counsel without asking anything. */
export function previewCounselPage(studentId, counselId, content, { stale = false } = {}) {
    const model = buildModel(studentId);
    view.studentId = studentId;
    markChosen(counselId);
    showCounselPage({ content, createdAt: Date.now(), noteCount: model.reading.noteCount, stale, counsel: getCounsel(counselId), model });
}

export async function askOracleCounsel(studentId, counselId, { fresh = false } = {}) {
    if (!requireEliteAI({ feature: 'The Oracle' })) return;
    if (view.busy) return;
    const counsel = getCounsel(counselId);
    if (!counsel) return;
    view.busy = true;
    markChosen(counselId);
    thinking(fresh ? `Writing a fresh ${counsel.label.toLowerCase()}…` : 'The Oracle is reading your notes…');
    $(OUTPUT_ID)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
        const page = await getCounselPage(studentId, counselId, { fresh });
        if (view.studentId === studentId) showCounselPage(page);
    } catch (error) {
        console.error('Oracle counsel error:', error);
        if (view.studentId === studentId) failed('The Oracle could not write this counsel right now. Try again in a little while.');
    } finally {
        view.busy = false;
    }
}

export async function askOracleQuestion(studentId, question) {
    const q = String(question || '').trim();
    if (!q) return;
    if (!requireEliteAI({ feature: 'The Oracle' })) return;
    if (view.busy) return;
    view.busy = true;
    markChosen(null);
    thinking('The Oracle is thinking about your question…');
    try {
        const model = buildModel(studentId, await oathsFor(studentId));
        if (!model) throw new Error('missing student');
        const brief = oracleBrief(model.reading, { league: model.league, ageGroup: model.ageGroup, heroClass: model.heroClass, oaths: model.oaths });
        const classLines = await classBriefFor(studentId);
        const text = String(await callGeminiApi(
            `${ORACLE_SYSTEM_PROMPT}\n\n${TRIAL_TYPE_GUIDE}`,
            `Here is ${model.first}'s record.\n\n${brief}${classLines ? `\n\n${classLines}` : ''}\n\n---\n${questionTask(model.first, q)}`,
            { maxTokens: 800, timeoutMs: 45000 }
        ) || '').trim();
        const list = view.answers.get(studentId) || [];
        list.unshift({ question: q, text: text || 'The Oracle had nothing to say. Try asking another way.' });
        view.answers.set(studentId, list.slice(0, 6));
        const input = $('hero-chronicle-ask-input');
        if (input) input.value = '';
        view.busy = false;
        if (view.studentId === studentId) {
            renderOracleReading(studentId);
            document.querySelector(`#${OUTPUT_ID} .hco-asked-list`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Oracle question error:', error);
        view.busy = false;
        if (view.studentId === studentId) failed('The Oracle could not answer just now. Try again in a moment.');
    }
}

/** The portal and the parent's message show plain text: headings become lines, bullets dots. */
function plainForFamilies(markdown) {
    return String(markdown || '')
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => line
            .replace(/^\s*#{1,6}\s*(.+)$/, '$1')
            .replace(/^\s*[-*•]\s+/, '• ')
            .replace(/\*\*(.+?)\*\*/g, '$1')
            .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1$2')
            .trimEnd())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export async function publishOracleParentSummary(studentId) {
    if (!requireEliteAI({ feature: 'The Oracle' })) return;
    if (view.busy) return;
    const publishBtn = $('hero-chronicle-publish-parent-btn');
    const publishBtnHtml = publishBtn?.innerHTML;
    if (publishBtn) {
        publishBtn.disabled = true;
        publishBtn.innerHTML = '<span class="hc-publish__icon is-sending" aria-hidden="true">' + growIcon('send') + '</span><span class="hc-counsel__text"><b class="hc-publish__name">Publishing…</b></span>';
    }
    view.busy = true;
    markChosen('parent');
    thinking('Preparing a parent-safe summary…');
    try {
        // The stored summary is reused when nothing has changed since it was written.
        let page = await getCounselPage(studentId, 'parent');
        if (page.stale) page = await getCounselPage(studentId, 'parent', { fresh: true });
        await publishParentSummaryToRuntime({ studentId, summary: plainForFamilies(page.content) });
        if (view.studentId === studentId) {
            showCounselPage(page);
            const note = document.querySelector(`#${OUTPUT_ID} .hco-answer__note`);
            if (note) {
                note.classList.add('is-published');
                note.innerHTML = `${growMark('check')}<span>Published to the Parent Portal</span>`;
            }
        }
        showToast('Parent summary published to the portal.', 'success');
    } catch (error) {
        console.error('Could not publish parent summary:', error);
        if (view.studentId === studentId) failed('The summary could not be published right now.');
        showToast(error?.message || 'Could not publish the parent summary.', 'error');
    } finally {
        view.busy = false;
        if (publishBtn) {
            publishBtn.disabled = false;
            publishBtn.innerHTML = publishBtnHtml;
        }
    }
}

// ------------------------------------------------------------------ wiring

function bindOracle() {
    const out = $(OUTPUT_ID);
    if (out && !out.dataset.oracleBound) {
        out.dataset.oracleBound = 'true';
        out.addEventListener('click', (e) => {
            const citeBtn = e.target.closest('.hco-cite');
            if (citeBtn) {
                const noteId = citeBtn.dataset.noteId;
                if (noteId) import('./hero.js').then((m) => m.showChronicleNote(noteId));
                return;
            }
            if (e.target.closest('[data-oracle-back]')) {
                if (view.studentId) renderOracleReading(view.studentId);
                return;
            }
            const fresh = e.target.closest('[data-oracle-fresh]');
            if (fresh && view.studentId) {
                askOracleCounsel(view.studentId, fresh.dataset.oracleFresh, { fresh: true });
                return;
            }
            const toClass = e.target.closest('[data-class-greenhouse]');
            if (toClass) {
                import('./hero.js').then((m) => m.showChildInGreenhouse(toClass.dataset.classGreenhouse));
                return;
            }
            const gap = e.target.closest('[data-gap-ask]');
            if (gap) import('./hero.js').then((m) => m.startChronicleNote({ prompt: gap.dataset.gapAsk }));
        });
    }
    const form = $('hero-chronicle-ask-form');
    if (form && !form.dataset.oracleBound) {
        form.dataset.oracleBound = 'true';
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const studentId = $('hero-chronicle-modal')?.dataset.studentId;
            if (studentId) askOracleQuestion(studentId, $('hero-chronicle-ask-input')?.value);
        });
    }
}

/** What the quill hears while the teacher writes: themes and tone, live, on this computer. */
export function quillHears(text) {
    const value = String(text || '').trim();
    if (value.length < 8) return '';
    const note = readOracleNote({ noteText: value });
    const chips = note.themes.map((t) => {
        const label = themeMeta(t.id).label;
        const tone = t.tone === 'context' ? 'care' : t.tone === 'worry' ? 'worry' : 'good';
        const strong = t.tone === 'worry' && (t.intensity || 1) >= 2 ? `${(t.intensity || 1) >= 3 ? 'very strongly: ' : 'strongly: '}` : '';
        return `<span class="hc-hears__chip hc-hears__chip--${tone}">${esc(strong)}${esc(label)}${t.tone === 'better' ? ', getting better' : ''}${t.pattern === 'incident' ? ' (once)' : t.pattern === 'trait' ? ' (a pattern)' : ''}</span>`;
    }).join('') + (note.lang === 'greeklish' ? '<span class="hc-hears__chip">Greeklish, read as Greek</span>' : '');
    const tip = !note.themes.length && value.length > 30
        ? 'Tip: name the skill or habit (spelling, speaking, homework…) so the Oracle can follow it.'
        : note.tone === 'worry' && !note.tried.length && value.length > 40
            ? 'Tip: add what you tried or will try, so the Oracle can tell what works.'
            : '';
    if (!chips && !tip) return '';
    return `${chips ? `<span class="hc-hears__label">${growIcon('orb')}Reads as</span>${chips}` : ''}${tip ? `<span class="hc-hears__tip">${esc(tip)}</span>` : ''}`;
}

export { ORACLE_COUNSELS };
