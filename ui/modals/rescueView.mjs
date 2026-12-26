// ui/modals/rescueView.mjs — The Great Rescue as markup. Pure: the stage (rescueStage.js) hands in everything,
// the preview page and the guidebook capture draw with the same functions. Styles: styles/great_rescue.css (grc-).
import { escapeHtml as esc } from '../../utils/html.mjs';
import { PLACES } from '../../features/rescue/places.mjs';
import { cornersFor, cornerLight, daysWords, PART_GOLD, WIN_GOLD } from '../../features/rescue/rescueCore.mjs';
import { TRAITS, guestById, questionFor, starterFor, answerFor } from '../../features/rescue/guests.mjs';
import { clueCards, currentTask, speaker } from '../../features/rescue/missions.mjs';
import { rescueIcon } from './rescueIcons.mjs';

/** A picture of the Rescue: 'carnival/lost', 'guests/fox', 'cast/thief'. (Two plain parts, so Vite finds them all.) */
export function pic(path) { const [dir, name] = path.split('/'); return new URL(`../../assets/rescue/${dir}/${name}.webp`, import.meta.url).href; }

/** What the place and its parts are called on screen, by season. */
export const WORDS = Object.freeze({
    winter: { part: 'part of the path', parts: 'parts of the path', back: 'is ready', button: 'Our mission', foe: '', friend: 'eldhorn' },
    carnival: { part: 'corner', parts: 'corners', back: 'is back', button: 'Our mission', foe: 'thief', friend: 'eldhorn' },
    summer: { part: 'part of the harbour', parts: 'parts of the harbour', back: 'is safe', button: 'Our mission', foe: '', friend: 'eldhorn' }
});
export const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const isLittle = (league) => league === 'prejunior';

// ─── The place ───────────────────────────────────────────────────────────────

const box = (p) => `left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%`;

/** The painted place: the lost picture, and over it every corner that has been won back. `light`: 12 numbers 0..1. */
export function worldHtml(season, light = Array(12).fill(0), { heart = 0, saved = 0 } = {}) {
    const p = PLACES[season];
    return `<div class="grc-land" aria-hidden="true">
        <img class="grc-land__lost" src="${pic(`${season}/lost`)}" alt="" decoding="async" draggable="false">
        ${p.corners.map((c, i) => (c ? `<img class="grc-part" data-corner="${i}" src="${pic(`${season}/part-${String(i + 1).padStart(2, '0')}`)}" alt="" decoding="async" draggable="false" style="${box(c)};--on:${light[i] || 0}">` : '')).join('')}
        ${p.heart ? `<img class="grc-part grc-part--heart" src="${pic(`${season}/heart`)}" alt="" decoding="async" draggable="false" style="${box(p.heart)};--on:${heart}">` : ''}
        <img class="grc-land__saved" src="${pic(`${season}/saved`)}" alt="" decoding="async" draggable="false" style="--on:${saved}">
    </div>`;
}

/** Where a class's part stands, in percent of the picture: { x, y, corners }. */
export function placeOf(season, ids, classId) {
    const row = cornersFor(ids).find((r) => r.classId === classId);
    if (!row) return null;
    const spots = row.corners.map((c) => PLACES[season].corners[c]).filter(Boolean);
    const mid = spots[Math.floor((spots.length - 1) / 2)] || { tx: 50, ty: 40 };
    return { x: spots.reduce((s, c) => s + c.tx, 0) / Math.max(1, spots.length), y: mid.ty, corners: row.corners };
}

/** Names stay above the words and the button at the bottom. */
const LOWEST = 69;

/** Where every name hangs, in percent of the picture: near its corner, and never on top of another name. */
export function tagSpots(season, rows, mine = '') {
    const ids = rows.map((r) => r.classId);
    const taken = [];
    return rows.map((r) => ({ r, at: placeOf(season, ids, r.classId) })).filter((x) => x.at)
        .sort((a, b) => (b.r.classId === mine) - (a.r.classId === mine) || a.at.x - b.at.x)
        .map(({ r, at }) => {
            const size = r.classId === mine ? 1.32 : 1.02;
            const w = (Math.min(17, String(r.name).length) * 0.57 + 3.2) * size;
            const h = (r.ready && r.helpers.length ? 6.6 : 4.8) * size;
            const x = Math.min(99 - w / 2, Math.max(1 + w / 2, at.x));
            const free = (y) => taken.every((t) => Math.abs(t.x - x) > (t.w + w) / 2 + 0.4 || Math.abs(t.y - y) > (t.h + h) / 2);
            const y = [0, 1, -1, 2, -2, 3, -3, 4].map((k) => Math.min(LOWEST, at.y + 4) + k * 5).find((q) => q > 27 && q <= LOWEST && free(q)) ?? Math.min(LOWEST, at.y + 4);
            taken.push({ x, y, w, h });
            return { r, x, y };
        });
}

