// features/trialMonths.js — the older months of trials read in this session (rules: trialMonthsCore.mjs).
import { fetchClassTrialsBetween } from '../db/queries.js';
import * as state from '../state.js';
import { createTrialMonths, firstOfSeptember, monthBounds } from './trialMonthsCore.mjs';

/** The first day the Trial History road shows. */
export const trialYearStart = () => state.getActiveSchoolYearStartDate() || firstOfSeptember();

const listeners = new Set();

export const trialMonths = createTrialMonths({
    readMonth: ({ classId, key }) => fetchClassTrialsBetween(classId, monthBounds(key, trialYearStart()))
});

/** After marks were saved or deleted: the months already read stay true without another read. */
export function noteTrialsChanged(change) {
    trialMonths.note(change);
    listeners.forEach((fn) => fn(change));
}

export function onTrialsChanged(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}
