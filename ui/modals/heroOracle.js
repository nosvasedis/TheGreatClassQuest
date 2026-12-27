// /ui/modals/heroOracle.js
// The Oracle page of the Hero's Chronicle.
//
//   Language   everything the Oracle says is in English or Greek, by one switch
//              (ui/adviceLanguageSwitch.js); written pages are kept once per language.
//   Reading    opens first, free and instant: what the notes say about this child, read on
//              this computer (features/chronicleReadingCore.mjs): threads to pick up, bright
//              spots, what was tried and whether it helped, background to handle with care,
//              the exact language slip with a move for it, what is normal at this age, one
//              possible pattern to test, and a calm card when a note is bigger than a lesson;
//              notes against numbers, classmates and passions, and what the notes miss.
//   Counsels   Elite AI (Teaching Plan, Deep Reading, Hero's Goal, Parent Summary): each reads
//              the teacher's own notes plus that reading, and cites the notes it rests on.
//              Answers are kept in daily_cache/oracle_<teacher>_<student>_<counsel>[_el] with a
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
import { dataPath, getSchoolId } from '../../utils/tenant.mjs';
import { callGeminiApi } from '../../api.js';
import { getQuestLeagueDefinition } from '../../constants.js';
import { getClassAssessmentUsage, getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { TRIAL_TYPE_GUIDE, normalizeTrialType } from '../../features/trialTypesCore.mjs';
import { buildFolio, oracleMarkdown } from '../../features/scholarFolioCore.mjs';
import { esc } from '../../features/scholarScrollCore.mjs';
import { readNote, themeAction } from '../../features/classGreenhouseNotes.mjs';
import { tr, labelOf, inSentence, adviceLanguage, adviceLocale, answerLanguageLine } from '../../features/adviceLanguage.mjs';
import { guidanceFor, GUIDANCE_PARTS } from '../../features/chroniclePedagogy.mjs';
import { facetText } from '../../features/chronicleFacets.mjs';
import { stageLine } from '../../features/learnerStages.mjs';
import { safeguardText } from '../../features/chronicleSafeguard.mjs';
import { languageSwitchHtml, takeLanguagePress } from '../adviceLanguageSwitch.js';
import { buildChronicleReading, oracleBrief, readingFingerprint, readOracleNote, themeMeta, trendLabel } from '../../features/chronicleReadingCore.mjs';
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
const PROMPT_VERSION = 'oracle-v4';
const VIRTUE_IDS = ['teamwork', 'creativity', 'respect', 'focus'];
const OUTCOME = {
    helping: { label: 'Seems to help', labelEl: 'Φαίνεται να βοηθάει', tone: 'good' },
    'not-yet': { label: 'Not yet', labelEl: 'Όχι ακόμη', tone: 'worry' },
    unclear: { label: 'Mixed so far', labelEl: 'Ανάμεικτα ως τώρα', tone: 'mixed' },
    'no-word-yet': { label: 'No later note', labelEl: 'Χωρίς νεότερη σημείωση', tone: 'quiet' }
};
const CROSS = {
    agree: { icon: 'people', label: 'Notes and numbers agree', labelEl: 'Σημειώσεις και αριθμοί συμφωνούν' },
    disagree: { icon: 'scale', label: 'Notes and numbers disagree', labelEl: 'Σημειώσεις και αριθμοί διαφωνούν' },
    unseen: { icon: 'eye', label: 'In the numbers, not in the notes', labelEl: 'Στους αριθμούς, όχι στις σημειώσεις' },
    quiet: { icon: 'clock', label: 'No note for a while', labelEl: 'Καιρό χωρίς σημείωση' }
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
            .filter((l) => !readNote({ text: l.note }).unsafe)
            .sort((a, b) => (utils.parseFlexibleDate(b.date)?.getTime() || 0) - (utils.parseFlexibleDate(a.date)?.getTime() || 0))
            .slice(0, 5)
            .map((l) => `${l.reason}: ${String(l.note).trim().slice(0, 90)}`);
        numbers.stars = { total, recent30, byVirtue, recentNotes };
    }
    return numbers;
}

