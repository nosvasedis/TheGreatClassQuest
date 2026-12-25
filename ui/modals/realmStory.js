// ui/modals/realmStory.js
// The Road story: play on a realm's arrival card. The card's window grows until the living map
// fills the screen (the same land, month, hour and weather as the Team Quest map), the camera goes
// back to the village where the month began, and the class's medallion walks the road up to the
// new realm: lanterns light as it passes, the clouds over each realm part, the crests of the road
// wake one by one. The new realm's crest rises, the whole class gathers on the clouds before it,
// and the cards say what the journal stamped and what comes next.
//
// Cheap on purpose: the whole walk is two animations made ahead (the camera and the medallion,
// features/realmStoryCore.mjs#walkFrames), moved by the compositor. The land is one painted
// picture. Weaker laptops rest the decoration; reduced motion shows the last picture.
// How the scene opens, closes and leads on: questScene.js. Styles: styles/portal_story.css
// (shared) and styles/realm_story.css.
import { quietly } from '../../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import '../../styles/milestone_window.css';
import '../../styles/portal_stage.css';
import '../../styles/realm_story.css';
import { REALM_CRESTS, PORTAL_SWIRL } from '../../features/questArt/questCrests.mjs';
import { monthSprigSvg } from '../../features/questArt/mapTitle.mjs';
import { lookOf, monthLookFor } from '../../features/questWorld/monthLook.mjs';
import { PORTAL, WORLD_H, WORLD_W } from '../../features/questWorld/worldGeometry.mjs';
import { footstepPlan } from '../../features/questWorld/mapJourney.mjs';
import { seaHtml, stillStage } from '../../features/portalStage/portalStage.js';
import { FLIGHT_MS, arrivalGap } from '../../features/portalStage/portalTimeline.mjs';
import { realmClock, realmNotes, walkFrames, whenAtProgress, worldCues } from '../../features/realmStoryCore.mjs';
import { sealHtml, windowHtml } from './realmWindowView.mjs';
import { emblemHtml, heroesHtml, measure as measureStage } from './portalStory.js';
import { chromeHtml, closeQuestScene, endHtml, openQuestScene, storyCard as card, storyTeller, wayButton as button } from './questScene.js';

/** The map hangs at once when its picture is kept; a slow laptop starts under its sky and the land comes a moment later. */
const PATIENCE_MS = 2600;
/** On a big or sharp screen the land is painted finer, but only when that picture is ready (realmBanner.js asks for it ahead). */
const FINE = 1.6;

const STOPS = [['bronze', 'Bronze Meadows'], ['silver', 'Silver Peaks'], ['gold', 'Golden Citadel'], ['crystal', 'Crystal Realm'], ['portal', 'The Portal']];
const crestOf = (id) => REALM_CRESTS[id] || PORTAL_SWIRL.open;

function roadHtml(story) {
    const last = STOPS.findIndex(([id]) => id === story.realm.id);
    return `<ol class="rdt-road" aria-hidden="true">${STOPS.map(([id], i) => `<li class="${i === 0 ? 'is-lit' : ''}${i > last ? ' is-ahead' : ''}" data-rdt-stop="${id}"><img src="${crestOf(id)}" alt="" draggable="false"></li>`).join('')}</ol>`;
}

function stepsHtml(story, clock, tier) {
    return footstepPlan(0, story.standsAt, { spacing: tier === 'full' ? 1.6 : 2.6, max: tier === 'full' ? 48 : 26, stride: 4.5 })
        .map(({ x, y, angle, side, share }) => `<i class="rdt-step${side < 0 ? ' is-left' : ''}" style="left:${x}px;top:${y}px;--turn:${angle}deg;--at:${whenAtProgress(clock, share * story.standsAt)}ms"></i>`).join('');
}

function closingHtml(story) {
    const { realm, next } = story;
    const crest = (id) => `<span class="ps-card__crest"><img src="${crestOf(id)}" alt="" draggable="false"></span>`;
    const left = [
        card('', crest(realm.id), 'A new realm', esc(realm.label), story.percent === null ? esc(story.cheer) : `${story.percent}% of the month's goal`),
        card('rdt-stamped', `<span class="rdt-stamp" aria-hidden="true"><img src="${crestOf(realm.id)}" alt="" draggable="false"></span>`, 'Map Journal', story.day ? `Stamped on ${esc(story.day)}` : 'Stamped in our journal')
    ];
    const right = [card('', crest(next.id), 'Next on the road', esc(next.label), next.starsNeeded > 0 ? `${next.starsNeeded}★ more and we are there.` : 'Every star takes us closer.')];
    return endHtml({ left, right, ways: button('replay', 'again', 'Watch again') + button('map', 'map', 'On to the map!', true) + button('journal', 'journal', 'Map Journal') });
}

