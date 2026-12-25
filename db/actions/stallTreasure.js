// db/actions/stallTreasure.js — a free treasure from the Mystic Market stall, taken out of its
// stock exactly like a purchase for 0 Gold. Used by the Quiz Champion and the Realm Raid Hero.
import { db, doc, getDocs, collection, runTransaction, where, query } from '../../firebase.js';
import * as state from '../../state.js';
import { isCompleteShopItem, isCurrentStallItem, shopItemInStock, shopItemShelf, shopItemStock, visibleStallItems } from '../../utils/shopRestock.js';
import { shopMonthKey, getActiveFestival } from '../../utils/shopCalendar.js';
import { getLiveYearGold, getLiveYearGoldContextFromState } from '../../utils/yearGold.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { charmSetPayout, stallInventoryEntry } from '../../features/treasureCharmsCore.mjs';


/**
 * The league's current Mystic Market stall (this month's treasures and any festival stall).
 * `festivalId` (for example `christmas-2026`) also brings in that festival's stall when it is no
 * longer the active one, so a prize can still come from the festival it belongs to.
 */
export async function loadLeagueStall(league, { festivalId = '' } = {}) {
    const teacherId = state.get('currentUserId');
    const activeFestival = getActiveFestival()?.festivalId || '';
    const scope = { league, monthKey: shopMonthKey(), festivalId: activeFestival };
    const byId = new Map();
    // The league's stall is shared by every class in it: read every teacher's rows, then keep
    // the shared stall (or, before it is shared, this teacher's own).
    const read = async (field, value) => {
        const snap = await getDocs(query(
            collection(db, `${PUBLIC_DATA_PATH}/shop_items`),
            where('league', '==', league),
            where(field, '==', value)
        ));
        visibleStallItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })), teacherId)
            .forEach((item) => byId.set(item.id, item));
    };
    try {
        await read('monthKey', scope.monthKey);
    } catch (error) {
        console.warn('Stall treasure: could not read the stall, using the loaded one.', error);
    }
    if (festivalId && festivalId !== activeFestival) {
        await read('festivalId', festivalId).catch((error) => console.warn('Stall treasure: could not read the festival stall.', error));
    }
    // Festival stalls can belong to the month before; the live listener already holds them.
    for (const item of state.get('currentShopItems') || []) {
        if (item?.id && !byId.has(item.id) && isCurrentStallItem(item, scope)) byId.set(item.id, item);
    }
    const wanted = (item) => isCurrentStallItem(item, scope)
        || (festivalId && shopItemShelf(item) === 'festival' && String(item?.festivalId || '') === festivalId && item?.league === league);
    return [...byId.values()].filter((item) => wanted(item) && isCompleteShopItem(item) && !item.incoming && shopItemInStock(item));
}

/**
 * Gives the first candidate still in stock to the student: the stall loses one copy (the last
 * copy stays on record as sold out). A treasure the child already owns is skipped. Falls back to `fallbackGold` when every candidate is gone.
 * Returns { studentId, kind: 'treasure', item, league } or { studentId, kind: 'gold', gold, league }.
 */
export async function grantStallTreasure(studentId, candidates = [], { league = '', source = 'prize', fallbackGold = 10 } = {}) {
    const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId);
    for (const candidate of candidates) {
        try {
            const granted = await runTransaction(db, async (transaction) => {
                const itemRef = doc(db, `${PUBLIC_DATA_PATH}/shop_items`, candidate.id);
                const itemSnap = await transaction.get(itemRef);
                const scoreSnap = await transaction.get(scoreRef);
                if (!itemSnap.exists() || !scoreSnap.exists()) return null;
                const item = { id: itemSnap.id, ...itemSnap.data() };
                const remaining = shopItemStock(item) - 1;
                if (remaining < 0) return null;
                const inventory = Array.isArray(scoreSnap.data().inventory) ? scoreSnap.data().inventory : [];
                if (inventory.some((entry) => entry?.id === item.id)) return null;
                transaction.update(itemRef, remaining === 0
                    ? { stock: 0, soldOutAt: new Date().toISOString() }
                    : { stock: remaining });
                const classId = (state.get('allStudents') || []).find((s) => s.id === studentId)?.classId || '';
                const nextInventory = [...inventory, stallInventoryEntry(item, { classId, source })];
                // A won treasure can fill a charm set too, and is paid on the spot.
                const sets = charmSetPayout(inventory, nextInventory, scoreSnap.data());
                const update = { inventory: nextInventory, charmSetsPaid: sets.paid };
                if (sets.gold > 0) {
                    update.gold = getLiveYearGold(scoreSnap.data(), getLiveYearGoldContextFromState(state)) + sets.gold;
                }
                transaction.update(scoreRef, update);
                return { item, remaining, setGold: sets.gold };
            });
            if (!granted) continue;
            const { item, remaining, setGold } = granted;
            const shopItems = state.get('currentShopItems') || [];
            state.setCurrentShopItems(shopItems.map((entry) => (entry.id === item.id
                ? { ...entry, stock: remaining, ...(remaining === 0 ? { soldOutAt: new Date().toISOString() } : {}) }
                : entry)));
            return {
                studentId,
                kind: 'treasure',
                item: { id: item.id, name: item.name, image: item.image || null, icon: item.icon || null, description: item.description || '', price: Number(item.price) || 0 },
                setGold,
                league
            };
        } catch (error) {
            console.warn('Stall treasure: this treasure could not be given, trying another.', error);
        }
    }

    await runTransaction(db, async (transaction) => {
        const scoreSnap = await transaction.get(scoreRef);
        if (!scoreSnap.exists()) return;
        const current = getLiveYearGold(scoreSnap.data(), getLiveYearGoldContextFromState(state));
        transaction.update(scoreRef, { gold: current + fallbackGold });
    });
    return { studentId, kind: 'gold', gold: fallbackGold, league };
}
