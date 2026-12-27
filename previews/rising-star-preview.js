// Dev-only preview of the Rising Star honours (no Firebase).
// Open /rising-star-preview.html under `npm run dev`; ?night=1 for moonlit clouds.
import '../styles/award_stars.css';
import '../styles/hero_board.css';
import '../styles/hero_ranks.css';
import '../styles/hero_stats.css';
import '../styles/boons.css';
import { buildAwardCloudCardHtml } from '../features/awardCloudCard.mjs';
import { renderHeroTraitsHtml } from '../ui/tabs/heroStandings.js';

const params = new URLSearchParams(location.search);
if (params.get('night') === '1') document.getElementById('app-screen').classList.add('header-night');

const heroes = [
    { id: 'maria', name: 'Maria Papadopoulou', honours: { risingStar: true, risingStarMonth: 'November' } },
    { id: 'nikos', name: 'Nikos Georgiou', honours: { prodigy: true, prodigyMonth: 'November' } },
    { id: 'eleni', name: 'Eleni Dimitriou', honours: { risingStar: true, risingStarMonth: 'November', heroOfDay: true, heroBonusReady: true } },
    { id: 'kostas', name: 'Kostas Ioannou', honours: {}, levelUp: true }
];
document.getElementById('pv-grid').innerHTML = heroes.map((h, i) => `<div class="award-card-mount">${buildAwardCloudCardHtml({
    id: h.id, name: h.name, firstName: h.name.split(' ')[0], avatar: null, guild: null,
    heroClass: { cls: 'Guardian', title: 'Scout', level: 1, maxLevel: 5, aura: '#16a34a' }, levelUp: Boolean(h.levelUp || i === 0),
    gold: 20 + i * 7, today: 0, month: 10 + i * 4, total: 60 + i * 9, todayReason: null,
    locked: false, isAbsent: false, attendanceMode: 'none', boon: { eligible: true },
    honours: h.honours, cloud: ['a', 'b', 'c', 'd'][i], floatDelay: i * 900, riseDelay: 0
}).replace(' tab-mount-rise', '')}</div>`).join('');
document.querySelectorAll('.aw-card').forEach((c) => c.classList.add('is-afloat'));

document.getElementById('pv-chips').innerHTML = `<div class="hcs-list">${renderHeroTraitsHtml({ prodigy: true, weekStars: 4 })} ${renderHeroTraitsHtml({ risingStar: 'November', weekStars: 3, streak: 2 })}</div>
  <span class="tb-honour"><i class="fas fa-crown"></i>Prodigy</span>
  <span class="tb-honour tb-honour--rising"><i class="fas fa-meteor"></i>Rising Star</span>`;
document.getElementById('pv-tags').innerHTML = `<div class="hx-tags">
  <span class="hx-tag hx-tag--gold"><span class="hx-tag__coin">👑</span><span class="hx-tag__text"><small>Honour</small>Latest Hero of the Day</span></span>
  <span class="hx-tag hx-tag--rising"><span class="hx-tag__coin"><i class="fas fa-meteor"></i></span><span class="hx-tag__text"><small>November's</small>Rising Star</span></span>
  <span class="crm-badge crm-badge--rising">🌠</span></div>`;
