// ui/modals/portalStory.js
// The Portal story: a full-screen scene opened from the Portal banner (or its notification),
// made for the projector. It plays on the Portal's own stage (features/portalStage/*): the
// floating isle and the stone gate of the Team Quest map, under this hour's sky.
//  - open (the class stepped through): the heroes gather in two wings with their emblem on the
//    path between them, the rune stones on the arch light one by one, the gate wakes, and hero
//    after hero flies into the light, the emblem last. They come out in the Crystal Sky under
//    their new rank's crest; Gold falls and the cards tell the spoils and what comes next;
//  - sealed / guardian (stars full, the Portal still closed): they gather before the veiled gate,
//    the lit runes glow and the sleeping ones stir (or the Guardian appears in the gateway), and
//    the cards say what still opens it.
// Growth leagues see the same story without ranks, levels or counts (story.growth).
// Weaker laptops (detectLowPowerTier) rest the decoration; reduced motion shows the last frame.
// How the scene opens, closes and leads on: questScene.js.
// Story text: features/portalStoryCore.mjs. Clock and music: features/portalStage/portalTimeline.mjs.
// Styles: styles/portal_story.css (with questScene.js), styles/portal_stage.css.
import { quietly } from '../../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { rankCrestSvg } from '../../features/questRankCrest.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { heroTint } from '../../features/portalStoryCore.mjs';
import { TOKEN_RIMS } from '../../features/questArt/questCrests.mjs';
import { monthSprigSvg } from '../../features/questArt/mapTitle.mjs';
import { dressStage, lightNow, seaHtml, stageHtml, starFieldHtml, stillStage } from '../../features/portalStage/portalStage.js';
import { stageLayout } from '../../features/portalStage/portalStageCore.mjs';
import { FLIGHT_MS, arrivalGap, crossingGap, portalBeats, portalNotes } from '../../features/portalStage/portalTimeline.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';
import { chromeHtml, closeQuestScene, endHtml, openQuestScene, signBadge, storyCard as card, storyTeller, wayButton as button } from './questScene.js';

function sfx(name, opts) {
    import('../../audio.js').then(({ playPortalSfx }) => playPortalSfx?.(name, opts)).catch(quietly('ui/modals/portalStory.js'));
}

function heroFace(hero) {
    if (hero.avatar) return `<img src="${esc(hero.avatar)}" alt="" draggable="false" decoding="async" loading="eager">`;
    return `<span${heroFaceAttr(hero.id)} class="ps-hero__initial" style="--tint:${heroTint(hero.name)}">${esc(hero.name.charAt(0).toUpperCase() || '★')}</span>`;
}

export const heroesHtml = (story) => story.heroes.shown.map((hero, i) => `<span class="ps-hero" style="--i:${i}"><span class="ps-hero__fly"><span class="ps-hero__pop"><span class="ps-hero__face">${heroFace(hero)}</span><span class="ps-hero__name">${esc(hero.name)}</span></span></span></span>`).join('');

/** The class's own medallion, with its name. */
export const emblemHtml = (story) => `<span class="ps-emblem"><span class="ps-emblem__fly"><span class="ps-emblem__pop"><span class="ps-emblem__medal"><b>${esc(story.logo)}</b><img src="${TOKEN_RIMS.gold}" alt="" draggable="false"></span><span class="ps-emblem__name">${esc(story.who)}</span></span></span></span>`;

