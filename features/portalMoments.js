// features/portalMoments.js
// What the teacher sees when a class reaches the Crystal Portal, over whatever is on screen
// (the projector included):
//  - stepping through: the Portal banner, a little story of its own (the class emblem goes up the
//    path into the Portal, a flash, and the new rank crest rises); tapping it opens
//    the full story (ui/modals/portalStory.js). Afterwards the app's notification keeps a
//    "Watch the story" button;
//  - stars full but a rune still sleeps, or the Guardian waits: the same banner at the sealed
//    gate (once per class, per state, per session), opening the gate's story.
// The watcher also catches a crossing saved on another device (Quest Remote on the phone, a
// second laptop), so every screen of the teacher celebrates it once.
// Banners take turns with the realm arrivals and wait for an open Portal scene (momentCard.js).
// Growth leagues hear the same news without ranks, levels or counts (story.growth).
// Rules: questRanksCore.mjs; story text: portalStoryCore.mjs; the gate: portalStage/portalStage.js;
// banner CSS: moment_card.css, portal_moments.css.
import { quietly } from '../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import '../styles/portal_moments.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { rankCrestSvg } from './questRankCrest.mjs';
import { buildPortalStory, normalizeCrossing, portalMomentKey } from './portalStoryCore.mjs';
import { displayLevelOf } from './questRanksCore.mjs';
import { TOKEN_RIMS } from './questArt/questCrests.mjs';
import { showMomentCard } from './momentCard.js';
import { dressStage, lightNow, stageHtml, stillStage } from './portalStage/portalStage.js';

const BANNER_MS = { open: 14000, sealed: 12000, guardian: 12000 };
const REMOTE_DELAY_MS = 2500;

const told = new Set();

function notify(options) {
    return import('../ui/effects.js').then(({ notify: show }) => show(options)).catch(() => null);
}

function playPortal(name, opts) {
    import('../audio.js').then(({ playPortalSfx }) => playPortalSfx(name, opts)).catch(quietly('features/portalMoments.js'));
}

/** Shows the Portal of the class's own league (the modal follows the selected league). */
function openPortal(classData) {
    if (classData?.questLevel && !state.get('globalSelectedLeague')) state.set('globalSelectedLeague', classData.questLevel);
    import('../ui/modals/crystalPortal.js').then(({ openCrystalPortalModal }) => openCrystalPortalModal()).catch(quietly('features/portalMoments.js'));
}

function openGuardian(classId) {
    import('./portalGuardian.js').then(({ openPortalGuardian }) => openPortalGuardian(classId)).catch(quietly('features/portalMoments.js'));
}

function openStory(story, classData) {
    import('../ui/modals/portalStory.js')
        .then(({ openPortalStory }) => openPortalStory(story, {
            onPortal: () => openPortal(classData),
            onGuardian: () => openGuardian(classData.id)
        }))
        .catch((error) => console.warn('Portal story failed to open', error));
}

function rosterOf(classId) {
    return (state.get('allStudents') || []).filter((s) => s.classId === classId);
}

function monthName(date = new Date()) {
    try { return date.toLocaleString('en-GB', { month: 'long' }); } catch (_) { return ''; }
}

/** The first rune still asleep, in words ("Focus needs 3★ more"). */
export function sleepingRuneLine(status) {
    const rune = status.runes.find((r) => !r.met && r.id !== 'guardian');
    if (!rune) return '';
    if (rune.id === 'virtues') {
        const short = rune.parts.filter((p) => !p.met).map((p) => `${p.label} ${Math.ceil(p.need - p.have)}★`);
        return `Four Virtues: still to light ${short.join(', ')}.`;
    }
    if (rune.id === 'lanterns') {
        const left = Math.max(1, rune.need - rune.have);
        return `Lanterns: ${left} more ${left === 1 ? 'hero needs' : 'heroes need'} ${rune.each}★ this month.`;
    }
    if (rune.id === 'ownLight') {
        return `Own Light: the heroes' own stars need ${Math.ceil(rune.need - rune.have)}★ more.`;
    }
    return '';
}

// ─── The banner ──────────────────────────────────────────────────────────────

