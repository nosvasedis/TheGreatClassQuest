// features/treasureCharmsCore.mjs — charm sets (extra Gold for collecting treasures), and the
// fair-share rules that keep one class from emptying a league's stall. Pure: no DOM, no state.
//
// - The whole charm rule: fill a set of one rarity, get its Gold (CHARM_SETS). Treasures bought
//   and won both count, every full set pays once, and the treasures stay in the Satchel.
// - Stalls share copies fairly: one copy of a treasure per child, a rarity limit per child,
//   and a share of each rarity per class (by class size) until the stall's last days.
//
// Older data: treasures may still carry `charm`, `charmUsedAt` and `charmSet` (class perks, gone),
// and scores `hoardRankPaid` (Collector's Hoard, gone). Only hoardRankPaid is still read, once,
// so nobody is paid twice for the same treasures.

const text = (value) => String(value ?? '').trim();

export const TREASURE_TIERS = ['common', 'rare', 'legendary'];
const TIER_LABELS = { common: 'Common', rare: 'Rare', legendary: 'Legendary' };

export function treasureTierLabel(tier) {
    return TIER_LABELS[tier] || TIER_LABELS.common;
}

/** Tier of a price, the same bands as the stall (80+ legendary, 35+ rare). */
export function tierForPrice(price) {
    const gold = Number(price);
    if (gold >= 80) return 'legendary';
    if (gold >= 35) return 'rare';
    return 'common';
}

export function normalizeTier(tier) {
    return TREASURE_TIERS.includes(tier) ? tier : 'common';
}

/** Rarity of a treasure, also for old Satchel entries without a tier. */
export function treasureTier(item) {
    return normalizeTier(item?.tier || (item?.price !== undefined ? tierForPrice(item.price) : 'common'));
}

/** True for Mystic Market treasures (seasonal, festival, or a stall prize). Relics and keepsakes are not. */
export function isStallTreasure(item) {
    if (!item || !text(item.name)) return false;
    const id = text(item.id);
    if (id.startsWith('leg_')) return false;
    if (item.source === 'ember_oath' || item.source === 'ember_path') return false;
    if (item.kind === 'familiar') return false;
    return Boolean(id);
}

// ─── Charm sets: fill a set of one rarity, get its Gold ───────────────────────

/** Treasures in one set of each rarity, and the Gold a full set pays. */
export const CHARM_SETS = {
    common: { need: 3, gold: 3 },
    rare: { need: 2, gold: 6 },
    legendary: { need: 2, gold: 12 }
};

/**
 * The hero's sets, rarity by rarity: treasures owned, sets filled so far, how far the next
 * set is, and the Gold all the filled sets are worth.
 */
export function buildCharmSets(inventory = []) {
    const list = (Array.isArray(inventory) ? inventory : []).filter(isStallTreasure);
    const tiers = {};
    TREASURE_TIERS.forEach((tier) => {
        const { need, gold } = CHARM_SETS[tier];
        const owned = list.filter((item) => treasureTier(item) === tier).length;
        const inSet = owned % need;
        tiers[tier] = { tier, need, gold, owned, filled: Math.floor(owned / need), inSet, toNext: need - inSet };
    });
    return {
        tiers,
        filled: TREASURE_TIERS.reduce((sum, tier) => sum + tiers[tier].filled, 0),
        gold: TREASURE_TIERS.reduce((sum, tier) => sum + tiers[tier].filled * tiers[tier].gold, 0)
    };
}

/** The rule of one rarity in a few words: "3 Common treasures = +3 Gold". */
export function charmSetRule(tier) {
    const key = normalizeTier(tier);
    return `${CHARM_SETS[key].need} ${treasureTierLabel(key)} treasures = +${CHARM_SETS[key].gold} Gold`;
}

/** One line on how far a set is: "2 of 3 Common treasures, 1 more for +3 Gold". */
export function charmSetLine(set) {
    if (!set) return '';
    return `${set.inSet} of ${set.need} ${treasureTierLabel(set.tier)} treasures, ${set.toNext} more for +${set.gold} Gold`;
}

/** Gold the retired Collector's Hoard had paid by each rank (index = hoardRankPaid). */
const HOARD_GOLD_PAID = [0, 3, 8, 16, 28, 43, 63];

/**
 * Gold owed for sets filled since the last payout. `before` is the Satchel as it was, `after`
 * with the new treasure in it. `score.charmSetsPaid` holds the sets already paid per rarity.
 * The first payout after the Hoard settles the older sets: their Gold, less what the Hoard
 * already paid (never below zero). From then on every full set pays its Gold once.
 * Returns { gold, paid, tiers }: the Gold to add, the new charmSetsPaid, the rarities just filled.
 */
