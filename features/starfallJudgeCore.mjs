/**
 * Starfall judge: decides which scholars earn a bonus star from a freshly marked paper.
 * Pure logic, covered by tests/starfall-judge-core.test.mjs. Data gathering lives in starfallJudge.js.
 *
 * Stars are rare and small: a dictation is worth ½ star, a test 1 star, and each scholar gets
 * at most one star per paper. What can earn it, strongest first:
 *
 *   Shine (excellence)
 *     - Test at 95% or more.
 *     - Dictation run: every second strong dictation (over 84%) in a row, across month ends.
 *       At most 2 of these a month.
 *   Growth (the scholar against their own history, never against classmates)
 *     - Leap: well above their usual level (median of their last 5 papers of the same kind).
 *       The bar is 15 points, lower for scholars who are already high and have less room to
 *       climb (never under 8). The new mark must be at least 40%.
 *     - Steady climb: three better papers in a row (each at least 2 points up, 12+ in all),
 *       ending on their best recent mark.
 *     - Comeback: after a paper well below their usual level, back above it with a big bounce.
 *     Fairness: when the whole class did better than usual on this paper (an easier paper),
 *     that lift is taken off the scholar's jump first, so an easy paper can't hand out stars.
 *     At most 1 growth star per scholar a month (tests and dictations together), and from one
 *     paper no more than a third of the class (at least 2) can earn one: the biggest leaps win.
 *   Ceiling
 *     - No scholar gets more than 2 Starfall stars in one month, whatever they earn.
 */

export const STARFALL_RULES = Object.freeze({
    stars: Object.freeze({ test: 1, dictation: 0.5 }),
    /** A strong dictation run pays on every Nth strong dictation in a row. */
    dictationRun: 2,
    dictationShinePerMonth: 2,
    growth: Object.freeze({
        minPrior: 3,
        window: 5,
        barMax: 15,
        barMin: 8,
        /** Share of the room left to 100% that counts as a clear jump. */
        headroomShare: 0.45,
        /** No growth star for a mark under this percent. */
        floor: 40
    }),
    climb: Object.freeze({ papers: 3, minStep: 2, minRise: 12 }),
    comeback: Object.freeze({ minPrior: 4, dipBelow: 12, minBounce: 15, aboveUsual: 3 }),
    growthPerMonth: 1,
    monthlyStarCeiling: 2,
    /** Growth stars from one paper: at most this share of the scholars who sat it (never under 2). */
    growthClassShare: 1 / 3,
    growthClassMin: 2,
    /** Class average of a paper counts only when this many classmates sat it. */
    minClassmates: 4,
    /** Papers with a class average needed before "easier than usual" is judged. */
    minClassPapers: 2
});

const round1 = (n) => Math.round(n * 10) / 10;

export function median(values = []) {
    const list = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!list.length) return null;
    const mid = Math.floor(list.length / 2);
    return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2;
}

/** Points needed above the usual level for a Leap: less room to climb, smaller bar. */
export function growthBar(usual, rules = STARFALL_RULES) {
    const g = rules.growth;
    const room = Math.max(0, 100 - (Number(usual) || 0));
    return Math.min(g.barMax, Math.max(g.barMin, room * g.headroomShare));
}

/** How much easier this paper was than the class's usual papers (0 when harder or unknown). */
export function paperEase({ classMeanNow, history = [], rules = STARFALL_RULES } = {}) {
    if (!Number.isFinite(classMeanNow)) return 0;
    const usual = history.slice(-rules.growth.window).map((h) => h.classMean).filter(Number.isFinite);
    if (usual.length < rules.minClassPapers) return 0;
    return Math.max(0, classMeanNow - median(usual));
}

/** Strong dictations in a row, counting the new one. */
export function strongRunLength(history = [], newIsHigh = false) {
    if (!newIsHigh) return 0;
    let run = 1;
    for (let i = history.length - 1; i >= 0; i--) {
        if (!history[i].high) break;
        run += 1;
    }
    return run;
}

