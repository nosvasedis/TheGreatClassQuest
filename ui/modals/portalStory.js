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
// Skip goes straight to the last frame, Esc and the cross leave; both stop music and timers.
// Story text: features/portalStoryCore.mjs. Clock and music: features/portalStage/portalTimeline.mjs.
// Styles: styles/portal_story.css, styles/portal_stage.css (lazy, with this module).
import { quietly } from '../../utils/runtimeMetrics.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import '../../styles/portal_story.css';
import { rankCrestSvg } from '../../features/questRankCrest.mjs';
import { heroTint } from '../../features/portalStoryCore.mjs';
import { TOKEN_RIMS } from '../../features/questArt/questCrests.mjs';
import { monthSprigSvg } from '../../features/questArt/mapTitle.mjs';
import { dressStage, lightNow, seaHtml, stageHtml, starFieldHtml, stillStage } from '../../features/portalStage/portalStage.js';
import { stageLayout } from '../../features/portalStage/portalStageCore.mjs';
import { FLIGHT_MS, arrivalGap, crossingGap, portalBeats, portalNotes } from '../../features/portalStage/portalTimeline.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';

const LEAVE_MS = 520;
let active = null;

function sfx(name, opts) {
    import('../../audio.js').then(({ playPortalSfx }) => playPortalSfx?.(name, opts)).catch(quietly('ui/modals/portalStory.js'));
}

function heroFace(hero) {
    if (hero.avatar) return `<img src="${esc(hero.avatar)}" alt="" draggable="false" decoding="async" loading="eager">`;
    return `<span${heroFaceAttr(hero.id)} class="ps-hero__initial" style="--tint:${heroTint(hero.name)}">${esc(hero.name.charAt(0).toUpperCase() || '★')}</span>`;
}

const heroesHtml = (story) => story.heroes.shown.map((hero, i) => `<span class="ps-hero" style="--i:${i}"><span class="ps-hero__fly"><span class="ps-hero__pop"><span class="ps-hero__face">${heroFace(hero)}</span><span class="ps-hero__name">${esc(hero.name)}</span></span></span></span>`).join('');

function coinsHtml(story, tier) {
    if (story.variant !== 'open' || !(story.gold > 0) || tier !== 'full') return '';
    return `<span class="ps-coins" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<span class="ps-coin" style="--x:${3 + ((i * 37) % 94)}%;--i:${i}"><i class="fas fa-coins"></i></span>`).join('')}</span>`;
}

function card(cls, icon, small, big, text = '') {
    return `<li class="ps-card${cls ? ` ${cls}` : ''}">${icon}<span class="ps-card__copy"><small>${small}</small><b>${big}</b>${text ? `<em>${text}</em>` : ''}</span></li>`;
}
const badge = (icon) => `<span class="ps-card__icon"><i class="fas ${esc(icon)}" aria-hidden="true"></i></span>`;
const crest = (level) => `<span class="ps-card__crest">${rankCrestSvg(level)}</span>`;
const chips = (runes, lit) => `<span class="ps-chips">${runes.map((r) => `<span class="ps-chip${lit ? ' is-lit' : ''}"><i class="fas ${esc(r.icon)}" aria-hidden="true"></i>${esc(r.short)}</span>`).join('')}</span>`;
const button = (act, icon, label, main = false) => `<button type="button" class="ps-btn${main ? ' ps-btn--main' : ''}" data-ps="${act}"><i class="fas ${icon}" aria-hidden="true"></i>${label}</button>`;

/** The closing cards: what the class won or has (left), what comes next (right), and the ways on. */
function endHtml(story) {
    const again = button('replay', 'fa-rotate-right', 'Watch again');
    let left; let right; let ways;
    if (story.variant === 'open') {
        left = [
            story.growth ? card('', badge('fa-people-group'), 'Together', 'Every hero stepped through') : card('', crest(story.toLevel), 'New rank', esc(story.toRank.title), `Quest Level ${story.toRank.displayLevel}`),
            story.gold > 0
                ? card('ps-card--gold', badge('fa-coins'), 'Portal spoils', story.growth ? 'Gold for every hero' : `+${story.gold} Gold for every hero`)
                : story.growth ? '' : card('', badge('fa-people-group'), 'Stepped through together', `${story.heroes.total} ${story.heroes.total === 1 ? 'hero' : 'heroes'}`)
        ];
        right = [story.growth
            ? card('', badge('fa-road'), 'Next month', 'A new road begins', 'The Portal will be waiting for us.')
            : story.next
                ? card('', badge(story.next.icon), 'New at the next Portal', esc(story.next.name), esc(story.next.text))
                : card('', badge('fa-road'), 'Next month', 'A longer road', `The goal grows a little, and the Portal pays ${story.nextSpoils} Gold.`)];
        ways = again + button('close', 'fa-check', 'Onward!', true) + button('portal', 'fa-door-open', 'Open the Portal');
    } else {
        const guardian = story.variant === 'guardian';
        const lit = story.runes.filter((r) => r.met && r.id !== 'guardian');
        left = [
            guardian
                ? card('', badge('fa-dungeon'), "The Guardian's riddles", story.growth ? 'Answer them together' : `${story.guardianTest.toPass} of ${story.guardianTest.questions} right opens the gate`, 'One try each lesson day.')
                : card('', badge('fa-moon'), 'Still asleep', story.sleeping.length ? chips(story.sleeping, false) : 'A rune', esc(story.subtitle)),
            lit.length ? card('', badge('fa-gem'), 'Already glowing', chips(lit, true)) : ''
        ];
        right = [story.growth
            ? card('', badge('fa-cloud-sun'), 'Beyond the gate', 'The Crystal Sky', 'And Gold for every hero.')
            : card('', crest(story.toLevel), 'Beyond the gate', esc(story.toRank.title), `+${story.spoils} Gold for every hero`)];
        ways = again + (guardian ? button('guardian', 'fa-dungeon', 'Face the Guardian', true) : button('portal', 'fa-gem', 'See the runes', true)) + button('close', 'fa-check', 'Close');
    }
    return `
        <div class="ps-end" data-ps-end inert>
            <ul class="ps-cards ps-cards--l">${left.join('')}</ul>
            <ul class="ps-cards ps-cards--r">${right.join('')}</ul>
            <div class="ps-ways">${ways}</div>
        </div>`;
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
                <span class="ps-emblem"><span class="ps-emblem__fly"><span class="ps-emblem__pop"><span class="ps-emblem__medal"><b>${esc(story.logo)}</b><img src="${TOKEN_RIMS.gold}" alt="" draggable="false"></span><span class="ps-emblem__name">${esc(story.who)}</span></span></span></span>
                ${heroesHtml(story)}
            </div>
            <span class="ps-flash" aria-hidden="true"></span>
            <div class="ps-top">${topHtml(story)}</div>
            <p class="ps-line" aria-live="polite"><span data-ps-line></span></p>
            ${endHtml(story)}
            <button type="button" class="ps-skip" data-ps="skip">Skip<i class="fas fa-forward" aria-hidden="true"></i></button>
            <button type="button" class="ps-close" data-ps="close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <span class="ps-curtain" aria-hidden="true"></span>
        </section>`;
}

