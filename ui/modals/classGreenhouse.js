// /ui/modals/classGreenhouse.js
// The Class Greenhouse: the WHOLE class, beside the Hero's Chronicle for each child.
// Opened from a class card in My Classes, the class roster and the Chronicle's class ribbon.
//
//   The class    a glass house with one plant for each child: who needs you first stands on the top
//                shelf. Beside it, one thing for the next lesson; press a plant and that child's own
//                card takes its place. The same space can show what to change, your notes, the
//                growth map and the numbers.
//   Next lesson  the plan in the order of a lesson: as they come in, while they work, who sits with
//                whom (guilds are never touched). Ticks are kept per laptop for the day.
//   Advice       the Gardener's Almanac (Elite AI, written once per class and shared school-wide in
//                daily_cache/greenhouse_<classId>_<counsel>, questions too), and the free ideas,
//                the ones picked for this class first.
//
// "Open the Chronicle" opens the child's own book on top: the Greenhouse steps back behind it and
// comes forward again when the Chronicle closes. The Chronicle's class ribbon leads back here, to
// that child's plant.
//
// Numbers: features/classGreenhouseCore.mjs (pure, tested), records: ui/modals/classGreenhouseData.js,
// what is drawn: ui/modals/greenhouseViews.js, plants: ui/modals/greenhouseArt.mjs,
// techniques: features/classGreenhousePlaybook.mjs. Styles: styles/desk.css, styles/class_greenhouse.css.

import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import { popIn, popAway } from '../windowMotion.js';
import { db, doc, getDoc, setDoc } from '../../firebase.js';
import { dataPath } from '../../utils/tenant.mjs';
import { canUseFeature } from '../../utils/subscription.js';
import { requireEliteAI } from '../../utils/upgradePrompt.js';
import { paintClassLogo } from '../classLogoRender.js';
import {
    almanacBrief, almanacQuestionTask, classHeadline, ALMANAC_COUNSELS, ALMANAC_SYSTEM_PROMPT
} from '../../features/classGreenhouseCore.mjs';
import { getTechnique } from '../../features/classGreenhousePlaybook.mjs';
import { findClass, loadRecords, readGreenhouse } from './classGreenhouseData.js';
import { showAnimatedModal, hideModal } from './base.js';
import { showToast } from '../effects.js';
import '../../styles/desk.css';
import '../../styles/class_greenhouse.css';
import { ensureDeskIcons } from '../deskIcons.mjs';
import { growIcon, growMark } from '../growIcons.mjs';
import {
    almanacPageHtml, almanacWaitHtml, classHtml, counselHtml, healthWord, ideasHtml, lessonHtml, loadingHtml, LOOKS,
    lookHtml, packetWindow, planTicks, progressText, sideHtml
} from './greenhouseViews.js';

const MODAL_ID = 'class-greenhouse-modal';
const TABS = [
    { id: 'class', label: 'The class', icon: 'sprout' },
    { id: 'lesson', label: 'Next lesson', icon: 'clipboard' },
    { id: 'counsel', label: 'Advice', icon: 'bulb' }
];
// Older links (and the guidebook) used five tabs; they land on the one that holds that content now.
const TAB_ALIASES = { overview: 'class', heroes: 'class', playbook: 'counsel', almanac: 'counsel' };

const view = {
    classId: null,
    tab: 'class',
    green: null,
    look: 'shelves',       // what the big space of the first tab shows (greenhouseViews.js#LOOKS)
    areaFilter: 'mine',
    packetId: null,
    packetFrom: null,      // the button that opened the packet: focus goes back to it
    spotId: null,          // the chosen child: their plant glows and their card is open
    almanacBusy: false,
    almanacLast: null,
    aiRound: null,         // the weekly AI reading round: { next, pending, read } (Elite), from noteAiReader.js
    asked: new Map(),      // classId → [{ question, content, createdAt }] asked this session
    unsubscribe: null,
    chronicleWatch: null
};

// ------------------------------------------------------------------ open / close

