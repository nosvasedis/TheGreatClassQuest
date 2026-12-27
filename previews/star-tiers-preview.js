// Dev only: Spark, Shine and Supernova at every size, on their buttons and on the seal. Press a big one to play it.
import { starTierHtml } from '../ui/starTiers.mjs';
import { buildAwardFinaleHtml } from '../features/awardCloudCard.mjs';

const TIERS = [1, 2, 3];
const at = (px) => TIERS.map((n) => `<span style="font-size:${px / 1.5}px">${starTierHtml(n)}</span>`).join('');
const seal = (n) => `<div style="position:relative;flex:1;height:120px">${buildAwardFinaleHtml({ id: 's', firstName: 'Maria', today: n, todayReason: 'focus', locked: true })}</div>`;
document.getElementById('pv').innerHTML = `
    <div class="row big">${TIERS.map((n) => `<span data-play>${starTierHtml(n)}</span>`).join('')}</div>
    <div class="row">${[16, 20, 28, 40, 56].map(at).join('')}</div>
    <div class="row" style="background:#1e1b4b">${[16, 20, 28, 40, 56].map(at).join('')}</div>
    <div class="row" id="pv-buttons" style="gap:40px">${['', ' visible'].map((v) => `<div class="aw-card" style="width:330px;display:block;position:relative;opacity:1">${buildAwardFinaleHtml({}).replace('aw-stars"', `aw-stars${v}"`)}</div>`).join('')}</div>
    <div class="row" style="gap:0;width:1100px">${[1, 2, 3, 4, 1.5].map(seal).join('')}</div>`;
document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-play]');
    if (!el) return;
    el.classList.remove('is-power-live');
    void el.offsetWidth;
    el.classList.add('is-power-live');
});
