// Dev-only preview: the real Adventurer's Guide with no sign-in and nothing saved.
// /adventurers-guide-preview.html[?audience=class][&chapter=races][&entry=team-quest][&q=gold]
//   [&tier=starter|pro|elite][&light=day|golden|night][&tab=award-stars-tab][&mobile=1][&lite=1]
import { applySubscriptionPreview } from '../utils/subscription.js';
import { aiModalsHTML } from '../templates/modals/ai.js';
import * as state from '../state.js';

const params = new URLSearchParams(location.search);
if (params.has('mobile')) {
    document.body.classList.add('gcq-mobile');
    await import('../mobile/styles/tabs.css');
}
if (params.has('lite')) document.body.classList.add('gcq-lite');
document.documentElement.dataset.wxLight = params.get('light') || 'day';
document.documentElement.dataset.wxTone = 'fair';
applySubscriptionPreview({ tier: params.get('tier') || 'elite' });
state.set('currentTeacherName', 'Alex');
// A made-up class that meets every weekday, and the screen the guide is opened from.
state.setAllSchoolClasses([{ id: 'c1', name: 'The Small Dodos', logo: '🦤', questLevel: 'Junior A', timeStart: '16:30', timeEnd: '18:00', scheduleDays: ['1', '2', '3', '4', '5'], teacherBoons: {} }]);
state.setGlobalSelectedClass('c1');
document.body.insertAdjacentHTML('beforeend', `<div id="${params.get('tab') || 'award-stars-tab'}" class="app-tab"></div>`);
document.body.insertAdjacentHTML('beforeend', aiModalsHTML);
localStorage.removeItem('gcq-guide-place');

const { openAdventurersGuide } = await import('../ui/modals/adventurersGuide.js');
openAdventurersGuide({
    audience: params.get('audience') || 'teacher',
    chapter: params.get('chapter') || undefined,
    entry: params.get('entry') || undefined
});
const query = params.get('q');
if (query) {
    const input = document.getElementById('ag-search-input');
    input.value = query;
    input.dispatchEvent(new Event('input', { bubbles: true }));
}