/** The banner's markup (also used by the preview page). */
export function portalBannerHtml(story, light = lightNow()) {
    const open = story.variant === 'open';
    const tier = stillStage() ? 'still' : story.lite ? 'lite' : 'full';
    const cta = open ? 'Watch them step through' : (story.variant === 'guardian' ? 'See the Guardian' : 'See the gate');
    const prize = !open ? '' : `<span class="pe-crest">${story.growth ? `<span class="mo-seal"><b>${esc(story.logo)}</b><img src="${TOKEN_RIMS.gold}" alt=""></span>` : rankCrestSvg(story.toLevel)}</span>`;
    return `
        <div class="mo-card pe-card pe-card--${story.variant}" data-tier="${tier}" role="status" aria-label="${esc(story.headline)} ${esc(story.title)}">
            <div class="mo-view" aria-hidden="true">
                ${stageHtml({ light, tier, runes: story.runes, guardian: story.variant === 'guardian', small: true })}
                <span class="pe-walker"><span class="mo-seal"><b>${esc(story.logo)}</b><img src="${TOKEN_RIMS.gold}" alt="" draggable="false"></span></span>
                <span class="pe-flash"></span>
                ${prize}
            </div>
            <div class="mo-plate">
                <p class="mo-over">${esc(story.headline)}</p>
                <h2 class="mo-title">${esc(story.title)}</h2>
                <p class="mo-text">${esc(story.subtitle)}</p>
                <button type="button" class="mo-btn" data-mo-open><i class="fas fa-play" aria-hidden="true"></i>${esc(cta)}</button>
            </div>
            <button type="button" class="mo-close" data-mo-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <span class="mo-timer" aria-hidden="true"></span>
        </div>`;
}

/**
 * Shows one banner when its turn comes. Resolves with 'opened' (the story was opened), 'closed'
 * or 'timeout'. Hovering holds it on screen.
 */
export function showPortalBanner(story, classData) {
    const light = lightNow();
    const open = story.variant === 'open';
    return showMomentCard({
        html: portalBannerHtml(story, light),
        ms: BANNER_MS[story.variant] || 12000,
        opens: true,
        prepare: (card) => dressStage(card, { light }),
        shown: (card) => {
            card.classList.add('is-live');
            card.querySelector('.pt-stage').classList.add('is-lit', ...(open ? ['is-open'] : story.variant === 'guardian' ? ['is-guarded'] : []));
            playPortal('banner', { gate: !open, arriveAt: open ? 2.9 : 2.3 });
        }
    }).then((how) => {
        if (how === 'opened') openStory(story, classData);
        return how;
    });
}

/** The banner, and what follows it if nobody opened the story. */
function enqueue({ story, classData, after }) {
    showPortalBanner(story, classData).then((how) => { if (how !== 'opened') after?.(); }, () => after?.());
}

// ─── At the gate ─────────────────────────────────────────────────────────────

/** Stars are full but the Portal waits (once per class, per state, per session). */
export function announcePortalWaiting(classData, status) {
    if (!classData?.id || !status) return;
    const extra = `${status.state}|${status.runesLit}|${status.guardian?.triedToday ? 't' : ''}`;
    const key = portalMomentKey(classData.id, utils.getMonthKey(), 'gate', extra);
    if (told.has(key)) return;
    told.add(key);
    if (status.state === 'guardian' && status.guardian?.triedToday) return;
    const guardian = status.state === 'guardian';
    const line = sleepingRuneLine(status);
    const story = buildPortalStory({
        kind: 'gate',
        classData,
        roster: rosterOf(classData.id),
        status,
        sleepingLine: line,
        monthName: monthName(),
        lite: detectLowPowerTier()
    });
    const who = `${classData.logo || ''} ${classData.name || 'The class'}`.trim();
    enqueue({
        story,
        classData,
        after: () => notify({
            type: guardian ? 'praise' : 'info',
            title: guardian ? 'The Portal Guardian' : 'The Portal is sealed',
            icon: guardian ? '🗝️' : '🔮',
            key: `portal-${classData.id}`,
            duration: 9000,
            message: story.growth ? `${esc(who)} reached the Portal! ${esc(story.subtitle)}` : guardian
                ? `${esc(who)} filled the goal and lit every rune! The Guardian waits at the gate with ${status.guardian.questions} riddles.`
                : `${esc(who)} filled the goal, but a Portal rune still sleeps. ${esc(line)}`,
            actions: [
                guardian
                    ? { label: 'Face the Guardian', icon: 'fa-dungeon', onClick: () => openGuardian(classData.id) }
                    : { label: 'See the runes', icon: 'fa-gem', onClick: () => openPortal(classData) },
                { label: 'The story', icon: 'fa-play', onClick: () => openStory(story, classData) }
            ]
        })
    });
}

// ─── Stepping through ────────────────────────────────────────────────────────

