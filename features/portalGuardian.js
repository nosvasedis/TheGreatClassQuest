// features/portalGuardian.js
// The Portal Guardian (from Quest Level 4): once a class has filled its goal and lit every
// other Portal rune, the Guardian asks riddles at the gate. The class answers aloud, the
// teacher judges each one (Right / Not this time), and enough right answers open the Portal.
// One try per lesson day; a miss takes nothing away (stars and runes stay lit).
// Riddles: the class's own grammar from the Grammar Forge plus the Wheel's riddle bank, at the
// league's level (utils/wheelChallenges.mjs). Rules: questRanksCore.mjs (guardianTestFor).
// A full-screen scene on the Portal's stage (portalStage/portalStage.js): the Guardian stands in
// the gateway, the riddle lies on papyrus below. Only the words that change are written anew.
// Motion: transform and opacity only; the lite tier and reduced motion keep it still.
import { quietly } from '../utils/runtimeMetrics.js';
import '../styles/quest_ranks.css';
import '../styles/portal_guardian.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { db, doc, updateDoc, increment, serverTimestamp } from '../firebase.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { drawChallenge, challengeBand } from '../utils/wheelChallenges.mjs';
import { classPortalStatus, ownsClass } from './questPortal.js';
import { endHtml, guardianSceneHtml, guardianWords, pipsHtml, riddleHtml } from './portalGuardianView.mjs';
import { isGrowthClass } from './portalStoryCore.mjs';
import { dressStage, lightNow, stageHtml, stillStage } from './portalStage/portalStage.js';

const TURN_MS = 260;
const LEAVE_MS = 480;

let session = null;

/** Turns the page: the old words leave, then the new ones come. Presses in between do nothing. */
function render(mood = null) {
    if (!session) return;
    const own = session;
    const find = (what) => own.host.querySelector(`[data-pg-${what}]`);
    const page = find('page');
    const words = find('words');
    own.turning = true;
    page.classList.add('is-turning');
    if (mood) words.classList.add('is-turning');
    find('pips').innerHTML = pipsHtml(own);
    own.timer = setTimeout(() => {
        if (session !== own) return;
        page.innerHTML = own.finished ? endHtml(own, own.passed) : riddleHtml(own);
        if (mood) words.textContent = guardianWords(own, mood);
        page.classList.remove('is-turning');
        words.classList.remove('is-turning');
        own.turning = false;
        page.firstElementChild.focus({ preventScroll: true });
    }, stillStage() ? 0 : TURN_MS);
}

async function loadForgeRiddles(classId, league) {
    try {
        const [{ getClassBookPlan }, { BOOK_ATLAS }, forge] = await Promise.all([
            import('./bookProgress.js'), import('./bookAtlas.data.mjs'), import('./grammarForge/index.mjs')]);
        const band = challengeBand(league);
        const { recent, covered } = forge.classGrammarLines(getClassBookPlan(classId), BOOK_ATLAS);
        return band === 'e' ? forge.forgeRiddles([], 'e') : [...forge.forgeRiddles(recent, band), ...forge.forgeRiddles(covered, band)];
    } catch (err) {
        console.warn('Portal Guardian: grammar riddles', err);
        return [];
    }
}

function nextChallenge() {
    const used = session.used;
    let c = null;
    for (let i = 0; i < 8; i += 1) {
        c = drawChallenge('riddle', session.band, { previous: session.challenge, extra: session.extra });
        if (!used.has(c.text)) break;
    }
    used.add(c.text);
    session.challenge = c;
}

