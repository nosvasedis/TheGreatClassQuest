// Carries out the plan of Home's director (features/homeDirector.mjs) on the computer: asks it for
// each drawing, marks pieces open or small, hangs the notes it chose, and keeps the teacher's own
// folds for the day. A fold moves only by transform and opacity; reduced motion just changes.
import { directHome, directNotes, HOME_PIECES } from './homeDirector.mjs';
import { glide } from './homeTurn.js';
import { toIsoDay } from '../utils/schoolCalendar.mjs';

const KEY = 'gcq-home-folds';
const NAMES = { road: 'the road to the Portal', weather: 'the weather', medals: "the school's numbers", tale: 'the words about today' };

let asked = null; // the last question, asked again when a fold or the window changes
let plan = null;
let watching = false;

const panel = () => document.querySelector('#home-dashboard-container .greeting-panel');

let kept = null;
function choicesOf(view) {
    const day = toIsoDay(new Date());
    if (kept?.day !== day) {
        try { kept = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { kept = null; }
        if (kept?.day !== day) kept = { day };
    }
    return kept[view] || {};
}
function keepChoices(view, choices) {
    choicesOf(view);
    kept[view] = choices;
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (_) { /* kept until the page closes */ }
}

/** The room the scene has: measured when it is on the page, worked out from the window before. */
function sceneRoom() {
    const scene = panel();
    if (scene?.offsetHeight) return { width: scene.offsetWidth, height: scene.offsetHeight };
    const head = document.getElementById('award-header-atmosphere')?.offsetHeight || 122;
    return { width: window.innerWidth, height: Math.max(464, window.innerHeight - head - 30) };
}

/** The plan for this drawing of Home. */
export function planHome({ view, stepKind, facts }) {
    asked = { view, stepKind, facts };
    plan = directHome({ ...asked, room: sceneRoom(), choices: choicesOf(view) });
    return plan;
}

/** A piece the director may fold, with the button that does it. */
export function foldHtml(key, inner) {
    if (!inner) return '';
    const open = plan.pieces[key] === 'open';
    const words = `${open ? 'Fold' : 'Open'} ${NAMES[key]}`;
    return `<div class="hv-fold hv-fold--${key}" data-morph-key="fold-${key}" data-fold="${key}" data-state="${open ? 'open' : 'small'}">${inner}<button type="button" class="hv-fold__btn" data-home-fold="${key}" aria-expanded="${open}" aria-label="${words}" title="${words}"><i class="fas fa-chevron-up" aria-hidden="true"></i></button></div>`;
}

/** Folds everything at once, or hands the page back to the director. */
export function clearViewHtml() {
    const words = plan.ownChoices ? 'Let Home choose what to show' : 'Clear the view';
    return `<button type="button" class="hv-clear${plan.ownChoices ? ' is-on' : ''}" data-home-clear aria-label="${words}" title="${words}"><i class="fas ${plan.ownChoices ? 'fa-wand-magic-sparkles' : 'fa-mountain-sun'}" aria-hidden="true"></i></button>`;
}

export const moreNotesHtml = '<button type="button" id="home-notes-more" class="hv-notes-more" data-home-notes hidden></button>';

/** Marks a note with its weight for the director. */
export const weighNote = (weight, html) => html.replace(/^(\s*<\w+)/, `$1 data-weight="${weight}"`);

/** Hangs the notes the director chose and tucks the others behind "more". Safe to call at any time. */
export function hangNotes(root = document) {
    const cord = root.querySelector('#home-reminders-container'); const more = root.querySelector('#home-notes-more');
    if (!cord || !more || !plan) return;
    const notes = [...cord.children];
    const { shown, hidden } = directNotes(notes.map((n) => n.dataset.weight ?? 90), plan.notes);
    notes.forEach((n, i) => n.classList.toggle('is-tucked', !shown[i]));
    const open = plan.notes.choice === 'open';
    more.hidden = !hidden && !(open && notes.length > 1);
    more.setAttribute('aria-expanded', String(open));
    const words = open ? 'Fold the notes' : `${hidden} ${shown.some(Boolean) ? 'more ' : ''}${hidden === 1 ? 'note' : 'notes'}`;
    if (more.textContent !== words) more.textContent = words;
}

/** The plan again on the page as it stands. */
function applyPlan() {
    const scene = panel();
    if (!scene || !asked) return;
    plan = directHome({ ...asked, room: sceneRoom(), choices: choicesOf(asked.view) });
    scene.toggleAttribute('data-no-line', !plan.line);
    scene.toggleAttribute('data-no-names', !plan.names);
    scene.querySelectorAll('[data-fold]').forEach((el) => {
        const tpl = document.createElement('template'); tpl.innerHTML = foldHtml(el.dataset.fold, ' ');
        const next = tpl.content.firstElementChild; const btn = el.querySelector('[data-home-fold]'); const now = next.querySelector('button');
        el.dataset.state = next.dataset.state;
        ['aria-expanded', 'aria-label', 'title'].forEach((a) => btn.setAttribute(a, now.getAttribute(a)));
    });
    const clear = scene.querySelector('[data-home-clear]');
    if (clear) { const tpl = document.createElement('template'); tpl.innerHTML = clearViewHtml(); const n = tpl.content.firstElementChild; clear.className = n.className; clear.innerHTML = n.innerHTML; clear.title = n.title; clear.setAttribute('aria-label', n.title); }
    hangNotes();
}

/** Attributes of the scene that the plan sets. */
export const sceneAttrs = () => `${plan.line ? '' : ' data-no-line'}${plan.names ? '' : ' data-no-names'}`;

/** Changes the plan with everything gliding to its new place. */
function change(choices) {
    const scene = panel(); const view = asked.view;
    const states = () => new Map([...scene.querySelectorAll('[data-fold]')].map((el) => [el, el.dataset.state]));
    const before = states();
    const tucked = new Set(scene.querySelectorAll('.is-tucked'));
    keepChoices(view, choices);
    glide([...scene.querySelectorAll('.hv-fold, .hv-do > :not(.hv-fold), #home-reminders-container > :not(.is-tucked), .hv-notes-more:not([hidden])')], applyPlan);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const enter = (el, i = 0) => el.animate([{ opacity: 0, scale: '0.94' }, { opacity: 1, scale: '1' }], { duration: 340, delay: i * 45, easing: 'cubic-bezier(.25, 1.2, .45, 1)', fill: 'backwards' });
    before.forEach((state, el) => { if (el.dataset.state !== state) enter(el); });
    [...scene.querySelectorAll('#home-reminders-container > :not(.is-tucked)')].filter((n) => tucked.has(n)).forEach(enter);
}

/** The fold buttons, and a fresh look whenever the window or the notes change. Wired once. */
export function wakeFolds(container) {
    const cord = container.querySelector('#home-reminders-container');
    if (cord && !cord.dataset.hung) { cord.dataset.hung = '1'; new MutationObserver(() => hangNotes()).observe(cord, { childList: true }); }
    if (watching) return;
    watching = true;
    let timer = 0;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(applyPlan, 160); });
    container.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-home-fold], [data-home-clear], [data-home-notes]');
        if (!btn || !asked) return;
        const choices = { ...choicesOf(asked.view) };
        if (btn.hasAttribute('data-home-clear')) {
            change(plan.ownChoices ? {} : Object.fromEntries([...HOME_PIECES[asked.view], 'notes'].map((k) => [k, 'small'])));
            return;
        }
        const key = btn.dataset.homeFold || 'notes';
        const isOpen = key === 'notes' ? plan.notes.choice === 'open' : plan.pieces[key] === 'open';
        // Folding opened notes hands them back to the director.
        if (key === 'notes' && isOpen) delete choices.notes; else choices[key] = isOpen ? 'small' : 'open';
        change(choices);
    });
}
