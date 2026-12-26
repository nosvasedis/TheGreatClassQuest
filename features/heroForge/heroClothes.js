// features/heroForge/heroClothes.js: keeps the clothes of Living Heroes true to the school's records. When a child
// gets a Hero Class, a new level or a guild, the portrait is painted again and saved quietly in the background.
// The award, the class and the guild are saved long before; nothing ever waits for this. Loaded only when needed.
import * as state from '../../state.js';
import { withStanding } from '../heroArt/recipe.mjs';
import { livingHeroOf, standingOf } from './forgeCore.mjs';

const live = (id) => (state.get('allStudents') || []).find((s) => s.id === id);
const scoreOf = (id) => (state.get('allStudentScores') || []).find((s) => s.id === id);
const working = new Map();
const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/** The hero of a student in the clothes they have earned now; null when the portrait in use is not a Living Hero. */
export const heroNow = (id, more = {}) => { const student = live(id); return withStanding(livingHeroOf(student), { ...standingOf(student, scoreOf(id)), ...more }); };

/** Paints a hero's portrait and saves both: new clothes from the Market, or of a new level. False when another hero was saved meanwhile. */
export async function wearHero(id, hero) {
    const was = live(id)?.avatar; if (!was || was !== live(id)?.livingPortrait) return false; const [{ heroPicture }, { saveLivingHero }] = await Promise.all([import('../heroArt/element.js'), import('./openForge.js')]); const picture = await asBase64(await heroPicture(hero, 512));
    if (live(id)?.avatar !== was) return false;
    try { await saveLivingHero(id, hero, picture, was); return true; }
    catch (error) { if (error?.details?.reason === 'changed') return false; throw error; }
}
async function dress(id, more) {
    const student = live(id); const was = livingHeroOf(student); if (!was) return false; const hero = withStanding(was, { ...standingOf(student, scoreOf(id)), ...more }); if (hero === was) return false;
    return wearHero(id, hero);
}
/** Paints and saves the heroes whose class, level or guild changed, one after the other. `more` = facts newer than the state. */
export async function refreshHeroClothes(ids, more = {}) {
    let changed = 0;
    for (const id of ids) {
        const job = (working.get(id) || Promise.resolve()).then(() => dress(id, more)).catch((error) => { console.warn('The hero keeps the old clothes for now:', error?.message || error); return false; });
        working.set(id, job); if (await job) changed++; if (working.get(id) === job) working.delete(id);
    }
    if (changed) import('../avatar.js').then((m) => m.refreshVisibleStudentPortraits?.()).catch(() => {});
    return changed;
}
/** Once after sign-in, at rest: levels won on another device or by the server, for the teacher's own classes. */
export function catchUpHeroClothes() {
    const mine = new Set((state.get('allTeachersClasses') || []).map((c) => c.id));
    return refreshHeroClothes((state.get('allStudents') || []).filter((s) => s.livingHero && mine.has(s.classId)).map((s) => s.id));
}