async function saveTry(classId, passed) {
    const monthKey = utils.getMonthKey();
    const base = `portalGuardian.${monthKey}`;
    const patch = { [`${base}.lastTry`]: utils.getLocalIsoDateString(), [`${base}.tries`]: increment(1) };
    if (passed) patch[`${base}.passedAt`] = serverTimestamp();
    await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/classes`, classId), patch);
}

async function finish(passed) {
    const classId = session.classData.id;
    session.finished = true;
    session.passed = passed;
    render(passed ? 'pass' : 'fail');
    if (passed) session.host.querySelector('.pt-stage').classList.add('is-open', 'is-bowing');
    import('../audio.js').then(({ playSound }) => playSound(passed ? 'hero_fanfare' : 'magic_chime')).catch(quietly('features/portalGuardian.js'));
    try {
        await saveTry(classId, passed);
    } catch (error) {
        console.warn('Portal Guardian: could not save the try', error);
        import('../ui/effects.js').then(({ notify }) => notify({ type: 'error', message: 'The Guardian\'s answer could not be saved. Please try again.' })).catch(quietly('features/portalGuardian.js'));
        return;
    }
    if (passed) {
        const { checkAndRecordQuestCompletion } = await import('../db/actions/stars.js');
        await checkAndRecordQuestCompletion(classId).catch((err) => console.warn('Portal Guardian: crossing failed', err));
    }
}

function close() {
    if (!session) return;
    const { host, onKey, timer, lastFocus } = session;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    host.classList.add('is-leaving');
    host.inert = true;
    session = null;
    setTimeout(() => host.remove(), stillStage() ? 0 : LEAVE_MS);
    try { lastFocus?.focus?.({ preventScroll: true }); } catch (_) { /* gone */ }
}

function onClick(event) {
    if (!session) return;
    if (event.target.closest('[data-pg-close]')) { close(); return; }
    const btn = event.target.closest('[data-pg-act]');
    if (!btn || session.finished || session.turning) return;
    const act = btn.dataset.pgAct;
    if (act === 'answer') {
        const shown = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(shown));
        btn.querySelector('span').textContent = shown ? 'The answer' : 'Show the answer';
        return;
    }
    if (act === 'another') { nextChallenge(); render(); return; }
    session.results.push(act === 'right');
    import('../audio.js').then(({ playSound }) => playSound(act === 'right' ? 'star3' : 'quiz_question_in')).catch(quietly('features/portalGuardian.js'));
    const right = session.results.filter(Boolean).length;
    const left = session.questions - session.results.length;
    if (right >= session.toPass) { finish(true); return; }
    if (right + left < session.toPass) { finish(false); return; }
    nextChallenge();
    render(act);
}

/** Opens the Guardian for a class whose Portal waits on it. */
export async function openPortalGuardian(classId) {
    if (session) return;
    const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
    const notice = (message) => import('../ui/effects.js').then(({ notify }) => notify({ type: 'info', title: 'The Portal Guardian', icon: '🗝️', message })).catch(quietly('features/portalGuardian.js'));
    if (!classData) return;
    if (!ownsClass(classData)) { notice('Only the class\'s own teacher can call the Guardian.'); return; }
    const status = classPortalStatus(classData);
    if (!status?.guardian) return;
    if (status.open) { notice(`${classData.name} has already stepped through this month.`); return; }
    if (!status.guardian.awake) { notice('The Guardian wakes once the stars fill the goal and every other rune is lit.'); return; }
    if (status.guardian.triedToday) { notice('The Guardian has spoken today. Try again next lesson.'); return; }

    const host = document.createElement('div');
    host.className = 'pg-host';
    const lastFocus = document.activeElement;
    const league = classData.questLevel || state.get('globalSelectedLeague') || '';
    session = {
        host,
        classData,
        status,
        band: challengeBand(league),
        extra: [],
        used: new Set(),
        challenge: null,
        results: [],
        questions: status.guardian.questions,
        toPass: status.guardian.toPass,
        finished: false,
        passed: false,
        growth: isGrowthClass(classData),
        turning: true,
        timer: 0,
        lastFocus,
        onKey: (e) => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
            if (e.key !== 'Tab') return;
            // Tab stays inside the scene.
            const stops = [...host.querySelectorAll('button')];
            const at = stops.indexOf(document.activeElement);
            e.preventDefault();
            stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus({ preventScroll: true });
        }
    };
    const own = session;
    const tier = stillStage() ? 'still' : detectLowPowerTier() ? 'lite' : 'full';
    const light = lightNow();
    // Every rune but the Guardian's own already glows.
    const runes = status.runes.map((r) => ({ ...r, met: r.id !== 'guardian' }));
    host.innerHTML = guardianSceneHtml(session, { tier, stage: stageHtml({ light, tier, runes, guardian: true }) });
    document.body.appendChild(host);
    host.addEventListener('click', onClick);
    document.addEventListener('keydown', session.onKey, true);
    host.querySelector('.pg-close').focus({ preventScroll: true });
    const [extra] = await Promise.all([loadForgeRiddles(classId, league), dressStage(host, { light }).then(() => {
        host.classList.add('is-live');
        host.querySelector('.pt-stage').classList.add('is-lit', 'is-guarded');
    })]);
    if (session !== own) return;
    session.extra = extra;
    nextChallenge();
    render();
    import('../audio.js').then(({ playSound }) => playSound('magic_chime')).catch(quietly('features/portalGuardian.js'));
}
