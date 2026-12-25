// ui/modals/heroOfDayReveal.js
// The Hero of the Day show, seen from outside. db/actions/quests.js opens it at the press, draws and saves
// the hero while the lanterns rise, and then hands the name over. How it looks, moves and sounds lives in
// features/heroDawn/; the fair choice itself in utils/heroTurn.mjs.

import { isCeremonyMuted } from '../../audio.js';
import { openDawnStage, warmDawnPictures, forgetDawnPictures } from '../../features/heroDawn/stage.js';
import { warmDawnSound, forgetDawnSound } from '../../features/heroDawn/sound.js';
import { heroSeason, heroStory } from '../../features/heroDawn/story.mjs';
import { chooseAct } from '../../features/heroDawn/plan.mjs';
import { escapeHtml } from '../../features/heroDawn/face.mjs';
import { powerIconHtml } from '../powerIcons.mjs';
import { takeStage } from '../awardStage.mjs';

const LAST_ACT = 'gcq_hero_dawn_act:';
/** Must be a little longer than the fade of hideModal (ui/modals/base.js). */
const FADE_MS = 340;
/** The page behind may go to sleep once the night covers it completely. */
const COVERED_MS = 420;
/** Nothing else may wait for ever, should a show be left standing. */
const STAGE_MAX_MS = 180000;

let current = null;

const modalEl = () => document.getElementById('hero-celebration-modal');
const isCalm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const isLite = () => document.documentElement.dataset.wxLite === '1';

function lastAct(classId) {
    try { return localStorage.getItem(LAST_ACT + classId); } catch (_) { return null; }
}
function rememberAct(classId, act) {
    try { localStorage.setItem(LAST_ACT + classId, act); } catch (_) { /* a private window: any act will do */ }
}

let planned = null; // { classId, act }: chosen while warming up, so that its music is the one that is ready

/** Pictures and sound of the next show, fetched and decoded at a quiet moment. */
export function warmHeroOfDayShow({ classId, count = 2 }) {
    if (current) return Promise.resolve();
    if (planned?.classId !== classId) planned = { classId, act: chooseAct(count, lastAct(classId)) };
    const act = isCalm() ? 'calm' : planned.act;
    return Promise.all([
        warmDawnPictures(heroSeason(new Date().getMonth()).season),
        isCeremonyMuted() ? null : warmDawnSound(act)
    ]);
}

/**
 * Opens the stage at once: night falls and the lanterns of everyone present rise.
 * @returns {{ crown: (options: { heroId: string, awards?: object[], onClosed?: () => void }) => void, cancel: () => void }}
 */
export function openHeroOfDayShow({ classId, heroes, month = new Date().getMonth(), act = null, long = null, muted = isCeremonyMuted(), calm = isCalm(), lite = isLite() }) {
    cancelHeroOfDayShow();
    const modal = modalEl();
    if (!modal || !heroes?.length) return null;
    const leaveStage = takeStage(STAGE_MAX_MS);
    const before = document.activeElement;
    const scroll = window.scrollY;
    let awards = [];

    modal.classList.remove('hidden', 'is-crowned', 'is-ready', 'is-leaving', 'is-open');
    modal.style.opacity = '';
    modal.classList.toggle('is-calm', calm);
    modal.classList.toggle('is-lite', lite);
    const { season, drift } = heroSeason(month);
    modal.dataset.season = season;

    const mine = { closed: false, onClosed: null };
    mine.stage = openDawnStage({
        modal, season, drift, long, calm, lite, muted,
        heroes: heroes.map(({ id, name, avatar }) => ({ id, name, avatar })),
        act: act || (planned?.classId === classId ? planned.act : null),
        previousAct: lastAct(classId),
        storyOf(id, name) {
            const { text, power } = heroStory(name, awards);
            return `${power ? powerIconHtml(power) : ''}<span>${escapeHtml(text)}</span>`;
        }
    });
    planned = null;
    if (!calm) rememberAct(classId, mine.stage.act);

    void modal.offsetWidth;
    modal.classList.add('is-open');
    modal.focus({ preventScroll: true });
    const rest = setTimeout(() => document.body.classList.add('hdd-app-rests'), COVERED_MS);

    const close = () => modal.querySelector('#hero-celebration-close-btn')?.click();
    const onKey = (event) => {
        if (event.key === 'Tab') {
            // Only the one button of the moment can be reached.
            event.preventDefault();
            modal.querySelector(modal.classList.contains('is-ready') ? '#hero-celebration-close-btn' : '.hdd-skip')?.focus();
            return;
        }
        if (!['Escape', ' ', 'Enter'].includes(event.key)) return;
        event.stopPropagation();
        if (mine.stage.ready) {
            if (event.key === 'Escape') close();
            return; // Enter and Space press the focused Huzzah button by themselves
        }
        event.preventDefault();
        if (!event.repeat) mine.stage.skip();
    };
    const onPress = (event) => { if (!event.target.closest('#hero-celebration-close-btn')) mine.stage.skip(); };
    document.addEventListener('keydown', onKey, true);
    modal.addEventListener('click', onPress);

    mine.finish = () => {
        if (mine.closed) return;
        mine.closed = true;
        if (current === mine) current = null;
        clearTimeout(rest);
        document.removeEventListener('keydown', onKey, true);
        modal.removeEventListener('click', onPress);
        mine.stage.close();
        document.body.classList.remove('hdd-app-rests');
        if (window.scrollY !== scroll) window.scrollTo(0, scroll);
        if (before?.isConnected) before.focus?.({ preventScroll: true });
        mine.onClosed?.();
        setTimeout(() => {
            leaveStage();
            if (current) return;
            modal.classList.remove('is-open', 'is-crowned', 'is-ready', 'is-leaving');
            modal.querySelector('.hdd-stage').replaceChildren();
            modal.querySelector('#hero-celebration-name').textContent = '';
            forgetDawnSound();
            forgetDawnPictures();
        }, FADE_MS);
    };
    current = mine;

    return {
        crown({ heroId, awards: own = [], onClosed = null }) {
            if (mine.closed) { onClosed?.(); return; }
            awards = own;
            mine.onClosed = onClosed;
            const hero = heroes.find((h) => h.id === heroId) || heroes[0];
            mine.stage.crown(hero, () => modal.querySelector('#hero-celebration-close-btn')?.focus({ preventScroll: true }));
        },
        cancel() { if (!mine.closed) leaveQuietly(mine); }
    };
}

/** The curtain falls without a hero: the save failed, or another computer was faster. */
function leaveQuietly(show) {
    const modal = modalEl();
    modal.classList.add('is-leaving');
    show.finish();
    setTimeout(() => { if (!current) modal.classList.add('hidden'); }, FADE_MS - 20);
}

export function cancelHeroOfDayShow() {
    if (current) leaveQuietly(current);
}

/** Huzzah! was pressed (ui/core/listeners.js fades the window itself). */
export function stopHeroOfDayReveal() {
    current?.finish();
}