/** One name per class over its corner. */
export function tagsHtml(v, { mine = '', logo = () => '' } = {}) {
    return `<ul class="grc-tags">${tagSpots(v.rescue.season.id, v.rows, mine).map(({ r, x, y }) => {
        const state = r.ready ? 'ready' : r.done ? 'half' : 'open';
        const words = r.ready ? (r.helpers.length ? `ready, with help from ${r.helpers.map((h) => h.name).join(' and ')}` : 'ready') : r.done ? 'one half is ready' : 'still waiting';
        return `<li class="grc-tag is-${state}${r.classId === mine ? ' is-mine' : ''}" data-morph-key="t-${esc(r.classId)}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" aria-label="${esc(`${r.name}: ${words}`)}" title="${esc(`${r.name}: ${words}`)}">
            <span class="grc-tag__logo">${logo(r)}</span><b class="grc-tag__name">${esc(r.name)}</b>${r.ready && r.helpers.length ? `<small class="grc-tag__help">with ${esc(r.helpers.map((h) => h.name).join(' + '))}</small>` : ''}
        </li>`;
    }).join('')}</ul>`;
}

/** The one counter: a lamp per part, a flag at the number we need. */
export function counterHtml(v) {
    const { total, ready, needed } = v.status;
    const w = WORDS[v.rescue.season.id];
    const outcome = v.outcome;
    const line = outcome === 'won' ? `We needed ${needed} and we made ${ready}!` : outcome === 'lost' ? `We needed ${needed}. We made ${ready}.` : ready >= needed ? `${ready} ready: enough to win!` : `${ready} of ${total} ready. We need ${needed}.`;
    return `<div class="grc-count" role="img" aria-label="${esc(`${ready} of ${total} ${w.parts} are ready. ${needed} are needed.`)}">
        <span class="grc-lamps${total > 16 ? ' is-many' : ''}">${Array.from({ length: total }, (_, i) => `<i class="${i < ready ? 'is-on' : ''}">${i + 1 === needed ? rescueIcon('flag', 'grc-lamps__flag') : ''}</i>`).join('')}</span>
        <b>${esc(line)}</b></div>`;
}

/** The projector card: the place as it is now and one line of words. */
export function rescueCardHtml(v) {
    const { rescue, status, outcome } = v;
    const lights = lightsOf(v);
    const line = outcome ? rescue.season[outcome] : rescue.phase === 'news' ? `${rescue.season.news}. It starts in ${daysWords(rescue.daysToStart)}.` : status.missing ? `${status.ready} of ${status.total} parts are ready. We need ${status.needed}.` : `${status.ready} of ${status.total} parts are ready: enough to win!`;
    return `<div class="grc-postcard">${worldHtml(rescue.season.id, lights.light, lights)}</div><p class="sc-text">${esc(line)}</p>`;
}

const btn = (action, label, { icon = '', cls = '', attrs = '', remote = '' } = {}) => `<button type="button" class="grc-btn ${cls}" data-grc="${action}" data-remote="${esc(remote || label)}" ${attrs}>${icon ? rescueIcon(icon) : ''}<span>${esc(label)}</span></button>`;

/** The first view: the place, the counter, one big button. `me`: { row, next, story } of the class in the header. */
export function placeUi(v, me) {
    const { season } = v.rescue;
    const w = WORDS[season.id];
    const next = me?.next || { kind: 'none' };
    const name = me?.row?.name || '';
    let say = '', main = '';
    const other = next.target && next.target.classId !== me?.classId ? next.target.name : '';
    if (v.rescue.phase === 'news') { say = `Something will happen here in ${count(v.rescue.daysToStart, 'day', 'days')}.`; }
    else if (v.outcome) { say = season[v.outcome]; main = btn('film-end', me?.story === 'end' ? 'See how it ended' : 'See the ending again', { cls: `grc-btn--main${me?.story === 'end' ? ' is-new' : ''}`, icon: 'star' }); }
    else if (!me?.classId) { say = 'Choose your class at the top of the page, and its mission will wait here.'; }
    else if (next.kind === 'own') { say = me.row.done ? `${name}: one half is ready. Today we can finish our ${w.part}!` : `${name}: our ${w.part} is waiting for us.`; main = btn('mission', w.button, { cls: 'grc-btn--main is-new', icon: 'lantern' }); }
    else if (next.kind === 'help') { say = me.row ? `Our ${w.part} is ready! ${other} could use some help.` : `${other} could use some help.`; main = btn('mission', `Help ${other}`, { cls: 'grc-btn--main', icon: 'heart' }); }
    else if (next.kind === 'played') { say = next.failed ? 'Our lantern went out today. We try again next lesson.' : me.row?.ready ? 'Well done! That is all for today.' : 'One half is ready! We finish it next lesson.'; }
    else if (next.kind === 'rest') { say = `Every ${w.part} is ready. Now we wait for the ending!`; }
    else if (next.kind === 'look') { say = `${me.name || 'This class'} is with another teacher. You can look around.`; }
    else if (next.kind === 'over') say = 'The week is over.';
    return `<header class="grc-head"><h2 class="grc-title">${esc(season.name)}</h2>${v.status.total && v.rescue.phase !== 'news' ? counterHtml(v) : ''}</header>
        <footer class="grc-foot"><p class="grc-say" data-morph-key="say-${esc(next.kind)}">${esc(say)}</p>${main}
        ${v.rescue.phase === 'news' ? '' : `<button type="button" class="grc-link" data-grc="film-open" data-remote="The story">${rescueIcon('book')}<span>The story</span></button>`}</footer>`;
}

