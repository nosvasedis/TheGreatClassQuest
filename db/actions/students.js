// /db/actions/students.js — student CRUD, move, teacher name, nameday
import {
  db,
  doc,
  collection,
  runTransaction,
  serverTimestamp,
  getDocs,
  query,
  where,
  updateDoc,
  writeBatch,
  auth,
  updateProfile
} from '../../firebase.js';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import { showToast } from '../../ui/effects.js';
import { getStartOfMonthString } from '../../utils.js';
import { HERO_CLASSES, resolveHeroClassChange } from '../../features/heroClasses.js';
import * as modals from '../../ui/modals/index.js';
import { callGeminiApi } from '../../api.js';
import { canUseFeature } from '../../utils/subscription.js';
import { showUpgradePrompt } from '../../utils/upgradePrompt.js';
import { getUpgradeMessage } from '../../config/tiers/features.js';
import { isActiveYearDoc, withActiveScoreYear, withActiveStudentYear } from '../../utils/schoolYear.js';
import { getUserProfileRef } from '../userProfiles.js';
import { allocateReturningStudents, purgeStudent } from '../../utils/adminRuntime.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { findNameday, namedayToStore } from '../../features/namedayCalendar.mjs';


const SCORE_DEFAULTS = {
    totalStars: 0,
    monthlyStars: 0,
    gold: 0,
    inventory: [],
    starsByReason: {},
    heroLevel: 0,
    heroSkills: [],
    pendingSkillChoice: false,
    heroOfDayWins: 0
};

function normalizeCreatedBy(createdBy) {
    const uid = String(createdBy?.uid || '').trim();
    const name = String(createdBy?.name || 'Teacher').trim() || 'Teacher';
    if (!uid) {
        throw new Error('A teacher is required to create a student.');
    }
    return { uid, name };
}

function occasionDate(value) {
    const text = String(value || '').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}

/**
 * Create a student + matching score stub. Ownership must be the class teacher
 * (never the secretary), so the Teacher App can edit and award stars.
 * @param {object} data - { name, classId, createdBy, birthday?, nameday? }
 * @param {object} [options]
 * @param {boolean} [options.silent]
 * @returns {Promise<string|null>} new student id
 */
export async function createStudent(data = {}, options = {}) {
    const name = String(data.name || '').trim();
    const classId = String(data.classId || '').trim();
    if (!name || !classId) {
        showToast('Please enter a student name and choose a class.', 'error');
        return null;
    }
    const owner = normalizeCreatedBy(data.createdBy);
    const birthday = occasionDate(data.birthday);
    // An empty name day is filled from the Greek calendar when the name is in it.
    const { nameday, namedayRule } = namedayToStore(name, occasionDate(data.nameday));
    const activeYearKey = state.getActiveSchoolYearKey();

    const studentId = await runTransaction(db, async (transaction) => {
        const newStudentRef = doc(collection(db, `${PUBLIC_DATA_PATH}/students`));
        const studentData = withActiveStudentYear({
            name,
            classId,
            createdBy: owner,
            createdAt: serverTimestamp(),
            ...(birthday ? { birthday } : {}),
            ...(nameday ? { nameday } : {}),
            ...(namedayRule ? { namedayRule } : {})
        }, activeYearKey);
        transaction.set(newStudentRef, studentData);
        transaction.set(doc(db, `${PUBLIC_DATA_PATH}/student_scores`, newStudentRef.id), withActiveScoreYear({
            ...SCORE_DEFAULTS,
            inventory: [],
            starsByReason: {},
            heroSkills: [],
            lastMonthlyResetDate: getStartOfMonthString(),
            createdBy: { uid: owner.uid, name: owner.name }
        }, activeYearKey));
        return newStudentRef.id;
    });

    if (!options.silent) showToast('Student added to the roster!', 'success');
    return studentId;
}

// --- STUDENT & USER ACTIONS ---

export async function handleAddStudent() {
    const input = document.getElementById('student-name');
    const name = input.value.trim();
    const classId = document.getElementById('manage-class-id').value;
    if (!name || !classId) {
        showToast('Please enter a student name.', 'error');
        return;
    }
    const btn = document.querySelector('#add-student-form button[type="submit"]');
    try {
        input.disabled = true;
        btn.disabled = true;
        btn.textContent = 'Adding…';
        const studentId = await createStudent({
            name,
            classId,
            createdBy: { uid: state.get('currentUserId'), name: state.get('currentTeacherName') }
        }, { silent: true });
        input.value = '';
        document.dispatchEvent(new CustomEvent('gcq:student-added', { detail: { studentId } }));
    } catch (error) {
        console.error("Error adding student: ", error);
        showToast(`Error: ${error.message}`, 'error');
    } finally {
        input.disabled = false;
        btn.disabled = false;
        btn.textContent = 'Add student';
    }
}

