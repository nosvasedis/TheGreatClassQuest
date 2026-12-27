// Dev-only preview of the Hero of the Day show with made-up children, no Firebase, nothing saved.
// /hero-of-the-day-preview.html[?play=1][&n=14][&act=flight|carousel|ray][&month=0-11][&long=1|0][&calm=1][&lite=1][&mute=1][&hero=2][&wait=ms][&cancel=ms][&living=1]
import '../style.css';
import { heroModalsHTML } from '../templates/modals/hero.js';
import { openHeroOfDayShow, stopHeroOfDayReveal, warmHeroOfDayShow } from '../ui/modals/heroOfDayReveal.js';
import { openDawnSound } from '../features/heroDawn/sound.js';
import { ACTS, BAR, buildShowPlan } from '../features/heroDawn/plan.mjs';

document.body.insertAdjacentHTML('beforeend', heroModalsHTML);
const params = new URLSearchParams(location.search);

const face = (sky, skin, hair, shirt) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><radialGradient id="s" cx=".4" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="200" height="200" fill="${sky}"/><path d="M30 200c0-50 30-64 70-64s70 14 70 64Z" fill="${shirt}"/><circle cx="100" cy="92" r="50" fill="${skin}"/><path d="M48 92c-6-50 26-66 54-66s58 18 50 66c-8-22-22-34-52-34S56 72 48 92Z" fill="${hair}"/><circle cx="82" cy="96" r="6" fill="#33223a"/><circle cx="118" cy="96" r="6" fill="#33223a"/><path d="M82 116q18 16 36 0" stroke="#9a4a3a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="100" cy="92" r="50" fill="url(#s)"/></svg>`);
const LOOKS = [['#bfe3ff', '#f5cba7', '#5b3420', '#e11d48'], ['#ffe0b0', '#e8b48c', '#1f1a26', '#2563eb'], ['#d8f5d0', '#f8d8bd', '#c98a2b', '#7c3aed'], ['#f6d3ea', '#d9a074', '#2b1b12', '#059669'], ['#e2dcff', '#f2c6a0', '#8a3b12', '#f59e0b']];
const NAMES = ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Konstantinos Papakonstantinou', 'Αναστασία Χατζηγεωργίου', 'Petros Nikolaou', 'Zoe Laskari', 'Orion Pappas', 'Dafne Alexiou', 'Leo Markou', 'Thalia Roussou', 'Maria Vlachou', 'Γιώργος Αντωνίου', 'Iris Manou', 'Manos Kritikos', 'Rea Stathi', 'Spyros Fotiou', 'Danae Karra', 'Alexandros Theodorakopoulos', 'Lydia Zervou', 'Aris Boukas', 'Christina Lambrou', 'Vasilis Makris', 'Eva Pavlou', 'Stefanos Karras'];
const children = NAMES.map((name, i) => ({ id: `made-up-${i}`, name, avatar: i % 5 === 3 || i === 7 ? null : face(...LOOKS[(i * 3 + (i >> 2)) % LOOKS.length]) }));
const AWARDS = [[{ reason: 'teamwork', stars: 2 }, { reason: 'focus', stars: 1 }], [{ reason: 'creativity', stars: 1 }], [], [{ reason: 'story_weaver', stars: 1 }], [{ reason: 'respect', stars: 1 }], [{ reason: 'welcome_back', stars: 0.5 }]];

// ?living=1: Living Heroes, who come alive when the crown finds them.
if (params.has('living')) {
    const [state, { dressPreview }] = await Promise.all([import('../state.js'), import('../tools/livingPreview.js')]);
    state.setAllStudents(children); await dressPreview();
    children.splice(0, children.length, ...state.get('allStudents'));
}
const pick = {
    n: Number(params.get('n') || 14), act: params.get('act') || 'any', month: Number(params.get('month') ?? new Date().getMonth()),
    long: params.has('long') ? params.get('long') === '1' : null, calm: params.get('calm') === '1', lite: params.get('lite') === '1', mute: params.get('mute') === '1'
};

function play() {
    const heroes = children.slice(0, pick.n);
    const at = params.has('hero') ? Number(params.get('hero')) % pick.n : Math.floor(Math.random() * pick.n);
    const show = openHeroOfDayShow({
        classId: 'made-up-class', heroes, month: pick.month, act: pick.act === 'any' ? null : pick.act, long: pick.long,
        muted: pick.mute, ...(pick.calm ? { calm: true } : {}), ...(pick.lite ? { lite: true } : {})
    });
    if (params.has('cancel')) setTimeout(() => show.cancel(), Number(params.get('cancel')));
    // The real app saves the crown here; the preview only waits as long as a save takes.
    else setTimeout(() => show.crown({ heroId: heroes[at].id, awards: AWARDS[at % AWARDS.length], onClosed: () => { window.pvClosed = (window.pvClosed || 0) + 1; } }), Number(params.get('wait') || 700));
    window.pvShow = show;
    return show;
}

document.getElementById('hero-celebration-close-btn').addEventListener('click', () => {
    const modal = document.getElementById('hero-celebration-modal');
    modal.classList.add('is-leaving');
    stopHeroOfDayReveal();
    setTimeout(() => modal.classList.add('hidden'), 300);
});

const group = (key, options) => options.map(([value, label]) => `<button type="button" class="gcq-btn gcq-btn--quiet gcq-btn--sm" data-key="${key}" data-value="${value}">${label}</button>`).join('');
const main = document.getElementById('app-screen');
main.innerHTML = `
    <h1>Hero of the Day</h1>
    <p>Made-up children. Nothing here is saved.</p>
    <div><button type="button" class="gcq-btn gcq-btn--gold" data-play>Crown today’s hero</button></div>
    <section><h2>Children in class today</h2><div>${group('n', [1, 2, 3, 6, 9, 14, 20, 25].map((n) => [n, n]))}</div></section>
    <section><h2>How the class is kept waiting</h2><div>${group('act', [['any', 'Surprise me'], ['flight', 'The crown flies'], ['carousel', 'The ring turns'], ['ray', 'The first ray']])}</div></section>
    <section><h2>Season</h2><div>${group('month', [[0, 'Winter'], [3, 'Spring'], [6, 'Summer'], [9, 'Autumn']])}</div></section>
    <section><h2>Other</h2><div>
        <label><input type="checkbox" data-flag="calm"> Calm motion</label><label><input type="checkbox" data-flag="lite"> Light computer</label><label><input type="checkbox" data-flag="mute"> No sound</label>
    </div></section>
    <section><h2>Listen: the whole music of each way</h2><div>${ACTS.flatMap((act, i) => [false, true].map((long) => `<button type="button" class="gcq-btn gcq-btn--sm" data-listen="${act}" data-long="${long ? 1 : 0}">${['The crown flies', 'The ring turns', 'The first ray'][i]}, ${long ? 'long' : 'short'}</button>`)).join('')}<button type="button" class="gcq-btn gcq-btn--danger gcq-btn--sm" data-stop>Stop</button></div></section>
    <section><h2>Listen: one sound at a time</h2><div>${[['night', 'Waiting (repeats)'], ['rise', 'Lanterns rise'], ['pass', 'Passing by'], ['light', 'A lantern lights'], ['hover', 'Will it be you?'], ['away', 'On it goes'], ['tick', 'The ring ticks'], ['hush', 'Heartbeats in the dark'], ['drop', 'The crown falls'], ['crown', 'The sun rises'], ['cheer', 'The class cheers'], ['ribbon', 'The name'], ['story', 'The story']].map(([name, label]) => `<button type="button" class="gcq-btn gcq-btn--quiet gcq-btn--sm" data-sound="${name}">${label}</button>`).join('')}</div></section>`;

const paint = () => {
    main.querySelectorAll('[data-key]').forEach((b) => b.setAttribute('aria-pressed', String(String(pick[b.dataset.key]) === b.dataset.value)));
    main.querySelectorAll('[data-flag]').forEach((b) => { b.checked = pick[b.dataset.flag]; });
};
let ear = null;
const quiet = () => { ear?.close(0.2); ear = null; };
main.addEventListener('change', (e) => { if (e.target.dataset.flag) pick[e.target.dataset.flag] = e.target.checked; });
main.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.key) { pick[b.dataset.key] = b.dataset.key === 'act' ? b.dataset.value : Number(b.dataset.value); paint(); return; }
    quiet();
    if ('play' in b.dataset) play();
    else if (b.dataset.sound) { ear = openDawnSound({ act: 'flight' }); ear.play(b.dataset.sound, { group: 'show', loop: b.dataset.sound === 'night' }); }
    else if (b.dataset.listen) {
        const ids = children.slice(0, 9).map((c) => c.id);
        ear = openDawnSound({ act: b.dataset.listen });
        ear.opening(performance.now());
        ear.suspense(buildShowPlan({ ids, heroId: ids[4], act: b.dataset.listen, long: b.dataset.long === '1' }), performance.now() + 4 * 1000 * BAR / 4 + 600);
    }
});
paint();
window.pvPlay = play;
if (params.get('play') === '1') play();
else warmHeroOfDayShow({ classId: 'made-up-class', count: pick.n });