// ─── Before the mission ──────────────────────────────────────────────────────

const HOW = {
    ask: ['Ask to discover', 'The thief hid our colour with one guest. Pick a clue and ask about it. Guests who don’t fit walk away.', 'Look! Ask! Find the guest!'],
    act: ['Act and guess', 'One hero sees a secret and acts it, without a word. The class says what it is, in English.', 'Look! Act! Say it!'],
    guide: ['Guide by voice', 'Read the note, find the right way and say it out loud. Our hero walks where you say.', 'Listen! Say where to go!'],
    build: ['Build with words', 'One hero answers with a full sentence. Every good sentence puts one piece in its place.', 'Say it! Build it!']
};

export function lanternHtml(sparks, max, { big = false } = {}) {
    return `<div class="grc-lantern${big ? ' is-big' : ''}${sparks <= 1 ? ' is-low' : ''}" role="img" aria-label="${sparks} sparks in the lantern">${rescueIcon('lantern', 'grc-lantern__case')}
        <span class="grc-lantern__sparks">${Array.from({ length: max }, (_, i) => `<i class="${i < sparks ? 'is-on' : ''}" style="--i:${i}">${rescueIcon(i < sparks ? 'spark' : 'spent')}</i>`).join('')}</span></div>`;
}

/** Who plays, how, and with how much light. One card, one button. */
export function briefUi({ kind, league, sparks, stars, helping = '' }) {
    const [title, how, little] = HOW[kind];
    return `<section class="grc-card grc-brief"><p class="grc-kicker">${helping ? esc(`For ${helping}`) : 'Our mission'}</p><h2>${esc(title)}</h2><p class="grc-brief__how">${esc(isLittle(league) ? little : how)}</p>
        <div class="grc-brief__light">${lanternHtml(sparks, sparks, { big: true })}<p>${esc(stars > 0 ? `Your ${count(stars, 'star', 'stars')} today lit the lantern: ${count(sparks, 'spark', 'sparks')}.` : `The lantern has ${count(sparks, 'spark', 'sparks')}.`)}<br>${esc('A mistake costs one spark.')}</p></div>
        <div class="grc-row">${btn('begin', 'Let’s go!', { cls: 'grc-btn--main is-new', icon: 'star' })}${btn('home', 'Later', { cls: 'grc-btn--quiet' })}</div></section>`;
}

// ─── The missions ────────────────────────────────────────────────────────────

function face(h) { return h?.avatar ? `<span class="grc-face"><img src="${esc(h.avatar)}" alt=""></span>` : `<span class="grc-face is-letter">${esc((h?.name || '?').trim().charAt(0).toUpperCase())}</span>`; }
const firstName = (h) => String(h?.name || 'Hero').trim().split(/\s+/)[0];

function turnHtml(m, hero, line) {
    return `<div class="grc-turn" data-morph-key="turn-${m.turn}">${face(hero)}<p><b>${esc(firstName(hero))}</b><span>${esc(line)}</span></p>${m.heroes.length > 1 ? `<button type="button" class="grc-mini" data-grc="swap" data-remote="Another hero" title="Another hero" aria-label="Another hero">${rescueIcon('swap')}</button>` : ''}</div>`;
}
const judge = (yes = 'Yes!', more = '') => `<div class="grc-row grc-judge">${btn('yes', yes, { cls: 'grc-btn--yes', icon: 'yes' })}${btn('no', 'Not quite', { cls: 'grc-btn--no', icon: 'again' })}${more}</div>`;
const help = (open, words, label) => (words ? (open ? `<p class="grc-help is-open" data-morph-key="help">${esc(words)}</p>` : `<button type="button" class="grc-link grc-help" data-grc="help" data-remote="${esc(label)}">${rescueIcon('bulb')}<span>${esc(label)}</span></button>`) : '');

