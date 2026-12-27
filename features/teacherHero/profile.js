// features/teacherHero/profile.js: the teacher's figure on Settings › My profile. Loaded when that page opens.
import '../../styles/quest_master.css';
import * as state from '../../state.js';
import { showToast } from '../../ui/effects.js';
import { getUpgradeMessage } from '../../config/tiers/features.js';
import { canUseFeature } from '../../utils/subscription.js';
import { showUpgradePrompt } from '../../utils/upgradePrompt.js';
import { quietly } from '../../utils/runtimeMetrics.js';
import { normalizeTeacher, teacherWords } from '../../functions/livingHero/teacher.mjs';

/** The staff badge: the living figure in its arch once there is one, else the initials it always had. */
export async function drawProfileFigure() {
    const badge = document.querySelector('#options-tab .ts-badge'); const button = document.getElementById('teacher-hero-btn'); if (!badge || !button) return;
    const mine = state.get('teacherHero'); badge.classList.toggle('has-master', Boolean(mine?.look)); button.querySelector('span').textContent = mine?.look ? 'Change my figure' : 'Make my figure';
    button.onclick = () => void openMine().catch((error) => { quietly('teacher maker')(error); showToast('The workshop could not open. Please try again.', 'error'); });
    const seat = badge.querySelector('.ts-badge__figure'); if (!mine?.look) { seat.replaceChildren(); return; }
    await import('../heroArt/element.js'); let el = seat.querySelector('living-hero'); const t = normalizeTeacher(mine); if (!el) { el = document.createElement('living-hero'); el.setAttribute('scene', ''); seat.replaceChildren(el); el.addEventListener('hero-shown', () => el.play(t.look.greeting), { once: true }); }
    seat.onclick = () => el.play(t.look.greeting);
    el.setAttribute('label', `Your figure: ${teacherWords(t)}`); if (JSON.stringify(el.hero?.look) !== JSON.stringify(t.look)) el.hero = t;
    void import('./teacherHero.js').then((m) => m.refreshClassPortraits()).catch(quietly('teacher portrait on classes'));
}
/** From another screen (the Class Portrait): `done` when the maker closes. */
export const openMyFigure = (done) => openMine(done);
async function openMine(done) {
    if (!canUseFeature('eliteAI')) { showUpgradePrompt({ feature: 'Your Quest Master', tier: 'Elite', message: getUpgradeMessage('Elite') }); return; }
    const [{ openTeacherMaker }, store] = await Promise.all([import('./maker.js'), import('./teacherHero.js')]); const mine = state.get('teacherHero');
    openTeacherMaker({
        name: state.get('currentTeacherName') || '', figure: mine?.look ? mine : null, closed: () => { void drawProfileFigure(); done?.(); },
        save: async (figure, picture) => { await store.saveTeacherHero(figure, picture); showToast('Your figure is ready.', 'success'); }, remove: async () => { await store.removeTeacherHero(); showToast('Your initials are back.', 'success'); },
        failed: (error) => { console.error('Quest Master not saved:', error); showToast('That did not work. Please try again.', 'error'); }
    });
}
