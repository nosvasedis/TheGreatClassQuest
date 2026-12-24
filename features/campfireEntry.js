// Hero Campfire entry points: the Campfire strip in the Adventure Log (under today's button),
// a small Home reminder badge, and the Oath Board shortcut. The heavy scene and service load only on click.
import { quietly } from '../utils/runtimeMetrics.js';
import * as state from '../state.js';
import { canUseFeature } from '../utils/subscription.js';
import { getTodayDateString, getLocalIsoDateString } from '../utils.js';
import { showToast } from '../ui/effects.js';
import { evaluateOathEvidence } from './emberOathEvidence.mjs';
import { classDayNow } from './oathCalendarLive.js';
import { classDayShort } from './oathCalendar.mjs';
import { escapeHtml } from '../utils/html.mjs';
import { showCampfireVeil } from './campfire/campfireVeil.js';

const FLAME = '<g class="campfire-flame"><path fill="#ee4a2a" d="M30 0C46 22 58 34 53 52 48 71 13 73 5 53-3 34 19 25 19 11c7 6 10 11 9 18C36 20 36 11 30 0Z"/>' +
    '<path fill="#ff9a30" d="M30 22c12 15 17 24 11 34-6 12-24 11-28-1-4-13 11-20 12-28l5 12c5-6 3-10 0-17Z"/><path fill="#ffe07a" d="M29 42c5 8 11 12 5 19-6 6-15 1-13-6 1-5 7-7 8-13Z"/></g>';
/** The camp under the diary: moonlit hills, pines, a glowing tent and the fire. One small drawing. */
const CAMP = '<svg class="campfire-camp" viewBox="0 0 560 120" preserveAspectRatio="xMinYMax slice" aria-hidden="true">' +
    '<circle cx="140" cy="42" r="10" fill="#fff3cf"/><circle cx="137" cy="39" r="2.4" fill="#ecd9ae"/><circle cx="143" cy="46" r="1.8" fill="#ecd9ae"/>' +
    '<path fill="#4a3f8c" d="M0 78q70-44 150-16t150-10 130 6 130-8v70H0Z"/><path fill="#2c2f74" d="M0 92q90-20 200-8t200-4 160 2v38H0Z"/>' +
    '<path fill="#1b2158" d="m8 104 14-46 14 46Zm26 2 10-32 10 32Zm366 0 12-40 12 40Zm28 0 16-52 16 52Zm38 0 11-36 11 36Zm26 0 15-48 15 48Zm36 0 11-34 11 34Z"/>' +
    '<path fill="#151a4a" d="M0 102q140-10 280-2t280-4v24H0Z"/>' +
    '<path fill="#c8683a" d="m8 104 34-54 34 54Z"/><path fill="#ffd98a" d="m29 104 13-40 13 40Z"/><path stroke="#7a3b2a" stroke-width="2.4" d="m46 44-6 10m-2-10 6 10"/>' +
    '<g class="campfire-lit"><ellipse cx="96" cy="106" rx="74" ry="13" fill="#ff9a3c" opacity=".38"/></g>' +
    '<g transform="translate(68 38)">' + FLAME + '</g><path stroke="#6b3a2c" stroke-width="8" stroke-linecap="round" d="m73 108 44-9m-44 0 44 9"/></svg>';
const LANTERN = '<span class="campfire-lantern" aria-hidden="true"></span>';
const completed = new Set();
const igniting = new Set();
const synced = new Set();
const dismissKey = classId => 'gcq_campfire_dismissed_' + classId + '_' + getLocalIsoDateString();
const isDismissed = classId => { try { return localStorage.getItem(dismissKey(classId)) === '1'; } catch { return false; } };

const LATER_BUTTON = '<button type="button" class="campfire-later" data-campfire-later aria-label="Not today: hide the Campfire until tomorrow" title="Not today"><i class="fas fa-times" aria-hidden="true"></i></button>';

