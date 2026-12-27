// Dev-only preview of the award moments (ui/awardMoments.js, features/welcomeBack.js) and every
// Award Stars sound (utils/awardSound/), no Firebase.
// Open /award-moments-preview.html under `npm run dev`; ?play=boon|fail|hero|away|teacher|welcome plays one on load.
import '../styles/award_stars.css';
import { buildAwardCloudCardHtml } from '../features/awardCloudCard.mjs';
import { startBoonMoment, announceBoon, playHeroBonusMoment, playTeacherBoonMoment } from '../ui/awardMoments.js';
import { bindAwardCloudPass } from '../ui/awardCloudPass.js';
import { showWelcomeBack } from '../features/welcomeBack.js';
import { ensureAudioReady, prepareAwardSounds, playSound } from '../audio.js';
import { SOUND_NAMES } from '../utils/awardSound/cues.mjs';
import { prepareAwardFx, triggerAwardEffects } from '../ui/awardFx.js';

const params = new URLSearchParams(location.search);
if (params.get('shot') === '1') document.body.classList.add('pv-shot');

const heroes = [
    { id: 'maria', name: 'Maria Papadopoulou', hero: true },
    { id: 'nikos', name: 'Nikos Georgiou' },
    { id: 'eleni', name: 'Eleni Dimitriou' }
];
// ?living=1: Living Heroes, who answer in the scenes.
if (params.has('living')) {
    const [state, { dressPreview }] = await Promise.all([import('../state.js'), import('../tools/livingPreview.js')]);
    state.setAllStudents(heroes); await dressPreview();
    state.get('allStudents').forEach((s, i) => { heroes[i].avatar = s.avatar; });
}
// ?cards=9 fills the sky, to see how neighbouring clouds pass each other under the mouse.
for (let i = heroes.length; i < Number(params.get('cards') || 0); i += 1) heroes.push({ id: `hero${i}`, name: `Hero ${i + 1}` });
document.getElementById('pv-grid').innerHTML = heroes.map((h, i) => buildAwardCloudCardHtml({
    id: h.id, name: h.name, firstName: h.name.split(' ')[0], avatar: h.avatar || null, guild: null,
    heroClass: { title: 'Scout', icon: '🛡️', aura: '#16a34a' },
    gold: 20 + i * 7, today: h.hero ? 3 : 0, month: 10 + i * 4, total: 60 + i * 9, todayReason: h.hero ? 'teamwork' : null,
    locked: Boolean(h.hero), isAbsent: false, attendanceMode: 'none', boon: { eligible: !h.hero },
    honours: { heroOfDay: Boolean(h.hero) }, cloud: 'abcdefghij'[i % 10], floatDelay: i * 900, riseDelay: 0
}).replace(' tab-mount-rise', '')).join('');
bindAwardCloudPass(document.getElementById('pv-grid'));

function boon(ok) {
    const moment = startBoonMoment({
        giver: { id: 'nikos', name: 'Nikos Georgiou', avatar: heroes[1].avatar },
        receiver: { id: 'eleni', name: 'Eleni Dimitriou', avatar: heroes[2].avatar },
        origin: { x: window.innerWidth * 0.6, y: window.innerHeight * 0.75 }
    });
    setTimeout(() => {
        if (ok) {
            moment.land({ stars: 0.5 });
            announceBoon({ giverName: 'Nikos Georgiou', receiverName: 'Eleni Dimitriou', stars: 0.5, patronGoldBack: 2 });
        } else moment.fizzle();
    }, 1200);
}
function hero(away) {
    if (away) document.querySelector('[data-studentid="maria"]').style.visibility = 'hidden';
    playHeroBonusMoment({ studentId: away ? 'nobody' : 'maria', name: 'Maria Papadopoulou', avatar: heroes[0].avatar });
}
document.getElementById('pv-boon').onclick = () => boon(true);
document.getElementById('pv-boon-fail').onclick = () => boon(false);
document.getElementById('pv-hero').onclick = () => hero(false);
document.getElementById('pv-hero-away').onclick = () => hero(true);
document.getElementById('pv-teacher').onclick = () => playTeacherBoonMoment({ name: 'Eleni Dimitriou', avatar: heroes[2].avatar, reason: 'Remarkable Growth', teacher: new URLSearchParams(location.search).has('master') ? { look: { outfit: 'story', hair: 'wavy', hairColour: 2, skin: 2, eye: 2, lash: true, cloth: 'wine', thing: '', place: 'gm_study', mood: 'happy' } } : null });
document.getElementById('pv-welcome').onclick = () => showWelcomeBack('Maria', Number(params.get('stars')) || 1.5, { studentId: 'maria', avatar: heroes[0].avatar });

// Every sound by name; the star sounds bring their celebration along.
document.addEventListener('pointerdown', () => ensureAudioReady().then(() => prepareAwardSounds(SOUND_NAMES)), { once: true });
prepareAwardFx();
const board = document.getElementById('pv-stars');
board.innerHTML = SOUND_NAMES.map((name) => `<button data-sound="${name}">${name.replaceAll('_', ' ')}</button>`).join('');
board.onclick = ({ target }) => {
    const name = target.dataset.sound;
    if (!name) return;
    const [family, tier, virtue] = name.split('_');
    if (family === 'award' && Number(tier)) triggerAwardEffects(document.querySelector(`[data-studentid="nikos"] .star-award-btn[data-stars="${tier}"]`), Number(tier), virtue);
    else playSound(name);
};
const play = params.get('play');
if (play) setTimeout(() => ({ boon: () => boon(true), fail: () => boon(false), hero: () => hero(false), away: () => hero(true), teacher: () => document.getElementById('pv-teacher').click(), welcome: () => document.getElementById('pv-welcome').click() })[play]?.(), 400);
