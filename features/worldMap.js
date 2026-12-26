// features/worldMap.js
import { canTravel, missTravel } from './questWorld/travel/travelGate.mjs';
import { travelShellHtml } from './questWorld/travel/travelShell.mjs';
import { isMapFlying, isMapFull, setMapFull, syncMapStage } from './questWorld/mapStage.js';
import { cubicBezier, assignStableMapLanes, getRoutePoint } from './questWorld/mapRouteCore.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import '../styles/quest_ranks.css';
import '../styles/quest_sky.css';
import * as state from '../state.js'; // Import state to get live scores
import * as utils from '../utils.js';
import { classLogoHtml } from '../ui/classLogoRender.js';

export { QUEST_MAP_ZONES, getQuestMapZoneForProgressPercent } from './questMapZones.mjs';
import { getQuestMapZoneForProgressPercent } from './questMapZones.mjs';
import {
    QUEST_ROAD_STOPS,
    describeQuestRaceGaps,
    formatQuestStars
} from './teamQuestRace.mjs';
import {
    PORTAL,
    REALM_PLACES,
    ROUTE_POINTS,
    SCENE_TIERS,
    TOKEN_EDGE_MARGIN,
    TOKEN_LANE_GAP,
    WORLD_H,
    WORLD_W,
    realmStates,
    resolveSceneTier,
    routeSegments
} from './questWorld/worldGeometry.mjs';
import { describePlace, placeTipHtml } from './questWorld/placeTips.mjs';
import { CLOSING, OPENING, closingAt, openingAt, whenAt } from './questWorld/scrollShow.mjs';
import { BEYOND_MAX, CROWN_AT, beyondLanes, beyondPoint, isBeyond } from './questWorld/starwardWay.mjs';
import { flyVista, runWayLights } from './questWorld/vistaFlight.js';
import { crystalSkyHtml, crystalSkyInkSvg, skyWayHtml } from './questWorld/crystalSky.mjs';

// The way up to the Crystal Sky sits on the land just left of the Portal.
const SKYWARD_AT = Object.freeze({ x: PORTAL.x - 104, y: PORTAL.y - 34 });
/** How much of the map, from its top edge, calls the way up. */
const NEAR_TOP = 0.28;
import { CLOUD_PROPS, propImg } from './questWorld/worldArt.mjs';
import { mountQuestScroll } from './questWorld/questScroll.js';
import { MAP_ICONS } from './questArt/mapIcons.mjs';
import { cordSvg, mountCord } from './questWorld/scrollCord.mjs';
import { PORTAL_SWIRL, REALM_CRESTS, SCROLL_TRIMMINGS, TOKEN_RIMS, TOKEN_ROSES } from './questArt/questCrests.mjs';
import { partyBookHtml, partyCardModel, partyTagHtml } from './questWorld/partyBook.mjs';
import { bookPicturesReady, leafAway, paintBookPlace, placeBook } from './questWorld/partyBookStage.js';
import { mapTitleHtml } from './questArt/mapTitle.mjs';
import { rankForLevel } from './questRanksCore.mjs';
import { rankCrestSvg } from './questRankCrest.mjs';
import { planJourney, shareAt } from './questWorld/journeyPlan.mjs';
import { lastSeen, raceStory, rememberSeen, whatHappened } from './questWorld/raceMemory.mjs';
import { sealStonesHtml } from './questWorld/sealStones.mjs';
import { whenCloudOpens } from '../ui/tabCloud.js';

/** League map HTML path: use tab-precomputed stars/goal when present (avoids re-scanning students/scores). */
function resolveLeagueMapMetrics(c) {
    if (c && c.goals && 'currentMonthlyStars' in c) {
        const goal = Number(c.goals.diamond) || 18;
        const liveMonthlyStars = Number(c.currentMonthlyStars);
        const classQuestBonus = Number(c.classQuestBonus) || 0;
        const rawPct = goal > 0 ? (liveMonthlyStars / goal) * 100 : 0;
        const pct = Math.min(100, Math.max(0, rawPct));
        return {
            liveMonthlyStars,
            classQuestBonus,
            goal,
            pct,
            // The real share of the goal, past 100% too (pct stops at the Portal).
            reach: Math.max(0, rawPct),
            progressDisplay: pct.toFixed(1),
            starsDisplay: liveMonthlyStars % 1 !== 0 ? liveMonthlyStars.toFixed(1) : liveMonthlyStars.toFixed(0)
        };
    }
    const students = state.get('allStudents').filter(s => s.classId === c.id);
    const allScores = state.get('allStudentScores') || [];
    return getClassQuestProgressData(c, students, allScores);
}

export function getClassQuestProgressData(classroom, students = null, allScores = null) {
    if (!classroom) {
        return {
            liveMonthlyStars: 0,
            classQuestBonus: 0,
            goal: 18,
            pct: 0,
            reach: 0,
            progressDisplay: '0.0',
            starsDisplay: '0'
        };
    }

    const classStudents = Array.isArray(students)
        ? students
        : state.get('allStudents').filter((student) => student.classId === classroom.id);
    const scores = Array.isArray(allScores) ? allScores : (state.get('allStudentScores') || []);
    const fallbackTotals = utils.getClassMonthlyQuestStars(classroom, classStudents, scores);
    const liveMonthlyStars = Number.isFinite(classroom.currentMonthlyStars)
        ? Number(classroom.currentMonthlyStars)
        : fallbackTotals.totalStars;
    const classQuestBonus = Number.isFinite(classroom.classQuestBonus)
        ? Number(classroom.classQuestBonus)
        : fallbackTotals.classBonus;
    // Classes read straight from Firestore (diary, projector) carry no precomputed goals:
    // use the same monthly goal as the Team Quest tab and Home, never a bare 18.
    const goal = Number(classroom.goals?.diamond) || Math.max(18, utils.calculateMonthlyClassGoal(
        classroom,
        classStudents.length,
        state.get('schoolHolidayRanges'),
        state.get('allScheduleOverrides')
    ) || 0);
    const rawPct = goal > 0 ? (liveMonthlyStars / goal) * 100 : 0;
    const pct = Math.min(100, Math.max(0, rawPct));

    return {
        liveMonthlyStars,
        classQuestBonus,
        goal,
        pct,
        reach: Math.max(0, rawPct),
        progressDisplay: pct.toFixed(1),
        starsDisplay: liveMonthlyStars % 1 !== 0 ? liveMonthlyStars.toFixed(1) : liveMonthlyStars.toFixed(0)
    };
}

// The road and the world share one geometry (features/questWorld/worldGeometry.mjs).
const MAP_VIEWBOX_WIDTH = WORLD_W;
const MAP_VIEWBOX_HEIGHT = WORLD_H;
const QUEST_ROUTE_SEGMENTS = routeSegments();
const MAP_LANE_GAP = TOKEN_LANE_GAP;
/** Badges keep their size on a small map, so neighbours stand further apart there. */
let laneSpread = 1;
const MAP_TOKEN_EDGE_MARGIN = TOKEN_EDGE_MARGIN;
// Width of the parchment veil over the unexplored road, in screen pixels.
const ROAD_FOG_PX = 15;

const ZONE_BADGE_BY_ID = REALM_CRESTS;

/** Each place's colour of light (hover glow, click sparkle). */
const PLACE_GLOW = {
    bronze: '146, 232, 104',
    silver: '149, 224, 255',
    gold: '255, 211, 86',
    crystal: '218, 139, 255',
    portal: '190, 160, 255'
};


const TIER_BY_RANK = ['gold', 'silver', 'bronze'];
const LITE_FX_STORAGE_KEY = 'gcq-team-quest-map-fx'; // retired, cleared on load

let activeLivingMapController = null;
// A map opened for another class furls quickly first (the full show is in scrollShow.mjs).
const SCROLL_FURL_SPEED = 2.6;
// The rods knock together, then the cord is tied and the seal stamped on.
const SCROLL_RESEAL_MS = 1100;
// The parties' walk (the same curve as their travel animation), for the footsteps.
const easeTravel = cubicBezier(0.37, 0.08, 0.22, 1);
// Where each party was last drawn, so live updates walk tokens forward from
// there instead of replaying the whole journey from the start of the road.
// `caughtUp`: whoever is looking has been shown everything up to now, so a live update may simply walk on.
const mapMemory = { leagueKey: null, tokens: new Map(), pinnedKey: null, mineKey: null, viewerKey: null, caughtUp: false };

function escapeMapHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

// A tier forced for this tab (the preview page's Full / Lite buttons).
// (A new key: the old one also held the automatic step-downs, which stuck.)
const FX_CHOICE_STORAGE_KEY = 'gcq-team-quest-map-fx-choice';
try { sessionStorage.removeItem(LITE_FX_STORAGE_KEY); sessionStorage.removeItem('gcq-team-quest-map-calm'); } catch { /* private mode */ }

function readStoredFxPreference() {
    try { return sessionStorage.getItem(FX_CHOICE_STORAGE_KEY); } catch { return null; }
}

// What the frame-rate check decided. Lite is kept for the rest of the day, so the next
// lesson's race starts smoothly; tomorrow (or a laptop plugged back in) tries the full world again.
const SLOW_DAY_KEY = 'gcq-team-quest-map-slow-day';
const dayStamp = () => new Date().toDateString();
const autoFx = { lite: false, calm: false };
try { autoFx.lite = localStorage.getItem(SLOW_DAY_KEY) === dayStamp(); } catch { /* private mode */ }
function rememberSlowToday() {
    try { localStorage.setItem(SLOW_DAY_KEY, dayStamp()); } catch { /* private mode */ }
}
function readCalmPreference() {
    return autoFx.calm && readStoredFxPreference() !== 'full';
}

/** Only genuinely weak machines start in lite; everything else starts full and lets the frame-rate check decide. */
function shouldUseLiteMapFx() {
    const stored = readStoredFxPreference();
    if (stored === 'lite') return true;
    if (stored === 'full') return false;
    if (autoFx.lite) return true;
    try {
        const nav = navigator;
        if (nav.connection?.saveData) return true;
        if (Number(nav.deviceMemory) > 0 && Number(nav.deviceMemory) <= 4) return true;
        if (Number(nav.hardwareConcurrency) > 0 && Number(nav.hardwareConcurrency) <= 4) return true;
    } catch { /* not available */ }
    return false;
}

// Parties inside the Portal this month, by class id (their card can replay the Portal story).
const insideClasses = new Map();

