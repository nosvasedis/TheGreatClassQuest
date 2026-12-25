// ui/modals/prodigyHallView.js: the drawing of the Hall of Prodigies (no state, no DOM access).
// A marble gallery high in the castle. Every month has an arch of its own that opens on the land as it is in
// that month, under a garland of what grows then; its Prodigy looks out of a gold frame in the middle.
// Pictures: tools/prodigy-art. Behaviour: ui/modals/prodigyHall.js. The guidebook draws from here too.
import { heroFaceAttr } from '../core/heroFace.mjs';
import { powerIconHtml, isPower } from '../powerIcons.mjs';
import { charmHtml } from '../../features/homeCharms.mjs';
import { classIconBody } from '../classIcons/index.mjs';
import { legendaryArtSvg } from '../../features/legendaryArt.mjs';
import { villagePicture } from '../../features/homeVillagePicture.mjs';
import { villageSrc } from '../../features/homeVillageArt.js';
import { crownStory, joinNames, prodigyHonour, starReasons } from '../../features/prodigyYearCore.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';

const art = (name) => new URL(`../../assets/prodigy-hall/${name}.avif`, import.meta.url).href;
const LIGHTS = { dawn: 'golden', day: 'day', golden: 'golden', twilight: 'night', night: 'night' };
/** The order of the little views in months-*.avif. */
const VIEWS = ['september', 'october', 'november', 'december', 'january', 'february', 'march', 'april', 'may', 'june', 'summer'];
/** What drifts past the arch in each month: a shape and its colours. */
const DRIFT = {
    september: ['leaf', '#c9a53a', '#87a843'], october: ['leaf', '#e8862e', '#c93f2c'], november: ['leaf', '#a5622f', '#c98a3a'],
    december: ['flake', '#ffffff', '#ffffff'], january: ['flake', '#ffffff', '#e4f2ff'], february: ['petal', '#ffd3e4', '#ffffff'],
    march: ['petal', '#ffffff', '#ffe9f1'], april: ['petal', '#ffb4d0', '#ffd3e4'], may: ['petal', '#ee4b3b', '#ffffff'],
    june: ['mote', '#ffe58a', '#fff6c8'], summer: ['mote', '#ffe58a', '#ffd0ea']
};
/** The drawing for each thing a star can be given for (the four powers have their own). */
const REASON_CHARMS = {
    correction: 'quill', welcome_back: 'lantern', story_weaver: 'book', vanishing_hoard: 'chest', torn_map: 'compass', round_table: 'shields',
    scholar_s_bonus: 'scroll', teacher_boon: 'gift', peer_boon: 'heart', pathfinder_map: 'flags', quiz_of_the_week: 'question', wheel_fortune: 'dice',
    wheel_curse: 'dice', marked_present: 'calendar', excellence: 'medal', special_quest: 'jewels', quiet_dragon: 'egg', showdown: 'swords', ember_oath: 'flame'
};

/** Every picture one month's arch needs, for a light of the live sky ('dawn', 'day', 'golden', 'twilight', 'night'). */
export function prodigyPictures(month, wxLight = 'day') {
    const light = LIGHTS[wxLight] || 'day';
    const village = villagePicture(month, light);
    const look = village.slice(0, village.lastIndexOf('-'));
    const lamp = light === 'night' ? 'night' : 'day';
    return {
        light, look,
        land: villageSrc('realm', village), bay: art(`bay-${light}`), garland: art(`garland-${look}-${lamp}`),
        stand: art(`stand-${lamp}`), pillar: art(`pillar-${lamp}`), months: art(`months-${light}`)
    };
}

/* ── small pieces ────────────────────────────────────────────────────────── */

function faceHtml(hero, cls) {
    if (hero.avatar) return `<img class="${cls}" src="${esc(hero.avatar)}" alt="" decoding="async" draggable="false">`;
    const initial = Array.from(String(hero.name || '?').trim())[0]?.toUpperCase() || '?';
    return `<span${heroFaceAttr(hero.id)} class="${cls} pgy-letter" aria-hidden="true">${esc(initial)}</span>`;
}

