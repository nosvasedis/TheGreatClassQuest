// Preview: the Team Quest + Hero's Challenge controls and the Quest League picker, with fake data.
// Open /league-controls-preview.html?view=quest|hero|picker[&peek=1][&light=night][&league=A&month=September][&shot=1]
import { leaderboardTabHTML } from '../templates/app/tabs/leaderboard.js';
import { baseModalsHTML } from '../templates/modals/base.js';
import * as constants from '../constants.js';
import * as state from '../state.js';
import { closeLeagueSheet, openLeagueSheet } from '../ui/modals/leagueSheet.js';
import '../styles/league_controls.css';
import '../styles/quest_header.css';
import { setQuestHeaderLeague, setQuestHeaderMonth } from '../ui/tabs/questHeader.mjs';
import { monthSprigSvg } from '../features/questArt/mapTitle.mjs';

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'quest';
const peek = params.get('peek') === '1';
if (params.get('shot') === '1') document.body.classList.add('pv-shot');
if (params.get('mobile') === '1') document.body.classList.add('gcq-mobile');

const loadStyles = window.__pvLoadStyles ? window.__pvLoadStyles() : Promise.resolve();

document.getElementById('pv-main').innerHTML = leaderboardTabHTML;
document.getElementById('pv-modals').innerHTML = baseModalsHTML;
document.getElementById('pv-toolbar').innerHTML = ['quest', 'hero', 'picker'].map((v) => `<a href="?view=${v}">${v}</a>`).join('') + `<a href="?view=${view}&peek=${peek ? 0 : 1}">peek</a>`;

const league = params.get('league') ?? 'Junior B';
const month = params.get('month') || 'November';
const tab = document.getElementById(view === 'hero' ? 'student-leaderboard-tab' : 'class-leaderboard-tab');
tab.classList.remove('hidden');
setQuestHeaderMonth(document.getElementById('quest-month-name'), month, monthSprigSvg(month.toLowerCase()));
setQuestHeaderLeague(document.getElementById('leaderboard-league-picker-btn'), constants.getQuestLeagueDefinition(league)?.pickerIcon);
setQuestHeaderMonth(document.getElementById('hero-month-name'), month, monthSprigSvg(month.toLowerCase()));
['leaderboard-league-picker-btn', 'student-leaderboard-league-picker-btn'].forEach((id) => {
  const btn = document.getElementById(id);
  const peekTag = peek
    ? '<span class="league-bar__peek" title="Peeking at another league"><span class="league-bar__peek-lens" aria-hidden="true"><i class="fas fa-eye"></i></span><span class="league-bar__peek-word">Peeking</span></span>'
    : '';
  btn.classList.toggle('is-peeking', peek);
  btn.querySelector('.league-bar__pick').innerHTML = `<span class="league-bar__pick-name">${league || 'Select a League'}</span>${peekTag}<i class="fas fa-chevron-down league-bar__pick-caret" aria-hidden="true"></i>`;
});
['leaderboard-league-match-btn', 'student-leaderboard-league-match-btn'].forEach((id) => document.getElementById(id).classList.toggle('hidden', !peek));
document.getElementById('open-prodigy-btn').removeAttribute('disabled');
document.getElementById('open-trophy-room-btn').removeAttribute('disabled');
document.getElementById('class-leaderboard-list').innerHTML = '<div class="pv-fake-list">Team Quest map / race</div>';
document.getElementById('student-leaderboard-list').innerHTML = '<div class="pv-fake-list">Hero standings</div>';

// segmented switches: click to move
document.querySelectorAll('.qh-switch').forEach((seg) => {
  seg.querySelectorAll('.qh-switch__btn').forEach((btn, i) => btn.addEventListener('click', () => {
    seg.style.setProperty('--seg-i', String(i));
    seg.querySelectorAll('.qh-switch__btn').forEach((b, j) => { b.classList.toggle('is-active', i === j); b.setAttribute('aria-pressed', String(i === j)); });
  }));
});

// The real sheet, on made-up classes (?light=day|golden|night).
document.documentElement.dataset.wxLight = params.get('light') || 'day';
const classes = [['Pre-Junior', '🐣'], ['Junior A', '🦊'], ['Junior A', '🐻'], ['Junior B', '🦉'], ['Junior B', '🐬'], ['A', '🚀'], ['A', '🦁'], ['A', '🐯'], ['A', '🐼'], ['A', '🦄'], ['B', '🧭']]
  .map(([questLevel, logo], i) => ({ id: `c${i}`, name: `Class ${i + 1}`, questLevel, logo }));
state.set('allSchoolClasses', classes);
state.set('allTeachersClasses', [classes[3], classes[5]]);
state.set('globalSelectedClassId', 'c3');
state.set('leaderboardLeagueOverride', peek ? 'A' : null);
loadStyles.then(() => { if (view === 'picker') openLeagueSheet(); });
document.getElementById('leaderboard-league-picker-btn').addEventListener('click', openLeagueSheet);
document.getElementById('student-leaderboard-league-picker-btn').addEventListener('click', openLeagueSheet);
document.getElementById('league-picker-close-btn').addEventListener('click', () => closeLeagueSheet());
