// Training Grounds preview: the real tab and stages with a sample class, no Firestore writes.
// /training-grounds-preview.html?game=story|hoard|map|council&phase=<phase>[&noclass=1][&league=Junior B][&shot=1]
// Hoard phases: vault watch sweep recall reveal result lose
// Map phases:   map riddle deal dealShown pool solved lose
// Council:      table question speaking vote verdict result
import * as state from '../state.js';
import { ideasTabHTML } from '../templates/app/tabs/ideas.js';
import { renderTrainingGrounds, trainingGroundsTestHooks as tgh } from '../features/trainingGrounds.js';
import { storyWeaverTestHooks } from '../features/storyWeaver.js';

const params = new URLSearchParams(location.search);
const game = params.get('game') || 'hoard';
const phase = params.get('phase') || '';
if (params.has('shot')) document.body.classList.add('pv-shot');

const log = [
    { ok: true, counted: true, note: 'Named crown, ring', date: '2026-11-28' },
    { ok: false, note: 'Missed bell', date: '2026-11-26' },
    { ok: true, counted: false, note: 'Named key', date: '2026-11-24' }
];
const shelfItem = (name) => ({ name, finished: '2026-10-30', pieces: [{ emoji: '👑', word: 'crown' }, { emoji: '💍', word: 'ring' }, { emoji: '🔔', word: 'bell' }] });
const cls = {
    id: 'c1', name: 'Junior B · Owls', logo: '🦉', questLevel: params.get('league') || 'Junior B',
    trainingGrounds: {
        hoard: { game: 'hoard', rounds: 5, pieces: 3, keepsakeIndex: 1, lastCountedDate: '2026-11-28', log, shelf: [shelfItem('The Ember Vault')], used: [], spoiled: [], current: [] },
        map: { game: 'map', rounds: 3, pieces: 2, keepsakeIndex: 0, lastCountedDate: '2026-11-27', log, shelf: [], used: [], spoiled: [], current: [] },
        council: { game: 'council', rounds: 1, pieces: 4, keepsakeIndex: 0, lastCountedDate: '2026-11-25', log, shelf: [shelfItem('The Oak Banner')], used: [], spoiled: [], current: [] }
    }
};
state.setAllTeachersClasses([cls]);
state.setAllSchoolClasses([cls]);
if (!params.has('noclass')) state.set('globalSelectedClassId', 'c1');
try { localStorage.setItem('tg-active-game', game); } catch { /* */ }

document.getElementById('pv-app').innerHTML = ideasTabHTML;
document.getElementById('reward-ideas-tab').classList.remove('hidden');

const phases = {
    hoard: ['vault', 'watch', 'sweep', 'recall', 'reveal', 'result', 'lose'],
    map: ['map', 'riddle', 'deal', 'dealShown', 'pool', 'solved', 'lose'],
    council: ['table', 'question', 'speaking', 'vote', 'verdict', 'result'],
    story: ['book']
};
document.getElementById('pv-toolbar').innerHTML = Object.entries(phases).flatMap(([g, list]) =>
    list.map((p) => `<a href="?game=${g}&phase=${p}">${g}:${p}</a>`)).join('') + '<a href="#" id="pv-fs">full screen</a>';

renderTrainingGrounds();
tgh.select(game);

const story = {
    currentSentence: 'The little owl flew over the sleeping village and saw a mysterious light in the old tower window.',
    currentWord: 'mysterious', storyAdditionsCount: 3
};
const history = [
    { id: 'p1', sentence: 'Once upon a time, a brave owl named Pip lived in a tall oak tree.', word: 'brave' },
    { id: 'p2', sentence: 'One night, Pip heard a strange song coming from the forest.', word: 'strange' },
    { id: 'p3', sentence: story.currentSentence, word: 'mysterious' }
];
if (game === 'story' && !params.has('noclass')) storyWeaverTestHooks.show('c1', story, history);

async function go() {
    if (game === 'story' || params.has('noclass')) return;
    await tgh.loadContent();
    renderTrainingGrounds();
    const act = tgh.act;
    if (game === 'hoard') {
        if (phase === 'watch' || phase === 'sweep' || phase === 'recall' || phase === 'reveal') {
            act('hoard-start');
            if (phase !== 'watch') {
                const v = tgh.view('hoard');
                tgh.setView('hoard', { phase: 'recall' });
                if (phase === 'sweep') tgh.setView('hoard', { phase: 'sweep' });
                if (phase === 'reveal') {
                    const ids = v.hoard.answerIds || v.hoard.vanishIds;
                    tgh.setView('hoard', { phase: 'reveal', flipped: ids.slice(0, 1), marks: {} });
                }
            } else {
                // stop the countdown from sweeping during the screenshot
                tgh.setView('hoard', { seconds: 20 });
            }
        }
        if (phase === 'result' || phase === 'lose') {
            act('hoard-start');
            const ok = phase === 'result';
            tgh.setView('hoard', { phase: 'result', lit: 4, result: { success: ok, counted: true, starMoment: false, missed: ok ? [] : ['crown'] } });
        }
    }
    if (game === 'map') {
        if (phase && phase !== 'map') act('map-start');
        if (phase === 'deal') act('map-deal');
        if (phase === 'dealShown') { act('map-deal'); act('map-show-scrap'); }
        if (phase === 'pool') { act('map-deal'); tgh.setView('map', { phase: 'pool', openScraps: [0, 1], ruled: [0] }); }
        if (phase === 'solved' || phase === 'lose') {
            const ok = phase === 'solved';
            tgh.setView('map', { phase: 'solved', restored: 3, attempts: 1, result: { success: ok, counted: true }, finale: '' });
        }
    }
    if (game === 'council') {
        if (phase && phase !== 'table') act('council-start');
        if (phase === 'speaking') { act('council-begin'); act('council-pass'); }
        if (phase === 'vote') { tgh.setView('council', { phase: 'verdict', echoes: 2, verdict: { echoedAll: false, needed: 3, peaceful: true, honoured: false } }); act('council-vote'); }
        if (phase === 'verdict') tgh.setView('council', { phase: 'verdict', echoes: 2, interruptions: 1, verdict: { echoedAll: false, needed: 3, peaceful: false, honoured: false } });
        if (phase === 'result') tgh.setView('council', { phase: 'result', lit: 5, result: { success: true, counted: true } });
    }
}
go().then(() => { document.body.dataset.ready = '1'; });

document.getElementById('pv-fs').addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector(`#reward-ideas-tab [data-tg-panel="${game}"] [data-tg-action="fullscreen"], #reward-ideas-tab [data-tg-panel="${game}"] [data-sw-fullscreen]`)?.click();
});
window.__tg = tgh;
