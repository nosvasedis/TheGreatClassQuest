// /features/starfallJudge.js — finds every Starfall a just-saved batch of trials has earned.
// Loaded on demand by db/actions/economy.js; the rules live in starfallJudgeCore.mjs.
import * as state from '../state.js';
import { parseFlexibleDate } from '../utils.js';
import { getNormalizedPercentForScore, qualifiesForHighScore } from './assessmentConfig.js';
import { isGrowthStarfallNote, isStarfallNote } from './growthStarfallCore.mjs';
import { judgeStarfall, limitGrowthShare, STARFALL_RULES } from './starfallJudgeCore.mjs';

const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN);

function paperKey(score) {
    const day = parseFlexibleDate(score.date);
    return [score.classId || '', score.type || '', day ? dayStart(day) : String(score.date || ''), String(score.title || '').trim().toLowerCase()].join('|');
}

/**
 * @param {{ savedScoresData: Array, classData: object, trialDate: string }} opts
 * @returns {Array<{ studentId, name, bonusAmount, trialType, kind, story, jump? }>}
 */
export function findStarfallStudents({ savedScoresData = [], classData = null, trialDate = '' }) {
    const trialDay = parseFlexibleDate(trialDate);
    if (!trialDay) return [];
    const trialDayStart = dayStart(trialDay);
    const year = trialDay.getFullYear();
    const month = trialDay.getMonth();
    const allScores = state.get('allWrittenScores') || [];
    const allLogs = state.get('allAwardLogs') || [];
    const students = state.get('allStudents') || [];
    const pending = (state.get('allSchoolClasses') || []).flatMap((c) => (Array.isArray(c.pendingStarfalls) ? c.pendingStarfalls : []));
    const savedIds = new Set(savedScoresData.map((s) => s.id).filter((id) => id && id !== 'new'));
    const percentOf = (score) => getNormalizedPercentForScore(score, classData);

    // Class average of every earlier paper (without the scholar themself), so an easy paper is spotted.
    const papers = new Map();
    allScores.forEach((score) => {
        if (savedIds.has(score.id)) return;
        const pct = percentOf(score);
        if (!Number.isFinite(pct)) return;
        const key = paperKey(score);
        if (!papers.has(key)) papers.set(key, []);
        papers.get(key).push({ studentId: score.studentId, pct });
    });
    const classmatesMean = (entries, studentId) => {
        const others = entries.filter((e) => e.studentId !== studentId).map((e) => e.pct);
        return others.length >= STARFALL_RULES.minClassmates ? mean(others) : NaN;
    };
    const thisPaper = savedScoresData
        .map((s) => ({ studentId: s.studentId, pct: percentOf(s) }))
        .filter((e) => Number.isFinite(e.pct));

    const inTrialMonth = (value) => {
        const d = parseFlexibleDate(value);
        return d && d.getFullYear() === year && d.getMonth() === month;
    };

    const proposals = [];
    for (const saved of savedScoresData) {
        const type = saved.type === 'dictation' ? 'dictation' : 'test';
        const percent = percentOf(saved);
        if (!Number.isFinite(percent)) continue;
        const student = students.find((item) => item.id === saved.studentId);
        if (!student) continue;

        const history = allScores
            .filter((score) => score.studentId === saved.studentId && score.type === type && !savedIds.has(score.id) && score.id !== saved.id)
            .map((score) => ({ score, day: parseFlexibleDate(score.date), percent: percentOf(score) }))
            .filter(({ day, percent: p }) => day && Number.isFinite(p) && dayStart(day) < trialDayStart)
            .sort((a, b) => a.day - b.day)
            .map(({ score, percent: p }) => ({
                percent: p,
                high: qualifiesForHighScore(score, type, classData),
                classMean: classmatesMean(papers.get(paperKey(score)) || [], saved.studentId)
            }));

        // What this scholar already has (or has waiting) this month.
        const logs = allLogs.filter((log) => log.studentId === saved.studentId && log.reason === 'scholar_s_bonus'
            && isStarfallNote(log.note) && inTrialMonth(log.trialDate || log.date));
        // A re-saved or edited paper never earns a second star: one Starfall per scholar per marking day.
        if (logs.some((l) => {
            const d = parseFlexibleDate(l.trialDate);
            return d && dayStart(d) === trialDayStart;
        })) continue;
        const waiting = pending.filter((e) => e && e.studentId === saved.studentId && inTrialMonth(e.trialDate));
        const monthStats = {
            growth: logs.filter((l) => isGrowthStarfallNote(l.note)).length + waiting.filter((e) => e.kind === 'growth').length,
            dictationShine: logs.filter((l) => !isGrowthStarfallNote(l.note) && String(l.note).includes('dictation')).length
                + waiting.filter((e) => e.kind !== 'growth' && e.trialType === 'dictation').length,
            stars: logs.reduce((sum, l) => sum + (Number(l.stars) || 0), 0) + waiting.reduce((sum, e) => sum + (Number(e.bonusAmount) || 0), 0)
        };

        const verdict = judgeStarfall({
            type,
            percent,
            high: qualifiesForHighScore(saved, type, classData),
            history,
            classMeanNow: classmatesMean(thisPaper, saved.studentId),
            month: monthStats
        });
        if (!verdict.eligible) continue;
        proposals.push({
            studentId: student.id,
            name: student.name,
            bonusAmount: verdict.bonusStars,
            trialType: type,
            kind: verdict.kind,
            story: verdict.story,
            strength: verdict.strength,
            ...(verdict.kind === 'growth' ? { jump: verdict.jump } : {})
        });
    }
    return limitGrowthShare(proposals, thisPaper.length).map(({ strength, ...rest }) => rest);
}