export function hudHtml(m) {
    return `<div class="grc-hud">${lanternHtml(m.sparks, m.max)}<ol class="grc-steps" aria-label="${esc(`Step ${m.at + 1} of ${m.tasks.length}`)}">${m.tasks.map((_, i) => `<li class="${i < m.at || (i === m.at && m.phase === 'between') || m.phase === 'done' ? 'is-done' : i === m.at ? 'is-now' : ''}"></li>`).join('')}</ol></div>`;
}

/** Clue cards show the thing itself: a round peephole on a guest that has it. [guest, x%, y%, zoom] */
export const CLUE_CROP = Object.freeze({
    hat: ['fox', 45, 25, 2.7], glasses: ['cat', 45, 43, 2.5], scarf: ['mouse', 43, 61, 2.6], crown: ['mouse', 44, 27, 2.8], balloon: ['rabbit', 72, 22, 3], drum: ['bear', 44, 76, 2.9],
    flower: ['fox', 67, 48, 3.4], lollipop: ['mouse', 67, 46, 3.6], ears: ['donkey', 44, 22, 2.1], wings: ['parrot', 21, 56, 2.9], horns: ['goat', 44, 27, 2.1], spots: ['ladybird', 47, 42, 2.4]
});
export const SWATCH = Object.freeze({ white: '#fbf7f2', brown: '#96582f', green: '#4fb648', orange: '#ee7a26', grey: '#9a9caa', red: '#e0342c' });
function clueArt(clue) {
    const crop = CLUE_CROP[clue];
    if (!crop) return `<span class="grc-peep grc-peep--colour" style="--c:${SWATCH[clue]}"></span>`;
    const [g, x, y, z] = crop;
    return `<span class="grc-peep"><img src="${pic(`guests/${g}`)}" alt="" style="width:${z * 100}%;left:${50 - x * z}%;top:${50 - y * z * 1.2536}%"></span>`;
}
const clueWord = (clue) => (TRAITS[clue] ? TRAITS[clue].word.replace(/^an? /, '') : clue);

function askSet(m, t) {
    const found = t.step === 'done';
    return `<div class="grc-set grc-set--ask" data-morph-key="ask-${m.at}"><img class="grc-set__bg" src="${pic('carnival/crowd')}" alt="">
        <div class="grc-crowd">${t.guests.map((id, i) => { const g = guestById(id); const gone = t.gone.includes(id) || (found && id !== t.secret);
        return `<button type="button" class="grc-guest${gone ? ' is-gone' : ''}${found && id === t.secret ? ' is-found' : ''}" data-morph-key="g-${id}" data-grc="guess" data-id="${id}" ${t.step !== 'choose' || gone ? 'disabled' : `data-remote="It is the ${g.animal}"`} data-remote-group="Who is it?" style="--i:${i}" aria-label="The ${g.animal}"><img src="${pic(`guests/${id}`)}" alt=""><b>${esc(g.animal)}</b></button>`; }).join('')}</div>
        <img class="grc-asker" src="${pic('cast/eldhorn')}" alt=""></div>`;
}

function askUi(m, t, ctx) {
    const hero = ctx.hero(speaker(m));
    const last = t.asked[t.asked.length - 1];
    const left = t.guests.length - t.gone.length;
    const bubble = last && t.step === 'choose' ? `<p class="grc-bubble" data-morph-key="b-${t.asked.length}">${esc(answerFor(last.yes, last.clue, m.league))}</p>` : '';
    if (t.step === 'done') return doneStep(m, `It was the ${guestById(t.secret).animal}!`, 'Our colour comes home.');
    if (t.step === 'say') {
        const full = ctx.help > 1 || (ctx.help && isLittle(m.league));
        return `<section class="grc-panel" data-morph-key="say-${t.clue}">${turnHtml(m, hero, isLittle(m.league) ? 'Ask!' : 'Ask Eldhorn a full question!')}
        <div class="grc-big">${clueArt(t.clue)}<b>${esc(clueWord(t.clue))}</b></div>${ctx.help ? help(true, full ? questionFor(t.clue, m.league) : starterFor(t.clue, m.league)) : ''}
        ${judge('Yes!', `${full ? '' : `<button type="button" class="grc-link" data-grc="help" data-remote="${ctx.help ? 'Whole question' : 'Help'}">${rescueIcon('bulb')}<span>${ctx.help ? 'Whole question' : 'Help'}</span></button>`}<button type="button" class="grc-link" data-grc="back" data-remote="Another clue"><span>Another clue</span></button>`)}</section>`;
    }
    return `${bubble}<section class="grc-panel" data-morph-key="choose-${t.asked.length}">${turnHtml(m, hero, left <= 2 ? 'Who is it?' : 'Pick a clue.')}
        <div class="grc-clues">${clueCards(t).map((c) => `<button type="button" class="grc-clue" data-morph-key="c-${c}" data-grc="clue" data-clue="${c}" data-remote="${esc(clueWord(c))}" data-remote-group="Clues">${clueArt(c)}<b>${esc(clueWord(c))}</b></button>`).join('')}</div>
        ${left <= 4 ? '<p class="grc-hint">Do you know who it is? Press the guest!</p>' : ''}</section>`;
}

