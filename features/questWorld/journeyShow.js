/**
 * Conducts the parties' race on the Team Quest map (journeyPlan.mjs has its timing
 * and its music). One clock starts every step; the light, the runners and the camera
 * are compositor animations. A press or Escape before the race goes straight to the
 * starting line; the next one ends the show, with every party standing where it belongs. Lazy: loaded for the first show.
 */
import { ensureAudioReady, playJourneyMusic, warmJourneyMusic } from '../../audio.js';
import { escapeHtml } from '../../utils/html.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_RIMS, TOKEN_ROSES } from '../questArt/questCrests.mjs';
import { BEAT, GAITS, journeyNotes, raceCalls, shareAt } from './journeyPlan.mjs';
import { beyondPoint } from './starwardWay.mjs';
import { PORTAL, pointAtProgress } from './worldGeometry.mjs';

const REALM_NAMES = { bronze: 'Bronze Meadows', silver: 'Silver Peaks', gold: 'Golden Citadel', crystal: 'Crystal Realm' };
/** What each milestone is, in words a child can follow, and where the camera looks to show it. */
const MILESTONES = {
    bronze: { name: REALM_NAMES.bronze, sign: 'The start', line: 'Every class sets off from here', look: [330, 720, 1.6] },
    silver: { name: REALM_NAMES.silver, sign: 'Milestone 1', line: '30% of the road: over the mountain gate', look: [640, 260, 1.7] },
    gold: { name: REALM_NAMES.gold, sign: 'Milestone 2', line: '60% of the road: past the castle', look: [1165, 590, 1.6] },
    crystal: { name: REALM_NAMES.crystal, sign: 'Milestone 3', line: '85% of the road: round the wood to the floating stair', look: [1340, 610, 1.45] },
    portal: { name: 'The Crystal Portal', sign: 'The goal', line: '100% of the road: the way to the Crystal Sky!', look: [1380, 230, 1.8] }
};

/** The realms' crests and the Portal, already drawn: `id → address` (readyCrests). */
const crests = new Map();
const crestOf = (id) => crests.get(id) || (id === 'portal' ? PORTAL_SWIRL.open : REALM_CRESTS[id]);
/**
 * Turns the crests into plain pictures before the scroll opens. As drawings each has some thirty
 * shaded shapes, and the graphics card painted all of them the moment the first sign appeared:
 * the whole screen stood still for over half a second. The processor draws them here, one by one.
 */
async function readyCrests() {
    for (const id of Object.keys(MILESTONES)) {
        if (crests.has(id)) continue;
        try {
            const drawing = new Image();
            drawing.src = crestOf(id);
            await drawing.decode();
            const size = id === 'portal' ? 416 : 208;
            const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
            canvas.getContext('2d', { willReadFrequently: true }).drawImage(drawing, 0, 0, size, size);
            const file = await new Promise((resolve) => { canvas.toBlob(resolve); });
            const picture = new Image();
            picture.src = URL.createObjectURL(file);
            await picture.decode();
            crests.set(id, picture.src);
        } catch { /* the drawing itself still serves */ }
    }
}
const signHtml = (stops) => `<div class="tq-milestone" aria-hidden="true"><div class="tq-milestone__road">${stops.map((id) => `<span class="tq-milestone__stop"><img src="${crestOf(id)}" alt=""></span>`).join('')}</div><div class="tq-milestone__words"></div></div>`;
const signWordsHtml = ({ sign, name, line }) => `<div class="tq-milestone__text"><small>${sign}</small><strong>${name}</strong><span>${line}</span></div>`;
const beaconHtml = (id, style) => `<div class="tq-beacon is-now" aria-hidden="true" style="${style}"><i></i><i></i><span><img src="${crestOf(id)}" alt=""></span></div>`;

/** Readies the show before the scroll opens: its crests are drawn and the band is tuned. Never waits long for sound. */
export const warmJourneyShow = () => Promise.all([
    readyCrests(),
    Promise.race([
        ensureAudioReady().then((ready) => (ready ? warmJourneyMusic() : null)).catch(quietly('features/questWorld/journeyShow.js')),
        new Promise((resolve) => { setTimeout(resolve, 2500); })
    ])
]);

/**
 * What the map lends the show: root, frame, tier, magic, scene;
 *   plan (planJourney), parties [{ key, name, token, runner, gain, rankThen, … }]: `runner` is what
 *   runs the road (the token itself, or a stand-in for a party that stands beyond the Portal);
 *   title and ending, the first and last words (top and sub, the lines round the last); hero, the key of the
 *   party they are about; own { key, top, ending, sub }, the words for the class in view when the hero is another;
 *   stand(party, reach), enter(party, run), race(party, run, legs), climb(party, leg, legs),
 *   rise(party, { x, y, duration }) (out of the Portal's light, into the sky),
 *   foresee() (the sky is drawn unseen, before the light opens on it), crown() (the leader's pennant and the Beyond button come back), show(view, { cut }), wake(progress), veil() (the clouds close over the road), greet(gate), land() (everything as it is now).
 * @returns {{ stop(how?): void, finished: Promise<'whole'|'skipped'|'seen'|'left'> }}
 */
