// A small invented school for the whole app, run without the database (app-update-preview.vite.mjs): the stand-ins
// there answer every read from here. Never real pupils.
const uid = 'pv-teacher';
const year = '2026-2027';
const by = { uid, name: 'Ms. Papadaki' };
const dmy = (days = 0) => {
    const d = new Date(Date.now() + days * 86400000);
    return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};
const cls = (id, name, logo, questLevel) => ({ id, name, logo, questLevel, timeStart: '16:00', timeEnd: '17:00', scheduleDays: ['1', '2', '3', '4', '5'], schoolYearKey: year, status: 'active', createdBy: by });
const classes = [cls('c1', 'Sky Foxes', '🦊', 'A'), cls('c2', 'River Owls', '🦉', 'B')];
const names = ['Alex Vale', 'Maria Moss', 'Nikos Reed', 'Eleni Brook', 'Robin Hale', 'Sofia Lane'];
const students = classes.flatMap((c) => names.map((name, i) => ({ id: `${c.id}-s${i}`, name, classId: c.id, schoolYearKey: year, activeSchoolYearKey: year, enrollmentStatus: 'active', createdBy: by })));
const now = new Date();
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

export const user = { uid, email: 'teacher@example.com', displayName: 'Ms. Papadaki', getIdToken: async () => 'preview', getIdTokenResult: async () => ({ claims: {} }) };
export const docs = {
    [`user_profiles/${uid}`]: { role: 'teacher', status: 'active', displayName: 'Ms. Papadaki' },
    [`users/${uid}`]: { role: 'teacher', status: 'active', displayName: 'Ms. Papadaki' },
    [`teacher_metadata/${uid}`]: { onboardingCompleted: true, guideShownAt: new Date(2026, 8, 7), onboardingCompletedAt: new Date(2026, 8, 7) },
    'appConfig/subscription': { tier: 'elite', status: 'active', guilds: true, adventureLog: true, calendar: true, scholarScroll: true, storyWeavers: true, heroProgression: true, eliteAI: true },
    'school_year_state/current': { activeYearKey: year, rolloverStatus: 'active', enforceActiveYearQueries: true, openedAt: '2026-09-07' },
    [`school_years/${year}`]: { startsAt: '2026-09-07', status: 'active' },
    'school_settings/holidays': { schoolName: 'The Great Class Quest', ranges: [] }
};
export const collections = {
    classes, students,
    student_scores: students.map((s, i) => ({ id: s.id, monthlyStars: 6 + (i % 5), totalStars: 30 + i, gold: 20 + i, schoolYearKey: year, activeSchoolYearKey: year, lastMonthlyResetDate: month, createdBy: by })),
    school_years: [{ id: year, startsAt: '2026-09-07', status: 'active' }],
    award_log: [0, 1, 2, 3].map((n) => ({ id: `a${n}`, studentId: students[n].id, classId: 'c1', teacherId: uid, reason: 'teamwork', stars: 1, date: dmy(), schoolYearKey: year, createdBy: by }))
};
