// /ui/modals/leagueArchive.js
// League Archive (Team Quest · past months): an atlas with a page for each closed month. On the
// left the living map's own land, painted for that month, with every party standing where it stopped
// (they can walk the month again); on the right each league's champion and standings, where a
// class's line opens into the story behind its numbers. The Map Journal shares the window.
// Numbers: features/leagueArchiveReader.js and leagueArchiveCore.mjs; markup: leagueArchiveView.mjs.
import '../../styles/league_archive.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { questLeagues } from '../../constants.js';
import { describeArchiveGaps, foldArchiveText, listArchiveClosures } from '../../features/leagueArchiveCore.mjs';
import { createArchiveReader } from '../../features/leagueArchiveReader.js';
import { archiveIcon, archiveIconSheet } from '../../features/questArt/archiveIcons.mjs';
import { getSchoolYearStartMonthDate, getViewableCompletedMonthStart } from '../../utils/schoolYear.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { playSound } from '../../audio.js';
import { showAnimatedModal, hideModal } from './base.js';
import {
    ALL, beforeHtml, foundHtml, leaguesHtml, loadingHtml, mapHtml, mapParties, mapPartiesHtml, messageHtml, missingHtml, monthLong,
    monthLook, monthsHtml, notesHtml, placeOnMap, retryHtml, sheetHtml, taleHtml, walkedPath
} from './leagueArchiveView.mjs';

const MODAL_ID = 'league-archive-modal';
/** Leafing quickly through the months paints only the one the teacher stops at. */
const LAND_AFTER_MS = 320;
const WALK_MS = 2600;

const view = { league: ALL, query: '', monthKey: '', journal: false, open: '' };
let reader = null;
/** The month on the page, also when a part of it could not be read. */
let shown = null;
/** Every new page takes a number, so a slow answer never lands on a later page. */
let turn = 0;
let frame = null;
let landTimer = 0;
let landKey = '';
let openedFrom = null;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const part = (name) => frame.querySelector(`[data-la="${name}"]`);
const myClasses = () => new Set((state.get('allTeachersClasses') || []).map((c) => c.id));

/** Every closed month of this school year, oldest first (never the live month, never last year's). */
function listChartedMonths() {
    const startsAt = state.getActiveSchoolYearStartDate();
    const yearKey = state.getActiveSchoolYearKey();
    const ceiling = getViewableCompletedMonthStart({ startsAt, yearKey, now: new Date() });
    if (!ceiling) return [];
    const cursor = new Date(getSchoolYearStartMonthDate(startsAt, yearKey) || ceiling);
    const keys = [];
    while (cursor <= ceiling && keys.length < 24) {
        keys.push(utils.getMonthKey(cursor));
        cursor.setMonth(cursor.getMonth() + 1);
    }
    return keys;
}

function getLeaguesWithClasses() {
    const used = new Set((state.get('allSchoolClasses') || []).map((c) => c.questLevel).filter(Boolean));
    return questLeagues.filter((league) => used.has(league));
}

/** The school's closures with plain ISO days. */
function closuresOf(monthKey) {
    const iso = (raw) => {
        const day = utils.parseFlexibleDate(raw);
        return day ? `${utils.getMonthKey(day)}-${String(day.getDate()).padStart(2, '0')}` : '';
    };
    return listArchiveClosures((state.get('schoolHolidayRanges') || []).map((range) => ({ name: range?.name, icon: range?.icon, start: iso(range?.start), end: iso(range?.end) })), monthKey);
}

// ── The frame ────────────────────────────────────────────────────────────