function reasonHtml({ key, label, stars }, i, growth) {
    const icon = isPower(key) ? powerIconHtml(key) : charmHtml(REASON_CHARMS[key] || 'star', { cls: 'pgy-charm' });
    return `<li style="--k:${i}">${icon}<span>${esc(label)}</span>${growth ? '' : `<b>${Math.round(stars * 10) / 10}</b>`}</li>`;
}

function reasonsHtml(logs, { growth, limit }) {
    const all = starReasons(logs);
    if (!all.length) return '';
    const more = all.slice(limit);
    return `<ul class="pgy-reasons">${all.slice(0, limit).map((r, i) => reasonHtml(r, i, growth)).join('')}${more.length ? `<li class="is-more" title="${esc(more.map((r) => r.label).join(', '))}">and ${more.length} more</li>` : ''}</ul>`;
}

function treasureArt(item) {
    const relic = legendaryArtSvg(item.id, { className: 'pgy-item__art' });
    if (relic) return relic;
    if (item.image) return `<img class="pgy-item__art" src="${esc(item.image)}" alt="" loading="lazy" decoding="async">`;
    const drawn = classIconBody(item.icon);
    return drawn ? `<svg class="pgy-item__art" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${drawn}</svg>` : charmHtml('gift', { cls: 'pgy-item__art' });
}

function treasuresHtml(inventory, limit) {
    const kinds = new Map();
    (inventory || []).filter(Boolean).forEach((item) => {
        const key = `${item.id || ''}|${item.name || ''}`;
        const kind = kinds.get(key);
        if (kind) kind.count += 1; else kinds.set(key, { item, count: 1 });
    });
    const all = [...kinds.values()];
    if (!all.length) return '';
    const words = ({ item, count }) => `${item.name || 'Treasure'}${count > 1 ? ` ×${count}` : ''}`;
    const rest = all.slice(limit);
    return `
        <section class="pgy-part"><h4>Treasures in the Satchel</h4>
            <ul class="pgy-items">${all.slice(0, limit).map((kind) => `<li title="${esc(words(kind))}">${treasureArt(kind.item)}${kind.count > 1 ? `<b aria-hidden="true">${kind.count}</b>` : ''}<span class="sr-only">${esc(words(kind))}</span></li>`).join('')}${rest.length ? `<li class="is-more" title="${esc(rest.map(words).join(', '))}">+${rest.length}</li>` : ''}</ul>
        </section>`;
}

function crownsHtml(months, growth) {
    if (!months.length) return '';
    const title = growth || months.length === 1 ? 'Crowned this year' : `Crowned ${months.length} times this year`;
    return `<section class="pgy-part"><h4>${title}</h4><ul class="pgy-crowns">${months.map((m) => `<li${m.isHere ? ' class="is-here"' : ''}>${charmHtml('crown', { cls: 'pgy-charm' })}${esc(months.length > 2 ? m.name.slice(0, 3) : m.name)}</li>`).join('')}</ul></section>`;
}

function honourHtml(winner, { trialsKnown, growth }) {
    const honour = prodigyHonour(winner.stats?.academicAvg, trialsKnown);
    if (!honour) return '';
    const icon = { sage: 'scroll', learned: 'book', spirit: 'heart' }[honour.tone];
    const detail = growth && honour.tone !== 'spirit' ? 'Bright in written work' : honour.detail;
    return `<p class="pgy-honour pgy-honour--${honour.tone}">${charmHtml(icon, { cls: 'pgy-charm' })}<b>${honour.title}</b><span>${esc(detail)}</span></p>`;
}

function factsHtml({ stars, stats = {} }) {
    const fact = (value, label, charm) => `<li>${charmHtml(charm, { cls: 'pgy-charm' })}<b>${esc(value)}</b><span>${label}</span></li>`;
    const plural = (n, one, many) => (Number(n) === 1 ? one : many);
    const big = stats.count3 || 0;
    const kinds = stats.uniqueReasons || 0;
    return `<ul class="pgy-facts">
        ${fact(Math.round(stars * 10) / 10, plural(stars, 'Star', 'Stars'), 'star')}
        ${fact(big, plural(big, 'big award', 'big awards'), 'jewels')}
        ${fact(kinds, plural(kinds, 'kind of praise', 'kinds of praise'), 'bulb')}
    </ul>`;
}

/* ── the story beside the arch ───────────────────────────────────────────── */

