// Team Quest realm banner preview on a made-up class, no Firebase.
// /realm-moments-preview.html?realm=silver|gold|crystal[&view=story][&heroes=14][&lite=1 | &auto=1 (device check)][&growth=1][&name=...][&logo=...]
import { showRealmBanner, tellRealmStory } from "../features/realmBanner.js";

const params = new URLSearchParams(location.search);
const realm = ['silver', 'gold', 'crystal'].includes(params.get('realm')) ? params.get('realm') : '';
const classData = { id: 'c1', name: params.get('name') || 'Dragon Riders 5A', logo: params.get('logo') || '🐉', questLevel: params.has('growth') ? 'Pre-Junior' : 'B' };
const lite = params.has('lite') ? true : (params.has('auto') ? undefined : false);
const PCT = { silver: 34, gold: 63, crystal: 88 };
const GOAL = 280;
const NAMES = ['Maria', 'Giorgos', 'Eleni', 'Nikos', 'Sofia', 'Dimitris', 'Katerina', 'Yannis', 'Anna', 'Petros', 'Ioanna', 'Christos', 'Despina', 'Alexandros', 'Zoe', 'Stavros', 'Irini', 'Manolis', 'Vasiliki', 'Thanos', 'Myrto', 'Kostas', 'Lefteris', 'Chara', 'Panos'];
const roster = Array.from({ length: Math.max(1, Number(params.get('heroes')) || 14) }, (_, i) => ({ id: `s${i}`, name: NAMES[i % NAMES.length], classId: 'c1' }));
// The realms before this one were reached earlier this month.
const now = new Date();
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
classData.mapJournal = { [month]: { silver: { date: `${month}-04` }, gold: { date: `${month}-11` } } };

function play(id) {
    const news = { pct: PCT[id], stars: (GOAL * PCT[id]) / 100, goal: GOAL, roster, lite };
    if (classData.mapJournal[month][id]) delete classData.mapJournal[month][id];
    return params.get('view') === 'story' ? tellRealmStory(classData, id, news) : showRealmBanner(classData, id, news);
}

document.querySelectorAll('[data-realm]').forEach((button) => button.addEventListener('click', () => play(button.dataset.realm)));
document.getElementById('pv-sound').addEventListener('click', async () => {
    const audio = await import('../audio.js');
    await audio.activateAudioContext?.();
    await audio.setupSounds?.();
});
if (realm) play(realm);