function buildFrame() {
    if (frame) return true;
    const modal = document.getElementById(MODAL_ID);
    frame = modal?.querySelector('.la-shell') || null;
    if (!frame) return false;
    frame.innerHTML = `
        ${archiveIconSheet()}
        <header class="la-head">
            <span class="la-head__atlas">${archiveIcon('atlas')}</span>
            <div class="la-head__titles">
                <h2 id="league-archive-title">League Archive</h2>
                <p data-la="chapter"></p>
            </div>
            <label class="la-search">${archiveIcon('search')}<input type="search" data-la="search" placeholder="Find a class" aria-label="Find a class" autocomplete="off" spellcheck="false"></label>
            <button type="button" class="la-pill la-pill--journal" data-la="journal-btn" aria-pressed="false">${archiveIcon('journal')}<span>Map Journal</span></button>
            <button type="button" class="la-close" data-la-close aria-label="Close the League Archive">${archiveIcon('close')}</button>
        </header>
        <nav class="la-months" data-la="months" aria-label="Month"></nav>
        <div class="la-leagues" data-la="leagues" role="group" aria-label="League"></div>
        <div class="la-page" data-la="page">
            <div class="la-side">
                <div class="la-map" data-la="map">${mapHtml()}<button type="button" class="la-pill la-map__walk" data-la-walk hidden>${archiveIcon('again')}<span>Walk the month again</span></button></div>
                <div class="la-notes" data-la="notes"></div>
            </div>
            <div class="la-list" data-la="list"></div>
        </div>
        <div class="la-journal" data-la="journal" hidden></div>`;

    frame.addEventListener('click', onClick);
    part('search').addEventListener('input', (event) => { view.query = event.target.value; view.open = ''; redraw(); });
    // The map and the list point at each other.
    const point = (event) => {
        const id = event.target.closest?.('[data-la-row], .la-token')?.dataset;
        light(id?.laRow || id?.laParty || '');
    };
    frame.addEventListener('pointerover', point);
    frame.addEventListener('focusin', point);
    modal.addEventListener('click', (event) => { if (event.target === modal) close(); });
    document.addEventListener('keydown', onKey);
    return true;
}

const isOpen = () => {
    const modal = document.getElementById(MODAL_ID);
    return Boolean(frame && modal && !modal.classList.contains('hidden'));
};

function close() {
    if (!isOpen()) return;
    turn += 1;
    clearTimeout(landTimer);
    hideModal(MODAL_ID);
    if (openedFrom?.isConnected) openedFrom.focus?.({ preventScroll: true });
    openedFrom = null;
}

/** Another window lies over the archive: its keys are its own. */
function isCovered() {
    const box = frame.getBoundingClientRect();
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(box.height / 2, 40));
    return Boolean(top && !document.getElementById(MODAL_ID).contains(top));
}

function onKey(event) {
    if (!isOpen() || event.defaultPrevented || (event.key !== 'Escape' && event.key !== 'Tab') || isCovered()) return;
    if (event.key === 'Escape') {
        // The first Escape in a search clears it; the next one closes the archive.
        if (event.target === part('search') && view.query) { event.preventDefault(); clearSearch(); redraw(); return; }
        close();
        return;
    }
    const stops = [...frame.querySelectorAll('button, input, summary')].filter((el) => !el.disabled && el.getClientRects().length);
    const [first, last] = [stops[0], stops.at(-1)];
    const at = document.activeElement;
    if (event.shiftKey ? at === first || at === frame || !frame.contains(at) : at === last || !frame.contains(at)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
    }
}

function clearSearch() {
    view.query = '';
    part('search').value = '';
}

// ── Answering clicks ─────────────────────────────────────────────────────

function onClick(event) {
    const pressed = (selector) => event.target.closest(selector);
    if (pressed('[data-la-close]')) { close(); return; }
    if (pressed('[data-la-retry]')) { playSound('click'); if (view.journal) showJournal(); else showMonth(view.monthKey); return; }
    if (pressed('[data-la-walk]')) { playSound('click'); walk(); return; }
    if (pressed('[data-la="journal-btn"]')) {
        playSound('click');
        view.journal = !view.journal;
        drawControls();
        if (view.journal) showJournal();
        else if (view.monthKey) showMonth(view.monthKey);
        else showFirstPage();
        return;
    }
    const months = listChartedMonths();
    const step = pressed('[data-la-step]');
    const month = step ? months[months.indexOf(view.monthKey) + Number(step.dataset.laStep)] : pressed('[data-la-month]')?.dataset.laMonth;
    if (month) {
        if (month === view.monthKey && !view.journal) return;
        playSound('click');
        view.journal = false;
        showMonth(month);
        return;
    }
    const league = pressed('[data-la-league]')?.dataset.laLeague;
    if (league) {
        if (league === view.league) return;
        playSound('click');
        view.league = league;
        view.open = '';
        if (league !== ALL) state.setGlobalSelectedLeague(league, false);
        drawControls();
        redraw();
        return;
    }
    const open = pressed('[data-la-open]')?.dataset.laOpen;
    if (open) { playSound('click'); toggle(open); return; }
    const party = pressed('[data-la-party]')?.dataset.laParty;
    if (party) { playSound('click'); lead(party); }
}

