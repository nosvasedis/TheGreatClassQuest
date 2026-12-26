// features/heroForge/forgeView.mjs: the words and shelves of the Hero Maker as HTML. Pure.
import { PRESET_GROUPS } from '../heroArt/catalogue.mjs';
import { magicHtml } from '../heroArt/magic.mjs';
import { callingName } from '../../functions/livingHero/classClothes.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { dressSteps, itemsFor, pots, sellsFor, shelvesFor, tabName, tabOf, tabsFor, wornIn } from './forgeCore.mjs';
import { forgeIcon } from './forgeIcons.mjs';
import { roomLightHtml, roomTopHtml } from './forgeRoom.mjs';

let WORDS = {};
/** The Mirror at home speaks the family's language: a dictionary of the Hero Maker's own English lines, or nothing for English. */
export const speak = (dictionary) => { WORDS = dictionary || {}; };
export const say = (line) => WORDS[line] || line;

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
export const CLASS_FRAME = { hat: 'head', prop: 'body', back: 'body', aura: 'aura' };

function pictureOf(hero, tab, x, sheets, o) {
    const T = tabOf(tab);
    if (x.id === 'class') return live(o, tab, 'class', CLASS_FRAME[tab]);
    if (x.live) return live(o, tab, x.id, x.live);
    if (x.none || (!x.id && T.sheet && !x.show)) return ICONS.none;
    if (T.sheet) return pic(sheets, T.sheet, x.show || x.id);
    if (T.live) return live(o, tab, x.id, T.live);
    if (T.relic) return `<img class="hfg-relic" src="${sheets.file?.(`relic_${x.id}`) || ''}" alt="" loading="lazy" decoding="async">`;
    if (T.scene) return `<img src="${sheets.scene?.(x.id, hero) || ''}" alt="" loading="lazy" decoding="async">`;
    // The child's hero in the middle, and the magic round them drawn large enough to see.
    if (T.drawn === 'magic') return `${live(o, tab, x.id, 'aura')}<span class="hfg-magic" aria-hidden="true">${x.id === 'none' ? '' : magicHtml(x.id)}</span>`;
    return `<span class="hfg-drawn hfg-drawn--${T.drawn}">${icon(T.drawn === 'power' ? `p-${x.id}` : x.id || 'hush')}</span>`;
}
const LOOKS = { hero: 'hfg-card--hero', scene: 'hfg-card--place' };
const VOICE_HINTS = { sunny: 'Girl · Bright', indigo: 'Woman · Warm', flint: 'Man · Deep', reed: 'Boy · Playful' };
function cardHtml(hero, tab, x, now, sheets, o) {
    const T = tabOf(tab); const look = T.scene ? LOOKS.scene : T.look === 'hero' ? LOOKS.hero : '';
    return `<button type="button" class="hfg-card ${look}" data-morph-key="${tab}-${x.id || 'none'}" data-hf-key="${tab}" data-hf-value="${x.id}" aria-pressed="${x.id === now}">${pictureOf(hero, tab, x, sheets, o)}<span class="hfg-card__name">${escapeHtml(say(x.name))}</span>${x.sold && o.wardrobe ? `<span class="hfg-card__bought" title="${say('Mystic Market')}">${icon('hanger')}</span>` : ''}</button>`;
}
/** Four voices as four big cards with a wave of sound, and one slim card for sounds without words. */
const WAVE = [30, 62, 44, 88, 58, 100, 70, 92, 48, 76, 38, 60, 28];
function voiceHtml(list, now) {
    const card = (x) => { const on = x.id === now; const [who, how] = say(VOICE_HINTS[x.id]).split(' · '); return `<button type="button" class="hfv hfv--${x.id}" data-morph-key="voice-${x.id}" data-hf-key="voice" data-hf-value="${x.id}" aria-pressed="${on}" aria-label="${escapeHtml(`${say(x.name)}. ${say(VOICE_HINTS[x.id])}`)}"><span class="hfv__sign">${icon(x.id)}</span><span class="hfv__words"><b>${escapeHtml(say(x.name))}</b><small>${escapeHtml(`${who} · ${how}`)}</small></span><span class="hfv__wave" aria-hidden="true">${WAVE.map((h, i) => `<i style="--h:${h}%;--i:${i}"></i>`).join('')}</span><span class="hfv__do">${say(on ? 'Hear the cheer' : 'Say hello')}</span></button>`; };
    const quiet = list.find((x) => !x.id);
    return `<div class="hfv-grid">${list.filter((x) => x.id).map(card).join('')}</div><button type="button" class="hfv hfv--quiet" data-morph-key="voice-none" data-hf-key="voice" data-hf-value="" aria-pressed="${now === ''}"><span class="hfv__sign">${icon('hush')}</span><span class="hfv__words"><b>${escapeHtml(say(quiet.name))}</b><small>${say('No words, only happy sounds')}</small></span></button>`;
}
/** The clothes of the class: every level already reached can be worn, and what is still to come shows as a shadow. */
function dressHtml(hero, o) {
    const now = wornIn(hero, 'dress'); const card = (id, name, have = true) => `<button type="button" class="hfg-card hfg-dress__step${have ? '' : ' is-coming'}" data-morph-key="dress-${id}" data-hf-key="dress" data-hf-value="${id}" aria-pressed="${id === now}"${have ? '' : ' disabled'}>${live(o, 'dress', id, 'body')}<b>${name}</b>${have ? '' : `<span>${say('Still to come')}</span>`}</button>`;
    return `<p class="hfg-lead">${say('Every level brings new clothes. Wear any you have, or clothes of your own.')}</p><div class="hfg-dress">${dressSteps(hero).map((s) => card(String(s.step), s.level ? `${say('Level')} ${s.level}` : say('The first day'), s.have)).join('')}${card('own', say('My own clothes'))}</div>`;
}
/** o = { group, owned, season, urlOf } */
export function shelfHtml(hero, tab, sheets, o = {}) {
    if (tab === 'dress') return dressHtml(hero, o); if (tab === 'voice') return voiceHtml(itemsFor(hero, tab, o), wornIn(hero, tab)); const T = tabOf(tab); let list = itemsFor(hero, tab, o); let before = '';
    if (tab === 'ready') { list = list.filter((x) => x.group === o.group); before = `<div class="hfg-words" role="group" aria-label="${say('Heroes')}">${PRESET_GROUPS.map(([id, name]) => `<button type="button" class="dk-pick" data-hf-group="${id}" aria-pressed="${id === o.group}">${escapeHtml(say(name))}</button>`).join('')}</div>`; }
    const now = wornIn(hero, tab); const size = T.look === 'hero' || T.look === 'big' || T.scene || T.relic || T.live === 'aura' || T.live === 'whole' || list.length < 8 ? 'hfg-grid--big' : T.look === 'tall' ? 'hfg-grid--tall' : '';
    return `${before}<div class="hfg-grid ${size}">${list.map((x) => cardHtml(hero, tab, x, now, sheets, o)).join('')}</div>${o.wardrobe && sellsFor(tab) ? `<p class="hfg-lead hfg-market">${icon('hanger')}${say('New clothes hang in the Mystic Market every month.')}</p>` : ''}`;
}
/** The rail: one drawing for every shelf. */
export const railHtml = (hero, open, o) => shelvesFor(hero, o).map((s) => `<button type="button" class="hfg-tab" role="tab" id="hfg-tab-${s.id}" aria-controls="hfg-shelf" aria-selected="${s.id === open}" tabindex="${s.id === open ? 0 : -1}" data-hf-shelf="${s.id}">${icon(s.id === 'face' ? 'mood' : s.id, 'hfg-tab__pic')}<span>${say(s.name)}</span></button>`).join('');
/** The tabs inside the open shelf, and the dice that change only what is in this tab. */
export function roomHeadHtml(hero, shelf, tab, o) {
    const tabs = tabsFor(hero, shelf, o); const name = (t) => (t === 'dress' ? `${callingName(hero.calling)}` : say(tabName(hero, t)));
    return `<div class="hfg-inner" role="group" aria-label="${say(shelvesFor(hero, o).find((s) => s.id === shelf).name)}">${tabs.map((t) => `<button type="button" class="hfg-slip" data-hf-tab="${t}" aria-pressed="${t === tab}">${icon(t, 'hfg-slip__pic')}<span>${escapeHtml(name(t))}</span></button>`).join('')}</div>${tab === 'dress' ? '' : `<button type="button" class="dk-btn dk-btn--quiet hfg-round hfg-again" data-hf-act="again" aria-label="${say('Another one')}" title="${say('Another one')}">${ICONS.dice}</button>`}`;
}
/** The colour pots under the shelf. */
export function potsHtml(hero, tab, open, book) {
    const list = pots(hero, tab, book?.uses || {}); if (!list.length) return '';
    const at = Math.max(0, list.findIndex((p) => p.field === open)); const now = list[at]; const all = now.list.includes(now.colour) ? now.list : [now.colour, ...now.list];
    return `<div class="hfg-pots__which" role="group" aria-label="${say('Colours')}">${list.map((p, i) => `<button type="button" class="hfg-pot" data-hf-pot="${p.field}" aria-pressed="${i === at}"><i style="--c:${p.colour}"></i>${say(p.name)}</button>`).join('')}</div><div class="hfg-pots__row" role="group" aria-label="${say(now.name)}">${all.map((c, i) => `<button type="button" class="hfg-dab" style="--c:${c}" data-hf-paint="${c}" data-hf-field="${now.field}" aria-pressed="${c === now.colour}" aria-label="${say(now.name)} ${i + 1}"></button>`).join('')}</div>`;
}

