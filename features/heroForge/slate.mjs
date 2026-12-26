// features/heroForge/slate.mjs: a hero made from nothing. A child without a hero starts with a figure of moonstone that
// sleeps, and makes it in four steps: who it is, its face (it wakes up), its hair and its clothes. Pure.
// The hero underneath is always a whole, simple hero, so nothing half-made can ever be saved; `made` says which steps
// the child has done, and what is not done yet is shown in moonstone.
import { EYES, IRISES, SKINS } from '../../functions/livingHero/catalogue.mjs';
import { normalizeHero } from '../../functions/livingHero/recipe.mjs';
import { shelvesFor } from './forgeCore.mjs';

/** The four steps are shelves of the Maker. */
export const STEPS = ['kind', 'face', 'hair', 'outfit'];
const MOON = ['#ece8fb', '#d3caf2', '#f8f5ff'];
/** The simple hero that waits under the moonstone. */
export const firstHero = () => normalizeHero({ preset: 'wizard', kind: 'human', coat: [SKINS[2]], hair: 'tousled', eyes: Object.keys(EYES)[0], iris: Object.keys(IRISES)[0], eye: '#5b3a22', outfit: 'casual', wear: ['#4fa3e0', '#3f5fae', '#ffd257'], mood: 'happy', magic: 'none', aura: 'none', scene: 'meadow' });
/** The steps of this hero: an animal has fur and needs no hair. */
export const stepsOf = (hero, o) => { const there = shelvesFor(hero, o).map((s) => s.id); return STEPS.filter((s) => there.includes(s)); };
/** The step that waits after this one, or '' when all are done. */
export function stepAfter(hero, made, now, o) { const list = stepsOf(hero, o); const at = list.indexOf(now); return [...list.slice(at + 1), ...list.slice(0, Math.max(0, at))].find((s) => !made.has(s)) || ''; }
/** Is this step still waiting for its choice? A ready hero brings its own answer to every step. */
export const isOpen = (made, step) => Boolean(made) && !made.has(step) && !made.has('ready');
/**
 * The steps that are done after a choice, or null: the hero is made and every shelf opens. One rule: that happens the
 * moment the clothes are chosen. A ready hero or a surprise only fills the steps before them (`ready`), so nothing jumps ahead.
 */
export function afterChoice(made, shelf, key, whole = false) {
    if (shelf === 'outfit' && !whole && (key === 'outfit' || key === 'dress')) return null;
    return new Set([...made, ...(whole || shelf === 'ready' ? [...STEPS.filter((s) => s !== 'outfit'), 'ready'] : [shelf])]);
}
/** How the hero looks so far. It is night until the hero is ready; then the sun comes up. */
export function asSlate(hero, made) {
    const next = { ...hero, scene: 'night' };
    if (!made.has('kind')) next.coat = MOON; if (!made.has('hair')) Object.assign(next, { hair: '', beard: '', hairMix: '' });
    if (isOpen(made, 'outfit')) Object.assign(next, { outfit: 'casual', bare: false, wear: MOON, pattern: '' }, hero.calling ? { dress: 'own' } : {});
    return normalizeHero(next);
}
