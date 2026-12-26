// features/livingPage/painter.js: paints the plan of a diary page as one flat picture: the one that is saved, printed
// and shown on Home and in reports. Everything is painted in this browser from our own sculpted art; nothing is asked
// of an AI service. The living page (stage.js) uses the same sizes and the same heroes.
import { heroPicture } from '../heroArt/element.js';
import { wearLook } from '../heroArt/looks.mjs';
import { heroFromPreset, normalizeHero } from '../heroArt/recipe.mjs';
import { heroNow } from '../heroForge/heroClothes.js';
import { hashOf, HERO_BOX, inOrder, standInFor, TALL } from './director.mjs';
import { drawAir } from './fx.mjs';
import { shapeOf } from './things.mjs';

const art = import.meta.glob('../../assets/pages/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
/** 'cat', 'at-forest', 'at-forest-b' (a place from another side) or 'wash' (the watercolour edge). */
export const pageFile = (name) => art[`../../assets/pages/${name}.webp`] || '';
/** The feet of a hero on their paper, from its top. */
export const FEET = 0.937;
export const placeFile = (plan) => (plan.view && plan.view !== 'a' && pageFile(`at-${plan.place}-${plan.view}`)) || pageFile(`at-${plan.place}`);
/** The light of the day over a place under the sky: [from above, from below], laid on softly. */
export const SKY = { golden: ['rgb(255 176 74 / .5)', 'rgb(255 214 140 / .24)'], pink: ['rgb(246 120 168 / .42)', 'rgb(255 206 178 / .26)'], fresh: ['rgb(84 190 240 / .4)', 'rgb(214 250 190 / .26)'], dusk: ['rgb(96 72 176 / .55)', 'rgb(240 142 110 / .34)'] };
/** How much a tilted camera must come closer so that no corner is empty. */
export const closer = (roll = 0) => { const a = (Math.abs(roll) * Math.PI) / 180; return Math.cos(a) + 1.5 * Math.sin(a); };
/** The light of a place, laid on everyone who stands in it: [colour, how much]. */
export const LIGHT = { night: ['#24306e', 0.3], camp: ['#5a3a5e', 0.2], crystal: ['#4a4aa8', 0.16], space: ['#3a3a86', 0.16], fire: ['#b8452a', 0.14], sea: ['#2a86b8', 0.15], dawn: ['#e89a6a', 0.1] };

/** Where an item stands: left, top and width in % of the picture (top in % of its height), and its width / height. */
export function boxOf(item) {
    if (item.kind === 'hero') { const w = HERO_BOX * item.s; return { left: item.x - w / 2, top: item.y - (item.lift || 0) - w * FEET * 1.5, width: w, shape: 1 }; }
    const shape = shapeOf(item.t); const h = item.s * TALL; const w = h * shape; return { left: item.x - w / 2, top: item.y - h * 1.5 * (item.air ? 0.5 : 1), width: w, shape };
}
/** What a tilted hero turns round, down their paper: the feet, or the middle when they are off the ground. */
export const pivot = (item) => (['jump', 'float', 'fly', 'lie', 'hands'].includes(item.do) ? 0.5 : FEET);
/** Only those who touch the ground, or have just left it, have a shadow there. */
export const hasShadow = (item) => (item.kind === 'hero' ? !['ride', 'float', 'fly', 'lens', 'far'].includes(item.do) : !item.air);
/** The recipe of a child in this picture: their own Living Hero as it is today, or their friendly stand-in. */
export function heroOf(member) {
    let own = null; try { own = heroNow(member.id); } catch { /* the child has left the school */ }
    const base = own || wearLook(heroFromPreset(member.as || standInFor(member.id)), hashOf(member.id) % 3); return normalizeHero({ ...base, mood: member.mood, prop: member.hold || '', magic: 'none', aura: 'none' });
}
const heroes = new Map();
/** The standing picture of a hero, as an address the page can show. The last ones are kept. */
export function heroStanding(member) {
    const hero = heroOf(member); const pose = { up: member.up || '', face: member.face || '', gaze: member.gaze || [0, 0], head: member.head || 0, left: member.left || 0, right: member.right || 0 }; const key = JSON.stringify([hero, pose]); let made = heroes.get(key);
    if (!made) { made = heroPicture(hero, 560, { frame: 'stand', bare: true, pose }).then((blob) => URL.createObjectURL(blob)); made.catch(() => heroes.delete(key)); }
    heroes.delete(key); heroes.set(key, made); if (heroes.size > 40) { const [old, url] = heroes.entries().next().value; heroes.delete(old); url.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000), () => {}); } return made;
}
export function picture(url) { const im = new Image(); im.decoding = 'async'; im.src = url; return im.decode().then(() => im); }

