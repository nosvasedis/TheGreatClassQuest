// /features/ceremony.js's start-up half: the glowing "ceremony ready" hints on the nav buttons.
// Small and eager on purpose; the ceremony itself (features/ceremony.js) loads when it is opened.
import * as state from '../state.js';
import { resolvePendingCeremonyMonth } from './ceremonyDomain.js';
import { getCeremonyStarVerdict, ensureCeremonyStarVerdict } from './ceremonyStarCheck.js';

export function getCeremonyMonthBounds(monthKey) {
    const [year, month] = String(monthKey || '').split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    return { monthStart, monthEnd };
}

export function normalizeCreatedAt(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function existedByMonthEnd(record, monthKey) {
    const createdAt = normalizeCreatedAt(record?.createdAt);
    if (!createdAt) return true;
    return createdAt <= getCeremonyMonthBounds(monthKey).monthEnd;
}


// The Home button's "a ceremony awaits" beacon. Desktop cloud: gilded lining, slow sun rays behind
// the dome, a gold sheen, rising motes, a fanfare ring and a ribbon ("Ceremony awaits" / "Festival
// awaits") with a trophy or seedling seal; the cloud stays peeking while the dock sleeps. Phone dock:
// gold halo, seal badge and motes. Styles are lazy (styles/ceremony_beacon.css); the gold halo in
// nav.css shows meanwhile. Idempotent: an unchanged beacon is left alone so its loops never restart.
let beaconCss = null;
const loadBeaconCss = () => (beaconCss ||= import('../styles/ceremony_beacon.css').catch((err) => {
    beaconCss = null;
    console.warn('Ceremony beacon styles failed to load:', err);
}));

function beaconHtml(growth) {
    const icon = growth ? 'fa-seedling' : 'fa-trophy';
    const what = growth ? 'Festival' : 'Ceremony';
    const motes = '<i></i>'.repeat(6);
    return `<span class="cer-beacon" aria-hidden="true">
        <span class="cer-beacon__rays"></span>
        <span class="cer-beacon__ring"></span>
        <span class="cer-beacon__gild"></span>
        <span class="cer-beacon__motes">${motes}</span>
        <span class="cer-beacon__ribbon"><span class="cer-beacon__seal"><i class="fas ${icon}"></i></span><span class="cer-beacon__words"><b>${what}</b> awaits</span></span>
    </span>`;
}

function lightBeacon(btn, { monthKey, monthName, growth }) {
    const key = `${monthKey}:${growth ? 'g' : 'c'}`;
    if (btn.dataset.ceremonyBeacon === key && btn.querySelector(':scope > .cer-beacon')) return;
    dimBeacon(btn);
    loadBeaconCss();
    const what = growth ? 'Growth Festival' : 'Ceremony of the Month';
    btn.dataset.ceremonyBeacon = key;
    btn.classList.add('ceremony-star-ring');
    btn.classList.toggle('ceremony-star-ring--growth', !!growth);
    btn.insertAdjacentHTML('beforeend', beaconHtml(growth));
    if (btn.hasAttribute('data-gtip')) {
        btn.dataset.beaconGtip = btn.dataset.gtip;
        btn.dataset.beaconGtipIcon = btn.dataset.gtipIcon || '';
        btn.dataset.gtip = `The ${monthName} ${what} awaits! Open Home and tap its golden badge to begin.`;
        btn.dataset.gtipIcon = growth ? 'fa-seedling' : 'fa-trophy';
    }
    btn.dataset.beaconAria = btn.getAttribute('aria-label') ?? '';
    btn.setAttribute('aria-label', `Home. The ${monthName} ${what} awaits`);
}

function dimBeacon(btn) {
    btn.classList.remove('ceremony-star-ring', 'ceremony-star-ring--growth');
    btn.querySelectorAll(':scope > .cer-beacon').forEach((el) => el.remove());
    if (!btn.dataset.ceremonyBeacon) return;
    delete btn.dataset.ceremonyBeacon;
    if ('beaconGtip' in btn.dataset) {
        btn.dataset.gtip = btn.dataset.beaconGtip;
        if (btn.dataset.beaconGtipIcon) btn.dataset.gtipIcon = btn.dataset.beaconGtipIcon;
        delete btn.dataset.beaconGtip;
        delete btn.dataset.beaconGtipIcon;
    }
    if ('beaconAria' in btn.dataset) {
        if (btn.dataset.beaconAria) btn.setAttribute('aria-label', btn.dataset.beaconAria);
        else btn.removeAttribute('aria-label');
        delete btn.dataset.beaconAria;
    }
}

/** Which ceremony (if any) the selected class is waiting for: { monthKey, monthName, growth } or null. */
function awaitedCeremony() {
    const currentClassId = state.get('globalSelectedClassId');
    if (!currentClassId) return null;

    const classData = state.get('allSchoolClasses').find(c => c.id === currentClassId);
    if (!classData) return null;

    const pending = resolvePendingCeremonyMonth(new Date());
    if (!pending) return null;

    const history = classData.ceremonyHistory || {};
    const isComplete = history[pending.monthKey] && history[pending.monthKey].complete;

    if (isComplete || !existedByMonthEnd(classData, pending.monthKey)) return null;
    // No stars that month (undone test stars included) means no ceremony to call for.
    const verdict = getCeremonyStarVerdict(currentClassId, pending.monthKey);
    if (verdict === undefined) {
        ensureCeremonyStarVerdict(currentClassId, pending.monthKey).then((hasStars) => {
            if (hasStars && state.get('globalSelectedClassId') === currentClassId) updateCeremonyStatus();
        });
        return null;
    }
    if (verdict !== true) return null;
    // Same rule as the Home ceremony badge (features/home.js ceremonyPillHtml).
    return { ...pending, growth: classData.questLevel === 'Pre-Junior' };
}

export function updateCeremonyStatus() {
    document.querySelectorAll('.nav-button.ceremony-ready-pulse').forEach((b) => b.classList.remove('ceremony-ready-pulse'));
    const homeBtns = document.querySelectorAll('.nav-button[data-tab="about-tab"]');
    if (!homeBtns.length) return;

    const awaited = awaitedCeremony();
    homeBtns.forEach((btn) => (awaited ? lightBeacon(btn, awaited) : dimBeacon(btn)));
}
