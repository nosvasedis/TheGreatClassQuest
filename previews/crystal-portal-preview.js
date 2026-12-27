// The Portal Guardian's scenes on a made-up class, no Firebase. (The Portal itself: quest-travel-preview.html.)
// /crystal-portal-preview.html?scene=riddle|bowed|asking|tomorrow[&lite=1][&growth=1][&shot=1]
// riddle / bowed / tomorrow / asking: the riddle, its two endings and the wait for a riddle.
import '../styles/tokens.css'; // shared fonts + tokens (this preview skips style.css)
import '../styles/quest_ranks.css';
import '../styles/portal_guardian.css';
import { evaluatePortal } from '../features/questRanksCore.mjs';
import { endHtml, guardianSceneHtml, guardianWords, pipsHtml, riddleHtml, waitingHtml } from '../features/portalGuardianView.mjs';
import { dressStage, lightNow, stageHtml, stillStage } from '../features/portalStage/portalStage.js';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') || 'riddle';
if (params.has('shot')) document.body.classList.add('pv-shot');

const guardianParty = { id: 'c2', name: 'Dragon Riders', logo: '🐉' };
const status = evaluatePortal({ level: 4, goal: 330, heroStars: Array(10).fill(34), virtueStars: { teamwork: 99, creativity: 99, respect: 99, focus: 99 } });
const host = document.createElement('div');
host.className = 'pg-host';
const results = { bowed: [true, false, true], tomorrow: [true, false, false], asking: [] }[scene] || [true];
const session = {
    classData: guardianParty, status, questions: 3, toPass: 2, results, growth: params.has('growth'), finished: scene === 'bowed' || scene === 'tomorrow',
    challenge: { text: params.get('text') || 'She ___ to school every day. (go / goes / going)', answer: 'goes' }
};
const tier = stillStage() ? 'still' : params.has('lite') ? 'lite' : 'full';
const light = lightNow();
host.innerHTML = guardianSceneHtml(session, { tier, stage: stageHtml({ light, tier, guardian: true, runes: status.runes.map((r) => ({ ...r, met: r.id !== 'guardian' })) }) });
host.querySelector('[data-pg-page]').innerHTML = scene === 'riddle' ? riddleHtml(session) : scene === 'asking' ? waitingHtml() : endHtml(session, scene === 'bowed');
host.querySelector('[data-pg-pips]').innerHTML = pipsHtml(session);
host.querySelector('[data-pg-words]').textContent = guardianWords(session, { bowed: 'pass', tomorrow: 'fail', riddle: 'right' }[scene]);
document.body.appendChild(host);
dressStage(host, { light }).then(() => {
    host.classList.add('is-live');
    const stage = host.querySelector('.pt-stage');
    stage.classList.add('is-lit', 'is-guarded');
    if (scene === 'bowed') setTimeout(() => stage.classList.add('is-open', 'is-bowing'), 2000);
});

document.getElementById('pv-toolbar').innerHTML = ['riddle', 'bowed', 'tomorrow', 'asking']
    .map((s) => `<a href="?scene=${s}">${s}</a>`).join('') + `<a href="?scene=${scene}&lite=1">lite</a>`;
