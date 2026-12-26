// ui/core/heroMoments.js: in the app's great moments the portrait of a Living Hero comes alive, exactly where it
// stands: the living hero is laid over its own picture, in the same frame, plays its feeling, and goes when the
// screen goes. Loaded only when a student has a Living Hero. Which moments and feelings: momentsCore.mjs.
import '../../styles/hero_moments.css';
import { howLong } from '../../features/heroArt/element.js';
import * as state from '../../state.js';
import { heroFile } from '../../features/heroArt/files.js';
import { sceneOf } from '../../features/heroArt/catalogue.mjs';
import { draw, feelingOf, festive, LARGE, podiumPlays, podiumScene, podiumWait, roomFor, SMALL, WHERE } from '../../features/heroArt/momentsCore.mjs';
import { hasLivingHero } from '../../features/heroForge/heroFacts.mjs';
import { heroNow } from '../../features/heroForge/heroClothes.js';
import { detectDevicePerformance } from '../../utils/devicePerformance.mjs';
import { heroIndex } from './heroFaces.js';

const alive = new Map(); const done = new WeakMap(); const lastOf = new Map(); let watching = null; let due = 0;
const machine = detectDevicePerformance(); const room = roomFor(machine.tier); const after = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const byId = (id) => (state.get('allStudents') || []).find((s) => s.id === id);
const studentOf = (img) => {
    const src = img?.getAttribute('src');
    const id = src && heroIndex().ofPicture(src);
    if (!id) return null;
    const student = byId(id);
    return hasLivingHero(student) && student.avatar === src ? student : null;
};
const quiet = () => machine.reducedMotion || document.hidden;