export function realmStoryHtml(story, { tier = 'full', fine = false } = {}) {
    const clock = realmClock(story);
    const count = story.heroes.shown.length;
    const sprig = `<span class="ps-top__sprig">${monthSprigSvg()}</span>`;
    const party = { id: 'mine', name: story.who, logo: story.logo, progress: 0 };
    return `
        <section class="ps-frame rdt rdt--${story.realm.id}${fine ? ' is-fine' : ''}" data-tier="${tier}" role="dialog" aria-modal="true" aria-label="${esc(story.headline)} ${esc(story.realm.named)}"
                 style="--arrive:${arrivalGap(count)}ms;--flight:${FLIGHT_MS}ms;--count:${count};--fine:${fine ? FINE : 1};--there:${clock.arrive}ms">
            <div class="rdt-world">${windowHtml([])}</div>
            <div class="rdt-tokens" data-rdt-party><div class="rdt-steps">${stepsHtml(story, clock, tier)}</div><span class="ro-token is-mine rdt-token" data-rdt-token><span class="rdt-token__shade"></span>${sealHtml(party, 1)}<b>${esc(story.who)}</b></span></div>
            <span class="rdt-glow" aria-hidden="true"></span>
            <div class="rdt-sea" aria-hidden="true">${seaHtml()}</div>
            <div class="ps-crest rdt-crest" aria-hidden="true"><span class="ps-crest__rays"></span><span class="ps-crest__glow"></span><span class="ps-crest__mark"><img src="${crestOf(story.realm.id)}" alt="" draggable="false"></span></div>
            <div class="ps-crowd" aria-hidden="true">${emblemHtml(story)}${heroesHtml(story)}</div>
            <div class="ps-top">
                <div class="ps-top__set ps-top__set--from"><p>${story.growth ? 'Our road this month' : esc(story.who)}</p><h2>${sprig}${esc(lookOf(monthLookFor(Date.now())).chapter)}${sprig}</h2></div>
                <div class="ps-top__set ps-top__set--to"><p>${esc(story.headline)} the</p><h2><span class="rdt-seat" data-rdt-seat></span>${esc(story.title)}</h2></div>
            </div>
            ${roadHtml(story)}
            <p class="ps-line" aria-live="polite"><span data-ps-line></span></p>
            ${closingHtml(story)}${chromeHtml()}
        </section>`;
}

/** Hangs the living map in the frame. Resolves with its scene (or null), painted if it comes in time. */
async function hangWorld(frame, { tier, fine, alive }) {
    const map = frame.querySelector('[data-ro-map]');
    if (fine) {
        const swirl = map.querySelector('.ro-vortex');
        swirl.style.left = `${(PORTAL.x / WORLD_W) * 100}%`;
        swirl.style.top = `${(PORTAL.y / WORLD_H) * 100}%`;
    }
    const { mountQuestWorld } = await import('../../features/questWorld/worldScene.js');
    if (!alive()) return null;
    const scene = mountQuestWorld(map, { tier });
    scene?.easePainter(true);
    const shown = Promise.resolve(scene?.ready).then(() => { if (alive()) frame.querySelector('[data-ro-window]').classList.add('is-painted'); });
    await Promise.race([shown, new Promise((resolve) => { setTimeout(resolve, PATIENCE_MS); })]);
    return scene;
}