export function charmSetPayout(before = [], after = [], score = {}) {
    const now = buildCharmSets(after);
    const then = buildCharmSets(before);
    const known = score?.charmSetsPaid && typeof score.charmSetsPaid === 'object' ? score.charmSetsPaid : null;
    const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
    let gold = 0;
    if (!known) {
        const rank = Math.min(HOARD_GOLD_PAID.length - 1, count(score?.hoardRankPaid));
        gold += Math.max(0, then.gold - HOARD_GOLD_PAID[rank]);
    }
    const paid = {};
    const tiers = [];
    TREASURE_TIERS.forEach((tier) => {
        const settled = known ? count(known[tier]) : then.tiers[tier].filled;
        const fresh = Math.max(0, now.tiers[tier].filled - settled);
        gold += fresh * CHARM_SETS[tier].gold;
        paid[tier] = settled + fresh;
        if (now.tiers[tier].filled > then.tiers[tier].filled) tiers.push(tier);
    });
    return { gold, paid, tiers };
}

// ─── Smart stock and fair shares ─────────────────────────────────────────────

/** How many children in the league each rarity is stocked for, per shelf. */
export const SMART_STOCK_RULES = {
    seasonal: {
        common: { share: 0.6, kinds: 5, min: 2, max: 6 },
        rare: { share: 0.3, kinds: 5, min: 1, max: 3 },
        legendary: { share: 0.12, kinds: 5, min: 1, max: 2 }
    },
    festival: {
        common: { share: 0.35, kinds: 2, min: 2, max: 6 },
        rare: { share: 0.18, kinds: 2, min: 1, max: 3 },
        legendary: { share: 0.06, kinds: 1, min: 1, max: 2 }
    }
};

/** Most treasures of one rarity a child may take from one stall (one shelf, one month or festival). */
export const CHILD_TIER_LIMITS = {
    seasonal: { common: 5, rare: 2, legendary: 1 },
    festival: { common: 2, rare: 1, legendary: 1 }
};

/**
 * Copies of one treasure for a league with `children` heroes. Most children never buy a
 * legendary, so rare and legendary copies stay scarce; commons are stocked for about half.
 * Returns null when the league size is unknown (the stall keeps the copies it has).
 */
export function smartStockMax({ tier, shelf = 'seasonal', children = 0 } = {}) {
    const count = Math.floor(Number(children) || 0);
    if (count <= 0) return null;
    const rules = SMART_STOCK_RULES[shelf === 'festival' ? 'festival' : 'seasonal'][normalizeTier(tier)];
    const copies = Math.round((count * rules.share) / rules.kinds);
    return Math.min(rules.max, Math.max(rules.min, copies));
}

/** The children in `league` across the given classes (archived classes left out). */
export function leagueRoster(classes = [], students = [], league = '') {
    const inLeague = (classes || []).filter((cls) => cls
        && text(cls.questLevel) === text(league)
        && text(cls.status).toLowerCase() !== 'archived');
    const ids = new Set(inLeague.map((cls) => cls.id));
    const sizes = {};
    (students || []).forEach((student) => {
        if (student && ids.has(student.classId)) sizes[student.classId] = (sizes[student.classId] || 0) + 1;
    });
    const children = Object.values(sizes).reduce((sum, n) => sum + n, 0);
    return { classIds: [...ids], sizes, children, classCount: inLeague.length };
}

/**
 * New copy count after a resize. Before a treasure's first sale it takes the league's size.
 * Once it has sold, a resize can add copies but never takes away copies already on the shelf,
 * so a stall that is selling never loses a treasure because the league count changed.
 * `sold` is how many heroes own it; without it, the stall's own count is used.
 */
export function resizedStock({ stock, stockMax, target, sold = null }) {
    const max = Math.max(0, Math.floor(Number(stockMax) || 0));
    const left = Math.max(0, Math.floor(Number(stock) || 0));
    const gone = Number.isFinite(Number(sold)) && sold !== null ? Math.max(0, Math.floor(Number(sold))) : Math.max(0, max - left);
    const next = gone > 0 ? Math.max(left, target - gone) : target;
    return { stock: next, stockMax: gone + next, sold: gone };
}

/** The stall an item or an owned treasure belongs to: one shelf of one league for one month or festival. */
export function stallKeyOf(item = {}) {
    const shelf = item.shelf === 'festival' ? 'festival' : 'seasonal';
    const league = text(item.league);
    const period = shelf === 'festival' ? text(item.festivalId) : text(item.monthKey);
    if (!league || !period) return '';
    return `${shelf}|${league}|${period}`;
}

/**
 * The last days of a stall, when any copies still left open to every class.
 * Seasonal: the last 7 days of the month. Festival: the last 3 days of the celebration.
 */
export function stallIsOpenToAll({ shelf = 'seasonal', today = '', festivalEnd = '' } = {}) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(today));
    if (!match) return false;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (shelf === 'festival') {
        const end = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(festivalEnd));
        if (!end) return false;
        const endMs = Date.UTC(Number(end[1]), Number(end[2]) - 1, Number(end[3]));
        const todayMs = Date.UTC(year, month - 1, day);
        return (endMs - todayMs) / 86400000 <= 2;
    }
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return day > daysInMonth - 7;
}

