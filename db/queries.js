// /db/queries.js

import { quietly } from '../utils/runtimeMetrics.js';
import { db, collection, query, where, getDocs, getDocsFromCache, countDocs, orderBy } from '../firebase.js';
import { createMonthRowsReader, isSettledMonth } from '../features/finishedMonthsCore.mjs';
import { trustedStore } from '../utils/deviceCache.js';
import { parseDDMMYYYY, getLocalIsoDateString } from '../utils.js';
import * as state from '../state.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';

const readMonthRows = createMonthRowsReader({
    marks: {
        get: (key) => trustedStore.get(`gcq_month_rows_v1:${key}`),
        set: (key, count) => trustedStore.set(`gcq_month_rows_v1:${key}`, count)
    }
});

function resolveYearKey(options = {}) {
    if (options.schoolYearKey) return options.schoolYearKey;
    const schoolYearState = state.get('schoolYearState') || {};
    if (schoolYearState.enforceActiveYearQueries === true) {
        return state.getActiveSchoolYearKey?.() || null;
    }
    return null;
}

function yearWhere(options = {}) {
    const yearKey = resolveYearKey(options);
    return yearKey ? [where("schoolYearKey", "==", yearKey)] : [];
}

/**
 * CORRECTED: Fetches all award log entries for a specific date using a Timestamp query.
 * @param {string} dateString - The date in DD-MM-YYYY format.
 * @returns {Promise<Array>} A promise that resolves to an array of log documents.
 */
export async function fetchLogsForDate(dateString, options = {}) {
    // 1. Convert the DD-MM-YYYY string to a proper Date object
    const day = parseDDMMYYYY(dateString);
    day.setHours(0, 0, 0, 0); // Start of the day

    // 2. Create the end boundary (start of the next day)
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);

    const publicDataPath = PUBLIC_DATA_PATH;
    // 3. Query using the 'createdAt' timestamp field
    const logsQuery = query(
        collection(db, `${publicDataPath}/award_log`),
        ...yearWhere(options),
        where("createdAt", ">=", day),
        where("createdAt", "<", nextDay)
    );
    
    try {
        const snapshot = await getDocs(logsQuery);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching logs for date:", error);
        return [];
    }
}

/**
 * Fetches all written score (trial) documents for a specific class from Firestore.
 * This is used to get a list of all historical months with data.
 * @param {string} classId - The ID of the class to fetch trials for.
 * @returns {Promise<Array>} A promise that resolves to an array of score documents.
 */
export async function fetchAllTrialsForClass(classId, options = {}) {
    const publicDataPath = PUBLIC_DATA_PATH;
    const trialsQuery = query(
        collection(db, `${publicDataPath}/written_scores`),
        ...yearWhere(options),
        where("classId", "==", classId),
        orderBy("date", "desc")
    );
    
    try {
        const snapshot = await getDocs(trialsQuery);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching all trials for class:", error);
        return [];
    }
}

/**
 * One class's trial marks between two days ("YYYY-MM-DD", `to` left out). Used by Trial History, which
 * opens an older month only when the teacher reaches it. Throws when the server could not be asked:
 * a half month from the device's own copy must never look like the whole one.
 */
export async function fetchClassTrialsBetween(classId, { from, to }, options = {}) {
    const snapshot = await getDocs(query(
        collection(db, `${PUBLIC_DATA_PATH}/written_scores`),
        ...yearWhere(options),
        where("classId", "==", classId),
        ...(from ? [where("date", ">=", from)] : []),
        where("date", "<", to),
        orderBy("date", "desc")
    ));
    if (snapshot.metadata?.fromCache) throw new Error('Trial month: no connection');
    return snapshot.docs.map((row) => ({ id: row.id, ...row.data() }));
}

/**
 * Fetches every written score document for one student (full history).
 * Uses composite index: studentId + date desc.
 * @param {string} studentId
 * @returns {Promise<Array<{ id: string } & Record<string, unknown>>}
 */
export async function fetchAllWrittenScoresForStudent(studentId, options = {}) {
    const publicDataPath = PUBLIC_DATA_PATH;
    const scoresQuery = query(
        collection(db, `${publicDataPath}/written_scores`),
        ...yearWhere(options),
        where("studentId", "==", studentId),
        orderBy("date", "desc")
    );

    try {
        const snapshot = await getDocs(scoresQuery);
        return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
    } catch (error) {
        console.error("Error fetching all written scores for student:", error);
        return [];
    }
}

