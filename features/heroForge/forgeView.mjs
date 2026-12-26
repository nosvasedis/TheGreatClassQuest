// features/heroForge/forgeView.mjs: the words and shelves of the Hero Maker as HTML. Pure.
import { magicHtml } from '../heroArt/magic.mjs';
import { callingName } from '../../functions/livingHero/classClothes.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { lumiHerald } from '../../ui/heraldLumi.mjs';
import { groupOf } from './sorts.mjs';
import { KEEP_WORDS } from './keepWords.mjs';
import { STAR_ROAD } from '../../functions/livingHero/starRoad.mjs';
import { dressSteps, itemsFor, pots, roadAt, sellsFor, shelfCards, SHELVES, shelvesFor, sortsFor, tabName, tabOf, tabsFor, wornIn } from './forgeCore.mjs';
import { forgeIcon } from './forgeIcons.mjs';
import { roomLightHtml, roomTopHtml } from './forgeRoom.mjs';

/** A line with numbers or names in it: 'Opens at {n} stars'. */
export const sayWith = (line, values) => line.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');

const svg = (inner, box = 32) => `<svg class="hfg-i" viewBox="0 0 ${box} ${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
/** Own small drawings: light-shaped, no outlines, no ids. */
export const ICONS = {
    dice: svg('<path d="M16 2 29 9v14L16 30 3 23V9Z" fill="#7a68ea"/><path d="M16 2 29 9 16 16 3 9Z" fill="#b9adff"/><path d="M16 16 29 9v14L16 30Z" fill="#5a47c9"/><g fill="#fff"><ellipse cx="16" cy="9" rx="2.6" ry="1.6"/><ellipse cx="7" cy="15" rx="1.4" ry="2"/><ellipse cx="12" cy="23.5" rx="1.4" ry="2"/><ellipse cx="20" cy="24" rx="1.4" ry="2"/><ellipse cx="25" cy="14.500" rx="1.4" ry="2"/><ellipse cx="22.500" cy="19.300" rx="1.4" ry="2"/></g>'),
    back: svg('<path d="M13 5 4 13.500 13 22v-5.200c6-.4 10 1.700 12.800 7.200C26.300 15.500 21.500 10.500 13 10.200Z" fill="#6a79ee"/><path d="M13 5 4 13.500h9.500C19 13 23 15 25.300 20 24.600 14 20.500 10.500 13 10.200Z" fill="#a9b4ff"/>'),
    ahead: svg('<g transform="matrix(-1 0 0 1 32 0)"><path d="M13 5 4 13.500 13 22v-5.200c6-.4 10 1.700 12.800 7.200C26.300 15.500 21.500 10.500 13 10.200Z" fill="#6a79ee"/><path d="M13 5 4 13.500h9.500C19 13 23 15 25.300 20 24.600 14 20.500 10.500 13 10.200Z" fill="#a9b4ff"/></g>'),
    none: svg('<circle cx="16" cy="16" r="11" fill="#e9dfc6"/><path d="M8.500 23.500 23.500 8.500" stroke="#b79a62" stroke-width="3" stroke-linecap="round"/>'),
    star: svg('<path d="m16 2 4.200 9 9.800 1.200-7.200 6.700 1.900 9.700L16 23.700 7.300 28.600l1.900-9.700L2 12.200 11.800 11Z" fill="#ffc93f"/><path d="m16 2 4.200 9L16 15 11.800 11Z" fill="#fff1b8"/>')
};
const icon = (name, look = 'hfg-icon') => `<img class="${look}" src="${forgeIcon(name)}" alt="" draggable="false">`;

/** One picture out of a sheet. `sheets` = { slot: { url, names, cols } } */
function pic(sheets, slot, name) {
    const s = sheets[slot]; const i = s ? s.names.indexOf(name) : -1; if (i < 0) return ICONS.none; const cols = s.cols || s.names.length; const rows = Math.ceil(s.names.length / cols); const at = (n, of) => (of > 1 ? (n / (of - 1)) * 100 : 0);
    return `<span class="hfg-pic" style="background-image:url('${s.url}');background-size:${cols * 100}% ${rows * 100}%;background-position:${at(i % cols, cols).toFixed(3)}% ${at(Math.floor(i / cols), rows).toFixed(3)}%"></span>`;
}
export const slotOf = (tab, id) => `${tab}|${id}`;
/** A picture of the child's own hero (forgePreviews.js); empty until it is painted. */
const live = (o, tab, id, frame) => { const url = o.urlOf?.(slotOf(tab, id)) || ''; return `<span class="hfg-live hfg-live--${frame}${url ? ' is-there' : ''}"><img data-hf-live="${slotOf(tab, id)}"${url ? ` src="${url}"` : ''} alt="" draggable="false"></span>`; };
/** How close the small pictures of a thing from the class are taken. */
export const CLASS_FRAME = { hat: 'head', prop: 'body', wings: 'body', back: 'body', aura: 'aura' };

function pictureOf(hero, tab, x, sheets, o) {
    const T = tabOf(tab);
    if (x.id === 'class') return live(o, tab, 'class', CLASS_FRAME[tab]);
    if (x.live) return live(o, tab, x.id, x.live);
    if (x.none || (!x.id && T.sheet && !x.show)) return ICONS.none;
    if (T.sheet) return pic(sheets, T.sheet, x.show || x.id);
    if (T.live) return live(o, tab, x.id, T.live);
    if (T.holder) return `<span class="hfg-case hfg-case--${T.holder}"><img src="${escapeHtml(x.pic)}" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
    if (T.relic) return `<img class="hfg-relic" src="${sheets.file?.(`relic_${x.id}`) || ''}" alt="" loading="lazy" decoding="async">`;
    if (T.scene) return `<img src="${sheets.scene?.(x.id, hero) || ''}" alt="" loading="lazy" decoding="async">`;
    // The child's hero in the middle, and the magic round them drawn large enough to see.
    if (T.drawn === 'magic') return `${live(o, tab, x.id, 'aura')}<span class="hfg-magic" aria-hidden="true">${x.id === 'none' ? '' : magicHtml(x.id)}</span>`;
    return `<span class="hfg-drawn hfg-drawn--${T.drawn}">${icon(T.drawn === 'power' ? `p-${x.id}` : x.id)}</span>`;
}
const HOLDER_WORDS = { globe: 'A treasure you bought stands beside your hero in a snow globe.', locket: 'A treasure you bought hangs around your hero\'s neck.', shield: 'A treasure you bought shines on your hero\'s shield.' };
const LOOKS = { hero: 'hfg-card--hero', scene: 'hfg-card--place' };
const VOICE_HINTS = { sunny: 'Girl · Bright', indigo: 'Woman · Warm', flint: 'Man · Deep', reed: 'Boy · Playful' };
function cardHtml(hero, tab, x, now, sheets, o) {
    const T = tabOf(tab); const look = T.scene ? LOOKS.scene : T.look === 'hero' ? LOOKS.hero : '';
    if (x.waits) return `<button type="button" class="hfg-card ${look} is-shut" data-morph-key="${tab}-${x.id}" data-hf-waits="${x.waits}" aria-label="${escapeHtml(`${x.name}. ${sayWith('Opens at {n} stars', { n: x.waits })}`)}">${pictureOf(hero, tab, x, sheets, o)}<span class="hfg-card__name">${escapeHtml(x.name)}</span><span class="hfg-card__waits">${ICONS.star}${x.waits}</span></button>`;
    return `<button type="button" class="hfg-card ${look}" data-morph-key="${tab}-${x.id || 'none'}" data-hf-key="${tab}" data-hf-value="${x.id}" aria-pressed="${x.id === now}">${pictureOf(hero, tab, x, sheets, o)}<span class="hfg-card__name">${escapeHtml(x.name)}</span>${x.sold && o.wardrobe ? `<span class="hfg-card__bought" title="Mystic Market">${icon('hanger')}</span>` : x.fresh ? `<span class="hfg-card__fresh">Just opened</span>` : ''}</button>`;
}
/** Four voices as four big cards with a wave of sound. A hero with no voice chosen stays silent. */
const WAVE = [30, 62, 44, 88, 58, 100, 70, 92, 48, 76, 38, 60, 28];
function voiceHtml(list, now) {
    const card = (x) => { const on = x.id === now; const [who, how] = VOICE_HINTS[x.id].split(' · '); return `<button type="button" class="hfv hfv--${x.id}" data-morph-key="voice-${x.id}" data-hf-key="voice" data-hf-value="${x.id}" aria-pressed="${on}" aria-label="${escapeHtml(`${x.name}. ${VOICE_HINTS[x.id]}`)}"><span class="hfv__sign">${icon(x.id)}</span><span class="hfv__words"><b>${escapeHtml(x.name)}</b><small>${escapeHtml(`${who} · ${how}`)}</small></span><span class="hfv__wave" aria-hidden="true">${WAVE.map((h, i) => `<i style="--h:${h}%;--i:${i}"></i>`).join('')}</span><span class="hfv__do">${on ? 'Hear the cheer' : 'Say hello'}</span></button>`; };
    return `<div class="hfv-grid">${list.map(card).join('')}</div>`;
}
/** The clothes of the class: every level already reached can be worn, and what is still to come shows as a shadow. */
function dressHtml(hero, o) {
    const now = wornIn(hero, 'dress'); const card = (id, name, have = true) => `<button type="button" class="hfg-card hfg-dress__step${have ? '' : ' is-coming'}" data-morph-key="dress-${id}" data-hf-key="dress" data-hf-value="${id}" aria-pressed="${id === now}"${have ? '' : ' disabled'}>${live(o, 'dress', id, 'body')}<b>${name}</b>${have ? '' : `<span>Still to come</span>`}</button>`;
    return `<p class="hfg-lead">Every level brings new clothes. Wear any you have, or clothes of your own.</p><div class="hfg-dress">${dressSteps(hero).map((s) => card(String(s.step), s.level ? `Level ${s.level}` : 'The first day', s.have)).join('')}${card('own', 'My own clothes')}</div>`;
}
/** How far the child is on the Star Road: one line over the shelf. A press shows every chest. */
export function starLineHtml(o, showing) {
    if (!Number.isFinite(o.stars)) return ''; const r = roadAt(o.stars); const n = Math.floor(r.stars);
    const words = r.next ? `<b>${escapeHtml(r.next.name)}</b> ${sayWith(r.left === 1 ? 'opens with 1 more star' : 'opens with {n} more stars', { n: r.left })}` : `<b>Every chest is open!</b>`;
    return `<button type="button" class="hfg-star" data-hf-act="road" aria-expanded="${showing}"><span class="hfg-star__count">${ICONS.star}${n}</span><span class="hfg-star__words">${words}</span><span class="hfg-star__bar" aria-hidden="true"><i style="transform:scaleX(${r.share.toFixed(3)})"></i></span><span class="hfg-star__more">${showing ? 'Back to the shelf' : 'All chests'}</span></button>`;
}
/** What Lumi asks at every step of a new hero (slate.mjs). */
const ASKS = { kind: ['Who will your hero be?', 'Pick one, and I will sprinkle the stardust!'], hair: ['Now some hair!', 'Pick a style, then a colour.'], face: ['Give your hero a face!', 'Pick a feeling, and your hero wakes up.'], outfit: ['What will your hero wear?', 'Pick any clothes you like.'], ready: ['In a hurry?', 'Pick a ready hero, and change anything you like.'] };
export const askHtml = (shelf) => (ASKS[shelf] ? `<p class="hfg-ask"><span class="hfg-ask__lumi" aria-hidden="true">${lumiHerald(shelf === 'face' ? 'wow' : 'smile', 'ask')}</span><b>${ASKS[shelf][0]}</b><span>${ASKS[shelf][1]}</span></p>` : '');
/** Every chest of the Star Road with what lies in it, as small pictures. */
const SHOWN = { kind: 'kind', outfit: 'body', hat: 'hat', face: 'face', back: 'back', prop: 'prop', tail: 'tail' };
export function roadHtml(o, sheets) {
    const { next } = roadAt(o.stars);
    return `<p class="hfg-lead">Every 5 stars you win this school year open a new chest.</p><ol class="hfg-road">${STAR_ROAD.map((c) => {
        const open = c.stars <= o.stars; const things = c.things.filter((t) => SHOWN[t.slot]); const more = c.things.length - things.length;
        return `<li class="hfg-chest${open ? ' is-open' : ''}${c === next ? ' is-next' : ''}"><span class="hfg-chest__stars">${ICONS.star}${c.stars}</span><b>${escapeHtml(c.name)}</b><span class="hfg-chest__things" aria-hidden="true">${things.map((t) => pic(sheets, SHOWN[t.slot], t.id)).join('')}${more > 0 ? `<i>+${more}</i>` : ''}</span><small>${open ? 'Open' : c === next ? 'Next' : 'Closed'}</small></li>`;
    }).join('')}</ol>`;
}
/** Tabs that belong together (sorts.mjs) are one tab: which of them is asked at the top of the shelf. */
function picks(hero, tab, o) {
    const g = groupOf(tab); const all = g ? tabsFor(hero, SHELVES.find((s) => s.tabs.includes(tab)).id, o).filter((t) => g.tabs.includes(t)) : []; if (all.length < 2) return '';
    return `<div class="hfg-words" role="group" aria-label="${g.name}">${all.map((id) => `<button type="button" class="dk-pick hfg-holder" data-hf-tab="${id}" aria-pressed="${id === tab}">${icon(id)}${tabName(hero, id)}</button>`).join('')}</div>`;
}
/** o.fresh: a step of a new hero that is not done yet: nothing is chosen, and closed chests can wait.
 * o = { group, owned, wardrobe, stars, kept, all, season, urlOf } */
