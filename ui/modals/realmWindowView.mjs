// ui/modals/realmWindowView.mjs
// Shared markup of the Realm Overview and Crystal Portal windows: the picture window with the
// living map, the party medallions standing on its road, and the medallion used in both lists.

import { escapeHtml } from '../../utils/html.mjs';
import { PORTAL_SWIRL, TOKEN_RIMS } from '../../features/questArt/questCrests.mjs';
import { PORTAL, WORLD_H, WORLD_W } from '../../features/questWorld/worldGeometry.mjs';
import { placeParties } from '../../features/questWorld/realmWindowCore.mjs';

const RIM_TIERS = ['gold', 'silver', 'bronze'];

/** A class's medallion, in the same rim it wears on the map (league rank 1–3: gold, silver, bronze). */
export const sealHtml = (party, rank) => `<span class="ro-seal" aria-hidden="true"><span class="ro-seal__logo">${escapeHtml(party.logo)}</span><img src="${TOKEN_RIMS[RIM_TIERS[rank - 1] || 'slate']}" alt="" draggable="false" decoding="async"></span>`;

/** Every party on its true place on the painted road, in world units. */
export function realmTokensHtml(parties, activeClassId = null) {
    const spots = new Map(placeParties(parties).map((spot) => [spot.id, spot]));
    return parties.map((party, index) => {
        const { x, y } = spots.get(party.id);
        const mine = activeClassId && party.id === activeClassId;
        return `<span class="ro-token${mine ? ' is-mine' : ''}" data-morph-key="${escapeHtml(party.id)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${sealHtml(party, index + 1)}<b>${escapeHtml(party.name)}</b></span>`;
    }).join('');
}

/** The picture window; ui/modals/realmWindow.js hangs the living map in it. */
export function windowHtml(parties, activeClassId = null) {
    return `
        <div class="ro-window" data-ro-window aria-hidden="true">
            <div class="ro-camera" data-ro-camera style="width:${WORLD_W}px;height:${WORLD_H}px">
                <div class="tq-living-map ro-map" data-ro-map data-tilt="0" data-fx="lite">
                    <div class="tq-living-map__frame ro-map__frame"><div class="tq-stage" data-quest-stage>
                        <div class="tq-world" data-quest-world></div>
                        <img class="ro-vortex" src="${PORTAL_SWIRL.open}" alt="" draggable="false" style="left:${PORTAL.x}px;top:${PORTAL.y}px">
                        <div class="tq-world-front" data-quest-world-front></div>
                    </div></div>
                </div>
                <div class="ro-tokens" data-ro-tokens>${realmTokensHtml(parties, activeClassId)}</div>
            </div>
            <span class="ro-window__cloud ro-window__cloud--l"></span><span class="ro-window__cloud ro-window__cloud--r"></span>
        </div>`;
}
