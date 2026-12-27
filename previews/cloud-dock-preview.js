// Dev-only preview of the bottom cloud dock, its press animations and the tab cloud, no sign-in.
// /cloud-dock-preview.html?night=1&phone=1&open=shop-tab
import { navHTML, NAV_TABS } from '../templates/app/nav.js';
import { chooseCloud } from '../ui/core/cloudDock.js';
import { playTabCloud, prepareTabCloud } from '../ui/tabCloud.js';
import { cloudSide } from '../ui/tabCloudCore.mjs';
import { setupQuestTips } from '../ui/questTips.js';

const params = new URLSearchParams(location.search);
const phone = params.get('phone') === '1';
const screen = document.getElementById('app-screen');
const heading = screen.querySelector('.pv-tab');
document.body.classList.toggle('night-mode', params.get('night') === '1');
screen.insertAdjacentHTML('beforeend', navHTML);

const order = NAV_TABS.map((t) => t.tab);
let open = params.get('open') || 'about-tab';
function mark(tabId) {
    open = tabId;
    heading.textContent = NAV_TABS.find((t) => t.tab === tabId)?.label || 'Settings';
    document.querySelectorAll('.nav-button[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
}

if (phone) {
    await import('../mobile/styles/mobile.css');
    const { injectMobileShells } = await import('../mobile/templates.js');
    document.body.classList.add('gcq-mobile');
    injectMobileShells();
    const { wireDock } = await import('../mobile/dock.js');
    wireDock(document.getElementById('m-teacher-dock'));
}

/** What a press does in the app (ui/core/listeners.js, ui/tabs/navigation.js#showTab). */
function go(tabId, button) {
    const side = cloudSide(order.indexOf(tabId) - order.indexOf(open));
    if (button?.closest('#bottom-nav-bar')) chooseCloud(button);
    if (!phone) mark(tabId);
    return playTabCloud({ tabId, side, arrive: () => mark(tabId) });
}
document.addEventListener('click', (e) => {
    const button = e.target.closest('.nav-button[data-tab]');
    if (button) go(button.dataset.tab, button);
});
document.addEventListener('keydown', (e) => { if (e.key === 's') go('options-tab'); });

setupQuestTips();
mark(open);
prepareTabCloud();
window.__pv = { go, mark, NAV_TABS };
