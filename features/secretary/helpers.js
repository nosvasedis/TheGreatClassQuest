import * as state from '../../state.js';
import { monthStartOf, withLiveMonthlyStars } from '../monthlyStarsCore.mjs';
import { getAssessmentValueLabel } from '../assessmentConfig.js';

export function getStudentMap() {
    return new Map((state.get('allStudents') || []).map((item) => [item.id, item]));
}

export function getClassMap() {
    return new Map((state.get('allSchoolClasses') || []).map((item) => [item.id, item]));
}

export function getStudentScoreMap() {
    // Display copies: a counter still holding last month's stars reads as 0 this month.
    const monthStart = monthStartOf();
    return new Map((state.get('allStudentScores') || []).map((item) => [item.id, withLiveMonthlyStars(item, monthStart)]));
}

export function getLatestScoresByStudent() {
    const latestMap = new Map();
    (state.get('allWrittenScores') || [])
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .forEach((item) => {
            if (item.studentId && !latestMap.has(item.studentId)) {
                latestMap.set(item.studentId, item);
            }
        });
    return latestMap;
}

export function liveSchoolClasses() {
    const yearKey = state.getActiveSchoolYearKey();
    return (state.get('allSchoolClasses') || []).filter((item) => {
        if (item.status === 'archived' || item.status === 'closed') return false;
        if (yearKey && item.schoolYearKey && item.schoolYearKey !== yearKey) return false;
        return true;
    });
}

export function liveStudents() {
    return (state.get('allStudents') || []).filter((student) => student.enrollmentStatus !== 'inactive');
}

export function filteredClasses() {
    const query = String(state.get('secretaryView')?.classFilter || '').trim().toLowerCase();
    const classes = liveSchoolClasses();
    if (!query) return classes;
    return classes.filter((item) =>
        String(item.name || '').toLowerCase().includes(query) ||
        String(item.questLevel || '').toLowerCase().includes(query) ||
        String(item.createdBy?.name || '').toLowerCase().includes(query)
    );
}

export function filteredStudents() {
    const query = String(state.get('secretaryView')?.studentFilter || '').trim().toLowerCase();
    const classMap = getClassMap();
    const students = liveStudents();
    if (!query) return students;
    return students.filter((item) => {
        const classData = classMap.get(item.classId);
        return String(item.name || '').toLowerCase().includes(query)
            || String(item.heroClass || '').toLowerCase().includes(query)
            || String(classData?.name || '').toLowerCase().includes(query)
            || String(classData?.questLevel || '').toLowerCase().includes(query)
            || String(classData?.createdBy?.name || '').toLowerCase().includes(query);
    });
}

export function getActiveThread() {
    const threads = state.get('currentCommunicationThreads') || [];
    const selectedThreadId = state.get('currentCommunicationThreadId');
    return threads.find((thread) => thread.id === selectedThreadId) || threads[0] || null;
}

/** A family wrote last, so somebody at school still has to answer. */
export function isThreadWaiting(thread) {
    if (thread?.lastAuthorRole) return thread.lastAuthorRole === 'parent';
    return !thread?.lastReadAt || thread.lastReadAt < thread.lastMessageAt;
}

export function isStudentWaiting(student) {
    return student?.enrollmentStatus === 'pendingPlacement' || !student?.classId;
}

/** Lower case, no accents: "Ελένη" is found by typing "ελενη". */
export function plainText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function byName(a, b) {
    return String(a?.name || '').localeCompare(String(b?.name || ''));
}

export function getThreadTypeMeta(threadType) {
    const type = String(threadType || 'message').trim().toLowerCase();
    const metaMap = {
        homework: { label: 'Homework', icon: 'fa-scroll', tone: 'sky' },
        'progress-share': { label: 'Progress Update', icon: 'fa-chart-line', tone: 'emerald' },
        celebration: { label: 'Celebration', icon: 'fa-star', tone: 'amber' },
        'attendance-alert': { label: 'Attendance', icon: 'fa-calendar-xmark', tone: 'rose' },
        'meeting-request': { label: 'Meeting Request', icon: 'fa-handshake', tone: 'violet' },
        'admin-announcement': { label: 'Announcement', icon: 'fa-bullhorn', tone: 'indigo' },
        'school-message': { label: 'School Message', icon: 'fa-envelope-open-text', tone: 'slate' },
        // Conversations a family starts from the Family Portal.
        'family-question': { label: 'Family Question', icon: 'fa-circle-question', tone: 'sky' },
        'absence-note': { label: 'Absence Note', icon: 'fa-bed', tone: 'rose' },
        'family-message': { label: 'Family Note', icon: 'fa-feather-pointed', tone: 'emerald' }
    };
    return metaMap[type] || { label: 'School Message', icon: 'fa-envelope-open-text', tone: 'slate' };
}

export function getThreadStudentLabel(thread, studentMap, classMap) {
    const student = studentMap.get(thread.studentId);
    const classData = student ? classMap.get(student.classId) : null;
    return {
        studentName: student?.name || thread.studentName || 'Student',
        className: classData?.name || thread.className || 'Class'
    };
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatClassSchedule(classData) {
    const days = (classData?.scheduleDays || [])
        .map((day) => WEEKDAY_LABELS[Number(day)] || '')
        .filter(Boolean)
        .join(', ');
    const time = [classData?.timeStart, classData?.timeEnd].filter(Boolean).join('–');
    if (days && time) return `${days} • ${time}`;
    return days || time || 'Schedule not set';
}

// Office avatar: the student's own avatar when they have one, coloured initials otherwise.
export function renderOfficeAvatar(student, { muted = false, size = '' } = {}) {
    const name = student?.name || '';
    const tone = muted ? 'muted' : String(name.length % 6);
    const sizeClass = size ? ` office-avatar--${size}` : '';
    const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
    const safe = (value) => String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (student?.avatar) {
        return `<span class="office-avatar office-avatar--photo${muted ? ' office-avatar--faded' : ''}${sizeClass}" aria-hidden="true"><img src="${safe(student.avatar)}" alt="" loading="lazy" decoding="async"></span>`;
    }
    return `<span class="office-avatar office-avatar--${tone}${sizeClass}" aria-hidden="true">${safe(letters)}</span>`;
}

export function avatarVariant(name = '') {
    const colors = ['sky', 'violet', 'emerald', 'rose', 'amber', 'indigo'];
    return colors[(name.charCodeAt(0) || 0) % colors.length];
}

export function getLatestScoreSummary() {
    const writtenScores = state.get('allWrittenScores') || [];
    const latestScore = writtenScores.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
    if (!latestScore) return null;
    const studentMap = getStudentMap();
    const classMap = getClassMap();
    const student = studentMap.get(latestScore.studentId);
    const classData = classMap.get(latestScore.classId);
    return {
        score: latestScore,
        student,
        classData,
        label: getAssessmentValueLabel(latestScore, classData) || latestScore.scoreQualitative || 'Recorded'
    };
}
