/**
 * Remembering finished months without ever showing old numbers. Pure: the reads are passed in
 * (db/queries.js#fetchLogsForMonth, state.js#fetchMonthlyHistory).
 *
 * Star rows (award_log): a finished month can only LOSE rows, because a new row is stamped with
 * the moment it is written. So a remembered month is used only while the server still counts the
 * same number of rows (a count costs 1 read per 1,000 rows). An edited note does not change the
 * count: screens that show notes ask with `fresh`.
 *
 * Month totals (monthly_history): every write to an archived total also changes the child's live
 * student_scores record, so `historySignature` says, without a read, whose totals to read again.
 */

/** Rows written in a month's last hours may still be corrected that day: wait a day before remembering. */
export const SETTLE_MS = 24 * 60 * 60 * 1000;

export function isSettledMonth(year, month, now = Date.now()) {
    return now >= new Date(year, month, 1).getTime() + SETTLE_MS;
}

const copyRows = (rows) => rows.map((row) => ({ ...row }));

/**
 * One reader for finished months.
 * marks: { get(key), set(key, count) }: how many rows this device read in full after the month
 * settled. Without a mark the device copy is not trusted (it may hold a row from before a change).
 */
export function createMonthRowsReader({ marks }) {
    const memory = new Map();
    const inflight = new Map();

    async function read({ key, settled, fresh, readServer, readDevice, countServer }) {
        if (settled && !fresh) {
            let rows = memory.get(key) || null;
            if (!rows && marks.get(key) != null) {
                const local = await readDevice().catch(() => null);
                if (local?.length && local.length === marks.get(key)) rows = local;
            }
            if (rows?.length) {
                const count = await countServer().catch(() => null);
                if (count === rows.length) {
                    memory.set(key, rows);
                    return rows;
                }
            }
        }
        const { rows, fromServer } = await readServer();
        if (settled && fromServer) {
            memory.set(key, rows);
            marks.set(key, rows.length);
        }
        return rows;
    }

    return async function readMonth(request) {
        const slot = `${request.key}|${request.fresh ? 'fresh' : ''}`;
        if (!inflight.has(slot)) {
            inflight.set(slot, read(request).finally(() => inflight.delete(slot)));
        }
        return copyRows(await inflight.get(slot));
    };
}

/** Changes whenever a child's archived months may have changed; stays put for ordinary new stars. */
export function historySignature(score) {
    if (!score) return 'none';
    const earlier = Math.round(((Number(score.totalStars) || 0) - (Number(score.monthlyStars) || 0)) * 100) / 100;
    const changed = score.historyChangedAt;
    const at = typeof changed?.toMillis === 'function' ? changed.toMillis() : Number(changed?.seconds) || 0;
    return `${earlier}|${score.lastMonthlyResetDate || ''}|${at}`;
}

/** Which children's totals must be read: never read, or their record changed since. */
export function staleHistoryIds(studentIds, scoresById, remembered = {}) {
    return studentIds.filter((id) => remembered[id]?.[0] !== historySignature(scoresById.get(id)));
}