function announceCrossingStory(classData, normalized) {
    const key = portalMomentKey(classData.id, utils.getMonthKey(), 'crossing');
    if (told.has(key) || !normalized) return;
    told.add(key);
    const story = buildPortalStory({
        kind: 'crossing',
        classData,
        roster: rosterOf(classData.id),
        crossing: normalized,
        monthName: monthName(),
        lite: detectLowPowerTier()
    });
    const who = `${classData.logo || ''} ${classData.name || 'The class'}`.trim();
    const gold = normalized.gold > 0 && normalized.heroesPaid > 0 ? ` +${normalized.gold} Gold for every hero.` : '';
    const ahead = story.next ? ` Next month: ${esc(story.next.text)}` : ' Next month the goal grows a little.';
    enqueue({
        story,
        classData,
        after: () => notify({
            type: 'praise',
            title: 'The Portal opens',
            icon: '🌀',
            key: `portal-${classData.id}`,
            duration: 12000,
            message: story.growth ? `${esc(who)} stepped through the Portal, every hero side by side!` : `${esc(who)} are now ${esc(story.toRank.title)} (Level ${story.toRank.displayLevel}).${gold}${ahead}`,
            actions: [
                { label: 'Watch the story', icon: 'fa-play', onClick: () => openStory(story, classData) },
                { label: 'Open the Portal', icon: 'fa-door-open', onClick: () => openPortal(classData) }
            ]
        })
    });
}

/** The class stepped through on this device: the banner, then the notification with the spoils. */
export function announcePortalCrossing(classData, crossing, status = null) {
    if (!classData?.id || !crossing) return;
    announceCrossingStory(classData, normalizeCrossing({ crossing, status }));
}

/**
 * Replays this month's crossing of a class already inside the Portal (its Team Quest map card).
 * Reads classes.portalCrossings[month]; an older crossing without that record is told from
 * the class's level alone.
 */
export function openCrossingStory(classData) {
    if (!classData?.id) return;
    const fresh = (state.get('allSchoolClasses') || []).find((c) => c.id === classData.id) || classData;
    const roster = rosterOf(fresh.id);
    const entry = fresh.portalCrossings?.[utils.getMonthKey()]
        || { level: Math.max(1, displayLevelOf(fresh.difficultyLevel) - 1), gold: 0 };
    const crossing = normalizeCrossing({ entry, classData: fresh, heroes: roster.length });
    openStory(buildPortalStory({ kind: 'crossing', classData: fresh, roster, crossing, monthName: monthName(), lite: detectLowPowerTier() }), fresh);
}

// ─── Crossings saved on another device ───────────────────────────────────────

let started = false;
let baselineFor = '';
let watchTimer = null;
const seenCrossings = new Set();

function ownClasses() {
    const uid = state.get('currentUserId');
    if (!uid || state.get('currentUserRole') !== 'teacher') return [];
    return (state.get('allSchoolClasses') || []).filter((c) => c?.id && c.createdBy?.uid === uid);
}

function watchCrossings() {
    watchTimer = null;
    const uid = state.get('currentUserId') || '';
    const classes = ownClasses();
    if (!classes.length) return;
    const monthKey = utils.getMonthKey();
    // The first look (and a different teacher signing in) only remembers what is already there.
    const baseline = baselineFor !== uid;
    if (baseline) { baselineFor = uid; seenCrossings.clear(); }
    for (const classData of classes) {
        const entry = classData.portalCrossings?.[monthKey];
        if (!entry) continue;
        const key = portalMomentKey(classData.id, monthKey, 'crossing');
        if (seenCrossings.has(key)) continue;
        seenCrossings.add(key);
        if (baseline || told.has(key)) continue;
        // This device's own crossing announces itself first; give it a moment.
        setTimeout(() => {
            if (told.has(key)) return;
            const fresh = (state.get('allSchoolClasses') || []).find((c) => c.id === classData.id) || classData;
            const roster = rosterOf(classData.id);
            announceCrossingStory(fresh, normalizeCrossing({ entry: fresh.portalCrossings?.[monthKey] || entry, classData: fresh, heroes: roster.length }));
        }, REMOTE_DELAY_MS);
    }
}

/** Starts watching the teacher's classes for crossings (once per page). Safe before sign-in. */
export function startPortalMoments() {
    if (started) return;
    started = true;
    state.subscribe(['allSchoolClasses'], () => {
        clearTimeout(watchTimer);
        watchTimer = setTimeout(watchCrossings, 800);
    });
    watchTimer = setTimeout(watchCrossings, 800);
}
