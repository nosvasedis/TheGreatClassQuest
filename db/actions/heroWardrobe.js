// db/actions/heroWardrobe.js: buying clothes and accessories for a Living Hero in the Mystic Market (Elite).
// One transaction takes the Gold from the score and writes the things on the student (`heroWardrobe`), so neither can
// happen without the other. Bought things are kept for good, also after the school year closes. Loaded on the first purchase.
import { arrayUnion, db, doc, runTransaction } from '../../firebase.js';
import * as state from '../../state.js';
import { playSound } from '../../audio.js';
import { quoteFor, collectionsFor, wardrobeOf } from '../../functions/livingHero/boutique.mjs';
import { showShopPurchasePopup } from '../../ui/core/marketParcel.js';
import { warePicture } from '../../ui/core/heroWardrobeView.mjs';
import { readyWardrobe } from '../../ui/core/heroWardrobeStall.js';
import { showToast } from '../../ui/effects.js';
import { getLocalIsoDateString, getSeasonalShopPriceMeta } from '../../utils.js';
import { isGameplaySeasonLiveFromAppState } from '../../utils/schoolYear.js';
import { getActiveFestival, shopMonthKey } from '../../utils/shopCalendar.js';
import { canUseFeature } from '../../utils/subscription.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { getLiveYearGold, getLiveYearGoldContextFromState } from '../../utils/yearGold.js';
import { getYearScopedHeroOfDayWinsFromAppState } from '../../utils/yearLegend.js';
import { animateShopGoldChange, emitShopPurchaseEvent } from './economy.js';

const refresh = (studentId) => import('../../ui/core/index.js').then((m) => m.updateShopStudentDisplay(studentId, { quiet: true }));
const buying = new Set();

/** id: one thing ('hat:toadstool') or all of a collection the child does not have yet ('set:october'). */
export async function buyHeroWare(studentId, id) {
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!student) { showToast('Please select a student first.', 'error'); return false; }
    if (!isGameplaySeasonLiveFromAppState(state)) { showToast('The market stays sealed until the school year opens.', 'error'); return false; }
    if (!canUseFeature('eliteAI')) { showToast('Living Heroes are part of the Elite plan.', 'info'); return false; }
    const key = `${studentId}|${id}`; if (buying.has(key)) return false; buying.add(key);
    try {
        const about = quoteFor(id); const onShow = collectionsFor(Number(shopMonthKey().slice(5, 7)), getActiveFestival()?.id || '');
        if (!about || !onShow.includes(about.collection)) throw new Error('This is not in the Market any more.');
        const isHero = state.get('reigningHero')?.id === studentId; const month = getLocalIsoDateString().substring(0, 7);
        const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId); const studentRef = doc(db, `${PUBLIC_DATA_PATH}/students`, studentId);
        const sale = await runTransaction(db, async (transaction) => {
            const [scoreDoc, studentDoc] = [await transaction.get(scoreRef), await transaction.get(studentRef)];
            if (!scoreDoc.exists() || !studentDoc.exists()) throw new Error('That student could not be found.');
            const score = scoreDoc.data(); const owned = wardrobeOf(studentDoc.data()); const gold = getLiveYearGold(score, getLiveYearGoldContextFromState(state));
            const heroOfDayWins = getYearScopedHeroOfDayWinsFromAppState({ ...score, id: studentId }, state);
            const voucher = score.aurumVoucherMonth === month ? Number(score.aurumVoucherPercent) || 0 : 0;
            const quote = quoteFor(id, owned, { off: (n) => getSeasonalShopPriceMeta(n, { isReigningHero: isHero, heroOfDayWins }).finalPrice, voucher });
            if (!quote.wares.length) throw new Error('It is already in the wardrobe.');
            if (gold < quote.price) throw new Error(`Not enough Gold! Need ${quote.price} Gold.`);
            const ids = quote.wares.map((w) => w.id); const paid = { gold: gold - quote.price, ...(voucher ? { aurumVoucherPercent: 0, aurumVoucherMonth: null } : {}) };
            transaction.update(scoreRef, paid); transaction.update(studentRef, { heroWardrobe: arrayUnion(...ids) });
            return { quote, ids, paid, voucher, wardrobe: [...new Set([...owned, ...ids])] };
        });
        const { quote, ids, paid } = sale;
        state.setAllStudentScores((state.get('allStudentScores') || []).map((s) => (s.id === studentId ? { ...s, ...paid } : s)));
        state.setAllStudents((state.get('allStudents') || []).map((s) => (s.id === studentId ? { ...s, heroWardrobe: sale.wardrobe } : s)));
        playSound('cash'); animateShopGoldChange(paid.gold);
        emitShopPurchaseEvent('gcq:shop-purchase', { studentId, studentName: student.name, itemId: id, itemName: quote.name, price: quote.price, soldOut: false });
        window.dispatchEvent(new CustomEvent('gcq:wardrobe-bought', { detail: { studentId, ids } }));
        const sheets = await readyWardrobe().catch(() => ({})); const many = quote.wares.slice(0, 5);
        const shown = showShopPurchasePopup({
            itemName: quote.name, itemDescription: `${quote.wares.length > 1 ? `All ${quote.wares.length} things hang` : 'It hangs'} in the wardrobe now, for good. Close this and press Wear it now.`,
            itemVisualHtml: `<div class="hwb-parcel${many.length > 1 ? ' hwb-parcel--many' : ''}">${many.map((w) => warePicture(w, sheets)).join('')}</div>`, finalPrice: quote.price, basePrice: quote.base, newGoldBalance: paid.gold, studentName: student.name, kind: 'wardrobe',
            discountNote: sale.voucher ? 'Aurum Satchel' : quote.price < quote.base ? (isHero ? 'Hero of the Day' : quote.set ? 'Whole set' : 'Legend discount') : '', cta: 'Into the wardrobe!'
        });
        if (!shown) showToast(`${quote.name} is in the wardrobe.`, 'success');
        void refresh(studentId); return true;
    } catch (error) {
        const message = error?.code ? 'The purchase did not go through. No Gold was taken.' : error?.message || 'The purchase did not go through.'; if (error?.code) console.error('Hero wardrobe purchase failed:', error);
        showToast(message, 'error'); emitShopPurchaseEvent('gcq:shop-purchase-failed', { itemId: id, message }); void refresh(studentId); return false;
    } finally { buying.delete(key); }
}