const oracleScope = () => JSON.stringify([state.get('currentUserId'), state.get('currentUserRole'), getSchoolId()]);
const assertScope = (scope) => { if (scope !== oracleScope()) throw new Error('Oracle session changed'); };
let oathsRequest = null;
async function oathsFor(studentId) {
    if (!canUseFeature('heroCampfire')) return [];
    const scope = oracleScope();
    try {
        let all = state.get('allEmberOaths');
        if (!Array.isArray(all) || !all.length) {
            if (oathsRequest?.scope !== scope) oathsRequest = { scope, data: import('../../db/actions/emberOaths.js').then((m) => m.loadEmberOaths()) };
            const request = oathsRequest;
            try { all = await request.data; } finally { if (request === oathsRequest) oathsRequest = null; }
            assertScope(scope);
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
    const league = findClass(student.classId)?.questLevel || '';
    const reading = buildChronicleReading({ notes, firstName: first, classmates, numbers, league });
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
    if (reading.unsafe.length) return esc(reading.headline);
    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const bright = reading.brightSpots[0];
    const n = esc(reading.firstName);
    const bold = (thing) => `<b>${esc(inSentence(thing.label))}</b>`;
    const count = reading.noteCount;
    return [
        open[0] ? tr(`To help ${n} with: ${bold(open[0])}${open[0].count > 1 ? ` (${open[0].count} notes)` : ''}.`, `Χρειάζεται βοήθεια: ${bold(open[0])}${open[0].count > 1 ? ` (${open[0].count} σημειώσεις)` : ''}.`) : '',
        bright ? (bright.trend === 'easing' ? tr(`Getting better: ${bold(bright)}.`, `Βελτιώνεται: ${bold(bright)}.`) : tr(`A strength: ${bold(bright)}.`, `Δυνατό σημείο: ${bold(bright)}.`)) : '',
        reading.passions[0] ? tr(`Loves ${bold(reading.passions[0])}.`, `Αγαπάει: ${bold(reading.passions[0])}.`) : ''
    ].filter(Boolean).join(' ') || tr(`${count === 1 ? 'One note' : `${count} notes`} so far. Name a skill or a habit and ${n}'s story gets clearer.`, `${count === 1 ? 'Μία σημείωση' : `${count} σημειώσεις`} ως τώρα. Γράψε μια δεξιότητα ή μια συνήθεια και η ιστορία ξεκαθαρίζει.`);
}

/** What to try first for a worry: the move for the exact slip, or the theme's own. */
const firstMove = (reading, t) => t.facets[0]?.move || themeAction(t.id, reading.firstName);

/** The top of the Notes page. No AI, no fetching. */
export function storyHtml(studentId) {
    const { reading } = buildModel(studentId) || {};
    if (!reading?.noteCount) return '';
    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const move = open[0] && !reading.unsafe.length ? firstMove(reading, open[0]) : '';
    return `<p class="hc-story__say">${storyLine(reading)}</p>
        ${move ? `<p class="hc-story__next">${growIcon('bulb')}<span>${esc(move)}</span></p>` : ''}
        <button type="button" class="hc-story__more" data-story-more>${reading.unsafe.length ? tr('See what to do', 'Δες τι να κάνεις') : tr('Read the whole story', 'Διάβασε όλη την ιστορία')}${growMark('go')}</button>`;
}

// ------------------------------------------------------------------ the reading page

const dayOf = (time) => new Date(time).toLocaleDateString(adviceLocale(), { day: 'numeric', month: 'short' });
const pill = (trend) => `<span class="hco-pill hco-pill--${trend}">${esc(trendLabel(trend))}</span>`;
const cite = (reading, ref) => {
    const note = reading.notes.find((n) => n.ref === ref);
    if (!note) return '';
    return `<button type="button" class="hco-cite" data-note-id="${esc(note.id || '')}" title="${esc(`${note.time ? dayOf(note.time) : ''} · ${note.text.slice(0, 160)}`)}">${esc(ref)}</button>`;
};
const quote = (reading, mention) => `<blockquote class="hco-quote">“${esc(mention.quote)}” ${cite(reading, mention.ref)}</blockquote>`;

/** "Look closer": what may be under the worry, a check, words to say, what to avoid, when to ask for help. */
function guidanceHtml(themeId) {
    const g = guidanceFor(themeId);
    if (!g) return '';
    return `<details class="hco-closer"><summary>${tr('Look closer', 'Δες πιο βαθιά')}${growMark('down')}</summary><dl>${GUIDANCE_PARTS.filter((p) => g[p.id]).map((p) => `
        <div class="hco-closer__${p.id}">${growIcon(p.icon)}<dt>${esc(labelOf(p))}</dt><dd>${esc(g[p.id])}</dd></div>`).join('')}</dl></details>`;
}

function threadHtml(reading, t, tone) {
    const latest = t.mentions[t.mentions.length - 1];
    const worry = tone === 'worry';
    const climbing = t.trend === 'easing' && !worry;
    const move = worry || climbing ? firstMove(reading, t) : '';
    const older = t.count > 1 && t.mentions[0].ref !== latest.ref;
    const slips = worry ? t.facets.slice(0, 2) : [];
    const age = worry ? stageLine(reading.league, t.id, t.facets.map((f) => f.id)) : '';
    return `
        <li class="hco-thread hco-thread--${tone}">
            ${growIcon(t.icon)}
            <div>
                <p class="hco-thread__head"><b>${esc(t.label)}</b>${pill(t.trend)}</p>
                ${quote(reading, latest)}
                ${older ? `<p class="hco-thread__first">${tr('First on', 'Πρώτη φορά')} ${esc(dayOf(t.firstTime))}: “${esc(t.mentions[0].quote)}” ${cite(reading, t.mentions[0].ref)}</p>` : ''}
                ${slips.map((f) => `<p class="hco-slip"><b>${esc(f.label)}</b> ${esc(f.why)}</p>`).join('')}
                ${move ? `<p class="hco-thread__move">${growIcon('bulb')}<span><small>${climbing ? tr('Keep it going', 'Συνέχισε έτσι') : tr('Try first', 'Δοκίμασε πρώτα')}</small>${esc(move)}</span></p>` : ''}
                ${age ? `<p class="hco-age">${growIcon('sprout')}<span>${esc(age)}</span></p>` : ''}
                ${worry ? guidanceHtml(t.id) : ''}
            </div>
        </li>`;
}

/** Bigger than a lesson move (features/chronicleSafeguard.mjs): who to tell, calmly, and where the note is. */
function safeguardHtml(reading) {
    if (!reading.unsafe.length) return '';
    const s = safeguardText();
    return `<section class="hco-safe" aria-label="${esc(s.title)}">
        <h4 class="hco-h">${growIcon('heart')}<span>${esc(s.title)}</span></h4>
        <p>${esc(s.lead)} ${reading.unsafe.map((u) => cite(reading, u.ref)).join('')}</p>
        <ol>${s.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
        <p class="hco-hint">${esc(s.privacy)} ${tr('Read wrongly? Open the note and press × beside “Home or health situation”.', 'Λάθος ανάγνωση; Άνοιξε τη σημείωση και πάτησε × δίπλα στο «Οικογένεια ή υγεία».')}</p>
    </section>`;
}

/** One possibility the notes suggest together, with a small way to test it. Never a verdict. */
function patternHtml(p) {
    return `<li class="hco-pattern">
        <b>${esc(p.title)}</b><p>${esc(p.text)}</p>
        <p class="hco-pattern__test">${growIcon('glass')}<span><small>${tr('Find out', 'Μάθε το')}</small>${esc(p.test)}</span></p>
        ${p.help ? `<p class="hco-hint">${esc(p.help)}</p>` : ''}</li>`;
}

const section = (id, title, icon, body) => `<section class="hco-sec hco-sec--${id}"><h4 class="hco-h">${growIcon(icon)}<span>${title}</span></h4>${body}</section>`;
/** A part that waits folded, with how much is inside. */
const fold = (id, title, icon, count, body) => `<details class="hco-fold" data-fold="${id}"><summary>${growIcon(icon)}<span>${title}</span>${count ? `<small>${count}</small>` : ''}${growMark('down')}</summary><div>${body}</div></details>`;

function lastNoteText(days) {
    if (days == null) return '';
    return days === 0 ? tr('last one today', 'η τελευταία σήμερα')
        : days === 1 ? tr('last one yesterday', 'η τελευταία χθες')
            : tr(`last one ${days} days ago`, `η τελευταία πριν από ${days} μέρες`);
}

function readingHtml(model) {
    const { reading } = model;
    const n = esc(reading.firstName);
    const tones = [['good', tr('encouraging', 'θετικές')], ['mixed', tr('mixed', 'ανάμεικτες')], ['worry', tr('worried', 'με ανησυχία')], ['neutral', tr('plain', 'ουδέτερες')]].filter(([k]) => reading.tone[k]);
    const last = lastNoteText(reading.daysSinceNote);
    const toneText = tones.map(([k, l]) => `${reading.tone[k]} ${l}`).join(', ');
    const lede = `
        <header class="hco-lede">${growIcon('orb')}<div>
            <p class="hco-headline">${reading.noteCount ? storyLine(reading) : esc(reading.headline)}</p>
            ${reading.writtenCount && tones.length ? `<div class="hco-tone"><span class="hco-tone__bar" role="img" aria-label="${esc(toneText)}">${tones.map(([k]) => `<i class="is-${k}" style="flex-grow:${reading.tone[k]}"></i>`).join('')}</span><span>${toneText}${tr(reading.writtenCount === 1 ? ' note' : ' notes', ' ')}${last ? ` · ${last}` : ''}</span></div>` : ''}
        </div></header>`;
    const nudge = reading.unsafe.length ? ''
        : reading.balance === 'only-worries' ? tr(`So far the notes hold only worries. Write one thing ${n} did well this week: plans are built on strengths.`, 'Ως τώρα οι σημειώσεις έχουν μόνο ανησυχίες. Γράψε κάτι που πήγε καλά αυτή την εβδομάδα: τα σχέδια χτίζονται πάνω στα δυνατά σημεία.')
            : reading.balance === 'only-praise' ? tr(`So far the notes hold only praise. If something is hard for ${n}, one line about it helps to plan the next step.`, 'Ως τώρα οι σημειώσεις έχουν μόνο επαίνους. Αν κάτι δυσκολεύει, μια γραμμή γι\' αυτό βοηθάει να σχεδιάσεις το επόμενο βήμα.') : '';

    const open = reading.openThreads.filter((t) => t.kind !== 'context');
    const main = [
        open.length ? section('open', tr('What needs you', 'Πού σε χρειάζεται'), 'heart', `<ul class="hco-threads">${open.slice(0, 2).map((t) => threadHtml(reading, t, 'worry')).join('')}</ul>${open.length > 2 ? fold('open', tr('More to follow up', 'Κι άλλα που περιμένουν'), 'clipboard', open.length - 2, `<ul class="hco-threads">${open.slice(2, 6).map((t) => threadHtml(reading, t, 'worry')).join('')}</ul>`) : ''}`) : '',
        reading.brightSpots.length ? section('bright', tr('What is going well', 'Τι πάει καλά'), 'sun', `<ul class="hco-threads">${reading.brightSpots.slice(0, 3).map((t) => threadHtml(reading, t, 'good')).join('')}</ul>`) : '',
        nudge ? `<p class="hco-nudge">${growIcon('scale')}<span>${nudge}</span></p>` : ''
    ].join('');
    const patterns = reading.patterns.length ? section('patterns', `${tr('Read together', 'Όλα μαζί')}<small>${tr('One possibility to test, not a verdict', 'Μία πιθανότητα για έλεγχο, όχι συμπέρασμα')}</small>`, 'orb', `<ul class="hco-patterns">${reading.patterns.map(patternHtml).join('')}</ul>`) : '';
    const stage = reading.stage ? `<section class="hco-stage"><h4 class="hco-h">${growIcon('path')}<span>${tr('At this age', 'Σε αυτή την ηλικία')}<small>Quest League ${esc(reading.league)}</small></span></h4>
        <p>${esc(reading.stage.can)}</p><p class="hco-hint"><b>${tr('Still early to expect:', 'Είναι ακόμη νωρίς για:')}</b> ${esc(inSentence(reading.stage.notYet))}</p></section>` : '';

    const folds = [];
    if (reading.background.length) folds.push(fold('care', tr('Handle with care', 'Με προσοχή'), 'heart', reading.background.length, `<p class="hco-hint">${tr('Background you wrote for yourself. The Parent Summary never mentions it.', 'Όσα έγραψες για σένα. Η σύνοψη για γονείς δεν τα αναφέρει ποτέ.')}</p><ul class="hco-threads">${reading.background.map((t) => threadHtml(reading, t, 'care')).join('')}</ul>`));
    if (reading.tried.length) folds.push(fold('tried', tr('What you have tried', 'Τι έχεις δοκιμάσει'), 'repeat', reading.tried.length, `<ul class="hco-tried">${reading.tried.slice(-5).reverse().map((t) => {
        const o = OUTCOME[t.outcome];
        return `<li><p>“${esc(t.text)}” ${cite(reading, t.ref)}</p><p><span class="hco-pill hco-pill--${o.tone}">${labelOf(o)}</span>${t.followedBy.slice(-3).map((r) => cite(reading, r)).join(' ')}</p></li>`;
    }).join('')}</ul>`));
    if (reading.cross.length) folds.push(fold('cross', tr('Notes beside the numbers', 'Σημειώσεις και αριθμοί'), 'up', reading.cross.length, `<ul class="hco-cross">${reading.cross.map((x) => `<li title="${esc(labelOf(CROSS[x.kind]))}">${growIcon(CROSS[x.kind]?.icon || 'eye')}<span>${esc(x.text)}</span></li>`).join('')}</ul>`));
    if (reading.people.length || reading.passions.length) {
        const words = { worry: tr('friction', 'εντάσεις'), good: tr('good together', 'καλά μαζί'), plain: tr('named together', 'αναφέρονται μαζί') };
        const people = reading.people.slice(0, 5).map((p) => {
            const kind = p.friction > p.warm ? 'worry' : p.warm ? 'good' : 'plain';
            return `<span class="hco-chip hco-chip--${kind}">${growIcon(kind === 'worry' ? 'apart' : 'people')}${esc(p.first)} <small>${words[kind]}</small></span>`;
        }).join('');
        const passions = reading.passions.map((p) => `<span class="hco-chip" title="${esc((p.words || []).slice(0, 6).join(', '))}">${classLogoHtml(p.icon || '')}${esc(p.label)}</span>`).join('');
        folds.push(fold('loves', tr('Classmates and passions', 'Συμμαθητές και αγάπες'), 'people', reading.people.length + reading.passions.length, `<div class="hco-chips">${people}${passions}</div>${passions ? `<p class="hco-hint">${tr('Use a passion in an example sentence, a reading text or a speaking task.', 'Βάλε αυτό που αγαπάει σε ένα παράδειγμα, ένα κείμενο ή μια προφορική άσκηση.')}</p>` : ''}`));
    }
    if (reading.keptOaths.length) folds.push(fold('oaths', tr('Promises kept', 'Υποσχέσεις που τηρήθηκαν'), 'fire', reading.keptOaths.length, `<ul class="hco-oaths">${reading.keptOaths.slice(-3).reverse().map((o) => `<li>${esc(o.text.replace(/^Kept (?:a promise|[^:]+): /, ''))}</li>`).join('')}</ul>`));
    if (reading.gaps.length) folds.push(fold('gaps', tr('Not in your notes yet', 'Λείπουν από τις σημειώσεις'), 'quill', reading.gaps.length, `<p class="hco-hint">${tr('Press one to write about it.', 'Πάτησε ένα για να γράψεις γι\' αυτό.')}</p><div class="hco-gaps">${reading.gaps.map((g) => `<button type="button" class="hco-gap" data-gap-ask="${esc(g.ask)}"><b>${esc(g.label)}</b><span>${esc(g.ask)}</span></button>`).join('')}</div>`));
    if (reading.themes.length > 2) folds.push(fold('themes', tr('Everything your notes mention', 'Όλα όσα αναφέρουν οι σημειώσεις'), 'layers', reading.themes.length, `<div class="hco-chips">${reading.themes.map((t) => `<span class="hco-chip hco-chip--${t.kind === 'context' ? 'care' : t.lastTone === 'worry' ? 'worry' : 'good'}" title="${esc(trendLabel(t.trend))}">${growIcon(t.icon)}${esc(t.label)} <small>${t.count}</small></span>`).join('')}</div>`));

    const answers = view.answers.get(model.student.id) || [];
    return `<div class="hco-reading">
        ${lede}
        ${safeguardHtml(reading)}
        ${answers.length ? `<div class="hco-asked-list">${answers.map((a) => answerBlock(model, a.question, a.text)).join('')}</div>` : ''}
        <div class="hco-cols">
            <div class="hco-col">${main || `<p class="hco-nudge">${growIcon('quill')}<span>${tr('Name a skill or a habit in your notes (spelling, speaking, homework) and it is followed here.', 'Γράψε μια δεξιότητα ή μια συνήθεια (ορθογραφία, προφορικά, εργασίες) και θα την παρακολουθείς εδώ.')}</span></p>`}${open.length ? '' : stage}</div>
            <div class="hco-col">${patterns}${open.length ? stage : ''}<div class="hco-class-slot" data-class-slot>${classSectionHtml(cachedClassRole(model.student.id))}</div></div>
        </div>
        ${folds.length ? `<div class="hco-folds">${folds.join('')}</div>` : ''}
        <p class="hco-hint hco-foot">${tr('Read on this computer from your notes, papers and stars. No AI was used for this page.', 'Διαβάστηκε σε αυτόν τον υπολογιστή από σημειώσεις, γραπτά και αστέρια. Χωρίς AI.')}</p>
    </div>`;
}

/** The left side in the teacher's language: the switch, the four pages, the question. */
function paintSide() {
    const side = document.querySelector('#hero-chronicle-content-oracle .hc-oracle-side');
    if (!side) return;
    const slot = side.querySelector('[data-advice-switch]');
    if (slot) slot.innerHTML = languageSwitchHtml();
    const put = (selector, text) => { const el = side.querySelector(selector); if (el) el.textContent = text; };
    ORACLE_COUNSELS.forEach((c) => {
        put(`[data-type="${c.id}"] b`, labelOf(c));
        put(`[data-type="${c.id}"] small`, tr(c.hint, c.hintEl));
    });
    put('.hc-oracle-ask h3', tr('Ask the Oracle', 'Ρώτα το Oracle'));
    put('#oracle-status-badge', canUseFeature('eliteAI') ? tr('From your notes, papers and stars', 'Από σημειώσεις, γραπτά, αστέρια') : tr('Written answers come with Elite', 'Γραπτές απαντήσεις με το Elite'));
    put('.hc-ask label', tr('Your own question', 'Δική σου ερώτηση'));
    put('.hc-publish__name', tr('Publish to Parent Portal', 'Στείλε στο Parent Portal'));
    put('.hc-publish small', tr('Sends the Parent Summary', 'Στέλνει τη σύνοψη για γονείς'));
    const input = $('hero-chronicle-ask-input');
    if (input) input.placeholder = tr('Why so quiet in pair work?', 'Γιατί σιωπά στα ζευγάρια;');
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
    paintSide();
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
    return doc(db, dataPath('daily_cache'), `oracle_${teacher}_${studentId}_${counselId}${adviceLanguage() === 'en' ? '' : `_${adviceLanguage()}`}`);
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
            <button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-oracle-back>${tr('Back to the story', 'Πίσω στην ιστορία')}</button>
        </div>`;
}

async function writeCounsel(model, counsel, scope) {
    const brief = oracleBrief(model.reading, {
        audience: counsel.audience || 'teacher',
        league: model.league,
        ageGroup: model.ageGroup,
        heroClass: model.heroClass,
        oaths: model.oaths
    });
    // Teacher counsels also see the child's place in the class plan; the parent summary never does.
    const classLines = counsel.audience === 'parent' || model.reading.unsafe.length ? '' : await classBriefFor(model.student.id);
    assertScope(scope);
    const system = counsel.audience === 'parent' ? ORACLE_PARENT_PROMPT : `${ORACLE_SYSTEM_PROMPT}\n\n${TRIAL_TYPE_GUIDE}`;
    const content = String(await callGeminiApi(
        system,
        `Here is ${model.first}'s record.\n\n${brief}${classLines ? `\n\n${classLines}` : ''}\n\n---\n${counsel.task(model.first)}${answerLanguageLine({ audience: counsel.audience || 'teacher' })}`,
        { maxTokens: counsel.maxTokens || 1000, timeoutMs: 60000 }
    ) || '').trim();
    if (!content) throw new Error('The Oracle returned an empty page.');
    return content;
}

