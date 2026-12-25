// Home: the class's month as a road through the four Team Quest realms to the Crystal Portal,
// and past it the Starward Way through the Crystal Sky (the same places and rules as the Team
// Quest map, read through features/teamQuestStanding.mjs). Pure markup, no app state.
// Styles: .hv-road in styles/home_village.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { QUEST_MAP_ZONES, getQuestMapZoneForProgressPercent } from './questMapZones.mjs';
import { describeQuestStanding, BEYOND_MARKS } from './teamQuestStanding.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from './questArt/questCrests.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';

function formatStars(n) {
    const v = Math.round((Number(n) || 0) * 10) / 10;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** Tells the class where it stands and what comes next, in stars. */
export function describeQuestRoad({ stars = 0, goal = 18 } = {}) {
    const safeGoal = Number(goal) > 0 ? Number(goal) : 18;
    const percent = Math.min(100, Math.max(0, (Number(stars) || 0) / safeGoal * 100));
    const zone = getQuestMapZoneForProgressPercent(percent);
    const next = QUEST_MAP_ZONES.find((z) => z.minPercent > percent);
    const done = percent >= 100;
    const target = next ? safeGoal * next.minPercent / 100 : safeGoal;
    const toGo = Math.max(0, Math.ceil(target - (Number(stars) || 0) - 1e-9));
    return { percent, zone, next, done, toGo, goal: safeGoal };
}

/** The next place, in one short line a teacher can read aloud. */
function plaqueLine(st, road) {
    const n = st.next;
    if (st.place === 'road') return `<b>${formatStars(road.toGo)} ★</b> to ${road.next ? esc(road.next.label) : 'the Crystal Portal'}`;
    if (st.place === 'sealed') return `<i class="fas fa-lock" aria-hidden="true"></i> Goal reached! ${esc(n?.label || 'The Portal is sealed')}`;
    if (st.place === 'gate') return '<i class="fas fa-door-open" aria-hidden="true"></i> Goal reached! Step through the Portal on the Team Quest map';
    if (st.place === 'palace' || !n) return '<i class="fas fa-crown" aria-hidden="true"></i> Home at the top of the Crystal Sky!';
    return `<b>${formatStars(n.starsNeeded)} ★</b> to ${esc(n.label)}`;
}

/** The class's month on one plaque in the village: how far, how many stars, and what comes next. */
export function buildRoadPlaqueHtml({ stars = 0, goal = 18, bonus = 0, logo = '📚', portal = null } = {}) {
    const road = describeQuestRoad({ stars, goal });
    const reach = (Number(stars) || 0) / road.goal * 100;
    const st = describeQuestStanding({ progress: reach, currentMonthlyStars: Number(stars) || 0, goals: { diamond: road.goal }, portal });
    const sky = st.phase === 'sky';
    const label = road.done ? Math.max(100, Math.floor(reach)) : Math.min(99, Math.round(road.percent));
    const share = sky ? Math.min(1, Math.max(0, (reach - 100) / 100)) : road.percent / 100;
    const stops = sky
        ? BEYOND_MARKS.map((m) => `<span class="hv-road__stop hv-road__stop--sky${st.reach >= m.at ? ' is-reached' : ''}" style="left:${m.at - 100}%" title="${esc(m.label)} (${m.at}%)"><i class="fas ${esc(m.icon)}" aria-hidden="true"></i></span>`).join('')
        : QUEST_MAP_ZONES.map((z) => `<span class="hv-road__stop${road.percent >= z.minPercent ? ' is-reached' : ''}" data-zone="${esc(z.id)}" style="left:${z.minPercent}%" title="${esc(z.label)} (from ${z.minPercent}%)"><img src="${REALM_CRESTS[z.id]}" alt="" draggable="false" decoding="async"></span>`).join('')
            + `<span class="hv-road__stop hv-road__stop--portal${road.done ? ' is-reached' : ''}" style="left:100%" title="The Crystal Portal: this month’s goal"><img src="${road.done && st.place !== 'sealed' ? PORTAL_SWIRL.open : PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async"></span>`;
    return `<section class="hv-road${road.done ? ' is-done' : ''}${sky ? ' hv-road--sky' : ''}" data-place="${esc(st.place)}" aria-label="${label}% of this month's goal">
        <div class="hv-road__head"><h2 class="hv-road__title">${sky ? 'The Starward Way' : 'Road to the Portal'}</h2><span class="hv-road__pct font-title">${label}<small>%</small></span></div>
        <div class="hv-road__track"><span class="hv-bar" aria-hidden="true"><i style="--share:${share.toFixed(4)}"></i></span>${stops}<span class="hv-road__here" style="left:${(share * 100).toFixed(2)}%" aria-hidden="true">${classLogoHtml(logo || '📚')}</span></div>
        <p class="hv-road__next">${plaqueLine(st, road)}</p>
        <p class="hv-road__stars">${formatStars(stars)} of ${formatStars(road.goal)} ★ this month${Number(bonus) > 0 ? ` · incl. +${formatStars(bonus)} Pathfinder` : ''}</p>
    </section>`;
}