export async function deleteStudent(studentId) {
    if (!studentId) return;
    try {
        await purgeStudent({ studentId });
        showToast('Student removed from the app.', 'success');
    } catch (error) {
        console.error('Error deleting student: ', error);
        showToast(`Error: ${error.message}`, 'error');
    }
}

export async function saveStudentHeroClass(studentId, heroClass) {
    const student = (state.get('allStudents') || []).find(s => s.id === studentId);
    if (!student) {
        showToast('Student not found.', 'error');
        return { saved: false, reason: 'missing' };
    }

    if (!canUseFeature('heroProgression')) {
        showUpgradePrompt({
            feature: 'Hero Classes & Skill Tree',
            tier: 'Pro',
            message: getUpgradeMessage('Pro', 'heroProgression')
        });
        return { saved: false, reason: 'plan' };
    }

    const nextClass = heroClass || '';
    if (nextClass && !HERO_CLASSES[nextClass]) {
        showToast('Unknown Hero Class.', 'error');
        return { saved: false, reason: 'invalid' };
    }

    const activeYearKey = state.getActiveSchoolYearKey();
    const { allowed, isNowLocked, heroClassLockYearKey, heroClassChangeCount } = resolveHeroClassChange(student, nextClass, activeYearKey);
    if (!allowed) {
        showToast('This Hero Class is locked until the next school year. They keep the class they have.', 'error');
        return { saved: false, reason: 'locked' };
    }

    const studentRef = doc(db, `${PUBLIC_DATA_PATH}/students`, studentId);
    const lockYear = heroClassLockYearKey || activeYearKey || '';
    const changeCount = Number(heroClassChangeCount) || 0;
    await updateDoc(studentRef, {
        heroClass: nextClass,
        isHeroClassLocked: isNowLocked || false,
        heroClassLockYearKey: lockYear,
        heroClassChangeCount: changeCount
    });

    const nextStudents = (state.get('allStudents') || []).map((s) => (
        s.id === studentId
            ? {
                ...s,
                heroClass: nextClass,
                isHeroClassLocked: isNowLocked || false,
                heroClassLockYearKey: lockYear,
                heroClassChangeCount: changeCount
            }
            : s
    ));
    state.setAllStudents(nextStudents);
    if (student.livingHero) import('../../features/heroForge/heroClothes.js').then((m) => m.refreshHeroClothes([studentId])).catch(quietly('class clothes'));

    return { saved: true, heroClass: nextClass, isNowLocked: isNowLocked || false };
}