function storyHtml(scene) {
    const { month, winners, ranked = [], logs = [], crownsById, inventoryById, growth, trialsKnown } = scene;
    const of = (map, id) => map?.get?.(id) || [];
    const logsOf = (id) => logs.filter((log) => log.studentId === id);
    const words = `<p class="pgy-story__lead">${esc(crownStory({ ranked, winners, monthName: month.name, growth }))}</p>`;
    if (winners.length === 1) {
        const [hero] = winners;
        const reasons = reasonsHtml(logsOf(hero.id), { growth, limit: 5 });
        return `
            <h3 class="pgy-story__month">Prodigy of ${esc(month.label)}</h3>
            ${words}
            ${growth ? '' : factsHtml(hero)}
            ${reasons ? `<section class="pgy-part"><h4>What the Stars were for</h4>${reasons}</section>` : ''}
            ${honourHtml(hero, { trialsKnown, growth })}
            <div class="pgy-pair">${crownsHtml(of(crownsById, hero.id), growth)}${treasuresHtml(of(inventoryById, hero.id), 8)}</div>`;
    }
    return `
        <h3 class="pgy-story__month">Co-Prodigies of ${esc(month.label)}</h3>
        ${words}
        ${growth ? '' : factsHtml(winners[0])}
        ${winners.map((hero) => `
            <article class="pgy-co">
                <h4 class="pgy-co__name"><span class="pgy-co__face">${faceHtml(hero, 'pgy-face')}</span>${esc(hero.name)}</h4>
                ${reasonsHtml(logsOf(hero.id), { growth, limit: 4 })}
                ${honourHtml(hero, { trialsKnown, growth })}
                <div class="pgy-pair">${crownsHtml(of(crownsById, hero.id), growth)}${treasuresHtml(of(inventoryById, hero.id), 5)}</div>
            </article>`).join('')}`;
}

const QUIET_WORDS = {
    loading: { title: '', text: 'Looking for the crown…' },
    'new-year': { title: 'The first crown is waiting', text: 'When the first month of school ends, its Prodigy will stand in this frame. Last year’s crowns stay in last year’s archive.' },
    quiet: { title: 'A quiet month', text: 'No Stars were given in this month, so its frame stays empty.' },
    'no-stars': { title: 'No crown this month', text: 'Nobody earned a Star in this month, so its frame stays empty.' },
    unread: { title: 'This month could not be read', text: 'The crown is safe. Check the connection and try again.' }
};

function quietHtml({ variant, month }) {
    const { title, text } = QUIET_WORDS[variant] || QUIET_WORDS.quiet;
    return `<p class="pgy-story__kicker">${variant === 'new-year' ? 'A new year begins' : 'Prodigy of the Month'}</p>
        <h3 class="pgy-story__month">${esc(month.label)}</h3>
        ${title ? `<p class="pgy-story__title">${title}</p>` : ''}<p class="pgy-story__lead">${text}</p>
        ${variant === 'unread' ? '<button type="button" class="gcq-btn gcq-btn--gold" data-prodigy-retry>Try again</button>' : ''}`;
}

/* ── one month of the gallery ────────────────────────────────────────────── */