export async function openClassGreenhouse(classId, { tab = 'class', studentId = '' } = {}) {
    const classData = findClass(classId);
    if (!classData) {
        showToast('Choose one of your classes first.', 'info');
        return;
    }
    ensureShell();
    const modal = document.getElementById(MODAL_ID);
    const wanted = TAB_ALIASES[tab] || (TABS.some((t) => t.id === tab) ? tab : 'class');
    view.spotId = studentId || null;

    // Already open on this class, waiting behind the Chronicle: just step forward to the child.
    if (isOpen() && view.classId === classId && view.green) {
        modal.classList.remove('is-behind');
        view.tab = wanted;
        recompute();
        return;
    }

    view.classId = classId;
    view.tab = wanted;
    view.look = 'shelves';
    view.areaFilter = 'mine';
    view.green = null;
    closePacket();
    modal.classList.remove('is-behind');
    paintClassLogo(modal.querySelector('.cg-head__logo'), classData.logo || '🌱');
    modal.querySelector('.cg-head__name').textContent = classData.name || 'Class';
    modal.querySelector('.cg-head__line').textContent = 'Reading the last six weeks…';
    renderHealth(null);
    renderTabs();
    body().innerHTML = loadingHtml();
    showAnimatedModal(MODAL_ID);

    import('../../db/listeners.js').then(({ ensureHeroChronicleNotesListener }) => ensureHeroChronicleNotesListener()).catch(quietly('ui/modals/classGreenhouse.js'));
    view.unsubscribe?.();
    let pending = null;
    view.unsubscribe = state.subscribe(['allHeroChronicleNotes', 'allStudentScores', 'allStudents'], () => {
        clearTimeout(pending);
        pending = setTimeout(() => { if (isOpen() && view.classId === classId) recompute({ keepScroll: true }); }, 400);
    });

    try {
        await loadRecords(classId);
    } catch (err) {
        console.warn('Greenhouse: could not read every record, using what is on this laptop.', err);
    }
    if (view.classId !== classId) return;
    recompute();
    showReadingRound(classId);
}

/** Elite: when the next deep reading of the notes will run, and how many notes wait for it. No AI call here. */
function showReadingRound(classId) {
    if (!canUseFeature('eliteAI')) return;
    import('./noteAiReader.js')
        .then((m) => m.readingRoundStatus())
        .then((st) => {
            if (!st?.eligible || view.classId !== classId) return;
            view.aiRound = { next: st.pending ? st.nextLabel : '', pending: st.pending };
            if (isOpen() && view.tab === 'class' && view.look === 'notes') renderPanel({ keepScroll: true });
        })
        .catch(quietly('ui/modals/classGreenhouse.js'));
}

function closeGreenhouse() {
    closePacket();
    view.unsubscribe?.();
    view.unsubscribe = null;
    view.chronicleWatch?.disconnect();
    view.chronicleWatch = null;
    document.getElementById(MODAL_ID)?.classList.remove('is-behind');
    hideModal(MODAL_ID);
}

function isOpen() {
    const modal = document.getElementById(MODAL_ID);
    return modal && !modal.classList.contains('hidden');
}

function body() {
    return document.getElementById('class-greenhouse-body');
}

function recompute({ keepScroll = false } = {}) {
    view.green = readGreenhouse(view.classId);
    const g = view.green;
    const line = document.querySelector(`#${MODAL_ID} .cg-head__line`);
    if (line) line.textContent = classHeadline(g);
    renderHealth(g.lessons.all >= 3 ? g.classReading.health : null); // two lessons say nothing about a class yet
    renderTabs();
    renderPanel({ keepScroll, animate: !keepScroll });
}

// ------------------------------------------------------------------ the hand-off to the Chronicle

/** The child's own book opens on top; the Greenhouse steps back and returns when it closes. */
function openChronicle(studentId, { oracle = false } = {}) {
    const modal = document.getElementById(MODAL_ID);
    modal?.classList.add('is-behind');
    view.spotId = studentId;
    import('./hero.js')
        .then((m) => {
            m.openHeroChronicleModal(studentId, { tab: oracle ? 'oracle' : 'notes' });
            watchChronicle();
        })
        .catch(() => modal?.classList.remove('is-behind'));
}

function watchChronicle() {
    const chronicle = document.getElementById('hero-chronicle-modal');
    if (!chronicle) {
        document.getElementById(MODAL_ID)?.classList.remove('is-behind');
        return;
    }
    view.chronicleWatch?.disconnect();
    view.chronicleWatch = new MutationObserver(() => {
        if (!chronicle.classList.contains('hidden')) return;
        view.chronicleWatch?.disconnect();
        view.chronicleWatch = null;
        const modal = document.getElementById(MODAL_ID);
        modal?.classList.remove('is-behind');
        // Notes written in the Chronicle change the class reading: show it fresh.
        if (isOpen()) recompute({ keepScroll: true });
    });
    view.chronicleWatch.observe(chronicle, { attributes: true, attributeFilter: ['class'] });
}