const rowOf = (id) => [...frame.querySelectorAll('[data-la-row]')].find((row) => row.dataset.laRow === id) || null;

let lit = '';
/** Lights a class on the map and in the list at once. */
function light(id) {
    if (id === lit && (!id || frame.querySelector('.is-lit-up'))) return;
    lit = id;
    frame.querySelectorAll('.is-lit-up').forEach((el) => el.classList.remove('is-lit-up'));
    if (!id) return;
    [rowOf(id), ...frame.querySelectorAll('.la-token')].forEach((el) => { if (el && (el.dataset.laRow || el.dataset.laParty) === id) el.classList.add('is-lit-up'); });
}

/** Opens a class's line, wherever it was pressed (the map, "Your parties"). */
function lead(id) {
    if (!rowOf(id)) { clearSearch(); redraw(); }
    if (view.open !== id) toggle(id);
    const row = rowOf(id);
    light(id);
    row?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    row?.querySelector('button')?.focus({ preventScroll: true });
}

function setRowOpen(row, isOpenNow) {
    row.classList.toggle('is-open', isOpenNow);
    row.querySelector('[data-la-open]').setAttribute('aria-expanded', String(isOpenNow));
    row.querySelector('.la-row__tale').hidden = !isOpenNow;
}

function toggle(id) {
    const before = view.open && rowOf(view.open);
    if (before) setRowOpen(before, false);
    view.open = view.open === id ? '' : id;
    const row = view.open && rowOf(id);
    if (!row) return;
    const found = findEntry(shown, id);
    if (!found) return;
    row.querySelector('.la-row__tale').innerHTML = taleHtml(found.entry, { gap: describeArchiveGaps(found.entries).get(id), monthKey: shown.monthKey });
    setRowOpen(row, true);
    tellBefore(row, found.entry);
}

function findEntry(month, id) {
    for (const entries of month?.byLeague.values() || []) {
        const entry = entries.find((candidate) => candidate.id === id);
        if (entry) return { entry, entries: entries.filter((candidate) => candidate.totalStars > 0) };
    }
    return null;
}

/** Adds what changed since the month before, once that month is read. */
async function tellBefore(row, entry) {
    const months = listChartedMonths();
    const beforeKey = months[months.indexOf(shown.monthKey) - 1];
    const line = row.querySelector('[data-la-before]');
    if (!beforeKey || !line) return;
    const month = await reader.month(beforeKey).catch(() => null);
    if (!line.isConnected || !month || month.missing.length) return;
    line.innerHTML = beforeHtml(entry, findEntry(month, entry.id)?.entry, beforeKey);
}

// ── The pages ────────────────────────────────────────────────────────────

function drawControls() {
    const months = listChartedMonths();
    const monthsEl = part('months');
    const leagues = getLeaguesWithClasses();
    const mine = new Set((state.get('allTeachersClasses') || []).map((c) => c.questLevel));
    const held = frame.contains(document.activeElement) ? document.activeElement.dataset : null;
    monthsEl.hidden = !months.length;
    monthsEl.innerHTML = months.length ? monthsHtml(months, view.journal ? '' : view.monthKey) : '';
    part('leagues').hidden = !leagues.length;
    part('leagues').innerHTML = leaguesHtml(leagues, view.league, mine);
    const look = view.monthKey && !view.journal ? monthLook(view.monthKey) : null;
    part('chapter').textContent = view.journal ? 'Map Journal · the realms each class reached' : look ? `${monthLong(view.monthKey)} · ${look.chapter}` : 'Team Quest · past months';
    frame.style.setProperty('--la-a', look?.accent[0] || '#8e62ea');
    frame.style.setProperty('--la-b', look?.accent[1] || '#4a2599');
    part('journal-btn').classList.toggle('is-active', view.journal);
    part('journal-btn').setAttribute('aria-pressed', String(view.journal));
    part('page').hidden = view.journal;
    part('journal').hidden = !view.journal;
    // The pressed button was drawn afresh: the keyboard stays on it.
    const again = held && (held.laMonth ? `[data-la-month="${held.laMonth}"]` : held.laStep ? `[data-la-step="${held.laStep}"]` : '');
    if (again || held?.laLeague) {
        const next = again ? monthsEl.querySelector(again) : [...part('leagues').children].find((el) => el.dataset.laLeague === held.laLeague);
        (next?.disabled ? monthsEl.querySelector('.la-month.is-active') : next)?.focus({ preventScroll: true });
    }
    [monthsEl.querySelector('.la-trail'), part('leagues')].forEach((strip) => {
        const active = strip?.querySelector('.is-active');
        if (!active) return;
        const [box, own] = [strip.getBoundingClientRect(), active.getBoundingClientRect()];
        strip.scrollLeft += own.left + own.width / 2 - box.left - box.width / 2;
    });
}