function driftHtml(look) {
    const [kind, a, b] = DRIFT[look] || DRIFT.june;
    return `<div class="pgy-drift pgy-drift--${kind}" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--x:${(i * 37 + 8) % 97};--t:${9 + (i * 5) % 7};--d:${-((i * 23) % 14)};--s:${(0.6 + ((i * 7) % 6) / 8).toFixed(2)};--c:${i % 2 ? a : b}"></i>`).join('')}</div>`;
}

/**
 * One month: the view, the arch, the frames and the story.
 * scene: { month: { key, month (0-11), name, label }, light, variant ('crowned' or a QUIET_WORDS key), winners, ranked, logs,
 *          crownsById: Map(id -> [{ name, isHere }]), inventoryById: Map(id -> items), growth, trialsKnown }
 */
export function prodigyBayHtml(scene) {
    const pics = prodigyPictures(scene.month.month, scene.light);
    const winners = scene.variant === 'crowned' ? scene.winners : [];
    const pic = (cls, src) => `<img class="${cls}" src="${src}" alt="" draggable="false" decoding="sync">`; // unpacked beforehand, so never a blank arch
    const longest = (name) => Math.max(...String(name).split(/\s+/).map((word) => word.length));
    const stands = (winners.length ? winners : [null]).map((hero, i) => `
        <figure class="pgy-stand${hero ? '' : ' is-empty'}" style="--k:${i}">
            <div class="pgy-stand__body">
                ${hero ? `<span class="pgy-stand__glow" aria-hidden="true"></span><span class="pgy-stand__face">${faceHtml(hero, 'pgy-face')}</span>` : ''}
                ${pic('pgy-stand__frame', pics.stand)}
            </div>
            ${hero ? `<figcaption class="pgy-plate${hero.name.length > 16 ? ' is-long' : ''}" style="--w:${longest(hero.name)}">${esc(hero.name)}</figcaption>` : ''}
        </figure>`).join('');
    return `
    <section class="pgy-bay" data-look="${pics.look}" data-light="${pics.light}" data-month="${esc(scene.month.key)}" data-variant="${scene.variant}" aria-label="${esc(scene.month.label)}">
        <div class="pgy-scene">
            <div class="pgy-set">
                <div class="pgy-view" aria-hidden="true"><i class="pgy-orb"></i><i class="pgy-cloud"></i><i class="pgy-cloud pgy-cloud--2"></i>${pic('pgy-land', pics.land)}${driftHtml(pics.look)}</div>
                ${pic('pgy-arch', pics.bay)}
                ${pic('pgy-garland', pics.garland)}
                <div class="pgy-stands${winners.length > 2 ? ' is-many' : ''}" style="--n:${winners.length || 1}">${stands}</div>
            </div>
        </div>
        <div class="pgy-story"><div class="pgy-paper" tabindex="0" role="group" aria-label="The story of ${esc(scene.month.name)}">${winners.length ? storyHtml(scene) : quietHtml(scene)}</div></div>
    </section>`;
}

/** What a screen reader hears when a month has been reached. */
export function prodigyAnnouncement(scene) {
    if (scene.variant === 'crowned') return `${scene.month.label}: ${joinNames(scene.winners.map((w) => w.name))}, ${scene.winners.length > 1 ? 'Co-Prodigies' : 'Prodigy of the Month'}`;
    return scene.variant === 'loading' ? '' : `${scene.month.label}: ${QUIET_WORDS[scene.variant]?.title || ''}`;
}

/** The year along the floor: a little window for every month (features/prodigyYearCore.mjs#yearMonths). */
export function prodigyYearHtml(months, { currentKey = '', light = 'day' } = {}) {
    const row = prodigyPictures(8, light).months;
    return `<ol class="pgy-row">${months.map((m) => {
        const view = villagePicture(m.month).split('-')[0];
        const open = ['crowned', 'empty', 'unread'].includes(m.state);
        const here = m.key === currentKey;
        const say = {
            crowned: joinNames(m.winners.map((w) => w.name)), empty: 'no Prodigy', unread: 'could not be read', live: 'still being earned', ahead: 'still to come'
        }[m.state];
        let face = '';
        if (m.state === 'crowned') face = `<span class="pgy-mini__faces">${m.winners.slice(0, 2).map((w) => faceHtml(w, 'pgy-mini__face')).join('')}${m.winners.length > 2 ? `<b>+${m.winners.length - 2}</b>` : ''}</span>`;
        else if (m.state === 'live') face = charmHtml('hourglass', { cls: 'pgy-mini__sign' });
        else if (m.state === 'unread') face = '<b class="pgy-mini__sign pgy-mini__ask" aria-hidden="true">?</b>';
        const attrs = open ? `type="button" data-prodigy-month="${esc(m.key)}"${here ? ' aria-current="true"' : ''}` : '';
        const tag = open ? 'button' : 'span';
        return `<li><${tag} class="pgy-mini pgy-mini--${m.state}${here ? ' is-here' : ''}" ${attrs} title="${esc(`${m.label}: ${say}`)}">
            <span class="pgy-mini__view" style="--at:${VIEWS.indexOf(view)};background-image:url('${row}')"></span>${face}
            <span class="pgy-mini__name">${esc(m.short)}</span><span class="sr-only">${esc(`${m.label}: ${say}`)}</span>
        </${tag}></li>`;
    }).join('')}</ol>`;
}