/** "14 Oct" for the day a party stepped through, or ''. */
function steppedThroughOn(c) {
    const at = c?.questCompletedAt;
    if (!at) return '';
    const d = typeof at.toDate === 'function' ? at.toDate() : new Date(at?.seconds ? at.seconds * 1000 : at);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function buildMapItems(classes, { activeClassId = null } = {}) {
    const gaps = describeQuestRaceGaps(classes.map((c, index) => ({
        ...c,
        progress: Number.isFinite(Number(c.progress)) ? Number(c.progress) : resolveLeagueMapMetrics(c).pct,
        rank: c.rank || index + 1
    })));

    // Level on the road, level in rank: a dead heat shares its place.
    const share = (c) => (Number.isFinite(Number(c.progress)) ? Number(c.progress) : resolveLeagueMapMetrics(c).pct);
    const placeOf = (index) => classes.findIndex((c) => Math.abs(share(c) - share(classes[index])) < 0.001) + 1;
    return assignStableMapLanes(classes.map((c, leagueIndex) => {
        const metrics = resolveLeagueMapMetrics(c);
        const rankPosition = Number(c.rank) || placeOf(leagueIndex);
        return {
            c,
            ...metrics,
            rankPosition,
            pinTier: TIER_BY_RANK[rankPosition - 1] || 'slate',
            isLeader: rankPosition === 1,
            isMine: Boolean(activeClassId) && c.id === activeClassId,
            displayLevel: (Number(c.difficulty) || 0) + 1,
            portal: c.portal || null,
            // Stepped through the Portal this month: the party waits inside it, not on the road.
            inside: Boolean(c.portal?.completed),
            weeklyStars: Number(c.weeklyStars) || 0,
            topHeroes: Array.isArray(c.topHeroes) ? c.topHeroes : [],
            gap: gaps.get(c.id) || null,
            tokenKey: encodeURIComponent(String(c.id || c.name || leagueIndex)),
            lane: 0
        };
    })).map((item, _, all) => {
        if (!item.inside) return item;
        if (item.c?.id) insideClasses.set(String(item.c.id), item.c);
        // Past the goal, a party steps out of the Portal onto the Starward Way.
        if (isBeyond(item.reach)) {
            const lanes = beyondLanes(all.filter((other) => other.inside && isBeyond(other.reach)).map((other) => ({ key: other.tokenKey, reach: other.reach })));
            return { ...item, beyond: true, beyondLane: lanes.get(item.tokenKey) || 0 };
        }
        const inside = all.filter((other) => other.inside && !isBeyond(other.reach));
        return { ...item, insideIndex: inside.indexOf(item), insideCount: inside.length };
    });
}

/** A short stamp of a piece of markup, to tell when it changed. */
const textStamp = (text) => {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
    return `${text.length}-${(hash >>> 0).toString(36)}`;
};

const formatReach = (reach) => `${Math.floor(Math.max(0, Number(reach) || 0))}%`;

/**
 * The way up to the Crystal Sky, a small dot of glass beside the Portal: there once a party
 * is past its goal, and seen when the hand reaches the top of the map (`is-near-top`).
 */
function renderSkywardButton(items) {
    const up = items.filter((item) => item.beyond).sort((a, b) => b.reach - a.reach);
    if (!up.length) return '';
    const names = up.map((item) => `${item.c.name || 'Class'} ${formatReach(item.reach)}`).join(', ');
    return `
        <button type="button" class="tq-skygo tq-skyward" data-sky-go="up" style="left:${((SKYWARD_AT.x / MAP_VIEWBOX_WIDTH) * 100).toFixed(3)}%;top:${((SKYWARD_AT.y / MAP_VIEWBOX_HEIGHT) * 100).toFixed(3)}%"
                aria-label="Rise to the Crystal Sky, beyond the Portal: ${escapeMapHtml(names)}">
            <span class="tq-skygo__dot" aria-hidden="true">${MAP_ICONS.up}</span>
            <span class="tq-skygo__word" aria-hidden="true">Beyond</span>
        </button>`;
}

/** The parties up in the Crystal Sky and the Starward Way as far as they have climbed. */
function renderSkyParts(items) {
    const through = items.filter((item) => item.inside);
    const furthest = through.length ? Math.max(...through.map((item) => Number(item.reach) || 0)) : 0;
    return {
        skyTokensHtml: items.filter((item) => item.beyond).map(renderMapToken).join(''),
        skyWayHtml: items.some((item) => item.beyond) ? skyWayHtml(furthest) : ''
    };
}

/** What the Portal's hover card needs about a party's runes (kept on its token). */
function portalTipData(portal) {
    return JSON.stringify({
        state: portal.state,
        runes: (portal.runes || []).map((rune) => ({ id: rune.id, short: rune.short, icon: rune.icon, met: Boolean(rune.met) }))
    });
}

function renderMapToken(item) {
    const { c, pct, reach, isLeader, isMine, pinTier, starsDisplay, goal, rankPosition, tokenKey, lane, liveMonthlyStars, displayLevel, portal, inside, insideIndex, insideCount, beyond, beyondLane } = item;
    const zone = getQuestMapZoneForProgressPercent(pct);
    const safeName = escapeMapHtml(c.name || 'Class');
    const safeLogo = escapeMapHtml(c.logo || '📚');
    const rank = rankForLevel(displayLevel);
    const portalOpen = portal ? portal.open : pct >= 100;
    const classes = [
        'tq-token',
        `tq-token--${zone.id}`,
        `tq-token--tier-${pinTier}`,
        isLeader ? 'is-leader' : '',
        isMine ? 'is-mine' : '',
        (pct >= 100 && portalOpen) || inside ? 'is-complete' : '',
        pct >= 100 && !portalOpen ? 'is-sealed' : '',
        inside ? 'is-inside' : '',
        beyond ? 'is-beyond' : '',
        beyond && reach >= CROWN_AT ? 'is-crowned' : '',
        beyond && reach >= BEYOND_MAX ? 'is-celestial' : ''
    ].filter(Boolean).join(' ');
    const where = beyond
        ? `beyond the Crystal Portal on the Starward Way, now ${escapeMapHtml(rank.title)} (Quest Level ${displayLevel})`
        : inside ? `inside the Crystal Portal, now ${escapeMapHtml(rank.title)} (Quest Level ${displayLevel})` : `in ${escapeMapHtml(zone.label)}`;
    const ariaLabel = `${safeName}: league rank ${rankPosition}, ${escapeMapHtml(rank.title)} (Quest Level ${displayLevel}), ${formatReach(reach)} of the monthly quest, ${starsDisplay} of ${goal} stars, ${where}.`;

    return `
        <button type="button"
                class="${classes}"
                data-map-token
                data-token-key="${tokenKey}"
                data-class-id="${escapeMapHtml(c.id || '')}"
                data-progress="${pct}"
                data-reach="${Number(reach) || 0}"
                data-stars="${Number(liveMonthlyStars) || 0}"
                data-goal="${Number(goal) || 0}"
                data-logo="${safeLogo}"
                data-name="${safeName}"
                data-lane="${lane}"
                ${portal && !inside ? `data-portal="${escapeMapHtml(portalTipData(portal))}"` : ''}
                ${beyond ? `data-beyond="${Number(reach) || 0}" data-beyond-lane="${beyondLane || 0}"` : inside ? `data-inside="${insideIndex}" data-inside-count="${insideCount}"` : ''}
                aria-label="${ariaLabel}"
                aria-haspopup="dialog"
                aria-expanded="false">
            <span class="tq-token__shadow" aria-hidden="true"></span>
            <span class="tq-token__ring" aria-hidden="true"></span>
            <span class="tq-token__body" aria-hidden="true">
                ${beyond ? '<span class="tq-token__rays"></span><span class="tq-token__motes"><i></i><i></i><i></i><i></i></span>' : ''}
                ${inside && !beyond ? `<span class="tq-token__swirl"><img src="${PORTAL_SWIRL.open}" alt="" draggable="false" decoding="async"></span><span class="tq-token__motes"><i></i><i></i><i></i><i></i></span>` : ''}
                <span class="tq-token__aura"></span>
                <img class="tq-token__rose" src="${TOKEN_ROSES[pinTier]}" alt="" draggable="false" decoding="async">
                <span class="tq-token__disc">
                    <span class="tq-token__logo">${classLogoHtml(c.logo || '📚')}</span>
                    <img class="tq-token__frame" src="${TOKEN_RIMS[pinTier]}" alt="" draggable="false" decoding="async">
                </span>
                <span class="tq-token__rank">${rankPosition}</span>
                <span class="tq-token__crest">${rankCrestSvg(displayLevel)}</span>
                ${pct >= 100 && !portalOpen ? '<span class="tq-token__seal"><i class="fas fa-lock"></i></span>' : ''}
                ${beyond ? `<span class="tq-token__inside tq-token__inside--beyond"><i class="fas ${reach >= BEYOND_MAX ? 'fa-sun' : reach >= CROWN_AT ? 'fa-crown' : 'fa-star'}"></i>${formatReach(reach)}</span>` : ''}
                ${inside && !beyond ? `<span class="tq-token__inside"><i class="fas fa-wand-magic-sparkles"></i>${insideCount > 1 ? 'Inside' : 'In the Portal'}</span>` : ''}
                ${isMine ? '<span class="tq-token__pennant"><i class="fas fa-flag"></i>Active</span>' : ''}
            </span>
        </button>`;
}

/** A party's travel tag and pop-up book, kept in a template until someone points at its token. */
function renderTokenCard(item, _, all) {
    const { c, inside, portal, tokenKey } = item;
    const model = partyCardModel(item, {
        crossing: inside ? c.portalCrossings?.[utils.getMonthKey()] || null : null,
        steppedOn: inside ? steppedThroughOn(c) : '',
        canFaceGuardian: Boolean(portal?.guardian?.canTry && c.createdBy?.uid && c.createdBy.uid === state.get('currentUserId'))
    });
    // The travelling map writes the page beside the campfire from the same words (travel/campPage.mjs).
    item.model = model;
    return `
        <template data-tag-for="${tokenKey}">${partyTagHtml(model)}</template>
        <template data-card-for="${tokenKey}">${partyBookHtml(model, { many: all.length > 1 })}</template>`;
}

// The seals already standing on the map, by class: a seal pressed while the map is open is pressed there too.
const standingSeals = new Map();

/** The waymarkers of the class in session; the other parties' seals are in their books. */
function renderSealStones(items) {
    const mine = items.find((item) => item.isMine)?.c;
    if (!mine?.id || !mine.seals) return '';
    const parties = items.filter((item) => !item.beyond).map((item) => Number(item.pct ?? item.c.progress) || 0);
    const html = sealStonesHtml(mine.seals, { classId: mine.id, before: standingSeals.get(mine.id) || null, parties });
    standingSeals.set(mine.id, new Set(mine.seals.flatMap((stone) => stone.seals.map((seal) => `${seal.studentId}.${seal.sealId}`))));
    return html;
}

function buildLeagueMapParts(classes, options = {}) {
    const items = buildMapItems(classes, options);
    return {
        count: items.length,
        tokensHtml: items.filter((item) => !item.beyond).map(renderMapToken).join(''),
        cardsHtml: items.map(renderTokenCard).join(''),
        beyondHtml: renderSkywardButton(items),
        sealsHtml: renderSealStones(items),
        ...renderSkyParts(items),
        connectorsHtml: items.map((item) => (
            `<line class="tq-route__connector" data-connector-key="${item.tokenKey}" x1="0" y1="0" x2="0" y2="0"></line>`
        )).join('')
    };
}

/**
 * A realm's landmark on the map (the village, the gate, the citadel, the isle):
 * an invisible, ellipse-shaped button over the painting that glows on hover,
 * shows the place card and opens the Realm Overview.
 */
function renderPlace(place) {
    const pct = (value, total) => `${((value / total) * 100).toFixed(3)}%`;
    const style = `left:${pct(place.x - place.rx, MAP_VIEWBOX_WIDTH)};top:${pct(place.y - place.ry, MAP_VIEWBOX_HEIGHT)};`
        + `width:${pct(place.rx * 2, MAP_VIEWBOX_WIDTH)};height:${pct(place.ry * 2, MAP_VIEWBOX_HEIGHT)};--place-glow:${PLACE_GLOW[place.id]}`;
    return `
        <button type="button"
                class="tq-place tq-place--${place.id} zone-trigger"
                data-zone="${place.zone}"
                data-place="${place.id}"
                data-waypoint-progress="${place.progress}"
                style="${style}"
                aria-label="${escapeMapHtml(place.label)}: ${escapeMapHtml(place.kind)}. Open the realm overview">
            <span class="tq-place__glow" aria-hidden="true"></span>
            <span class="tq-place__ring" aria-hidden="true"></span>
            <span class="tq-place__burst" aria-hidden="true"></span>
        </button>`;
}

function renderChronicleButton(count) {
    return `
        <button id="toggle-map-list-btn" class="tq-chronicle-btn" type="button" data-open-book aria-label="Open the Party Book: ${count} ${count === 1 ? 'party' : 'parties'}">
            <span class="tq-chronicle-btn__book" aria-hidden="true">${MAP_ICONS.book}</span>
            <span class="tq-chronicle-btn__copy">
                <small>Meet the parties</small>
                <strong>Party Book</strong>
            </span>
            <span class="tq-chronicle-btn__count" data-chronicle-count>${count}</span>
        </button>`;
}

/** Map shell (art, road, waypoints) plus the parties on it. */
export function generateLeagueMapHtml(classes, options = {}) {
    const parts = buildLeagueMapParts(classes, options);

    const places = REALM_PLACES.map(renderPlace).join('');

    const routePaths = (className, extra = () => '') => QUEST_ROUTE_SEGMENTS.map((segment) => (
        `<path class="${className}" d="${segment.d}"${extra(segment)}></path>`
    )).join('');
    const fx = shouldUseLiteMapFx() ? 'lite' : 'full';
    const tilt = fx === 'full' ? SCENE_TIERS.full.tilt : 0;

    return `
    <div class="tq-living-map" role="region" aria-label="League quest map" data-living-quest-map data-fx="${fx}"${readCalmPreference() ? ' data-calm="1"' : ''} data-tilt="${tilt}" data-scroll="rolled">
        <div class="tq-living-map__frame">
            <div class="tq-stage" data-quest-stage>
                <div class="tq-world" data-quest-world aria-hidden="true"></div>

                <svg class="tq-route" viewBox="0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                    ${routePaths('tq-route__segment', (segment) => ` data-route-segment data-progress-min="${segment.minProgress}" data-progress-max="${segment.maxProgress}"`)}
                    ${routePaths('tq-route__fog', (segment) => ` data-fog-segment data-progress-min="${segment.minProgress}" data-progress-max="${segment.maxProgress}"`)}
                    <g class="tq-route__connectors">${parts.connectorsHtml}</g>
                </svg>

                <div class="tq-beyond-slot" data-beyond-slot data-drawn="${textStamp(parts.beyondHtml)}">${parts.beyondHtml}</div>
                ${places}
                <div class="tq-wax-layer" data-seal-stones>${parts.sealsHtml}</div>
                <span class="tq-route-finish" data-route-progress="100" data-offset-x="${PORTAL.x - ROUTE_POINTS[ROUTE_POINTS.length - 1][0]}" data-offset-y="${PORTAL.y - ROUTE_POINTS[ROUTE_POINTS.length - 1][1]}">
                    <button type="button" class="tq-route-finish__button portal-trigger" data-place="portal" style="--place-glow:${PLACE_GLOW.portal}" aria-label="The Crystal Portal: open it">
                        <span class="tq-route-finish__glow" aria-hidden="true"></span>
                        <img class="tq-portal-vortex tq-portal-vortex--outer" src="${PORTAL_SWIRL.open}" alt="" draggable="false" decoding="async" aria-hidden="true">
                        <img class="tq-portal-vortex tq-portal-vortex--inner" src="${PORTAL_SWIRL.open}" alt="" draggable="false" decoding="async" aria-hidden="true">
                        <img class="tq-portal-vortex tq-portal-vortex--veiled" src="${PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async" aria-hidden="true">
                        <span class="tq-portal-veil" aria-hidden="true">${[1, 2, 0].map((cloud, i) => `<span class="tq-portal-veil__cloud" style="--i:${i}">${propImg(CLOUD_PROPS[cloud])}</span>`).join('')}</span>
                        <span class="tq-portal-shine" aria-hidden="true"><span></span></span>
                    </button>
                </span>
                <div class="tq-world-front" data-quest-world-front aria-hidden="true"></div>
                <div class="tq-class-token-layer">${parts.tokensHtml}</div>
            </div>

            <div class="tq-skyrealm" data-sky-realm>
                ${crystalSkyHtml({ vortexSrc: PORTAL_SWIRL.open, wayHtml: parts.skyWayHtml })}
                <div class="tq-class-token-layer tq-sky-tokens" data-sky-tokens>${parts.skyTokensHtml}</div>
                <button type="button" class="tq-skygo tq-landward" data-sky-go="down" aria-label="Back to the map">
                    <span class="tq-skygo__dot" aria-hidden="true">${MAP_ICONS.down}</span>
                    <span class="tq-skygo__word" aria-hidden="true">Back to the map</span>
                </button>
            </div>

            <div class="tq-living-map__ink" aria-hidden="true">
                ${propImg('ink')}
                ${crystalSkyInkSvg()}
            </div>

            <div class="tq-map-controls">
                <button type="button" class="tq-map-replay" data-map-replay data-hint="Replay the journey" aria-label="Replay the journey">
                    ${MAP_ICONS.steps}
                </button>
                <button type="button" class="tq-map-replay tq-map-fill" data-map-fill data-hint="Fill the screen" aria-label="Fill the screen" aria-pressed="false">
                    ${MAP_ICONS.whole}${MAP_ICONS.smaller}
                </button>
                ${renderChronicleButton(parts.count)}
            </div>
        </div>
        <div class="tq-unroll" aria-hidden="true">
            <canvas class="tq-unroll__paper" data-quest-scroll></canvas>
            <span class="tq-unroll__side tq-unroll__side--left"></span>
            <span class="tq-unroll__side tq-unroll__side--right"></span>
            <span class="tq-unroll__thud"><i></i><i></i><i></i><i></i><i></i><i></i></span>
            ${cordSvg()}
            <span class="tq-unroll__seal">
                <span class="tq-unroll__seal-flash"></span>
                <img class="tq-unroll__seal-half tq-unroll__seal-half--l" src="${SCROLL_TRIMMINGS.seal}" alt="" draggable="false" decoding="async">
                <img class="tq-unroll__seal-half tq-unroll__seal-half--r" src="${SCROLL_TRIMMINGS.seal}" alt="" draggable="false" decoding="async">
            </span>
        </div>
        ${mapTitleHtml()}
        <div class="tq-sparks" data-map-sparks aria-hidden="true"></div>
        <div class="tq-tip" data-map-tip role="tooltip" id="tq-place-tip" hidden>
            <div class="tq-tip__inner" data-map-tip-body></div>
            <span class="tq-tip__arrow" aria-hidden="true"></span>
        </div>
        <div class="tq-map-dim" aria-hidden="true"></div>
        <div class="tq-popover" data-map-popover role="dialog" aria-label="Quest party details" hidden>
            <div class="tq-popover__inner" data-map-popover-body></div>
            <span class="tq-popover__arrow" aria-hidden="true"></span>
        </div>
        <div class="tq-token-cards" data-token-cards hidden>${parts.cardsHtml}</div>
    </div>`;
}

/**
 * Draws the league map into `slot`. When the map shell is already there, only
 * the parties are swapped — the artwork stays decoded and nothing flashes.
 */
export function renderLeagueMapInto(slot, classes, options = {}) {
    if (!slot) return null;
    const root = slot.querySelector('[data-living-quest-map]');
    if (root ? root.__travel : canTravel()) return renderTravelInto(slot, root, classes, options);
    if (!root) {
        slot.innerHTML = generateLeagueMapHtml(classes, options);
        return arrive(slot.querySelector('[data-living-quest-map]'));
    }
    const parts = buildLeagueMapParts(classes, options);
    const tokenLayer = root.querySelector('.tq-class-token-layer');
    const cards = root.querySelector('[data-token-cards]');
    const connectors = root.querySelector('.tq-route__connectors');
    if (tokenLayer) tokenLayer.innerHTML = parts.tokensHtml;
    const stones = root.querySelector('[data-seal-stones]');
    if (stones) stones.innerHTML = parts.sealsHtml;
    if (cards) cards.innerHTML = parts.cardsHtml;
    if (connectors) connectors.innerHTML = parts.connectorsHtml;
    // The way up and the sky's Starward Way are redrawn only when they change, so nothing flashes.
    const beyondSlot = root.querySelector('[data-beyond-slot]');
    if (beyondSlot && beyondSlot.dataset.drawn !== textStamp(parts.beyondHtml)) {
        beyondSlot.innerHTML = parts.beyondHtml;
        beyondSlot.dataset.drawn = textStamp(parts.beyondHtml);
    }
    const skyWay = root.querySelector('[data-sky-way]');
    if (skyWay && skyWay.dataset.drawn !== textStamp(parts.skyWayHtml)) {
        skyWay.innerHTML = parts.skyWayHtml;
        skyWay.dataset.drawn = textStamp(parts.skyWayHtml);
    }
    const skyTokens = root.querySelector('[data-sky-tokens]');
    if (skyTokens) skyTokens.innerHTML = parts.skyTokensHtml;
    const count = root.querySelector('[data-chronicle-count]');
    if (count) {
        count.textContent = String(parts.count);
        count.closest('button').setAttribute('aria-label', `Open the Party Book: ${parts.count} ${parts.count === 1 ? 'party' : 'parties'}`);
    }
    return root;
}

/**
 * On a wide window with a real graphics card the map is the travelling one: a living land that fills the tab
 * (questWorld/travel/travelMap.js, fetched when it is first needed). It shows the same parties, books and memory;
 * where it cannot run, or stops, the scroll map below draws the very same league.
 */
function openTravelIn(slot) {
    slot.innerHTML = travelShellHtml({ lite: shouldUseLiteMapFx() });
    const root = slot.querySelector('[data-living-quest-map]');
    root.__travel = import('./questWorld/travel/travelMap.js')
        .then(({ mountTravel }) => { root.__stage = mountTravel(root, { memory: mapMemory, story: openPartyStory, fail: () => backToScroll(root) }); return root.__stage; })
        .catch((error) => { console.warn('The travelling map could not load; the scroll map opens instead.', error); missTravel(); backToScroll(root); return null; });
    return root;
}

function renderTravelInto(slot, root, classes, options) {
    root = root || openTravelIn(slot);
    const items = buildMapItems(classes, options);
    root.__again = { slot, classes, options };
    root.__data = { items, cardsHtml: items.map(renderTokenCard).join(''), sealsHtml: renderSealStones(items) };
    return root;
}

/** The travelling map gave up: the scroll map takes its place with the same league. */
function backToScroll(root) {
    const { slot, classes, options, init, note } = root.__again || {};
    if (!slot || !root.isConnected) return;
    const wasActive = activeLivingMapController?.root === root;
    root.__stage?.destroy();
    if (wasActive) activeLivingMapController = null;
    slot.replaceChildren();
    if (note !== undefined) { renderSealedLeagueMapInto(slot, note); return; }
    renderLeagueMapInto(slot, classes, options);
    if (init) initializeLivingQuestMap(slot, init);
}

/** What the rest of the app holds while the travelling map is on screen; its wishes wait for the map to arrive. */
function startTravel(root, options) {
    let map = null;
    let gone = false;
    root.__again.init = options;
    const ready = root.__travel.then((stage) => { if (stage && !gone) map = stage.enter(root.__data, options); });
    const controller = {
        root,
        get view() { return map?.view || mapMemory.view || 'land'; },
        showView: (...wish) => ready.then(() => map?.showView(...wish)),
        focusClass(classId) {
            if (map) return map.focusClass(classId);
            void ready.then(() => map?.focusClass(classId));
            return Boolean(root.__data?.items.some((item) => String(item.c.id) === String(classId)));
        },
        rollUp: (how) => ready.then(() => (map ? map.rollUp(how) : true)),
        destroy() {
            gone = true;
            map?.leave();
            if (activeLivingMapController === controller) activeLivingMapController = null;
        }
    };
    activeLivingMapController = controller;
    return controller;
}

/** The story of a class that has crossed the Portal, told again from its Party Book. */
function openPartyStory(classId) {
    const classData = insideClasses.get(classId);
    if (classData) import('./portalMoments.js').then(({ openCrossingStory }) => openCrossingStory(classData)).catch(quietly('features/worldMap.js'));
}

/** A freshly drawn scroll floats down into place instead of popping in. */
function arrive(root) {
    if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return root;
    root.classList.add('is-arriving');
    setTimeout(() => root.classList.remove('is-arriving'), 900);
    return root;
}

/**
 * The general view with no map yet: the sealed scroll waits with its note, so
 * picking a class breaks this very seal and unrolls it (no map is started).
 */
export function renderSealedLeagueMapInto(slot, note = '') {
    if (!slot) return null;
    let root = slot.querySelector('[data-living-quest-map]');
    if (root ? root.__travel : canTravel()) {
        root = root || openTravelIn(slot);
        root.__again = { slot, note };
        root.__travel.then((stage) => { if (root.__again.note === note) stage?.idle(note); });
        return root;
    }
    if (!root) {
        slot.innerHTML = generateLeagueMapHtml([], {});
        root = slot.querySelector('[data-living-quest-map]');
        // The scroll's own styles come with the world (worldScene.js); with no
        // map started yet, fetch them here and show the scroll once they apply.
        root.dataset.styling = 'pending';
        const shown = root;
        import('../styles/quest_world.css').catch(quietly('features/worldMap.js')).then(() => {
            delete shown.dataset.styling;
            mountQuestScroll(shown);
            arrive(shown);
            // The land is painted behind the seal, so choosing a class opens it at once.
            setTimeout(() => {
                if (!shown.isConnected) return;
                const tier = resolveSceneTier({ fx: shown.dataset.fx, reducedMotion: false });
                import('./questWorld/worldScene.js')
                    .then(({ warmQuestWorld }) => warmQuestWorld(shown.querySelector('.tq-living-map__frame')?.clientWidth || shown.clientWidth, { tier }))
                    .catch(quietly('features/worldMap.js'));
            }, 900);
        });
    }
    root.classList.add('is-idle');
    setIdleNote(root, note);
    return root;
}

function constrainMapPoint(point) {
    point.x = Math.min(MAP_VIEWBOX_WIDTH - MAP_TOKEN_EDGE_MARGIN, Math.max(MAP_TOKEN_EDGE_MARGIN, point.x));
    point.y = Math.min(MAP_VIEWBOX_HEIGHT - MAP_TOKEN_EDGE_MARGIN, Math.max(MAP_TOKEN_EDGE_MARGIN, point.y));
    return point;
}

function getLanePoint(routeSegments, progress, lane) {
    const anchor = getRoutePoint(routeSegments, progress);
    const point = constrainMapPoint({
        x: anchor.x + anchor.normalX * lane * laneSpread * MAP_LANE_GAP,
        y: anchor.y + anchor.normalY * lane * laneSpread * MAP_LANE_GAP
    });
    return { anchor, point };
}

/**
 * Where a party inside the Portal floats: the Portal's heart for one party, a row across
 * its light for several. Null for parties still on the road.
 */
function insidePoint(token) {
    // Past the goal: on the Starward Way, beyond the Portal.
    if (token?.dataset.beyond !== undefined) {
        const { x, y } = beyondPoint(Number(token.dataset.beyond) || 0, (Number(token.dataset.beyondLane) || 0) * laneSpread);
        return constrainMapPoint({ x, y });
    }
    if (token?.dataset.inside === undefined) return null;
    const index = Number(token.dataset.inside) || 0;
    const count = Math.max(1, Number(token.dataset.insideCount) || 1);
    if (count === 1) return { x: PORTAL.x, y: PORTAL.y + 6 };
    // Side by side across the Portal's light, the outer ones dipping a little (the Portal
    // sits near the map's top edge).
    const spread = Math.min(92, 260 / (count - 1));
    const offset = index - (count - 1) / 2;
    return constrainMapPoint({ x: PORTAL.x + offset * spread, y: PORTAL.y + 10 + Math.abs(offset) * 14 });
}

function mapTransform(point, rootRect) {
    const x = (point.x / MAP_VIEWBOX_WIDTH) * rootRect.width;
    const y = (point.y / MAP_VIEWBOX_HEIGHT) * rootRect.height;
    return `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
}

function sampleTokenJourney(routeSegments, fromProgress, toProgress, fromLane, toLane, rootRect, fadeIn) {
    const distance = Math.abs(toProgress - fromProgress);
    const steps = Math.max(6, Math.ceil(distance / 3));
    const frames = [];
    for (let index = 0; index <= steps; index++) {
        const ratio = index / steps;
        const progress = fromProgress + (toProgress - fromProgress) * ratio;
        const lane = fromLane + (toLane - fromLane) * ratio;
        const { point } = getLanePoint(routeSegments, progress, lane);
        frames.push({
            transform: mapTransform(point, rootRect),
            opacity: fadeIn ? Math.min(1, ratio * 6) : 1,
            offset: ratio
        });
    }
    return frames;
}

/** The short line shown under a rolled-up map ("pick a class to unroll it"). */
function setIdleNote(root, note) {
    let el = root.querySelector('.tq-idle-note');
    if (!note) {
        el?.remove();
        return;
    }
    if (!el) {
        el = document.createElement('p');
        el.className = 'tq-idle-note';
        root.appendChild(el);
    }
    el.innerHTML = note;
}

/**
 * Rolls the map on screen up and seals it, then lets it go (no controller is
 * left to unroll it again). Resolves at once when there is no map.
 */
export function rollUpLivingQuestMap({ note = '' } = {}) {
    const controller = activeLivingMapController;
    if (!controller) return Promise.resolve(false);
    return controller.rollUp({ note }).then((sealed) => {
        // Only a scroll that finished rolling up is done with; one interrupted by
        // a newer request stays with whoever took it over.
        if (sealed && activeLivingMapController === controller) controller.destroy();
        return sealed;
    });
}

/** The living map controller for the map currently on screen (null when none). */
/** The race being shown now ({ league, viewer, finished }), or null: live updates wait for it to end. */
export function getQuestRaceShowing() {
    return mapMemory.showing || null;
}

export function getActiveLivingQuestMap() {
    return activeLivingMapController;
}

export function initializeLivingQuestMap(scope, { leagueKey = '', replay = false, peeking = false, viewer = null } = {}) {
    activeLivingMapController?.destroy?.();
    activeLivingMapController = null;
    if (!scope) syncMapStage(false);

    const root = scope?.querySelector?.('[data-living-quest-map]');
    if (root?.__travel) return startTravel(root, { leagueKey, replay, peeking, viewer });
    const frame = root?.querySelector('.tq-living-map__frame');
    if (root) {
        setIdleNote(root, '');
        // A map that was rolling up when this one took over leaves no pose behind.
        root.classList.remove('is-idle', 'is-furling', 'is-resealing', 'is-landing', 'is-settled', 'is-underway');
        // Peeking at another league: only the parties answer. The milestones neither
        // light up nor open, and no card or road pin shows.
        if (peeking) root.dataset.peek = 'true';
        else delete root.dataset.peek;
        root.querySelectorAll('.zone-trigger, .portal-trigger').forEach((milestone) => { milestone.disabled = peeking; });
    }
    const toSegments = (selector) => [...(root?.querySelectorAll?.(selector) || [])].map((path) => ({
        path,
        minProgress: Number(path.dataset.progressMin) || 0,
        maxProgress: Number(path.dataset.progressMax) || 100,
        totalLength: path.getTotalLength()
    }));
    const routeSegments = toSegments('[data-route-segment]');
    if (!root || !frame || routeSegments.length === 0) return null;
    const fogSegments = toSegments('[data-fog-segment]');
    const portalFinish = root.querySelector('.tq-route-finish');

    const listeners = new AbortController();
    const on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { ...options, signal: listeners.signal });
    const timers = new Set();
    const later = (fn, ms) => {
        const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
        timers.add(id);
        return id;
    };

    const tokens = [...root.querySelectorAll('[data-map-token]')];
    // Parties past their goal stand in the Crystal Sky (the view above the map).
    const skyTokens = tokens.filter((token) => token.dataset.beyond !== undefined);
    const landTokens = tokens.filter((token) => token.dataset.beyond === undefined);
    const stage = root.querySelector('[data-quest-stage]');
    const skyRealm = root.querySelector('[data-sky-realm]');
    const waypoints = [...root.querySelectorAll('[data-waypoint-progress]')];
    const routeAnchors = [...root.querySelectorAll('[data-route-progress]:not([data-map-token])')];
    const connectorsByKey = new Map(
        [...root.querySelectorAll('[data-connector-key]')].map((line) => [line.dataset.connectorKey, line])
    );
    const popover = root.querySelector('[data-map-popover]');
    const popoverBody = root.querySelector('[data-map-popover-body]');
    const replayButton = root.querySelector('[data-map-replay]');
    const activeAnimations = new Set();
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const continuing = !replay && Boolean(leagueKey) && mapMemory.leagueKey === leagueKey;
    const previous = continuing ? new Map(mapMemory.tokens) : new Map();
    const pinnedKeyToRestore = continuing ? mapMemory.pinnedKey : null;
    if (!continuing) mapMemory.pinnedKey = null;
    let offscreen = false;
    let pageHidden = document.hidden;
    let journeyPlayed = false;
    let destroyed = false;

    // --- The living world (features/questWorld/*), mounted lazily -------------
    // It outlives this controller: live updates re-create the controller but keep
    // the world, so its animations never restart under the teacher's eyes.
    const sceneTier = () => resolveSceneTier({ fx: root.dataset.fx, reducedMotion: reducedMotionQuery.matches });
    const syncTilt = () => {
        root.dataset.tilt = String(sceneTier() === 'full' ? SCENE_TIERS.full.tilt : 0);
    };
    syncTilt();
    let scene = null;
    let lastExplored = 0;
    const scenePromise = import('./questWorld/worldScene.js')
        .then(({ mountQuestWorld }) => {
            if (destroyed) return null;
            scene = mountQuestWorld(root, { tier: sceneTier() });
            if (scene) {
                if (skyTokens.length) scene.dress();
                scene.setExplored(lastExplored);
                syncLeader();
                updateMotionState();
                mountMagic();
            }
            return scene;
        })
        .catch((error) => {
            console.warn('Quest World could not load; the map keeps its road and parties.', error);
            root.classList.add('is-world-missing');
            return null;
        });

    // --- Map magic (features/questWorld/mapMagic.js): trails, pins, gates, the camera ---
    let magic = null;
    const partiesNow = () => tokens.map((token) => {
        const s = tokenState(token);
        return {
            key: s.key,
            el: token,
            progress: s.progress,
            stars: s.stars,
            goal: Number(token.dataset.goal) || 0,
            name: token.dataset.name,
            logo: token.dataset.logo,
            isMine: token.classList.contains('is-mine'),
            isLeader: token.classList.contains('is-leader'),
            inside: token.dataset.inside !== undefined || token.dataset.beyond !== undefined,
            reach: Number(token.dataset.reach) || s.progress,
            // Where the party stands when it is off the road (in the Portal), or up in the sky.
            at: token.dataset.beyond !== undefined ? null : insidePoint(token),
            sky: token.dataset.beyond !== undefined,
            portal: readPortalTipData(token)
        };
    });
    const mountMagic = () => {
        import('./questWorld/mapMagic.js').then(({ mountMapMagic }) => {
            if (destroyed || !scene) return;
            magic = mountMapMagic({ root, scene, parties: partiesNow, tier: sceneTier });
            if (!magic) return;
            magic.setExplored(lastExplored);
            magic.setPaused(root.classList.contains('is-motion-paused'));
            if (openToken) magic.focusParty(openToken.dataset.tokenKey);
        }).catch((error) => console.warn('Quest map magic could not load.', error));
    };

    const readPortalTipData = (token) => {
        if (!token.dataset.portal) return null;
        try { return JSON.parse(token.dataset.portal); } catch { return null; }
    };
    const tokenState = (token) => ({
        key: token.dataset.tokenKey,
        progress: Math.min(100, Math.max(0, Number(token.dataset.progress) || 0)),
        stars: Number(token.dataset.stars) || 0,
        lane: Number(token.dataset.lane) || 0
    });

    // Remember where everyone ends up, whatever happens to this controller.
    const mineToken = tokens.find((token) => token.classList.contains('is-mine'));
    const mineChanged = continuing && Boolean(mineToken) && mapMemory.mineKey !== mineToken.dataset.tokenKey;
    mapMemory.mineKey = mineToken?.dataset.tokenKey || null;
    const viewerKey = `${viewer?.id || ''}|${viewer?.lesson ? 'lesson' : 'look'}`;
    if (!continuing || mapMemory.viewerKey !== viewerKey) mapMemory.caughtUp = false;
    mapMemory.viewerKey = viewerKey;
    // --- What has happened since this class last looked (questWorld/raceMemory.mjs) ---
    /** Everyone on one scale: the road (0–100), then the Way beyond the Portal (101–200). */
    const standings = tokens.map((token) => {
        const up = token.dataset.beyond !== undefined;
        const { key, progress, stars } = tokenState(token);
        return {
            key, stars, up, token, runner: token, name: token.dataset.name || '', mine: token === mineToken,
            reach: up ? Math.min(BEYOND_MAX, Number(token.dataset.beyond) || 0) : progress,
            rank: Number(token.querySelector('.tq-token__rank')?.textContent) || 0
        };
    });
    /** The race to show now, or null when nothing has moved, or a league is only peeked at. */
    const raceToShow = () => {
        if (peeking || !leagueKey || mapMemory.caughtUp || reducedMotionQuery.matches || !frame.clientWidth) return null;
        const news = whatHappened(standings, lastSeen(viewer, leagueKey));
        return news.kind === 'none' ? null : news;
    };
    const markSeen = () => {
        mapMemory.caughtUp = true;
        if (!peeking) rememberSeen(viewer, leagueKey, standings);
    };
    mapMemory.leagueKey = leagueKey || null;
    mapMemory.tokens = new Map(tokens.map((token) => {
        const s = tokenState(token);
        return [s.key, { progress: s.progress, stars: s.stars, lane: s.lane, reach: Number(token.dataset.reach) || s.progress }];
    }));

    // --- The scroll: the map unrolls from its two rods whenever it is shown afresh ---
    // One custom property drives every moving part (see team_quest_map_living.css),
    // written once per frame so the rods and the map edge stay locked together.
    const paper = mountQuestScroll(root);
    const cord = mountCord(root);
    let scrollFrame = 0;
    let scrollMotion = Promise.resolve();
    let revealPromise = null;
    const scrollOpenness = () => {
        if (root.dataset.scroll === 'open') return 1;
        if (root.dataset.scroll === 'rolled') return 0;
        return Math.min(1, Math.max(0, Number.parseFloat(root.style.getPropertyValue('--tq-open')) || 0));
    };
    const setScrollPose = (pose) => {
        cancelAnimationFrame(scrollFrame);
        settleScroll?.(false);
        root.style.removeProperty('--tq-open');
        root.dataset.scroll = pose;
        paper?.draw(pose === 'open' ? 1 : 0);
        root.classList.toggle('is-settled', pose === 'open');
        if (pose === 'rolled') {
            root.classList.remove('is-unsealing', 'is-blooming');
            cord?.tie();
        }
    };
    // The motion in flight. Ending it early (a newer motion, a pose, or destroy)
    // settles its promise with false, so whatever waited on it does not carry on.
    let settleScroll = null;
    let rollingUp = null;
    /**
     * Plays a show (scrollShow.mjs) on one clock, picking it up from wherever the
     * scroll stands. `onTime` maps milliseconds to what happens then.
     */
    const playScroll = (show, { total, speed = 1, onTime = {}, onFrame = null }) => {
        cancelAnimationFrame(scrollFrame);
        settleScroll?.(false);
        // The plaque and the buttons leave before the paper moves.
        if (show === closingAt) root.classList.remove('is-settled', 'is-underway');
        const from = scrollOpenness();
        const resting = from === show(0).open;
        const began = resting ? 0 : whenAt(show, 'open', from, total);
        const waiting = Object.keys(onTime).map(Number).sort((a, b) => a - b);
        return new Promise((done) => {
            const resolve = (finished = true) => {
                if (settleScroll !== resolve) return;
                settleScroll = null;
                done(finished && !destroyed);
            };
            settleScroll = resolve;
            let start = 0;
            let before = 0;
            const step = (now) => {
                if (destroyed) { resolve(false); return; }
                // A frame the machine missed makes the show wait, never jump.
                if (before && now - before > 90) start += now - before - 90;
                start ||= now;
                before = now;
                const ms = Math.min(total, began + (now - start) * speed);
                const moment = show(ms);
                if (root.dataset.scroll !== 'moving' && moment.open !== (from ? 1 : 0)) root.dataset.scroll = 'moving';
                root.style.setProperty('--tq-open', moment.open.toFixed(4));
                paper?.draw(moment.open, { ...moment, ms: show === closingAt ? -1 : ms });
                onFrame?.(ms);
                while (waiting.length && waiting[0] <= ms) onTime[waiting.shift()]();
                if (ms < total) scrollFrame = requestAnimationFrame(step);
                else resolve();
            };
            scrollFrame = requestAnimationFrame(step);
        });
    };

    if (reducedMotionQuery.matches) setScrollPose('open');
    else if (replay && root.dataset.scroll === 'open') {
        // An open map in view rolls itself up first; one out of sight simply waits rolled.
        const rect = root.getBoundingClientRect();
        const inView = !document.hidden && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
        if (inView) scrollMotion = playScroll(closingAt, { total: CLOSING.total, speed: SCROLL_FURL_SPEED }).then((finished) => { if (finished) setScrollPose('rolled'); });
        else setScrollPose('rolled');
    }

    /**
     * Opens the scroll: the seal melts into stars, the cord is pulled loose, the rolls glide apart and the
     * painted world washes over the ink drawing. Resolves while the last sparks
     * still fall, when the parties set off.
     */
    const unrollScroll = () => {
        revealPromise ||= scrollMotion.then(() => new Promise((resolve) => {
            if (destroyed) { resolve(); return; }
            // A fresh render over a map that already lies open: its title and buttons stay.
            if (root.dataset.scroll === 'open') { root.classList.add('is-settled'); resolve(); return; }
            if (reducedMotionQuery.matches) { setScrollPose('open'); resolve(); return; }
            const tier = root.dataset.fx === 'lite' ? 'lite' : 'full';
            const times = OPENING[tier];
            const places = root.dataset.view === 'sky' ? [110, 125, 150, 175, 200].map((at) => beyondPoint(at)) : REALM_PLACES;
            paper?.opening({
                tier,
                season: root.querySelector('.tq-world')?.dataset.season,
                places: places.map(({ x, y }) => [x / MAP_VIEWBOX_WIDTH, y / MAP_VIEWBOX_WIDTH])
            });
            root.classList.add('is-unsealing');
            playScroll((ms) => openingAt(ms, tier), {
                total: times.total,
                onFrame: (ms) => cord?.play(ms - times.pull),
                onTime: {
                    [times.wash]: () => root.classList.add('is-blooming'),
                    // The rolls have come to rest: the plaque drops in, then the buttons, then the parties set off.
                    [times.part + times.open]: () => {
                        root.classList.remove('is-unsealing');
                        root.classList.add('is-settled');
                    },
                    [times.go]: resolve
                }
            }).then((finished) => {
                root.classList.remove('is-unsealing', 'is-blooming');
                if (finished) setScrollPose('open');
                resolve();
            });
        }));
        return revealPromise;
    };

    const leaderProgress = () => Math.max(0, ...tokens.map((token) => tokenState(token).progress));

    /** The leading party flies its banner over the furthest realm reached. */
    const syncLeader = () => {
        if (!scene) return;
        const lead = tokens.find((token) => token.classList.contains('is-leader'));
        // Before and during a first race the pennant would give the ending away.
        const moving = lead && tokenState(lead).progress > 0 && !root.classList.contains('is-race-ahead');
        scene.setLeader(moving ? { logo: lead.dataset.logo, name: lead.dataset.name } : null);
    };

    const positionStaticElements = () => {
        routeAnchors.forEach((element) => {
            const point = getRoutePoint(routeSegments, element.dataset.routeProgress);
            point.x += Number(element.dataset.offsetX) || 0;
            point.y += Number(element.dataset.offsetY) || 0;
            element.style.left = `${(point.x / MAP_VIEWBOX_WIDTH) * 100}%`;
            element.style.top = `${(point.y / MAP_VIEWBOX_HEIGHT) * 100}%`;
        });
    };

    // The road beyond the furthest party is still unexplored: washed out under a veil of parchment.
    const updateExploration = (explored, { animate = false } = {}) => {
        lastExplored = explored;
        // The Portal hides behind the clouds, shining through, until a party reaches the Crystal Realm.
        if (portalFinish) portalFinish.dataset.veil = { asleep: 'deep', waking: 'thin' }[realmStates(explored).crystal] || 'clear';
        scene?.setExplored(explored, { animate });
        magic?.setExplored(explored, { animate });
        const rect = frame.getBoundingClientRect();
        const unitsPerPixel = rect.width ? MAP_VIEWBOX_WIDTH / rect.width : 1;
        fogSegments.forEach((segment) => {
            const range = segment.maxProgress - segment.minProgress || 1;
            const ratio = Math.min(1, Math.max(0, (explored - segment.minProgress) / range));
            const exploredLength = segment.totalLength * ratio;
            const rest = Math.max(0, segment.totalLength - exploredLength);
            segment.path.style.strokeWidth = (ROAD_FOG_PX * unitsPerPixel).toFixed(2);
            segment.path.style.transitionDelay = animate
                ? `${Math.round((segment.minProgress / Math.max(1, explored)) * 1200)}ms`
                : '0ms';
            segment.path.classList.toggle('is-animated', animate);
            segment.path.style.strokeDasharray = `${rest.toFixed(1)} ${(segment.totalLength + 40).toFixed(1)}`;
            segment.path.style.strokeDashoffset = (-exploredLength).toFixed(1);
        });
    };

    const updateWaypointStates = () => {
        const progressValues = tokens.map((token) => tokenState(token).progress);
        const leader = Math.max(0, ...progressValues);
        const checkpointStarts = [0, 0, 30, 60];

        waypoints.forEach((waypoint, index) => {
            const targetProgress = Number(waypoint.dataset.waypointProgress) || 0;
            const startProgress = checkpointStarts[index] ?? 0;
            const checkpointRange = Math.max(1, targetProgress - startProgress);
            const charge = targetProgress === 0
                ? 1
                : Math.min(1, Math.max(0, (leader - startProgress) / checkpointRange));
            const occupied = progressValues.some((progress) => Math.abs(progress - targetProgress) <= 3.5);
            const haloOpacity = 0.16 + charge * 0.42;
            const haloScale = 0.84 + charge * 0.22;

            waypoint.style.setProperty('--waypoint-halo-opacity', haloOpacity.toFixed(3));
            waypoint.style.setProperty('--waypoint-halo-scale', haloScale.toFixed(3));
            waypoint.style.setProperty('--waypoint-hover-opacity', Math.min(1, haloOpacity + 0.35).toFixed(3));
            waypoint.style.setProperty('--waypoint-hover-scale', (haloScale + 0.15).toFixed(3));
            waypoint.classList.toggle('is-occupied', occupied);
            waypoint.classList.toggle('is-reached', targetProgress === 0 || leader >= targetProgress);
        });
    };

    const celebrateWaypoint = (progress) => {
        const waypoint = waypoints.find((candidate) => Number(candidate.dataset.waypointProgress) === progress);
        if (!waypoint) return;
        waypoint.classList.remove('is-celebrating');
        void waypoint.offsetWidth;
        waypoint.classList.add('is-celebrating');
        later(() => waypoint.classList.remove('is-celebrating'), 1800);
        scene?.celebrateRealm(progress);
        magic?.flareGate(progress);
    };

    const placeToken = (token, rect) => {
        const { key, progress, lane } = tokenState(token);
        const inside = insidePoint(token);
        const { anchor, point } = inside ? { anchor: inside, point: inside } : getLanePoint(routeSegments, progress, lane);
        token.style.transform = mapTransform(point, rect);
        token.style.zIndex = String(60 + Math.round(progress) + Math.abs(lane) + (token.classList.contains('is-mine') ? 30 : 0));
        token.dataset.positioned = 'true';
        const connector = connectorsByKey.get(key);
        if (connector) {
            connector.setAttribute('x1', anchor.x.toFixed(1));
            connector.setAttribute('y1', anchor.y.toFixed(1));
            connector.setAttribute('x2', point.x.toFixed(1));
            connector.setAttribute('y2', point.y.toFixed(1));
            connector.classList.toggle('is-visible', lane !== 0 && !inside);
        }
    };

    const positionTokens = () => {
        const rect = frame.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        laneSpread = Math.min(1.7, Math.max(1, ((tokens[0]?.offsetWidth || 0) * 1.35 * MAP_VIEWBOX_WIDTH) / rect.width / MAP_LANE_GAP));
        tokens.forEach((token) => placeToken(token, rect));
    };

    const showGain = (token, gain) => {
        if (!(gain > 0)) return;
        const chip = document.createElement('span');
        chip.className = 'tq-token__gain';
        chip.setAttribute('aria-hidden', 'true');
        chip.textContent = `+${formatQuestStars(Math.round(gain * 10) / 10)}★`;
        token.querySelector('.tq-token__body')?.appendChild(chip);
        later(() => chip.remove(), 2200);
    };

    const travel = (token, { from, to, fromLane, toLane, delay, fadeIn, gain }) => {
        const rect = frame.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const distance = Math.abs(to - from);
        const duration = Math.min(3000, 650 + distance * 17);
        let frames = sampleTokenJourney(routeSegments, from, to, fromLane, toLane, rect, fadeIn);
        // A party through the Portal walks the road to its end, then steps into the light.
        const inside = insidePoint(token);
        if (inside) {
            frames = frames.map((frame) => ({ ...frame, offset: frame.offset * 0.86 }));
            frames.push({ transform: mapTransform(inside, rect), opacity: 1, offset: 1 });
        }
        const animation = token.animate(
            frames,
            { duration, delay, easing: 'cubic-bezier(0.37, 0.08, 0.22, 1)', fill: 'backwards' }
        );
        if (to > from) magic?.walk({ from, to, delay, duration, ease: easeTravel });
        activeAnimations.add(animation);
        later(() => token.classList.add('is-travelling'), delay);
        const settle = () => {
            activeAnimations.delete(animation);
            token.classList.remove('is-travelling');
        };
        animation.addEventListener('finish', () => {
            settle();
            if (destroyed) return;
            token.classList.add('is-arrived');
            later(() => token.classList.remove('is-arrived'), 1100);
            if (openToken === token) positionPopover();
            showGain(token, gain);
            QUEST_ROAD_STOPS.forEach((stop) => {
                if (stop.progress < 100 && from < stop.progress && to >= stop.progress) celebrateWaypoint(stop.progress);
            });
        }, { once: true });
        animation.addEventListener('cancel', settle, { once: true });
        if (offscreen || pageHidden) animation.pause();
    };

    // --- The journey as a show (questWorld/journeyShow.js) ---
    let show = null;
    /** Walks a party in from the edge of the map to its place on the starting line. */
    const enterRace = ({ runner }, { start, quick = false }) => {
        const rect = frame.getBoundingClientRect();
        runner.style.transform = mapTransform(start, rect);
        const animation = runner.animate(
            [{ transform: mapTransform({ x: start.x - 420, y: start.y + 26 }, rect) }, { transform: mapTransform(start, rect) }],
            { duration: quick ? 620 : 920, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'backwards' }
        );
        activeAnimations.add(animation);
        const settle = () => activeAnimations.delete(animation);
        animation.addEventListener('finish', settle, { once: true });
        animation.addEventListener('cancel', settle, { once: true });
    };
    const moveAlong = (animations) => animations.forEach((animation) => {
        activeAnimations.add(animation);
        const settle = () => activeAnimations.delete(animation);
        animation.addEventListener('finish', settle, { once: true });
        animation.addEventListener('cancel', settle, { once: true });
    });
    const smoothStep = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
    /** Moves a party through `points`; its boots, and the wind behind them, turn with the road. */
    const runThrough = (token, legs, points, duration, arrived) => {
        const rect = frame.getBoundingClientRect();
        const run = token.animate(points.map((point) => ({
            transform: `${mapTransform(point, rect)} scale(${point.size ?? 1})`,
            opacity: point.show ?? 1
        })), { duration, fill: arrived ? 'backwards' : 'both' });
        let facing = 1;
        const turns = legs.animate(points.map((point, i) => {
            const ahead = (points[i + 1] || point).x - point.x;
            if (Math.abs(ahead) > 1) facing = Math.sign(ahead);
            return { transform: `scaleX(${facing})`, easing: 'step-end' };
        }), { duration, fill: 'both' });
        moveAlong([run, turns]);
        if (!arrived) return;
        run.addEventListener('finish', () => {
            if (destroyed) return;
            token.classList.add('is-arrived');
            later(() => token.classList.remove('is-arrived'), 1100);
        }, { once: true });
    };
    const RACE_FRAMES = 56;
    /** Races a party along the road, from the starting line or from where it was last seen, to where it stands now. */
    const raceOn = ({ runner }, leg, legs, count) => {
        const { start, place = 0, solo, gait, duration, from, to, through } = leg;
        const rect = frame.getBoundingClientRect();
        const { lane } = tokenState(runner);
        const inside = through ? PORTAL : insidePoint(runner);
        // One who passes a standing party keeps to its own lane beside it.
        const side = solo ? 0 : leg.side || 0;
        const ease = (t) => shareAt(leg, t);
        const frames = Math.min(260, Math.max(RACE_FRAMES, Math.round(duration / 60)));
        // On the road itself every step counts; beside it a party swings round the bends in a wide, calm arc.
        const way = Array.from({ length: frames + 1 }, (_, i) => {
            const t = i / frames;
            // Side by side on the road (or swinging out to pass), then each to its own spot.
            // Two in a duel keep to their own side of the road until it is over.
            const settled = smoothStep((t - 0.8) / 0.2);
            const beside = side ? side * 0.46 * smoothStep(t / 0.2) * (1 - settled) + lane * settled : start ? ((place % 3) - 1) * 0.35 + (lane - ((place % 3) - 1) * 0.35) * smoothStep((t - 0.75) / 0.25) : lane + Math.sin(Math.PI * t) * 0.25;
            const { anchor, point } = getLanePoint(routeSegments, from + (to - from) * ease(t), beside);
            return { anchor, dx: point.x - anchor.x, dy: point.y - anchor.y };
        });
        const reach = Math.max(1, Math.round((frames * 620) / duration));
        const turn = Math.max(1, Math.round((frames * 170) / duration));
        const points = way.map((_, i) => {
            const t = i / frames;
            // The window narrows towards both ends, so it starts and stops exactly where it belongs.
            const wide = Math.min(reach, i, frames - i);
            const near = way.slice(i - wide, i + wide + 1);
            // A hairpin is run round, not snapped round.
            const tight = Math.min(turn, wide);
            const bend = way.slice(i - tight, i + tight + 1);
            const point = {
                x: bend.reduce((sum, step) => sum + step.anchor.x, 0) / bend.length + near.reduce((sum, step) => sum + step.dx, 0) / near.length,
                y: bend.reduce((sum, step) => sum + step.anchor.y, 0) / bend.length + near.reduce((sum, step) => sum + step.dy, 0) / near.length
            };
            const joined = start ? smoothStep(t / 0.24) : 1;
            let x = start ? start.x + (point.x - start.x) * joined : point.x;
            let y = start ? start.y + (point.y - start.y) * joined : point.y;
            if (!inside) return { x, y };
            // Through the Portal: it steps on into the light, and out of sight when it stands beyond.
            const deep = smoothStep((t - 0.93) / 0.07);
            x += (inside.x - x) * deep;
            y += (inside.y - y) * deep;
            return through ? { x, y, size: 1 - deep * 0.8, show: 1 - deep } : { x, y };
        });
        placeToken(runner, rect);
        runThrough(runner, legs, points, duration, !through);
        magic?.walk({ from, to, duration, ease, dust: gait !== 'walk', max: count > 6 ? 12 : 22 });
    };
    /** Climbs a party up the Starward Way, out of the Portal's light or from where it was last seen. */
    const climbOn = ({ token }, leg, legs) => {
        const side = leg.solo ? 0 : leg.side || 0;
        const { duration, from, to } = leg;
        const frames = Math.min(260, Math.max(RACE_FRAMES, Math.round(duration / 60)));
        const rect = frame.getBoundingClientRect();
        const lane = (Number(token.dataset.beyondLane) || 0) * laneSpread;
        // From where it took its bow, over the Portal's light.
        const perch = leg.perch || beyondPoint(100);
        const points = Array.from({ length: frames + 1 }, (_, i) => {
            const t = i / frames;
            const point = constrainMapPoint(beyondPoint(from + (to - from) * shareAt(leg, t), (from > 100 ? lane : lane * t) * (side ? smoothStep((t - 0.88) / 0.12) : 1) + side * 0.46 * laneSpread * smoothStep(t / 0.2) * (1 - smoothStep((t - 0.88) / 0.12))));
            if (from > 100) return { x: point.x, y: point.y };
            const out = smoothStep(t / 0.2);
            return { x: perch.x + (point.x - perch.x) * out, y: perch.y + (point.y - perch.y) * out };
        });
        placeToken(token, rect);
        runThrough(token, legs, points, duration, true);
    };
    /** Bursts a party out of the Portal's light: up past its place, turning, then down onto it. */
    const riseOut = ({ token }, { x, y, to, duration }) => {
        const rect = frame.getBoundingClientRect();
        const spot = (at) => mapTransform(constrainMapPoint(at), rect);
        const high = { x: to.x, y: to.y - 110 };
        token.style.transform = spot(to);
        moveAlong([token.animate([
            { transform: `${mapTransform({ x, y }, rect)} rotate(0deg) scale(0.1)`, opacity: 0, easing: 'ease-out' },
            { transform: `${mapTransform({ x: x + (to.x - x) * 0.2, y: y - 60 }, rect)} rotate(90deg) scale(0.5)`, opacity: 1, offset: 0.12, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
            { transform: `${spot(high)} rotate(720deg) scale(1.35)`, opacity: 1, offset: 0.62, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' },
            { transform: `${spot({ x: to.x, y: to.y + 12 })} rotate(720deg) scale(0.96)`, opacity: 1, offset: 0.86, easing: 'ease-out' },
            { transform: `${spot(to)} rotate(720deg) scale(1)`, opacity: 1 }
        ], { duration, fill: 'backwards' })]);
    };
    /** Stands a party where it was when the class last looked. */
    const standAt = ({ token, runner }, reach) => {
        const rect = frame.getBoundingClientRect();
        if (reach > 100) token.style.transform = mapTransform(constrainMapPoint(beyondPoint(reach, (Number(token.dataset.beyondLane) || 0) * laneSpread)), rect);
        else runner.style.transform = mapTransform(getLanePoint(routeSegments, reach, tokenState(runner).lane).point, rect);
    };
    /** A party beyond the Portal runs the road too: this stands in for it there. */
    const standIn = (token) => {
        const runner = token.cloneNode(true);
        ['data-beyond', 'data-beyond-lane', 'data-map-token', 'aria-label', 'aria-haspopup', 'aria-expanded'].forEach((name) => runner.removeAttribute(name));
        runner.classList.remove('is-beyond', 'is-crowned', 'is-celestial', 'is-inside');
        runner.querySelectorAll('.tq-token__rays, .tq-token__motes, .tq-token__inside').forEach((el) => el.remove());
        runner.setAttribute('aria-hidden', 'true');
        runner.tabIndex = -1;
        runner.dataset.progress = '100';
        root.querySelector('.tq-class-token-layer')?.appendChild(runner);
        placeToken(runner, frame.getBoundingClientRect());
        return runner;
    };
    /** Shows a race (raceMemory.mjs says what moved). Resolves with how it ended: 'whole', 'skipped', 'seen' or 'left'. */
    const playShow = async (news, endView = homeView()) => {
        const story = raceStory(news);
        const plan = planJourney(news.entries, { kind: news.kind, hero: story.hero, endView, style: story.style, own: story.own });
        if (plan.startView !== view) await setView(plan.startView, { rise: false });
        if (destroyed) return 'left';
        const ahead = leaderProgress();
        root.classList.add('is-underway', 'is-race-ahead');
        syncLeader();
        root.dataset.mapReady = 'true';
        positionTokens();
        const onRoad = new Set(plan.runs.map((run) => run.key));
        const climbing = new Set(plan.climbs.map((leg) => leg.key));
        const parties = news.entries.map((entry) => ({ ...entry, runner: entry.up && onRoad.has(entry.key) ? standIn(entry.token) : entry.token }));
        // Whoever is about to move stays out of sight until the show has put it where it starts.
        parties.forEach(({ key, token, runner }) => {
            if (onRoad.has(key)) runner.classList.add('is-waiting');
            if (climbing.has(key)) token.classList.add('is-waiting');
        });
        updateExploration(plan.knownBefore);
        const clear = () => parties.forEach(({ token, runner }) => {
            token.classList.remove('is-waiting');
            if (runner !== token) runner.remove();
        });
        let conductor = null;
        try {
            conductor = await import('./questWorld/journeyShow.js');
        } catch (error) {
            console.warn('The race could not load; the parties simply stand where they are.', error);
        }
        const crown = () => { root.classList.remove('is-race-ahead'); syncLeader(); };
        if (destroyed || !conductor || root.dataset.scroll === 'rolled') {
            clear();
            crown();
            if (!destroyed) standStill();
            return conductor ? 'left' : 'seen';
        }
        scene?.easePainter(true);
        const playing = conductor.playJourneyShow({
            root,
            frame,
            tier: root.dataset.fx === 'lite' ? 'lite' : 'full',
            magic,
            scene,
            plan,
            parties,
            ...story,
            stand: standAt,
            enter: enterRace,
            race: (party, run, legs) => raceOn(party, run, legs, plan.runs.length),
            climb: climbOn,
            rise: riseOut,
            crown,
            show: (next, { cut = false } = {}) => { setView(next, { animate: !cut, rise: false, during: true }); },
            foresee: () => { if (view === 'land' && !vistaAnimations.length) root.classList.add('is-vista-ready'); },
            wake: (progress) => { if (progress > lastExplored) updateExploration(progress); },
            veil: () => updateExploration(0),
            greet: (gate) => celebrateWaypoint(gate),
            land: (how) => {
                if (how === 'whole') return;
                [...activeAnimations].forEach((animation) => animation.cancel());
                positionTokens();
                updateExploration(ahead);
                if (how === 'skipped') setView(plan.endView, { rise: false, during: true });
            },
            slow: goLighter
        });
        show = playing;
        mapMemory.showing = { league: leagueKey, viewer: viewer?.id || '', finished: playing.finished };
        const how = await playing.finished;
        if (!vistaAnimations.length) root.classList.remove('is-vista-ready');
        scene?.easePainter(false);
        if (show === playing) show = null;
        mapMemory.showing = null;
        return how;
    };
    /** The view this class belongs in: the sky when it stands beyond the Portal. */
    const homeView = () => (mineToken && mineToken.dataset.beyond !== undefined ? 'sky' : 'land');
    /** Nothing new to show: everyone stands in place, the road lit as far as it is known. */
    const standStill = () => {
        positionTokens();
        root.dataset.mapReady = 'true';
        root.classList.add('is-underway');
        updateExploration(leaderProgress());
    };

    const playJourney = ({ fromStart = false } = {}) => {
        const rect = frame.getBoundingClientRect();
        const reduced = reducedMotionQuery.matches;
        positionTokens();
        root.dataset.mapReady = 'true';
        root.classList.add('is-underway');
        if (!rect.width || reduced) {
            updateExploration(leaderProgress());
            return;
        }

        // Stagger from the back of the pack so the leader arrives last, to applause.
        const ordered = landTokens.sort((a, b) => tokenState(a).progress - tokenState(b).progress);
        let delayIndex = 0;
        ordered.forEach((token) => {
            const current = tokenState(token);
            const before = fromStart ? null : previous.get(current.key);
            const from = before ? before.progress : 0;
            const moved = Math.abs(current.progress - from) > 0.05 || !before;
            if (!moved) return;
            travel(token, {
                from,
                to: current.progress,
                fromLane: before ? before.lane : 0,
                toLane: current.lane,
                delay: (before ? 120 : 220) + delayIndex * (before ? 90 : 140),
                fadeIn: !before,
                gain: before ? current.stars - before.stars : 0
            });
            delayIndex += 1;
        });

        const previousLeader = fromStart || !continuing
            ? 0
            : Math.max(0, ...[...previous.values()].map((value) => value.progress));
        updateExploration(previousLeader);
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!destroyed) updateExploration(leaderProgress(), { animate: true });
        }));
    };

    // --- The Crystal Sky: the view above the map, for parties past their goal ---
    // Both ways lead through the Portal (questWorld/vistaFlight.js): into its light, and out on
    // the other side. The parties up there climb the Starward Way.
    const hasSky = skyTokens.length > 0 && Boolean(skyRealm);
    let view = 'land';
    let vistaAnimations = [];

    const chimeVista = (name) => import('../audio.js').then(({ ensureAudioReady, playPortalSfx }) => ensureAudioReady().then(() => playPortalSfx(name))).catch(quietly('worldMap vista chime'));
    /** Sparks climb the lit Way while the sky shows (only with full effects). */
    let wayLights = [];
    const lightWay = (on) => {
        wayLights.forEach((animation) => animation.cancel());
        wayLights = [];
        skyRealm?.querySelectorAll('.tqs-spark').forEach((spark) => spark.remove());
        if (!on || root.dataset.fx !== 'full' || root.dataset.calm === '1' || reducedMotionQuery.matches || root.classList.contains('is-race-ahead')) return;
        const furthest = Math.max(100, ...skyTokens.map((token) => Math.min(BEYOND_MAX, Number(token.dataset.beyond) || 0)));
        wayLights = runWayLights(skyRealm?.querySelector('.tqs-way-slot'), { from: 100, to: furthest, points: beyondPoint });
    };

    /** The parties in the sky climb to where they stand (from the Portal, or from where they were). */
    const riseSky = ({ fromStart = false } = {}) => {
        const rect = frame.getBoundingClientRect();
        if (!rect.width || !rect.height || reducedMotionQuery.matches) return;
        const ordered = [...skyTokens].sort((a, b) => (Number(a.dataset.beyond) || 0) - (Number(b.dataset.beyond) || 0));
        let index = 0;
        ordered.forEach((token) => {
            const to = Number(token.dataset.beyond) || 0;
            const lane = (Number(token.dataset.beyondLane) || 0) * laneSpread;
            const before = fromStart ? null : previous.get(token.dataset.tokenKey);
            const from = Math.min(to, before && before.reach >= 100 ? before.reach : 100);
            if (!fromStart && before && Math.abs(to - from) < 0.05) return;
            const steps = Math.max(8, Math.ceil(Math.abs(to - from) / 2));
            const frames = [];
            const rising = !before || before.reach < 101;
            if (rising) {
                // Up out of the Portal's light, under the clouds.
                const foot = beyondPoint(100);
                frames.push({ transform: mapTransform({ x: foot.x, y: foot.y + 70 }, rect), opacity: 0, offset: 0 });
            }
            for (let step = 0; step <= steps; step++) {
                const ratio = step / steps;
                const point = beyondPoint(from + (to - from) * ratio, lane * ratio);
                frames.push({
                    transform: mapTransform(constrainMapPoint({ x: point.x, y: point.y }), rect),
                    opacity: 1,
                    offset: rising ? 0.12 + 0.88 * ratio : ratio
                });
            }
            const duration = Math.min(3400, 1000 + Math.abs(to - from) * 34);
            const delay = 180 + index * 170;
            index += 1;
            const animation = token.animate(frames, { duration, delay, easing: 'cubic-bezier(0.37, 0.08, 0.22, 1)', fill: 'backwards' });
            activeAnimations.add(animation);
            later(() => token.classList.add('is-travelling'), delay);
            const settle = () => {
                activeAnimations.delete(animation);
                token.classList.remove('is-travelling');
            };
            animation.addEventListener('finish', () => {
                settle();
                if (destroyed) return;
                token.classList.add('is-arrived');
                later(() => token.classList.remove('is-arrived'), 1100);
                if (openToken === token) positionPopover();
                if (before) showGain(token, (Number(token.dataset.stars) || 0) - before.stars);
            }, { once: true });
            animation.addEventListener('cancel', settle, { once: true });
            if (offscreen || pageHidden) animation.pause();
        });
    };

    const writeView = (next) => {
        view = next;
        mapMemory.view = next;
        root.dataset.view = next;
        skyRealm?.setAttribute('aria-hidden', String(next !== 'sky'));
        skyRealm?.toggleAttribute('inert', next !== 'sky');
        stage?.toggleAttribute('inert', next === 'sky');
        lightWay(next === 'sky');
    };

    /** Moves between the map and the Crystal Sky. Resolves when the camera has arrived. */
    const setView = (next, { animate = true, rise = true, during = false } = {}) => {
        const target = next === 'sky' && hasSky ? 'sky' : 'land';
        if (target === view && !vistaAnimations.length) return Promise.resolve(false);
        const wasMoving = vistaAnimations.length > 0;
        if (!during) show?.stop('seen');
        closePopover();
        hideTip({ now: true });
        if (scene?.camera && scene.camera.state.zoom > 1.001) scene.camera.home('drag');
        vistaAnimations.forEach((animation) => animation.cancel());
        vistaAnimations = [];
        // Called back before the light had covered the view: it is still standing there.
        if (wasMoving && target === view) {
            root.classList.remove('is-vista-moving', 'is-vista-ready');
            delete root.dataset.vista;
            return Promise.resolve(true);
        }
        const motion = animate && !reducedMotionQuery.matches && root.dataset.scroll === 'open' && !offscreen && !pageHidden;
        if (!motion) {
            root.classList.remove('is-vista-moving', 'is-vista-ready');
            writeView(target);
            if (target === 'sky' && rise && root.dataset.scroll === 'open') riseSky();
            return Promise.resolve(true);
        }
        const held = root.contains(document.activeElement) && document.activeElement.matches('[data-sky-go]');
        // The view it leads to is drawn unseen meanwhile, so the change itself costs nothing.
        root.classList.add('is-vista-moving', 'is-vista-ready');
        const flight = flyVista({
            root,
            stage,
            sky: skyRealm,
            up: target === 'sky',
            lite: root.dataset.fx === 'lite',
            dress: (layer) => scene?.dress(layer),
            vortexSrc: PORTAL_SWIRL.open,
            turn: () => {
                root.classList.remove('is-vista-ready');
                if (!destroyed) writeView(target);
            }
        });
        vistaAnimations = flight.animations;
        if (!during) chimeVista(target === 'sky' ? 'open' : 'step');
        return flight.finished.then((done) => {
            if (vistaAnimations !== flight.animations) return false;
            vistaAnimations = [];
            root.classList.remove('is-vista-moving');
            delete root.dataset.vista;
            // Someone on the keyboard keeps their place: the way back takes over from the way there.
            if (held && done && !destroyed) root.querySelector(`[data-sky-go="${target === 'sky' ? 'down' : 'up'}"]`)?.focus({ preventScroll: true });
            return done && !destroyed;
        });
    };

    // Where the map opens: in the sky when the class in session is up there, else on the land.
    // A live update keeps the view the teacher chose, unless this class has just risen past its goal.
    const mineInSky = Boolean(mineToken && mineToken.dataset.beyond !== undefined);
    const mineWasInSky = Boolean(mineToken && (previous.get(mineToken.dataset.tokenKey)?.reach || 0) >= 101);
    const remembered = continuing && mapMemory.view === 'sky' && hasSky ? 'sky' : 'land';
    // A race waiting to be shown decides where the map opens (usually on the road).
    const waiting = raceToShow();
    const waitingView = waiting && planJourney(waiting.entries, { kind: waiting.kind, hero: raceStory(waiting).hero, endView: mineInSky ? 'sky' : 'land' }).startView;
    root.classList.toggle('is-race-ahead', Boolean(waiting));
    syncLeader();
    const opening = !hasSky ? 'land' : continuing ? remembered : waitingView || (mineInSky ? 'sky' : 'land');
    let viewAfterStart = null;
    if (hasSky && continuing && !mineChanged && mineInSky && !mineWasInSky) viewAfterStart = 'sky';
    if (hasSky && continuing && mineChanged) viewAfterStart = mineInSky ? 'sky' : 'land';
    if (viewAfterStart === opening) viewAfterStart = null;
    writeView(opening);

    const applyFx = (fx) => {
        if (root.dataset.fx === fx) return;
        root.dataset.fx = fx;
        syncTilt();
        scene?.setTier(sceneTier());
        magic?.setTier();
        // In a race the parties stand where the race has them.
        if (!show) positionTokens();
    };

    /** One step down: full to lite, then lite to calm. The race asks for it too, while it runs. */
    const goLighter = () => {
        if (destroyed || readStoredFxPreference()) return;
        if (root.dataset.fx !== 'lite') {
            autoFx.lite = true;
            rememberSlowToday();
            applyFx('lite');
        } else {
            autoFx.calm = true;
            root.dataset.calm = '1';
        }
    };

    // Watch the frame rate once the parties have settled. Only a machine that
    // stays slow over two samples steps down: full to lite (no parallax, tilt or
    // lantern), then lite to calm (the small creatures rest; the world, the
    // windmills, the waterfall and the Portal still move). A battery saver that
    // holds the screen at 30 frames a second is smooth enough and never counts.
    let slowSamples = 0;
    const probeFrameRate = () => {
        if (destroyed || reducedMotionQuery.matches || root.dataset.calm === '1') return;
        if (readStoredFxPreference()) return; // a tier forced for this tab (the preview page)
        let frames = 0;
        let total = 0;
        let last = performance.now();
        const tick = (now) => {
            if (destroyed) return;
            // A single long pause (a save, a tab switch) is not the map being slow.
            total += Math.min(now - last, 120);
            last = now;
            frames += 1;
            if (frames < 90) { requestAnimationFrame(tick); return; }
            if (offscreen || pageHidden) { later(probeFrameRate, 3000); return; }
            const fps = 1000 / (total / frames);
            if (fps >= 22) { slowSamples = 0; return; }
            slowSamples += 1;
            if (slowSamples < 2) { later(probeFrameRate, 1200); return; }
            slowSamples = 0;
            const calm = root.dataset.fx === 'lite';
            goLighter();
            if (!calm) later(probeFrameRate, 2500);
        };
        requestAnimationFrame(tick);
    };

    const startJourney = () => {
        if (journeyPlayed || destroyed) return;
        journeyPlayed = true;
        positionStaticElements();
        updateWaypointStates();
        const news = raceToShow();
        if (news) {
            updateMotionState();
            playShow(news).then((how) => {
                // Cut short by leaving the map: the race waits for the next look.
                if (how !== 'left') markSeen();
                if (!destroyed) later(probeFrameRate, 1200);
            });
            return;
        }
        // Someone is looking on: a live update walks the parties on from where they were drawn.
        if (continuing && mapMemory.caughtUp) {
            playJourney();
            if (view === 'sky') riseSky();
        } else standStill();
        root.classList.remove('is-race-ahead');
        syncLeader();
        markSeen();
        if (viewAfterStart) later(() => { if (!destroyed) setView(viewAfterStart); }, 450);
        updateMotionState();
        if (!continuing) later(probeFrameRate, 2600);
    };

    const updateMotionState = () => {
        const reduced = reducedMotionQuery.matches;
        const suspended = reduced || offscreen || pageHidden;
        root.classList.toggle('is-motion-paused', suspended);
        root.classList.toggle('is-reduced-motion', reduced);
        scene?.setPaused(suspended);
        magic?.setPaused(suspended);
        activeAnimations.forEach((animation) => {
            if (suspended) animation.pause();
            else animation.play();
        });
    };

    // --- Party card (one shared popover) -------------------------------------
    let openToken = null;
    let pinned = false;
    let restoringFocus = false;
    let showTimer = 0;
    let hideTimer = 0;
    let collapseTimer = 0;

    const positionPopover = () => {
        if (!openToken || !popover || popover.hidden) return;
        if (popover.dataset.mode === 'book') {
            placeBook(popover, root, openToken);
            return;
        }
        const rootRect = root.getBoundingClientRect();
        const disc = (openToken.querySelector('.tq-token__disc') || openToken).getBoundingClientRect();
        const width = popover.offsetWidth;
        const height = popover.offsetHeight;
        const centerX = disc.left + disc.width / 2 - rootRect.left;
        const gapPx = 14;
        let placement = 'top';
        let top = disc.top - rootRect.top - height - gapPx;
        if (disc.top - height - gapPx < 8) {
            placement = 'bottom';
            top = disc.bottom - rootRect.top + gapPx;
        }
        const left = Math.min(Math.max(6, centerX - width / 2), Math.max(6, rootRect.width - width - 6));
        popover.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
        popover.style.setProperty('--arrow-x', `${Math.round(Math.min(width - 22, Math.max(22, centerX - left)))}px`);
        popover.dataset.placement = placement;
    };

    const closePopover = ({ restoreFocus = false } = {}) => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (!openToken || !popover) return;
        const token = openToken;
        token.classList.remove('is-selected');
        token.setAttribute('aria-expanded', 'false');
        openToken = null;
        pinned = false;
        mapMemory.pinnedKey = null;
        const wasBook = popover.dataset.mode === 'book';
        popover.dataset.state = wasBook && !reducedMotionQuery.matches ? 'closing' : 'closed';
        popover.dataset.pinned = 'false';
        root.classList.remove('is-book-open');
        magic?.focusParty(null);
        scene?.release();
        // Its own timer: a later hover-out must not cancel the card actually going away.
        clearTimeout(collapseTimer);
        collapseTimer = later(() => {
            if (!openToken) popover.hidden = true;
        }, wasBook ? 320 : 180);
        if (restoreFocus) {
            restoringFocus = true;
            token.focus({ preventScroll: true });
            restoringFocus = false;
        }
    };

    /** Where a party stands, in world units, for the picture in its book. */
    const standingAt = (token) => insidePoint(token) || getLanePoint(routeSegments, Number(token.dataset.progress) || 0, 0).point;

    /**
     * Hover shows a party's travel tag; a press (`pin`) opens its pop-up book over the map.
     * `turn` = -1 | 1 when the page turns to a neighbour; `instant` puts a book back after a live update.
     */
    const openPopover = (token, { pin = false, turn = 0, instant = false } = {}) => {
        if (!popover || !popoverBody) return;
        if (typeof hideTip === 'function') hideTip({ now: true });
        clearTimeout(hideTimer);
        clearTimeout(showTimer);
        clearTimeout(collapseTimer);
        pinned = pin || pinned;
        const mode = pinned ? 'book' : 'tag';
        if (openToken !== token || popover.dataset.mode !== mode) {
            const template = root.querySelector(`template[data-${pinned ? 'card' : 'tag'}-for="${CSS.escape(token.dataset.tokenKey)}"]`);
            if (!template) return;
            openToken?.classList.remove('is-selected');
            openToken?.setAttribute('aria-expanded', 'false');
            popover.dataset.state = 'closed';
            popover.dataset.mode = mode;
            popover.toggleAttribute('data-instant', instant);
            if (turn) popover.dataset.turn = String(turn);
            else delete popover.dataset.turn;
            const leaving = turn ? popoverBody.querySelector('[data-party-book]') : null;
            popoverBody.replaceChildren(template.content.cloneNode(true));
            if (leaving) leafAway(popoverBody, leaving);
            openToken = token;
            if (pinned && token.dataset.beyond === undefined) paintBookPlace(popover, root, standingAt(token));
        }
        popover.setAttribute('aria-label', pinned ? `${token.dataset.name}: quest party` : 'Quest party');
        popover.dataset.pinned = pinned ? 'true' : 'false';
        if (pinned) mapMemory.pinnedKey = token.dataset.tokenKey;
        root.classList.toggle('is-book-open', pinned);
        token.classList.add('is-selected');
        token.setAttribute('aria-expanded', 'true');
        magic?.focusParty(token.dataset.tokenKey);
        popover.hidden = false;
        positionPopover();
        if (instant || turn) {
            popover.dataset.state = 'open';
            return;
        }
        const show = () => requestAnimationFrame(() => {
            if (openToken === token) popover.dataset.state = 'open';
        });
        if (pinned) bookPicturesReady(popover).then(show);
        else show();
    };

    /** Turns the book to the next (1) or previous (-1) party, in the order of the race. */
    const turnBook = (step) => {
        if (!openToken || !pinned) return;
        const keys = [...root.querySelectorAll('template[data-card-for]')].map((el) => el.dataset.cardFor);
        const key = keys[(keys.indexOf(openToken.dataset.tokenKey) + step + keys.length) % keys.length];
        const token = tokens.find((candidate) => candidate.dataset.tokenKey === key);
        if (!token || token === openToken) return;
        openPopover(token, { pin: true, turn: step });
        popover.querySelector(`[data-book-turn="${step}"]`)?.focus({ preventScroll: true });
    };

    const scheduleClose = () => {
        if (pinned || !openToken) return;
        clearTimeout(hideTimer);
        hideTimer = later(() => { if (!pinned) closePopover(); }, 170);
    };

    tokens.forEach((token) => {
        on(token, 'pointerenter', (event) => {
            if (event.pointerType !== 'mouse' || pinned) return;
            clearTimeout(hideTimer);
            clearTimeout(showTimer);
            showTimer = later(() => openPopover(token), openToken ? 0 : 70);
        });
        on(token, 'pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            clearTimeout(showTimer);
            scheduleClose();
        });
        on(token, 'click', (event) => {
            event.stopPropagation();
            if (openToken === token && pinned) {
                closePopover();
                return;
            }
            openPopover(token, { pin: true });
            // Keyboard activation (Enter/Space) moves focus into the card so its button is reachable.
            if (event.detail === 0) requestAnimationFrame(() => popover?.querySelector('[data-book-turn="1"], [data-book-close]')?.focus({ preventScroll: true }));
        });
        on(token, 'focus', () => {
            if (!restoringFocus && token.matches(':focus-visible') && !pinned) openPopover(token);
        });
        on(token, 'blur', (event) => {
            if (popover?.contains(event.relatedTarget)) return;
            scheduleClose();
        });
    });

    if (popover) {
        on(popover, 'pointerenter', () => clearTimeout(hideTimer));
        on(popover, 'pointerleave', () => scheduleClose());
        on(popover, 'focusout', (event) => {
            if (popover.contains(event.relatedTarget) || tokens.includes(event.relatedTarget)) return;
            scheduleClose();
        });
        on(popover, 'keydown', (event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!step || popover.dataset.mode !== 'book') return;
            event.preventDefault();
            event.stopPropagation();
            turnBook(step);
        });
        on(popover, 'click', (event) => {
            if (event.target.closest('[data-book-close]')) {
                closePopover({ restoreFocus: event.detail === 0 });
                return;
            }
            const turn = event.target.closest('[data-book-turn]');
            if (turn) {
                turnBook(Number(turn.dataset.bookTurn));
                return;
            }
            const guardian = event.target.closest('[data-face-guardian]');
            if (guardian) {
                const classId = guardian.dataset.faceGuardian;
                closePopover();
                import('./portalGuardian.js').then(({ openPortalGuardian }) => openPortalGuardian(classId)).catch(quietly('features/worldMap.js'));
                return;
            }
            // The page of seals itself is opened by the board (ui/tabs/leaderboard.js), like a stone on the road.
            if (event.target.closest('[data-class-seals]')) { closePopover(); return; }
            const story = event.target.closest('[data-portal-story]');
            if (story) {
                const classData = insideClasses.get(story.dataset.portalStory);
                closePopover();
                if (classData) import('./portalMoments.js').then(({ openCrossingStory }) => openCrossingStory(classData)).catch(quietly('features/worldMap.js'));
                return;
            }
        });
        // The Party Book button opens it at your class, or at the party in front.
        on(root, 'click', (event) => {
            if (!event.target.closest('[data-open-book]')) return;
            const token = tokens.find((el) => el.classList.contains('is-mine')) || tokens.find((el) => el.classList.contains('is-leader')) || tokens[0];
            if (!token) return;
            openPopover(token, { pin: true });
            if (event.detail === 0) requestAnimationFrame(() => popover.querySelector('[data-book-turn="1"], [data-book-close]')?.focus({ preventScroll: true }));
        });
    }

    on(root, 'keydown', (event) => {
        if (event.key === 'Escape' && openToken) {
            event.stopPropagation();
            closePopover({ restoreFocus: true });
        }
    });
    on(document, 'pointerdown', (event) => {
        if (!openToken) return;
        if (popover?.contains(event.target) || event.target.closest?.('[data-map-token]')) return;
        closePopover();
    }, { capture: true });

    // --- Places: the realms' landmarks and the Portal answer a hover or a click ---
    const placeEls = [...root.querySelectorAll('[data-place]')];
    const tip = root.querySelector('[data-map-tip]');
    const tipBody = root.querySelector('[data-map-tip-body]');
    const sparks = root.querySelector('[data-map-sparks]');
    let tipFor = null;
    let tipShowTimer = 0;
    let tipHideTimer = 0;

    let hoveredPlace = null;
    let roadActive = false;
    const placeGeometry = (id) => {
        if (id === 'portal') return { x: PORTAL.x, y: PORTAL.y, rx: 70, ry: 70 };
        return REALM_PLACES.find((place) => place.id === id) || null;
    };

    const positionTip = () => {
        if (!tipFor || !tip || tip.hidden) return;
        const rootRect = root.getBoundingClientRect();
        const target = tipFor.getBoundingClientRect();
        const width = tip.offsetWidth;
        const height = tip.offsetHeight;
        const centerX = target.left + target.width / 2 - rootRect.left;
        // Over the place's upper part (big places) or just above it (small ones).
        const anchorTop = target.top - rootRect.top + Math.min(target.height * 0.22, 40);
        let top = anchorTop - height - 10;
        let placement = 'top';
        if (top < 6) {
            top = target.bottom - rootRect.top - Math.min(target.height * 0.22, 40) + 10;
            placement = 'bottom';
        }
        const left = Math.min(Math.max(6, centerX - width / 2), Math.max(6, rootRect.width - width - 6));
        tip.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
        tip.style.setProperty('--arrow-x', `${Math.round(Math.min(width - 20, Math.max(20, centerX - left)))}px`);
        tip.dataset.placement = placement;
    };

    const showTip = (el) => {
        if (!tip || !tipBody || peeking) return;
        clearTimeout(tipHideTimer);
        const id = el.dataset.place;
        const info = describePlace(id, partiesNow());
        magic?.focusPlace(placeGeometry(id));
        tipBody.innerHTML = placeTipHtml(info, { badge: ZONE_BADGE_BY_ID[id === 'portal' ? 'crystal' : id] });
        tip.dataset.place = id;
        tip.style.setProperty('--place-glow', PLACE_GLOW[id] || PLACE_GLOW.gold);
        placeEls.forEach((other) => other.classList.toggle('is-hovered', other === el));
        el.setAttribute('aria-describedby', 'tq-place-tip');
        tipFor = el;
        tip.hidden = false;
        positionTip();
        requestAnimationFrame(() => { if (tipFor === el) tip.dataset.state = 'open'; });
    };

    const hideTip = ({ now = false } = {}) => {
        clearTimeout(tipShowTimer);
        clearTimeout(tipHideTimer);
        const finish = () => {
            if (!tip) return;
            tipFor?.classList.remove('is-hovered');
            tipFor?.removeAttribute('aria-describedby');
            tipFor = null;
            magic?.focusPlace(null);
            tip.dataset.state = 'closed';
            later(() => { if (!tipFor) tip.hidden = true; }, 160);
        };
        if (now) finish();
        else tipHideTimer = later(finish, 140);
    };

    /** A burst of sparkles where the class touched the map. */
    const sparkAt = (clientX, clientY, glow, { big = false } = {}) => {
        if (!sparks || reducedMotionQuery.matches) return;
        const rect = root.getBoundingClientRect();
        const spark = document.createElement('span');
        spark.className = `tq-spark${big ? ' is-big' : ''}`;
        spark.style.left = `${(clientX - rect.left).toFixed(1)}px`;
        spark.style.top = `${(clientY - rect.top).toFixed(1)}px`;
        spark.style.setProperty('--spark', glow);
        spark.innerHTML = '<i></i><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b>';
        sparks.appendChild(spark);
        later(() => spark.remove(), 1000);
    };

    placeEls.forEach((el) => {
        on(el, 'pointerenter', (event) => {
            if (event.pointerType !== 'mouse') return;
            hoveredPlace = el;
            if (roadActive) return;
            clearTimeout(tipHideTimer);
            clearTimeout(tipShowTimer);
            tipShowTimer = later(() => showTip(el), tipFor ? 0 : 90);
        });
        on(el, 'pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            if (hoveredPlace === el) hoveredPlace = null;
            clearTimeout(tipShowTimer);
            hideTip();
        });
        on(el, 'focus', () => { if (el.matches(':focus-visible')) showTip(el); });
        on(el, 'blur', () => hideTip());
        on(el, 'pointerdown', (event) => {
            el.classList.remove('is-pressed');
            void el.offsetWidth;
            el.classList.add('is-pressed');
            later(() => el.classList.remove('is-pressed'), 420);
            sparkAt(event.clientX, event.clientY, PLACE_GLOW[el.dataset.place] || PLACE_GLOW.gold, { big: true });
        });
        on(el, 'click', () => hideTip({ now: true }));
    });

    // Anywhere else on the land, a touch leaves a little magic dust.
    on(frame, 'pointerdown', (event) => {
        if (root.dataset.fx === 'lite') return;
        if (event.target.closest('[data-place], [data-map-token], .tq-map-controls, .tq-route-finish, button, a')) return;
        sparkAt(event.clientX, event.clientY, '255, 236, 170');
    });

    // The road pin and a realm's card never show at once: the road wins while the pointer is on it.
    on(root, 'tq:road', (event) => {
        roadActive = Boolean(event.detail?.active);
        if (roadActive) hideTip({ now: true });
        else if (hoveredPlace && !openToken) showTip(hoveredPlace);
    });
    // Cards fade while the camera moves and come back where their party now stands.
    on(root, 'tq:camera', (event) => {
        if (event.detail?.phase !== 'settled') return;
        positionPopover();
        positionTip();
    });

    // The way up beside the Portal, and the way back down from the sky.
    // The way up shows itself only to a hand near the top of the map.
    const nearTop = (near) => { if (root.classList.contains('is-near-top') !== near) root.classList.toggle('is-near-top', near); };
    let nearTopTimer = 0;
    ['pointermove', 'pointerdown'].forEach((type) => on(root, type, (event) => {
        if (!hasSky || view === 'sky') return;
        clearTimeout(nearTopTimer);
        const box = root.getBoundingClientRect();
        nearTop(event.clientY - box.top < box.height * NEAR_TOP);
    }, { passive: true }));
    on(root, 'pointerleave', (event) => {
        clearTimeout(nearTopTimer);
        // A finger leaves at once: it gets the time to come back and press.
        if (event.pointerType === 'mouse') nearTop(false);
        else nearTopTimer = later(() => nearTop(false), 4000);
    });
    root.querySelectorAll('[data-sky-go]').forEach((button) => {
        // A hand on its way to the button is time enough to get the other view ready.
        on(button, 'pointerenter', () => root.classList.add('is-vista-ready'));
        on(button, 'pointerleave', () => {
            if (!vistaAnimations.length) root.classList.remove('is-vista-ready');
        });
        on(button, 'click', (event) => {
            event.stopPropagation();
            setView(button.dataset.skyGo === 'up' ? 'sky' : 'land');
        });
    });
    on(root, 'keydown', (event) => {
        if (!hasSky || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        if (event.key === 'PageUp' && view !== 'sky') { event.preventDefault(); setView('sky'); }
        else if (event.key === 'PageDown' && view !== 'land') { event.preventDefault(); setView('land'); }
    });

    if (replayButton) {
        on(replayButton, 'click', () => {
            closePopover();
            show?.stop();
            [...activeAnimations].forEach((animation) => animation.cancel());
            replayButton.classList.remove('is-spinning');
            void replayButton.offsetWidth;
            replayButton.classList.add('is-spinning');
            if (reducedMotionQuery.matches) return;
            positionTokens();
            // The whole race from the start of the road, ending in the view it was called from.
            if (leaderProgress() > 0) playShow(whatHappened(standings, null), view);
        });
    }

    /** Everything on the map in its place for the size the map has now. */
    function fitToFrame() {
        magic?.refresh();
        const size = `${frame.clientWidth}x${frame.clientHeight}`;
        if (sizeSeen && size !== sizeSeen) show?.stop('seen');
        sizeSeen = size;
        if (scene?.camera && scene.camera.state.zoom > 1.001) scene.camera.home('drag');
        positionStaticElements();
        positionTokens();
        updateExploration(leaderProgress());
        positionPopover();
    }

    // The whole screen for the map, and back (Esc or F).
    const fillButton = root.querySelector('[data-map-fill]');
    const nameFill = () => {
        if (!fillButton) return;
        const full = isMapFull();
        const words = full ? 'Back to normal size' : 'Fill the screen';
        fillButton.setAttribute('aria-pressed', String(full));
        fillButton.setAttribute('aria-label', words);
        fillButton.dataset.hint = words;
    };
    const fill = (next) => {
        // Never while a race runs or the scroll is moving: a new size would end it.
        if (show || isMapFlying() || !root.classList.contains('is-settled')) return;
        closePopover();
        hideTip({ now: true });
        setMapFull(next, { root, fit: fitToFrame, lite: root.dataset.fx === 'lite', calm: reducedMotionQuery.matches }).then(() => {
            if (destroyed) return;
            nameFill();
            fitToFrame();
        });
    };
    nameFill();
    if (fillButton) on(fillButton, 'click', (event) => { event.stopPropagation(); fill(!isMapFull()); });
    on(document, 'fullscreenchange', nameFill);
    on(document, 'gcq:map-screen-left', () => { if (!offscreen) fill(false); });
    on(document, 'keydown', (event) => {
        if (offscreen || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        const key = event.key.toLowerCase();
        if (key !== 'f' && !(key === 'escape' && isMapFull())) return;
        // A window or a party's book over the map comes first.
        if (openToken || document.querySelector('.fixed.inset-0:not(.hidden)[id$="modal"]')) return;
        event.preventDefault();
        fill(key === 'f' ? !isMapFull() : false);
    });

    on(document, 'visibilitychange', () => {
        pageHidden = document.hidden;
        updateMotionState();
    });
    on(reducedMotionQuery, 'change', () => {
        syncTilt();
        scene?.setTier(sceneTier());
        positionTokens();
        updateMotionState();
    });

    // Art first, then the parties set off — never over a blank map.
    const markArtReady = () => root.classList.add('is-art-ready');
    const worldAlreadyReady = Boolean(root.querySelector('.tq-world.is-ready'));
    if (worldAlreadyReady) markArtReady();
    else root.classList.remove('is-art-ready');
    const artReady = worldAlreadyReady
        ? Promise.resolve()
        : Promise.race([
            scenePromise.then((mounted) => mounted?.ready).then(() => paper?.ready?.()).catch(() => {}),
            // The first visit on a device paints the world (a second or two on a slow
            // machine); after that it comes from the device cache at once.
            new Promise((done) => later(done, 6000))
        ]).then(() => { markArtReady(); });
    // A race needs the whole graphics card and a band that is already in its seats: on a device's
    // first visit the scroll stays sealed a little longer, until the last piece is painted.
    const stageReady = !waiting ? artReady : artReady.then(() => Promise.race([
        Promise.all([
            scenePromise.then((mounted) => mounted?.whenDressed()).then(async () => {
                // The Crystal Sky is drawn once, unseen, behind the sealed scroll: its first drawing is the slow one.
                if (!hasSky || view !== 'land') return;
                root.classList.add('is-vista-ready');
                await new Promise((done) => later(done, 500));
                if (!vistaAnimations.length) root.classList.remove('is-vista-ready');
            }),
            import('./questWorld/journeyShow.js').then(({ warmJourneyShow }) => warmJourneyShow())
        ]).catch(() => {}),
        new Promise((done) => later(done, 8000))
    ]));

    /**
     * The page glides down just far enough to show the whole scroll as it opens
     * (or its top, when the map is taller than the view).
     */
    const centreScrollInView = () => {
        const scroller = root.closest('main');
        if (!scroller || scroller.scrollHeight <= scroller.clientHeight) return;
        const view = scroller.getBoundingClientRect();
        const rect = root.getBoundingClientRect();
        if (!rect.height || !view.height) return;
        // The finials stand a little proud of the map at both ends.
        const margin = 18;
        const fromTop = rect.top - view.top;
        // The map itself in sight is enough: the board above it is never pushed out for a finial.
        const offset = rect.height + margin * 2 <= view.height
            ? Math.max(0, fromTop + rect.height - view.height)
            : fromTop - margin;
        const top = Math.min(scroller.scrollHeight - scroller.clientHeight, Math.max(0, scroller.scrollTop + offset));
        if (Math.abs(top - scroller.scrollTop) < 8) return;
        scroller.scrollTo({ top, behavior: reducedMotionQuery.matches ? 'auto' : 'smooth' });
    };

    const intersectionObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        offscreen = !entry?.isIntersecting;
        // The map has the window to itself only while it is on show.
        syncMapStage(!offscreen || Boolean(entry?.boundingClientRect.width));
        nameFill();
        // Leaving the tab rolls the map back up, so the next visit opens it again.
        if (offscreen && entry && !entry.boundingClientRect.width && !reducedMotionQuery.matches) {
            show?.stop();
            closePopover();
            setScrollPose('rolled');
            scrollMotion = Promise.resolve();
            revealPromise = null;
        }
        updateMotionState();
        // A scroll about to open is brought to the middle of the page first.
        if (!offscreen && !revealPromise && root.dataset.scroll !== 'open') centreScrollInView();
        // Not behind the tab's cloud: the scroll opens as the cloud parts, if the tab is still the one on show.
        if (!offscreen) stageReady.then(whenCloudOpens).then(() => (offscreen ? null : unrollScroll().then(startJourney)));
    }, { threshold: 0.08 });
    intersectionObserver.observe(root);

    let resizeFrame = 0;
    let sizeSeen = '';
    const resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            // In flight the map is tilted and scaled, so nothing can be measured; it was fitted before.
            if (!isMapFlying()) fitToFrame();
        });
    });
    resizeObserver.observe(frame);

    positionStaticElements();
    updateWaypointStates();
    positionTokens();
    updateExploration(continuing ? leaderProgress() : 0);
    syncLeader();
    if (continuing) root.dataset.mapReady = 'true';
    else delete root.dataset.mapReady;
    // The header switched to another class of this league: its party lights up where it stands.
    if (mineChanged && !reducedMotionQuery.matches) {
        requestAnimationFrame(() => {
            if (destroyed) return;
            mineToken.classList.add('is-beacon');
            later(() => mineToken.classList.remove('is-beacon'), 2600);
        });
    }

    // A live update redraws the parties; keep the card the teacher pinned open.
    if (pinnedKeyToRestore) {
        const token = tokens.find((candidate) => candidate.dataset.tokenKey === pinnedKeyToRestore);
        if (token) openPopover(token, { pin: true, instant: true });
    }

    const controller = {
        root,
        /** Shows the map ('land') or the Crystal Sky above it ('sky'). */
        showView(next, options) { return setView(next, options); },
        get view() { return view; },
        /** Scrolls the map into view and opens the party card for `classId`. */
        focusClass(classId) {
            const token = tokens.find((candidate) => candidate.dataset.classId === String(classId));
            if (!token) return false;
            root.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth', block: 'center' });
            token.classList.remove('is-beacon');
            void token.offsetWidth;
            token.classList.add('is-beacon');
            later(() => token.classList.remove('is-beacon'), 2600);
            const inSky = token.dataset.beyond !== undefined;
            const arrived = setView(inSky ? 'sky' : 'land', { rise: false });
            later(() => arrived.then(() => {
                if (destroyed) return;
                openPopover(token, { pin: true });
                token.focus({ preventScroll: true });
                if (inSky) return;
                const { progress, lane } = tokenState(token);
                const point = insidePoint(token) || getLanePoint(routeSegments, progress, lane).point;
                scene?.glideTo(point.x, point.y).then(() => {
                    if (!destroyed && openToken === token) positionPopover();
                });
            }), 520);
            return true;
        },
        /**
         * Rolls the map back up onto its rods and seals it (the header went to the
         * general view, or to another league). Resolves once it is sealed.
         */
        rollUp({ note = '' } = {}) {
            // Asked again while rolling up (the header moved on twice): the same motion carries on.
            if (rollingUp) {
                setIdleNote(root, note);
                return rollingUp;
            }
            syncMapStage(false);
            show?.stop();
            closePopover();
            hideTip({ now: true });
            magic?.focusParty(null);
            [...activeAnimations].forEach((animation) => animation.cancel());
            if (scene?.camera && scene.camera.state.zoom > 1.001) scene.camera.home('drag');
            setIdleNote(root, note);
            const rect = root.getBoundingClientRect();
            const inView = !document.hidden && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
            if (reducedMotionQuery.matches || !inView || root.dataset.scroll === 'rolled') {
                setScrollPose('rolled');
                return Promise.resolve(true);
            }
            root.classList.remove('is-blooming');
            root.classList.add('is-furling');
            root.classList.remove('is-settled', 'is-underway');
            // The colours draw back into the ink and the buttons fold away while the
            // rolls come in after them. The timer settles this should a takeover stop the frames.
            rollingUp = playScroll(closingAt, { total: CLOSING.total })
                .then((finished) => new Promise((resolve) => {
                    root.classList.remove('is-furling');
                    // A newer map took over while this one rolled up: leave the scroll to it.
                    if (destroyed || !finished) { rollingUp = null; resolve(false); return; }
                    setScrollPose('rolled');
                    // The rods knock together, the cord is tied and the seal stamped on.
                    root.classList.add('is-resealing');
                    setTimeout(() => {
                        root.classList.remove('is-resealing');
                        rollingUp = null;
                        resolve(true);
                    }, SCROLL_RESEAL_MS);
                }));
            return rollingUp;
        },
        destroy() {
            show?.stop();
            show = null;
            destroyed = true;
            magic?.destroy();
            magic = null;
            [...activeAnimations].forEach((animation) => animation.cancel());
            vistaAnimations.forEach((animation) => animation.cancel());
            vistaAnimations = [];
            root.classList.remove('is-vista-moving');
            delete root.dataset.vista;
            timers.forEach((id) => clearTimeout(id));
            timers.clear();
            cancelAnimationFrame(resizeFrame);
            cancelAnimationFrame(scrollFrame);
            settleScroll?.(false);
            listeners.abort();
            intersectionObserver.disconnect();
            resizeObserver.disconnect();
            scene?.release();
            scene?.setPaused(true);
            if (popover) {
                popover.hidden = true;
                popover.dataset.state = 'closed';
            }
            if (activeLivingMapController === controller) activeLivingMapController = null;
        }
    };
    activeLivingMapController = controller;
    return controller;
}
