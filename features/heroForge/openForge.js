// features/heroForge/openForge.js: opens the Living Heroes Forge for one student and saves what it makes.
import { auth, db, doc, functions, httpsCallable, runTransaction, updateDoc } from '../../firebase.js';
import * as state from '../../state.js';
import { AVATAR_IMAGE_CACHE_CONTROL } from '../../constants.js';
import { showToast } from '../../ui/effects.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { heroKey, normalizeHero, settleHero } from '../heroArt/recipe.mjs';
import { wardrobeOf } from '../../functions/livingHero/boutique.mjs';
import { treasuresOf } from '../../functions/livingHero/treasures.mjs';
import { openClassForge } from './classForge.js';
import { openHeroForge } from './forge.js';
import { standingOf } from './heroFacts.mjs';

const missing = (error) => ['functions/not-found', 'functions/unimplemented'].includes(String(error?.code || ''));
const live = (id) => (state.get('allStudents') || []).find((s) => s.id === id);
const scoreOf = (id) => (state.get('allStudentScores') || []).find((s) => s.id === id);
/** The stars of this school year: they open the chests of the Hero Maker (functions/livingHero/starRoad.mjs). */
const starsOf = (id) => Number(scoreOf(id)?.totalStars) || 0;
const keep = (id, fields) => state.setAllStudents((state.get('allStudents') || []).map((s) => (s.id === id ? { ...s, ...fields } : s)));

/** Saves a hero and its portrait for a student. Used by the Forge and the Class Forge. */
export async function saveLivingHero(studentId, hero, imageDataUrl, seen = live(studentId)?.avatar || '') {
    let fields;
    try {
        const { data } = await httpsCallable(functions, 'saveLivingHero', { timeout: 60000 })({ studentId, hero, imageDataUrl, seen });
        if (!data?.avatar) throw new Error('No portrait came back.'); fields = { avatar: data.avatar, livingPortrait: data.avatar, livingHero: data.livingHero, portraitBefore: data.portraitBefore || null };
    } catch (error) {
        if (!missing(error)) throw error;
        // The school's server does not know Living Heroes yet: the browser saves, under the same rules as a portrait.
        const { uploadImageToStorage } = await import('../../utils.js');
        const { deleteObject, ref, storage } = await import('../../firebase.js');
        const path = `avatars/${studentId}/${auth.currentUser?.uid || state.get('currentUserId')}/living-${crypto.randomUUID()}.webp`;
        const avatar = await uploadImageToStorage(imageDataUrl, path, { cacheControl: AVATAR_IMAGE_CACHE_CONTROL });
        const studentRef = doc(db, `${PUBLIC_DATA_PATH}/students`, studentId);
        const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId);
        const paintedKey = heroKey(normalizeHero(hero));
        try {
            fields = await runTransaction(db, async (tx) => {
                const [student, score] = await Promise.all([tx.get(studentRef), tx.get(scoreRef)]);
                const now = student.data() || {}; const livingHero = settleHero(hero, now, score.data() || {});
                if (!student.exists() || (now.avatar || '') !== seen || heroKey(livingHero) !== paintedKey) {
                    throw Object.assign(new Error('The hero changed while it was being painted.'), { details: { reason: 'changed' } });
                }
                const next = { avatar, livingPortrait: avatar, livingHero, portraitBefore: now.avatar && now.avatar !== now.livingPortrait ? now.avatar : now.portraitBefore || null };
                tx.update(studentRef, next); return next;
            });
        } catch (conflict) {
            if (conflict?.details?.reason === 'changed') await deleteObject(ref(storage, path)).catch(() => {});
            throw conflict;
        }
    }
    keep(studentId, fields); void import('../../ui/core/heroMoments.js').then((m) => m.startHeroMoments()).catch(() => {});
}

/** Every child of one class, by name. */
export function openClassHeroesFor(classId, { refresh }) {
    const cls = (state.get('allTeachersClasses') || []).find((c) => c.id === classId); const students = (state.get('allStudents') || []).filter((s) => s.classId === classId).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    if (!cls || !students.length) { showToast('Add your students first.', 'info'); return; }
    const seen = new Map(students.map((s) => [s.id, s.avatar || '']));
    openClassForge({ className: cls.name, students: students.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, standing: standingOf(s, scoreOf(s.id)), stars: starsOf(s.id), kept: s.livingHero || null })), save: (id, hero, picture) => saveLivingHero(id, hero, picture, seen.get(id)), closed: (saved) => { if (!saved) return; showToast(`${saved} hero${saved === 1 ? ' is' : 'es are'} ready.`, 'success'); void refresh?.(); } });
}

export async function openLivingHeroFor(student, { refresh, portraits, remove }) {
    const now = live(student.id) || student; const first = String(now.name || 'Hero').trim().split(/\s+/)[0]; const old = now.portraitBefore && now.avatar === now.livingPortrait ? now.portraitBefore : null; let changed = false;
    await openHeroForge({
        name: first, hero: now.livingHero || null, standing: standingOf(now, scoreOf(now.id)), wardrobe: wardrobeOf(now), treasures: treasuresOf(scoreOf(now.id)?.inventory), stars: starsOf(now.id), kept: now.livingHero || null, owned: (scoreOf(now.id)?.inventory || []).map((item) => item?.id).filter(Boolean), portraits, remove: now.avatar ? remove : undefined,
        save: async (hero, picture) => { await saveLivingHero(now.id, hero, picture, now.avatar || ''); changed = true; showToast(`${first}'s hero is ready.`, 'success'); },
        old: old ? async () => { await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/students`, now.id), { avatar: old }); keep(now.id, { avatar: old }); changed = true; showToast(`${first} has the old portrait again.`, 'success'); } : undefined,
        failed: (error) => { console.error('Living Hero not saved:', error); showToast('Could not save the hero. Please try again.', 'error'); },
        closed: () => { if (changed) void refresh?.(); }
    });
}
