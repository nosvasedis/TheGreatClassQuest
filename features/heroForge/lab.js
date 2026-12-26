// The Forge without a login, for living-heroes-preview.html. Nothing is saved.
import { heroFromPreset } from '../heroArt/recipe.mjs';
import { openHeroForge } from './forge.js';
const ask = new URLSearchParams(location.search);
/** &calling=Paladin&level=3&guild=owl_wisdom: a child with a class and a guild. &stars=47: the chests of 47 stars are open.
 * &treasures=a.jpg,b.png: pictures of Market treasures, from a folder scratch-treasures/ of your own (never committed). */
export const openLab = (preset) => openHeroForge({ name: 'Maria', hero: ask.has('blank') ? null : heroFromPreset(preset), standing: { heroClass: ask.get('calling') || '', heroLevel: Number(ask.get('level')) || 0, guildId: ask.get('guild') || '' }, owned: ask.has('owned') ? ask.get('owned').split(',') : undefined, stars: ask.has('stars') ? Number(ask.get('stars')) : undefined, treasures: (ask.get('treasures') || '').split(',').filter(Boolean).map((f, i) => ({ id: `t${i}`, name: f.replace(/[_.].*/, ''), pic: new URL(f, `${location.origin}/scratch-treasures/`).href })), wardrobe: ask.has('wardrobe') ? ask.get('wardrobe').split(',') : undefined, old: async () => {}, remove: () => {}, portraits: () => {}, save: async (hero, picture) => { window.__saved = { hero, size: picture.length }; } }).then(() => { document.body.dataset.ready = '1'; });
export async function openClassLab() {
    const { openClassForge } = await import('./classForge.js'); const { heroPicture } = await import('../heroArt/element.js'); const old = URL.createObjectURL(await heroPicture(heroFromPreset('panda'), 256));
    openClassForge({ className: 'The A Crowns', students: ['Anna', 'Maria', 'Nikos', 'Eleni', 'Giorgos', 'Sofia', 'Konstantina Papadimitriou', 'Petros', 'Iris', 'Leo', 'Danae', 'Orestis', 'Zoe', 'Markos'].map((name, i) => ({ id: `s${i}`, name, avatar: i === 3 ? old : null, stars: ask.has('stars') ? Number(ask.get('stars')) : undefined, standing: i % 4 === 1 ? { heroClass: ['Sage', 'Guardian', 'Nomad', 'Paladin'][i >> 2], heroLevel: i >> 1 } : {} })), save: async () => { await new Promise((ok) => { setTimeout(ok, 150); }); } }); document.body.dataset.ready = '1';
}
