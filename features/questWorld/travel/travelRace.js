/**
 * The race on the travelling map (when everything happens: journeyPlan.mjs; its music: audio.js). The camera flies the
 * road from milestone to milestone, stands at the starting line, runs with the pack, leans in for a duel, follows whoever
 * steps through the Portal into the Crystal Sky, and ends beside the hero and beside your own class.
 *
 * One clock tells it all: where a class is (`pose`), where the camera looks (`shots`) and how dark it is are worked out
 * from that clock each frame, so a slow moment never leaves the picture behind the music. The first press before the race
 * goes to the starting line, the next one ends it, with every class where it belongs. Loaded for the first race.
 */
import '../../../styles/quest_travel_race.css';
import { ensureAudioReady, playJourneyMusic, warmJourneyMusic } from '../../../audio.js';
import { escapeHtml } from '../../../utils/html.mjs';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_RIMS, TOKEN_ROSES } from '../../questArt/questCrests.mjs';
import { BEAT, journeyNotes, raceCalls, shareAt } from '../journeyPlan.mjs';
import { beyondPoint } from '../starwardWay.mjs';
import { PORTAL, pointAtProgress } from '../worldGeometry.mjs';
import { raceWords } from './travelMilestones.mjs';

const REALM_NAMES = { bronze: 'Bronze Meadows', silver: 'Silver Peaks', gold: 'Golden Citadel', crystal: 'Crystal Realm' };
/** Where the camera stands to show each milestone, and how close. */
const LOOK = { bronze: [300, 690, 1.9], silver: [655, 165, 2.1], gold: [1150, 420, 1.75], crystal: [1340, 610, 1.9], portal: [1396, 128, 2.3] };
const FOOT = beyondPoint(100);
const LINE = { x: 330, y: 715, zoom: 2.3 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const crestOf = (id) => (id === 'portal' ? PORTAL_SWIRL.open : REALM_CRESTS[id]);

/** Readied before the scroll opens: the crests are drawn and the band is tuned. Never waits long for sound. */
export const warmTravelRace = () => Promise.all([
    ...Object.keys(LOOK).map((id) => { const crest = new Image(); crest.src = crestOf(id); return crest.decode().catch(() => {}); }),
    Promise.race([
        ensureAudioReady().then((ready) => (ready ? warmJourneyMusic() : null)).catch(quietly('travelRace music')),
        new Promise((resolve) => { setTimeout(resolve, 2500); })
    ])
]);

const MEDALS = { first: ['1', '#ffe9a0', '#e6a128', '#a86a12'], second: ['2', '#f6faff', '#a9bdd8', '#6f86a6'], third: ['3', '#ffd3a2', '#cf7a3c', '#8f4a1c'] };
const medalSvg = (style, number) => {
    const [, light, middle, deep] = MEDALS[style] || [];
    if (!light) return '<svg class="tv-medal" viewBox="0 0 64 76" aria-hidden="true"><defs><radialGradient id="tvLamp" cx="50%" cy="60%"><stop offset="0" stop-color="#fffbe2"/><stop offset=".5" stop-color="#ffd56b"/><stop offset="1" stop-color="#f09a35"/></radialGradient></defs><path d="M23 13a9 9 0 0 1 18 0" fill="none" stroke="#a0622c" stroke-width="3.400"/><path d="M13 23q19-17 38 0z" fill="#c0703a"/><path d="M13 23q19-17 38 0h-6q-13-9-26 0z" fill="#e39a58"/><rect x="17" y="23" width="30" height="37" rx="6" fill="url(#tvLamp)"/><path d="M32 30c6 8 7 11 7 15a7 7 0 0 1-14 0c0-4 2-6 7-15z" fill="#fff7d2"/><path d="M32 39c3 4 3.500 5 3.500 7a3.500 3.500 0 0 1-7 0c0-2 1-3 3.500-7z" fill="#ff9a3c"/><rect x="13" y="59" width="38" height="8" rx="4" fill="#b5653a"/></svg>';
    return `<svg class="tv-medal" viewBox="0 0 64 76" aria-hidden="true"><defs><radialGradient id="tvM${style}" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="${light}"/><stop offset=".62" stop-color="${middle}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs><path d="M13 2h15l8 27H25z" fill="#6d4fd0"/><path d="M51 2H36l-8 27h11z" fill="#8a6df0"/><circle cx="32" cy="49" r="24" fill="${deep}"/><circle cx="32" cy="48" r="23" fill="url(#tvM${style})"/><circle cx="32" cy="48" r="17" fill="none" stroke="${light}" stroke-opacity=".7" stroke-width="1.600"/>${number ? `<text x="32" y="57.500" text-anchor="middle" font-size="26" font-weight="700" font-family="Fredoka, sans-serif" fill="#5d3a10">${number}</text>` : '<path d="m32 36 3.700 7.800 8.500 1.100-6.200 5.900 1.500 8.400-7.500-4.100-7.500 4.100 1.500-8.400-6.200-5.900 8.500-1.100z" fill="#fffbe9"/>'}</svg>`;
};

/**
 * `parties`: Map key → the map's own party (its badge `el`, `lane`, `upLane`, `rank`, `mine`…); `news.entries` what each
 * did; `stage` the camera and the drawing (travelMap.js). Returns what the map asks each frame, `stop(how)` and
 * `finished` → 'whole' | 'skipped' | 'seen' | 'left'.
 */
export function playTravelRace({ root, layer, plan, news, told, parties, quietNumbers = false, lite = false, stage }) {
    const whole = plan.kind === 'whole'; const MILESTONES = raceWords(quietNumbers);
    const entries = new Map(news.entries.map((e) => [e.key, e])); const partyOf = (key) => parties.get(key);
    const nameOf = (key) => escapeHtml(partyOf(key)?.name || entries.get(key)?.name || '');
    const runs = new Map(plan.runs.map((r) => [r.key, r])); const climbs = new Map(plan.climbs.map((r) => [r.key, r])); const rises = new Map((plan.entrance?.rises || []).map((r) => [r.key, r]));
    const listeners = new AbortController();
    let clock = 0; let before = 0; let over = false; let music = null; let settle; const finished = new Promise((resolve) => { settle = resolve; });

    // ── What is said ──────────────────────────────────────────────────────
    layer.innerHTML = `<div class="tv-say" data-say></div><button type="button" class="tv-skip" data-show-skip>${whole ? 'Skip to the race' : 'Skip'}</button>`;
    const caption = layer.querySelector('[data-say]'); const skipButton = layer.querySelector('.tv-skip');
    let sign = null; const beacons = [];
    const say = (html, how = '') => { delete caption.dataset.honour; caption.innerHTML = `<span class="tv-say__line${how ? ` is-${how}` : ''}">${html}</span>`; };
    const hush = () => caption.replaceChildren();
    const honour = (style, { top = '', ending = '', sub = '' }) => {
        const medal = quietNumbers && MEDALS[style] ? medalSvg(style, '') : medalSvg(style, MEDALS[style]?.[0]);
        say(`${top || MEDALS[style] ? medal : ''}<span class="tv-say__words">${top ? `<small>${escapeHtml(top)}</small>` : ''}<strong>${escapeHtml(ending)}</strong>${sub ? `<u>${escapeHtml(sub)}</u>` : ''}</span>`, 'honour'); caption.dataset.honour = style;
    };
    const present = (stop, index) => {
        if (!sign) {
            sign = document.createElement('div'); sign.className = 'tv-sign'; sign.setAttribute('aria-hidden', 'true');
            sign.innerHTML = `<div class="tv-sign__road">${plan.milestones.map(({ id }) => `<span><img src="${crestOf(id)}" alt=""></span>`).join('')}</div><div class="tv-sign__words"></div>`; layer.append(sign);
        }
        [...sign.querySelectorAll('.tv-sign__road span')].forEach((el, i) => { el.classList.toggle('is-past', i < index); el.classList.toggle('is-now', i === index); });
        const { sign: small, name, line } = MILESTONES[stop.id]; sign.querySelector('.tv-sign__words').innerHTML = `<div><small>${small}</small><strong>${name}</strong><span>${line}</span></div>`;
        const spot = stop.gate >= 100 ? { x: PORTAL.x, y: PORTAL.y } : pointAtProgress(stop.gate); const el = document.createElement('div'); el.className = 'tv-beacon'; el.innerHTML = `<i></i><span><img src="${crestOf(stop.id)}" alt=""></span>`; layer.append(el);
        beacons.forEach((one) => one.el.classList.remove('is-now')); el.classList.add('is-now'); beacons.push({ el, x: spot.x, y: spot.y });
        stage.burst('gate', { x: spot.x, y: spot.y, depth: stage.depthAt(spot.x, spot.y, 'land'), place: 'land', gate: stop.gate, size: 0.9 });
    };
    const clearSigns = () => { sign?.classList.add('is-gone'); beacons.forEach(({ el }) => el.classList.add('is-gone')); };

    // ── The badges ────────────────────────────────────────────────────────
    const starring = new Set(); const calls = new Map(); const masks = new Map();
    /** Its moment: its name, and its place once the race has shown it. */
    const call = (key, { gain = 0, bare = false, second = false } = {}) => {
        const p = partyOf(key); const e = entries.get(key); if (!p) return; uncall(key); starring.add(key);
        const el = document.createElement('span'); el.className = `tv-call${second ? ' is-second' : ''}`; el.setAttribute('aria-hidden', 'true');
        const place = !bare && !quietNumbers && p.rank && (whole || (e?.rankThen && p.rank < e.rankThen)) ? ` <em>${ordinal(p.rank)}</em>` : '';
        el.innerHTML = `${escapeHtml(p.name)}${place}${!bare && !quietNumbers && gain > 0 ? ` <em>+${gain}★</em>` : ''}`; p.el.append(el); p.el.classList.add('is-called'); calls.set(key, el);
    };
    function uncall(key) { starring.delete(key); calls.get(key)?.remove(); calls.delete(key); partyOf(key)?.el.classList.remove('is-called'); }
    /** In a first race nobody can tell who is ahead: plain rims, until each class has earned its own. */
    const mask = (p) => { const rim = p.el.querySelector('.tv-party__rim'); const rose = p.el.querySelector('.tv-party__rose'); masks.set(p.key, [rim, rim?.src, rose, rose?.src, p.el.dataset.rim]); if (rim) rim.src = TOKEN_RIMS.slate; if (rose) rose.src = TOKEN_ROSES.slate; p.el.dataset.rim = 'slate'; p.el.classList.add('is-masked'); };
    const unmask = (key) => { const was = masks.get(key); if (!was) return; masks.delete(key); const [rim, rimSrc, rose, roseSrc, tier] = was; if (rim) rim.src = rimSrc; if (rose) rose.src = roseSrc; const { el } = partyOf(key); el.dataset.rim = tier; el.classList.remove('is-masked'); };
    if (whole) parties.forEach(mask);

    // ── Where everyone is ─────────────────────────────────────────────────
    const perchOf = ({ place, of }) => ({ x: FOOT.x + (place - (of - 1) / 2) * Math.min(120, 640 / of), y: 690 + (place % 2) * 46 });
    /** On the road at `at`, `side` badges' widths off its middle. */
    const onRoad = (at, side = 0, more = {}) => { const s = pointAtProgress(clamp(at, 0, 100)); return { x: s.x, y: s.y, nx: s.normalX, ny: s.normalY, lane: side, at, place: 'land', ...more }; };
    const onWay = (at, side = 0, more = {}) => { const s = beyondPoint(at); return { x: s.x, y: s.y, nx: s.normalX, ny: s.normalY, lane: side, at, place: 'sky', ...more }; };
    const upTrail = (at) => (k) => { const s = at - 1.2 - k * 1; if (s < 100) return null; const w = beyondPoint(s); const side = ((k % 2) * 2 - 1) * 8; return { x: w.x + w.normalX * side, y: w.y + w.normalY * side, depth: stage.depthAt(w.x, w.y, 'sky'), way: Math.sign(beyondPoint(at).x - w.x) || 1 }; };
    const waitTrail = (x, y, id, spread = 13) => (k) => { const px = x - 20 - k * spread; const py = y + ((k % 2) * 2 - 1) * 7 + 3; return { x: px, y: py, depth: stage.depthAt(px, py, id), way: 1 }; };
    /** The pose of a class in the act that is on: the road, or the sky. Null: it is not there. */
    function work(key) {
        const p = partyOf(key); const star = starring.has(key);
        if (stage.place === 'land') {
            const r = runs.get(key); if (!r) return p.up || p.inside ? undefined : onRoad(p.at, p.lane, { star });
            const lineSide = whole ? 0 : (r.side || 0) * 0.55;
            if (clock < r.at) {
                if (!whole) return onRoad(r.from, p.lane * 0.6, { star, ready: true, trail: r.from > 3 ? undefined : waitTrail(pointAtProgress(r.from).x, pointAtProgress(r.from).y, 'land') });
                if (clock < r.enters) return null;
                const k = clamp((clock - r.enters) / (BEAT * 2.2), 0, 1); const step = 1 - (1 - k) ** 1.6; const x = r.start.x - 210 * (1 - step); const y = r.start.y + 26 * (1 - step);
                return { x, y, at: 0, place: 'land', alpha: clamp(k * 5, 0, 1), run: k < 1 ? 0.6 : 0, ready: k >= 1, trail: waitTrail(x, y, 'land'), act: k >= 1 && clock > plan.steady ? 'cheer' : '' };
            }
            const k = clamp((clock - r.at) / Math.max(1, r.duration), 0, 1); const at = r.from + (r.to - r.from) * shareAt(r, k); const pace = { run: 0.95, jog: 0.6, walk: 0.3 }[r.gait] || 0.6;
            if (r.through && clock >= r.arrives) { const s = (clock - r.arrives) / 620; if (s >= 1) return null; return { x: PORTAL.x, y: mix(PORTAL.y + 20, PORTAL.y + 4, s), at: 100, place: 'land', alpha: 1 - s, size: 1 - s * 0.6, star }; }
            const home = clamp((k - 0.86) / 0.14, 0, 1); const pose = onRoad(at, r.through ? lineSide * (1 - home) : mix(lineSide, p.lane, home), { run: k < 1 ? pace : 0, star });
            // Off the starting line everyone finds the road.
            if (whole && at < 7) { const off = 1 - ease(at / 7); const s0 = pointAtProgress(0); pose.x += (r.start.x - s0.x) * off; pose.y += (r.start.y - s0.y) * off; }
            // The last steps lead up to the Portal itself.
            if (r.through && at > 97) { const up = ease((at - 97) / 3); pose.x = mix(pose.x, PORTAL.x, up); pose.y = mix(pose.y, PORTAL.y + 20, up); }
            return pose;
        }
        const leg = climbs.get(key); if (!leg) return p.up ? onWay(p.at, p.upLane, { star }) : null;
        const rise = rises.get(key); const perch = rise && perchOf(rise);
        if (rise) {
            if (clock < rise.at) return null;
            if (clock < leg.at) {
                const k = clamp((clock - rise.at) / rise.duration, 0, 1); const high = 1 - (1 - k) ** 2.4; const arc = Math.sin(k * Math.PI) * 46; const x = mix(FOOT.x, perch.x, high); const y = mix(905, perch.y, high) - arc;
                return { x, y, at: 100, place: 'sky', size: 0.4 + 0.6 * high, alpha: clamp(k * 6, 0, 1), run: k < 1 ? 0.5 : 0, ready: k >= 1 && clock > plan.climb - BEAT * 3, star: star || (k > 0.5 && clock < rise.at + rise.duration + BEAT * 1.6), trail: k > 0.55 ? waitTrail(x + 8, y + 6, 'sky', 15) : undefined, act: 'cheer' };
            }
        } else if (clock < leg.at) return onWay(leg.from, p.upLane * 0.6, { star, ready: true, trail: upTrail(leg.from) });
        const k = clamp((clock - leg.at) / Math.max(1, leg.duration), 0, 1); const at = leg.from + (leg.to - leg.from) * shareAt(leg, k); const home = clamp((k - 0.86) / 0.14, 0, 1);
        const pose = onWay(at, mix((leg.side || 0) * 0.55, p.upLane, home), { run: k < 1 ? ({ run: 0.95, jog: 0.6, walk: 0.3 }[leg.gait] || 0.6) : 0, star, trail: k < 1 ? upTrail(at) : undefined });
        if (perch) { const off = 1 - ease(clamp((clock - leg.at) / (BEAT * 3), 0, 1)); pose.x += (perch.x - FOOT.x) * off; pose.y += (perch.y - FOOT.y) * off; }
        return pose;
    }
    let posed = new Map(); let posedAt = -1;
    const pose = (key) => { if (posedAt !== clock || posed.place !== stage.place) { posed = new Map(); posed.place = stage.place; posedAt = clock; } if (!posed.has(key)) posed.set(key, partyOf(key) ? work(key) : null); return posed.get(key); };
    /** It has pitched its camp: only once its race is told. */
    const home = (key) => { const p = partyOf(key); const leg = p.up ? climbs.get(key) : runs.get(key); if (leg) return clock > leg.arrives + 350 ? 1 : 0; return p.up && runs.has(key) ? (clock > plan.finale ? 1 : 0) : 1; };

    // ── The camera ────────────────────────────────────────────────────────
    const view = stage.view; const cover = (id = stage.place) => stage.wholeZoom(id);
    /** `low`: how many pixels under the middle it stands, so that what is said has room over it; `right`: and how far aside. */
    const close = (x, y, k, id = stage.place, low = 82, right = 0) => { const zoom = cover(id) * k; return stage.keep({ x: x - right / zoom, y: y - low / zoom + stage.lift(zoom), zoom }, id); };
    /** Everyone who is moving, with what lies just ahead of them. */
    const pack = () => {
        const id = stage.place; const legs = id === 'sky' ? climbs : runs; const pts = []; let lead = null;
        legs.forEach((leg, key) => { const s = pose(key); if (!s || clock > leg.arrives + BEAT * 3 || (id === 'land' && leg.through && clock > leg.arrives)) return; pts.push(s); if (!lead || s.at > lead.at) lead = s; });
        if (!pts.length) return null;
        const next = id === 'sky' ? beyondPoint(Math.min(200, lead.at + 7)) : pointAtProgress(Math.min(100, lead.at + 7)); pts.push(next); const next2 = id === 'sky' ? null : pointAtProgress(Math.min(100, lead.at + 14)); if (next2) pts.push({ x: mix(next.x, next2.x, 0.5), y: mix(next.y, next2.y, 0.5) });
        // In a long line the camera stays with those in front.
        const far = 760; const near = pts.filter((s) => Math.hypot(s.x - lead.x, s.y - lead.y) < far);
        const xs = near.map((s) => s.x); const ys = near.map((s) => s.y); const [l, r, h, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const zoom = clamp(Math.min(view.width / (r - l + 420), (view.height - view.top - view.foot) / (b - h + 250)), cover(id) * 0.98, cover(id) * 2.5);
        return close((l + r) / 2, (h + b) / 2, zoom / cover(id), id, 40);
    };
    const wide = () => stage.keep({ x: 800, y: 450 + (view.foot * 0.75 - view.top) / 2 / cover(), zoom: cover() * 0.92 });
    const shots = [];
    /** From `at` to `until` the camera wants `to()`; a later shot goes before an earlier one. */
    const shot = (at, until, to, rate = 1.7, id = null) => shots.push({ at, until, to, rate, id });
    shot(0, Infinity, () => pack() || wide(), 3.2);
    if (whole) {
        shot(0, BEAT * 3, () => wide(), 1.2, 'land');
        plan.milestones.forEach((stop) => { const [x, y, k] = LOOK[stop.id]; shot(stop.sets, plan.lineUp, () => close(x, y, k, 'land', 0, view.width > 760 ? Math.min(230, view.width * 0.15) : 0), 1.75, 'land'); });
        // The starting line: everybody in the picture, and slowly nearer until "Go!".
        const [xs, ys] = [plan.runs.map((r) => r.start.x), plan.runs.map((r) => r.start.y)]; const grid = { l: Math.min(...xs) - 60, r: Math.max(...xs), h: Math.min(...ys) - 40, b: Math.max(...ys) };
        const nearest = () => Math.min(LINE.zoom, view.width / (grid.r - grid.l + 330) / cover('land'), (view.height - view.top - view.foot - 60) / (grid.b - grid.h + 60) / cover('land'));
        shot(plan.lineUp, plan.go + BEAT * 1.6, () => close((grid.l + grid.r) / 2 + 40, (grid.h + grid.b) / 2, nearest() * (0.9 + 0.1 * clamp((clock - plan.lineUp) / (plan.go - plan.lineUp), 0, 1)), 'land', 34), 1.8, 'land');
    }
    const homes = [...plan.runs.filter((r) => !r.through), ...plan.climbs].filter((r) => !r.side && r.to - r.from > 0.05).sort((a, b) => a.arrives - b.arrives);
    // With many classes they come home too fast to visit each: the camera stays with the pack.
    const calm = homes.every((r, i) => !i || r.arrives - homes[i - 1].arrives >= BEAT * 3.4);
    if (calm) homes.forEach((r) => { const up = climbs.get(r.key) === r; const id = up ? 'sky' : 'land'; shot(r.arrives - BEAT * 1.6, r.arrives + BEAT * 2.6, () => { const s = pose(r.key); return s ? close(s.x, s.y, 2.7, id) : null; }, 2.1, id); });
    const { duel } = plan;
    if (duel) {
        const id = duel.act === 'sky' ? 'sky' : 'land';
        const between = () => { const a = pose(duel.a); const b = pose(duel.b); if (!a) return b; if (!b) return a; return duel.standing ? { x: mix(a.x, b.x, 0.4), y: mix(a.y, b.y, 0.4), wide: Math.hypot(a.x - b.x, a.y - b.y) } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.hypot(a.x - b.x, a.y - b.y) }; };
        duel.between = between;
        shot(duel.at - BEAT * 2, duel.end + BEAT * 1.4, () => { const m = between(); if (!m) return null; const lean = clamp((clock - duel.at + BEAT * 2) / (duel.end - duel.at), 0, 1); const room = m.wide ? view.width / (m.wide + 330) / cover(id) : 9; return close(m.x, m.y, Math.min(room, 2.5 + lean * 0.9), id); }, 2.3, id);
    }
    const through = plan.runs.filter((r) => r.through); const upAt = plan.views.find((v) => v.view === 'sky')?.at ?? Infinity;
    if (through.length) shot(Math.max(plan.go + BEAT * 2, duel?.act === 'road' ? duel.end + BEAT * 0.4 : 0, Math.min(...through.map((r) => r.arrives)) - BEAT * 3), upAt, () => close(PORTAL.x, PORTAL.y + 36, 2.9, 'land'), 1.8, 'land');
    const beforeFoot = () => close(FOOT.x, 742, 1.9, 'sky');
    if (plan.entrance) shot(plan.entrance.at - 1, plan.climb + BEAT * 1.2, beforeFoot, 1.5, 'sky');
    const heroSpot = (key) => { const p = partyOf(key); const s = pose(key); if (s) return s; return p.up && stage.place === 'land' ? { x: PORTAL.x, y: PORTAL.y + 20 } : null; };
    const twinOf = (key) => (duel?.tie ? (key === duel.a ? duel.b : key === duel.b ? duel.a : null) : null);
    shot(plan.finale - BEAT * 1.4, Infinity, () => { const s = heroSpot(told.hero); const t = twinOf(told.hero) && heroSpot(twinOf(told.hero)); return s && close(t ? (s.x + t.x) / 2 : s.x, t ? (s.y + t.y) / 2 : s.y, 2.9 + 0.25 * clamp((clock - plan.finale) / (BEAT * 7), 0, 1), undefined, stage.place === 'sky' ? 60 : 128); }, 1.9);
    if (plan.own) shot(plan.own.at - BEAT * 1.6, Infinity, () => { const s = heroSpot(plan.own.key); return s && close(s.x, s.y, 3.1 + 0.25 * clamp((clock - plan.own.at) / (BEAT * 7), 0, 1), undefined, stage.place === 'sky' ? 60 : 128); }, 1.9);
    let shooting = null;
    const direct = () => {
        if (stage.passing) { shooting = null; return; }
        let best = null; for (const one of shots) if (one.at <= clock && clock < one.until && (!one.id || one.id === stage.place) && (!best || one.at >= best.at)) best = one;
        if (best === shooting) return;
        shooting = best; stage.follow(() => best.to() || pack(), best.rate);
    };

    // ── Light and dark ────────────────────────────────────────────────────
    let gloom = 0; let spotAt = null; let front = whole ? 0 : plan.knownBefore; let stretch = null;
    const wantGloom = () => {
        if (clock > plan.finale + BEAT * 4 && (!plan.own || clock > plan.own.at + BEAT * 5 || clock < plan.own.at - BEAT)) return [0.0, null];
        if (duel && clock > duel.at - BEAT * 2.2 && clock < duel.end) return [0.78, duel.between?.()];
        if (clock >= plan.finale - BEAT * 0.4) { const key = plan.own && clock > plan.own.at - BEAT ? plan.own.key : told.hero; return [0.5, heroSpot(key)]; }
        if (whole && clock < plan.lineUp) return [0.34, null];
        if (whole && clock < plan.go) return [0.55, { x: LINE.x - 25, y: LINE.y }];
        return [0.16, null];
    };
    const dusk = () => {
        if (gloom < 0.01) return null;
        const s = spotAt && stage.screen(spotAt.x, spotAt.y, stage.place); const wide_ = Math.hypot(view.width, view.height);
        return s ? [s.x, s.y - 20, Math.max(150, view.height * 0.3), gloom] : [view.width / 2, view.height * 0.46, wide_ * 0.42, gloom];
    };
    const lighten = (dt) => {
        const [want, spot] = wantGloom(); gloom += (want - gloom) * Math.min(1, dt * 2.4); if (spot) spotAt = spotAt ? { x: mix(spotAt.x, spot.x, Math.min(1, dt * 5)), y: mix(spotAt.y, spot.y, Math.min(1, dt * 5)) } : { x: spot.x, y: spot.y }; else if (gloom < 0.4) spotAt = null;
        if (whole && clock < plan.lineUp) { const now = plan.milestones.findLast?.((m) => clock >= m.sets); if (now) { const k = now.gate ? ease(clamp((clock - now.sets) / now.travel, 0, 1)) : 0; front = mix(now.from, now.gate, k); stretch = now.gate ? [now.from, front, clamp(1.4 - Math.max(0, clock - now.at) / (BEAT * 4), 0, 1)] : null; } return; }
        stretch = null;
        if (whole && clock < plan.go) { front += (0 - front) * Math.min(1, dt * 2.6); return; }
        let far = 0; runs.forEach((r) => { if (clock >= r.at) far = Math.max(far, r.from + (r.to - r.from) * shareAt(r, clamp((clock - r.at) / Math.max(1, r.duration), 0, 1))); });
        front = Math.max(front, far);
    };
    const reached = () => { if (stage.place !== 'sky') return clock > plan.finale ? Math.max(front, plan.known) : front; let far = 100; parties.forEach((p) => { if (!p.up) return; const s = pose(p.key); if (s) far = Math.max(far, s.at || 100); }); return far; };

    // ── What happens when ─────────────────────────────────────────────────
    const at_ = (key, id) => { const s = pose(key) || (id === 'land' ? { x: PORTAL.x, y: PORTAL.y } : null); return s && { x: s.x, y: s.y, depth: stage.depthAt(s.x, s.y, id), place: id }; };
    const burstAt = (style, key, size = 1) => { const p = partyOf(key); const spot = at_(key, stage.place); if (spot) { stage.burst(style, { ...spot, size }); p.joyUntil = performance.now() + 5000; } };
    const arrive = (r, up) => {
        if (!up && r.through) { stage.burst('portal', { x: PORTAL.x, y: PORTAL.y, depth: stage.depthAt(PORTAL.x, PORTAL.y, 'land'), place: 'land', size: 1.1 }); return; }
        unmask(r.key); partyOf(r.key).el.classList.add('is-home');
        // The two of a dead heat are called together, at the finish.
        if (r.side && duel?.tie) return;
        if (r.to - r.from > 0.05) burstAt('cheer', r.key, 1.3);
        call(r.key, { gain: entries.get(r.key)?.gain || 0 });
    };
    const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
    const callOut = ({ kind, by, over: past, realm }) => {
        if (kind === 'overtake') { if (!quietNumbers) say(`${nameOf(by)} overtakes ${nameOf(past)}!`); return; }
        if (kind === 'portal') { const own = runs.get(by); const names = [own, ...plan.runs.filter((r) => r.through && r !== own && Math.abs(r.arrives - own.arrives) < BEAT * 5)].map((r) => nameOf(r.key)).sort(); say(`${list(names)} ${names.length > 1 ? 'step' : 'steps'} through the Portal!`); return; }
        // Nobody's class in view: the race keeps its secret a little longer.
        say(`<img src="${crestOf(realm)}" alt="">${whole && !news.entries.some((e) => e.mine) ? 'A class' : nameOf(by)} reaches the ${REALM_NAMES[realm]}!`);
    };
    const finale = () => {
        parties.forEach((p) => { unmask(p.key); p.el.classList.add('is-home'); }); stage.reveal();
        const twin = twinOf(told.hero); [...calls.keys()].forEach((key) => { if (key !== told.hero && key !== twin) uncall(key); });
        const hero = entries.get(told.hero); if (!calls.has(told.hero)) call(told.hero, { gain: hero?.gain || 0 }); if (twin && entries.get(twin)?.to === hero?.to && !calls.has(twin)) call(twin, { gain: entries.get(twin)?.gain || 0 });
        burstAt(plan.style, told.hero); honour(plan.style, told); parties.forEach((p) => { p.joyUntil = performance.now() + 7000; });
    };
    const ownMoment = () => { [...calls.keys()].forEach((key) => { if (key !== plan.own.key) uncall(key); }); starring.add(plan.own.key); if (!calls.has(plan.own.key)) call(plan.own.key, { gain: entries.get(plan.own.key)?.gain || 0 }); burstAt(plan.own.style, plan.own.key); honour(plan.own.style, told.own); };
    const lead = stage.PASS_MS * stage.PASS_TURN + 170;
    const goThrough = (to, rest) => { if (stage.place === to || stage.passing) return; hush(); void stage.pass(to, rest); };
    const startsAt = plan.go - BEAT * 2; const quietAt = (at) => [at, hush];
    const duelNames = duel ? [nameOf(duel.a), nameOf(duel.b)] : [];
    const cues = [
        ...(whole ? [
            [BEAT / 2, () => say('This is the road of the Quest')], quietAt(BEAT * 2.8),
            ...plan.milestones.map((stop, i) => [stop.at, () => present(stop, i)]),
            // The clouds close over the road again: who will get there?
            [plan.lineUp, () => { clearSigns(); say('How far will each class go?'); }],
            [plan.ready, () => say('Ready…')], [plan.steady, () => say('Steady…')], quietAt(plan.steady + BEAT * 1.6),
            [plan.go, () => say('<b>Go!</b>', 'go')], [startsAt, () => { skipButton.textContent = 'Skip'; }]
        ] : [[BEAT / 2, () => say(escapeHtml(told.title))]]),
        quietAt(plan.go + BEAT * (whole ? 2 : 0.5)),
        ...plan.gates.filter((g) => g.first).map(({ gate, at }) => [at, () => { if (duel && at > duel.at - BEAT && at < duel.end) return; const s = pointAtProgress(gate); stage.burst('gate', { x: s.x, y: s.y, depth: stage.depthAt(s.x, s.y, 'land'), place: 'land', gate }); }]),
        ...raceCalls(plan, news.entries).flatMap((line) => [[line.at, () => callOut(line)], quietAt(line.at + BEAT * 4.6)]),
        ...plan.runs.map((r) => [r.arrives, () => arrive(r, false)]), ...plan.climbs.map((r) => [r.arrives, () => arrive(r, true)]),
        ...[...plan.runs, ...plan.climbs].filter((r) => r.key !== told.hero && !(r.side && duel?.tie)).map((r) => [r.arrives + BEAT * 4.2, () => { if (clock < plan.finale) uncall(r.key); }]),
        ...plan.views.filter((v) => v.at > 0).map(({ view: to, at }) => [Math.max(0, at - lead), () => goThrough(to, () => (to === 'sky' && plan.entrance && at < plan.climb ? beforeFoot() : null))]),
        ...(plan.entrance ? [
            [Math.max(plan.entrance.at + BEAT * 0.8, plan.entrance.opens - BEAT * 2.4), () => say('<span class="tv-say__words"><small>Beyond the Portal</small><strong>The Crystal Sky</strong></span>', 'sky')],
            ...plan.entrance.rises.flatMap((r) => [[r.at, () => stage.burst('portal', { x: FOOT.x, y: 838, depth: 180, place: 'sky', size: 0.8 })], [r.at + r.duration * 0.62, () => { call(r.key, { bare: true }); const s = perchOf(r); stage.burst('cheer', { x: s.x, y: s.y, depth: stage.depthAt(s.x, s.y, 'sky'), place: 'sky', size: 1.7 }); }], [r.at + r.duration + BEAT * 1.6, () => uncall(r.key)]]),
            quietAt(plan.entrance.rises.at(-1).at + plan.entrance.rises.at(-1).duration + BEAT * 1.8)
        ] : []),
        ...(duel ? [
            [duel.at - BEAT * 2, () => root.classList.add('is-tense')],
            [duel.at + BEAT, () => say(duel.standing ? `Can ${duelNames[0]} catch ${duelNames[1]}?` : `${[...duelNames].sort().join(' or ')}?`)],
            [duel.at + BEAT * 5.4, () => say(duel.standing ? 'Almost there…' : 'Neck and neck…')],
            quietAt(duel.end - BEAT * 0.6),
            [duel.end, () => { root.classList.remove('is-tense'); if (duel.standing) call(duel.b, { second: true }); }]
        ] : []),
        [plan.finale, finale],
        ...(plan.own ? [quietAt(plan.own.at - BEAT * 1.5), [plan.own.at, ownMoment]] : [])
    ].map((cue, i) => [...cue, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);

    function end(how) {
        if (over) return; over = true; listeners.abort(); music?.stop(how === 'whole' ? 1.2 : 0.25);
        [...masks.keys()].forEach(unmask); [...calls.keys()].forEach(uncall); root.classList.remove('is-tense'); parties.forEach((p) => p.el.classList.remove('is-home'));
        layer.classList.add('is-over'); const old = [...layer.children]; setTimeout(() => { old.forEach((el) => el.remove()); layer.classList.remove('is-over'); }, 450);
        settle(how);
    }
    // Sound joins as soon as the browser lets it; notes already past are left out.
    ensureAudioReady().then((ready) => { if (ready && !over) music = playJourneyMusic(journeyNotes(plan)); }).catch(quietly('travelRace music'));

    const toTheStart = () => { while (cues.length && cues[0][0] < startsAt) cues.shift(); clock = startsAt; front = 0; stretch = null; clearSigns(); skipButton.textContent = 'Skip'; say('Ready…'); };
    let pressedAt = -Infinity;
    // The first press skips the introduction, the next one the race. A double press counts once.
    const skip = (event) => { event.preventDefault(); event.stopPropagation(); const now = performance.now(); if (now - pressedAt < 800) return; pressedAt = now; if (whole && clock < startsAt) toTheStart(); else end('skipped'); };
    root.addEventListener('click', skip, { capture: true, signal: listeners.signal });
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape') skip(event); }, { capture: true, signal: listeners.signal });

    return {
        finished, stop: (how = 'left') => end(how), pose, home, dusk, lit: () => stretch, get reached() { return reached(); }, resize() { shooting = null; }, get clock() { return clock; },
        frame(now) {
            if (over) return;
            // Out of sight the picture, the words and the music wait together; a slow moment does not hold them up.
            const gap = before ? now - before : 0; before = now; clock += gap > 1500 ? 16 : gap;
            while (cues.length && cues[0][0] <= clock && !over) cues.shift()[1]();
            if (over) return; music?.at(clock); direct(); lighten(Math.min(0.1, gap / 1000));
            beacons.forEach(({ el, x, y }) => { const s = stage.screen(x, y, 'land'); el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; el.hidden = stage.place !== 'land'; });
            if (clock >= plan.total) end('whole');
        },
        lite
    };
}