export function shelfHtml(hero, tab, sheets, o = {}) {
    if (tab === 'dress') return dressHtml(hero, o); if (tab === 'voice') return voiceHtml(itemsFor(hero, tab, o), wornIn(hero, tab)); const T = tabOf(tab); const { open: list, shut, hidden } = shelfCards(hero, tab, o); const { kinds, open: page } = sortsFor(hero, tab, o);
    const before = `${picks(hero, tab, o)}${HOLDER_WORDS[tab] ? `<p class="hfg-lead">${HOLDER_WORDS[tab]}</p>` : ''}${kinds.length ? `<div class="hfg-sorts" role="group" aria-label="Kinds">${kinds.map((k) => `<button type="button" class="hfg-sort" data-hf-group="${k.id}" aria-pressed="${k.id === page}">${k.name}</button>`).join('')}</div>` : ''}`;
    const now = o.fresh ? null : wornIn(hero, tab); const size = T.look === 'hero' || T.look === 'big' || T.scene || T.relic || T.holder || T.live === 'aura' || T.live === 'whole' || list.length + shut.length < 8 ? 'hfg-grid--big' : T.look === 'tall' ? 'hfg-grid--tall' : '';
    const grid = (cards) => `<div class="hfg-grid ${size}">${cards.map((x) => cardHtml(hero, tab, x, now, sheets, o)).join('')}</div>`;
    const later = shut.length && !o.slate ? `<h4 class="hfg-later">Waiting for more stars</h4>${grid(shut)}${hidden ? `<button type="button" class="dk-btn dk-btn--quiet hfg-showall" data-hf-act="all">${sayWith('Show {n} more', { n: hidden })}</button>` : ''}` : '';
    return `${before}${list.length ? grid(list) : ''}${later}${o.wardrobe && sellsFor(tab) ? `<p class="hfg-lead hfg-market">${icon('hanger')}New clothes hang in the Mystic Market every month.</p>` : ''}`;
}
/** The rail: one drawing for every shelf. */
export const railHtml = (hero, open, o, steps = null, made = null) => shelvesFor(hero, o).filter((s) => !steps || s.id === 'ready' || steps.includes(s.id)).map((s) => `<button type="button" class="hfg-tab" role="tab" id="hfg-tab-${s.id}" aria-controls="hfg-shelf" aria-selected="${s.id === open}" tabindex="${s.id === open ? 0 : -1}" data-hf-shelf="${s.id}">${icon(s.id === 'face' ? 'mood' : s.id, 'hfg-tab__pic')}<span>${s.name}</span>${made?.has(s.id) ? `<i class="hfg-tab__done">${ICONS.star}</i>` : ''}</button>`).join('');
/** The tabs inside the open shelf, and the dice that change only what is in this tab. */
export function roomHeadHtml(hero, shelf, tab, o) {
    const every = tabsFor(hero, shelf, o); const lead = (t) => { const g = groupOf(t); return g ? every.find((x) => g.tabs.includes(x)) : t; }; const at = lead(tab); const tabs = every.filter((t) => lead(t) === t); const name = (t) => (groupOf(t) ? groupOf(t).name : t === 'dress' ? `${callingName(hero.calling)}` : tabName(hero, t));
    return `<div class="hfg-inner${tabs.length > 5 ? ' hfg-inner--many' : ''}" role="group" aria-label="${shelvesFor(hero, o).find((s) => s.id === shelf).name}">${tabs.map((t) => `<button type="button" class="hfg-slip" data-hf-tab="${t}" aria-pressed="${t === at}">${icon(groupOf(t)?.icon || t, 'hfg-slip__pic')}<span>${escapeHtml(name(t))}</span></button>`).join('')}</div>${tab === 'dress' ? '' : `<button type="button" class="dk-btn dk-btn--quiet hfg-round hfg-again" data-hf-act="again" aria-label="Another one" title="Another one">${ICONS.dice}</button>`}`;
}
/** The colour pots under the shelf. */
export function potsHtml(hero, tab, open, book) {
    const list = pots(hero, tab, book?.uses || {}); if (!list.length) return '';
    const at = Math.max(0, list.findIndex((p) => p.field === open)); const now = list[at]; const all = now.list.includes(now.colour) ? now.list : [now.colour, ...now.list];
    return `<div class="hfg-pots__which" role="group" aria-label="Colours">${list.map((p, i) => `<button type="button" class="hfg-pot" data-hf-pot="${p.field}" aria-pressed="${i === at}"><i style="--c:${p.colour}"></i>${p.name}</button>`).join('')}</div><div class="hfg-pots__row" role="group" aria-label="${now.name}">${all.map((c, i) => `<button type="button" class="hfg-dab" style="--c:${c}" data-hf-paint="${c}" data-hf-field="${now.field}" aria-pressed="${c === now.colour}" aria-label="${now.name} ${i + 1}"></button>`).join('')}</div>`;
}