// ------------------------------------------------------------------ shell

function ensureShell() {
    ensureDeskIcons();
    if (document.getElementById(MODAL_ID)) return;
    const el = document.createElement('div');
    el.id = MODAL_ID;
    el.className = 'gh-overlay cg-overlay hidden'; // gh-overlay: the look of its tooltips (ui/questTipsCard.js)
    el.innerHTML = `
        <div class="cg-shell pop-in" role="dialog" aria-modal="true" aria-labelledby="cg-title">
            <header class="cg-head">
                <span class="cg-head__logo dk-seat" aria-hidden="true"></span>
                <div class="cg-head__text">
                    <h2 id="cg-title"><span class="cg-head__name">Class</span><span class="cg-head__health"></span></h2>
                    <p class="cg-head__line"></p>
                </div>
                <nav class="cg-tabs" role="tablist" aria-label="Class Greenhouse"></nav>
                <button type="button" class="cg-close" aria-label="Close the Class Greenhouse">${growMark('close')}</button>
            </header>
            <main id="class-greenhouse-body" class="cg-body" tabindex="-1"></main>
            <div class="cg-layer" hidden></div>
        </div>`;
    document.body.appendChild(el);

    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('submit', onSubmit);
    el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            if (view.packetId) closePacket();
            else closeGreenhouse();
        }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-gh-student][role="button"]')) {
            e.preventDefault();
            pickChild(e.target.dataset.ghStudent);
        }
    });
    el.addEventListener('mousedown', (e) => { if (e.target === el) closeGreenhouse(); });
}

function onClick(e) {
    if (e.target.classList?.contains('cg-layer')) return closePacket();
    const t = e.target.closest('button, [data-gh-student]');
    if (!t) return;
    const d = t.dataset;
    if (t.classList.contains('cg-close')) return closeGreenhouse();
    if (d.ghTab) return switchTab(d.ghTab);
    if (d.ghLook) return switchLook(d.ghLook);
    if (d.ghArea) { view.areaFilter = d.ghArea; showIdeas(); return; }
    if (d.ghIdeas != null) { view.almanacLast = null; showIdeas(); return; }
    if (d.ghPacket) return openPacket(d.ghPacket, t);
    if (d.ghClosePacket != null) return closePacket();
    if (d.ghCounsel) return askAlmanac(d.ghCounsel, { fresh: d.ghFresh === '1' });
    if (d.ghQuestionFresh) return askClassQuestion(d.ghQuestionFresh, { fresh: true });
    if (d.ghAsked) {
        const a = (view.asked.get(view.classId) || [])[Number(d.ghAsked)];
        if (a) showAlmanacPage({ classId: view.classId, counselId: 'question', question: a.question, content: a.content, createdAt: a.createdAt, stale: false });
        return;
    }
    if (d.ghCopyPlan != null) return copyPlan();
    if (d.ghUnpick != null) return pickChild(null);
    if (d.ghChronicle) return openChronicle(d.ghChronicle);
    if (d.ghOracle) return openChronicle(d.ghOracle, { oracle: true });
    // On the first tab a child's card opens beside the plants; elsewhere a name opens the Chronicle.
    if (d.ghStudent) return view.tab === 'class' ? pickChild(d.ghStudent) : openChronicle(d.ghStudent);
}

function onChange(e) {
    const box = e.target.closest('[data-gh-tick]');
    if (!box) return;
    setTick(box.dataset.ghTick, box.checked);
    const line = document.querySelector(`#${MODAL_ID} .cg-progress`);
    if (line && view.green) line.textContent = progressText(view.green.plan, readTicks());
    renderTabs();
}

function onSubmit(e) {
    const form = e.target.closest('.cg-ask');
    if (!form) return;
    e.preventDefault();
    const q = form.querySelector('input')?.value.trim();
    if (q) askClassQuestion(q);
}

function switchTab(tab) {
    if (tab === view.tab) return;
    view.tab = tab;
    renderTabs();
    renderPanel({ animate: true });
}

/** Another look at the class: only the big space changes, the card beside it stays. */
function switchLook(look) {
    if (!view.green || !LOOKS.some((l) => l.id === look)) return;
    view.look = look;
    const space = body().querySelector('.cg-look');
    if (!space) return;
    body().querySelector('.cg-panel')?.classList.remove('is-entering'); // the plants sprout once, when the house opens
    space.className = `cg-look cg-look--${look} is-entering`;
    space.setAttribute('aria-label', LOOKS.find((l) => l.id === look).label);
    space.innerHTML = lookHtml(view.green, view);
    if (matchMedia('(max-width: 860px)').matches) space.scrollIntoView({ block: 'start' }); // it sits under the card there
    body().querySelectorAll('[data-gh-look]').forEach((b) => {
        const on = b.dataset.ghLook === look;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
    });
}

