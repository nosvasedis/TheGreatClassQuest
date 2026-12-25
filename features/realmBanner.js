// /features/realmBanner.js — the Team Quest "realm arrival" banner.
// Plays over whatever is on screen (the projector included) when a class reaches the Silver
// Peaks, the Golden Citadel or the Crystal Realm for the first time this month. The picture is
// the living map itself (this month, hour and weather): the camera leaves the last realm and
// follows the road to the new one, where the class's medallion stands. Beside it the realm's
// crest and name, the road so far, and two ways on: play tells the whole road (its window grows
// into the Road story, ui/modals/realmStory.js) and the other one leads to the Team Quest map.
// The card's life (its turn, hover, Esc, leaving): momentCard.js. Loaded lazily by realmMoments.js
// (and the preview page); its CSS loads with it. Reduced motion: the same card, standing still.
import { quietly } from '../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import '../styles/milestone_window.css';
import '../styles/realm_banner.css';
import { REALM_STOPS, getRealmStop } from './realmMomentsCore.mjs';
import { isGrowthClass } from './portalStoryCore.mjs';
import { momentButtonsHtml, momentEdgeHtml, showMomentCard } from './momentCard.js';
import { MOMENT_ICONS } from './questArt/momentIcons.mjs';
import { REALM_CRESTS } from './questArt/questCrests.mjs';
import { windowHtml } from '../ui/modals/realmWindowView.mjs';
import { hangRealmWindow } from '../ui/modals/realmWindow.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { ARRIVAL_VERB, STANDS_AT, buildRealmStory } from './realmStoryCore.mjs';
import { realmDateKey, realmMonthKey } from './realmMomentsCore.mjs';
import { leadTo } from './questWays.js';

/** How long each banner stays (hovering holds it). */
export const REALM_BANNER_MS = { silver: 13000, gold: 13000, crystal: 14000 };

const KICKER = ARRIVAL_VERB;
const ROAD = ['bronze', ...REALM_STOPS.map((stop) => stop.id)];
/** Long enough to see where the class comes from before the camera sets off. */
const SET_OFF_MS = 900;
const STORY_AHEAD_MS = 3400;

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
                <div class="rb-line">${roadHtml(stop.id)}${known && !isGrowthClass(classData) ? `<span class="mo-chip" title="Of this month's goal">${MOMENT_ICONS.star}${Math.floor(Number(pct))}%</span>` : ''}</div>
                ${momentButtonsHtml('Watch our road')}
            </div>
            ${momentEdgeHtml()}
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

/** The picture of the land as the story's big screen wants it, painted while the card is still being read. */
async function finerLand(lite) {
    if (lite || Math.max(window.innerWidth, window.innerHeight * 1.6) * (window.devicePixelRatio || 1) < 1200) return false;
    const { warmQuestWorld } = await import('./questWorld/worldScene.js');
    await warmQuestWorld(2560, { tier: 'full' });
    return true;
}

/** Tells a class's road to a realm. `news`: { pct, stars, goal, roster }. `card`: the arrival card that opened it. */
export async function tellRealmStory(classData, realmId, news = {}, { card = null, fine = false } = {}) {
    const now = new Date();
    const story = buildRealmStory({
        classData, realmId, roster: news.roster || [], pct: news.pct ?? null, stars: news.stars, goal: news.goal,
        monthKey: realmMonthKey(now), today: realmDateKey(now), lite: news.lite ?? detectLowPowerTier()
    });
    if (!story) return;
    const { openRealmStory } = await import('../ui/modals/realmStory.js');
    await openRealmStory(story, {
        card,
        fine,
        ways: { map: (leave) => leadTo('map', classData, { leave }), journal: (leave) => leadTo('journal', classData, { leave }) }
    });
}

/**
 * Shows one banner when its turn comes. Resolves with what became of it (momentCard.js). Hovering
 * holds it; Esc closes it. `opts`: { pct, stars, goal, roster } for the story, and `lite`, which
 * rests the little extras (the preview's switch).
 */
export function showRealmBanner(classData, realmId, opts = {}) {
    const stop = getRealmStop(realmId);
    if (!stop) return Promise.resolve('closed');
    const before = ROAD[ROAD.indexOf(stop.id) - 1];
    const lite = opts.lite ?? detectLowPowerTier();
    const timers = [];
    let map = null;
    let fine = false;
    return showMomentCard({
        html: realmBannerHtml(classData, stop.id, { lite, pct: opts.pct ?? null }),
        ms: REALM_BANNER_MS[stop.id],
        patience: MAP_PATIENCE_MS,
        prepare: (card) => {
            map = hangRealmWindow(card, before);
            return painted(card.querySelector('[data-ro-window]'));
        },
        shown: (card) => {
            card.classList.add('is-live');
            const drawn = Boolean(card.querySelector('.ro-window.is-painted'));
            if (!drawn) card.classList.add('rb-card--plain');
            timers.push(setTimeout(() => map?.look(stop.id, { glide: true }), SET_OFF_MS));
            // Once the camera has arrived there is time to get the story ready.
            timers.push(setTimeout(() => {
                import('../ui/modals/realmStory.js').catch(quietly('features/realmBanner.js'));
                if (drawn) finerLand(lite).then((ready) => { fine = ready; }).catch(quietly('features/realmBanner.js'));
            }, STORY_AHEAD_MS));
            import('../audio.js')
                .then((audio) => audio.playRealmSfx(stop.id, { arriveAt: 2.6 }))
                .catch(quietly('features/realmBanner.js'));
        },
        open: (card) => {
            timers.forEach(clearTimeout);
            map?.look(stop.id);
            return tellRealmStory(classData, stop.id, { ...opts, lite }, { card, fine });
        },
        toMap: (leave) => leadTo('map', classData, { leave }),
        gone: () => { timers.forEach(clearTimeout); map?.destroy(); }
    });
}