/** The part of the month in view: a Map of league to ranked entries. */
function inView() {
    const leagues = view.league === ALL ? [...shown.byLeague.keys()] : [view.league];
    return new Map(leagues.filter((league) => shown.byLeague.has(league)).map((league) => [league, shown.byLeague.get(league)]));
}

function drawMonth({ arriving = false } = {}) {
    const { monthKey } = shown;
    const leagueMap = inView();
    const mine = myClasses();
    const query = foldArchiveText(view.query);
    const warning = shown.missing.length ? missingHtml(shown.missing) : '';
    const list = part('list');
    const raced = [...leagueMap].filter(([, entries]) => entries.some((entry) => entry.totalStars > 0));
    const parties = mapParties(leagueMap, { league: view.league, mine });

    if (query) {
        const hits = [...leagueMap.values()].flat().filter((entry) => foldArchiveText(entry.name).includes(query));
        list.innerHTML = warning + foundHtml(leagueMap, hits, { query: view.query.trim(), league: view.league, mine, monthKey, open: view.open });
    } else if (raced.length) {
        // In "All leagues", a league where nobody earned a star gets no page.
        list.innerHTML = warning + raced.map(([league, entries]) => sheetHtml(league, entries, { mine, monthKey, open: view.open })).join('');
    } else {
        list.innerHTML = warning + (leagueMap.size
            ? messageHtml('tent', 'The road was quiet', `Nobody gathered a star in ${monthLong(monthKey)}, so no race was drawn.`)
            : messageHtml('tent', 'No parties here', `No class raced in this league in ${monthLong(monthKey)}.`));
    }
    part('notes').innerHTML = notesHtml({ leagueMap, league: view.league, mine, closures: closuresOf(monthKey), monthKey });
    drawParties(parties, mine);
    list.classList.toggle('is-arriving', arriving && !query);
    if (arriving) { list.scrollTop = 0; part('page').scrollTop = 0; walk(); }
}

/** After a change of league or search, on the page that is open. */
function redraw() {
    if (view.journal) { showJournal(); return; }
    if (!shown || shown.monthKey !== view.monthKey) return;
    const leagueBefore = part('list').dataset.league;
    part('list').dataset.league = view.league;
    drawMonth({ arriving: leagueBefore !== view.league });
}

async function showMonth(monthKey) {
    const now = ++turn;
    view.monthKey = monthKey;
    view.open = '';
    drawControls();
    // A month already read turns at once; only a real wait shows the waiting page.
    const reading = reader.month(monthKey);
    const slow = setTimeout(() => {
        if (now !== turn) return;
        part('list').innerHTML = loadingHtml(monthKey);
        part('notes').innerHTML = '';
        drawParties([], new Set());
    }, 90);
    paintLandSoon(monthKey);
    try {
        const month = await reading;
        if (now !== turn) return;
        shown = month;
        part('list').dataset.league = view.league;
        drawMonth({ arriving: true });
    } catch (error) {
        console.error('League Archive:', error);
        if (now !== turn) return;
        shown = null;
        part('notes').innerHTML = '';
        drawParties([], new Set());
        part('list').innerHTML = messageHtml('warn', 'This page would not open', 'The month could not be read just now.', retryHtml());
    } finally { clearTimeout(slow); }
}

/** September: no month has closed yet. */
function showFirstPage() {
    turn += 1;
    shown = null;
    drawParties([], new Set());
    paintLandSoon(utils.getMonthKey(new Date()));
    part('notes').innerHTML = '';
    part('list').innerHTML = messageHtml('quill', 'The first page is still being drawn', 'Each month’s race is kept here once the month closes. Until then, the Map Journal shows the realms your classes reached.');
}