/**
 * Fetches all award log entries for a specific month using a Timestamp query. A finished month is
 * remembered and only checked again (features/finishedMonthsCore.mjs). Pass `fresh: true` where
 * notes are shown or results are locked: an edited note cannot be noticed by the check.
 * @param {number} year 
 * @param {number} month (1-12)
 * @returns {Promise<Array>} A promise that resolves to an array of log documents.
 */
export async function fetchLogsForMonth(year, month, options = {}) {
    // 1. Create proper Date objects for the start and end of the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1); // The start of the NEXT month

    const publicDataPath = PUBLIC_DATA_PATH;
    // 2. Query using the 'createdAt' timestamp field for a precise range
    const logsQuery = query(
        collection(db, `${publicDataPath}/award_log`),
        ...yearWhere(options),
        where("createdAt", ">=", startDate),
        where("createdAt", "<", endDate)
    );
    
    try {
        const rowsOf = (snapshot) => snapshot.docs.map((row) => ({ id: row.id, ...row.data() }));
        return await readMonthRows({
            key: `${publicDataPath}|${resolveYearKey(options) || 'all'}|${year}-${month}`,
            settled: isSettledMonth(year, month),
            fresh: options.fresh === true,
            readServer: async () => {
                const snapshot = await getDocs(logsQuery);
                return { rows: rowsOf(snapshot), fromServer: !snapshot.metadata?.fromCache };
            },
            readDevice: async () => rowsOf(await getDocsFromCache(logsQuery)),
            countServer: () => countDocs(logsQuery)
        });
    } catch (error) {
        if (error.code === 'failed-precondition') {
            console.error("Firestore query failed. Index needed for award_log on 'createdAt'. The console error message from Firebase should contain a link to create it automatically.", error);
        } else {
            console.error("Error fetching logs for month:", error);
        }
        // The Ceremony must not lock a month it could not read (it would lock zeros).
        if (options.throwOnError) throw error;
        return [];
    }
}

// --- NEW: Attendance Fetching ---

/**
 * Fetches attendance records for a specific class and month based on creation time.
 * @param {string} classId 
 * @param {number} year 
 * @param {number} month (1-12)
 */
export async function fetchAttendanceForMonth(classId, year, month, options = {}) {
    const startDate = new Date(year, month - 1, 1); 
    const endDate = new Date(year, month, 0, 23, 59, 59); 

    const publicDataPath = PUBLIC_DATA_PATH;
    const attendanceQuery = query(
        collection(db, `${publicDataPath}/attendance`),
        ...yearWhere(options),
        where("classId", "==", classId),
        where("createdAt", ">=", startDate),
        where("createdAt", "<=", endDate)
    );

    try {
        const snapshot = await getDocs(attendanceQuery);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching attendance for month:", error);
        if (error.code === 'failed-precondition') {
            // A missing composite index (classId + createdAt): the console error above carries the link.
            import('../ui/effects.js')
                .then((m) => m.showToast('This month\'s attendance could not load yet. Please try again in a few minutes.', 'warning'))
                .catch(quietly('db/queries.js'));
        }
        return [];
    }
}

// --- TRIAL HISTORY FUNCTIONS ---

export async function fetchTrialsForMonth(classId, monthKey, options = {}) {
    const [monthYear, monthNumber] = String(monthKey).split('-').map(Number);
    const startDate = new Date(monthYear, monthNumber - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const startDateString = getLocalIsoDateString(startDate); 
    const endDateString = getLocalIsoDateString(endDate);     

    const publicDataPath = PUBLIC_DATA_PATH;
    const trialsQuery = query(
        collection(db, `${publicDataPath}/written_scores`),
        ...yearWhere(options),
        where("classId", "==", classId),
        where("date", ">=", startDateString),
        where("date", "<=", endDateString),
        orderBy("date", "desc")
    );
    
    try {
        const snapshot = await getDocs(trialsQuery);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error(`Error fetching trials for month ${monthKey}:`, error);
        return [];
    }
}

export async function fetchAdventureLogsForMonth(classId, year, month, options = {}) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const publicDataPath = PUBLIC_DATA_PATH;
    const logsQuery = query(
        collection(db, `${publicDataPath}/adventure_logs`),
        ...yearWhere(options),
        where("classId", "==", classId),
        where("createdAt", ">=", startDate),
        where("createdAt", "<=", endDate),
        orderBy("createdAt", "desc")
    );

    try {
        const snapshot = await getDocs(logsQuery);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching adventure logs for month:", error);
        if (options.throwOnError) throw error; // a failed read must not look like a month without pages
        return [];
    }
}
