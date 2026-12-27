// Dev only: the four power icons at every size, on their gems, and their scenes. Press a button to play one.
import { POWER_KEYS, powerIconHtml } from '../ui/powerIcons.mjs';
import { buildAwardVirtuesHtml } from '../features/awardCloudCard.mjs';

const at = (px) => POWER_KEYS.map((k) => `<span style="font-size:${px / 1.4}px">${powerIconHtml(k)}</span>`).join('');
document.getElementById('pv').innerHTML = `
    <div class="row big">${POWER_KEYS.map((k) => `<span data-play>${powerIconHtml(k)}</span>`).join('')}</div>
    <div class="row">${[14, 18, 24, 32, 48, 72].map(at).join('')}</div>
    <div class="row" style="background:#1e1b4b">${[14, 18, 24, 32, 48, 72].map(at).join('')}</div>
    <div class="aw-card" style="width:380px;display:block;position:static;opacity:1">${buildAwardVirtuesHtml({})}</div>
    <div class="row" style="position:relative;height:110px;width:900px;gap:0">${POWER_KEYS.map((k) => `<div style="position:relative;flex:1;height:100px"><div class="aw-seal aw-seal--${k}"><span class="aw-seal__gem">${powerIconHtml(k)}</span></div></div>`).join('')}</div>`;
const play = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
document.addEventListener('click', (e) => {
    const big = e.target.closest('[data-play]');
    if (big) play(big, 'is-power-live');
    const gem = e.target.closest('.aw-virtue');
    if (gem) { document.querySelectorAll('.aw-virtue.active').forEach((b) => b.classList.remove('active')); play(gem, 'active'); }
});