/** A thing out of its place is only thought of: it floats in soft light. */
function dream(g, x, y, r) { const w = g.createRadialGradient(x, y, r * 0.15, x, y, r); w.addColorStop(0, 'rgb(255 253 244 / .95)'); w.addColorStop(0.62, 'rgb(255 250 232 / .74)'); w.addColorStop(1, 'rgb(255 250 232 / 0)'); g.fillStyle = w; g.fillRect(x - r, y - r, r * 2, r * 2); }
function ground(g, x, y, w) { g.save(); g.translate(x, y); g.scale(1, 0.2); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, 'rgb(35 25 60 / .42)'); r.addColorStop(1, 'rgb(35 25 60 / 0)'); g.fillStyle = r; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); }
/** In the light of the place. */
function lit(im, w, h, light) {
    if (!light) return im; const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = light[1]; g.fillStyle = light[0]; g.fillRect(0, 0, cv.width, cv.height); return cv;
}
/** Holds the camera as the plan says: everything drawn after this is tilted with it. */
function hold(g, W, H, plan) { const roll = plan.cam?.r; if (!roll) return; const k = closer(roll); g.translate(W / 2, H / 2); g.rotate((roll * Math.PI) / 180); g.scale(k, k); g.translate(-W / 2, -H / 2); }
/** The empty place: its corner, its light. */
export async function paintPlace(plan, W, H, cv = document.createElement('canvas')) {
    const place = await picture(placeFile(plan)); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; const { z = 1, x = 50, y = 50 } = plan.cam || {}; g.save(); hold(g, W, H, plan); g.save(); g.translate((-(z - 1) * x * W) / 100, (-(z - 1) * y * H) / 100); g.scale(z, z); if (plan.flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(place, 0, 0, W, H); g.restore(); g.restore();
    const sky = SKY[plan.sky]; if (sky) { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, sky[0]); l.addColorStop(1, sky[1]); g.globalCompositeOperation = 'soft-light'; g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalAlpha = 0.45; g.globalCompositeOperation = 'source-over'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } return cv;
}
/** The whole picture on a canvas. A piece that cannot be loaded is left out; without the place there is no picture. */
export async function paintPage(plan, { width = 1200, people = true, air = true } = {}) {
    const W = width; const H = Math.round(W / 1.5); const items = inOrder(plan).filter((i) => people || i.kind !== 'hero');
    const [cv, ...pictures] = await Promise.all([paintPlace(plan, W, H), ...items.map((i) => (i.kind === 'hero' ? heroStanding(i) : Promise.resolve(pageFile(i.t))).then(picture).catch((e) => { console.warn('A piece of the diary picture is missing:', i.t || 'hero', e?.message || e); return null; }))]);
    const g = cv.getContext('2d'); g.save(); hold(g, W, H, plan);
    items.forEach((item, i) => {
        const im = pictures[i]; if (!im) return; const box = boxOf(item); const x = (box.left / 100) * W; const y = (box.top / 100) * H; const w = (box.width / 100) * W; const h = w / box.shape;
        if (item.dream) dream(g, x + w / 2, y + h / 2, Math.max(w, h) * 0.82); else if (hasShadow(item)) { if (item.kind === 'hero') { g.globalAlpha = item.lift > 0 ? 0.6 : 1; ground(g, x + w / 2, (item.y / 100) * H, w * (item.do === 'lie' ? 0.34 : 0.2)); g.globalAlpha = 1; } else ground(g, x + w / 2, y + h * 0.975, w * 0.62); }
        const seen = item.dream ? im : lit(im, w, h, LIGHT[plan.place]); if (item.kind !== 'hero') { g.drawImage(seen, x, y, w, h); return; }
        const py = h * pivot(item); g.save(); g.translate(x + w / 2, y + py); g.rotate(((item.r || 0) * Math.PI) / 180); if (item.m) g.scale(-1, 1); g.drawImage(seen, -w / 2, -py, w, h); g.restore();
    }); g.restore();
    if (air) drawAir(g, W, H, plan.fx, 3.4); return cv;
}
/** The picture to save. */
export async function paintPageUrl(plan) { const cv = await paintPage(plan); return cv.toDataURL('image/jpeg', 0.86); }
