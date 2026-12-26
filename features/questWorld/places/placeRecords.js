/** The year's record of opened Portals (`quest_history`), read when the Keepers' page is opened and kept for a minute. */
import * as state from '../../../state.js';
import { collection, db, getDocs, query, where } from '../../../firebase.js';
import { getSchoolYearStartMonthDate } from '../../../utils/schoolYear.js';
import { dataPath } from '../../../utils/tenant.mjs';
import { monthKeysSince, realmMonthKey } from '../../realmMomentsCore.mjs';

const KEEP_MS = 60 * 1000; let kept = { path: '', at: 0, rows: null };
export async function readKeepers() {
    const yearKey = state.getActiveSchoolYearKey(); if (!yearKey) throw new Error('School year unavailable; quest history reads are blocked.');
    const path = `${dataPath('quest_history')}|${yearKey}`;
    if (kept.path !== path || Date.now() - kept.at > KEEP_MS) { const found = await getDocs(query(collection(db, dataPath('quest_history')), where('schoolYearKey', '==', yearKey))); kept = { path, at: Date.now(), rows: found.docs.map((d) => d.data()) }; }
    const start = getSchoolYearStartMonthDate(state.getActiveSchoolYearStartDate(), yearKey);
    return { rows: kept.rows, monthKeys: monthKeysSince(start ? new Date(start) : null), monthKey: realmMonthKey(new Date()) };
}