/** One telling of the story in `host`, in the shape questScene.js plays. */
function play(host, story, { fine }) {
    const tier = stillStage() ? 'still' : story.lite ? 'lite' : 'full';
    host.innerHTML = realmStoryHtml(story, { tier, fine });
    const frame = host.querySelector('.ps-frame');
    const camera = frame.querySelector('[data-ro-camera]');
    const token = frame.querySelector('[data-rdt-token]');
    // The class walks inside the world, under its weather.
    const front = frame.querySelector('[data-quest-world-front]');
    front.parentNode.insertBefore(frame.querySelector('[data-rdt-party]'), front);
    const clock = realmClock(story);
    const timers = new Set();
    let scene = null;
    let walk = [];
    let gone = false;
    let begun = false;
    let ended = false;
    let music = null;
    let tick = 0;

    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!gone) fn(); }, ms); timers.add(id); };
    const hush = (fade) => { cancelAnimationFrame(tick); music?.stop(fade); music = null; };
    const say = storyTeller(frame.querySelector('[data-ps-line]'), later);

    /** Makes the walk for this size of screen, and stands it where the last one was. */
    const layOut = () => {
        measureStage(frame);
        const W = frame.clientWidth;
        const H = frame.clientHeight;
        if (!W || !H) return;
        // The crest's place beside the title, and its first place before the realm.
        const seat = frame.querySelector('[data-rdt-seat]');
        const place = { x: seat.offsetWidth / 2, y: seat.offsetHeight / 2 };
        for (let el = seat; el && el !== frame; el = el.offsetParent) { place.x += el.offsetLeft; place.y += el.offsetTop; }
        const ring = Number.parseFloat(frame.style.getPropertyValue('--ring-px')) || 1;
        const heart = Number.parseFloat(frame.style.getPropertyValue('--heart')) || 0;
        frame.style.setProperty('--home-x', `${(place.x - W / 2).toFixed(1)}px`);
        frame.style.setProperty('--home-y', `${(place.y - heart).toFixed(1)}px`);
        frame.style.setProperty('--home-s', (seat.offsetWidth / (ring * 2.7) || 0.2).toFixed(4));

        const at = walk[0]?.currentTime ?? 0;
        const playing = walk[0]?.playState === 'running';
        walk.forEach((animation) => animation.cancel());
        const frames = walkFrames(story, clock, W, H);
        const size = tier === 'full' ? 1 : 0.94;
        walk = [
            camera.animate(frames.map(({ offset, camera: c }) => ({ offset, transform: `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) scale(${c.scale.toFixed(4)})` })), { duration: clock.gather, fill: 'both' }),
            // The medallion keeps its size however close the camera is.
            token.animate(frames.map(({ offset, camera: c, token: t }) => ({ offset, transform: `translate(${t.x.toFixed(1)}px, ${(t.y - t.hop).toFixed(1)}px) scale(${(size / c.scale).toFixed(4)})` })), { duration: clock.gather, fill: 'both' })
        ];
        walk.forEach((animation) => { animation.pause(); animation.currentTime = at; if (playing) animation.play(); });
    };

    const light = (id) => frame.querySelector(`[data-rdt-stop="${id}"]`)?.classList.add('is-lit');
    const enter = (chapter) => {
        frame.classList.add(chapter);
        if (chapter !== 'is-end') return;
        ended = true;
        const end = frame.querySelector('[data-ps-end]');
        end.inert = false;
        end.querySelector('.ps-btn--main')?.focus({ preventScroll: true });
    };
    const skip = () => {
        if (ended || gone) return;
        timers.forEach(clearTimeout);
        timers.clear();
        hush(0.25);
        frame.classList.add('is-live', 'is-skipped');
        walk.forEach((animation) => { animation.currentTime = clock.gather; animation.pause(); });
        scene?.setExplored(story.standsAt);
        story.passed.forEach(({ id }) => light(id));
        clock.beats.forEach(({ chapter }) => enter(chapter));
        if (tier !== 'still') import('../../audio.js').then(({ playRealmSfx }) => playRealmSfx(story.realm.id, { arriveAt: 0.1 })).catch(quietly('ui/modals/realmStory.js'));
    };
    const begin = () => {
        if (gone || begun || ended) return;
        begun = true;
        frame.classList.add('is-live');
        if (tier === 'still') { skip(); return; }
        const zero = performance.now();
        walk.forEach((animation) => animation.play());
        clock.beats.forEach(({ at, chapter, line }) => later(() => { enter(chapter); say(line); }, at));
        worldCues(story, clock).forEach(({ at, progress, realm }) => later(() => {
            scene?.setExplored(progress, { animate: true });
            if (!realm) return;
            light(realm);
            scene?.celebrateRealm(progress);
        }, at));
        import('../../audio.js').then(async ({ ensureAudioReady, playJourneyMusic }) => {
            if (!await ensureAudioReady() || gone || ended) return;
            music = playJourneyMusic(realmNotes(story, clock));
            const beat = () => { if (!music) return; music.at(performance.now() - zero); tick = requestAnimationFrame(beat); };
            beat();
        }).catch(quietly('ui/modals/realmStory.js'));
    };

    layOut();
    return {
        frame,
        anchor: '[data-ro-camera]',
        ready: hangWorld(frame, { tier, fine, alive: () => !gone })
            .then((mounted) => {
                if (gone) { mounted?.destroy(); return; }
                scene = mounted;
                // The clouds of the scene are the map's own; they are far below until the class gathers.
                scene?.dress(frame.querySelector('.rdt-sea'));
                scene?.setExplored(0);
                if (ended) scene?.setExplored(story.standsAt);
            }, (error) => console.warn('The Road story plays without its map:', error)),
        begin,
        skip,
        ended: () => ended,
        measure: layOut,
        stop() {
            gone = true;
            timers.forEach(clearTimeout);
            timers.clear();
            hush(0.4);
            walk.forEach((animation) => animation.pause());
            scene?.easePainter(false);
            scene?.destroy();
        }
    };
}

/**
 * Opens the story. `story` comes from realmStoryCore.buildRealmStory.
 * @param {object} story
 * @param {object} [o]
 * @param {object} [o.ways] - what the buttons lead to: { map, journal } (questScene.js)
 * @param {HTMLElement} [o.card] - the arrival card that opened it
 * @param {boolean} [o.fine] - the finer picture of the land is ready
 */
export function openRealmStory(story, { ways = {}, card: from = null, fine = false } = {}) {
    if (!story) return Promise.resolve();
    return openQuestScene({ play: (host) => play(host, story, { fine }), ways, card: from });
}

export const closeRealmStory = closeQuestScene;