/** Adventure Log hearth: a little night scene under today's button, once a hero is crowned. Pure markup (also used by the preview harness). */
export function campfireChipMarkup({ held = false, igniting: ignite = false, line = '' } = {}) {
    const sparks = ignite ? '<span class="campfire-chip__sparks" aria-hidden="true">' + Array.from({ length: 12 }, (_, i) => '<i style="--i:' + i + '"></i>').join('') + '</span>' : '';
    return '<div class="campfire-hearth' + (held ? ' is-held' : '') + (ignite ? ' is-igniting' : '') + '">' + CAMP + sparks +
        '<button type="button" class="campfire-chip" data-campfire-open><span class="campfire-chip__text">' +
        '<strong>' + (held ? 'The embers are resting' : 'Hero Campfire') + '</strong>' +
        '<small>' + (held ? 'We gathered today. You can relight it.' : line ? escapeHtml(line) : 'Two minutes to end the lesson together') + '</small></span>' +
        '<span class="campfire-chip__cta gcq-btn" aria-hidden="true">' + (held ? '<i class="fas fa-redo-alt"></i><span>Relight</span>' : '<i class="fas fa-fire"></i><span>Gather</span>') + '</span></button>' +
        (held ? '' : LATER_BUTTON) + '</div>';
}

/** Home greeting-card reminder badge (same family as the other `home-pill`s), with the same "Not today" ✕. */
export function campfireHomePillMarkup({ held = false, igniting: ignite = false } = {}) {
    return '<div class="date-pill home-pill home-pill--campfire campfire-home-pill' + (held ? ' is-held' : '') + (ignite ? ' is-igniting' : '') + '">' +
        '<span class="home-pill__shine" aria-hidden="true"></span>' +
        '<button type="button" class="campfire-home-pill__open" data-campfire-open>' + LANTERN +
        '<span class="home-pill__body"><span class="home-pill__eyebrow">' + (held ? 'Campfire held' : 'Hero Campfire') + '</span>' +
        '<span class="home-pill__title">' + (held ? 'Relight the embers' : 'Gather round') + '</span></span></button>' +
        LATER_BUTTON + '</div>';
}

/** The Ember Oaths card (Adventure Log) or tool (My Classes). */
export function oathsButtonMarkup({ ready = 0, variant = 'log', disabled = false, line = '' } = {}) {
    const badge = ready ? '<span class="campfire-oaths-badge">' + ready + ' ready</span>' : '';
    const off = disabled ? ' disabled aria-disabled="true" title="Select a class in the header first"' : '';
    // My Classes card tool (styles/class_cards.css): name plus a hint, like its neighbours.
    if (variant === 'class') return '<button type="button" data-campfire-oaths class="mc-tool mc-tool--oaths campfire-class-oaths" title="Ember Oaths: the promises each student is keeping"' + off + '><span class="mc-tool__icon" aria-hidden="true"><i class="fas fa-fire-alt"></i></span><span class="mc-tool__text"><span class="mc-tool__name">Ember Oaths</span><span class="mc-tool__hint">' + (escapeHtml(line) || 'Students\' promises') + '</span></span>' + badge + '</button>';
    // The Adventure Log card: same shape as Attendance and Quest Assignment beside it (styles/diary_book.css).
    return '<button type="button" data-campfire-oaths class="al-tool al-tool--oaths"' + off + '><span class="al-tool__icon" aria-hidden="true"><i class="fas fa-fire-alt"></i></span><span class="al-tool__title">Ember Oaths</span><span class="al-tool__status">' + (escapeHtml(line) || 'The heroes\' promises') + '</span>' + badge + '</button>';
}

/** Warm the scene and its service before the tap, so opening only waits for today's lesson. */
let prefetched = null;
function prefetchCampfire() {
    prefetched ||= Promise.all([import('./campfire/campfireService.js'), import('./campfire/campfireScene.js')]).catch(() => { prefetched = null; });
    return prefetched;
}
function idlePrefetch() {
    if (prefetched) return;
    const run = () => prefetchCampfire();
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 4000 }); else setTimeout(run, 2000);
}