/** Opens a counsel: the stored page when there is one, otherwise a new one (shared by every computer). */
async function getCounselPage(studentId, counselId, { fresh = false } = {}) {
    const counsel = getCounsel(counselId);
    const scope = oracleScope();
    const model = buildModel(studentId, await oathsFor(studentId));
    assertScope(scope);
    if (!counsel || !model) throw new Error('This hero could not be found.');
    view.model = model;
    const ref = counselRef(studentId, counselId);
    if (!fresh) {
        const snap = await getDoc(ref).catch(() => null);
        assertScope(scope);
        const data = snap?.exists?.() ? snap.data() : null;
        if (data?.content && (!model.reading.unsafe.length || data.fingerprint === model.fingerprint)) return { content: data.content, createdAt: data.createdAt, noteCount: data.noteCount, stale: data.fingerprint !== model.fingerprint, counsel, model };
    }
    const content = await writeCounsel(model, counsel, scope);
    assertScope(scope);
    const createdAt = Date.now();
    await setDoc(ref, {
        type: 'hero_oracle', studentId, counsel: counselId, content, fingerprint: model.fingerprint, createdAt,
        noteCount: model.reading.noteCount, teacherId: state.get('currentUserId') || ''
    }).catch((e) => console.warn('Oracle page could not be shared:', e?.message));
    return { content, createdAt, noteCount: model.reading.noteCount, stale: false, counsel, model };
}