function actSet(m, t) {
    const open = t.step === 'peek' || t.step === 'say' || t.step === 'done';
    return `<div class="grc-set grc-set--act" data-morph-key="act"><img class="grc-set__bg" src="${pic('carnival/crowd')}" alt=""><div class="grc-theatre${open ? ' is-open' : ''}"><img src="${pic('carnival/theatre')}" alt="">
        <span class="grc-curtain is-left"><img src="${pic('carnival/curtain-left')}" alt=""></span><span class="grc-curtain is-right"><img src="${pic('carnival/curtain-right')}" alt=""></span></div></div>`;
}

const ACT_ASK = { prejunior: 'What is it?', juniorA: 'What is it?', juniorB: 'What is happening?', a: 'What is happening?', b: 'What happened?', c: 'What is going on?', d: 'How would you put it?' };
function actUi(m, t, ctx) {
    const hero = ctx.hero(speaker(m));
    const name = firstName(hero);
    if (t.step === 'hide') return `<section class="grc-panel" data-morph-key="hide-${m.at}">${turnHtml(m, hero, 'Come and see your secret.')}<div class="grc-big">${rescueIcon('shut')}<b>Everybody else: close your eyes!</b></div>
        <div class="grc-row">${btn('show', 'Show the secret', { cls: 'grc-btn--main', icon: 'look' })}</div>${ctx.wand ? '<p class="grc-hint">Or show the secret on your phone.</p>' : ''}</section>`;
    if (t.step === 'peek') return `<p class="grc-secret" data-morph-key="secret-${m.at}">${esc(t.secret)}</p><section class="grc-panel" data-morph-key="peek-${m.at}">${turnHtml(m, hero, 'Shhh! Read it and remember.')}<div class="grc-row">${btn('ready', 'I’ve got it!', { cls: 'grc-btn--main', icon: 'yes' })}</div></section>`;
    if (t.step === 'done') return doneStep(m, t.say, `Bravo, ${name}!`);
    return `<p class="grc-spot" data-morph-key="spot-${m.at}">${face(hero)}</p><section class="grc-panel" data-morph-key="act-${m.at}">${turnHtml(m, hero, 'Act! No words!')}<div class="grc-big">${rescueIcon('speak')}<b>${esc(ACT_ASK[m.league] || ACT_ASK.a)}</b></div>
        ${judge('They said it!', `<button type="button" class="grc-link" data-grc="show" data-remote="Look again">${rescueIcon('look')}<span>Look again</span></button>`)}</section>`;
}

function buildSet(m, t, ctx) {
    const done = m.at + (m.phase === 'between' || m.phase === 'done' ? 1 : 0);
    return `<div class="grc-set grc-set--build" data-morph-key="build">${Array.from({ length: m.tasks.length + 1 }, (_, i) => `<img class="grc-frame${i <= done ? ' is-on' : ''}" src="${pic(`${ctx.season}/build-${i}`)}" alt="">`).join('')}</div>`;
}
function buildUi(m, t, ctx) {
    const hero = ctx.hero(speaker(m));
    if (t.step === 'done') return doneStep(m, 'It holds!', `Thank you, ${firstName(hero)}.`);
    const gap = ctx.season === 'summer' && /___/.test(t.ask);
    const words = gap ? esc(t.ask).replace('___', '<i class="grc-gap" aria-label="missing word"></i>') : esc(t.ask);
    return `<section class="grc-panel" data-morph-key="b-${m.at}">${turnHtml(m, hero, gap ? (isLittle(m.league) ? 'Listen! Say the missing word!' : 'The fog ate a word. Say the whole sentence!') : isLittle(m.league) ? 'Listen and say it!' : 'Answer with a full sentence.')}<div class="grc-big"><b>${words}</b></div>${ctx.help ? help(true, t.say) : ''}${judge('Yes!', ctx.help ? '' : help(false, t.say, 'Show an answer'))}</section>`;
}