function todaysLog(classId) {
    return (state.get('allAdventureLogs') || []).find(l => l.classId === classId && l.date === getTodayDateString());
}
function readyCount(classId) {
    if (!state.get('hasLoadedEmberOaths')) return 0;
    // Same rule as the Oath Board, so a virtue promise filled by stars counts here too.
    const facts = { awards: state.get('allAwardLogs') || [], writtenScores: state.get('allWrittenScores') || [], today: getLocalIsoDateString() };
    return (state.get('allEmberOaths') || []).filter(o => o.classId === classId && o.status === 'active' && evaluateOathEvidence(o, facts).ready).length;
}

export function mountCampfireEntry(host, classId, { oathsOnly = false, home = false } = {}) {
    if (!host) return;
    // Home redraws the greeting often; an unchanged badge stays put instead of popping in again.
    // (Taking a node out and back in would restart its animations, so it is only moved if needed.)
    const existing = host.querySelector(':scope > .campfire-entry');
    if (!canUseFeature('heroCampfire')) { existing?.remove(); return; }
    if (!classId) {
        existing?.remove();
        if (!home && !oathsOnly) mountDisabledOathsButton(host);
        return;
    }
    const c = state.get('allTeachersClasses').find(item => item.id === classId); if (!c) { existing?.remove(); return; }
    watchOaths();
    const log = todaysLog(classId);
    const celebrationClosed = document.getElementById('hero-celebration-modal')?.classList.contains('hidden') !== false;
    const key = classId + '_' + getTodayDateString();
    const held = completed.has(key);
    // A fire held on another laptop (school vs home) is only known to the database: ask once per class and day.
    if (!oathsOnly && !held && log && !synced.has(key)) {
        synced.add(key);
        import('./campfire/campfireService.js').then(m => m.syncCampfireStatus(classId))
            .then(session => { if (session?.status === 'completed' || session?.status === 'skipped') window.dispatchEvent(new CustomEvent('gcq:campfire-updated', { detail: { classId } })); })
            .catch(() => synced.delete(key));
    }
    const ready = !oathsOnly && c.campfireEnabled !== false && log && celebrationClosed && !isDismissed(classId);
    if (home && !ready) { existing?.remove(); return; }
    const lines = classDayShort(classDayNow(classId));
    const entry = document.createElement('div');
    entry.className = 'campfire-entry' + (home ? ' campfire-entry--home' : '') + (oathsOnly ? ' campfire-entry--class' : '');
    entry.dataset.classId = classId;
    if (ready) {
        entry.insertAdjacentHTML('beforeend', home
            ? campfireHomePillMarkup({ held, igniting: igniting.has(key) })
            : campfireChipMarkup({ held, igniting: igniting.has(key), line: lines.hearth }));
        igniting.delete(key);
        const button = entry.querySelector('[data-campfire-open]');
        // The fire is on its way the moment Gather is tapped: the veil covers the loading, then lifts over the scene.
        button.onpointerenter = button.onfocus = prefetchCampfire;
        button.onclick = async () => {
            if (button.disabled) return;
            button.disabled = true;
            const veil = showCampfireVeil({ held });
            try {
                const m = await import('./campfire/campfireService.js');
                if (!veil.cancelled) await m.openCampfire(classId, { onStep: key => veil.step(key), isCancelled: () => veil.cancelled });
            }
            catch (e) { showToast(e.message || 'Could not open Campfire.', 'error'); }
            finally { veil.lift(); button.disabled = false; }
        };
        idlePrefetch();
        const later = entry.querySelector('[data-campfire-later]');
        if (later) later.onclick = () => { try { localStorage.setItem(dismissKey(classId), '1'); } catch {} refreshEntries(); showToast('The Campfire will wait until the next lesson. 🌙', 'info'); };
    }
    // Ember Oaths keeps its own place, whether the fire is lit or not.
    if (!home) {
        entry.insertAdjacentHTML('beforeend', oathsButtonMarkup({ ready: readyCount(classId), variant: oathsOnly ? 'class' : 'log', line: lines.oaths }));
    }
    const oaths = entry.querySelector('[data-campfire-oaths]');
    if (oaths) oaths.onclick = () => import('../ui/modals/emberOaths.js').then(m => m.openOathBoard(classId)).catch(e => showToast(e.message, 'error'));
    // Older hosts kept the trash can last, so Oaths sits just left of it there.
    const trash = oathsOnly ? host.querySelector(':scope > .delete-class-btn') : null;
    if (existing && existing.className === entry.className && existing.dataset.classId === entry.dataset.classId
        && existing.innerHTML === entry.innerHTML) {
        if (home && host.firstElementChild !== existing) host.prepend(existing);
        return;
    }
    existing?.remove();
    if (trash) host.insertBefore(entry, trash); else if (home) host.prepend(entry); else host.append(entry);
}

