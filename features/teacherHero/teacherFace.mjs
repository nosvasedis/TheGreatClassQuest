// features/teacherHero/teacherFace.mjs: whose Quest Master a class shows. Pure.
// A class keeps { uid, url } of its teacher's picture in `teacherPortrait`. The uid guards it: when a class gets
// another teacher, the old picture is simply no longer that teacher's and is not shown.
import { escapeHtml } from '../../utils/html.mjs';

const safe = (url) => (typeof url === 'string' && /^(https:|blob:|data:image\/)/i.test(url) ? url : '');
export function teacherPortraitOf(classData) {
    const p = classData?.teacherPortrait; return p && p.uid && p.uid === classData.createdBy?.uid ? safe(p.url) : '';
}
/** A small round picture of the teacher, or nothing at all. `look`: the class the screen's own stylesheet knows. */
export const teacherFaceHtml = (url, look) => (safe(url) ? `<img class="${look}" src="${escapeHtml(safe(url))}" alt="" data-no-hero-face decoding="async" draggable="false">` : '');
/** The classes of this teacher that still show an older picture (or none, or one that was taken away). */
export const classesToRefresh = (classes, uid, url, yearKey) => (classes || []).filter((c) => c?.id && c.createdBy?.uid === uid && !['archived', 'closed'].includes(c.status) && (!yearKey || !c.schoolYearKey || c.schoolYearKey === yearKey) && (!yearKey || !c.activeSchoolYearKey || c.activeSchoolYearKey === yearKey) && teacherPortraitOf(c) !== (url || '') && (url || c.teacherPortrait));
