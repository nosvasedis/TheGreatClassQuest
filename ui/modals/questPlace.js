// ui/modals/questPlace.js
// A milestone of the Team Quest in a window of its own, for screens that have no travelling map beneath: the scroll
// map and the class's Chronicle on Home. The same place as on the travelling map (features/questWorld/places/).

import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { heroNow } from '../../features/heroForge/heroClothes.js';
import { classPortalStatus, completedThisMonth, ownsClass } from '../../features/questPortal.js';
import { REALM_STOPS, journalMonth, realmMonthKey } from '../../features/realmMomentsCore.mjs';
import { mountPlacePage } from '../../features/questWorld/places/placePage.js';
import { airNow } from '../../features/questWorld/places/placePictures.js';
import { readKeepers } from '../../features/questWorld/places/placeRecords.js';
import { BEYOND_MAX } from '../../features/questWorld/starwardWay.mjs';
import { isGrowthClass } from '../../features/portalStoryCore.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';

/** Every class of the league with the goal and the stars the map uses. */
export function collectLeagueParties(league) {
    const scores = state.get('allStudentScores') || []; const students = state.get('allStudents') || []; const mine = String(state.get('globalSelectedClassId') || '');
    const entries = (state.get('allSchoolClasses') || []).filter((c) => c.questLevel === league).map((c) => {
        const heroes = students.filter((s) => s.classId === c.id);
        const goal = utils.calculateMonthlyClassGoal(c, heroes.length, state.get('schoolHolidayRanges'), state.get('allScheduleOverrides'));
        const { totalStars, classBonus } = utils.getClassMonthlyQuestStars(c, heroes, scores);
        return { c, id: c.id, name: c.name || 'Class', goal, stars: totalStars, questBonus: Number(classBonus) || 0, progress: goal > 0 ? (totalStars / goal) * 100 : 0, heroes };
    });
    const colours = [...entries].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    return entries.sort(utils.sortTeamQuestEntries).map((e) => {
        const portal = classPortalStatus(e.c, { students: e.heroes });
        const inside = completedThisMonth(e.c); const sealed = e.progress >= 100 && !inside && Boolean(portal) && !portal.open; const page = journalMonth(e.c, realmMonthKey());
        const came = Object.fromEntries(REALM_STOPS.filter((s) => page[s.id]?.date).map((s) => [s.id, new Date(`${page[s.id].date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]));
        return { key: e.id, id: String(e.id), name: e.name, logo: e.c.logo || '🏫', mine: String(e.id) === mine, cloth: colours.indexOf(e) % 6, level: (Number(e.c.difficultyLevel) || 0) + 1, goal: e.goal, stars: e.stars, reach: e.progress, at: inside ? Math.min(BEYOND_MAX, Math.max(100, e.progress)) : Math.min(99.99, e.progress), up: inside, sealed, completedAt: e.c.questCompletedAt || null, portal, owned: ownsClass(e.c), came, heroes: e.heroes.map((s) => ({ id: s.id, name: s.name, hero: heroNow(s.id) })).filter((h) => h.hero) };
    });
}

let open = null;
/** `id`: a milestone of travelMilestones.mjs; the scroll map's waypoints call the Crystal Realm `diamond`. */
export function openQuestPlace(id) {
    const league = () => state.getLeaderboardEffectiveLeague(); if (!league()) return; const stop = id === 'diamond' ? 'crystal' : id;
    if (open) { open.open(stop); return; }
    const host = document.createElement('div'); host.className = 'qpl-window'; document.body.append(host); const back = document.activeElement; const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let queued = 0;
    const page = mountPlacePage({
        host, parties: () => collectLeagueParties(league()), air: airNow, records: { now: () => realmMonthKey(), read: readKeepers }, quiet: () => isGrowthClass({ questLevel: league() }), lite: detectLowPowerTier, calm: () => still, home: 'Close',
        left() { cancelAnimationFrame(queued); stop$(); open = null; back?.focus?.({ preventScroll: true }); setTimeout(() => { page.destroy(); host.remove(); }, 460); }
    });
    const stop$ = state.subscribe(['allStudentScores', 'allStudents', 'allSchoolClasses', 'globalSelectedClassId', 'leaderboardLeagueOverride'], () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => page.renew()); });
    open = page; page.open(stop);
}
