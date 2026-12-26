// ui/wallpaperScenes.js: Projector Mode (The Director). Turns a card into a pop-up page: the painted place
// and the sculpted things of ui/wallpaperStage.mjs, the heroes on it, and the card's words with their emoji
// drawn as the same things. Also wakes the stage once the card has arrived, and folds it when the card goes.
import '../styles/wallpaper_stage.css';
import * as state from '../state.js';
import { hasLivingHero } from '../features/heroForge/heroFacts.mjs';
import { detectDevicePerformance } from '../utils/devicePerformance.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import { classIconSvg } from './classIcons/index.mjs';
import { heroFaceAttr } from './core/heroFace.mjs';
import { dayCharmHtml, dayCharmName } from './dayCharms.mjs';
import { buildSkyCardInner, escapeCardText as esc, getCardFamilyKey, getFamilyByKey } from './wallpaperDeck.mjs';
import { FAMILY_THING, sculptText, stageFor, stageHtml, thingOfGlyph } from './wallpaperStage.mjs';

const art = import.meta.glob('../assets/pages/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
/** The address of a sculpted picture: 'cat', 'at-forest'. */
export const pictureOf = (name) => art[`../assets/pages/${name}.webp`] || '';
export const thingHtml = (name, className = '') => `<img class="sc-thing${className ? ` ${className}` : ''}" src="${pictureOf(name)}" alt="" draggable="false">`;
/** The thing a family of cards is known by: on its cards and on its drawer in the cabinet. */
export const familyThingHtml = (family) => thingHtml(FAMILY_THING[family] || FAMILY_THING.realm);

const machine = detectDevicePerformance();
/** How many heroes breathe and move at once; the others stand still beside them. */
const LIVE = machine.reducedMotion ? 0 : { high: 3, mid: 2 }[machine.tier] || 1;

const studentById = (id) => (state.get('allStudents') || []).find((s) => s.id === id) || null;
const teacherFigure = () => { const mine = state.get('teacherHero'); return mine?.look ? mine : null; };
/** Has this one a living figure to stand on the stage? 'teacher' is the teacher's own Quest Master. */
export const canStand = (id) => (id === 'teacher' ? Boolean(teacherFigure()) : hasLivingHero(studentById(id)));

// ─── Words: emoji become things ─────────────────────────────────────────────

const drawnGlyph = (glyph, thing) => {
    if (thing) return thingHtml(thing);
    if (dayCharmName(glyph)) return dayCharmHtml(glyph, { className: 'sc-thing' });
    return classIconSvg(glyph, { className: 'sc-thing' }) || classIconSvg(glyph.replaceAll('\uFE0F', ''), { className: 'sc-thing' });
};
const PUZZLE = /(<[a-z]+[^>]*\bdata-glyphs\b[^>]*>)([\s\S]*?)(<\/(?:p|div|span)>)/g;
/** A line that is a puzzle in pictures (data-glyphs) changes all its emoji or none, so nothing gives itself away. */
export function sculpt(html) {
    const kept = [];
    const held = String(html || '').replace(PUZZLE, (all, open, line, close) => {
        let missing = false;
        const drawn = sculptText(line, (glyph, thing) => { const it = drawnGlyph(glyph, thing); if (!it) missing = true; return it; });
        kept.push(open + (missing ? line : drawn) + close);
        return `<!--${kept.length - 1}-->`;
    });
    return sculptText(held, drawnGlyph).replace(/<!--(\d+)-->/g, (all, i) => kept[Number(i)]);
}

// ─── Heroes ─────────────────────────────────────────────────────────────────

const recipes = async (id) => {
    if (id === 'teacher') return (await import('../functions/livingHero/teacher.mjs')).normalizeTeacher(teacherFigure());
    return (await import('../features/heroForge/heroClothes.js')).heroNow(id);
};
const standing = new Map();
/** The standing picture of a Living Hero in today's clothes. The last ones are kept. */
async function standingPicture(id) {
    const [recipe, { heroPicture }] = await Promise.all([recipes(id), import('../features/heroArt/element.js')]);
    if (!recipe) throw new Error('no living hero');
    const key = JSON.stringify(recipe);
    let made = standing.get(key);
    if (!made) {
        made = heroPicture(recipe, 520, { frame: 'stand', bare: true }).then((blob) => URL.createObjectURL(blob));
        made.catch(() => standing.delete(key));
    }
    standing.delete(key);
    standing.set(key, made);
    if (standing.size > 30) {
        const [old, url] = standing.entries().next().value;
        standing.delete(old);
        url.then((u) => setTimeout(() => URL.revokeObjectURL(u), 120000), () => {});
    }
    return made;
}

/** Until a figure steps in (or for good, when a child has none): the portrait, or the letter, in a gilt round. */
function seatHtml(id) {
    if (canStand(id)) return '';
    const student = studentById(id);
    if (!student) return '';
    return `<span class="sc-round">${student.avatar
        ? `<img src="${esc(student.avatar)}" alt="" class="sc-round__face">`
        : `<span class="sc-round__face sc-round__letter"${heroFaceAttr(id)}>${esc((student.name || '?').charAt(0))}</span>`}</span>`;
}

// ─── The card ───────────────────────────────────────────────────────────────

const isNight = (hour = new Date().getHours()) => hour >= 20 || hour < 6;

/** Builds the Sky Card of a hydrated card (not yet in the page). */
export function buildSkyCardElement(card) {
    const family = card.family || getCardFamilyKey(card.id);
    const cast = (card.cast || []).map((c) => (typeof c === 'string' ? { id: c } : c)).filter((c) => (c.id === 'teacher' ? canStand(c.id) : studentById(c.id)));
    const stage = stageFor({ ...card, family, cast }, { night: isNight() });
    const el = document.createElement('div');
    el.className = `wallpaper-float-card sky-card sky-card--${family} absolute`;
    el.dataset.cardId = card.id;
    el.dataset.family = family;
    el.dataset.act = stage.act;
    el.innerHTML = buildSkyCardInner({
        family,
        scene: stageHtml(stage, { src: pictureOf, seat: seatHtml }),
        seal: familyThingHtml(getFamilyByKey(family).key),
        title: card.title ? esc(card.title) : '',
        bodyHtml: sculpt(card.html),
        hint: card.timedBlurAnswer ? 'Think first…' : ''
    });
    if (card.timedBlurAnswer) el.classList.add('has-answer');
    if (card.shadow) el.classList.add('has-shadow-hero');
    if (cast.length) el.classList.add('has-heroes');
    if (machine.tier === 'low') el.classList.add('is-light');
    return el;
}

const soon = (promise, ms) => Promise.race([promise, new Promise((ok) => { setTimeout(ok, ms); })]);
const decoded = (img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());

/** Settles when every picture of the card is ready to be shown, or after `patience`: a card never arrives half empty. */
export function setStage(el, patience = 4000) {
    const heroes = [...el.querySelectorAll('[data-cast]')].filter((seat) => canStand(seat.dataset.cast)).map(async (seat) => {
        try {
            const img = new Image();
            img.alt = '';
            img.draggable = false;
            img.className = 'sc-on__figure';
            img.src = await standingPicture(seat.dataset.cast);
            await decoded(img);
            seat.querySelector('.sc-on__in').append(img);
            seat.classList.add('has-figure');
        } catch (error) { quietly('projector hero')(error); }
    });
    return soon(Promise.all([...heroes, ...[...el.querySelectorAll('img')].map(decoded), ...[...el.querySelectorAll('familiar-art')].map((familiar) => familiar.ready?.catch(() => {}))]), patience);
}

/** The card is up: the heroes in front come alive, one after the other, and the first one greets the class. */
export async function wakeStage(el) {
    if (!LIVE) return;
    const seats = [...el.querySelectorAll('.sc-on--hero.has-figure')].reverse().slice(0, LIVE);
    for (const [i, seat] of seats.entries()) {
        try {
            const [recipe] = await Promise.all([recipes(seat.dataset.cast), import('../features/heroArt/element.js')]);
            if (!el.isConnected || el.classList.contains('is-leaving')) return;
            const hero = document.createElement('living-hero');
            if (machine.tier === 'low') hero.classList.add('lh--lite');
            hero.classList.add('sc-on__alive');
            const shown = new Promise((ok) => { hero.addEventListener('hero-shown', () => ok(true), { once: true }); });
            seat.querySelector('.sc-on__in').append(hero);
            hero.hero = recipe;
            if (!(await soon(shown, 6000))) { hero.remove(); continue; }
            seat.classList.add('is-alive');
            const act = el.dataset.act;
            if (act) hero.play(i === 0 ? act : 'cheer');
        } catch (error) { quietly('projector living hero')(error); }
    }
}

/** Everyone on stage does something together: the answer is out, or the card says goodbye. */
export function stageActs(el, act) {
    el?.querySelectorAll('living-hero').forEach((hero, i) => { setTimeout(() => { if (hero.isConnected) hero.play(act); }, i * 160); });
}

export { thingOfGlyph };