function growthStory({ percent, history, ease, rules }) {
    const g = rules.growth;
    const prior = history.map((h) => h.percent);
    if (prior.length < g.minPrior || percent < g.floor) return null;
    const lifted = percent - ease;
    const window = prior.slice(-g.window);
    const usual = median(window);

    // Leap: well above their usual level.
    const bar = growthBar(usual, rules);
    const leap = lifted - usual;
    if (leap >= bar) return { story: 'leap', jump: round1(percent - usual), strength: leap - bar, usual: round1(usual) };

    // Steady climb: three better papers in a row, ending on their best recent mark.
    const c = rules.climb;
    const steps = [...prior.slice(-c.papers), lifted];
    if (steps.length === c.papers + 1) {
        const rising = steps.every((v, i) => i === 0 || v - steps[i - 1] >= c.minStep);
        const rise = steps[steps.length - 1] - steps[0];
        if (rising && rise >= c.minRise && lifted > Math.max(...window)) {
            return { story: 'climb', jump: round1(percent - steps[0]), strength: rise - c.minRise, usual: round1(usual) };
        }
    }

    // Comeback: a hard paper well below their usual level, then back above it.
    const k = rules.comeback;
    if (prior.length >= k.minPrior) {
        const last = prior[prior.length - 1];
        const before = prior.slice(0, -1).slice(-g.window);
        const usualBefore = median(before);
        if (before.length >= g.minPrior && last <= usualBefore - k.dipBelow
            && lifted >= usualBefore + k.aboveUsual && lifted - last >= k.minBounce) {
            return { story: 'comeback', jump: round1(percent - last), strength: lifted - last - k.minBounce, usual: round1(usualBefore) };
        }
    }
    return null;
}

/**
 * One scholar, one paper.
 * @param {object} input
 * @param {'test'|'dictation'} input.type
 * @param {number} input.percent            the new mark, 0-100
 * @param {boolean} input.high              classic high score (test ≥ 95, dictation > 84)
 * @param {Array<{percent:number, high?:boolean, classMean?:number}>} input.history
 *        earlier papers of the same kind, oldest first (class average of each paper when known)
 * @param {number} [input.classMeanNow]     classmates' average on this paper (when enough sat it)
 * @param {{ growth?: number, dictationShine?: number, stars?: number }} [input.month]
 *        Starfalls already given (or waiting) this month for this scholar
 * @returns {{ eligible: boolean, reason: string, kind?: 'shine'|'growth', story?: string,
 *             bonusStars: number, jump?: number, usual?: number, ease?: number, strength?: number }}
 */
export function judgeStarfall({ type, percent, high = false, history = [], classMeanNow = NaN, month = {} } = {}, rules = STARFALL_RULES) {
    const kind = type === 'dictation' ? 'dictation' : 'test';
    const score = Number(percent);
    if (!Number.isFinite(score)) return { eligible: false, reason: 'no_score', bonusStars: 0 };
    const stars = rules.stars[kind];
    const past = (Array.isArray(history) ? history : []).filter((h) => Number.isFinite(Number(h?.percent)))
        .map((h) => ({ percent: Number(h.percent), high: !!h.high, classMean: Number(h.classMean) }));
    const starsThisMonth = Number(month.stars) || 0;
    const withinCeiling = starsThisMonth + stars <= rules.monthlyStarCeiling + 1e-9;
    const verdict = (fields) => (withinCeiling
        ? { eligible: true, reason: fields.story, bonusStars: stars, ...fields }
        : { eligible: false, reason: 'monthly_ceiling', bonusStars: 0, ...fields });

    // Shine
    if (kind === 'test' && high) return verdict({ kind: 'shine', story: 'excellence' });
    let blockedReason = '';
    if (kind === 'dictation' && high) {
        const run = strongRunLength(past, true);
        if (run % rules.dictationRun === 0) {
            if ((Number(month.dictationShine) || 0) < rules.dictationShinePerMonth) {
                return verdict({ kind: 'shine', story: 'run', run });
            }
            blockedReason = 'dictation_monthly_cap';
        }
    }

    // Growth
    const ease = round1(paperEase({ classMeanNow: Number(classMeanNow), history: past, rules }));
    const grown = growthStory({ percent: score, history: past, ease, rules });
    if (!grown) {
        const reason = blockedReason || (past.length < rules.growth.minPrior ? 'not_enough_history' : 'no_growth');
        return { eligible: false, reason, bonusStars: 0, ease };
    }
    if ((Number(month.growth) || 0) >= rules.growthPerMonth) {
        return { eligible: false, reason: 'growth_monthly_cap', bonusStars: 0, ease, story: grown.story };
    }
    return verdict({ kind: 'growth', ...grown, ease });
}

/**
 * Keeps growth stars from one paper rare: no more than a third of the scholars who sat it
 * (at least 2). The strongest growth wins; shine stars are never touched.
 */
export function limitGrowthShare(proposals = [], scoredCount = 0, rules = STARFALL_RULES) {
    const cap = Math.max(rules.growthClassMin, Math.floor((Number(scoredCount) || 0) * rules.growthClassShare));
    const growth = proposals.filter((p) => p.kind === 'growth')
        .sort((a, b) => (Number(b.strength) || 0) - (Number(a.strength) || 0));
    if (growth.length <= cap) return proposals;
    const keep = new Set(growth.slice(0, cap));
    return proposals.filter((p) => p.kind !== 'growth' || keep.has(p));
}