/** Puts everything in its place for this screen (features/portalStage/portalStageCore.mjs#stageLayout). */
function measure(frame) {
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

/** Plays one telling of the story in `host`. Returns { stop(), skip(), frame }. */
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
    const say = (index) => {
        const text = story.chapters[index];
        if (!text) return;
        // The old line leaves before the new one comes, so two never share the strip.
        const wait = line.textContent ? 260 : 0;
        line.classList.remove('is-in');
        later(() => { line.textContent = text; line.classList.add('is-in'); }, wait);
    };
    const enter = (chapter) => {
        frame.classList.add(chapter);
        const open = story.variant === 'open';
        if (chapter === (open ? 'is-ch1' : 'is-ch2')) stage.classList.add('is-lit');
        if (chapter === 'is-ch2') stage.classList.add(open ? 'is-open' : story.variant === 'guardian' ? 'is-guarded' : 'is-shut');
        if (chapter !== 'is-end') return;
        ended = true;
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
            const tick = () => { if (!music) return; music.at(performance.now() - zero); clock = requestAnimationFrame(tick); };
            tick();
        }).catch(quietly('ui/modals/portalStory.js'));
    };
    dressStage(frame, { light }).then(start);
    return {
        frame,
        skip,
        ended: () => ended,
        stop() { gone = true; timers.forEach(clearTimeout); timers.clear(); hush(0.4); }
    };
}

function close() {
    if (!active) return;
    const { host, telling, onKey, onResize, lastFocus } = active;
    active = null;
    telling.stop();
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    host.classList.add('is-leaving');
    host.inert = true;
    setTimeout(() => host.remove(), stillStage() ? 0 : LEAVE_MS);
    try { lastFocus?.focus?.({ preventScroll: true }); } catch (_) { /* gone */ }
}

/**
 * Opens the story. `story` comes from portalStoryCore.buildPortalStory.
 * @param {object} story
 * @param {object} [handlers] - { onPortal, onGuardian }
 */
export function openPortalStory(story, handlers = {}) {
    if (!story) return;
    if (active) close();
    const lastFocus = document.activeElement;
    const host = document.createElement('div');
    host.className = 'ps-host';
    document.body.appendChild(host);
    const own = { host, lastFocus, telling: play(host, story) };
    active = own;
    own.onKey = (event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
        if (event.key !== 'Tab') return;
        // Tab stays inside the scene.
        const stops = [...host.querySelectorAll('button')].filter((el) => !el.closest('[inert]') && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
        if (!stops.length) return;
        const at = stops.indexOf(document.activeElement);
        const next = stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length];
        event.preventDefault();
        next.focus({ preventScroll: true });
    };
    let resizeFrame = 0;
    own.onResize = () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => measure(own.telling.frame));
    };
    document.addEventListener('keydown', own.onKey, true);
    window.addEventListener('resize', own.onResize);
    host.addEventListener('click', (event) => {
        if (active !== own) return;
        const action = event.target.closest('[data-ps]')?.dataset.ps;
        if (action === 'close') close();
        else if (action === 'skip') own.telling.skip();
        else if (action === 'replay') {
            own.telling.stop();
            own.telling = play(host, story);
            host.querySelector('.ps-skip')?.focus({ preventScroll: true });
        } else if (action === 'portal') { close(); handlers.onPortal?.(); }
        else if (action === 'guardian') { close(); handlers.onGuardian?.(); }
    });
    host.querySelector('.ps-skip')?.focus({ preventScroll: true });
}

export function closePortalStory() {
    close();
}
