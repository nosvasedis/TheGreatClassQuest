// Quest World preview (dev only): the real Team Quest map with a fake league,
// driven by the app's real sky pipeline (skyWeatherStage) with a chosen weather and time.
// &inside=owls,books marks those parties as already through the Portal this month;
// &over=owls:121 puts them past the goal, up in the Crystal Sky; &mine=owls makes that the
// class in session (the map then opens in the sky).
import { IDLE_MAP_NOTE } from '../features/questArt/mapIcons.mjs';
import '../styles/tokens.css'; // shared fonts + tokens (this preview skips style.css)
import '../styles/sky_weather.css';
import '../styles/team_quest_map_living.css';
import { getActiveLivingQuestMap, initializeLivingQuestMap, renderLeagueMapInto, renderSealedLeagueMapInto, rollUpLivingQuestMap } from '../features/worldMap.js';
import { WEATHER, clockFor, league } from '../tools/questLeagueSample.js';
import { applySkyReading, getSkyScene } from '../features/skyWeatherStage.js';

const FX_KEY = 'gcq-team-quest-map-fx-choice';
const params = new URLSearchParams(location.search);
const slot = document.getElementById('pv-slot');
const leaderInput = document.getElementById('pv-leader');
const leaderOut = document.getElementById('pv-leader-out');
const timeSelect = document.getElementById('pv-time');
const weatherSelect = document.getElementById('pv-weather');
const leagueSelect = document.getElementById('pv-league');

function applySky() {
    const clock = clockFor(timeSelect.value);
    const reading = WEATHER[weatherSelect.value] || WEATHER.partly;
    const sun = clock || { now: Date.now() };
    applySkyReading(reading, sun);
    const world = slot.querySelector('[data-quest-world]');
    if (world?.__questScene) world.__questScene.setSky(getSkyScene(), clock);
    else setTimeout(applySky, 150);
}

function draw({ replay = false } = {}) {
    renderLeagueMapInto(slot, league(Number(leaderInput.value)), { activeClassId: new URLSearchParams(location.search).get('mine') || 'books' });
    initializeLivingQuestMap(slot, { leagueKey: leagueSelect.value, replay, viewer: { id: new URLSearchParams(location.search).get('mine') || 'books', lesson: true } });
    applySky();
}

document.querySelectorAll('[data-tier]').forEach((button) => {
    let stored = null;
    try { stored = sessionStorage.getItem(FX_KEY); } catch { /* private mode */ }
    button.setAttribute('aria-pressed', String((stored === 'lite' ? 'lite' : 'full') === button.dataset.tier));
    button.addEventListener('click', () => {
        try { sessionStorage.setItem(FX_KEY, button.dataset.tier); } catch { /* private mode */ }
        location.reload();
    });
});

if (params.get('leader')) leaderInput.value = params.get('leader');
if (params.get('time')) timeSelect.value = params.get('time');
if (params.get('weather')) weatherSelect.value = params.get('weather');
if (params.get('league')) leagueSelect.value = params.get('league');
leaderOut.textContent = `${leaderInput.value}%`;
leaderInput.addEventListener('input', () => { leaderOut.textContent = `${leaderInput.value}%`; });
leaderInput.addEventListener('change', () => draw());
timeSelect.addEventListener('change', applySky);
weatherSelect.addEventListener('change', applySky);
leagueSelect.addEventListener('change', () => draw());
document.getElementById('pv-find').addEventListener('click', () => getActiveLivingQuestMap()?.focusClass('books'));
document.getElementById('pv-sky').addEventListener('click', () => {
    const map = getActiveLivingQuestMap();
    map?.showView(map.view === 'sky' ? 'land' : 'sky');
});
// What the header's general view does: the map rolls up and waits; a class unrolls it again.
const generalButton = document.getElementById('pv-general');
generalButton.addEventListener('click', async () => {
    if (generalButton.dataset.idle === 'true') {
        delete generalButton.dataset.idle;
        generalButton.textContent = 'General view';
        draw({ replay: true });
        return;
    }
    generalButton.dataset.idle = 'true';
    generalButton.textContent = 'Pick a class';
    await rollUpLivingQuestMap({ note: IDLE_MAP_NOTE });
});

// A simple frames-per-second readout.
const fpsOut = document.getElementById('pv-fps');
let frames = 0;
let since = performance.now();
(function count(now) {
    frames += 1;
    if (now - since >= 1000) {
        fpsOut.textContent = `${Math.round((frames * 1000) / (now - since))} fps`;
        frames = 0;
        since = now;
    }
    requestAnimationFrame(count);
}(performance.now()));

// ?start=general opens the tab in the general view: the sealed scroll waits for a class.
if (params.get('start') === 'general') {
    renderSealedLeagueMapInto(slot, IDLE_MAP_NOTE);
    generalButton.dataset.idle = 'true';
    generalButton.textContent = 'Pick a class';
} else draw({ replay: true });
window.__questWorldPreview = { draw, league, applySky, rollUp: rollUpLivingQuestMap };
