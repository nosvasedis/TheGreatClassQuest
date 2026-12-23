// ui/modals/crystalPortal.js
// The Crystal Portal: the last stop of the realm window (./realmOverview.js), opened by tapping
// the Portal at the end of the Team Quest road or its medallion in the window's trail. This
// module brings its data: the league's runes, who is through, the year's record.
// Rules: features/crystalPortalCore.mjs; markup: ./crystalPortalView.mjs;
// styles: styles/crystal_portal.css.

import { quietly } from '../../utils/runtimeMetrics.js';
import '../../styles/quest_ranks.css';
import '../../styles/crystal_portal.css';
import * as state from '../../state.js';
import { db, query, collection, where, getDocs } from '../../firebase.js';
import { getSchoolYearStartMonthDate } from '../../utils/schoolYear.js';
import { monthKeysSince, realmMonthKey } from '../../features/realmMomentsCore.mjs';
import { buildPortalView } from '../../features/crystalPortalCore.mjs';
import { portalPiecesHtml, keepersHtml, settleLadder } from './crystalPortalView.mjs';
import { openRealmWindow } from './realmOverview.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';

const HISTORY_TTL_MS = 60 * 1000;

let historyCache = { yearKey: null, at: 0, rows: null };

async function loadQuestHistory() {
    const yearKey = state.getActiveSchoolYearKey();
    if (!yearKey) throw new Error('School year unavailable; quest history reads are blocked.');
    if (historyCache.yearKey === yearKey && historyCache.rows && Date.now() - historyCache.at < HISTORY_TTL_MS) {
        return historyCache.rows;
    }
    const snap = await getDocs(query(
        collection(db, `${PUBLIC_DATA_PATH}/quest_history`),
        where('schoolYearKey', '==', yearKey)
    ));
    const rows = snap.docs.map((d) => d.data());
    historyCache = { yearKey, at: Date.now(), rows };
    return rows;
}

function schoolYearMonthKeys() {
    const start = getSchoolYearStartMonthDate(state.getActiveSchoolYearStartDate(), state.getActiveSchoolYearKey());
    return monthKeysSince(start ? new Date(start) : null);
}

/** The Portal's plate, trail and list for the league (realmOverview.js puts them in its window). */
export function portalPieces({ league, parties, activeClassId }) {
    const monthKey = realmMonthKey(new Date());
    const history = historyCache.yearKey === state.getActiveSchoolYearKey() ? historyCache.rows : null;
    const view = buildPortalView({ parties, activeClassId, history: history || undefined, monthKey, monthKeys: schoolYearMonthKeys() });
    return portalPiecesHtml(view, { league, monthKey, activeClassId, parties });
}

/** The window has turned to the Portal: the year's record arrives a moment later, then `redraw` puts it in. */
export function portalShown(root, redraw) {
    requestAnimationFrame(() => settleLadder(root));
    loadQuestHistory().then(redraw).catch((error) => {
        console.warn('Crystal Portal: year record unavailable', error);
        const slot = root.querySelector('[data-portal-keepers]');
        if (slot) slot.innerHTML = keepersHtml({ keepers: null }, { failed: true });
    });
}

export function faceGuardian() {
    const classId = state.get('globalSelectedClassId');
    if (classId) import('../../features/portalGuardian.js').then(({ openPortalGuardian }) => openPortalGuardian(classId)).catch(quietly('ui/modals/crystalPortal.js'));
}

export const openCrystalPortalModal = () => openRealmWindow('portal');