/** After a language change: the same counsel, but only if it was already written in that language. */
async function reopenCounsel(studentId, counselId) {
    const snap = await getDoc(counselRef(studentId, counselId)).catch(() => null);
    if (snap?.exists?.() && view.studentId === studentId && view.showing === 'reading') askOracleCounsel(studentId, counselId);
}

function showCounselPage(page) {
    const out = $(OUTPUT_ID);
    if (!out) return;
    const { counsel, model } = page;
    const when = page.createdAt ? new Date(page.createdAt).toLocaleDateString(adviceLocale(), { day: 'numeric', month: 'long' }) : '';
    out.dataset.view = 'answer';
    view.showing = counsel.id;
    out.innerHTML = `
        <article class="hco-answer">
            <header class="hco-answer__bar">
                <button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-oracle-back>${growMark('back')}${tr('The story', 'Η ιστορία')}</button>
                <p>${[when ? `${tr('Written', 'Γράφτηκε')} ${esc(when)}` : '', page.noteCount ? tr(`from ${page.noteCount} note${page.noteCount === 1 ? '' : 's'}`, `από ${page.noteCount} ${page.noteCount === 1 ? 'σημείωση' : 'σημειώσεις'}`) : ''].filter(Boolean).join(', ')}</p>
            </header>
            <h3 class="hco-answer__title">${growIcon(COUNSEL_ICON[counsel.id])}<span>${esc(labelOf(counsel))}${tr(' for ', ': ')}${esc(model.first)}</span></h3>
            ${page.stale ? `
                <div class="hco-stale">
                    <p>${tr('New notes or results have come in since this page was written.', 'Από τότε που γράφτηκε, ήρθαν νέες σημειώσεις ή αποτελέσματα.')}</p>
                    <button type="button" class="dk-btn dk-btn--sm" data-oracle-fresh="${counsel.id}">${tr('Write it again', 'Γράψ\' το ξανά')}</button>
                </div>` : ''}
            <div class="hco-answer__text">${answerMarkup(model, page.content)}</div>
            ${counsel.id === 'parent' ? `<p class="hco-answer__note">${growIcon('house')}<span>${tr('Not sent yet. “Publish to Parent Portal” sends it to the family.', 'Δεν στάλθηκε ακόμη. Το «Στείλε στο Parent Portal» το στέλνει στην οικογένεια.')}</span></p>` : ''}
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
    thinking(fresh ? tr('Writing the page again…', 'Η σελίδα γράφεται ξανά…') : tr('The Oracle is reading your notes…', 'Το Oracle διαβάζει τις σημειώσεις σου…'));
    $(OUTPUT_ID)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
        const page = await getCounselPage(studentId, counselId, { fresh });
        if (view.studentId === studentId) showCounselPage(page);
    } catch (error) {
        console.error('Oracle counsel error:', error);
        if (view.studentId === studentId) failed(tr('The Oracle could not write this page right now. Try again in a little while.', 'Το Oracle δεν μπόρεσε να γράψει τη σελίδα τώρα. Δοκίμασε ξανά σε λίγο.'));
    } finally {
        view.busy = false;
    }
}

export async function askOracleQuestion(studentId, question) {
    const q = String(question || '').trim();
    if (!q) return;
    if (!requireEliteAI({ feature: 'The Oracle' })) return;
    if (view.busy) return;
    if (readNote({ text: q }).unsafe) { failed(safeguardText().lead); return; }
    const scope = oracleScope();
    view.busy = true;
    markChosen(null);
    thinking(tr('The Oracle is thinking about your question…', 'Το Oracle σκέφτεται την ερώτησή σου…'));
    try {
        const model = buildModel(studentId, await oathsFor(studentId));
        assertScope(scope);
        if (!model) throw new Error('missing student');
        const brief = oracleBrief(model.reading, { league: model.league, ageGroup: model.ageGroup, heroClass: model.heroClass, oaths: model.oaths });
        const classLines = model.reading.unsafe.length ? '' : await classBriefFor(studentId);
        assertScope(scope);
        const text = String(await callGeminiApi(
            `${ORACLE_SYSTEM_PROMPT}\n\n${TRIAL_TYPE_GUIDE}`,
            `Here is ${model.first}'s record.\n\n${brief}${classLines ? `\n\n${classLines}` : ''}\n\n---\n${questionTask(model.first, q)}${answerLanguageLine()}`,
            { maxTokens: 800, timeoutMs: 45000 }
        ) || '').trim();
        assertScope(scope);
        const list = view.answers.get(studentId) || [];
        list.unshift({ question: q, text: text || tr('The Oracle had nothing to say. Try asking another way.', 'Το Oracle δεν είχε κάτι να πει. Ρώτα το αλλιώς.') });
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
        if (view.studentId === studentId) failed(tr('The Oracle could not answer just now. Try again in a moment.', 'Το Oracle δεν μπόρεσε να απαντήσει τώρα. Δοκίμασε ξανά σε λίγο.'));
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
    thinking(tr('Preparing a summary for the family…', 'Ετοιμάζεται η σύνοψη για την οικογένεια…'));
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
                note.innerHTML = `${growMark('check')}<span>${tr('Published to the Parent Portal', 'Δημοσιεύτηκε στο Parent Portal')}</span>`;
            }
        }
        showToast('Parent summary published to the portal.', 'success');
    } catch (error) {
        console.error('Could not publish parent summary:', error);
        if (view.studentId === studentId) failed(tr('The summary could not be published right now.', 'Η σύνοψη δεν μπόρεσε να δημοσιευτεί τώρα.'));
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
    const side = document.querySelector('#hero-chronicle-content-oracle .hc-oracle-side');
    if (side && !side.dataset.oracleBound) {
        side.dataset.oracleBound = 'true';
        side.addEventListener('click', (e) => {
            if (view.busy || !takeLanguagePress(e) || !view.studentId) return;
            // The Notes page follows (its story line), and the open page is drawn again.
            import('./hero.js').then((m) => m.renderHeroChronicleContent(view.studentId));
            const showing = view.showing;
            renderOracleReading(view.studentId);
            side.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
            if (showing !== 'reading' && canUseFeature('eliteAI')) reopenCounsel(view.studentId, showing);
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

/** Label words tell a story about the child, not what was seen. */
const LABEL_WORD = /(^|[^\p{L}])(lazy|naughty|stupid|dumb|hopeless|spoilt|spoiled|useless|bad (kid|boy|girl|child)|τεμπέλ\p{L}*|τεμπελ\p{L}*|κακομαθημέν\p{L}*|κακομαθημεν\p{L}*|χαζ(ός|ή|ό|ούλ\p{L}*)|ανίκαν\p{L}*|ανικαν\p{L}*|κακό παιδί|κακο παιδι|τεμπελιάζ\p{L}*)(?!\p{L})/iu;
const HAS_WHEN = /\b(today|yesterday|always|often|every|when|during|before|after|week|lesson|monday|tuesday|wednesday|thursday|friday)\b|σήμερα|σημερα|χθες|χτες|πάντα|παντα|συχν|κάθε|καθε|όταν|οταν|στην αρχ|στο τέλος|μάθημα|μαθημα|εβδομ/i;

/** One small nudge at a time, in the language of the note: what was seen, what skill, when, what was tried. */
function quillTip(note, value) {
    const say = (en, el) => (note.lang === 'en' ? en : el);
    if (note.unsafe) return safeguardText().steps[0];
    if (LABEL_WORD.test(value)) return say('That word is a label. What did you see or hear? The Oracle can work with that.', 'Αυτή η λέξη είναι ετικέτα. Τι είδες ή άκουσες; Με αυτό μπορεί να δουλέψει το Oracle.');
    if (!note.themes.length) return value.length > 30 ? say('Name the skill or habit (spelling, speaking, homework) so the Oracle can follow it.', 'Γράψε τη δεξιότητα ή τη συνήθεια (ορθογραφία, προφορικά, εργασίες) για να την παρακολουθεί το Oracle.') : '';
    if (note.tone !== 'worry' || value.length <= 20) return '';
    if (note.themes.some((t) => ['grammar', 'writing', 'spelling', 'pronunciation', 'reading'].includes(t.id) && t.tone === 'worry') && !note.facets.length) return say('Add one real mistake, such as “he go”. The advice gets exact.', 'Πρόσθεσε ένα πραγματικό λάθος, όπως «he go». Η συμβουλή γίνεται ακριβής.');
    if (!HAS_WHEN.test(value)) return say('When does it happen? The start, pair work, after a hard task?', 'Πότε συμβαίνει; Στην αρχή, στα ζευγάρια, μετά από δύσκολη άσκηση;');
    if (!note.tried.length && value.length > 40) return say('Add what you tried or will try, so the Oracle can tell what works.', 'Γράψε τι δοκίμασες ή θα δοκιμάσεις, για να φαίνεται τι πετυχαίνει.');
    return '';
}

/** What the quill hears while the teacher writes: themes, exact slips and tone, live, on this computer. */
export function quillHears(text) {
    const value = String(text || '').trim();
    if (value.length < 8) return '';
    const note = readOracleNote({ noteText: value });
    const chips = note.unsafe ? '' : note.themes.map((t) => {
        const tone = t.tone === 'context' ? 'care' : t.tone === 'worry' ? 'worry' : 'good';
        const level = t.tone === 'worry' ? t.intensity || 1 : 1;
        const strong = level >= 3 ? tr('very strongly: ', 'πολύ έντονα: ') : level === 2 ? tr('strongly: ', 'έντονα: ') : '';
        const slips = t.tone === 'worry' ? note.facets.filter((f) => f.theme === t.id).map((f) => facetText(f.id).label) : [];
        return `<span class="hc-hears__chip hc-hears__chip--${tone}">${esc(strong)}${esc(labelOf(themeMeta(t.id)))}${slips.length ? `: ${esc(slips.map(inSentence).join(', '))}` : ''}${t.tone === 'better' ? tr(', getting better', ', βελτιώνεται') : ''}${t.pattern === 'incident' ? tr(' (once)', ' (μία φορά)') : t.pattern === 'trait' ? tr(' (a pattern)', ' (συνήθεια)') : ''}</span>`;
    }).join('') + (note.lang === 'greeklish' ? `<span class="hc-hears__chip">${tr('Greeklish, read as Greek', 'Greeklish, διαβάζονται ως ελληνικά')}</span>` : '');
    const tip = quillTip(note, value);
    if (!chips && !tip) return '';
    return `${chips ? `<span class="hc-hears__label">${growIcon('orb')}${tr('Reads as', 'Διαβάζεται ως')}</span>${chips}` : ''}${tip ? `<span class="hc-hears__tip">${esc(tip)}</span>` : ''}`;
}

export { ORACLE_COUNSELS };