/**
 * Copies of one rarity a class may take from a stall: its part of the copies by class size,
 * rounded up so every class can always buy at least one.
 */
export function classTierShare({ tierCopies = 0, classSize = 0, children = 0, classCount = 1 } = {}) {
    const total = Math.max(0, Math.floor(Number(tierCopies) || 0));
    if (classCount <= 1 || children <= 0) return total;
    return Math.min(total, Math.max(1, Math.ceil((total * Math.max(0, classSize)) / children)));
}

/** What an owned treasure looked like on its stall, borrowing tier and stall from the live item when an old entry lacks them. */
export function ownedStallFacts(entry = {}, stallItemsById = new Map()) {
    const live = stallItemsById.get(text(entry.id)) || null;
    const tier = entry.tier || live?.tier || (live ? tierForPrice(live.price) : '');
    const source = entry.league ? entry : (live || entry);
    return { tier: tier ? normalizeTier(tier) : '', stallKey: stallKeyOf(source) };
}

/**
 * Whether `classId`'s child may buy `item` now. Inventories are { studentId, classId, inventory }.
 * Returns { ok, reason, label, classLeft, childLeft }.
 */
export function stallBuyCheck({
    item,
    studentId,
    classId,
    roster,
    inventories = [],
    stallItems = [],
    today = '',
    festivalEnd = ''
} = {}) {
    const shelf = item?.shelf === 'festival' ? 'festival' : 'seasonal';
    const tier = normalizeTier(item?.tier || tierForPrice(item?.price));
    const key = stallKeyOf(item);
    const byId = new Map((stallItems || []).filter((row) => row?.id).map((row) => [row.id, row]));
    const facts = (entry) => ownedStallFacts(entry, byId);
    const mine = inventories.find((row) => row.studentId === studentId)?.inventory || [];

    if (mine.some((entry) => entry && text(entry.id) === text(item?.id))) {
        return { ok: false, reason: 'Already in the satchel. One of each treasure per hero.', label: 'Owned' };
    }
    const childLimit = CHILD_TIER_LIMITS[shelf][tier];
    const childTaken = key ? mine.filter((entry) => {
        const f = facts(entry);
        return f.stallKey === key && f.tier === tier;
    }).length : 0;
    if (childTaken >= childLimit) {
        const word = treasureTierLabel(tier).toLowerCase();
        return {
            ok: false,
            reason: `${childLimit} ${word} treasure${childLimit === 1 ? '' : 's'} per hero from this stall. Leave some for the others!`,
            label: `${treasureTierLabel(tier)} limit`
        };
    }

    const result = { ok: true, reason: '', label: '', childLeft: childLimit - childTaken, classLeft: null };
    if (!roster || roster.classCount <= 1 || !key) return result;
    if (stallIsOpenToAll({ shelf, today, festivalEnd })) return result;

    const tierCopies = (stallItems || [])
        .filter((row) => stallKeyOf(row) === key && normalizeTier(row.tier || tierForPrice(row.price)) === tier && !row.incoming)
        .reduce((sum, row) => sum + Math.max(0, Math.floor(Number(row.stockMax) || 0)), 0);
    if (tierCopies <= 0) return result;
    const share = classTierShare({
        tierCopies,
        classSize: roster.sizes?.[classId] || 0,
        children: roster.children,
        classCount: roster.classCount
    });
    const classTaken = inventories
        .filter((row) => row.classId === classId)
        .reduce((sum, row) => sum + (row.inventory || []).filter((entry) => {
            const f = facts(entry);
            return f.stallKey === key && f.tier === tier;
        }).length, 0);
    result.classLeft = Math.max(0, share - classTaken);
    if (classTaken >= share) {
        const word = treasureTierLabel(tier).toLowerCase();
        return {
            ok: false,
            reason: `This class has taken its share of ${word} treasures for now. The other classes get their turn; anything left opens to all in the stall's last days.`,
            label: 'Class share taken',
            classLeft: 0,
            childLeft: result.childLeft
        };
    }
    return result;
}

/** The satchel entry for a treasure taken from a stall (bought or won). */
export function stallInventoryEntry(item = {}, { classId = '', source = '', acquiredAt = new Date().toISOString() } = {}) {
    const tier = normalizeTier(item.tier || tierForPrice(item.price));
    const shelf = item.shelf === 'festival' ? 'festival' : 'seasonal';
    const entry = {
        id: item.id,
        name: item.name,
        image: item.image || null,
        icon: item.icon || null,
        description: item.description || '',
        acquiredAt,
        tier,
        shelf,
        league: text(item.league),
        monthKey: text(item.monthKey)
    };
    if (shelf === 'festival' && item.festivalId) entry.festivalId = text(item.festivalId);
    if (item.collection) entry.collection = text(item.collection);
    if (Number.isFinite(Number(item.price))) entry.price = Math.round(Number(item.price));
    if (classId) entry.classId = classId;
    if (source) entry.source = source;
    return entry;
}
