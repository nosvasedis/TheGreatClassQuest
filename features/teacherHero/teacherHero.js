// features/teacherHero/teacherHero.js: the teacher's own Quest Master: where it is kept and how it is saved.
// The choices and the picture's address live in teacher_metadata/{uid}.questMaster (the teacher's own record, read once
// at sign-in with the teacher's journey); each class of the teacher carries the address too, so that colleagues, the
// School Office and families can see who teaches it.
import { auth, db, doc, setDoc, writeBatch } from '../../firebase.js';
import * as state from '../../state.js';
import { AVATAR_IMAGE_CACHE_CONTROL } from '../../constants.js';
import { dataPath } from '../../utils/tenant.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { teacherRecord } from '../../functions/livingHero/teacher.mjs';
import { classesToRefresh } from './teacherFace.mjs';

const me = () => auth.currentUser?.uid || state.get('currentUserId');
const record = () => doc(db, 'teacher_metadata', me());

/** Puts the picture's address on the teacher's classes that miss it. */
export async function refreshClassPortraits() {
    const uid = me(); const url = state.get('teacherHero')?.portrait || ''; const list = classesToRefresh(state.get('allTeachersClasses'), uid, url, state.getActiveSchoolYearKey()); if (!list.length) return;
    const batch = writeBatch(db); list.forEach((c) => batch.update(doc(db, dataPath('classes'), c.id), { teacherPortrait: url ? { uid, url } : null })); await batch.commit();
}
/** The figure is saved once the record is; a class that could not be reached is tried again when My profile opens. */
async function put(questMaster) {
    await setDoc(record(), { questMaster }, { merge: true }); state.set('teacherHero', questMaster); await refreshClassPortraits().catch(quietly('teacher portrait on classes'));
}
export async function saveTeacherHero(figure, imageDataUrl) {
    const { uploadImageToStorage } = await import('../../utils.js'); const uid = me();
    const portrait = await uploadImageToStorage(imageDataUrl, `avatars/${uid}/${uid}/quest-master-${crypto.randomUUID()}.webp`, { cacheControl: AVATAR_IMAGE_CACHE_CONTROL });
    await put({ ...teacherRecord(figure), portrait });
}
export const removeTeacherHero = () => put(null);
