// features/skyTheater.js — the Sky Theater: every so often somebody flies across the header sky.
// Who and when: skyTheater/scheduler.js + catalog.js. How: flights.js. Drawing: stage.js (loaded
// with the first visitor). Only decoration: it waits while a window or Projector Mode covers the
// header, and never runs with reduced motion.
import { ACTS, getAct } from './skyTheater/catalog.js';
import { nextVisitAt, pickVisitor, RETRY_MS } from './skyTheater/scheduler.js';
import { bannerText, celebrating } from './skyTheater/banner.js';
import { getSkyScene } from './skyWeatherStage.js';
import { isCovered } from '../utils/restWhenCovered.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';

const MEMORY_KEY = 'gcq-sky-theater';
let running = false;
let timer = 0;
let dueAt = 0;
let visit = null;
let flightNo = 0;
/** () => ({ classId, className, students }) for the banner; the app hands it over. */
let whoIsHere = () => ({});

const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function recall() {
    try { const m = JSON.parse(sessionStorage.getItem(MEMORY_KEY)); if (m?.day === dayKey()) return { recent: [], cheered: [], lastAt: 0, ...m }; } catch { /* a fresh day */ }
    return { day: dayKey(), lastAt: 0, recent: [], cheered: [] };
}
const remember = (m) => { try { sessionStorage.setItem(MEMORY_KEY, JSON.stringify(m)); } catch { /* storage blocked */ } };

function findSky() {
    const root = document.body.classList.contains('gcq-mobile')
        ? document.getElementById('m-teacher-header') || document.querySelector('.m-header')
        : document.querySelector('#app-screen header') || document.querySelector('header');
    return root?.querySelector('.sky-theater-sky') || null;
}

/** The stretch of sky between the title and the clock, in the sky's own pixels. */
function openSky(sky) {
    const box = sky.getBoundingClientRect(); const mid = box.left + box.width / 2; let left = box.left; let right = box.right;
    for (const el of sky.parentElement.querySelectorAll('.gcq-title-wrap > *:first-child, .gcq-quote, .date-time-hover-group')) { const b = el.getBoundingClientRect(); if (!b.width) continue; if (b.right < mid + box.width * 0.1) left = Math.max(left, b.right); else right = Math.min(right, b.left); }
    return [left - box.left, right - box.left];
}

/** A phone has no room for the banner: the plane comes without it. */
const hasRoomForWords = (sky) => (sky?.clientWidth || 0) >= 700;
const isNight = (sky) => Boolean(sky?.closest('.header-night') || document.body.classList.contains('night-mode'));

function audience(date) {
    let here = {}; try { here = whoIsHere() || {}; } catch { /* only the banner's words depend on it */ }
    return { classId: here.classId || null, className: here.className || '', ...celebrating({ ...here, date }) };
}

/** Send somebody up now. Resolves to true when they are in the air. */
async function send(act, { dir, date = new Date(), here = audience(date) } = {}) {
    const sky = findSky(); if (!act || !sky?.clientWidth || reducedMotion()) return false;
    land(); const no = flightNo; const scene = getSkyScene() || {}; const party = here.birthdays.length + here.namedays.length > 0;
    const { flyVisitor } = await import('./skyTheater/stage.js');
    const next = await flyVisitor(sky, {
        act, party, night: isNight(sky), lite: detectLowPowerTier(), wind: scene.wind ? scene.wind.dir * Math.min(26, scene.wind.speed * 0.6) : 0,
        open: openSky(sky),
        // Drifters go with the wind; the rest please themselves.
        dir: dir || (act.flight === 'drift' && scene.wind ? scene.wind.dir : Math.random() < 0.5 ? 1 : -1),
        text: act.flight === 'tow' && hasRoomForWords(sky) ? bannerText({ ...here, date }) : '',
        still: () => no === flightNo, onEnd: () => { if (no === flightNo) visit = null; }
    });
    if (no === flightNo) visit = next;
    return Boolean(next);
}

function land() { flightNo += 1; visit?.stop(); visit = null; }

function arm() {
    clearTimeout(timer); if (!running) return;
    const now = Date.now(); if (!dueAt) dueAt = nextVisitAt(now, recall().lastAt);
    timer = setTimeout(perform, Math.max(0, dueAt - now));
}

async function perform() {
    if (!running) return;
    const header = findSky()?.parentElement; const memory = recall();
    if (visit || !header || isCovered(header)) { dueAt = Date.now() + RETRY_MS; arm(); return; }
    const date = new Date(); const here = audience(date); const cheer = hasRoomForWords(findSky()) && here.birthdays.length + here.namedays.length > 0 && !memory.cheered.includes(here.classId);
    const act = pickVisitor({ date, scene: getSkyScene() || {}, night: isNight(header.querySelector('.sky-theater-sky')), party: cheer, recent: memory.recent });
    let flew = false; try { flew = await send(act, { date, here }); } catch { /* no picture (offline): try again later */ }
    if (!running) return;
    if (flew) { remember({ ...memory, lastAt: Date.now(), recent: [...memory.recent, act.id].slice(-8), cheered: cheer && act.id === 'biplane' ? [...memory.cheered, here.classId] : memory.cheered }); dueAt = 0; } else dueAt = Date.now() + RETRY_MS;
    arm();
}

// Browsers slow the timers of a hidden tab: look at the clock again when it comes back.
const onVisible = () => { if (running && !document.hidden) arm(); };
// The header's words lie over the sky, so the press is caught here and passed on; buttons keep theirs.
const onPress = (e) => { if (visit && !e.target.closest?.('button, a, input, select, textarea, [role="dialog"]') && e.target.closest?.('header, .m-header')) visit.press(e.clientX, e.clientY); };

/** @param {{ audience?: () => { classId?: string, className?: string, students?: object[] } }} [o] */
export function startSkyTheater({ audience: ask } = {}) {
    if (ask) whoIsHere = ask;
    if (running || reducedMotion() || !findSky()) return;
    running = true; dueAt = 0;
    document.addEventListener('visibilitychange', onVisible); document.addEventListener('pointerdown', onPress, { passive: true });
    arm();
}

export function stopSkyTheater() {
    running = false; clearTimeout(timer); land();
    document.removeEventListener('visibilitychange', onVisible); document.removeEventListener('pointerdown', onPress);
}

/** For a try-out from the console or the preview page: __skyTheaterDebugPlay('dragon', 1). */
export function debugPlayAct(id, dir, here) {
    const act = getAct(id);
    if (!act) { console.warn('[skyTheater] unknown visitor', id, '— try one of:', listSkyTheaterActs().join(', ')); return Promise.resolve(false); }
    startSkyTheater();
    return send(act, { dir: dir === 1 || dir === -1 ? dir : undefined, ...(here ? { here: { birthdays: [], namedays: [], ...here } } : {}) });
}

export const listSkyTheaterActs = () => ACTS.map((a) => a.id);
