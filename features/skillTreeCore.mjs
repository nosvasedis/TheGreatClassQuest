// features/skillTreeCore.mjs — pure view model for the Skill Tree window.
// No DOM, no state: `ui/modals/skillTree.js` gathers the data, `ui/modals/skillTreeView.mjs` draws it.

function clamp01(n) {
    if (!Number.isFinite(n)) return 0;
    return Math.min(1, Math.max(0, n));
}

function hexToRgb(hex) {
    const raw = String(hex || '').replace('#', '');
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    const n = Number.parseInt(full, 16);
    if (Number.isNaN(n) || full.length !== 6) return '99, 102, 241';
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/**
 * Tier states:  awakened (skill chosen) · choosing (unlocked, pick now) ·
 *               waiting (unlocked, but an earlier seal still needs a choice) · sealed (not enough stars).
 * Branch states: chosen · forsaken (the other branch of an awakened tier) · choosable · waiting · sealed.
 */
export function buildSkillTreeModel({
    heroClass = null,
    tree = null,
    studentName = '',
    heroSkills = [],
    starsInReason = 0,
    heroLevel = 0,
    reasonLabel = '',
    unit = null,
    titles = []
} = {}) {
    const stars = Math.max(0, Number(starsInReason) || 0);
    const skills = Array.isArray(heroSkills) ? heroSkills : [];

    if (!tree || !Array.isArray(tree.levels) || !tree.levels.length) {
        return {
            hasPath: false,
            heroClass: heroClass || null,
            studentName,
            aura: '#6366f1',
            auraRgb: hexToRgb('#6366f1'),
            tiers: []
        };
    }

    const thresholds = tree.levels.map((lvl) => Number(lvl.threshold) || 0);
    const maxLevel = thresholds.length;
    let level = 0;
    for (let i = 0; i < maxLevel; i++) {
        if (stars >= thresholds[i]) level = i + 1;
        else break;
    }
    // A level already won stays won, even if a corrected mark lowers the stars after it.
    level = Math.max(level, Math.min(maxLevel, Math.max(0, Math.floor(Number(heroLevel) || 0))));
    const isMax = level >= maxLevel;
    const titleAt = (lvl) => titles[lvl - 1] || heroClass || 'Hero';

    const tiers = tree.levels.map((lvl, idx) => {
        const threshold = thresholds[idx];
        const prev = idx > 0 ? thresholds[idx - 1] : 0;
        const unlocked = idx < level;
        const chosenId = skills[idx] || null;
        const previousDone = idx === 0 || !!skills[idx - 1];

        let state = 'sealed';
        if (unlocked && chosenId) state = 'awakened';
        else if (unlocked && previousDone) state = 'choosing';
        else if (unlocked) state = 'waiting';

        const branches = (lvl.branches || []).map((branch, bIdx) => {
            let bState = 'sealed';
            if (state === 'awakened') bState = branch.id === chosenId ? 'chosen' : 'forsaken';
            else if (state === 'choosing') bState = 'choosable';
            else if (state === 'waiting') bState = 'waiting';
            return {
                id: branch.id,
                name: branch.name,
                desc: branch.desc,
                gains: skillGains(branch, heroClass),
                side: bIdx % 2 === 0 ? 'left' : 'right',
                state: bState
            };
        });

        return {
            index: idx,
            level: idx + 1,
            title: titleAt(idx + 1),
            threshold,
            state,
            // How full the climb from the previous seal up to this one is (0..1).
            fill: unlocked ? 1 : (threshold > prev ? clamp01((stars - prev) / (threshold - prev)) : 0),
            // Where this seal sits on the overall meter (0..100).
            meterPos: thresholds[maxLevel - 1] > 0 ? Math.round((threshold / thresholds[maxLevel - 1]) * 1000) / 10 : 0,
            branches
        };
    });

    const choosingTier = tiers.find((t) => t.state === 'choosing');
    const firstSealed = tiers.find((t) => t.state === 'sealed');
    const focusTier = choosingTier ? choosingTier.index : firstSealed ? firstSealed.index : maxLevel - 1;
    const nextThreshold = isMax ? null : thresholds[level];
    const lastThreshold = thresholds[maxLevel - 1] || 1;

    return {
        hasPath: true,
        heroClass,
        studentName,
        aura: tree.auraColor || '#6366f1',
        auraRgb: hexToRgb(tree.auraColor),
        reasonLabel,
        // What one step of the path is called: stars of the reason, or (Patron) boons given.
        unitOne: unit?.one || `${reasonLabel ? `${reasonLabel} ` : ''}star`,
        unitMany: unit?.many || `${reasonLabel ? `${reasonLabel} ` : ''}stars`,
        countsBoons: unit?.countsStars === false,
        stars,
        level,
        maxLevel,
        isMax,
        title: level > 0 ? titleAt(level) : 'Initiate',
        nextTitle: isMax ? null : titleAt(level + 1),
        nextThreshold,
        toNext: isMax ? 0 : Math.max(0, nextThreshold - stars),
        overallPct: Math.round(clamp01(stars / lastThreshold) * 1000) / 10,
        // Levels in bloom from the foot of the tree up to the first one without a skill.
        bloomLevels: tiers.findIndex((t) => t.state !== 'awakened') < 0 ? maxLevel : tiers.findIndex((t) => t.state !== 'awakened'),
        awakenedCount: tiers.filter((t) => t.state === 'awakened').length,
        hasChoice: !!choosingTier,
        focusTier,
        tiers
    };
}

/**
 * What a skill gives, in a few words for its label on the tree: [{ what: 'gold' | 'star', amount, who }].
 * The whole sentence is the skill's own description.
 */
export function skillGains(branch, heroClass = '') {
    const patron = heroClass === 'Patron';
    const WHO = {
        self_gold_on_reason: ['gold', 'you'],
        classmate_gold_on_reason: ['gold', patron ? 'your friend' : 'classmates'],
        guildmate_gold_on_reason: ['gold', 'your guild'],
        random_classmate_gold: ['gold', 'one classmate'],
        first_of_month_guild_bonus: ['gold', 'guild, monthly'],
        star_bonus_on_reason: ['star', patron ? 'your friend' : 'you']
    };
    return [branch?.effect, branch?.secondaryEffect]
        .filter((e) => e && WHO[e.type])
        .map((e) => ({ what: WHO[e.type][0], amount: Number(e.amount) || 0, who: WHO[e.type][1] }));
}

/** Rounds star counts for display: 12 → "12", 12.5 → "12.5". */
export function formatPathStars(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    return String(Math.round(n * 10) / 10);
}