/** Choose a child (or nobody): their plant or face glows and their card opens beside it. */
function pickChild(id) {
    if (!view.green) return;
    view.spotId = id;
    const root = body().querySelector('.cg-class');
    if (!root) return;
    root.classList.toggle('has-child', !!id);
    root.querySelectorAll('.cg-plant, .cg-dot').forEach((p) => {
        const on = p.dataset.ghStudent === id;
        p.classList.toggle('is-picked', on);
        if (p.matches('.cg-plant')) p.setAttribute('aria-pressed', String(on));
    });
    const side = root.querySelector('.cg-side');
    side.innerHTML = sideHtml(view.green, view);
    side.classList.remove('is-entering');
    void side.offsetWidth;
    side.classList.add('is-entering');
}

function renderTabs() {
    const nav = document.querySelector(`#${MODAL_ID} .cg-tabs`);
    if (!nav) return;
    const ticks = readTicks();
    const left = view.green ? planTicks(view.green.plan).filter((id) => !ticks[id]).length : 0;
    nav.innerHTML = TABS.map((t) => `
        <button type="button" role="tab" class="cg-tab${view.tab === t.id ? ' is-on' : ''}" data-gh-tab="${t.id}" aria-selected="${view.tab === t.id}">${growIcon(t.icon)}<span>${t.label}</span>${t.id === 'lesson' && left ? `<b aria-label="${left} still to do">${left}</b>` : ''}</button>`).join('');
}

const SCROLLERS = '.cg-sheet, .cg-step__body, .cg-page, .cg-shelves, .cg-steps';

function renderPanel({ keepScroll = false, animate = false } = {}) {
    const el = body();
    const g = view.green;
    if (!el || !g) return;
    const scrolls = keepScroll ? [el.scrollTop, ...[...el.querySelectorAll(SCROLLERS)].map((x) => x.scrollTop)] : null;
    const draft = keepScroll ? document.getElementById('gh-ask-input')?.value : '';
    const html = view.tab === 'lesson' ? lessonHtml(g, readTicks())
        : view.tab === 'counsel' ? counselHtml(g, view, { elite: canUseFeature('eliteAI'), asked: view.asked.get(view.classId) || [] })
            : classHtml(g, view);
    el.innerHTML = `<section class="cg-panel${animate ? ' is-entering' : ''}" role="tabpanel">${html}</section>`;
    if (view.tab === 'counsel' && view.almanacLast?.classId === view.classId) showAlmanacPage(view.almanacLast);
    if (draft && document.getElementById('gh-ask-input')) document.getElementById('gh-ask-input').value = draft;
    el.scrollTop = 0;
    if (scrolls) {
        el.scrollTop = scrolls[0];
        el.querySelectorAll(SCROLLERS).forEach((x, i) => { x.scrollTop = scrolls[i + 1] || 0; });
    }
}

// ------------------------------------------------------------------ next lesson