export function forgeHtml({ name, words: line, canOld, canRemove, portraits, mirror = false }) {
    const n = escapeHtml(name);
    return `<div class="dk-win hfr hfg-win pop-in" role="document">${roomLightHtml()}
        ${roomTopHtml({ id: 'hfg-title', title: mirror ? 'The Mirror of Many Faces' : 'Living Heroes', sub: mirror ? 'Try anything you like. The Mirror is used only when you save.' : `Make a hero for ${n}`,
            door: portraits ? '<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm hfg-door" data-hf-act="portraits">Enchanted Portraits</button>' : '', close: `<button type="button" class="dk-win__close" data-hf-act="close" aria-label="Close">&times;</button>` })}
        <div class="hfg-body">
            <section class="hfg-stage" aria-label="The hero">
                <button type="button" class="hfg-hero" data-hf-act="perform" aria-label="Press the hero to see them move"><living-hero scene melts label="${n}'s hero"></living-hero></button><button type="button" class="hfg-peek" data-hf-act="peek" hidden>${icon('outfit')}<span></span></button><p class="hfg-bubble" role="status"></p>
                <div class="hfg-foot"><p class="hfg-words-now" aria-live="polite">${escapeHtml(line)}</p>
                    <div class="hfg-steps"><button type="button" class="dk-btn dk-btn--quiet hfg-round" data-hf-act="undo" aria-label="Undo" title="Undo">${ICONS.back}</button><button type="button" class="dk-btn dk-btn--quiet hfg-round" data-hf-act="redo" aria-label="Do it again" title="Do it again">${ICONS.ahead}</button><button type="button" class="dk-btn dk-btn--quiet hfg-surprise" data-hf-act="surprise">${ICONS.dice}Surprise me</button></div>
                    <button type="button" class="dk-btn dk-btn--gold hfg-save" data-hf-act="save">${ICONS.star}<span>${mirror ? 'Look in the Mirror' : `Save<span class="hfg-wide"> ${n}'s hero</span>`}</span></button>
                    <button type="button" class="dk-btn dk-btn--gold hfg-save" data-hf-act="next" hidden>${ICONS.star}<span></span></button>
                    ${mirror ? `<div class="hfg-small"><button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-hf-act="reset">Start again</button></div>` : ''}${canOld || canRemove ? `<div class="hfg-small">${canOld ? '<button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-hf-act="old">Use the old portrait</button>' : ''}${canRemove ? '<button type="button" class="dk-btn dk-btn--text dk-btn--sm is-danger" data-hf-act="remove">Remove portrait</button>' : ''}</div>` : ''}
                </div>
            </section>
            <div class="hfg-rail" role="tablist" aria-label="Shelves"></div>
            <section class="hfg-room"><div class="hfg-room__head"></div><div class="hfg-starline"></div><div class="hfg-shelf" id="hfg-shelf" role="tabpanel" tabindex="-1"></div><div class="hfg-pots"></div></section>
        </div></div>`;
}
const glass = (look, caption, picture) => `<figure class="hfg-glass ${look}"><div class="hfg-glass__oval">${picture ? `<img data-hf-big alt="">` : '<span class="hfg-glass__none"></span>'}</div><img class="hfg-glass__coin" data-hf-coin alt=""><figcaption>${caption}</figcaption></figure>`;
/** The question before the one save: the hero as it is now beside the new one, large and as small as the class sees it. */
export const mirrorHtml = (hasBefore, words = KEEP_WORDS) => `<div class="hfg-mirror" role="alertdialog" aria-modal="true" aria-labelledby="hfg-mirror-title" aria-describedby="hfg-mirror-text"><div class="hfg-mirror__card">
    <h3 id="hfg-mirror-title" tabindex="-1">${words.title}</h3><div class="hfg-mirror__pair">${glass('is-before', words.now, hasBefore)}${glass('is-new', words.new, true)}</div>
    <p id="hfg-mirror-text">${words.text}</p><p class="hfg-mirror__news" role="status"></p>
    <div class="hfg-mirror__foot"><button type="button" class="dk-btn dk-btn--quiet" data-hf-act="keep-editing">${words.keep}</button><button type="button" class="dk-btn dk-btn--gold" data-hf-act="use-mirror">${ICONS.star}<span>${words.use}</span></button></div></div></div>`;