function coinsHtml(story, tier) {
    if (story.variant !== 'open' || !(story.gold > 0) || tier !== 'full') return '';
    return `<span class="ps-coins" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<span class="ps-coin" style="--x:${3 + ((i * 37) % 94)}%;--i:${i}">${GOLD_COIN_HTML}</span>`).join('')}</span>`;
}

const badge = (icon) => `<span class="ps-card__icon"><i class="fas ${esc(icon)}" aria-hidden="true"></i></span>`;
const crest = (level) => `<span class="ps-card__crest">${rankCrestSvg(level)}</span>`;
const chips = (runes, lit) => `<span class="ps-chips">${runes.map((r) => `<span class="ps-chip${lit ? ' is-lit' : ''}"><i class="fas ${esc(r.icon)}" aria-hidden="true"></i>${esc(r.short)}</span>`).join('')}</span>`;

/** The closing cards: what the class won or has (left), what comes next (right), and the ways on. */
function closingHtml(story) {
    const again = button('replay', 'again', 'Watch again');
    let left; let right; let ways;
    if (story.variant === 'open') {
        left = [
            story.growth ? card('', signBadge('together'), 'Together', 'Every hero stepped through') : card('', crest(story.toLevel), 'New rank', esc(story.toRank.title), `Quest Level ${story.toRank.displayLevel}`),
            story.gold > 0
                ? card('ps-card--gold', `<span class="ps-card__icon">${GOLD_COIN_HTML}</span>`, 'Portal spoils', story.growth ? 'Gold for every hero' : `+${story.gold} Gold for every hero`)
                : story.growth ? '' : card('', signBadge('together'), 'Stepped through together', `${story.heroes.total} ${story.heroes.total === 1 ? 'hero' : 'heroes'}`)
        ];
        right = [story.growth
            ? card('', signBadge('map'), 'Next month', 'A new road begins', 'The Portal will be waiting for us.')
            : story.next
                ? card('', badge(story.next.icon), 'New at the next Portal', esc(story.next.name), esc(story.next.text))
                : card('', signBadge('map'), 'Next month', 'A longer road', `The goal grows a little, and the Portal pays ${story.nextSpoils} Gold.`)];
        ways = again + button('map', 'map', 'On to the map!', true) + button('portal', 'gate', 'The Portal');
    } else {
        const guardian = story.variant === 'guardian';
        const lit = story.runes.filter((r) => r.met && r.id !== 'guardian');
        left = [
            guardian
                ? card('', signBadge('gate'), "The Guardian's riddles", story.growth ? 'Answer them together' : `${story.guardianTest.toPass} of ${story.guardianTest.questions} right opens the gate`, 'One try each lesson day.')
                : card('', signBadge('rune'), 'Still asleep', story.sleeping.length ? chips(story.sleeping, false) : 'A rune', esc(story.subtitle)),
            lit.length ? card('', signBadge('star'), 'Already glowing', chips(lit, true)) : ''
        ];
        right = [story.growth
            ? card('', signBadge('gate'), 'Beyond the gate', 'The Crystal Sky', 'And Gold for every hero.')
            : card('', crest(story.toLevel), 'Beyond the gate', esc(story.toRank.title), `+${story.spoils} Gold for every hero`)];
        ways = again + (guardian ? button('guardian', 'gate', 'Face the Guardian', true) : button('portal', 'rune', 'See the runes', true)) + button('map', 'map', 'The map');
    }
    return endHtml({ left, right, ways });
}

/** The two titles of a scene: who came, and what came of it. */
function topHtml(story) {
    const sprig = `<span class="ps-top__sprig">${monthSprigSvg()}</span>`;
    const small = story.growth ? esc(story.who) : `${rankCrestSvg(story.fromLevel)}<span>${esc(story.fromRank.title)} · Quest Level ${story.fromRank.displayLevel}</span>`;
    const from = `<div class="ps-top__set ps-top__set--from"><p>${small}</p><h2>${sprig}The Crystal Portal${sprig}</h2></div>`;
    const over = story.variant !== 'open' ? small : story.growth ? esc(story.who) : `<span>New rank · Quest Level ${story.toRank.displayLevel}</span>`;
    return `${from}<div class="ps-top__set ps-top__set--to"><p>${over}</p><h2>${esc(story.title)}</h2></div>`;
}

const BEYOND_ISLES = [['west', 'l1'], ['far', 'l2'], ['east', 'r1'], ['north', 'r2']];
function beyondHtml(story) {
    if (story.variant !== 'open') return '';
    const prop = (name) => `<img data-qw-prop="${name}" alt="" draggable="false" decoding="async">`;
    return `
        <div class="ps-beyond" aria-hidden="true">
            ${starFieldHtml()}
            <span class="ps-beyond__aurora">${prop('sky-aurora')}</span>
            ${BEYOND_ISLES.map(([name, at]) => `<span class="ps-beyond__isle ps-beyond__isle--${at}">${prop(`sky-${name}`)}</span>`).join('')}
            ${seaHtml()}
            <div class="ps-crest"><span class="ps-crest__rays"></span><span class="ps-crest__glow"></span>
                <span class="ps-crest__mark">${story.growth ? `<span class="ps-crest__logo"><b>${esc(story.logo)}</b><img src="${TOKEN_RIMS.gold}" alt=""></span>` : rankCrestSvg(story.toLevel)}</span></div>
        </div>`;
}

export function portalStoryHtml(story, tier = 'full', light = 'night') {
    const count = story.heroes.shown.length;
    return `
        <section class="ps-frame ps--${story.variant}" data-tier="${tier}" role="dialog" aria-modal="true" aria-label="${esc(story.headline)}"
                 style="--arrive:${arrivalGap(count)}ms;--cross:${crossingGap(count)}ms;--flight:${FLIGHT_MS}ms;--count:${count}">
            ${stageHtml({ light, tier, runes: story.runes, guardian: story.variant === 'guardian' })}
            ${beyondHtml(story)}
            ${coinsHtml(story, tier)}
            <div class="ps-crowd" aria-hidden="true">
                ${emblemHtml(story)}${heroesHtml(story)}
            </div>
            <span class="ps-flash" aria-hidden="true"></span>
            <div class="ps-top">${topHtml(story)}</div>
            <p class="ps-line" aria-live="polite"><span data-ps-line></span></p>
            ${closingHtml(story)}${chromeHtml()}
        </section>`;
}

/** Puts everything in its place for this screen (features/portalStage/portalStageCore.mjs#stageLayout). */
export function measure(frame) {
    const W = frame.clientWidth;
    const H = frame.clientHeight;
    if (!W || !H) return;
    const heroes = [...frame.querySelectorAll('.ps-hero')];
    const at = stageLayout(W, H, heroes.length);
    const px = (value) => `${value.toFixed(1)}px`;
    [['--gate', at.gate], ['--heart', at.heartY], ['--ring-px', at.ring], ['--top', at.top], ['--emblem', at.emblem], ['--emblem-y', at.emblemY], ['--face', at.size],
        ['--side', W / 2 - at.ring * 1.5]].forEach(([name, value]) => frame.style.setProperty(name, px(value)));
    frame.dataset.cards = at.sheet ? 'sheet' : 'sides';
    frame.dataset.names = at.names ? '1' : '0';
    heroes.forEach((hero, i) => {
        const spot = at.spots[i];
        hero.style.setProperty('--x', px(spot.x));
        hero.style.setProperty('--y', px(spot.y));
        hero.style.setProperty('--fx', px(-spot.x));
        hero.style.setProperty('--fy', px(at.heartY - spot.y));
        hero.style.setProperty('--from', spot.x < 0 ? '-1' : '1');
    });
}

/** One telling of the story in `host`, in the shape questScene.js plays. */
function play(host, story) {
    const tier = stillStage() ? 'still' : story.lite ? 'lite' : 'full';
    const light = lightNow();
    host.innerHTML = portalStoryHtml(story, tier, light);
    const frame = host.querySelector('.ps-frame');
    const stage = frame.querySelector('.pt-stage');
    const line = frame.querySelector('[data-ps-line]');
    const beats = portalBeats(story);
    const timers = new Set();
    let gone = false;
    let ended = false;
    let music = null;
    let clock = 0;
    measure(frame);

    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!gone) fn(); }, ms); timers.add(id); };
    const hush = (fade) => { cancelAnimationFrame(clock); music?.stop(fade); music = null; };
    const tell = storyTeller(line, later);
    const say = (index) => tell(story.chapters[index]);
    const enter = (chapter) => {
        frame.classList.add(chapter);
        const open = story.variant === 'open';
        if (chapter === (open ? 'is-ch1' : 'is-ch2')) stage.classList.add('is-lit');
        if (chapter === 'is-ch2') stage.classList.add(open ? 'is-open' : story.variant === 'guardian' ? 'is-guarded' : 'is-shut');
        if (chapter !== 'is-end') return;
        ended = true;
        // Every score event has already been queued by the closing beat. Let the final sound
        // ring out unchanged, but stop polling the clock; closing will still fade it.
        cancelAnimationFrame(clock);
        const end = frame.querySelector('[data-ps-end]');
        end.inert = false;
        end.querySelector('.ps-btn--main')?.focus({ preventScroll: true });
        // The stage under the Crystal Sky is out of sight: it stops turning.
        if (open) later(() => stage.classList.add('is-away'), 1200);
    };
    const skip = () => {
        if (ended || gone) return;
        timers.forEach(clearTimeout);
        timers.clear();
        hush(0.25);
        frame.classList.add('is-live', 'is-skipped');
        beats.forEach(({ chapter }) => enter(chapter));
        if (tier !== 'still') sfx(story.variant === 'open' ? 'crest' : story.variant === 'guardian' ? 'guardian' : 'sealed');
    };
    const start = () => {
        if (gone || ended) return;
        frame.classList.add('is-live');
        if (tier === 'still') { skip(); return; }
        beats.forEach(({ at, chapter, line: index }) => later(() => { enter(chapter); if (index !== null) say(index); }, at));
        if (story.variant === 'open' && story.gold > 0) later(() => sfx('gold'), beats.find((b) => b.chapter === 'is-ch6').at + 300);
        const zero = performance.now();
        import('../../audio.js').then(async ({ ensureAudioReady, playJourneyMusic }) => {
            if (!await ensureAudioReady() || gone || ended) return;
            music = playJourneyMusic(portalNotes(story, beats));
            const tick = () => { if (!music || gone || ended) return; music.at(performance.now() - zero); clock = requestAnimationFrame(tick); };
            tick();
        }).catch(quietly('ui/modals/portalStory.js'));
    };
    return {
        frame,
        anchor: '[data-pt-gate]',
        ready: dressStage(frame, { light }),
        begin: start,
        skip,
        ended: () => ended,
        measure: () => measure(frame),
        stop() { gone = true; timers.forEach(clearTimeout); timers.clear(); hush(0.4); }
    };
}

/**
 * Opens the story. `story` comes from portalStoryCore.buildPortalStory.
 * @param {object} story
 * @param {object} [o]
 * @param {object} [o.ways] - what the buttons lead to: { map, portal, guardian } (questScene.js)
 * @param {HTMLElement} [o.card] - the banner that opened it
 */
export function openPortalStory(story, { ways = {}, card: from = null } = {}) {
    if (!story) return Promise.resolve();
    return openQuestScene({ play: (host) => play(host, story), ways, card: from });
}

export const closePortalStory = closeQuestScene;