export async function handleSaveStudentDetails() {
    const studentId = document.getElementById('edit-student-id-input-full').value;
    const newName = document.getElementById('edit-student-name-input-full').value.trim();

    const bMonth = document.getElementById('edit-student-birthday-month').value;
    const bDay = document.getElementById('edit-student-birthday-day').value;
    const birthday = (bMonth && bDay) ? `0000-${String(bMonth).padStart(2, '0')}-${String(bDay).padStart(2, '0')}` : null;

    const nMonth = document.getElementById('edit-student-nameday-month').value;
    const nDay = document.getElementById('edit-student-nameday-day').value;
    const chosenNameday = (nMonth && nDay) ? `0000-${String(nMonth).padStart(2, '0')}-${String(nDay).padStart(2, '0')}` : null;
    // A chosen date that is this year's date of a moving feast (Saint George, Thomas Sunday…) keeps moving.
    const { namedayRule } = chosenNameday ? namedayToStore(newName, chosenNameday) : { namedayRule: null };
    const nameday = chosenNameday;

    if (!newName) {
        showToast('Name cannot be empty.', 'error');
        return;
    }

    const btn = document.getElementById('edit-student-confirm-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
        const studentRef = doc(db, `${PUBLIC_DATA_PATH}/students`, studentId);
        await updateDoc(studentRef, {
            name: newName,
            birthday: birthday,
            nameday: nameday,
            namedayRule: namedayRule || null
        });
        showToast('Student details updated!', 'success');
        modals.hideModal('edit-student-modal');
    } catch (error) {
        console.error("Error updating student details: ", error);
        showToast(`Failed to update: ${error.message}`, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save changes';
    }
}

function applyNamedayToForm(month, day) {
    const monthSelect = document.getElementById('edit-student-nameday-month');
    const daySelect = document.getElementById('edit-student-nameday-day');
    if (!monthSelect || !daySelect) return;
    monthSelect.value = Number(month);
    daySelect.value = Number(day);
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Name day from the Greek calendar that ships with the app; Elite asks the AI only for names it does not hold. */
export async function handleLookupNameday() {
    const studentName = document.getElementById('edit-student-name-input-full').value.trim();
    if (!studentName) {
        showToast('Please enter a name first.', 'info');
        return;
    }
    const firstName = studentName.split(/\s+/)[0];

    const found = findNameday(studentName);
    if (found) {
        const [month, day] = found.date.split('-').map(Number);
        applyNamedayToForm(month, day);
        const when = new Date(2000, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
        showToast(found.movable
            ? `${firstName} celebrates on ${found.feast}, which is ${when} this year. It moves with Easter, and the app follows it every year.`
            : `${firstName} celebrates on ${when} (${found.feast}).`, 'success');
        return;
    }

    if (!canUseFeature('eliteAI')) {
        showToast(`"${firstName}" is not in the name-day calendar. Please pick the date by hand.`, 'info');
        return;
    }

    const btn = document.getElementById('lookup-nameday-btn');
    const idleHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Looking…';

    const systemPrompt = "You are an expert on Greek Orthodox namedays (Εορτολόγιο). You will be given a Greek name. Your task is to find the corresponding nameday. If there are multiple dates, provide the most common one. Your response MUST be ONLY the date in YYYY-MM-DD format. Do not include the current year, just use a placeholder year like 2024. For example, for 'Giorgos', you should return '2024-04-23'. For 'Maria' on August 15th, return '2024-08-15'. If the name is not in the Greek Orthodox calendar, return 'Not found'.";
    const userPrompt = `What is the nameday for the name: "${studentName}"?`;

    try {
        const result = await callGeminiApi(systemPrompt, userPrompt);
        if (result && result.match(/^\d{4}-\d{2}-\d{2}$/)) {
            const [_year, month, day] = result.split('-').map(Number);
            applyNamedayToForm(month, day);
            showToast(`"${firstName}" is not in the calendar, so this date is the AI's suggestion. Please check it.`, 'info');
        } else {
            showToast(`Could not find a name day for "${firstName}". Please pick the date by hand.`, 'info');
        }
    } catch (error) {
        console.error("Nameday lookup failed:", error);
        showToast("The lookup failed. Please enter the date manually.", "error");
    } finally {
        btn.disabled = false;
        btn.innerHTML = idleHtml;
    }
}

export async function handlePlaceReturningStudents(classId, studentIds) {
    if (!classId || !studentIds?.length) {
        showToast('Select at least one returning student.', 'info');
        return;
    }
    try {
        const result = await allocateReturningStudents({ classId, studentIds });
        showToast(`${result?.placedCount || studentIds.length} returning student(s) added to your class.`, 'success');
    } catch (error) {
        console.error('Error placing returning students:', error);
        showToast(error?.message || 'Could not place those students.', 'error');
        throw error;
    }
}

export async function handleSaveTeacherName() {
    const input = document.getElementById('teacher-name-input');
    const newName = input.value.trim().slice(0, 120);
    if (!newName) { showToast('Name cannot be empty.', 'error'); return; }
    if (newName === state.get('currentTeacherName')) { showToast('Name is already set to this!', 'info'); return; }

    const btn = document.getElementById('save-teacher-name-btn');
    const label = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';

    try {
        await renameTeacherIn('classes', newName);
        await renameTeacherIn('students', newName);
        // Sign-in reads the name from the profile first, so it must carry the new one too.
        await updateDoc(getUserProfileRef(auth.currentUser.uid), { displayName: newName });
        await updateProfile(auth.currentUser, { displayName: newName });
        const profile = state.get('currentUserProfile');
        if (profile) state.setCurrentUserProfile({ ...profile, displayName: newName });
        state.set('currentTeacherName', newName);
        showToast('Name updated successfully!', 'success');
    } catch (error) {
        console.error('Error updating name: ', error);
        showToast('Your name could not be saved. Please try again.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = label;
    }
}

/** This year's records only: closed years are archived and keep the name they were closed with. */
async function renameTeacherIn(name, newName) {
    const mine = await getDocs(query(collection(db, `${PUBLIC_DATA_PATH}/${name}`), where('createdBy.uid', '==', state.get('currentUserId'))));
    const year = state.get('schoolYearState')?.activeYearKey || null;
    const open = mine.docs.filter((d) => isActiveYearDoc(d.data(), year) && isActiveYearDoc(d.data(), year, { field: 'activeSchoolYearKey' }));
    for (let i = 0; i < open.length; i += 100) {
        const batch = writeBatch(db);
        open.slice(i, i + 100).forEach((d) => batch.update(d.ref, { 'createdBy.name': newName }));
        await batch.commit();
    }
}