function tickKey() {
    const d = new Date();
    return `gcq_greenhouse_ticks_${view.classId}_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function readTicks() {
    try { return JSON.parse(localStorage.getItem(tickKey()) || '{}'); } catch { return {}; }
}

function setTick(id, on) {
    const ticks = readTicks();
    if (on) ticks[id] = 1; else delete ticks[id];
    try { localStorage.setItem(tickKey(), JSON.stringify(ticks)); } catch { /* ticks are a per-laptop nicety */ }
}

function planText(g) {
    const classData = findClass(view.classId);
    const p = g.plan;
    const lines = [`${classData?.name || 'Class'}: next lesson (Class Greenhouse)`];
    const move = p.classMove ? getTechnique(p.classMove.technique) : null;
    if (move) lines.push('', `Whole-class move: ${move.title}. ${move.how}`);
    if (p.focus.length) lines.push('', 'Tend first:', ...p.focus.map((f) => `- ${f.action}`));
    if (p.spotlight.length) lines.push('', 'Catch them shining:', ...p.spotlight.map((x) => `- ${x.first}`));
    if (p.welcome.length) lines.push('', 'Welcome back:', ...p.welcome.map((x) => `- ${x.first}`));
    if (p.catchUps.length) lines.push('', 'Catch-up papers:', ...p.catchUps.map((x) => `- ${x.first}: ${x.papers.join(', ')}`));
    if (p.followUps.length) lines.push('', 'Follow up:', ...p.followUps.map((f) => `- ${f.first}: ${f.label.toLowerCase()} (${f.daysAgo} days ago)`));
    if (p.noteGroups.length) lines.push('', 'Small groups:', ...p.noteGroups.map((gr) => `- ${gr.label}: ${gr.members.map((m) => m.first).join(', ')}`));
    if (p.buddies.length) lines.push('', 'Buddies:', ...p.buddies.map((b) => `- ${b.helper.first} with ${b.child.first}`));
    if (p.keepApart.length) lines.push('', 'Keep apart:', ...p.keepApart.map((k) => `- ${k.a.first} / ${k.b.first}`));
    if (p.hooks.length) lines.push('', 'Lesson hooks:', ...p.hooks.map((h) => `- ${h.label}: ${h.words.join(', ')}`));
    if (p.crews) lines.push('', 'Crews for one activity:', ...p.crews.map((c) => `- ${c.label}: ${c.members.map((m) => m.first).join(', ')}`));
    if (p.pairs) lines.push('', 'Partners:', ...p.pairs.map((pair) => `- ${pair.map((m) => m.first).join(' + ')}`));
    return lines.join('\n');
}

async function copyPlan() {
    if (!view.green) return;
    try {
        await navigator.clipboard.writeText(planText(view.green));
        showToast('Next-lesson plan copied.', 'success');
    } catch {
        showToast('Could not copy on this computer.', 'error');
    }
}

// ------------------------------------------------------------------ advice: the Almanac and the ideas

function showIdeas() {
    const page = document.querySelector(`#${MODAL_ID} .cg-page`);
    if (!page || !view.green) return;
    markCounsel(null);
    const strip = page.querySelector('.cg-filters')?.scrollLeft || 0;
    page.innerHTML = ideasHtml(view.green, view);
    page.scrollTop = 0;
    page.querySelector('.cg-filters').scrollLeft = strip;
}

function markCounsel(counselId) {
    document.querySelectorAll(`#${MODAL_ID} .cg-counsel`).forEach((b) => b.classList.toggle('is-chosen', b.dataset.ghCounsel === counselId));
}

