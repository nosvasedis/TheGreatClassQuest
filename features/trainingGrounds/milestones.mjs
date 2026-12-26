// A milestone lives beside the round, not in the 1.4s celebration timer. No retroactive
// offers are inferred from old round counts. Only a newly won even round writes a receipt.
import { absentIdsOn } from '../attendancePending.mjs';

export function milestoneReceipt({ outcome, today, classId, students, attendance, teacherId, yearKey }) {
    if (!outcome?.starMoment) return null;
    const absent = absentIdsOn(attendance || [], today);
    return { round: outcome.next.rounds, day: today, status: 'ready', teacherId: teacherId || '', yearKey: yearKey || '',
        heroes: [...new Set((students || []).filter((s) => s.classId === classId && !absent.has(String(s.id))).map((s) => s.id))] };
}

export const pendingPath = (game, round) => `trainingPending.${game}.r${round}`;

export function firstPending(cls, game) {
    return Object.values(cls?.trainingPending?.[game] || {}).filter((r) => r?.round > 0 && r.day && Array.isArray(r.heroes))
        .sort((a, b) => a.round - b.round)[0] || null;
}

// Once payout has begun a dismissal cannot erase unpaid children's entitlements.
export function receiptTransition(receipt, action) {
    if (!receipt) return { accepted: false };
    if (action === 'award') return { accepted: true, update: receipt.status === 'awarding' ? null : 'awarding' };
    if ((action === 'paid' && receipt.status === 'awarding') || (action === 'dismiss' && receipt.status === 'ready')) return { accepted: true, update: 'remove' };
    return { accepted: false };
}