function guideSet(m, t, ctx) {
    const went = t.step === 'done' ? t.went : -1;
    return `<div class="grc-set grc-set--guide" data-morph-key="guide-${m.at}"><img class="grc-set__bg" src="${pic(`${ctx.season}/fork`)}" alt="">
        <div class="grc-ways">${t.ways.map((w, i) => `<button type="button" class="grc-way${t.tried.includes(i) ? ' is-tried' : ''}${went === i ? ' is-right' : ''}" data-grc="way" data-index="${i}" data-remote="${esc(w.say)}" data-remote-group="They said" ${t.step === 'done' || t.tried.includes(i) ? 'disabled' : ''}><img src="${pic(`ways/${w.pic}`)}" alt=""><b>${esc(w.say)}</b></button>`).join('')}</div>
        <img class="grc-walker${went >= 0 ? ` is-gone-${went}` : ''}" src="${ctx.walker}" alt=""></div>`;
}
function guideUi(m, t, ctx) {
    const hero = ctx.hero(speaker(m));
    if (t.step === 'done') return doneStep(m, t.ways[t.went].say, 'On we go!');
    return `<section class="grc-panel grc-panel--note" data-morph-key="n-${m.at}">${turnHtml(m, hero, isLittle(m.league) ? 'Where do we go?' : 'Read the note. Where do we go?')}<div class="grc-big grc-note"><b>${esc(t.note)}</b></div><p class="grc-hint">Say it out loud. Your teacher presses the way you said.</p></section>`;
}

function doneStep(m, big, small) {
    const last = m.at + 1 >= m.tasks.length;
    return `<section class="grc-panel is-done" data-morph-key="done-${m.at}"><div class="grc-big">${rescueIcon('star')}<b>${esc(big)}</b></div><p class="grc-hint">${esc(small)}</p><div class="grc-row">${btn('next', last ? 'Bring it home!' : 'Next', { cls: 'grc-btn--main is-new', icon: last ? 'lantern' : '' })}</div></section>`;
}

const SETS = { ask: [askSet, askUi], act: [actSet, actUi], build: [buildSet, buildUi], guide: [guideSet, guideUi] };
/** ctx: { season, hero(id), help: 0|1|2, walker, wand } */
export function missionSet(m, ctx) { const t = currentTask(m); return t ? SETS[m.kind][0](m, t, ctx) : ''; }
export function missionUi(m, ctx) { const t = currentTask(m); return `${hudHtml(m)}${t ? SETS[m.kind][1](m, t, ctx) : ''}`; }

// ─── After the mission ───────────────────────────────────────────────────────

export function wonMissionUi({ season, ready, helped, name }) {
    const w = WORDS[season];
    const title = helped ? (ready ? `${name}’s ${w.part} ${w.back}!` : `One half more for ${name}!`) : ready ? `Our ${w.part} ${w.back}!` : 'One half is ready!';
    const line = helped ? 'Both our names stay here all week.' : ready ? `+${PART_GOLD} Gold for every hero. It is yours, whatever happens on the last day.` : 'We finish the other half in our next lesson.';
    return `<section class="grc-card grc-result" data-morph-key="won"><h2>${esc(title)}</h2><p>${esc(line)}</p><div class="grc-row">${btn('home', 'See the whole place', { cls: 'grc-btn--main is-new', icon: 'castle' })}</div></section>`;
}
export function outMissionUi({ season }) {
    return `<section class="grc-card grc-result is-out" data-morph-key="out"><h2>The lantern went out</h2><p>${esc(season === 'carnival' ? 'The thief got away with our colour, for today.' : 'It is too dark to go on today.')} We try again next lesson, and another class may help us.</p><div class="grc-row">${btn('home', 'Back', { cls: 'grc-btn--main' })}</div></section>`;
}

// ─── The films ───────────────────────────────────────────────────────────────

/**
 * A film is a list of shots on the living place. A shot: { cam: [x%, y%, zoom], light: 'lost'|'live'|'saved', cast: { who: [x%, foot%, height%, pose] }, say, who (speaker) }.
 * The stage moves from one shot to the next; the teacher presses, or it goes on by itself after a calm reading time.
 */
export function openingShots(v) {
    const shots = firstShots(v);
    const after = v.before && AFTER_A_LOSS[v.before];
    return after ? [{ ...shots[0], say: after }, ...shots] : shots;
}

/** The school lost the Rescue before this one: the story remembers it, and goes on. */
const AFTER_A_LOSS = {
    winter: 'This winter the ice was too strong. Only the spring sun let Eldhorn go. He did not forget that we tried.',
    carnival: 'At carnival the Mask Thief got away with our colours. This time we stay closer together.',
    summer: 'Last summer the fog came in, and we forgot many words. We found them again, one by one.'
};

