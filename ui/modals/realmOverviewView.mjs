// ui/modals/realmOverviewView.mjs
// Markup of the Realm Overview (Team Quest map → tap a realm). Pure: takes the league's
// parties, already ranked, and returns HTML; ui/modals/realmOverview.js shows it and keeps it
// fresh. The picture window is ./realmWindowView.mjs. Styles: styles/milestone_window.css
// (shared with the Crystal Portal) and styles/realm_overview.css.

import { escapeHtml } from '../../utils/html.mjs';
import { QUEST_MAP_ZONES } from '../../features/questMapZones.mjs';
import { formatQuestStars, starsToReachPercent } from '../../features/teamQuestRace.mjs';
import { rankForLevel } from '../../features/questRanksCore.mjs';
import { rankCrestSvg } from '../../features/questRankCrest.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from '../../features/questArt/questCrests.mjs';
import { sealHtml, windowHtml } from './realmWindowView.mjs';

const REALM_LORE = {
    bronze: {
        numeral: 'I',
        lore: 'Where every journey begins: sunny meadows, cosy cottages and a winding road into the hills.',
        motto: 'Every great quest starts with a single star.'
    },
    silver: {
        numeral: 'II',
        lore: 'Frozen peaks and a stone gate high above the clouds. Only steady climbers cross the pass.',
        motto: 'Keep climbing, the view is worth it.'
    },
    gold: {
        numeral: 'III',
        lore: 'A shining citadel of towers and banners. Its gates open for classes on a streak.',
        motto: 'Teamwork turns stone into gold.'
    },
    crystal: {
        numeral: 'IV',
        lore: 'Floating islands of living crystal, and at their heart the Portal that ends the quest.',
        motto: 'The summit is in sight: finish together!'
    }
};

const GROUPS = {
    here: { title: 'Here now', icon: 'fa-location-dot' },
    road: { title: 'On the road here', icon: 'fa-person-hiking' },
    beyond: { title: 'Journeyed beyond', icon: 'fa-flag-checkered' }
};

const share = (value) => Math.min(100, Math.max(0, Number(value) || 0));

export function realmBounds(zoneId) {
    const index = QUEST_MAP_ZONES.findIndex((zone) => zone.id === zoneId);
    const zone = QUEST_MAP_ZONES[index];
    const next = QUEST_MAP_ZONES[index + 1];
    return { index, zone, start: zone.minPercent, end: next ? next.minPercent : 100, nextLabel: next ? next.label : 'the Portal' };
}

/** Where a party stands to this realm: here, still on the road to it, or beyond it. */
export function describeParty(party, bounds) {
    const pct = share(party.progress);
    if (pct >= bounds.end) {
        const sealed = bounds.end >= 100 && party.portal && !party.portal.open;
        return {
            group: 'beyond',
            status: bounds.end >= 100 ? (sealed ? 'At the sealed Portal' : 'Through the Portal') : 'Passed through',
            statusIcon: sealed ? 'fa-lock' : 'fa-check'
        };
    }
    const arrived = pct >= bounds.start;
    const need = Math.max(1, starsToReachPercent(party.stars, party.goal, arrived ? bounds.end : bounds.start));
    return arrived
        ? { group: 'here', status: `<b>${formatQuestStars(need)} ★</b> to ${bounds.nextLabel}`, statusIcon: 'fa-compass', need }
        : { group: 'road', status: `<b>${formatQuestStars(need)} ★</b> to arrive`, statusIcon: 'fa-route', need };
}

function routeHtml(pct, bounds) {
    const stops = QUEST_MAP_ZONES.slice(1).map((zone) => `<i class="${pct >= zone.minPercent ? 'is-reached' : ''}" style="left:${zone.minPercent}%"></i>`).join('');
    return `
        <span class="ro-route" aria-hidden="true">
            <span class="ro-route__realm" style="left:${bounds.start}%;width:${bounds.end - bounds.start}%"></span>
            <span class="ro-route__fill" style="--to:${(pct / 100).toFixed(4)}"></span>
            ${stops}
            <span class="ro-route__marker" style="left:${pct.toFixed(1)}%"></span>
        </span>`;
}

