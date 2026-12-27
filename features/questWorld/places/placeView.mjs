/**
 * The pages of the milestones as markup: the sign, the sheet of what is told there, the classes on the ground, and the
 * postcard that comes up when a milestone is only pointed at. Pure. Styles: styles/quest_places.css.
 */
import { charmSrc } from '../../homeCharms.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from '../../questArt/questCrests.mjs';
import { rankCrestSvg } from '../../questRankCrest.mjs';
import { rankForLevel } from '../../questRanksCore.mjs';
import { formatQuestStars } from '../../teamQuestRace.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { powerIconHtml } from '../../../ui/powerIcons.mjs';
import { goldCoinHtml } from '../../../utils/goldCoin.js';
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { MILESTONES, milestoneLine, milestoneWhere, starsLine } from '../travel/travelMilestones.mjs';
import { gateLine, gateStory, rankRoad, runeStory } from './placeCore.mjs';
import { PLACE_ICONS, lantern, runeStone } from './placeIcons.mjs';

const CHARMS = { moonstep: 'skyMoonstep', comet: 'skyComet', crown: 'skyCrown', aurora: 'skyAurora', palace: 'skyPalace' };
export const placeCrest = (id) => (CHARMS[id] ? charmSrc(CHARMS[id]) : id === 'portal' ? PORTAL_SWIRL.open : REALM_CRESTS[id]);
const logo = (p, cls = '') => `<span class="qpl-logo${cls}" data-cloth="${p.cloth ?? 0}">${classLogoHtml(p.logo)}</span>`;
const card = (title, body, cls = '') => (body ? `<section class="qpl-card${cls ? ` ${cls}` : ''}">${title ? `<h3>${title}</h3>` : ''}${body}</section>` : '');
const bar = (share) => `<span class="qpl-bar"><i style="--share:${Math.min(1, Math.max(0, share)).toFixed(3)}"></i></span>`;
const some = (n) => formatQuestStars(n);