export function playJourneyShow({ root, frame, tier, magic, scene, plan, parties, title, ending, top = '', sub = '', hero, own = null, stand, enter, race, climb, rise, crown, show, foresee, wake, veil, greet, land, slow }) {
    const byKey = new Map(parties.map((party) => [party.key, party]));
    const whole = plan.kind === 'whole';
    // A machine that cannot keep up goes light while the race runs (watchPace).
    let full = tier === 'full';
    /** The show's own camera: it follows closely only on a machine that can. */
    const camera = {
        flyToWorld: (...where) => { if (full) scene?.camera?.flyToWorld(...where); },
        home: (mode) => { if (scene?.camera?.state.zoom > 1.001) scene.camera.home(mode); }
    };
    const listeners = new AbortController();
    const made = [];
    const ranks = [];
    const put = (html, parent) => {
        const el = document.createElement('div');
        el.innerHTML = html.trim();
        const node = el.firstElementChild;
        parent.appendChild(node);
        made.push(node);
        return node;
    };
    const dusk = put('<div class="tq-dusk" aria-hidden="true"></div>', frame.querySelector('.tq-stage'));
    const caption = put('<div class="tq-caption" aria-hidden="true"></div>', frame);
    const skipButton = put(`<button type="button" class="tq-show-skip" data-show-skip>${whole ? 'Skip to the race' : 'Skip'}</button>`, frame);
    const sky = frame.querySelector('[data-sky-realm]');

    const say = (html) => { caption.innerHTML = `<span class="tq-caption__line">${html}</span>`; };
    const hush = () => caption.replaceChildren();
    /** Boots, wind and sweat (or a whistled tune) for whoever is about to move. */
    const dress = (el, leg) => {
        el.style.setProperty('--late', `${-((leg.place ?? leg.step) * 90)}ms`);
        put(`<span class="tq-token__air" aria-hidden="true">${leg.gait === 'walk' ? '<u>♪</u><u>♫</u>' : '<i></i><i></i><i></i>'}</span>`, el);
        return put('<span class="tq-token__legs" aria-hidden="true"><b></b><b></b><s></s><s></s><s></s></span>', el);
    };
    const pace = (el, gait) => {
        el.style.setProperty('--step', `${GAITS[gait] || GAITS.jog}ms`);
        el.dataset.gait = gait;
    };
    const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
    /** Its moment: its name, its place, and its rank stamped on. */
    const call = (el, party, gain) => {
        el.classList.add('is-starring', 'is-ranked');
        const place = party.rank && (whole || (party.rankThen && party.rank < party.rankThen)) ? ` <em>${ordinal(party.rank)}</em>` : '';
        put(`<span class="tq-token__call"><span>${escapeHtml(party.name)}${place}${gain > 0 ? ` <em>+${gain}★</em>` : ''}</span></span>`, el);
    };
    const uncall = (el) => el.classList.remove('is-starring');
    /** The rank a party had when the class last looked; the new one lands as it arrives. */
    const oldRank = (party) => {
        const badge = party.token.querySelector('.tq-token__rank');
        if (!badge || !party.rankThen || String(party.rankThen) === badge.textContent) return;
        ranks.push([party.key, badge, badge.textContent]);
        badge.textContent = party.rankThen;
    };
    /** In a first race nobody can tell who is ahead: plain rims and no marks, until each party has earned its own. */
    const TELLTALE = ['is-leader', 'is-complete', 'is-sealed', 'is-inside', 'is-beyond', 'is-crowned', 'is-celestial'];
    const masks = new Map();
    const mask = (el) => {
        if (masks.has(el)) return;
        const rim = el.querySelector('.tq-token__frame');
        const rose = el.querySelector('.tq-token__rose');
        masks.set(el, { name: el.className, rim, rose, rimSrc: rim?.src, roseSrc: rose?.src });
        el.className = `${el.className.replace(/tq-token--tier-\w+/, 'tq-token--tier-slate')} is-masked`;
        el.classList.remove(...TELLTALE);
        if (rim) rim.src = TOKEN_RIMS.slate;
        if (rose) rose.src = TOKEN_ROSES.slate;
    };
    const unmask = (el) => {
        const was = masks.get(el);
        if (!was) return;
        masks.delete(el);
        el.classList.remove('is-masked', 'tq-token--tier-slate');
        was.name.split(/\s+/).filter((name) => /^tq-token--tier-/.test(name) || TELLTALE.includes(name)).forEach((name) => el.classList.add(name));
        if (was.rim) was.rim.src = was.rimSrc;
        if (was.rose) was.rose.src = was.roseSrc;
    };
    const newRanks = (key = null) => {
        ranks.filter((entry) => key === null || entry[0] === key).forEach((entry) => {
            entry[1].textContent = entry[2];
            ranks.splice(ranks.indexOf(entry), 1);
        });
    };

    const comeIn = (run, quick = false) => {
        const party = byKey.get(run.key);
        party.legs = dress(party.runner, run);
        pace(party.runner, 'jog');
        party.runner.classList.remove('is-waiting');
        enter(party, { ...run, quick });
    };
    const warmUp = (run) => {
        const party = byKey.get(run.key);
        party.legs ||= dress(party.runner, run);
        party.runner.dataset.gait = 'ready';
    };
    const setOff = (run) => {
        const party = byKey.get(run.key);
        pace(party.runner, run.gait);
        race(party, run, party.legs);
    };
    const arrive = (run) => {
        const party = byKey.get(run.key);
        if (!run.through) newRanks(run.key);
        delete party.runner.dataset.gait;
        if (!run.through) unmask(party.runner);
        if (run.through) { burst(frame.querySelector('.tq-stage'), PORTAL, { stars: 22, reach: 150, big: true }); return; }
        // The two of a dead heat are called together, at the finish.
        if (run.side && plan.duel.tie) return;
        call(party.runner, party, party.gain);
    };
    const climbOff = (leg) => {
        const { token, ...party } = byKey.get(leg.key);
        token.classList.remove('is-waiting');
        if (leg.to - leg.from < 0.05) return;
        const legs = dress(token, leg);
        pace(token, leg.gait);
        party.hail?.remove();
        const own = plan.entrance?.rises.find((one) => one.key === leg.key);
        climb({ ...party, token }, own ? { ...leg, perch: perchOf(own) } : leg, legs);
    };
    const summit = (leg) => {
        const party = byKey.get(leg.key);
        unmask(party.token);
        delete party.token.dataset.gait;
        if (leg.side && plan.duel.tie) return;
        call(party.token, party, party.gain);
    };
    // ── The milestones, one by one ──
    const at = ({ x, y }) => `left:${(x / 16).toFixed(2)}%;top:${(y / 9).toFixed(2)}%`;
    const beacons = [];
    let card = null;
    /** Its flag goes up on the road, and the sign says what it is and how far along the road that is. */
    const present = (stop, index) => {
        card ||= put(signHtml(plan.milestones.map(({ id }) => id)), frame);
        card.classList.toggle('is-aside', index === 0);
        [...card.querySelectorAll('.tq-milestone__stop')].forEach((el, i) => { el.classList.toggle('is-past', i < index); el.classList.toggle('is-now', i === index); });
        card.querySelector('.tq-milestone__words').innerHTML = signWordsHtml(MILESTONES[stop.id]);
        beacons.forEach((el) => el.classList.remove('is-now'));
        beacons.push(put(beaconHtml(stop.id, at(stop.gate >= 100 ? PORTAL : pointAtProgress(stop.gate))), frame.querySelector('.tq-stage')));
        wake(stop.gate);
    };
    const milestoneCues = () => plan.milestones.flatMap((stop, i) => [
        [stop.sets, () => {
            camera.flyToWorld(...MILESTONES[stop.id].look, 'focus');
            if (i) magic?.lightStretch({ from: stop.from, to: stop.gate, duration: stop.travel });
        }],
        [stop.at, () => present(stop, i)]
    ]);

    // ── Through the Portal, into the Crystal Sky ──
    const HUES = ['#ffffff', '#ffe07a', '#c9a2ff', '#8fd3ff', '#ffb3ec'];
    /** Rings of light and a spray of stars. */
    const burst = (parent, spot, { stars = 18, reach = 130, big = false } = {}) => {
        const el = put(`<div class="tq-starburst${big ? ' is-big' : ''}" aria-hidden="true" style="${at(spot)}"><b></b><b></b><b></b></div>`, parent);
        const count = full ? stars : Math.round(stars / 2.5);
        for (let i = 0; i < count; i += 1) {
            const star = document.createElement('i');
            star.style.color = HUES[i % HUES.length];
            el.appendChild(star);
            const turn = (i / count) * Math.PI * 2 + (i % 3) * 0.2;
            const far = reach * (0.55 + ((i * 37) % 50) / 100);
            star.animate([
                { transform: 'translate(0, 0) scale(0.2)', opacity: 1 },
                { transform: `translate(${Math.cos(turn) * far}px, ${Math.sin(turn) * far}px) rotate(${i * 50}deg) scale(1)`, opacity: 1, offset: 0.5 },
                { transform: `translate(${Math.cos(turn) * far * 1.25}px, ${Math.sin(turn) * far * 1.25 + 26}px) rotate(${i * 80 + 120}deg) scale(0.1)`, opacity: 0 }
            ], { duration: 1300 + ((i * 83) % 600), easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)', fill: 'both' });
        }
        return el;
    };
    let warp = null;
    /** The Portal's light rushes out to meet the class, until there is nothing but light. */
    const intoTheLight = () => {
        const portal = burst(frame.querySelector('.tq-stage'), PORTAL, { stars: 26, reach: 190, big: true }).getBoundingClientRect();
        const box = frame.getBoundingClientRect();
        const rays = Array.from({ length: full ? 34 : 12 }, (_, i) => `<i style="--turn:${((i * 137.5) % 360).toFixed(0)}deg;--wait:${(i * 97) % 700}ms;--hue:${HUES[i % HUES.length]}"></i>`).join('');
        warp = put(`<div class="tq-warp" aria-hidden="true" style="--x:${(portal.left - box.left).toFixed(0)}px;--y:${(portal.top - box.top).toFixed(0)}px"><div class="tq-warp__rays">${rays}</div><b></b></div>`, frame);
    };
    const FOOT = beyondPoint(100);
    /** Where a party stops for its bow before it climbs: side by side over the Portal's light. */
    const perchOf = ({ place, of }) => ({ x: FOOT.x + (place - (of - 1) / 2) * Math.min(150, 780 / of), y: 640 + (place % 2) * 74 });
    const openSky = () => {
        const { entrance } = plan;
        if (entrance.warp) warp?.classList.add('is-open');
        put(`<div class="tq-skygate" aria-hidden="true" style="${at({ x: FOOT.x, y: 850 })}"><s></s><img src="${crestOf('portal')}" alt=""></div>`, sky);
        caption.classList.add('is-high');
        say('<span><small>Beyond the Portal</small>The Crystal Sky</span>');
    };
    let bowing = null;
    const riseUp = ({ key, place, of, duration }) => {
        const party = byKey.get(key);
        const perch = perchOf({ place, of });
        bowing?.classList.remove('is-starring');
        bowing = party.token;
        party.token.classList.remove('is-waiting');
        burst(sky, { x: FOOT.x, y: 830 }, { stars: 12 });
        rise(party, { x: FOOT.x, y: 880, to: perch, duration });
    };
    const bow = ({ key, place, of }) => {
        const party = byKey.get(key);
        if (full) burst(sky, perchOf({ place, of }), { stars: 20, reach: 120 });
        party.token.classList.add('is-starring');
        party.hail = put(`<span class="tq-token__call"><span>${escapeHtml(party.name)}</span></span>`, party.token);
    };
    const entranceCues = () => {
        const { entrance } = plan;
        if (!entrance || !sky) return [];
        const seen = entrance.rises.at(-1);
        return [
            ...(entrance.warp ? [[entrance.at - BEAT * 2.6, intoTheLight]] : []),
            [entrance.at - BEAT * 6, foresee],
            // The sky is close from its first moment, so the light opens on the Portal's other side.
            [entrance.at + 60, () => leanSky(102)],
            [Math.max(entrance.at + BEAT * 0.8, entrance.opens - BEAT * 2.4), openSky],
            ...entrance.rises.flatMap((one) => [[one.at, () => riseUp(one)], [one.at + one.duration * 0.62, () => bow(one)]]),
            [seen.at + seen.duration + BEAT * 1.8, () => {
                bowing?.classList.remove('is-starring');
                hush();
                if (plan.duel?.act !== 'sky' || plan.duel.at > plan.climb + BEAT * 2) leanSky(null);
            }],
            [plan.climb, () => { caption.classList.remove('is-high'); frame.querySelector('.tq-skygate')?.classList.add('is-gone'); }]
        ];
    };

    const flash = (parent, { x, y }) => put(`<div class="tq-cheer tq-cheer--glow" aria-hidden="true" style="left:${(x / 16).toFixed(2)}%;top:${(y / 9).toFixed(2)}%"><b></b></div>`, parent);

    const standsAt = (party, up) => {
        const { x, y } = up ? beyondPoint(party.to, Number(party.token.dataset.beyondLane) || 0) : pointAtProgress(Math.min(100, party.to));
        return { x, y };
    };
    /** Bits thrown from a spot: `path(i, turn)` gives [x, y] half way and at the end. */
    const shower = (parent, spot, kind, { count, hues, path, time = 1700, spin = 60 }) => {
        const el = put(`<div class="tq-cheer tq-cheer--${kind}" aria-hidden="true" style="${at(spot)}"></div>`, parent);
        for (let i = 0; i < count; i += 1) {
            const bit = document.createElement('i');
            bit.style.setProperty('--hue', hues[i % hues.length]);
            el.appendChild(bit);
            const [[mx, my], [ex, ey]] = path(i, (i / count) * Math.PI * 2);
            bit.animate([
                { transform: 'translate(0, 0) scale(0.3)', opacity: 0 },
                { transform: `translate(${mx * 0.2}px, ${my * 0.2}px) scale(0.6)`, opacity: 1, offset: 0.08 },
                { transform: `translate(${mx}px, ${my}px) rotate(${(i % 2 ? 1 : -1) * spin}deg)`, opacity: 1, offset: 0.5, easing: 'ease-in' },
                { transform: `translate(${ex}px, ${ey}px) rotate(${(i % 2 ? 1 : -1) * spin * 3}deg)`, opacity: 0 }
            ], { duration: time + ((i * 71) % 700), delay: kind === 'onward' ? i * 130 : (i % 4) * 60, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)', fill: 'both' });
        }
    };
    const some = (many) => Math.round(many * (full ? 1 : 0.4));
    /** Each place has its own light: gold confetti, silver stars, a bronze fountain, or lanterns that rise. */
    const celebrate = (style, parent, spot) => {
        if (style === 'second') {
            put(`<div class="tq-starburst is-silver" aria-hidden="true" style="${at(spot)}"><b></b><b></b><b></b></div>`, parent);
            shower(parent, spot, 'second', { count: some(22), hues: ['#ffffff', '#dfe9f7', '#a9c8ee', '#8fd3ff'], time: 2100, spin: 120,
                path: (i, turn) => { const far = 70 + ((i * 53) % 70); return [[Math.cos(turn) * far, Math.sin(turn) * far], [Math.cos(turn + 0.9) * far * 1.7, Math.sin(turn + 0.9) * far * 1.7]]; } });
            return;
        }
        if (style === 'third') {
            flash(parent, spot);
            shower(parent, spot, 'third', { count: some(28), hues: ['#ffb066', '#e0813a', '#ffd08a', '#c8642a'], time: 1500, spin: 90,
                path: (i) => { const side = ((i * 37) % 100) / 50 - 1; const high = 110 + ((i * 53) % 80); return [[side * 70, -high], [side * 150, 60]]; } });
            return;
        }
        if (style === 'onward') {
            shower(parent, spot, 'onward', { count: some(13), hues: ['#ffd98a', '#ffc46b', '#bfe8a0'], time: 3000, spin: 5,
                path: (i) => { const side = ((i * 61) % 100) / 50 - 1; return [[side * 80 + 14, -90 - (i % 3) * 18], [side * 120, -230 - (i % 4) * 24]]; } });
            return;
        }
        if (style === 'first') put(`<div class="tq-honour-rays" aria-hidden="true" style="${at(spot)}"><b></b></div>`, parent);
        flash(parent, spot);
        shower(parent, spot, 'first', { count: some(style === 'leader' ? 16 : whole ? 38 : 26), hues: ['#ffd76a', '#ff8f7a', '#8fd3ff', '#c9a2ff', '#9be08a', '#ffffff'],
            path: (i, turn) => { const far = 70 + ((i * 53) % 90); const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.7 - 60]; return [[x, y], [x * 1.25, y + 150]]; } });
    };
    const MEDALS = { first: ['1', '#ffe07a', '#e09a1c'], second: ['2', '#f4f8ff', '#8fa8c8'], third: ['3', '#ffc68a', '#b8622a'] };
    /** The last banner: a medal (or a lantern for the road), what it is, whose it is, and what comes next. */
    const honourWords = (style, words) => {
        const [number, light, deep] = MEDALS[style] || [];
        const sign = !words.top ? '' : number
            ? `<svg class="tq-medal" viewBox="0 0 64 76" aria-hidden="true"><path d="M14 2h14l8 26H24zM50 2H36l-8 26h12z" fill="#7a4bd0" stroke="#35160a" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="49" r="23" fill="${deep}" stroke="#35160a" stroke-width="3"/><circle cx="32" cy="49" r="16.5" fill="${light}"/><text x="32" y="58" text-anchor="middle" font-size="26" fill="#35160a">${number}</text></svg>`
            : '<svg class="tq-medal" viewBox="0 0 64 76" aria-hidden="true"><path d="M22 14a10 10 0 0 1 20 0" fill="none" stroke="#35160a" stroke-width="4"/><path d="M14 22 32 10l18 12z" fill="#b0563f" stroke="#35160a" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="22" width="30" height="38" rx="4" fill="#ffe9a8" stroke="#35160a" stroke-width="3"/><path d="M32 30c7 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-6 8-16z" fill="#ff9a3c"/><rect x="13" y="60" width="38" height="9" rx="3" fill="#b0563f" stroke="#35160a" stroke-width="3"/></svg>';
        caption.dataset.honour = style;
        say(`${sign}<span>${words.top ? `<small>${escapeHtml(words.top)}</small>` : ''}${escapeHtml(words.ending)}${words.sub ? `<u>${escapeHtml(words.sub)}</u>` : ''}</span>`);
    };

    const finale = () => {
        dusk.classList.remove('is-on');
        newRanks();
        crown();
        const winner = byKey.get(hero);
        // Only the hero's name stays up.
        // A dead heat has two of them.
        const twin = plan.duel?.tie ? byKey.get(winner.key === plan.duel.a ? plan.duel.b : plan.duel.a) : null;
        parties.filter((party) => party !== winner && party !== twin).forEach((party) => { uncall(party.token); uncall(party.runner); });
        const up = plan.heroView === 'sky';
        const parent = up && sky ? sky : frame.querySelector('.tq-stage');
        const at = up ? beyondPoint(winner.to, Number(winner.token.dataset.beyondLane) || 0) : pointAtProgress(Math.min(100, winner.to));
        if (!winner.token.classList.contains('is-starring')) call(winner.token, winner, winner.gain);
        const level = twin && winner.to === twin.to;
        if (level) {
            const el = twin.token;
            if (!el.classList.contains('is-starring')) call(el, { ...twin, rank: winner.rank }, twin.gain);
            el.classList.add('is-second');
        }
        celebrate(plan.style, parent, at);
        honourWords(plan.style, { top, ending, sub });
        parties.forEach(({ token }) => token.classList.add('is-cheering'));
    };

    /** The class in view, when another has won: the same care, in its own colours and words. */
    const ownMoment = () => {
        const party = byKey.get(plan.own.key);
        parties.forEach((other) => { if (other !== party) { uncall(other.token); uncall(other.runner); } });
        party.token.classList.remove('is-second');
        if (party.token.querySelector('.tq-token__call')) party.token.classList.add('is-starring');
        else call(party.token, party, party.gain);
        const { up, style } = plan.own;
        celebrate(style, up && sky ? sky : frame.querySelector('.tq-stage'), standsAt(party, up));
        honourWords(style, own);
    };
    const ownCues = () => {
        if (!plan.own) return [];
        const { key, at, up } = plan.own;
        const { to } = byKey.get(key);
        const close = full ? [
            [at - BEAT * 1.3, () => (up ? leanSky(to) : camera.flyToWorld(...Object.values(standsAt(byKey.get(key), false)), 1.6, 'focus'))],
            [at + BEAT * 5.8, () => (up ? leanSky(null) : camera.home('follow'))]
        ] : [];
        return [[at - BEAT * 1.5, hush], [at, ownMoment], ...close];
    };

    const callOut = ({ kind, by, over, realm }) => {
        const name = escapeHtml(byKey.get(by).name);
        if (kind === 'overtake') say(`${name} overtakes ${escapeHtml(byKey.get(over).name)}!`);
        else if (kind === 'portal') {
            // Two or more can step through side by side.
            const own = plan.runs.find((run) => run.key === by);
            const others = plan.runs.filter((run) => run.through && run !== own && Math.abs(run.arrives - own.arrives) < BEAT * 5);
            const names = [own, ...others].map((run) => escapeHtml(byKey.get(run.key).name)).sort();
            say(names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)} step through the Portal!` : `${name} steps through the Portal!`);
        }
        // Nobody's class in view: the race keeps its secret a little longer.
        else say(`<img src="${crestOf(realm)}" alt="">${whole && !parties.some((party) => party.mine) ? 'A class' : name} reaches the ${REALM_NAMES[realm]}!`);
    };

    /** Close enough to see everyone who moves on the road; the whole map when they are spread out. */
    const spotOf = (reach) => (reach >= 100 ? PORTAL : pointAtProgress(reach));
    const lookAt = () => {
        const spots = plan.runs.flatMap((run) => [0, 0.25, 0.5, 0.75, 1].map((t) => pointAtProgress(run.from + (run.to - run.from) * t)));
        const xs = spots.map((p) => p.x);
        const ys = spots.map((p) => p.y);
        const [left, right, high, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const zoom = Math.min(1.7, 1600 / (right - left + 420), 900 / (low - high + 340));
        return zoom > 1.12 ? [(left + right) / 2, (high + low) / 2, zoom] : null;
    };
    const cameraCues = () => {
        if (!full || !scene?.camera || !plan.runs.length) return [];
        const { duel } = plan;
        const out = [];
        const leaves = plan.views.find((v) => v.view === 'sky');
        const fly = (at, { x, y }, zoom, mode) => out.push([at, () => camera.flyToWorld(x, y, zoom, mode)]);
        if (whole) {
            out.push([plan.lineUp, () => camera.flyToWorld(300, 720, 1.4, 'focus')], [plan.go + BEAT, () => camera.home('follow')]);
        } else {
            const near = lookAt();
            if (near) out.push([BEAT / 2, () => camera.flyToWorld(...near, 'follow')]);
        }
        // A closer look as each one comes home, then on to the next.
        const onRoad = duel?.act === 'road';
        let seenAt = plan.go;
        const homes = plan.runs.filter((run) => !run.side && !run.through);
        // With many classes they come home too fast to visit each: the whole map shows them all.
        const calm = homes.every((run, i) => !i || run.arrives - homes[i - 1].arrives >= BEAT * 3.6);
        if (calm) homes.forEach((run, i) => {
            if (run.arrives - BEAT * 2 < seenAt) return;
            fly(run.arrives - BEAT * 2, spotOf(run.to), 1.7, 'focus');
            seenAt = run.arrives + BEAT * 1.5;
            const next = homes[i + 1];
            if (!next || next.arrives - run.arrives > BEAT * 6.5) out.push([run.arrives + BEAT * 2.8, () => camera.home('focus')]);
        });
        if (onRoad) {
            // The two in front: close beside them, all the way to where one of them stops.
            const opens = plan.runs.find((run) => run.key === duel.a);
            const where = opens.from + (opens.to - opens.from) * shareAt(opens, (duel.at + BEAT * 1.5 - opens.at) / opens.duration);
            fly(duel.at - BEAT * 2, spotOf(where), 1.6, 'glide');
            fly(duel.at + BEAT * 2.6, spotOf(duel.meet), 1.95, 'track');
            if (opens.to > duel.meet && !opens.through) fly(duel.end + BEAT * 0.4, spotOf(opens.to), 1.55, 'focus');
        }
        const through = plan.runs.filter((run) => run.through);
        if (through.length) {
            // Up to the Portal with whoever steps through, and on into its light.
            fly(Math.max(plan.go + BEAT * 2, onRoad ? duel.end + BEAT * 0.4 : 0, Math.min(...through.map((run) => run.arrives)) - BEAT * 2.6), { x: PORTAL.x, y: PORTAL.y + 60 }, 1.9, 'focus');
        } else if (leaves || !plan.own) out.push([leaves ? Math.max(plan.go + BEAT, leaves.at - BEAT * 1.8) : plan.finale + BEAT * 4.5, () => camera.home(leaves ? 'focus' : 'follow')]);
        return out;
    };
    /** Beyond the Portal the sky itself comes closer. */
    const leanSky = (reach) => {
        if (!sky || (!full && reach !== null)) return;
        if (reach !== null) {
            const { x, y } = beyondPoint(reach);
            sky.style.transformOrigin = `${(x / 16).toFixed(1)}% ${(y / 9).toFixed(1)}%`;
        }
        sky.classList.toggle('is-close', reach !== null);
    };
    const duelCues = () => {
        const { duel } = plan;
        if (!duel) return [];
        const pair = [byKey.get(duel.a), byKey.get(duel.b)];
        const names = pair.map((party) => escapeHtml(party.name)).sort();
        const up = duel.act === 'sky';
        const mark = (on) => {
            root.toggleAttribute('data-duel', on);
            pair.forEach(({ token, runner }) => (up ? token : runner).classList.toggle('is-dueling', on));
        };
        return [
            // The edges darken first, slowly; then the light falls on the two of them; then the question.
            [duel.at - BEAT * 2.5, () => { put('<div class="tq-tension" aria-hidden="true"><i></i></div>', frame); }],
            [duel.at - BEAT * 2, () => root.classList.add('is-tense')],
            [duel.at, () => {
                mark(true);
                if (!up) dusk.classList.remove('is-thin');
            }],
            [duel.at + BEAT, () => {
                say(duel.standing ? `Can ${escapeHtml(pair[0].name)} catch ${escapeHtml(pair[1].name)}?` : `${names[0]} or ${names[1]}?`);
                if (up) leanSky((Math.max(100, duel.from.b) + duel.meet) / 2);
            }],
            [duel.at + BEAT * 5.4, () => say(duel.standing ? 'Almost there…' : 'Neck and neck…')],
            [duel.end - BEAT * 0.6, hush],
            [duel.end, () => {
                mark(false);
                root.classList.remove('is-tense');
                dusk.classList.add('is-thin');
                if (duel.standing) {
                    const el = up ? pair[1].token : pair[1].runner;
                    el.classList.add('is-second');
                    call(el, pair[1], 0);
                }
            }],
            [duel.tie ? plan.finale + BEAT * 3 : duel.end + BEAT * 0.3, () => leanSky(null)]
        ];
    };

    // What happens when, in order.
    /** Where the first Skip lands: everyone on the line, a breath before "Go!". */
    const startsAt = plan.go - BEAT * 2;
    const quietBy = (at) => [at, hush];
    const cues = [
        [0, () => { dusk.classList.add('is-on'); dusk.classList.add('is-thin'); }],
        ...(whole ? [
            [BEAT / 2, () => say('This is the road of the Quest')],
            quietBy(BEAT * 2.8),
            ...milestoneCues(),
            // The clouds close over the road again: who will get there?
            [plan.lineUp, () => { card?.classList.add('is-gone'); beacons[0]?.classList.add('is-gone'); dusk.classList.remove('is-thin'); veil(); say('How far will each class go?'); }],
            ...plan.runs.flatMap((run) => [[run.enters, () => comeIn(run)], [run.enters + BEAT * 2, () => warmUp(run)]]),
            [plan.ready, () => say('Ready…')],
            [plan.steady, () => say('Steady…')],
            quietBy(plan.steady + BEAT * 1.6),
            [plan.go, () => { say('<b>Go!</b>'); dusk.classList.add('is-thin'); beacons.forEach((el) => el.classList.add('is-gone')); }]
        ] : [
            [BEAT / 2, () => say(escapeHtml(title))],
            ...plan.runs.map((run) => [BEAT * 2, () => warmUp(run)]),
            [plan.roadEnd, () => { if (plan.runs.length) wake(plan.known); }]
        ]),
        quietBy(plan.go + BEAT * (whole ? 2 : 0.5)),
        // During the duel the road only lights up; nothing else may ask for a look.
        ...plan.gates.filter((gate) => gate.first).map(({ gate, at }) => [at, () => { wake(gate); if (!plan.duel || at < plan.duel.at - BEAT || at > plan.duel.end) greet(gate); }]),
        ...raceCalls(plan, parties).flatMap((line) => [[line.at, () => callOut(line)], quietBy(line.at + BEAT * 4.6)]),
        ...plan.runs.flatMap((run) => [[run.at, () => setOff(run)], [run.arrives, () => arrive(run)]]),
        ...plan.climbs.flatMap((leg) => [[leg.at, () => climbOff(leg)], [leg.arrives, () => summit(leg)]]),
        ...plan.views.map(({ view, at }) => [at, () => { if (at > plan.finale) hush(); dusk.classList.remove('is-on'); show(view, { cut: view === 'sky' && Boolean(plan.entrance?.warp) }); }]),
        ...entranceCues(),
        ...[...plan.runs, ...plan.climbs].filter((leg) => leg.key !== hero && !(leg.side && plan.duel.tie)).map((leg) => [leg.arrives + BEAT * 4.2, () => { uncall(byKey.get(leg.key).runner); uncall(byKey.get(leg.key).token); }]),
        ...cameraCues(),
        ...duelCues(),
        [plan.finale, finale],
        ...ownCues(),
        ...(whole ? [[startsAt, () => { skipButton.textContent = 'Skip'; }]] : [])
    ].map((cue, i) => [...cue, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);

    let ticker = 0;
    let music = null;
    let over = false;
    let clock = 0;
    let settle;
    const finished = new Promise((resolve) => { settle = resolve; });
    const end = (how) => {
        if (over) return;
        over = true;
        clearInterval(ticker);
        cancelAnimationFrame(probe);
        listeners.abort();
        music?.stop(how === 'whole' ? 1.2 : 0.25);
        newRanks();
        [...masks.keys()].forEach(unmask);
        crown();
        root.classList.remove('is-journey-show');
        root.removeAttribute('data-duel');
        root.classList.remove('is-tense');
        leanSky(null);
        parties.forEach(({ token, runner }) => [token, runner].forEach((el) => {
            el.classList.remove('is-waiting', 'is-starring', 'is-cheering', 'is-ranked', 'is-dueling', 'is-second');
            delete el.dataset.gait;
        }));
        parties.filter(({ token, runner }) => runner !== token).forEach(({ runner }) => runner.remove());
        dusk.classList.remove('is-on');
        if (how !== 'whole') {
            magic?.clearLight();
            camera.home('fly');
        }
        land(how);
        // The dusk and the last words fade before they are taken away.
        root.classList.add('is-show-over');
        setTimeout(() => {
            made.forEach((node) => node.remove());
            root.classList.remove('is-show-over');
        }, 500);
        settle(how);
    };

    root.classList.add('is-journey-show');
    root.dataset.race = plan.kind;
    root.classList.remove('is-show-over');
    // Everyone stands where the class last saw them; those not seen yet wait out of sight.
    const running = new Map(plan.runs.map((run) => [run.key, run]));
    const climbing = new Map(plan.climbs.map((leg) => [leg.key, leg]));
    parties.forEach((party) => {
        const run = running.get(party.key);
        const leg = climbing.get(party.key);
        if (run) {
            if (whole || run.from <= 0) party.runner.classList.toggle('is-waiting', whole);
            if (!whole) { party.runner.classList.remove('is-waiting'); stand(party, run.from); }
        }
        if (leg) {
            // Fresh through the Portal: it rises out of the light when its turn comes.
            if (leg.from <= 100) party.token.classList.add('is-waiting');
            else { party.token.classList.remove('is-waiting'); stand(party, leg.from); }
        }
        if (!run && !leg) party.token.classList.remove('is-waiting');
        if (whole) { mask(party.runner); mask(party.token); } else oldRank(party);
    });
    // Sound joins as soon as the browser lets it; notes already past are left out.
    ensureAudioReady().then((ready) => {
        if (ready && !over) music = playJourneyMusic(journeyNotes(plan));
    }).catch(quietly('features/questWorld/journeyShow.js'));

    // Now and then a few frames are counted. Twice too slow, and the map goes light at once.
    const SLOW_FPS = 26;
    let paceAt = performance.now() + 900;
    let slowLooks = 0;
    let probe = 0;
    const watchPace = () => {
        paceAt = Infinity;
        let first = 0;
        let count = 0;
        const look = (now) => {
            if (over) return;
            if (!first) first = now;
            else count += 1;
            if (count < 16 && now - first < 1000) { probe = requestAnimationFrame(look); return; }
            const slowNow = !root.classList.contains('is-motion-paused') && (count * 1000) / Math.max(1, now - first) < SLOW_FPS;
            slowLooks = slowNow ? slowLooks + 1 : 0;
            paceAt = performance.now() + (slowNow ? 350 : 2600);
            if (slowLooks < 2) return;
            slowLooks = 0;
            if (full) {
                full = false;
                camera.home('focus');
                leanSky(null);
            }
            slow?.();
        };
        probe = requestAnimationFrame(look);
    };

    let before = 0;
    const step = (now) => {
        if (over) return;
        // The parties run on real time, so the clock does too: a slow moment never leaves
        // the words and the music behind them. Out of sight, they and it wait together.
        if (root.classList.contains('is-motion-paused')) { before = 0; return; }
        if (before) clock += Math.min(now - before, 1500);
        before = now;
        while (cues.length && cues[0][0] <= clock) cues.shift()[1]();
        music?.at(clock);
        if (clock >= plan.total) { end('whole'); return; }
        if (now >= paceAt) watchPace();
    };
    // A plain timer, never a frame loop: asking for frames would make the browser restyle
    // every moving thing on the map each time, work the graphics card does by itself.
    ticker = setInterval(() => step(performance.now()), 40);

    /** Past the road and its milestones, straight to the starting line. */
    const toTheStart = () => {
        while (cues.length && cues[0][0] < startsAt) cues.shift();
        clock = startsAt;
        hush();
        magic?.clearLight();
        [card, ...beacons].forEach((el) => el?.classList.add('is-gone'));
        dusk.classList.add('is-on');
        dusk.classList.remove('is-thin');
        veil();
        camera.flyToWorld(300, 720, 1.4, 'focus');
        plan.runs.forEach((run) => { if (!byKey.get(run.key).legs) comeIn(run, true); warmUp(run); });
        say('Ready…');
    };
    let pressedAt = -Infinity;
    // The first press skips the introduction, the next one the race. A double press counts once.
    const skip = (event) => {
        event.preventDefault();
        event.stopPropagation();
        const now = performance.now();
        if (now - pressedAt < 800) return;
        pressedAt = now;
        if (whole && clock < startsAt) toTheStart();
        else end('skipped');
    };
    const { signal } = listeners;
    root.addEventListener('click', skip, { capture: true, signal });
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape') skip(event); }, { capture: true, signal });
    return { stop: (how = 'left') => end(how), finished };
}