export function forgeHtml({ name, words: line, canOld, canRemove, portraits, mirror = false }) {
    const n = escapeHtml(name);
    return `<div class="dk-win hfr hfg-win pop-in" role="document">${roomLightHtml()}
        ${roomTopHtml({ id: 'hfg-title', title: say(mirror ? 'The Mirror of Many Faces' : 'Living Heroes'), sub: mirror ? say('Try anything you like. The Mirror is used only when you save.') : `Make a hero for ${n}`,
            door: portraits ? '<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm hfg-door" data-hf-act="portraits">Enchanted Portraits</button>' : '', close: `<button type="button" class="dk-win__close" data-hf-act="close" aria-label="${say('Close')}">&times;</button>` })}
        <div class="hfg-body">
            <section class="hfg-stage" aria-label="${say('The hero')}">
                <button type="button" class="hfg-hero" data-hf-act="perform" aria-label="${say('Press the hero to see them move')}"><living-hero scene label="${n}'s hero"></living-hero><span class="hfg-spark" aria-hidden="true"></span></button><button type="button" class="hfg-peek" data-hf-act="peek" hidden>${icon('outfit')}<span></span></button><p class="hfg-bubble" role="status"></p>
                <div class="hfg-foot"><p class="hfg-words-now" aria-live="polite">${escapeHtml(line)}</p>
                    <div class="hfg-steps"><button type="button" class="dk-btn dk-btn--quiet hfg-round" data-hf-act="undo" aria-label="${say('Undo')}" title="${say('Undo')}">${ICONS.back}</button><button type="button" class="dk-btn dk-btn--quiet hfg-round" data-hf-act="redo" aria-label="${say('Do it again')}" title="${say('Do it again')}">${ICONS.ahead}</button><button type="button" class="dk-btn dk-btn--quiet hfg-surprise" data-hf-act="surprise">${ICONS.dice}${say('Surprise me')}</button></div>
                    <button type="button" class="dk-btn dk-btn--gold hfg-save" data-hf-act="save">${ICONS.star}<span>${mirror ? say('Look in the Mirror') : `Save<span class="hfg-wide"> ${n}'s hero</span>`}</span></button>
                    ${mirror ? `<div class="hfg-small"><button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-hf-act="reset">${say('Start again')}</button></div>` : ''}${canOld || canRemove ? `<div class="hfg-small">${canOld ? '<button type="button" class="dk-btn dk-btn--text dk-btn--sm" data-hf-act="old">Use the old portrait</button>' : ''}${canRemove ? '<button type="button" class="dk-btn dk-btn--text dk-btn--sm is-danger" data-hf-act="remove">Remove portrait</button>' : ''}</div>` : ''}
                </div>
            </section>
            <div class="hfg-rail" role="tablist" aria-label="${say('Shelves')}"></div>
            <section class="hfg-room"><div class="hfg-room__head"></div><div class="hfg-shelf" id="hfg-shelf" role="tabpanel" tabindex="-1"></div><div class="hfg-pots"></div></section>
        </div></div>`;
}
const glass = (look, caption, picture) => `<figure class="hfg-glass ${look}"><div class="hfg-glass__oval">${picture ? `<img data-hf-big alt="">` : '<span class="hfg-glass__none"></span>'}</div><img class="hfg-glass__coin" data-hf-coin alt=""><figcaption>${say(caption)}</figcaption></figure>`;
/** The question before the one save: the hero as it is now beside the new one, large and as small as the class sees it. */
export const mirrorHtml = (hasBefore) => `<div class="hfg-mirror" role="alertdialog" aria-modal="true" aria-labelledby="hfg-mirror-title" aria-describedby="hfg-mirror-text"><div class="hfg-mirror__card">
    <h3 id="hfg-mirror-title" tabindex="-1">${say('Keep this hero?')}</h3><div class="hfg-mirror__pair">${glass('is-before', 'Now', hasBefore)}${glass('is-new', 'New', true)}</div>
    <p id="hfg-mirror-text">${say("You can change as much as you like until you save. Once you save, this Mirror is used up. You'll need another Mirror to change your hero at home again.")}</p><p class="hfg-mirror__news" role="status"></p>
    <div class="hfg-mirror__foot"><button type="button" class="dk-btn dk-btn--quiet" data-hf-act="keep-editing">${say('Keep editing')}</button><button type="button" class="dk-btn dk-btn--gold" data-hf-act="use-mirror">${ICONS.star}<span>${say('Save my hero and use the Mirror')}</span></button></div></div></div>`;