function firstShots(v) {
    const { needed, total } = v.status;
    const rule = { cam: [50, 55, 1], light: 'live', say: `Every class makes one part. We need ${needed} of ${total} by the end of the week, or we lose.`, tags: true };
    const E = (x, h = 62, pose = '') => ({ eldhorn: [x, 96, h, pose] });
    if (v.rescue.season.id === 'carnival') return [
        { cam: [50, 52, 1.25], light: 'saved', say: 'It is carnival night. Everybody is here!' },
        { cam: [40, 60, 1.5], light: 'saved', cast: E(33), say: 'This is Eldhorn. He looks after our land, and he loves the carnival.' },
        { cam: [58, 62, 1.45], light: 'saved', cast: { ...E(33, 62, 'alert'), thief: [68, 95, 52, 'jump'] }, say: 'But somebody came without an invitation …' },
        { cam: [66, 66, 1.9], light: 'saved', cast: { ...E(33, 62, 'alert'), thief: [68, 95, 52, 'laugh'] }, who: 'thief', say: '“What lovely colours! What lovely faces! Now they are MINE!”' },
        { cam: [50, 55, 1.05], light: 'lost', drain: true, cast: { ...E(33, 62, 'sad'), thief: [84, 95, 46, 'laugh'] }, say: 'The Mask Thief took every colour and every face.' },
        { cam: [38, 62, 1.5], light: 'lost', cast: E(33, 62, 'alert'), who: 'eldhorn', say: '“He hides our colours in this very square. Will you help me find them?”' },
        rule
    ];
    if (v.rescue.season.id === 'winter') return [
        { cam: [50, 50, 1.2], light: 'saved', say: 'Every winter, Eldhorn brings the stars down from the mountain.' },
        { cam: [50, 34, 1.4], light: 'lost', drain: true, say: 'This year the stars did not come. And Eldhorn did not come home.' },
        { cam: [50, 24, 1.9], light: 'lost', say: 'Look! He is inside the frozen waterfall!' },
        { cam: [50, 68, 1.6], light: 'lost', say: 'The path is broken and the fires are cold. Nobody can reach him alone.' },
        rule
    ];
    return [
        { cam: [50, 50, 1.2], light: 'saved', say: 'Summer is almost here. The harbour is full of songs.' },
        { cam: [42, 60, 1.5], light: 'saved', cast: E(30), say: 'Eldhorn hears something. The wind has changed …' },
        { cam: [50, 45, 1.15], light: 'lost', drain: true, cast: E(30, 62, 'alert'), say: 'A strange fog comes from the sea. It is the Forgetting Fog. It eats words!' },
        { cam: [40, 62, 1.6], light: 'lost', cast: E(30, 62, 'sad'), who: 'eldhorn', say: '“Quick, we must … we must … Oh no. What is the word?”' },
        { cam: [50, 55, 1.05], light: 'lost', cast: E(30), say: 'But the fog is afraid of one thing: children who speak.' },
        rule
    ];
}