/** The classes on their way here, and those whose road leads on already. */
function roadHtml(info, quiet) {
    const coming = info.coming.map((p) => `<li class="${p.mine ? 'is-mine' : ''}" data-morph-key="on-${esc(p.id)}">${logo(p)}<b>${esc(p.name)}</b><small>${p.sealed ? gateLine(p, quiet) : quiet ? '' : starsLine(p.starsLeft)}</small>${bar(p.at / info.at)}</li>`).join('');
    const passed = info.passed.map((p) => `<span class="qpl-chip${p.mine ? ' is-mine' : ''}">${logo(p)}<b>${esc(p.name)}</b>${p.came?.[info.id] ? `<small>${esc(p.came[info.id])}</small>` : ''}</span>`).join('');
    return card(info.id === 'portal' ? 'On the way to the gate' : 'On the way here', coming && `<ul class="qpl-road">${coming}</ul>`) + (info.id === 'portal' ? '' : card('Already passed', passed && `<div class="qpl-chips">${passed}</div>`));
}
const GENTLE = { virtues: 'It wakes when the class shines in Teamwork, Creativity, Respect and Focus.', lanterns: 'Every hero lights a lantern here with their own stars.', ownLight: 'It glows with the stars the heroes earn themselves.' };
function runeHtml(place, parties, quiet) {
    const s = runeStory(place, parties); if (!s) return ''; const { rune, mine } = s; let body = '';
    if (rune && s.id === 'virtues') body = `<ul class="qpl-virtues">${rune.parts.map((v) => { const done = v.met || s.lit; return `<li class="${done ? 'is-lit' : ''}" style="--v:${v.color};--share:${done ? 1 : Math.min(1, v.have / v.need).toFixed(3)}"><span class="qpl-ring">${powerIconHtml(v.id, '')}</span><b>${esc(v.label)}</b>${quiet ? '' : `<small>${done ? 'Lit!' : `${some(v.have)} of ${some(v.need)}`}</small>`}</li>`; }).join('')}</ul>`;
    if (rune && s.id === 'lanterns') body = `<div class="qpl-lanterns" data-many="${s.heroes > 16}" role="img" aria-label="${quiet ? 'The lanterns of the class' : `${rune.have} of ${s.heroes} lanterns lit`}">${Array.from({ length: s.heroes }, (_, i) => lantern(i < rune.have)).join('')}</div>${quiet ? '' : `<p class="qpl-count"><b>${rune.have}</b> lit, <b>${rune.need}</b> wake the rune. A hero’s lantern takes ${some(rune.each)} stars of their own.</p>`}`;
    if (rune && s.id === 'ownLight') body = `<div class="qpl-light">${bar(rune.have / Math.max(1, rune.need))}</div>${quiet ? '' : `<p class="qpl-count"><b>${some(rune.have)}</b> of <b>${some(rune.need)}</b> stars earned by the heroes themselves.</p>`}`;
    const word = quiet ? 'The Portal opens when its runes are awake.' : !s.asked ? `${mine ? `${esc(mine.name)} does not need it yet. ` : ''}The Portal asks for this rune from Level ${s.from}.` : s.lit ? 'It is awake, and helps to open the Portal.' : 'The Portal stays shut until this rune is awake.';
    const others = s.others.map((p) => `<span class="qpl-chip${p.lit ? ' is-lit' : ''}">${logo(p)}<b>${esc(p.name)}</b><small>${p.lit ? 'awake' : 'asleep'}</small></span>`).join('');
    return `<section class="qpl-card qpl-rune${s.lit ? ' is-lit' : ''}"><header><span class="qpl-stone">${runeStone(s.id, s.lit)}</span><div><h3>${esc(s.name)}</h3><p>${esc(quiet ? GENTLE[s.id] : rune && s.id === 'virtues' ? `Win ${some(rune.parts[0].need)} stars in each of the four virtues this month.` : s.rule)}</p></div>${s.asked ? `<em>${s.lit ? 'Awake' : 'Asleep'}</em>` : ''}</header>${body}<p class="qpl-why">${word}</p>${others ? `<h4>${mine ? 'Other classes' : 'Who has woken it'}</h4><div class="qpl-chips">${others}</div>` : ''}</section>`;
}
function ranksHtml(parties) {
    return card('The ranks of the road', `<p>Every time a class steps through the Portal, it rises one rank.</p><ol class="qpl-ranks">${rankRoad(parties).map((r) => `<li class="${r.current ? 'is-mine' : ''}${r.past ? ' is-past' : ''}">${rankCrestSvg(r.level, { className: 'qpl-crest' })}<b>${esc(r.name)}<small>Level ${r.level}${r.level === 7 ? '+' : ''}</small></b><span>${esc(r.asks)}</span><span class="qpl-ranks__who">${r.classes.slice(0, 4).map((c) => `<i class="${c.mine ? 'is-mine' : ''}" title="${esc(c.name)}">${classLogoHtml(c.logo)}</i>`).join('')}</span><em>${goldCoinHtml()}${r.gold}</em></li>`).join('')}</ol>`);
}
const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.500 4.200 4.200L16 6" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const guardianWords = (g) => (g.passed ? 'It bowed, and let the class through.' : g.awake ? (g.triedToday ? 'It has spoken today, and asks again next lesson.' : 'It is awake, and waits for you at the gate.') : 'It asks its riddles when everything else is done.');
const DAY = { day: 'numeric', month: 'short' };
function gateHtml(parties, { quiet, monthKey }) {
    const s = gateStory(parties, monthKey); const { mine, guardian: g } = s;
    const placeName = (id) => MILESTONES.find((m) => m.id === id)?.label || ''; const lit = s.steps.filter((r) => r.lit).length;
    const steps = s.steps.map((r) => {
        const about = r.id === 'guardian' && g ? guardianWords(g) : quiet || r.lit ? '' : mine ? r.now : r.rule;
        const riddles = r.id === 'guardian' && g && !quiet && !g.passed ? `<span class="qpl-riddles">${Array.from({ length: g.questions }, (_, i) => `<i class="${i < g.toPass ? 'is-asked' : ''}">?</i>`).join('')}<span>Get ${g.toPass} of ${g.questions} right</span></span>` : '';
        const face = r.id === 'guardian' && s.canFace ? `<button type="button" class="qpl-go" data-face-guardian="${esc(mine.id)}">Face the Guardian</button>` : '';
        return `<li class="${r.lit ? 'is-lit' : ''}">${r.id === 'guardian' ? '<span class="qpl-guardian__who" data-guardian></span>' : runeStone(r.id, r.lit)}<div><b>${esc(quiet ? r.gentle : r.deed)}</b>${about ? `<p>${esc(about)}</p>` : ''}${mine && !quiet && !r.lit && r.id !== 'guardian' ? bar(r.share) : ''}${riddles}${face}${r.place && !r.lit ? `<button type="button" class="qpl-see" data-open="${r.place}">See it at ${esc(placeName(r.place))}</button>` : ''}</div>${mine ? `<em>${r.lit ? `${TICK}<span>Done</span>` : 'To do'}</em>` : !quiet && r.from > 1 ? `<em>Level ${r.from}+</em>` : ''}</li>`;
    }).join('');
    const words = !mine ? `When everything a class is asked for is done, the Portal opens.${quiet ? '' : ' Higher levels are asked for more.'}` : s.open ? `${esc(mine.name)} stepped through. Every stone is alight!` : `When all of these are done, the Portal opens for ${esc(mine.name)}.`;
    const arch = `<section class="qpl-card qpl-gate"><header><h3>${s.open ? 'The Portal is open!' : 'How to open the Portal'}</h3>${mine && !quiet && !s.open ? `<strong>${lit} of ${s.steps.length} done</strong>` : ''}</header><p>${words}</p><ul class="qpl-steps">${steps}</ul></section>`;
    const through = s.through.map((p) => `<li class="${p.mine ? 'is-mine' : ''}">${logo(p)}<b>${esc(p.name)}</b><small>${p.throughAt != null ? new Date(p.throughAt).toLocaleDateString('en-GB', DAY) : ''}</small>${quiet ? '' : `<span class="qpl-tag">${rankCrestSvg(p.level, { className: 'qpl-crest' })}${esc(rankForLevel(p.level).title)}</span>`}</li>`).join('');
    const waits = !quiet && s.next ? `<ul class="qpl-waits"><li>${rankCrestSvg(s.next.displayLevel, { className: 'qpl-crest' })}<span><b>${esc(s.next.title)}</b>your next rank</span></li><li>${goldCoinHtml()}<span><b>${s.gold} Gold</b>for every hero</span></li><li>${s.next.adds ? runeStone(s.next.adds.rune.id, true) : PLACE_ICONS.road}<span><b>${s.next.adds ? esc(s.next.adds.rune.id === 'guardian' ? 'The Guardian' : s.next.adds.rune.short) : 'A longer road'}</b>next month</span></li></ul>` : '';
    return arch + card('Stepped through this month', through && `<ol class="qpl-through">${through}</ol>`) + card('Waiting behind the Portal', waits);
}
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** `keepers`: null while the year's record is on its way, false when it cannot be read. */
/** For the youngest the classes stand by name: the book is no ranking. */
export function keepersHtml(keepers, quiet = false) {
    if (keepers === false) return '<p>The year’s record could not be read just now.</p>';
    if (!keepers) return '<p>The Keepers’ book is opening…</p>';
    if (!keepers.length) return ''; const months = keepers[0].months; const rows = quiet ? [...keepers].sort((a, b) => String(a.name).localeCompare(String(b.name))) : keepers;
    return `<p>A star for every month in which a class opened the Portal.</p><table class="qpl-keepers"><thead><tr><td></td>${months.map((m) => `<th scope="col" class="${m.current ? 'is-now' : ''}">${SHORT[Number(m.monthKey.slice(5)) - 1]}</th>`).join('')}</tr></thead><tbody>${rows.map((k) => `<tr class="${k.mine ? 'is-mine' : ''}"><th scope="row">${logo(k)}<span>${esc(k.name)}</span></th>${k.months.map((m) => `<td class="${m.done ? 'is-lit' : ''}">${m.done ? `${PLACE_ICONS.star}<span class="sr-only">opened</span>` : '<i></i>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

/** Everything on the sheet at the side. */
export function placeSheetHtml(info, parties, { quiet = false, monthKey = '', keepers = null } = {}) {
    const many = info.here.length > 5 ? card('Here now', `<div class="qpl-chips">${info.here.map((p) => `<span class="qpl-chip${p.mine ? ' is-mine' : ''}">${logo(p)}<b>${esc(p.name)}</b></span>`).join('')}</div>`) : '';
    const own = info.id === 'bronze' ? (quiet ? '' : ranksHtml(parties)) : info.id === 'portal' ? gateHtml(parties, { quiet, monthKey }) : info.id === 'moonstep' ? card('The Portal Keepers', keepersHtml(keepers, quiet)) : runeHtml(info.id, parties, quiet);
    return own + many + roadHtml(info, quiet) || card('', '<p class="qpl-words">Every class is here. The road waits for you!</p>');
}
export const placeSignHtml = (info, quiet) => `<img src="${placeCrest(info.id)}" alt=""><div><h2 id="qpl-name" tabindex="-1">${esc(info.label)}</h2><p>${milestoneWhere(info, quiet)}</p></div><p class="qpl-tale">${esc(info.tale)}</p>`;
/** `home`: the way out in words. */
export function placeNavHtml(info, home = 'Back to the map') {
    const turn = (id, side) => { const mark = MILESTONES.find((m) => m.id === id); return mark ? `<button type="button" class="qpl-turn qpl-turn--${side}" data-open="${id}" aria-label="${side === 'back' ? 'Before' : 'Next'}: ${esc(mark.label)}"><img src="${placeCrest(id)}" alt="">${PLACE_ICONS.back}<span>${esc(mark.label)}</span></button>` : ''; };
    return `${turn(info.before, 'back')}<button type="button" class="qpl-home" data-place-close>${home}</button>${turn(info.after, 'on')}`;
}
/** A class on the ground: its standard in its own colour, its name, and its children beside it (placePage.js brings their pictures). */
export const folkHtml = ({ party, kids }, info, quiet) => `<span class="qpl-kids">${party.heroes.slice(0, kids).map((h, i) => `<button type="button" data-kid="${i}" aria-label="${esc(String(h.name || '').split(' ')[0])}"></button>`).join('')}</span><span class="qpl-banner" data-cloth="${party.cloth ?? 0}"><i></i><span>${classLogoHtml(party.logo)}</span></span><span class="qpl-name"><b>${esc(party.name)}</b>${info.id === 'portal' ? `<small>${gateLine(party, quiet)}</small>` : party.came?.[info.id] ? `<small>since ${esc(party.came[info.id])}</small>` : ''}</span>`;
export const postcardHtml = (info, quiet) => `<span class="qpl-post__view" data-view><img src="${placeCrest(info.id)}" alt=""></span><span class="qpl-post__foot"><b>${esc(info.label)}</b><small>${milestoneWhere(info, quiet)}</small></span><span class="qpl-post__who">${info.here.slice(0, 4).map((p) => logo(p, p.mine ? ' is-mine' : '')).join('')}<span>${esc(milestoneLine(info, quiet))}</span></span>`;