function partyHtml(party, info, bounds, rank, activeClassId, order) {
    const pct = share(party.progress);
    const rankInfo = rankForLevel(party.level);
    const mine = activeClassId && party.id === activeClassId;
    const bonus = party.questBonus > 0
        ? `<span class="ro-party__bonus" title="Pathfinder bonus stars"><i class="fas fa-compass" aria-hidden="true"></i>+${formatQuestStars(party.questBonus)}</span>`
        : '';
    return `
        <li class="ro-party ro-party--${info.group}${mine ? ' is-mine' : ''}" data-morph-key="${escapeHtml(party.id)}" style="--i:${order}">
            <span class="ro-party__medal">${sealHtml(party, rank)}<span class="ro-party__rank" title="League rank ${rank}">${rank}</span></span>
            <span class="ro-party__body">
                <span class="ro-party__head">
                    <span class="ro-party__name">${escapeHtml(party.name)}</span>
                    ${mine ? '<span class="ro-party__mine">Your class</span>' : ''}
                    <span class="qr-chip qr-chip--${rankInfo.id}" title="Quest Level ${party.level}: ${escapeHtml(rankInfo.title)}">${rankCrestSvg(party.level, { className: 'qr-chip__crest' })}<span>${escapeHtml(rankInfo.title)}</span><b>Lv ${party.level}</b></span>
                </span>
                ${routeHtml(pct, bounds)}
                <span class="ro-party__meta">
                    <span class="ro-party__stars"><i class="fas fa-star" aria-hidden="true"></i>${formatQuestStars(party.stars)} / ${formatQuestStars(party.goal)}</span>
                    ${bonus}
                    <span class="ro-party__pct">${Math.floor(pct)}%</span>
                    <span class="ro-party__status"><i class="fas ${info.statusIcon}" aria-hidden="true"></i><span>${info.status}</span></span>
                </span>
            </span>
        </li>`;
}

/** The four realms (and the Portal at the end) as medallions: the way between the windows. */
export function trailHtml(activeId, parties) {
    const steps = QUEST_MAP_ZONES.map((zone) => {
        const active = zone.id === activeId;
        const count = parties.filter((p) => share(p.progress) >= zone.minPercent).length;
        return `
            <button type="button" class="ro-trail__step${active ? ' is-active' : ''}" data-realm-pick="${zone.id}" role="tab" id="ro-tab-${zone.id}" aria-controls="ro-panel"
                aria-selected="${active}" tabindex="${active ? 0 : -1}" aria-label="${zone.label}: ${count} ${count === 1 ? 'class' : 'classes'} arrived">
                <span class="ro-trail__crest" aria-hidden="true"><img src="${REALM_CRESTS[zone.id]}" alt="" draggable="false" decoding="async"><span class="ro-trail__count">${count}</span></span>
                <span class="ro-trail__name">${zone.label}</span>
            </button>`;
    });
    const active = activeId === 'portal';
    steps.push(`
            <button type="button" class="ro-trail__step ro-trail__step--portal${active ? ' is-active' : ''}" data-realm-pick="portal" role="tab" id="ro-tab-portal" aria-controls="ro-panel"
                aria-selected="${active}" tabindex="${active ? 0 : -1}" aria-label="The Crystal Portal">
                <span class="ro-trail__crest" aria-hidden="true"><img src="${PORTAL_SWIRL.open}" alt="" draggable="false" decoding="async"></span>
                <span class="ro-trail__name">The Portal</span>
            </button>`);
    return steps.join('');
}