/** Same words, same key on every computer: a repeated question opens the stored answer. */
function questionKey(question) {
    const s = String(question || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    let h = 5381;
    for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
}

async function writeAlmanac(task, closing) {
    const classData = findClass(view.classId);
    const { callGeminiApi } = await import('../../api.js');
    const brief = almanacBrief(view.green, { className: classData?.name || '', level: classData?.questLevel || '' });
    const content = String(await callGeminiApi(
        `${ALMANAC_SYSTEM_PROMPT}\n\n${task}`,
        `Here is the class summary:\n\n${brief}\n\n${closing}`,
        { maxTokens: 1100, timeoutMs: 50000 }
    ) || '').trim();
    if (!content) throw new Error('empty');
    return content;
}

function almanacWait(text, failed = false) {
    const page = document.querySelector(`#${MODAL_ID} .cg-page`);
    if (page) page.innerHTML = almanacWaitHtml(text, failed);
}

async function askAlmanac(counselId, { fresh = false } = {}) {
    if (!requireEliteAI({ feature: "The Gardener's Almanac" })) return;
    if (view.almanacBusy || !view.green) return;
    const counsel = ALMANAC_COUNSELS.find((c) => c.id === counselId);
    if (!counsel) return;
    const classId = view.classId;
    markCounsel(counselId);
    const fingerprint = view.green.fingerprint;
    const ref = counselDocRef(classId, counselId);
    view.almanacBusy = true;
    try {
        if (!fresh) {
            almanacWait('Turning to the right page…');
            const snap = await getDoc(ref).catch(() => null);
            const data = snap?.exists?.() ? snap.data() : null;
            if (data?.content) {
                showAlmanacPage({ classId, counselId, content: data.content, createdAt: data.createdAt, stale: data.fingerprint !== fingerprint });
                return;
            }
        }
        almanacWait('The Almanac is reading the whole class…');
        const content = await writeAlmanac(counsel.task, `Write "${counsel.label}" now.`);
        const createdAt = Date.now();
        await setDoc(ref, {
            type: 'class_greenhouse', classId, counsel: counselId, content, fingerprint, createdAt,
            writtenFor: state.get('currentTeacherName') || ''
        }).catch((e) => console.warn('Almanac page could not be shared:', e?.message));
        if (view.classId === classId) showAlmanacPage({ classId, counselId, content, createdAt, stale: false });
    } catch (err) {
        console.error('Almanac error:', err);
        if (view.classId === classId) almanacWait('The Almanac could not be written right now. Try again in a little while.', true);
    } finally {
        view.almanacBusy = false;
    }
}

async function askClassQuestion(question, { fresh = false } = {}) {
    if (!requireEliteAI({ feature: "The Gardener's Almanac" })) return;
    if (view.almanacBusy || !view.green) return;
    const q = String(question || '').trim().slice(0, 300);
    if (!q) return;
    const classId = view.classId;
    const fingerprint = view.green.fingerprint;
    const ref = doc(db, dataPath('daily_cache'), `greenhouse_${classId}_q_${questionKey(q)}`);
    view.almanacBusy = true;
    markCounsel(null);
    try {
        let content = null;
        let createdAt = null;
        let stale = false;
        if (!fresh) {
            almanacWait('Looking for an answer someone already has…');
            const snap = await getDoc(ref).catch(() => null);
            const data = snap?.exists?.() ? snap.data() : null;
            if (data?.content) {
                content = data.content;
                createdAt = data.createdAt;
                stale = data.fingerprint !== fingerprint;
            }
        }
        if (!content) {
            almanacWait('The Almanac is thinking about your class…');
            content = await writeAlmanac(almanacQuestionTask(q), 'Answer the question now.');
            createdAt = Date.now();
            await setDoc(ref, {
                type: 'class_greenhouse', classId, counsel: 'question', question: q, content, fingerprint, createdAt,
                writtenFor: state.get('currentTeacherName') || ''
            }).catch((e) => console.warn('Almanac answer could not be shared:', e?.message));
        }
        const list = (view.asked.get(classId) || []).filter((a) => a.question !== q);
        list.unshift({ question: q, content, createdAt });
        view.asked.set(classId, list.slice(0, 4));
        if (view.classId === classId) {
            view.almanacLast = { classId, counselId: 'question', question: q, content, createdAt, stale };
            if (view.tab === 'counsel') renderPanel(); // the question joins "Asked today" and its page opens
        }
    } catch (err) {
        console.error('Almanac question error:', err);
        if (view.classId === classId) almanacWait('The Almanac could not answer right now. Try again in a little while.', true);
    } finally {
        view.almanacBusy = false;
    }
}

function showAlmanacPage(entry) {
    view.almanacLast = entry;
    const page = document.querySelector(`#${MODAL_ID} .cg-page`);
    if (!page || view.tab !== 'counsel' || entry.classId !== view.classId) return;
    markCounsel(entry.counselId);
    page.innerHTML = almanacPageHtml(entry, view.green);
    page.scrollTop = 0;
}

/** Preview pages only: a finished page without asking anything. */
export function previewAlmanacPage(counselId, content, { stale = false } = {}) {
    showAlmanacPage({ classId: view.classId, counselId, content, createdAt: Date.now(), stale });
}

// ------------------------------------------------------------------ seed packets

function openPacket(id, from = null) {
    const t = getTechnique(id);
    const layer = document.querySelector(`#${MODAL_ID} .cg-layer`);
    if (!t || !layer) return;
    view.packetId = id;
    view.packetFrom = from;
    layer.innerHTML = packetWindow(t);
    layer.hidden = false;
    popIn(layer);
    layer.querySelector('[data-gh-close-packet]')?.focus({ preventScroll: true });
}

function closePacket() {
    const layer = document.querySelector(`#${MODAL_ID} .cg-layer`);
    if (layer && !layer.hidden) popAway(layer, { then: () => { layer.hidden = true; layer.innerHTML = ''; } });
    if (view.packetId && view.packetFrom?.isConnected) view.packetFrom.focus({ preventScroll: true });
    view.packetId = null;
    view.packetFrom = null;
}

function counselDocRef(classId, counselId) {
    return doc(db, dataPath('daily_cache'), `greenhouse_${classId}_${counselId}`);
}

/** One word for the class beside its name; the number behind it is with the stars and papers. */
function renderHealth(health) {
    const el = document.querySelector(`#${MODAL_ID} .cg-head__health`);
    if (!el) return;
    el.textContent = healthWord(health);
    el.dataset.mood = health == null ? '' : health >= 55 ? 'good' : 'care';
}
