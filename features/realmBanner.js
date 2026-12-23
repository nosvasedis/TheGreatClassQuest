// /features/realmBanner.js — the Team Quest "realm arrival" banner.
// Plays over whatever is on screen (the projector included) when a class reaches the Silver
// Peaks, the Golden Citadel or the Crystal Realm for the first time this month. The picture is
// the living map itself (this month, hour and weather): the camera leaves the last realm and
// follows the road to the new one, where the class's medallion stands. Beside it the realm's
// crest and name, the road so far, and the stamp in the Map Journal.
// The card's life (its turn, hover, Esc, leaving): momentCard.js. Loaded lazily by realmMoments.js
// (and the preview page); its CSS loads with it. Reduced motion: the same card, standing still.
import { quietly } from '../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import '../styles/milestone_window.css';
import '../styles/realm_banner.css';
import { REALM_STOPS, getRealmStop } from './realmMomentsCore.mjs';
import { isGrowthClass } from './portalStoryCore.mjs';
import { showMomentCard } from './momentCard.js';
import { REALM_CRESTS } from './questArt/questCrests.mjs';
import { windowHtml } from '../ui/modals/realmWindowView.mjs';
import { hangRealmWindow } from '../ui/modals/realmWindow.js';

/** How long each banner stays (hovering holds it). */
export const REALM_BANNER_MS = { silver: 11000, gold: 11000, crystal: 12000 };

const KICKER = { silver: 'climbed up to', gold: 'marched into', crystal: 'rose to' };
const ROAD = ['bronze', ...REALM_STOPS.map((stop) => stop.id)];
/** The least of the road each arrival stands at, so the medallion is inside its realm's window (on the Crystal Realm's stair). */
const STANDS_AT = { silver: 33, gold: 60, crystal: 95 };
/** Long enough to see where the class comes from before the camera sets off. */
const SET_OFF_MS = 900;

function roadHtml(realmId) {
    const at = ROAD.indexOf(realmId);
    return `<ol class="rb-road" aria-hidden="true">${ROAD.map((id, i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-new' : ''}"><img src="${REALM_CRESTS[id]}" alt="" draggable="false" decoding="async"></li>`).join('')}</ol>`;
}

/** The banner's markup. `pct` is the class's monthly progress (not shown to a growth league). */
export function realmBannerHtml(classData, realmId, { lite = false, pct = null } = {}) {
    const stop = getRealmStop(realmId);
    if (!stop) return '';
    const name = classData?.name || 'Our class';
    const known = pct !== null && Number.isFinite(Number(pct));
    const party = { id: classData?.id || 'class', name, logo: classData?.logo || '📚', progress: Math.min(99, Math.max(STANDS_AT[stop.id], known ? Number(pct) : 0)) };
    return `
        <div class="mo-card rb-card rb-card--${stop.id}${lite ? ' rb-card--lite' : ''}" role="status" aria-label="${esc(name)} ${KICKER[stop.id]} ${esc(stop.named)}. ${esc(stop.cheer)}">
            <div class="mo-view rb-view" aria-hidden="true">
                ${windowHtml([party], party.id)}
            </div>
            <span class="rb-crest" aria-hidden="true"><img src="${REALM_CRESTS[stop.id]}" alt="" draggable="false"></span>
            <div class="mo-plate">
                <p class="mo-over">${esc(name)} ${KICKER[stop.id]} the</p>
                <h2 class="mo-title">${esc(stop.label)}</h2>
                <p class="mo-text">${esc(stop.cheer)}</p>
                ${roadHtml(stop.id)}
                <div class="rb-foot">${known && !isGrowthClass(classData) ? `<span class="mo-chip"><i class="fas fa-star" aria-hidden="true"></i>${Math.floor(Number(pct))}% of the month's goal</span>` : ''}<span class="rb-stamp"><i class="fas fa-book-open" aria-hidden="true"></i>In the Map Journal</span></div>
            </div>
            <button type="button" class="mo-close" data-mo-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <span class="mo-timer" aria-hidden="true"></span>
        </div>`;
}

/** The first map of the day takes a weak laptop a while; the card comes when it is ready. After this it comes with the realm's crest instead. */
const MAP_PATIENCE_MS = 12000;

/** Resolves once the map is painted in the window. */
function painted(frame) {
    return new Promise((resolve) => {
        const look = new MutationObserver(() => { if (frame.classList.contains('is-painted')) { look.disconnect(); resolve(); } });
        look.observe(frame, { attributes: true, attributeFilter: ['class'] });
        setTimeout(() => { look.disconnect(); resolve(); }, MAP_PATIENCE_MS);
    });
}

/**
 * Shows one banner when its turn comes. Resolves when it leaves. Hovering holds it; a tap or Esc closes it.
 * `opts.pct` adds the month's progress; `opts.lite` rests the little extras (the preview's switch).
 */
export function showRealmBanner(classData, realmId, opts = {}) {
    const stop = getRealmStop(realmId);
    if (!stop) return Promise.resolve();
    const before = ROAD[ROAD.indexOf(stop.id) - 1];
    let map = null;
    let setOff = 0;
    return showMomentCard({
        html: realmBannerHtml(classData, stop.id, { lite: Boolean(opts.lite), pct: opts.pct ?? null }),
        ms: REALM_BANNER_MS[stop.id],
        patience: MAP_PATIENCE_MS,
        prepare: (card) => {
            map = hangRealmWindow(card, before, { league: classData?.questLevel || null });
            return painted(card.querySelector('[data-ro-window]'));
        },
        shown: (card) => {
            card.classList.add('is-live');
            if (!card.querySelector('.ro-window.is-painted')) card.classList.add('rb-card--plain');
            setOff = setTimeout(() => map?.look(stop.id, { glide: true }), SET_OFF_MS);
            import('../audio.js')
                .then((audio) => audio.playRealmSfx(stop.id, { arriveAt: 2.6 }))
                .catch(quietly('features/realmBanner.js'));
        },
        gone: () => { clearTimeout(setOff); map?.destroy(); }
    }).then(() => undefined);
}