/** The Map Journal takes the page while it is open; `classId` is the page to find. */
async function showJournal(classId = '') {
    const now = ++turn;
    const host = part('journal');
    try {
        const { renderMapJournalHtml } = await import('./mapJournal.js');
        if (now !== turn || !view.journal) return;
        host.innerHTML = renderMapJournalHtml({ league: view.league, query: view.query });
        host.scrollTop = 0;
        const page = classId && [...host.querySelectorAll('[data-mj-class]')].find((el) => el.dataset.mjClass === classId);
        if (page) { page.classList.add('is-found'); page.scrollIntoView({ block: 'center' }); }
    } catch (error) {
        console.error('Map Journal:', error);
        if (now === turn) host.innerHTML = messageHtml('warn', 'The Map Journal would not open', 'Please try again.', retryHtml());
    }
}

// ── The map ──────────────────────────────────────────────────────────────

/** Paints the month's own land (features/questWorld: drawn once, then kept on the device). */
function paintLandSoon(monthKey) {
    const season = monthLook(monthKey).key;
    clearTimeout(landTimer);
    if (landKey === season) return;
    const map = part('map');
    map.classList.remove('is-painted');
    landTimer = setTimeout(async () => {
        try {
            const { paintLand, forgetLands } = await import('../../features/questWorld/worldPainter.js');
            const { image } = await paintLand({ season, light: 'day', width: 1600, lite: detectLowPowerTier() });
            if (monthLook(view.monthKey || monthKey).key !== season) return;
            const canvas = map.querySelector('[data-la-land]');
            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
            landKey = season;
            map.classList.add('is-painted');
            // It is on the canvas now: its picture need not stay in memory too.
            forgetLands((name) => !name.startsWith(`land-${season}-day-`));
        } catch (error) { quietly('ui/modals/leagueArchive.js')(error); }
    }, landKey ? LAND_AFTER_MS : 0);
}

let standing = [];
function drawParties(parties, mine) {
    const map = part('map');
    // Medallions keep their size on a small map, so there they stand further apart.
    const width = map.clientWidth || 640;
    const spots = placeOnMap(parties, Math.min(150, Math.max(70, (40 / width) * 1600)));
    standing = parties.map((entry) => ({ entry, spot: spots.get(entry.id) }));
    map.querySelector('[data-la-parties]').innerHTML = mapPartiesHtml(parties, spots, { mine, league: view.league, width });
    map.querySelector('[data-la-walk]').hidden = !parties.length || calm();
}

/** Every party walks its month again, from the village to where it stopped. */
function walk() {
    if (calm() || !standing.length) return;
    const world = frame.querySelector('.la-map__world');
    const { clientWidth: width, clientHeight: height } = world;
    if (!width) return;
    const tokens = new Map([...world.querySelectorAll('.la-token')].map((el) => [el.dataset.laParty, el]));
    const furthest = Math.max(...standing.map(({ entry }) => entry.progress), 1);
    standing.forEach(({ entry, spot }) => {
        const token = tokens.get(entry.id);
        if (!token) return;
        token.getAnimations().forEach((animation) => animation.cancel());
        token.animate(walkedPath(entry, spot).map(({ x, y }) => ({ transform: `translate3d(${(x * width).toFixed(1)}px, ${(y * height).toFixed(1)}px, 0)` })), {
            // Everyone sets out together; who got further walks longer.
            duration: WALK_MS * (0.45 + 0.55 * Math.min(1, entry.progress / furthest)), delay: 240, easing: 'cubic-bezier(.35,.1,.3,1)', fill: 'backwards'
        });
    });
}

/**
 * Opens the League Archive on the latest closed month. `league` preselects a league (else the header's
 * league, else all). `journal` opens it on the Map Journal, at the page of `classId`. `reads` stands
 * in for the school's records (the preview page).
 */
export function openLeagueArchive({ league = null, journal = false, classId = '', reads } = {}) {
    if (!buildFrame()) return undefined;
    if (!isOpen()) openedFrom = document.activeElement;
    reader = createArchiveReader({ reads });
    shown = null;
    clearSearch();
    const leagues = getLeaguesWithClasses();
    const preferred = league || state.get('globalSelectedLeague');
    const months = listChartedMonths();
    Object.assign(view, { league: leagues.includes(preferred) ? preferred : leagues.length === 1 ? leagues[0] : ALL, monthKey: months.at(-1) || '', journal, open: '' });
    showAnimatedModal(MODAL_ID);
    frame.focus({ preventScroll: true });
    drawControls();
    if (journal) return showJournal(classId);
    if (view.monthKey) return showMonth(view.monthKey);
    return showFirstPage();
}
