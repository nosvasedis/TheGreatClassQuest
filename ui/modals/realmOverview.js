// ui/modals/realmOverview.js
// The realm window: tap a realm or the Crystal Portal on the Team Quest map and look into it.
// Its picture is the living map itself seen close up (./realmWindow.js), with every party on its
// true place on the road; picking another stop flies the camera there. Beside it, where each class
// of the league stands, kept fresh while the window is open. Markup: ./realmOverviewView.mjs and
// ./crystalPortalView.mjs; the Portal's own data: ./crystalPortal.js; shell: ./milestoneShell.js.

import '../../styles/realm_overview.css';
import '../../styles/quest_ranks.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { QUEST_MAP_ZONES } from '../../features/questMapZones.mjs';
import { classPortalStatus, ownsClass } from '../../features/questPortal.js';
import { morphInto } from '../../utils/domMorph.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { realmOverviewHtml, realmPiecesHtml } from './realmOverviewView.mjs';
import { realmTokensHtml } from './realmWindowView.mjs';
import { hangRealmWindow } from './realmWindow.js';
import { openMilestoneShell } from './milestoneShell.js';

const PORTAL_STOP = 'portal';
const STOPS = [...QUEST_MAP_ZONES.map((zone) => zone.id), PORTAL_STOP];
// Map waypoints use `diamond` for the Crystal Realm.
const ZONE_ALIASES = { diamond: 'crystal' };
const modeOf = (stop) => (stop === PORTAL_STOP ? 'portal' : 'zone-overview');

let open = null;
// The Portal's data and styles, loaded the first time a window turns to it.
let portal = null;
async function loadPortal() {
    portal ||= await import('./crystalPortal.js');
}

/** Every class of the selected league with the same goal/stars the map uses. */
export function collectLeagueParties(league) {
    const allStudentScores = state.get('allStudentScores') || [];
    const allStudents = state.get('allStudents') || [];
    const classes = (state.get('allSchoolClasses') || []).filter((c) => c.questLevel === league);

    return classes.map((c) => {
        const students = allStudents.filter((s) => s.classId === c.id);
        const goal = utils.calculateMonthlyClassGoal(
            c,
            students.length,
            state.get('schoolHolidayRanges'),
            state.get('allScheduleOverrides')
        );
        const { totalStars, classBonus } = utils.getClassMonthlyQuestStars(c, students, allStudentScores);
        const progress = goal > 0 ? (totalStars / goal) * 100 : 0;
        return {
            id: c.id,
            name: c.name || 'Class',
            logo: c.logo || '🏫',
            level: (Number(c.difficultyLevel) || 0) + 1,
            goal,
            stars: totalStars,
            questBonus: Number(classBonus) || 0,
            progress,
            completedAt: c.questCompletedAt || null,
            portal: classPortalStatus(c, { students }),
            owned: ownsClass(c)
        };
    }).sort(utils.sortTeamQuestEntries);
}

function currentView(session) {
    // The league whose map is on show: in the general view, or peeking at another league, the header's is not it.
    const league = state.getLeaderboardEffectiveLeague();
    return { zoneId: session.stop, league, parties: collectLeagueParties(league), activeClassId: state.get('globalSelectedClassId') || null };
}

const piecesFor = (view) => (view.zoneId === PORTAL_STOP ? portal.portalPieces(view) : realmPiecesHtml(view));

/** Writes the live pieces; nodes that stay the same are left alone. */
function refresh(session) {
    const view = currentView(session);
    if (!view.league) return;
    const { root } = session;
    const pieces = piecesFor(view);
    morphInto(root.querySelector('[data-ro-plate]'), pieces.plate);
    morphInto(root.querySelector('[data-ro-trail]'), pieces.trail);
    morphInto(root.querySelector('[data-ro-list]'), pieces.list);
    morphInto(root.querySelector('[data-ro-tokens]'), realmTokensHtml(view.parties, view.activeClassId));
}

/** The Portal asks for the year's record once it is on show. */
function afterTurn(session) {
    if (session.stop !== PORTAL_STOP) return;
    portal.portalShown(session.root, () => { if (open === session && session.stop === PORTAL_STOP) refresh(session); });
}

async function turnTo(session, stop, { focus = false } = {}) {
    if (stop === session.stop) return;
    if (stop === PORTAL_STOP) await loadPortal();
    if (open !== session) return;
    session.stop = stop;
    const { root } = session;
    session.modal.dataset.modalMode = modeOf(stop);
    STOPS.forEach((id) => root.classList.toggle(`ro--${id}`, id === stop));
    const list = root.querySelector('[data-ro-list]');
    list.setAttribute('aria-labelledby', `ro-tab-${stop}`);
    list.scrollTop = 0;
    refresh(session);
    root.classList.remove('is-arriving');
    void root.offsetWidth;
    root.classList.add('is-arriving');
    session.window.look(stop, { glide: true });
    afterTurn(session);
    if (focus) root.querySelector(`[data-realm-pick="${stop}"]`)?.focus({ preventScroll: true });
}

function bindWindow(session) {
    const { root } = session;
    const go = (stop) => turnTo(session, stop, { focus: true }).catch(quietly('ui/modals/realmOverview.js'));
    root.addEventListener('click', (event) => {
        if (event.target.closest('[data-portal-guardian]')) { portal?.faceGuardian(); return; }
        if (event.target.closest('[data-portal-realm]')) { go('crystal'); return; }
        const pick = event.target.closest('[data-realm-pick]');
        if (pick) go(pick.dataset.realmPick);
    });
    root.addEventListener('keydown', (event) => {
        if (!event.target.closest('[data-realm-pick]')) return;
        const at = STOPS.indexOf(session.stop);
        const to = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: STOPS.length - 1 }[event.key];
        if (!STOPS[to]) return;
        event.preventDefault();
        go(STOPS[to]);
    });
}

/** Opens the window at a realm (`bronze` | `silver` | `gold` | `crystal`/`diamond`) or at the `portal`. */
export async function openRealmWindow(place) {
    const stop = ZONE_ALIASES[place] || place;
    if (!state.getLeaderboardEffectiveLeague() || !STOPS.includes(stop)) return;
    if (stop === PORTAL_STOP) await loadPortal();
    if (open) { await turnTo(open, stop); return; }

    const session = { stop, root: null, window: null, modal: null, stops: [] };
    const shell = openMilestoneShell(modeOf(stop), {
        onLeave: () => {
            if (open === session) open = null;
            session.stops.forEach((fn) => fn());
            session.window?.destroy();
        }
    });
    if (!shell) return;
    open = session;
    session.modal = shell.modal;
    const view = currentView(session);
    shell.content.innerHTML = realmOverviewHtml(view, piecesFor(view));
    session.root = shell.content.querySelector('[data-ro]');
    session.root.classList.add('is-arriving');
    shell.modal.setAttribute('aria-labelledby', 'ro-title');
    bindWindow(session);
    shell.reveal();
    session.window = hangRealmWindow(session.root, stop, { league: view.league });
    afterTurn(session);

    let queued = 0;
    const queueRefresh = () => {
        cancelAnimationFrame(queued);
        queued = requestAnimationFrame(() => { if (open === session) refresh(session); });
    };
    session.stops.push(
        () => cancelAnimationFrame(queued),
        state.subscribe(['allStudentScores', 'allStudents', 'allSchoolClasses', 'globalSelectedClassId', 'globalSelectedLeague', 'leaderboardLeagueOverride'], queueRefresh)
    );
}

export const openZoneOverviewModal = (zoneType) => openRealmWindow(zoneType);