function leave(img, at = 0) {
    const life = alive.get(img); if (!life) return; clearTimeout(life.timer);
    const go = () => { if (alive.get(img) !== life) return; alive.delete(img); life.box.classList.remove('is-in'); setTimeout(() => life.box.remove(), 240); };
    if (at) life.timer = setTimeout(go, at); else go();
}
/** Brings the hero over its own portrait; ready when it can be seen. `stay`: until the picture goes. */
function bring(img, student, stay, feeling = '') {
    const known = alive.get(img); if (known) { known.stay ||= stay; clearTimeout(known.timer); return known.shown; }
    const w = img.clientWidth; const h = img.clientHeight; const hero = festive(heroNow(student.id), feeling); if (!w || !img.offsetParent || !hero) return Promise.resolve(null); const look = getComputedStyle(img);
    const box = document.createElement('span'); box.className = 'hal'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = `left:${img.offsetLeft + img.clientLeft}px;top:${img.offsetTop + img.clientTop}px;width:${w}px;height:${h}px;border-radius:${look.borderRadius};z-index:${look.zIndex}`;
    const world = new Image(); world.className = 'hal__world'; world.alt = ''; world.src = heroFile(sceneOf(hero)); const el = document.createElement('living-hero'); if (machine.tier === 'low') el.classList.add('lh--lite'); box.append(world, el); img.after(box); const life = { box, el, stay, src: img.getAttribute('src'), timer: 0 }; alive.set(img, life);
    life.shown = new Promise((ok) => {
        const late = setTimeout(() => { leave(img); ok(null); }, 7000);
        el.addEventListener('hero-shown', async () => {
            clearTimeout(late); const b = el.bust; el.style.cssText = `width:${(108000 / b.size).toFixed(2)}%;left:${((-b.left / b.size) * 100).toFixed(2)}%;top:${((-b.top / b.size) * 100).toFixed(2)}%`; await world.decode().catch(() => {}); if (alive.get(img) !== life) { ok(null); return; } box.classList.add('is-in'); ok(life);
        }, { once: true });
    });
    el.hero = { ...hero, globe: undefined }; return life.shown;
}
/** Plays a feeling. A hero that is not staying goes when it is over. */
async function feel(img, student, feeling, { stay = false, wait = 0, to = 0 } = {}) {
    const life = await bring(img, student, stay, feeling); if (!life) return; if (wait) await after(wait); if (alive.get(img) !== life) return;
    const acts = draw(feeling, lastOf.get(student.id)); lastOf.set(student.id, acts); clearTimeout(life.timer); life.el.play(acts, { to }); if (!life.stay) leave(img, howLong(acts) + 900);
}
const seen = (img, least) => { const r = img.getBoundingClientRect(); return r.width >= least && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (!img.checkVisibility || img.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };

/* ── The podium of the Hero's Challenge ── */
const podium = { at: 0, last: -1, on: false };
const uncovered = (img) => { const r = img.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return Boolean(top?.closest('.hcs-figure')); };
async function playPodium(board) {
    if (podium.on || quiet()) return; const now = Date.now(); if (!podium.at) podium.at = now + (podiumPlays() ? 1800 : podiumWait()); if (now < podium.at) { soonPodium(podium.at - now); return; }
    podium.at = now + podiumWait(); soonPodium(podium.at - now); const up = {};
    for (const [n, metal] of [[1, 'gold'], [2, 'silver'], [3, 'bronze']]) { const all = [...board.querySelectorAll(`.hcs-spot--${metal} .hcs-figure__portrait img`)].filter((i) => studentOf(i) && seen(i, SMALL) && uncovered(i)); if (all.length) up[n] = all[Math.floor(Math.random() * all.length)]; }
    const places = Object.keys(up).map(Number); if (!places.length) return; const kind = (state.get('allSchoolClasses') || []).find((c) => c.id === studentOf(up[places[0]])?.classId)?.questLevel === 'Pre-Junior';
    const scene = podiumScene(places, { most: room.most, kind, last: podium.last }); if (!scene) return; podium.last = scene.id; podium.on = true;
    try {
        const cast = [...new Set(scene.beats.map(([p]) => p))]; await Promise.all(cast.map((p) => bring(up[p], studentOf(up[p]), true))); const x = (p) => { const r = board.querySelector(`.hcs-spot--${['', 'gold', 'silver', 'bronze'][p]}`)?.getBoundingClientRect(); return r ? r.x + r.width / 2 : 0; }; await after(500); let end = 0;
        await Promise.all(scene.beats.map(async ([p, to, acts, at]) => { end = Math.max(end, at + howLong(acts)); await after(at); alive.get(up[p])?.el.play(acts, { to: to ? Math.sign(x(to) - x(p)) : 0, up: to ? Math.sign(to - p) * 0.35 : 0 }); }));
        await after(end - scene.beats.at(-1)[3] + 700); cast.forEach((p) => leave(up[p]));
    } finally { podium.on = false; }
}
let podiumDue = 0; function soonPodium(ms) { clearTimeout(podiumDue); podiumDue = setTimeout(() => { const board = document.querySelector('#student-leaderboard-tab:not(.hidden) .hcs-spot'); if (board) void playPodium(board.closest('#student-leaderboard-tab')); }, Math.max(200, ms)); }

/** Looks which moment is on screen now. Runs a little after the page changed, never more than a few times a second. */
function look() {
    due = 0; for (const [img, life] of alive) if (!img.isConnected || !life.box.isConnected || img.getAttribute('src') !== life.src || !img.checkVisibility?.()) { alive.delete(img); clearTimeout(life.timer); life.box.remove(); }
    if (quiet()) return; const board = document.querySelector('#student-leaderboard-tab:not(.hidden) .hcs-spot'); if (!board) podium.at = 0; else if (!podium.at) void playPodium(board.closest('#student-leaderboard-tab'));
    const faces = document.querySelectorAll(WHERE); if (!faces.length) return;
    let waiting = false; const list = [...faces].filter((img) => img.tagName === 'IMG' && !alive.has(img) && done.get(img) !== img.getAttribute('src'));
    for (const img of list) {
        // A closed window can retain its last portrait for the entire lesson.
        // Opening it changes its class and wakes the observer below.
        if (img.closest('.hidden, [hidden]')) continue;
        const student = studentOf(img);
        if (!student) continue;
        if (!seen(img, LARGE)) { waiting = true; continue; }
        if (alive.size >= room.most) { waiting = !room.stay; break; }
        done.set(img, img.getAttribute('src'));
        void feel(img, student, feelingOf(img), { stay: room.stay, wait: 260 });
    }
    if (waiting) soon(700); // still flying in, or the next one's turn
}
function soon(ms = 220) { if (!due) due = setTimeout(look, ms); }

async function react({ detail: { id, feeling, near, to = 0, late = 0 } }) {
    const student = byId(id); if (quiet() || !hasLivingHero(student)) return; if (late) await after(late);
    const inside = near?.isConnected ? near : document; const img = [...inside.querySelectorAll('img')].find((i) => i.getAttribute('src') === student.avatar && seen(i, SMALL)); if (!img) return;
    if (!alive.has(img) && alive.size >= room.most) { const [other] = [...alive].find(([, life]) => !life.stay) || [...alive][0]; leave(other); }
    void feel(img, student, feeling, { wait: 60, to });
}
/** Starts once per visit; asking again does nothing. */
export function startHeroMoments() {
    if (watching || typeof MutationObserver === 'undefined') return;
    watching = new MutationObserver((changes) => {
        if (due || quiet()) return;
        // Clock ticks and score text do not add or remove a portrait.
        for (const change of changes) {
            if (change.type === 'attributes' || Array.prototype.some.call(change.addedNodes, isElement)
                || Array.prototype.some.call(change.removedNodes, isElement)) {
                soon();
                return;
            }
        }
    });
    watching.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'src'] });
    document.addEventListener('visibilitychange', () => { if (!quiet()) soon(); });
    addEventListener('gcq:hero-react', react);
    soon();
}

function isElement(node) { return node.nodeType === 1; }