/** No header class selected: Ember Oaths stays visible but greyed out, like the cards beside it. */
function mountDisabledOathsButton(host) {
    const entry = document.createElement('div');
    entry.className = 'campfire-entry';
    entry.insertAdjacentHTML('beforeend', oathsButtonMarkup({ disabled: true }));
    host.append(entry);
}

function refreshEntries() {
    const classId = state.get('globalSelectedClassId');
    mountCampfireEntry(document.querySelector('.al-primary-actions'), classId);
    const home = document.getElementById('home-reminders-container');
    if (home) mountCampfireEntry(home, classId, { home: true });
}

/** The "N ready" badges need the year's promises; start that one small listener once, off the critical path. */
let watching = false;
function watchOaths() {
    if (watching || state.get('hasLoadedEmberOaths') || state.get('currentUserRole') !== 'teacher') return;
    watching = true;
    setTimeout(() => import('../db/actions/emberOaths.js').then(m => m.ensureEmberOathsListener()).catch(quietly('features/campfireEntry.js')).finally(() => { watching = false; }), 1500);
}

/** Keep every "N ready" badge true while promises change (check-ins, moments, keeping one). */
function refreshReadyBadges() {
    document.querySelectorAll('.campfire-entry[data-class-id] [data-campfire-oaths]').forEach(button => {
        const ready = readyCount(button.closest('.campfire-entry').dataset.classId);
        let badge = button.querySelector('.campfire-oaths-badge');
        if (!ready) { badge?.remove(); return; }
        if (!badge) { badge = document.createElement('span'); badge.className = 'campfire-oaths-badge'; button.append(badge); }
        badge.textContent = ready + ' ready';
    });
}
state.subscribe(['allEmberOaths', 'allAwardLogs'], refreshReadyBadges);

window.addEventListener('gcq:campfire-updated', async event => {
    const m = await import('./campfire/campfireService.js');
    const classId = event.detail?.classId;
    const status = classId ? m.getCachedCampfire(classId)?.status : null;
    if (status === 'completed') completed.add(classId + '_' + getTodayDateString());
    // "Not today" on the projector rests the card exactly like its ✕ does.
    if (status === 'skipped') { try { localStorage.setItem(dismissKey(classId), '1'); } catch {} }
    refreshEntries();
});
window.addEventListener('gcq:hero-crowned', event => {
    if (!canUseFeature('heroCampfire') || !event.detail?.classId) return;
    igniting.add(event.detail.classId + '_' + getTodayDateString());
    refreshEntries();
    import('./campfire/campfireService.js').then(m => m.igniteCampfire(event.detail)).catch(e => showToast('Campfire preparation: ' + e.message, 'error'));
});
window.addEventListener('gcq:campfire-reset', () => { completed.clear(); igniting.clear(); synced.clear(); document.querySelectorAll('.campfire-entry').forEach(e => e.remove()); });
window.addEventListener('gcq:campfire-error', e => showToast(e.detail, 'error'));
document.addEventListener('home:rendered', () => {
    // The badge sits first among the greeting card's reminder badges.
    const host = document.getElementById('home-reminders-container');
    if (host) mountCampfireEntry(host, state.get('globalSelectedClassId'), { home: true });
});