/** The realm's own words under its window. */
function plateHtml(zoneId, bounds, league, groups) {
    const lore = REALM_LORE[zoneId];
    const total = groups.here.length + groups.road.length + groups.beyond.length;
    const arrived = groups.here.length + groups.beyond.length;
    const nearest = groups.road.slice().sort((a, b) => a.info.need - b.info.need)[0];
    const line = total && arrived === total
        ? (total === 1 ? 'The whole league has arrived.' : 'Every class has arrived.')
        : nearest ? `Next to arrive: <b>${escapeHtml(nearest.party.name)}</b>, ${formatQuestStars(nearest.info.need)} ★ away` : '';
    return `
        <span class="ro-plate__crest" aria-hidden="true"><img src="${REALM_CRESTS[zoneId]}" alt="" draggable="false" decoding="async"></span>
        <p class="ro-plate__eyebrow">Realm ${lore.numeral} of IV · ${escapeHtml(league)} League</p>
        <h2 class="ro-plate__title" id="ro-title">${bounds.zone.label}</h2>
        <p class="ro-plate__lore">${lore.lore}</p>
        <div class="ro-plate__facts">
            <span class="ro-fact"><i class="fas fa-map-signs" aria-hidden="true"></i>${bounds.start}–${bounds.end}% of the monthly goal</span>
            ${total ? `<span class="ro-fact ro-fact--arrived"><i class="fas fa-flag" aria-hidden="true"></i><b>${arrived}</b> of ${total} arrived</span>` : ''}
        </div>
        ${line ? `<p class="ro-plate__next">${line}</p>` : ''}
        <p class="ro-plate__motto">${lore.motto}</p>`;
}

/** The three live pieces of the window for a realm: the plate, the trail and the list. */
export function realmPiecesHtml({ zoneId, league, parties, activeClassId = null }) {
    const bounds = realmBounds(zoneId);
    const groups = { here: [], road: [], beyond: [] };
    parties.forEach((party, index) => {
        const info = describeParty(party, bounds);
        groups[info.group].push({ party, info, rank: index + 1 });
    });
    let order = 0;
    const list = Object.entries(GROUPS).map(([key, group]) => {
        if (!groups[key].length) return '';
        const rows = groups[key].map(({ party, info, rank }) => partyHtml(party, info, bounds, rank, activeClassId, order++)).join('');
        const title = key === 'beyond' && bounds.end >= 100 ? 'At the Portal' : group.title;
        return `
            <section class="ro-group ro-group--${key}" data-morph-key="${key}">
                <h3 class="ro-group__title"><i class="fas ${group.icon}" aria-hidden="true"></i><span>${title}</span><b>${groups[key].length}</b></h3>
                <ol class="ro-group__list">${rows}</ol>
            </section>`;
    }).join('');
    const empty = `
        <div class="ro-empty">
            <img src="${REALM_CRESTS[zoneId]}" alt="" draggable="false" decoding="async">
            <p>No classes are travelling in the <strong>${escapeHtml(league)}</strong> League yet.</p>
        </div>`;
    return {
        plate: plateHtml(zoneId, bounds, league, groups),
        trail: trailHtml(zoneId, parties),
        list: `${parties.length ? list : empty}
            <p class="ro-foot"><i class="fas fa-scale-balanced" aria-hidden="true"></i>Progress is measured against each class's own monthly goal, so every party races fairly.</p>`
    };
}

/** The whole window, drawn once, at a realm or at the Portal; `pieces` = { plate, trail, list }. */
export function realmOverviewHtml({ zoneId, parties, activeClassId = null }, pieces) {
    return `
        <div class="ro ro--${zoneId}" data-ro>
            <section class="ro-scene">
                ${windowHtml(parties, activeClassId)}
                <div class="ro-plate" data-ro-plate>${pieces.plate}</div>
            </section>
            <section class="ro-side">
                <div class="ro-trail" role="tablist" aria-label="Realms of the quest" data-ro-trail>${pieces.trail}</div>
                <div class="ro-parties custom-scrollbar" id="ro-panel" role="tabpanel" aria-labelledby="ro-tab-${zoneId}" data-ro-list>${pieces.list}</div>
            </section>
        </div>`;
}
