// /ui/modals/emberOaths.js — Ember Oaths (lazy). The class's promises as lanterns under the Campfire's own night:
// a wall with one lantern per child, and one paper page beside it that shows the next useful thing or the promise
// you tapped (check-in, moments, keep). Choosing, a kept promise and the family note each take the whole window.
import { heroFaceAttr } from '../core/heroFace.mjs';
import '../../styles/chronicle.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import { OPEN_MS, stillWindows } from '../windowMotion.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import '../../features/campfire/emberOaths.css';
import * as state from '../../state.js';
import { db, doc, updateDoc } from '../../firebase.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getLocalIsoDateString as isoToday } from '../../utils.js';
import { getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { getLeagueBand } from '../../features/languageScaffolds.mjs';
import { suggestOaths, buildOathSuggestions, oathTemplates, evaluateOathEvidence, emberStory, emberTarget, oathDate, CATEGORY_META, QUICK_MOMENTS, CLASS_PROMISES, nextChildWithoutOath } from '../../features/emberOathCore.mjs';
import { emberSigns, LENS_KINDS, matchesLens } from '../../features/oathSuggestCore.mjs';
import { INTERESTS, SPIRITS, oathTitle, spiritForKey, detectInterests } from '../../features/oathForge.mjs';
import { classCalendar } from '../../features/oathCalendarLive.js';
import { classDay, classDayLine, lessonForMoment, oathTime, oathTimeLabel, planOathTime, sayDay, sayDayShort } from '../../features/oathCalendar.mjs';
import { cleanCampfireText } from '../../features/heroCampfireCore.mjs';
import { getGuildById } from '../../features/guilds.js';
import * as oathActions from '../../db/actions/emberOaths.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
const { loadEmberOaths } = oathActions;
import { showAnimatedModal, hideModal, showModal } from './base.js';
import { showToast } from '../effects.js';
import { emptyStateHtml } from '../emptyStateView.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { oathPerkFor, rankFor, nextRank } from '../../features/oathStarPath.mjs';
import { figureCompletedBy } from '../../features/campfireConstellation.mjs';
import { personalSkyMarkup, perkMarkup, rankLadderMarkup, countUpGifts } from '../../features/campfire/oathStarPathView.js';
import { keptStarMarkup } from '../../features/campfire/keptStarArt.js';
import { diarySign } from '../../features/diarySigns.mjs';
import { paintNight } from '../../features/campfire/nightArt.js';

const MODAL_ID = 'ember-oaths-modal';
const KEPT_NOTE = 'The Star-Ember is in their Satchel. Bonus stars count for this month, never for today.';
// Today's check-in answers one question: "Did you keep your promise today?" Only 🔥 lights an ember; the others never take one away.
const SIGN = { 'fa-arrow-left': 'left', 'fa-arrow-right': 'right', 'fa-arrows-rotate': 'again', 'fa-calendar-day': 'day', 'fa-check': 'check', 'fa-envelope': 'letter', 'fa-eye': 'eye', 'fa-filter': 'sift', 'fa-fire': 'flame', 'fa-leaf': 'sprout', 'fa-moon': 'moon', 'fa-paper-plane': 'send', 'fa-pen': 'pen', 'fa-plus': 'plus', 'fa-seedling': 'sprout', 'fa-star': 'star', 'fa-wand-magic-sparkles': 'wand' };
const icon = name => !SIGN[name] ? '<i class="fas ' + name + '" aria-hidden="true"></i>' : '<i class="eo-ico" aria-hidden="true">' + diarySign(SIGN[name]) + '</i>';
const CHECK_IN_QUESTION = 'Did you keep your promise today?';
const MOODS = [['flame', '🔥', 'Yes, I tried'], ['candle', '🕯️', 'A little'], ['moon', '🌙', 'Not today']];
const FEELINGS = [['🌱', 'Growing'], ['✨', 'Proud'], ['💪', 'Stronger'], ['😊', 'Happy']];
const prettyDate = iso => { const d = new Date(String(iso) + 'T12:00:00'); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const HUES = ['#f97316', '#8b5cf6', '#0ea5e9', '#10b981', '#ec4899', '#f59e0b', '#6366f1', '#14b8a6'];
const FLAME = '<svg class="eo-flame" viewBox="0 0 48 64" aria-hidden="true"><path class="eo-flame__outer" d="M25 1C38 20 47 29 43 43 39 60 13 65 5 47-2 30 16 23 16 12c6 5 8 9 7 14C30 17 30 9 25 1Z"/><path class="eo-flame__mid" d="M25 20c10 13 14 20 9 29-5 10-20 9-23-1-3-11 9-17 10-23l4 10c4-5 3-9 0-15Z"/><path class="eo-flame__core" d="M24 37c4 7 10 11 5 16-5 6-13 1-11-5 1-4 5-6 6-11Z"/></svg>';

const firstName = name => String(name || '').trim().split(/\s+/)[0] || 'this hero';

function avatarHtml(student, size = 'md') {
    const guild = getGuildById(student?.guildId);
    const hue = guild?.primary || HUES[[...String(student?.name || '?')].reduce((n, c) => n + c.charCodeAt(0), 0) % HUES.length];
    const inner = student?.avatar ? '<img src="' + esc(student.avatar) + '" alt="" loading="lazy">' : '<span>' + esc((student?.name || '?').charAt(0).toUpperCase()) + '</span>';
    return '<span class="eo-avatar eo-avatar--' + size + '"' + (student?.avatar ? '' : heroFaceAttr(student?.id)) + ' style="--ring:' + esc(hue) + '">' + inner + '</span>';
}
function categoryChip(category) {
    const meta = CATEGORY_META[category] || { icon: '✨', label: 'Promise', hue: 'amber' };
    return '<span class="eo-chip eo-chip--' + meta.hue + '"><span aria-hidden="true">' + meta.icon + '</span>' + esc(meta.label) + '</span>';
}
/** The poetic name and spirit of a stored promise (derived from its template, so nothing new is stored). */
function oathName(oath) {
    const key = String(oath?.templateId || '').replace(/^(early|junior|mid|upper|exam)_/, '');
    return { title: oath?.templateId === 'custom' ? 'In Their Own Words' : oathTitle({ templateId: oath?.templateId, category: oath?.category, text: oath?.text, target: oath?.target, seed: oath?.studentId }),
        spirit: oath?.templateId === 'custom' ? 'own' : spiritForKey(key) };
}
/** The days a promise was kept, newest first (story) or oldest first (kept celebration). */
function storyList(days, newestFirst, empty) {
    const lines = emberStory(days);
    if (!lines.length) return empty ? '<ol class="eo-timeline"><li class="eo-tl-empty">' + empty + '</li></ol>' : '';
    return '<ol class="eo-timeline">' + (newestFirst ? lines.reverse() : lines).map(l => '<li><span class="eo-tl-icon" aria-hidden="true">' + esc(l.icons) + '</span><span class="eo-tl-text">' + esc(l.text) + '</span><time>' + esc(prettyDate(l.date)) + '</time></li>').join('') + '</ol>';
}
function emberRow(count, target, big = false) {
    const total = Math.max(1, Math.min(12, target));
    return '<span class="eo-embers' + (big ? ' is-big' : '') + '" role="img" aria-label="' + Math.min(count, total) + ' of ' + total + ' embers lit">' +
        Array.from({ length: total }, (_, i) => '<i class="' + (i < count ? 'is-lit' : '') + '" style="--i:' + i + '"></i>').join('') + '</span>';
}
// ─── Modal shell (built once, animated like every other app modal) ────────────
function ensureShell() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'eo-modal fixed inset-0 z-[80] flex items-center justify-center hidden';
    modal.innerHTML = '<div class="eo-shell pop-in" role="dialog" aria-modal="true" aria-labelledby="eo-title">' +
        '<span class="eo-night" aria-hidden="true"><canvas class="cf-sky"></canvas><canvas class="cf-landscape"></canvas><span class="eo-dusk"></span><span class="eo-twinkle"></span></span>' +
        '<header class="eo-head"><span class="eo-head-flame" aria-hidden="true">' + FLAME + '</span><div class="eo-head-words"><h2 id="eo-title">Ember Oaths</h2><p class="eo-head-sub"></p></div>' +
        '<div class="eo-day"></div><div class="eo-stats"></div>' +
        '<button type="button" class="gcq-close" data-close aria-label="Close">' + diarySign('close') + '</button></header>' +
        '<div class="eo-view" aria-live="polite"></div><p class="eo-error" role="alert" hidden></p></div>';
    document.body.append(modal);
    return modal;
}

let session = null; // the one open board

export async function openOathBoard(classId, { checkInOnly = false, studentId = null, preview = null } = {}) {
    // `preview` (campfire-preview.html only) swaps Firestore for an in-memory api.
    const api = preview?.api || oathActions;
    api.oathContext();
    const c = state.get('allTeachersClasses').find(item => item.id === classId);
    if (!c) throw new Error('Choose your class first.');
    session?.dispose();
    const modal = ensureShell();
    const shell = modal.querySelector('.eo-shell'), view = modal.querySelector('.eo-view'), error = modal.querySelector('.eo-error');
    const band = getLeagueBand(c.questLevel), early = band === 'early';
    const roster = state.get('allStudents').filter(s => s.classId === classId && (!studentId || s.id === studentId))
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const facts = new Map();
    let stop = () => {};
    let local = [], screen = 'board', busy = false, closed = false, focusId = null, choosing = null, filter = 'all';
    let asking = false; // the check-in round: after an answer the page turns to the next child by itself
    const previousFocus = document.activeElement;

    modal.querySelector('.eo-head-sub').textContent = c.name + (checkInOnly ? ' · Campfire check-ins' : '');
    shell.dataset.band = band;
    // Weak laptops keep the look and lose the endless loops (flicker, floating embers, glowing pulses).
    shell.classList.toggle('is-lite', (() => { try { return detectLowPowerTier(); } catch { return false; } })());

    const activeFor = id => local.find(o => o.studentId === id && o.status === 'active');
    const keptFor = id => local.filter(o => o.studentId === id && o.status === 'kept');
    const resultFor = oath => evaluateOathEvidence(oath, facts.get(oath.id) || { awards: state.get('allAwardLogs'), writtenScores: state.get('allWrittenScores'), today: isoToday() });
    // The class's real lessons (features/oathCalendar.mjs). On a day without one, a check-in belongs to the last lesson.
    const cal = classCalendar(classId), day = classDay(isoToday(), cal);
    const lessonOf = oath => lessonForMoment(oath, day);
    const question = day.meets ? CHECK_IN_QUESTION : 'Did you keep your promise last lesson?';
    const timeOf = oath => oathTime(oath, isoToday(), cal);
    const checkedToday = oath => { const lesson = lessonOf(oath); return !lesson || (oath.checkIns || []).some(ci => ci.date === lesson); };
    // The next lesson, as a leaf of the calendar: the first thing a promise's time depends on.
    const leaf = day.next ? new Date(day.next + 'T12:00:00') : null;
    modal.querySelector('.eo-day').innerHTML = (leaf ? '<span class="eo-leaf" aria-hidden="true"><small>' + leaf.toLocaleDateString('en-GB', { month: 'short' }) + '</small><b>' + leaf.getDate() + '</b></span>' : '') +
        '<span>' + esc(classDayLine(day) || (day.next ? 'Next lesson: ' + sayDay(day.next) : '')) + '</span>';
    // The live award listener only holds this month's stars. A virtue promise begun last month (or a quiz
    // promise) reads its full window once, so the board, the story and the Campfire agree on "ready".
    const monthStart = isoToday().slice(0, 8) + '01';
    async function hydrateFacts() {
        const stale = local.filter(o => o.status === 'active' && !facts.has(o.id) && (o.evidenceRule === 'quiz' || (o.evidenceRule === 'virtue' && o.startDate < monthStart)));
        if (!stale.length) return;
        await Promise.all(stale.map(o => api.getOathFacts(o).then(f => { facts.set(o.id, f); }).catch(quietly('ui/modals/emberOaths.js'))));
        if (closed) return;
        if (!busy && screen === 'board') { places = null; renderBoard(); } else renderStats();
    }

    function renderStats() {
        if (screen === 'loading') { modal.querySelector('.eo-stats').innerHTML = ''; return; }
        const growing = roster.filter(s => activeFor(s.id)).length;
        const ready = roster.filter(s => { const o = activeFor(s.id); return o && resultFor(o).ready; }).length;
        const kept = local.filter(o => o.status === 'kept').length;
        modal.querySelector('.eo-stats').innerHTML = '<span class="eo-stat">' + icon('fa-fire') + '<b>' + growing + '</b> of ' + roster.length + ' lit</span>' +
            '<span class="eo-stat">' + icon('fa-star') + '<b>' + kept + '</b> kept</span>' + (ready ? '<span class="eo-stat is-ready"><b>' + ready + '</b> ready</span>' : '');
    }
    /** Swap the view. A new screen glides in from the top; a live refresh of the same screen swaps quietly in place. */
    function setView(html, name, { animate = name !== screen } = {}) {
        const top = view.scrollTop;
        screen = name; view.innerHTML = html;
        if (animate) {
            view.scrollTop = 0;
            view.classList.remove('is-entering'); void view.offsetWidth; view.classList.add('is-entering');
        } else view.scrollTop = top;
        shell.dataset.screen = name;
        renderStats();
    }
    /** The lantern wall with its page. The wall stays where it is; only the page turns. */
    function showCamp(name, page, key) {
        const camp = view.querySelector('.eo-camp');
        if (!camp) {
            setView('<div class="eo-camp' + (roster.length === 1 ? ' is-solo' : '') + '"><section class="eo-wall" aria-label="Every hero\u2019s lantern">' + wallHtml() + '</section><section class="eo-page" data-key="' + esc(key) + '">' + page + '</section></div>', name);
            markOpen(view);
            return;
        }
        const sheet = camp.querySelector('.eo-page'), lamps = camp.querySelector('.eo-lamps'), at = lamps?.scrollTop || 0, sheetAt = sheet.scrollTop;
        const turns = sheet.dataset.key !== key, open = !turns && sheet.querySelector('details')?.open;
        screen = name; shell.dataset.screen = name;
        view.classList.remove('is-entering');
        patchWall(camp.querySelector('.eo-wall'));
        const fresh = camp.querySelector('.eo-lamps'); if (fresh) fresh.scrollTop = at;
        sheet.dataset.key = key; sheet.innerHTML = page;
        if (open) sheet.querySelector('details').open = true;
        sheet.scrollTop = turns ? 0 : sheetAt;
        if (turns) { view.scrollTop = 0; sheet.classList.remove('is-turning'); void sheet.offsetWidth; sheet.classList.add('is-turning'); }
        renderStats();
    }
    async function work(fn) {
        if (busy || closed) return;
        busy = true; shell.setAttribute('aria-busy', 'true'); error.hidden = true;
        try { await fn(); }
        catch (e) { if (!closed) { error.textContent = e.message || 'Could not save this change. Please try again.'; error.hidden = false; } }
        finally { busy = false; shell.removeAttribute('aria-busy'); }
    }

    /** While the promises load: the class's own faces on unlit cards, so nothing jumps when they arrive. */
    function skeletonHtml() {
        return '<div class="eo-camp"><section class="eo-wall" aria-hidden="true"><div class="eo-lamps">' + roster.map((s, i) => '<span class="eo-lamp is-unlit is-sketch" style="--i:' + i + '"><span class="eo-lamp-body">' + avatarHtml(s) + '</span><span class="eo-lamp-name">' + esc(firstName(s.name)) + '</span></span>').join('') +
            '</div></section><section class="eo-page"><p class="gcq-wait">' + icon('fa-spinner fa-spin') + ' Gathering promises…</p></section></div>';
    }

    // ─── Board ────────────────────────────────────────────────────────────────
    function moodButtons(oath, big = false) {
        const lesson = lessonOf(oath);
        if (!lesson) return '<p class="eo-muted eo-moods-wait">' + icon('fa-moon') + ' ' + (day.next ? 'Its first lesson is ' + esc(sayDay(day.next)) : 'The embers rest until the new year') + '</p>';
        const selected = oath.checkIns?.find(ci => ci.date === lesson)?.mood;
        return '<div class="eo-moods' + (big ? ' is-big' : '') + (selected ? ' is-done' : '') + '" role="group" aria-label="' + question + '">' + MOODS.map(([m, icon, label]) =>
            '<button type="button" data-check="' + esc(oath.id) + '" data-mood="' + m + '" aria-pressed="' + (selected === m) + '" title="' + label + '"><span aria-hidden="true">' + icon + '</span><small>' + label + '</small></button>').join('') + '</div>';
    }
    /** One child, one lantern. Unlit: no promise yet. The light grows with the embers; a star means it can be kept. */
    function lampHtml(student, i) {
        const oath = activeFor(student.id), kept = keptFor(student.id).length, r = oath ? resultFor(oath) : null;
        const mood = oath ? MOODS.find(([m]) => m === oath.checkIns?.find(ci => ci.date === lessonOf(oath))?.mood) : null;
        const line = !oath ? (kept ? 'Ready for a new promise' : 'No promise yet') : r.ready ? 'Ready to keep' : oath.text;
        const does = oath ? ' data-open="' + esc(oath.id) + '"' : checkInOnly ? ' disabled' : ' data-choose="' + esc(student.id) + '"';
        return '<button type="button" class="eo-lamp ' + (!oath ? 'is-unlit' : r.ready ? 'is-ready' : 'is-growing') + '"' + does +
            ' style="--i:' + i + ';--light:' + (oath ? (0.45 + 0.55 * Math.min(1, r.count / r.target)).toFixed(2) : 0) + '" title="' + esc(oath ? oath.text : 'Choose a promise for ' + student.name) + '">' +
            '<span class="eo-lamp-body">' + avatarHtml(student) + (r?.ready ? '<span class="eo-lamp-mark is-star">' + icon('fa-star') + '</span>' : mood ? '<span class="eo-lamp-mark" title="' + mood[2] + '">' + mood[1] + '</span>' : '') + '</span>' +
            '<span class="eo-lamp-name">' + esc(firstName(student.name)) + (kept ? '<small title="' + kept + ' kept">' + icon('fa-star') + kept + '</small>' : '') + '</span>' +
            (oath ? emberRow(r.count, r.target) : '') + '<span class="eo-lamp-line">' + esc(line) + '</span></button>';
    }
    let places = null; // a lantern keeps its place on the rope while the window is open
    let hung = []; // each lantern's markup as it hangs now
    /** Redraw only the lanterns that changed, so a tap never rebuilds twenty faces. */
    function patchWall(wall) {
        const before = hung, html = wallHtml(), lamps = wall.querySelector('.eo-lamps');
        const same = lamps && before.length === hung.length && before.length === lamps.children.length;
        if (!same) wall.innerHTML = html;
        else {
            hung.forEach((lamp, i) => { if (lamp !== before[i]) lamps.children[i].outerHTML = lamp; });
            const next = document.createElement('template'); next.innerHTML = tabsHtml();
            const tabs = wall.querySelector('.eo-tabs');
            if (tabs && next.content.firstChild) { if (tabs.outerHTML !== next.innerHTML) tabs.replaceWith(next.content); }
            else if (tabs || next.content.firstChild) wall.innerHTML = html;
        }
        markOpen(wall);
    }
    const markOpen = root => root.querySelectorAll('.eo-lamp').forEach(x => x.classList.toggle('is-open', Boolean(focusId) && x.dataset.open === focusId));
    function wallHtml() {
        const { waiting, ready, toCheck } = groups();
        if (filter === 'check' && !toCheck.length) filter = 'all';
        places ||= new Map(boardOrder(roster).map((s, i) => [s.id, i]));
        const shown = [...(filter === 'waiting' ? waiting : filter === 'ready' ? ready : filter === 'check' ? toCheck : roster)].sort((a, b) => places.get(a.id) - places.get(b.id));
        const empty = filter === 'ready' ? 'No promise is ready yet. Embers grow with every lesson.' : filter === 'waiting' ? 'Every hero has a promise.' : 'No students in this class yet.';
        hung = shown.map(lampHtml);
        return tabsHtml() + (hung.length ? '<div class="eo-lamps">' + hung.join('') + '</div>' : '<div class="eo-empty-state">' + icon('fa-seedling') + '<p>' + empty + '</p></div>');
    }
    function tabsHtml() {
        const { waiting, ready, toCheck } = groups();
        const tabs = [['all', 'Everyone', roster.length], ['ready', 'Ready to keep', ready.length], ['check', 'Not asked yet', toCheck.length], ['waiting', 'No promise yet', waiting.length]]
            .filter(([key, , n]) => key === 'all' || n || filter === key);
        return tabs.length > 1 ? '<div class="eo-tabs" role="tablist">' + tabs.map(([key, label, n]) =>
            '<button type="button" role="tab" data-filter="' + key + '" aria-selected="' + (filter === key) + '">' + label + ' <b>' + n + '</b></button>').join('') + '</div>' : '';
    }
    const groups = () => ({
        waiting: roster.filter(s => !activeFor(s.id)),
        ready: roster.filter(s => { const o = activeFor(s.id); return o && resultFor(o).ready; }),
        toCheck: early ? [] : roster.filter(s => { const o = activeFor(s.id); return o && !checkedToday(o) && !resultFor(o).ready; })
    });
    function classPromiseBlock() {
        const current = c.classOath?.text || '';
        const custom = current && !CLASS_PROMISES.some(p => p.text === current);
        return '<section class="eo-promise"><h3>Our class promise</h3><p>Little ones share one promise. They say it together at the Campfire.</p>' +
            '<div class="eo-promise-options">' + CLASS_PROMISES.map(p => '<button type="button" data-promise="' + esc(p.text) + '" aria-pressed="' + (current === p.text) + '"><span aria-hidden="true">' + p.icon + '</span>' + esc(p.text) + '</button>').join('') +
            '<button type="button" data-promise-custom aria-pressed="' + Boolean(custom) + '"><span aria-hidden="true">✏️</span>' + esc(custom ? current : 'Our own words…') + '</button></div>' +
            '<form class="eo-promise-form" hidden><input maxlength="200" placeholder="We…" aria-label="Our own class promise" value="' + esc(custom ? current : '') + '"><button class="gcq-btn gcq-btn--gold gcq-btn--sm">Save</button></form></section>';
    }
    /** Ready first, then promises still waiting for today's check-in, then the rest; children without one last. */
    function boardOrder(list) {
        const rank = s => { const o = activeFor(s.id); if (!o) return 3; if (resultFor(o).ready) return 0; return checkedToday(o) ? 2 : 1; };
        return [...list].sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
    }
    /** The page when nobody is chosen: the one next step as a big button, anything else as a quiet line under it. */
    function nextStepHtml() {
        const { waiting, ready, toCheck } = groups();
        const faces = list => '<span class="eo-faces" aria-hidden="true">' + list.slice(0, 8).map(s => avatarHtml(s, 'sm')).join('') + (list.length > 8 ? '<b>+' + (list.length - 8) + '</b>' : '') + '</span>';
        const steps = [];
        if (ready.length) steps.push({ list: ready, title: ready.length === 1 ? ready[0].name + ' kept a promise!' : ready.length + ' promises are kept!', line: 'Every ember is lit. Make it a star in the sky.', label: 'Keep the promise', mark: 'fa-star', does: 'data-open="' + esc(activeFor(ready[0].id).id) + '"' });
        if (toCheck.length) steps.push({ list: toCheck, title: question, line: toCheck.length === 1 ? 'Ask ' + firstName(toCheck[0].name) + '.' : 'Ask ' + toCheck.length + ' heroes, one after the other.', label: 'Ask the class', mark: 'fa-fire', does: 'data-ask' });
        if (waiting.length && !checkInOnly) steps.push({ list: waiting, title: waiting.length === 1 ? firstName(waiting[0].name) + ' has no promise yet' : waiting.length + ' heroes have no promise yet', line: 'Each child picks one small promise. Lighting their lantern takes a minute.', label: 'Start choosing', mark: 'fa-wand-magic-sparkles', does: 'data-ceremony' });
        if (!steps.length) return '<div class="eo-next is-calm"><span class="eo-next-art" aria-hidden="true">' + icon('fa-moon') + '</span><h3>' + (roster.length ? 'Every lantern is tended' : 'No heroes here yet') + '</h3><p>' + (roster.length ? 'Tap a lantern to read its promise.' : 'Add students to this class first.') + '</p></div>';
        const [first, ...rest] = steps;
        return '<div class="eo-next">' + faces(first.list) + '<h3>' + esc(first.title) + '</h3><p>' + esc(first.line) + '</p><button type="button" class="gcq-btn gcq-btn--gold eo-big" ' + first.does + '>' + icon(first.mark) + '<span>' + first.label + '</span></button></div>' +
            (rest.length ? '<div class="eo-then">' + rest.map(x => '<button type="button" ' + x.does + '>' + icon(x.mark) + '<span><b>' + esc(x.title === question ? toCheck.length + ' to ask today' : x.title) + '</b>' + x.label + '</span>' + icon('fa-arrow-right') + '</button>').join('') + '</div>' : '');
    }
    function renderBoard() {
        if (closed) return;
        focusId = null; asking = false;
        showCamp('board', (early && !studentId ? classPromiseBlock() : '') + nextStepHtml(), 'board');
    }

    // ─── Choosing ceremony ──────────────────────────────────────────────────────
    let ceremony = false;
    /** Everything the app knows about this child, for personalised suggestions. */
    function profileFor(student, quiz, met) {
        const monthStars = id => state.get('allAwardLogs').filter(x => x.studentId === id).reduce((n, x) => n + (Number(x.stars) || 0), 0);
        const classStars = roster.map(r => monthStars(r.id)).sort((x, y) => x - y);
        const median = classStars.length ? classStars[Math.floor(classStars.length / 2)] : null;
        const written = state.get('allWrittenScores').filter(w => w.studentId === student.id)
            .map(w => ({ type: w.type, date: oathDate(w.date), percent: getNormalizedPercentForScore(w, c) }))
            .sort((x, y) => String(x.date).localeCompare(String(y.date)));
        const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
        const absences = (state.get('allAttendanceRecords') || []).filter(r => r.studentId === student.id && oathDate(r.date) >= monthAgo).length;
        const story = (state.get('currentStoryData') || {})[classId] || null;
        const vaultWords = (state.get('allQuestEvents') || [])
            .filter(e => e.classId === classId && /vocab|vault/i.test(String(e.type || '') + ' ' + String(e.label || '')))
            .reduce((n, e) => n + (Number(e.progress?.count ?? e.count) || 0), 0);
        // The teacher's own Chronicle notes (newest first) reveal passions and needs; they never leave this laptop.
        const notes = (state.get('allHeroChronicleNotes') || []).filter(n => n.studentId === student.id)
            .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 30)
            .map(n => ({ text: n.noteText || n.text || '', category: n.category || '' }));
        return {
            league: c.questLevel, seed: student.id, name: student.name, heroClass: student.heroClass,
            awards: state.get('allAwardLogs').filter(x => x.studentId === student.id), writtenScores: written,
            quiz: quiz?.results?.studentPerformance?.[student.id] || null, absences,
            questionStats: quiz?.results?.questionStats || [],
            studentStars: monthStars(student.id), classStarMedian: median,
            words: (met?.words || []).slice(0, 8).map(w => w.w), grammar: met?.grammar?.recent?.find(l => /[a-z] /i.test(l)) || '',
            storyWord: story?.currentWord || '', vaultWords, day: isoToday(),
            guildName: getGuildById(student.guildId)?.name || '', birthday: student.birthday || '', notes,
            liveInterests: [...(student.oathInterests || [])],
            classActiveKeys: local.filter(o => o.status === 'active' && o.studentId !== student.id).map(o => String(o.templateId || '').replace(/^(early|junior|mid|upper|exam)_/, '')),
            previousOaths: local.filter(o => o.studentId === student.id)
        };
    }
    /** Rebuild the whole spectrum (after a passion is tapped) and deal the current page. */
    function deal() {
        choosing.profile.liveInterests = [...choosing.loves];
        choosing.all = buildOathSuggestions(choosing.profile);
        if (choosing.lens && !choosing.all.some(x => matchesLens(x, choosing.lens))) choosing.lens = '';
        choosing.suggestions = suggestOaths(choosing.profile, { offset: choosing.offset, lens: choosing.lens, all: choosing.all });
    }
    function oathCardHtml(t, i) {
        const meta = CATEGORY_META[t.category] || { icon: '✨', label: 'Promise', hue: 'amber' };
        const weeks = Number(t.weeks) || 1, plan = planOathTime({ weeks, embers: emberTarget(weeks), date: isoToday() }, cal);
        const lessons = plan.lessons + (plan.short && day.meets ? 1 : 0), n = Math.max(1, plan.short ? Math.min(emberTarget(weeks), lessons) : emberTarget(weeks));
        return '<button type="button" class="eo-oath eo-oath--' + meta.hue + '" data-pick="' + i + '" style="--i:' + i + '" aria-pressed="' + (choosing.selected === i) + '">' + '<span class="eo-oath-seal" aria-hidden="true"><span>' + meta.icon + '</span></span>' +
            '<span class="eo-oath-title">' + esc(t.title || meta.label) + '</span>' +
            '<span class="eo-oath-text">' + esc(t.text) + '</span>' +
            '<span class="eo-oath-why">' + (SPIRITS[t.spirit] ? '<b title="' + esc(SPIRITS[t.spirit].hint) + '">' + esc(SPIRITS[t.spirit].label) + '</b> ' : '') + esc(t.why || '') + '</span>' +
            '<span class="eo-oath-foot"><span class="eo-oath-kind">' + esc(meta.label) + '</span><span class="eo-oath-measure" title="One ember for each lesson they keep it: ' + n + ' to light">' +
                '<span class="eo-oath-dots" aria-hidden="true">' + '<i></i>'.repeat(n) + '</span>' + n + (n > 1 ? ' embers' : ' ember') + ' in ' + lessons + (lessons === 1 ? ' lesson' : ' lessons') + '</span></span>' +
            '<span class="eo-option-check" aria-hidden="true">' + icon('fa-check') + '</span></button>';
    }
    function optionsHtml() {
        return choosing.suggestions.map(oathCardHtml).join('') +
            '<button type="button" class="eo-oath eo-oath--own" data-pick="own" style="--i:3" aria-pressed="' + (choosing.selected === 'own') + '">' +
            '<span class="eo-oath-seal" aria-hidden="true"><span>✏️</span></span><span class="eo-oath-title">In Their Own Words</span>' +
            '<span class="eo-oath-why">Write exactly what the child says.</span><span class="eo-option-check" aria-hidden="true">' + icon('fa-check') + '</span></button>';
    }
    function lensesHtml() {
        const all = choosing.all, first = firstName(choosing.student.name);
        const kinds = LENS_KINDS.map(k => [k, CATEGORY_META[k].icon, CATEGORY_META[k].label === 'Reading & listening' ? 'Reading' : CATEGORY_META[k].label === 'Hero virtue' ? 'Heart' : CATEGORY_META[k].label, all.filter(x => x.category === k).length]).filter(x => x[3]);
        const spirits = ['passion', 'ladder', 'hero', 'gift', 'bridge', 'quest', 'season', 'home'].map(k => ['spirit:' + k, SPIRITS[k].icon, SPIRITS[k].label, all.filter(x => x.spirit === k).length]).filter(x => x[3]);
        const chip = ([key, icon, label, n]) => '<button type="button" class="eo-lens" data-lens="' + esc(key) + '" aria-pressed="' + (choosing.lens === key) + '"><span aria-hidden="true">' + icon + '</span>' + esc(label) + (n != null ? '<b>' + n + '</b>' : '') + '</button>';
        const passions = INTERESTS.filter(x => all.some(o => o.interest === x.id)).map(x => ['interest:' + x.id, x.icon, x.label.split(' & ')[0], all.filter(o => o.interest === x.id).length]);
        return chip(['', '✨', 'Best for ' + first, null]) + (passions.length ? '<span class="eo-lens-sep" aria-hidden="true"></span>' + passions.map(chip).join('') : '') +
            '<span class="eo-lens-sep" aria-hidden="true"></span>' + kinds.map(chip).join('') + '<span class="eo-lens-sep" aria-hidden="true"></span>' + spirits.map(chip).join('');
    }
    function lovesHtml() {
        const fromNotes = new Set(detectInterests(choosing.profile.notes));
        const on = id => choosing.loves.has(id) || fromNotes.has(id);
        const ordered = [...INTERESTS].sort((a, b) => Number(on(b.id)) - Number(on(a.id)));
        const shown = choosing.lovesOpen ? ordered : ordered.slice(0, Math.max(8, ordered.filter(x => on(x.id)).length));
        return shown.map(x => '<button type="button" class="eo-love' + (fromNotes.has(x.id) ? ' is-noted' : '') + '" data-love="' + x.id + '" aria-pressed="' + on(x.id) + '" title="' + esc(fromNotes.has(x.id) ? x.label + ' · from your Chronicle notes' : x.label) + '"><span aria-hidden="true">' + x.icon + '</span>' + esc(x.label) + '</button>').join('') +
            (choosing.lovesOpen ? '' : '<button type="button" class="eo-love is-more" data-loves-more><span aria-hidden="true">＋</span>More passions</button>');
    }
    function readingHtml(student) {
        const signs = emberSigns(choosing.profile);
        const kept = keptFor(student.id).length;
        const guild = getGuildById(student.guildId);
        return '<aside class="eo-reading" aria-label="What the embers know about ' + esc(student.name) + '">' +
            '<div class="eo-reading-hero">' + avatarHtml(student, 'xl') + '</div>' +
            '<h3>' + esc(student.name) + '</h3>' +
            '<p class="eo-reading-sub">' + [student.heroClass, guild?.name].filter(Boolean).map(esc).join(' · ') + (kept ? (student.heroClass || guild ? ' · ' : '') + kept + ' kept' : '') + '</p>' +
            '<details class="eo-signs-box"><summary>' + icon('fa-eye') + '<span>What the app knows</span><small>only for you</small></summary><div class="eo-signs">' +
                (signs.length ? signs.map(x => '<span class="eo-sign eo-sign--' + x.tone + '" title="' + esc(x.hint) + '"><span aria-hidden="true">' + x.icon + '</span>' + esc(x.label) + '</span>').join('') : '<span class="eo-muted">Little is known yet. The ideas start broad.</span>') +
            '</div></details>' +
            '<div class="eo-loves-box"><p class="eo-loves-title">What does ' + esc(firstName(student.name)) + ' love?</p><p class="eo-loves-hint">Tap it, and the promises change.</p><div class="eo-loves">' + lovesHtml() + '</div></div>' +
            '</aside>';
    }
    function refreshAltar({ shuffle = false } = {}) {
        const box = view.querySelector('.eo-options'); if (!box || !choosing) return;
        box.innerHTML = optionsHtml();
        if (shuffle) { box.classList.remove('is-shuffling'); void box.offsetWidth; box.classList.add('is-shuffling'); }
        const lenses = view.querySelector('.eo-lenses');
        if (lenses) {
            lenses.innerHTML = lensesHtml();
            const on = lenses.querySelector('[aria-pressed="true"]');
            if (on) lenses.scrollLeft = Math.max(0, on.offsetLeft - (lenses.clientWidth - on.offsetWidth) / 2); // keep the chosen lens in sight
        }
        const loves = view.querySelector('.eo-loves'); if (loves) loves.innerHTML = lovesHtml();
        const count = view.querySelector('[data-forge-count]'); if (count) count.textContent = String(choosing.all.length);
        const own = view.querySelector('.eo-own'); if (own) own.hidden = choosing.selected !== 'own' && !choosing.editing;
        syncAdjust(); refreshCommit();
    }
    function syncAdjust() {
        const adjust = view.querySelector('[data-adjust]');
        if (adjust) adjust.hidden = typeof choosing?.selected !== 'number' || choosing.editing;
    }
    /** The ceremony's progress: every child as a little ember, lit once their promise is chosen. */
    function ceremonyStrip(currentId) {
        const done = roster.filter(r => activeFor(r.id)).length;
        return '<div class="eo-strip-wrap"><span class="eo-strip-count"><b>' + done + '</b> of ' + roster.length + ' lit</span><div class="eo-strip" aria-label="Choosing ceremony progress">' + roster.map(r => {
            const lit = Boolean(activeFor(r.id)), current = r.id === currentId;
            return '<span class="eo-strip-item' + (lit ? ' is-done' : '') + (current ? ' is-current' : '') + '" title="' + esc(r.name) + (lit ? ' · promise chosen' : current ? ' · choosing now' : '') + '">' + avatarHtml(r, 'sm') + '' + '</span>';
        }).join('') + '</div></div>';
    }
    async function choose(id, { fromCeremony = ceremony } = {}) {
        const student = roster.find(r => r.id === id); if (!student) return;
        ceremony = fromCeremony;
        const [quiz, met] = await Promise.all([
            canUseFeature('quizOfTheWeek') ? import('../../db/actions/quizOfTheWeek.js').then(m => m.getQuizForClass(classId)).catch(() => null) : null,
            import('../../features/classWordsSource.js').then(m => m.loadClassMet(classId)).catch(() => null)
        ]);
        const profile = profileFor(student, quiz, met);
        choosing = { id, student, profile, offset: 0, lens: '', selected: null, editing: false, loves: new Set(student.oathInterests || []), lovesOpen: false, all: [], suggestions: [] };
        deal();
        const first = firstName(student.name);
        setView('<div class="eo-choose eo-forge">' +
            '<div class="eo-choose-top"><button type="button" class="gcq-btn gcq-btn--sm eo-night-btn" data-back>' + icon('fa-arrow-left') + '<span>All lanterns</span></button>' + (ceremony ? ceremonyStrip(id) : '') + '</div>' +
            '<div class="eo-forge-grid">' + readingHtml(student) +
            '<section class="eo-altar"><div class="eo-altar-head"><h3>Which promise will ' + esc(first) + ' choose?</h3><p>Read them aloud. ' + esc(first) + ' picks one, or says it in their own words.</p></div>' +
            '<div class="eo-options">' + optionsHtml() + '</div>' +
            '<label class="eo-own" hidden><span>Their promise, in their words</span><input type="text" maxlength="200" placeholder="I will…"></label>' +
            '<details class="eo-lens-box"><summary>' + icon('fa-filter') + '<span>Choose by kind</span> <small><b data-forge-count>' + choosing.all.length + '</b> ideas for ' + esc(first) + '</small></summary><div class="eo-lenses" role="group" aria-label="Kinds of promises">' + lensesHtml() + '</div></details>' +
            '</section></div>' +
            '<div class="eo-choose-actions"><div class="eo-choose-more"><button type="button" class="gcq-btn eo-night-btn" data-more>' + icon('fa-arrows-rotate') + '<span>Three more</span></button>' +
            '<button type="button" class="gcq-btn eo-night-btn" data-adjust hidden>' + icon('fa-pen') + '<span>Change the words</span></button>' +
            (canUseFeature('eliteAI') ? '<button type="button" class="gcq-btn eo-night-btn" data-oracle>' + icon('fa-wand-magic-sparkles') + '<span>Ask the Oracle</span></button>' : '') + '</div>' +
            '<button type="button" class="eo-quiet" data-skip-child>' + (ceremony ? 'Skip for now' : 'Cancel') + '</button><button type="button" class="gcq-btn gcq-btn--gold eo-big" data-commit disabled>' + icon('fa-fire') + '<span>Light this promise</span></button></div></div>', 'choose', { animate: true });
    }
    function selectedTemplate() {
        if (!choosing) return null;
        const typed = cleanCampfireText(view.querySelector('.eo-own input')?.value || '', 200);
        if (choosing.selected === 'own') {
            if (!typed) return null;
            return { ...oathTemplates(c.questLevel)[4], id: 'custom', category: 'habit', text: typed, evidenceRule: 'manual', target: { kind: 'manual', count: 2 } };
        }
        const picked = choosing.suggestions[choosing.selected];
        if (!picked) return null;
        return choosing.editing ? (typed ? { ...picked, text: typed } : null) : picked;
    }
    function refreshCommit() {
        const btn = view.querySelector('[data-commit]');
        if (btn) btn.disabled = !selectedTemplate();
    }
    async function commitChoice() {
        const template = selectedTemplate(); if (!template) return;
        const studentIdNow = choosing.id;
        const oath = await api.createEmberOath(template, { studentId: studentIdNow, classId, text: template.text });
        local = [...local.filter(o => o.id !== oath.id), oath];
        view.querySelector('.eo-choose')?.classList.add('is-lit');
        await new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
        const next = nextChildWithoutOath(roster.map(s => s.id), local, studentIdNow);
        if (next && !studentId && ceremony) {
            try { await choose(next); }
            catch { choosing = null; ceremony = false; renderBoard(); }
            return;
        }
        choosing = null; filter = 'all'; ceremony = false; renderBoard();
        showToast(next ? 'The promise is lit.' : 'Every hero has a promise!', 'success');
    }

    // ─── A promise's story ──────────────────────────────────────────────────────
    async function openOath(id) {
        const oath = local.find(o => o.id === id); if (!oath) return;
        const before = focusId; focusId = id;
        if (before !== id) renderOath(); // the page turns at once; older evidence joins it when it is read
        facts.set(id, await api.getOathFacts(oath));
        if (!closed && focusId === id && screen === 'story') renderOath();
    }
    function renderOath() {
        const oath = local.find(o => o.id === focusId); if (!oath) return renderBoard();
        const student = roster.find(s => s.id === oath.studentId);
        const r = resultFor(oath), meta = CATEGORY_META[oath.category] || CATEGORY_META.virtue;
        const left = r.target - r.count;
        const moments = QUICK_MOMENTS[oath.category] || QUICK_MOMENTS.habit;
        const lesson = lessonOf(oath), litToday = r.days.some(d => d.date === lesson), time = timeOf(oath), name = oathName(oath);
        const left2ask = asking ? groups().toCheck.filter(s => s.id !== oath.studentId).length : 0;
        const kept = keptFor(oath.studentId).length;
        const ask = '<section class="eo-ask"><h4>' + (lesson ? question : 'The embers rest today') + '</h4>' + moodButtons(oath, true) +
            '<p class="eo-muted">' + (!lesson ? esc(classDayLine(day)) : litToday ? 'This lesson’s ember is lit.' : 'Only a flame lights an ember. The other answers are fine and never take one away.') + '</p></section>';
        showCamp('story', '<div class="eo-story eo-story--' + meta.hue + (r.ready ? ' is-ready' : '') + '">' +
            '<div class="eo-story-top"><button type="button" class="eo-back" data-back>' + icon('fa-arrow-left') + '<span>' + (roster.length === 1 ? 'Close this page' : 'All lanterns') + '</span></button>' +
                '<span class="eo-time">' + icon('fa-calendar-day') + '<b>' + esc(oathTimeLabel(time, day)) + '</b>' + (time.over ? '' : ' until ' + esc(sayDayShort(time.until))) + '</span></div>' +
            '<div class="eo-story-hero">' + avatarHtml(student, 'lg') + '<div><h3>' + esc(student?.name) + '</h3><div class="eo-story-tags">' + categoryChip(oath.category) + (kept ? '<span class="eo-chip eo-chip--gold">' + icon('fa-star') + kept + ' kept before</span>' : '') + '</div></div></div>' +
            '<blockquote class="eo-story-oath">' + (name.spirit === 'own' ? '' : '<cite title="' + esc(SPIRITS[name.spirit]?.hint || '') + '">' + esc(name.title) + '</cite>') + esc(oath.text) + '</blockquote>' +
            '<div class="eo-story-progress">' + emberRow(r.count, r.target, true) + '<p>' + (r.ready ? '<b>Every ember is lit.</b>' : '<b>' + r.count + ' of ' + r.target + ' embers.</b> ' + left + ' more lesson' + (left > 1 ? 's' : '') + ' to go.') + '</p></div>' +
            (r.ready ? '<section class="eo-keep"><h4>How does ' + esc(firstName(student?.name)) + ' feel about it?</h4><div class="eo-feelings">' +
                FEELINGS.map(([e, label], i) => '<button type="button" data-feeling="' + e + '" aria-pressed="' + (i === 0) + '"><span aria-hidden="true">' + e + '</span><small>' + label + '</small></button>').join('') + '</div>' +
                '<input class="eo-helped" maxlength="200" placeholder="What helped? (you can leave this empty)" aria-label="What helped">' +
                '<button type="button" class="gcq-btn gcq-btn--gold eo-big" data-keep>' + icon('fa-star') + '<span>Keep the promise</span></button></section>' : ask) +
            (asking && left2ask ? '<button type="button" class="eo-quiet eo-pass" data-pass>Ask the next hero (' + left2ask + ' left)</button>' : '') +
            '<details class="eo-more-box"><summary>' + icon('fa-plus') + '<span>' + (r.ready ? 'Check-in, moments and days' : 'Something you saw, and the days so far') + '</span></summary>' +
                (r.ready ? ask : '') +
                (!lesson ? '' : '<h4>Something you saw ' + (day.meets ? 'today' : 'last lesson') + '</h4><div class="eo-quick">' + moments.map(m => '<button type="button" data-moment="' + esc(m) + '">' + esc(m) + '</button>').join('') +
                    '<button type="button" data-moment-own>' + icon('fa-pen') + 'Something else…</button></div>' +
                    '<form class="eo-moment-form" hidden><input maxlength="160" placeholder="What did you notice?" aria-label="Describe what you saw"><button class="gcq-btn gcq-btn--gold gcq-btn--sm">Add</button></form>') +
                '<h4>The days so far</h4>' + storyList(r.days, true,
                    'Each lesson they keep it lights one ember: a check-in with a flame, something you saw' + (oath.evidenceRule === 'virtue' ? ', or a ' + esc(oath.target?.reason || '') + ' star' : '') + '.') +
                '<button type="button" class="eo-release" data-release>Let this promise go</button></details></div>', oath.id);
    }
    /** A promise kept: the Star-Ember, the child's own constellation and the Star Path's gifts. Shown on the tap; `pending` while the save finishes. */
    function renderKept(oath, { pending = false } = {}) {
        const student = roster.find(s => s.id === oath.studentId);
        const perk = oath.perk || oathPerkFor(keptFor(oath.studentId).filter(o => o.id !== oath.id).length + 1, { studentId: oath.studentId });
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || shell.classList.contains('is-lite');
        const who = { name: student?.name || '', heroClass: student?.heroClass || '', studentId: oath.studentId };
        const days = emberStory(evaluateOathEvidence(oath, facts.get(oath.id) || { today: isoToday() }).days);
        setView('<div class="eo-kept eo-kept--sky' + (pending ? ' is-pending' : '') + '" data-kept="' + esc(oath.id) + '" data-n="' + perk.n + '">' +
            '<div class="eo-kept-stage"><div class="eo-kept-rays" aria-hidden="true"></div><div class="eo-kept-burst" aria-hidden="true">' + Array.from({ length: 16 }, (_, i) => '<i style="--i:' + i + '"></i>').join('') + '</div>' +
            '<div class="eo-kept-crest">' + keptStarMarkup(oath, { className: 'eo-kept-ember' }) + avatarHtml(student, 'lg') + '</div></div>' +
            '<div class="eo-kept-words"><h3>' + esc(student?.name) + ' kept a promise!</h3><p class="eo-kept-quote">' + esc(oath.text) + '</p>' +
            (days.length ? '<p class="eo-kept-days">' + days.map(l => '<span>' + esc(l.icons) + ' ' + esc(prettyDate(l.date)) + '</span>').join('') + '</p>' : '') +
            '<section class="eo-kept-path"><div class="eo-kept-sky">' + personalSkyMarkup(perk.n, who, { animate: !reduced }) + '</div><div class="eo-kept-perks">' + perkMarkup(perk, { name: student?.name, pending }) + '</div></section>' +
            '<p class="eo-kept-note" data-kept-note>' + (pending ? icon('fa-spinner fa-spin') + ' Sealing it in the stars…' : KEPT_NOTE) + '</p></div>' +
            '<div class="eo-kept-foot">' + rankLadderMarkup(perk.n) +
            '<div class="eo-kept-actions"><button type="button" class="eo-quiet" data-back' + (pending ? ' disabled' : '') + '>All lanterns</button>' + (canUseFeature('parentAccess') ? '<button type="button" class="gcq-btn eo-night-btn" data-share="' + esc(oath.id) + '"' + (pending ? ' disabled' : '') + '>' + icon('fa-envelope') + '<span>Tell the family</span></button>' : '') +
            '<button type="button" class="gcq-btn gcq-btn--gold" data-new-for="' + esc(oath.studentId) + '"' + (pending ? ' disabled' : '') + '>' + icon('fa-fire') + '<span>Choose the next promise</span></button></div></div></div>', 'kept');
        countUpGifts(view.querySelector('.eo-kept-perks'), { reduced });
    }
    /** The save landed: unlock the buttons, and redraw only if the Star Path count turned out different. */
    function settleKept(kept) {
        const host = view.querySelector('.eo-kept[data-kept="' + CSS.escape(kept.id) + '"]');
        if (!host || screen !== 'kept') return;
        if (kept.perk && kept.perk.n !== Number(host.dataset.n)) return renderKept(kept);
        host.classList.remove('is-pending');
        host.querySelector('.sp-perks')?.classList.remove('is-pending');
        host.querySelectorAll('.eo-kept-actions button').forEach(b => { b.disabled = false; });
        const note = host.querySelector('[data-kept-note]');
        if (note) note.textContent = KEPT_NOTE;
    }
    function renderShare(oath) {
        const student = roster.find(s => s.id === oath.studentId);
        setView('<div class="eo-share"><form class="eo-letter" data-publish="' + esc(oath.id) + '"><span class="eo-stamp" aria-hidden="true">' + avatarHtml(student, 'lg') + '</span>' +
            '<h3>A letter to ' + esc(firstName(student?.name)) + '’s family</h3><p class="eo-muted">The family sees only these words. Your notes stay with you.</p>' +
            '<textarea maxlength="500" required aria-label="The message">' + esc(student?.name + ' kept a promise: “' + oath.text + '” 🌟') + '</textarea>' +
            '<div class="eo-letter-actions"><button type="button" class="eo-quiet" data-back>Not now</button><button class="gcq-btn gcq-btn--gold">' + icon('fa-paper-plane') + '<span>Send to the Family Portal</span></button></div></form></div>', 'share');
    }

    // ─── Events ─────────────────────────────────────────────────────────────────
    function onClick(event) {
        const b = event.target.closest('button'); if (!b || closed) return;
        if (b.hasAttribute('data-close')) return close();
        if (busy) return;
        if (b.hasAttribute('data-back')) { choosing = null; focusId = null; return renderBoard(); }
        if (b.dataset.filter) { filter = b.dataset.filter; const wall = view.querySelector('.eo-wall'); if (wall) patchWall(wall); view.querySelector('.eo-tabs [aria-selected="true"]')?.focus({ preventScroll: true }); return; }
        if (b.hasAttribute('data-ask') || b.hasAttribute('data-pass')) return askNext(b.hasAttribute('data-pass') ? local.find(o => o.id === focusId)?.studentId : '');
        if (b.hasAttribute('data-ceremony')) { const first = nextChildWithoutOath(roster.map(r => r.id), local); return first && work(() => choose(first, { fromCeremony: true })); }
        if (b.dataset.choose) return work(() => choose(b.dataset.choose, { fromCeremony: false }));
        if (b.dataset.newFor) return work(() => choose(b.dataset.newFor, { fromCeremony: false }));
        if (b.hasAttribute('data-more')) {
            if (!choosing) return;
            choosing.offset += 3; choosing.selected = null; choosing.editing = false;
            choosing.suggestions = suggestOaths(choosing.profile, { offset: choosing.offset, lens: choosing.lens, all: choosing.all });
            return refreshAltar({ shuffle: true });
        }
        if (b.dataset.lens !== undefined) {
            if (!choosing) return;
            choosing.lens = b.dataset.lens; choosing.offset = 0; choosing.selected = null; choosing.editing = false;
            choosing.suggestions = suggestOaths(choosing.profile, { offset: 0, lens: choosing.lens, all: choosing.all });
            return refreshAltar({ shuffle: true });
        }
        if (b.dataset.love) {
            if (!choosing || b.classList.contains('is-noted')) return;
            const id = b.dataset.love, on = !choosing.loves.has(id);
            if (on) choosing.loves.add(id); else choosing.loves.delete(id);
            choosing.lens = on ? 'interest:' + id : (choosing.lens === 'interest:' + id ? '' : choosing.lens);
            choosing.offset = 0; choosing.selected = null; choosing.editing = false;
            deal(); refreshAltar({ shuffle: true });
            saveLoves(choosing.student, [...choosing.loves]);
            return;
        }
        if (b.hasAttribute('data-loves-more')) { if (!choosing) return; choosing.lovesOpen = true; const loves = view.querySelector('.eo-loves'); if (loves) { loves.classList.add('is-open'); loves.innerHTML = lovesHtml(); } return; }
        if (b.hasAttribute('data-adjust')) {
            if (!choosing || typeof choosing.selected !== 'number') return;
            choosing.editing = true;
            const own = view.querySelector('.eo-own'), input = own?.querySelector('input');
            if (own && input) { own.hidden = false; own.querySelector('span').textContent = 'Their promise, in their words'; input.value = choosing.suggestions[choosing.selected]?.text || ''; input.focus(); input.select(); }
            syncAdjust(); return refreshCommit();
        }
        if (b.dataset.open) { asking = asking && b.closest('.eo-lamps') !== null; return work(() => openOath(b.dataset.open)); }
        if (b.dataset.pick !== undefined) {
            if (!choosing) return;
            const next = b.dataset.pick === 'own' ? 'own' : Number(b.dataset.pick);
            if (next !== choosing.selected) choosing.editing = false;
            choosing.selected = next;
            view.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            const own = view.querySelector('.eo-own'); if (!own) return refreshCommit();
            own.hidden = choosing.selected !== 'own' && !choosing.editing;
            if (choosing.selected === 'own') { const input = own.querySelector('input'); if (input && !choosing.ownTyped) input.value = ''; input?.focus(); }
            syncAdjust();
            return refreshCommit();
        }
        if (b.hasAttribute('data-skip-child')) {
            const next = ceremony ? nextChildWithoutOath(roster.map(r => r.id), local, choosing?.id) : null;
            if (next && next !== choosing?.id) return work(() => choose(next));
            ceremony = false; choosing = null; return renderBoard();
        }
        if (b.hasAttribute('data-commit')) return work(commitChoice);
        if (b.hasAttribute('data-oracle')) return work(async () => {
            const [{ requestCampfireAi }, { oraclePrompt, acceptOracleIdea }] = await Promise.all([
                import('../../features/campfire/campfireAi.js'),
                import('../../features/oathSuggestCore.mjs')
            ]);
            const shown = choosing.suggestions.map(s => s.text);
            const { system, data } = oraclePrompt(choosing.profile, shown);
            const result = await requestCampfireAi(system, data);
            const idea = acceptOracleIdea(result, shown, band);
            if (!idea) throw new Error('The Oracle has nothing new this time — the ideas above are ready.');
            const own = view.querySelector('.eo-oath--own');
            choosing.selected = 'own'; choosing.editing = false; choosing.ownTyped = true; view.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', String(x === own)));
            const field = view.querySelector('.eo-own');
            if (field) { field.hidden = false; const input = field.querySelector('input'); if (input) input.value = idea.text; }
            const why = own?.querySelector('.eo-oath-why'); if (why) why.textContent = '🔮 ' + idea.why;
            syncAdjust();
            b.remove(); refreshCommit();
        });
        if (b.dataset.check) {
            // The answer shows on the tap; the save runs under it, and a failed one puts the page back.
            const id = b.dataset.check, group = b.closest('.eo-moods');
            group?.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            group?.classList.add('is-done');
            b.classList.remove('is-popping'); void b.offsetWidth; b.classList.add('is-popping');
            return work(async () => {
                try {
                    const updated = await api.checkInEmberOath(id, b.dataset.mood, { date: lessonOf(local.find(o => o.id === id)) });
                    local = local.map(o => o.id === updated.id ? updated : o);
                } finally { if (!closed && screen === 'story' && focusId === id) renderOath(); }
                const now = local.find(o => o.id === id);
                if (asking && !resultFor(now).ready) setTimeout(() => { if (!closed && !busy && asking && focusId === id && screen === 'story') askNext(now.studentId); }, 1100);
            });
        }
        if (b.dataset.moment) return work(async () => {
            await api.addEmberEvidence(focusId, b.dataset.moment, { date: lessonOf(local.find(o => o.id === focusId)) });
            local = await api.loadEmberOaths(classId); facts.set(focusId, await api.getOathFacts(local.find(o => o.id === focusId))); renderOath();
            showToast('Moment added.', 'success');
        });
        if (b.hasAttribute('data-moment-own')) { const form = view.querySelector('.eo-moment-form'); form.hidden = false; form.querySelector('input').focus(); return; }
        if (b.dataset.feeling) { view.querySelectorAll('[data-feeling]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
        if (b.hasAttribute('data-keep')) {
            // Instant: the celebration shows on the tap, and the promise is saved underneath it.
            const oath = local.find(o => o.id === focusId); if (!oath) return;
            const id = oath.id, feeling = view.querySelector('[data-feeling][aria-pressed="true"]')?.dataset.feeling || '🌱';
            const reflection = { helped: view.querySelector('.eo-helped')?.value || '', next: '', emoji: feeling };
            const keptBefore = keptFor(oath.studentId).length;
            focusId = null;
            renderKept({ ...oath, status: 'kept', reflection, perk: oathPerkFor(keptBefore + 1, { studentId: oath.studentId }) }, { pending: true });
            return work(async () => {
                try {
                    const kept = await api.keepEmberOath(id, { confirmed: true, reflection, oath, facts: facts.get(id) || null, keptBefore });
                    local = local.map(o => o.id === kept.id ? { ...kept } : o);
                    settleKept(kept.perk ? kept : { ...kept, perk: oathPerkFor(keptBefore + 1, { studentId: oath.studentId }) });
                    renderStats();
                    // Seven promises of one kind complete a figure in the class sky: the Team Quest gains bonus stars.
                    const fig = figureCompletedBy(local, kept);
                    if (fig && kept.perkPaid !== false && api.completeClassFigure) {
                        api.completeClassFigure(classId, fig.kind, fig.completions, { name: fig.name })
                            .then(added => { if (added && !closed) showToast('✦ ' + fig.name + ' is drawn whole in the class sky! +' + added + ' Team Quest stars', 'success'); })
                            .catch(quietly('ui/modals/emberOaths.js'));
                    }
                } catch (e) { focusId = id; if (!closed) renderOath(); throw e; }
            });
        }
        if (b.hasAttribute('data-release')) {
            const oath = local.find(o => o.id === focusId);
            return showModal('Let this promise go?', 'A different promise may fit better. Releasing it carries no penalty, and ' + esc(roster.find(s => s.id === oath?.studentId)?.name || 'the child') + ' can choose a new one.', () => work(async () => {
                await api.releaseEmberOath(focusId); local = local.map(o => o.id === focusId ? { ...o, status: 'released' } : o); focusId = null; renderBoard();
            }), 'Release it', 'Keep growing');
        }
        if (b.dataset.share) { const oath = local.find(o => o.id === b.dataset.share); return oath && renderShare(oath); }
        if (b.hasAttribute('data-promise-custom')) { const form = view.querySelector('.eo-promise-form'); form.hidden = false; form.querySelector('input').focus(); return; }
        if (b.dataset.promise) return work(() => saveClassPromise(b.dataset.promise));
    }
    /** The check-in round: turn to the next child who has not been asked; after the last one, back to the wall. */
    function askNext(afterId) {
        const order = boardOrder(groups().toCheck), next = order.find(s => s.id !== afterId);
        if (!next) { renderBoard(); return showToast('Everyone has answered.', 'success'); }
        asking = true;
        return work(() => openOath(activeFor(next.id).id));
    }
    async function saveClassPromise(raw) {
        const text = cleanCampfireText(raw || '', 200); if (!text) return;
        if (!preview) await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/classes`, classId), { classOath: { text, updatedAt: new Date().toISOString() } });
        c.classOath = { text }; renderBoard(); showToast('Class promise saved.', 'success');
    }
    function onSubmit(event) {
        event.preventDefault();
        const form = event.target;
        if (form.classList.contains('eo-promise-form')) return work(() => saveClassPromise(form.querySelector('input').value));
        if (form.classList.contains('eo-moment-form')) return work(async () => {
            const label = cleanCampfireText(form.querySelector('input').value, 160); if (!label) return;
            await api.addEmberEvidence(focusId, label, { date: lessonOf(local.find(o => o.id === focusId)) });
            local = await api.loadEmberOaths(classId); facts.set(focusId, await api.getOathFacts(local.find(o => o.id === focusId))); renderOath();
        });
        if (form.dataset.publish) return work(async () => {
            const { publishEmberOath } = await import('../../utils/adminRuntime.js');
            await publishEmberOath({ oathId: form.dataset.publish, summary: form.querySelector('textarea').value, confirmed: true });
            showToast('Shared with the family.', 'success'); renderBoard();
        });
    }
    function onInput(event) { if (event.target.closest('.eo-own')) { if (choosing?.selected === 'own') choosing.ownTyped = true; refreshCommit(); } }
    /** A tapped passion is remembered on the student, so next time the forge already knows. Best effort. */
    async function saveLoves(student, ids) {
        student.oathInterests = ids;
        if (preview) return;
        try { await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/students`, student.id), { oathInterests: ids.slice(0, 6) }); } catch { /* a student the teacher does not own: the session still remembers */ }
    }
    function onKey(event) {
        if (modal.classList.contains('hidden')) return;
        // "Let this promise go?" sits on top: Escape belongs to it, not to the board.
        if (document.getElementById('confirmation-modal')?.classList.contains('hidden') === false) {
            if (event.key === 'Escape') { event.stopPropagation(); hideModal('confirmation-modal'); }
            return;
        }
        if (event.key === 'Escape') { event.stopPropagation(); if (screen !== 'board') { choosing = null; focusId = null; renderBoard(); } else close(); }
        if (event.key === 'Enter' && screen === 'choose' && event.target.closest('.eo-own')) { event.preventDefault(); if (!busy && selectedTemplate()) work(commitChoice); }
    }
    function close() {
        if (closed) return; closed = true;
        stop(); dispose();
        hideModal(MODAL_ID);
        if (previousFocus?.isConnected) previousFocus.focus?.();
    }
    function dispose() {
        closed = true; night?.dispose();
        modal.removeEventListener('click', onClick); modal.removeEventListener('submit', onSubmit); modal.removeEventListener('input', onInput);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('gcq:campfire-close', close); window.removeEventListener('gcq:campfire-reset', close);
        if (session?.dispose === dispose) session = null;
    }
    modal.addEventListener('click', event => { if (event.target === modal) close(); });
    modal.addEventListener('click', onClick); modal.addEventListener('submit', onSubmit); modal.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('gcq:campfire-close', close); window.addEventListener('gcq:campfire-reset', close);
    session = { dispose };
    error.hidden = true;
    modal.classList.toggle('is-lite', shell.classList.contains('is-lite'));
    modal.querySelector('.eo-stats').innerHTML = '';
    let night = null;
    // The board opens at once: with the promises this laptop already holds, or a quiet sketch of the class.
    const held = !preview && !studentId && state.get('hasLoadedEmberOaths') ? (state.get('allEmberOaths') || []).filter(o => o.classId === classId) : null;
    screen = '';
    if (held) { local = held; renderBoard(); } else setView(skeletonHtml(), 'loading');
    showAnimatedModal(MODAL_ID);
    document.querySelectorAll('.mo-host [data-mo-close]').forEach(x => x.click()); // a passing notice would lie over the lanterns
    // The same sky, lake and pines as the Campfire, painted once for this window. Painting holds the page for a
    // moment, so it waits until the window has arrived, and then the picture fades in.
    shell.classList.remove('is-painted');
    setTimeout(() => { if (closed) return; night = paintNight(shell, { lite: true }); shell.classList.add('is-painted'); }, stillWindows() ? 0 : OPEN_MS + 40);
    requestAnimationFrame(() => modal.querySelector('[data-close]')?.focus({ preventScroll: true }));

    await work(async () => {
        local = await api.loadEmberOaths(classId); if (closed) return;
        api.ensureEmberOathsListener();
        stop = state.subscribe('allEmberOaths', value => {
            local = value.filter(o => o.classId === classId);
            if (!busy && screen === 'board' && !view.contains(document.activeElement?.closest?.('.eo-promise-form') || null)) renderBoard(); else renderStats();
        });
        if (studentId && !activeFor(studentId) && !checkInOnly) return choose(studentId);
        if (studentId && activeFor(studentId)) return openOath(activeFor(studentId).id);
        // A phone opened from the Campfire goes straight to the first child to ask.
        if (checkInOnly && !early && groups().toCheck.length) setTimeout(() => { if (!closed && !busy && screen === 'board') askNext(''); }, 0);
        renderBoard();
        hydrateFacts();
    });
}

