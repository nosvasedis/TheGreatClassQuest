// Try-it page of the Quest cursor. Never contacts the database.
import { setupQuestCursor } from '../ui/questCursor.js';
import { ALL_FRAMES, FORMS, GLINTS, LOOPS, NUDGES, PRESS, PRESSED, cursorPath, restFrame } from '../ui/questCursorCore.mjs';
import first from '../ui/questCursorArt/first64.js';
import more from '../ui/questCursorArt/more64.js';

setupQuestCursor();
const art = { ...first, ...more };
const src = name => `data:image/webp;base64,${art[name][2]}`;
const $ = id => document.getElementById(id);
const NAMES = { default: 'Arrow', pointer: 'Hand', star: 'Award star', coin: 'Price', text: 'Text', quill: 'Writing', wait: 'Loading', progress: 'Working', grab: 'Can hold', grabbing: 'Holding', blocked: 'Not now', help: 'Help', crosshair: 'Exact spot', move: 'Move', 'zoom-in': 'Closer', 'zoom-out': 'Further' };

const GROUNDS = [['White page', '#fff'], ['Parchment', 'linear-gradient(#fbf0d6, #eed9ac)'], ['Day sky', 'linear-gradient(#7de3ff, #b9e2ff)'], ['Night sky', 'linear-gradient(#141040, #2b2170)', '#fff'], ['Purple silk', 'linear-gradient(#7c4ddb, #5526b3)', '#fff'], ['Gold', 'linear-gradient(#ffe08a, #f7b42c)']];
$('qcp-grounds').innerHTML = GROUNDS.map(([label, back, ink = '#33246e']) => `<div class="qcp-ground" style="background:${back};color:${ink}"><b>${label}</b><div class="qcp-spots">${
    Object.keys(FORMS).map(form => {
        const css = form === 'star' ? 'pointer' : FORMS[form][2];
        const spot = `<img src="${src(restFrame(form))}" alt="">${NAMES[form]}`;
        if (form === 'quill') return `<label class="qcp-spot" contenteditable="true" spellcheck="false" style="cursor:text">${spot}</label>`;
        if (form === 'star') return `<span class="aw-stars" style="display:contents"><button class="qcp-spot" style="color:inherit;padding:0">${spot}</button></span>`;
        return `<div class="qcp-spot${form === 'coin' ? ' shop-buy-btn' : ''}" ${form === 'coin' ? 'role="button"' : ''} style="cursor:${css}">${spot}</div>`;
    }).join('')}</div></div>`).join('');

let clock = 0;
function showBig(name) {
    const [x, y] = art[name], big = $('qcp-big');
    big.src = src(name);
    // 8 times life size, with the aiming point always on the ring.
    big.style.left = `${128 - x * 8}px`;
    big.style.top = `${128 - y * 8}px`;
}
function playSlowly(frames) {
    clearTimeout(clock);
    $('qcp-film').innerHTML = frames.map(name => `<img src="${src(name)}" alt="" title="${name}">`).join('');
    let i = 0;
    const next = () => { showBig(frames[i++ % frames.length]); clock = setTimeout(next, Number($('qcp-speed').value) * (i % frames.length === 1 || i % frames.length === 0 ? 2.4 : 1)); };
    next();
}
const there = (a, b) => [restFrame(a), ...cursorPath(a, b), restFrame(b), ...cursorPath(b, a)];
const SHOWS = [
    ...[['default', 'pointer'], ['default', 'quill'], ['default', 'text'], ['pointer', 'grab'], ['grab', 'grabbing'], ['pointer', 'blocked'], ['pointer', 'star'], ['pointer', 'coin'], ['default', 'wait'], ['default', 'progress'], ['default', 'help'], ['default', 'move'], ['default', 'crosshair'], ['default', 'zoom-in'], ['default', 'zoom-out']]
        .map(([a, b]) => [`${NAMES[a]} ⇄ ${NAMES[b]}`, there(a, b)]),
    ['Hourglass', LOOPS.wait.map((_, i) => `wait.${i}`)], ['Working', LOOPS.progress.map((_, i) => `progress.${i}`)],
    ...PRESSED.slice(0, 2).map(form => [`${NAMES[form]}: press`, [form, ...Object.keys(PRESS).map(kind => `${form}!${kind}`)]]),
    ['Not now: a small shake', ['blocked', ...Object.keys(NUDGES).map(kind => `blocked!${kind}`)]],
    ...Object.keys(GLINTS).map(form => [`${NAMES[form]}: resting gleam`, [form, ...GLINTS[form].map((_, i) => `${form}*${i}`)]]),
    ['Every picture', ALL_FRAMES],
];
$('qcp-roads').innerHTML = SHOWS.map(([label], i) => `<button data-show="${i}">${label.replace('⇄', 'to')}</button>`).join('');
$('qcp-roads').addEventListener('click', event => { const i = event.target.dataset?.show; if (i) playSlowly(SHOWS[i][1]); });
playSlowly(SHOWS[0][1]);
$('qcp-field').innerHTML = Array.from({ length: 150 }, (_, i) => `<button${i % 13 === 7 ? ' disabled' : ''}>${i + 1}</button>`).join('');
$('qcp-work').addEventListener('click', ({ currentTarget: button }) => {
    button.setAttribute('aria-busy', 'true');
    setTimeout(() => button.removeAttribute('aria-busy'), 3000);
});
