// /db/actions/scholarPaperVersion.js — the Scholar's paper version.
// Every save or delete of a Scholar's trial paper raises student_scores.scholarPapersVersion
// in the SAME batch as the paper itself, so the database (not any device's clock) says
// which state of the papers a path count was made from (features/scholarPath.js).

import { db, doc, increment } from '../../firebase.js';
import * as state from '../../state.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { normalizeHeroClass } from '../../features/heroClassNames.mjs';

/**
 * True only where the Firestore rules let this teacher update the hero's score doc
 * (their own student, a live score doc of the active year), so the paper batch can
 * never be refused because of the version.
 */
export function canBumpScholarPaperVersion(studentId) {
    const uid = state.get('currentUserId');
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!student || normalizeHeroClass(student.heroClass) !== 'Scholar') return false;
    if (!uid || student.createdBy?.uid !== uid) return false;
    const score = (state.get('allStudentScores') || []).find((s) => s.id === studentId);
    if (!score) return false;
    const year = state.getActiveSchoolYearKey();
    if (!year) return false;
    if (score.activeSchoolYearKey !== undefined && score.activeSchoolYearKey !== year) return false;
    if (score.schoolYearKey !== undefined && score.schoolYearKey !== year) return false;
    if (['archived', 'closed'].includes(score.status)) return false;
    return true;
}

/** Adds the version bump to a batch that writes or deletes this hero's paper. */
export function bumpScholarPaperVersion(batch, studentId) {
    if (!canBumpScholarPaperVersion(studentId)) return false;
    batch.update(doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId), { scholarPapersVersion: increment(1) });
    return true;
}