// ─── Hero's Chronicle → 🔥 Oaths tab ───────────────────────────────────────────
/** The child's Star Path at a glance: their constellation so far, their rank and the next step. */
function starPathTile(student, kept) {
    if (!kept) return '';
    const rank = rankFor(kept), next = nextRank(kept);
    return '<section class="eo-chron-path" aria-label="Star Path">' + personalSkyMarkup(kept, { name: student.name, heroClass: student.heroClass, studentId: student.id }, { animate: false }) +
        '<div><b>' + esc((rank?.icon || '') + ' ' + (rank?.name || '')) + '</b><p>' + kept + (kept === 1 ? ' promise' : ' promises') + ' kept' +
        (next ? ' · ' + next.left + ' more to ' + esc(next.name) : ' · the whole path walked') + '</p></div></section>';
}
export async function renderChronicleOaths(studentId) {
    const host = document.getElementById('hero-chronicle-content-oaths');
    if (!host) return;
    const student = state.get('allStudents').find(s => s.id === studentId);
    if (!student || !canUseFeature('heroCampfire')) { host.innerHTML = '<p class="eo-muted">Ember Oaths are part of the Pro plan.</p>'; return; }
    host.innerHTML = '<p class="gcq-wait">' + icon('fa-spinner fa-spin') + ' Gathering promises…</p>';
    try {
        const oaths = (await loadEmberOaths(student.classId)).filter(o => o.studentId === studentId)
            .sort((a, b) => (a.status === 'active' ? -1 : b.status === 'active' ? 1 : 0) || String(b.startDate).localeCompare(String(a.startDate)));
        if (document.getElementById('hero-chronicle-modal')?.dataset.studentId !== studentId) return;
        const active = oaths.find(o => o.status === 'active');
        const cal = classCalendar(student.classId), day = classDay(isoToday(), cal);
        const liveFacts = { awards: state.get('allAwardLogs'), writtenScores: state.get('allWrittenScores'), today: isoToday() };
        const needsWindow = active && (active.evidenceRule === 'quiz' || (active.evidenceRule === 'virtue' && active.startDate < isoToday().slice(0, 8) + '01'));
        const activeFacts = needsWindow ? await oathActions.getOathFacts(active).catch(() => liveFacts) : liveFacts;
        if (document.getElementById('hero-chronicle-modal')?.dataset.studentId !== studentId) return;
        host.innerHTML = '<div class="eo-chron">' +
            '<div class="eo-chron-head"><div><h3>' + esc(firstName(student.name)) + '’s promises</h3><p class="eo-muted">Small promises they chose themselves. They have nothing to do with grades.</p></div>' +
            '<button type="button" class="gcq-btn gcq-btn--gold" data-open-board>' + icon('fa-fire') + '<span>' + (active ? 'Open this promise' : 'Choose a promise') + '</span></button></div>' +
            starPathTile(student, oaths.filter(o => o.status === 'kept').length) +
            (oaths.length ? '<div class="eo-chron-list">' + oaths.map((o, i) => {
                const r = o.status === 'active' ? evaluateOathEvidence(o, activeFacts) : null;
                const status = o.status === 'kept' ? '<span class="eo-status is-kept">' + icon('fa-star') + ' Kept</span>' : o.status === 'released' ? '<span class="eo-status is-released">' + icon('fa-leaf') + ' Let go</span>' : '<span class="eo-status is-active">' + icon('fa-fire') + ' Growing</span>';
                return '<article class="eo-chron-item is-' + o.status + '" style="--i:' + i + '"><div class="eo-chron-item-top">' + categoryChip(o.category) + status + '</div>' +
                    '<p class="eo-card-title">' + esc(oathName(o).title) + '</p><p class="eo-chron-text">' + esc(o.text) + '</p>' +
                    (r ? '<div class="eo-card-progress">' + emberRow(r.count, r.target) + '<span class="eo-muted">' + Math.min(r.count, r.target) + ' of ' + r.target + ' embers · ' + esc(oathTimeLabel(oathTime(o, isoToday(), cal), day)) + '</span></div>' : '') +
                    (o.status === 'kept' ? (() => { const lines = emberStory(evaluateOathEvidence(o, { today: isoToday() }).days);
                        return lines.length ? '<p class="eo-chron-story">' + lines.map(l => esc(l.icons + ' ' + prettyDate(l.date))).join(' · ') + '</p>' : ''; })() : '') +
                    (o.status === 'kept' && (o.reflection?.helped || o.reflection?.emoji) ? '<p class="eo-chron-reflection">' + esc(o.reflection.emoji || '') + ' ' + esc(o.reflection.helped || '') + '</p>' : '') + '</article>';
            }).join('') + '</div>'
                : emptyStateHtml({ icon: 'fa-seedling', title: 'No promise yet', line: 'A small one is the best start.' })) + '</div>';
        host.querySelector('[data-open-board]').onclick = () => openOathBoard(student.classId, { studentId }).catch(e => showToast(e.message, 'error'));
    } catch (error) { host.innerHTML = '<p class="eo-muted">' + esc(error.message) + '</p>'; }
}
