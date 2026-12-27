// Dev-only: the travelling Team Quest map inside the app's real page (header, hanging board, dock), with a made-up league.
// No Firebase. /quest-travel-preview.html?light=morning|noon|golden|twilight|night &weather=clear|rain|snow|storm|…
//   &mine=owls &over=owls:121 &leader=80 &league=Junior B &classes=1 &many=1 &heroes=0 (tools/questLeagueSample.js)
//   &ahead=1 (Home has prepared it, as in the app) &race=0 (already seen) &race=gain (since the last look) &peek=1 &start=general &month=12
const { WEATHER, clockFor, league } = await import('../tools/questLeagueSample.js');
await import('./tab-headers-preview.js');
const { IDLE_MAP_NOTE } = await import('../features/questArt/mapIcons.mjs');
const { getActiveLivingQuestMap, initializeLivingQuestMap, renderLeagueMapInto, renderSealedLeagueMapInto, rollUpLivingQuestMap } = await import('../features/worldMap.js');
const { rememberSeen } = await import('../features/questWorld/raceMemory.mjs');
const { applySkyReading, getSkyScene } = await import('../features/skyWeatherStage.js');

const q = new URLSearchParams(location.search);
const mine = q.get('mine') ?? 'books'; const name = q.get('league') || 'Junior B'; const viewer = { id: mine, lesson: true };
const sky = { time: q.get('light') || '', weather: q.get('weather') || 'partly' };
document.getElementById('class-leaderboard-list').innerHTML = '<div class="tq-board tq-board--map" data-tq-board data-mode="map"><div class="tq-board__race teacher-quest-map-view" data-tq-map-slot></div></div>';
const slot = document.querySelector('[data-tq-map-slot]');

function applySky() {
    const clock = clockFor(sky.time); applySkyReading(WEATHER[sky.weather] || WEATHER.partly, clock || { now: Date.now() });
    const world = slot.querySelector('[data-quest-world]'); if (world?.__questScene) world.__questScene.setSky(getSkyScene(), clock); else setTimeout(applySky, 60);
}
function draw({ replay = false, leader = Number(q.get('leader') || 80) } = {}) {
    renderLeagueMapInto(slot, league(leader), { activeClassId: mine });
    initializeLivingQuestMap(slot, { leagueKey: name, replay, peeking: q.has('peek'), viewer });
    applySky();
}
const seen = (leader) => rememberSeen(viewer, name, league(leader).map((c) => ({ key: String(c.id), stars: c.currentMonthlyStars, up: Boolean(c.portal?.completed), reach: c.portal?.completed ? Math.min(200, Math.max(107, c.progress)) : Math.min(100, c.progress), rank: 1 })));
if (q.has('ahead')) await (await import('../features/questWorld/travel/travelAhead.js')).prepareTravel().then(async () => { const clock = clockFor(sky.time); applySkyReading(WEATHER[sky.weather] || WEATHER.partly, clock || { now: Date.now() }); await new Promise((r) => { setTimeout(r, 6000); }); }); // the header's own sky has settled long before
if (q.get('race') === '0') seen(Number(q.get('leader') || 80));
if (q.get('race') === 'gain') seen(Number(q.get('leader') || 80) * 0.7);
if (!q.get('race')) { try { localStorage.removeItem('gcq-quest-race-seen'); } catch { /* private mode */ } }
if (q.get('start') === 'general') { renderSealedLeagueMapInto(slot, IDLE_MAP_NOTE); applySky(); } else draw({ replay: true });
window.__travel = { draw, sky(time, weather) { Object.assign(sky, { time, weather }); applySky(); }, general: () => rollUpLivingQuestMap({ note: IDLE_MAP_NOTE }), map: getActiveLivingQuestMap, get pace() { return slot.querySelector('[data-travel]')?.__pace; } };