export function endingShots(v) {
    const { ready, needed, total } = v.status;
    const id = v.rescue.season.id;
    const E = (x, pose = '', h = 62) => ({ eldhorn: [x, 96, h, pose] });
    const names = v.rows.filter((r) => r.ready).map((r) => r.name);
    const gold = { cam: [50, 55, 1], light: 'saved', party: true, cast: E(30, 'dance'), say: `Thank you, heroes! +${WIN_GOLD} Gold for every hero of the school.`, names };
    if (v.outcome === 'won') {
        if (id === 'carnival') return [
            { cam: [50, 55, 1], light: 'live', tags: true, say: `The week is over. We needed ${needed} of ${total} corners …` },
            { cam: [50, 52, 1.35], light: 'saved', burst: true, say: `… and we have ${ready}! The carousel is bright again!` },
            { cam: [53, 64, 1.5], light: 'saved', cast: { ...E(36), thief: [66, 95, 52, 'shake'] }, who: 'thief', say: '“My colours! My beautiful colours! Oh … my mask!”' },
            { cam: [66, 70, 2.1], light: 'saved', cast: { ...E(36), 'thief-bare': [66, 95, 52, 'pop'] }, say: 'The thief is … a raccoon!' },
            { cam: [66, 68, 1.8], light: 'saved', cast: { ...E(36), 'thief-bare': [66, 95, 52, 'sad'] }, who: 'thief-bare', say: '“I only wanted somebody to dance with me.”' },
            { cam: [50, 62, 1.35], light: 'saved', cast: { ...E(38, 'dance'), 'thief-bare': [60, 95, 50, 'dance'] }, who: 'eldhorn', say: '“Then next time, just ask! Come and dance!”' },
            { ...gold, cast: { ...E(27, 'dance'), 'thief-bare': [71, 95, 46, 'dance'] } }
        ];
        if (id === 'winter') return [
            { cam: [50, 55, 1], light: 'live', tags: true, say: `The week is over. We needed ${needed} of ${total} parts of the path …` },
            { cam: [50, 50, 1.2], light: 'saved', burst: true, say: `… and we have ${ready}! Every fire burns. The ice begins to sing.` },
            { cam: [50, 26, 1.8], light: 'saved', say: 'Crack! Crack! CRASH!' },
            { cam: [46, 62, 1.6], light: 'saved', cast: E(46, 'pop'), who: 'eldhorn', say: '“Brrr! I heard you. I heard every word you said.”' },
            { ...gold, cast: E(50, 'dance') }
        ];
        return [
            { cam: [50, 55, 1], light: 'live', tags: true, say: `The week is over. We needed ${needed} of ${total} parts of the harbour …` },
            { cam: [50, 48, 1.25], light: 'saved', burst: true, say: `… and we have ${ready}! The lighthouse shines and the fog runs away!` },
            { cam: [40, 62, 1.6], light: 'saved', cast: E(36, 'pop'), who: 'eldhorn', say: '“Sea! Boat! Friend! Summer! I have all my words again!”' },
            gold
        ];
    }
    const lost = { carnival: ['The Mask Thief runs over the roofs with the rest of our colours.', '“We were so close. He will come back … and so will we.”'], winter: ['The ice is too strong. Eldhorn sleeps on, and the stars stay high this winter.', '… but in the ice, one eye is open. He knows that we tried.'], summer: ['The fog comes in over the harbour. One by one, the lamps go out.', '“I forgot many words. But I did not forget you.”'] }[id];
    return [
        { cam: [50, 55, 1], light: 'live', tags: true, say: `The week is over. We needed ${needed} of ${total}.` },
        { cam: [50, 52, 1.15], light: 'live', tags: true, say: `We have ${ready}. It is not enough.` },
        { cam: id === 'winter' ? [50, 32, 1.4] : [53, 56, 1.35], light: 'live', dim: true, cast: id === 'carnival' ? { ...E(30, 'sad'), thief: [74, 95, 50, 'run'] } : {}, say: lost[0] },
        { cam: id === 'winter' ? [50, 24, 1.9] : [36, 62, 1.5], light: 'live', dim: true, cast: id === 'winter' ? {} : E(30, 'sad'), who: id === 'winter' ? '' : 'eldhorn', say: lost[1] },
        { cam: [50, 55, 1], light: 'live', tags: true, say: ready ? `${count(ready, 'part stays', 'parts stay')} bright. Nobody can take ${ready === 1 ? 'it' : 'them'} away. Next time, together!` : 'Next time, together!' }
    ];
}

/** How long a line stays when nobody presses: about 2.4 words a second, never under 4 seconds. */
export const readingMs = (say) => Math.max(4000, 1800 + String(say || '').split(/\s+/).length * 420);

export function filmUi(shot, i, all) {
    const last = i === all.length - 1;
    return `<div class="grc-film"><p class="grc-caption${shot.who ? ` is-voice is-${shot.who}` : ''}" data-morph-key="cap-${i}">${esc(shot.say)}</p>
        ${shot.names?.length ? `<ul class="grc-credits" data-morph-key="credits">${shot.names.map((n, k) => `<li style="--i:${k}">${esc(n)}</li>`).join('')}</ul>` : ''}
        <div class="grc-row">${last ? btn('film-done', 'To the place', { cls: 'grc-btn--main is-new', icon: 'castle' }) : btn('film-next', 'Next', { cls: 'grc-btn--quiet' })}${last ? '' : '<button type="button" class="grc-link" data-grc="film-done" data-remote="Skip"><span>Skip</span></button>'}</div></div>`;
}

/** Eldhorn dresses for the season: lanterns at carnival, a scarf in winter, flowers in summer. */
const dressed = (who, season) => (who === 'eldhorn' && (season === 'winter' || season === 'summer') ? `eldhorn-${season}` : who);

export function actorsHtml(cast = {}, season = '') {
    return Object.entries(cast).map(([who, [x, foot, h, pose]]) => `<div class="grc-actor grc-actor--${who} is-${pose || 'calm'}" data-morph-key="a-${who}" style="left:${x}%;bottom:${100 - foot}%;height:${h}%"><i class="grc-actor__shadow"></i><img src="${pic(`cast/${dressed(who, season)}`)}" alt=""></div>`).join('');
}

/** The lights of the place now: every corner by its classes, the heart when enough are ready. */
export function lightsOf(v) {
    if (v.rescue.phase === 'news') return { light: Array(12).fill(1), heart: 1, saved: 1 };
    return { light: cornerLight(v.status), heart: v.status.enough ? 1 : 0, saved: v.outcome === 'won' ? 1 : 0 };
}
