// features/classPortrait/openPortrait.js: opens the Class Portrait for one class of this teacher, with what the
// school's records say about every child, and saves the guest heroes a teacher wants to give away.
import * as state from '../../state.js';
import { showToast } from '../../ui/effects.js';
import { dealHeroes, fitting, livingHeroOf } from '../heroForge/forgeCore.mjs';
import { standingOf } from '../heroForge/heroFacts.mjs';
import { heroPicture } from '../heroArt/element.js';
import { normalizeHero, withStanding } from '../heroArt/recipe.mjs';
import { homeOf } from '../homeHouse/houseMark.mjs';
import { hashOf } from '../homeHouse/rooms.mjs';
import { openPortraitRoom } from './portraitRoom.js';
import { seeded } from './portraitPlan.mjs';

const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
/** The teacher's own figure, only on the portrait of their own class. */
const isMine = (cls) => !cls.createdBy?.uid || cls.createdBy.uid === state.get('currentUserId');
function teacherNow(cls) { const own = state.get('teacherHero'); return own?.look && isMine(cls) ? { name: state.get('currentTeacherName') || '', hero: { gm: true, look: own.look } } : null; }
const familiar = (pet, id) => async () => { const [{ getFamiliarGenome }, { familiarPictureData }] = await Promise.all([import('../familiars.js'), import('../familiarArt/element.js')]); return familiarPictureData(getFamiliarGenome(pet, id), pet.level || 1, 360); };

export function openClassPortrait(classId, { refresh }) {
    const cls = (state.get('allTeachersClasses') || []).find((c) => c.id === classId); const students = (state.get('allStudents') || []).filter((s) => s.classId === classId).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    if (!cls || !students.length) { showToast('Add your students first.', 'info'); return; }
    const scores = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s])); const seed = hashOf(classId) % 100003;
    // A child with a painted portrait stands there as that portrait. One with neither borrows a hero: always the same for a class, dressed like everybody by class, level and guild.
    const each = students.map((s) => ({ stars: Number(scores.get(s.id)?.totalStars) || 0, kept: null })); const guests = dealHeroes(students.length, seeded(seed), each);
    const kids = students.map((s, i) => {
        const score = scores.get(s.id); const pet = score?.familiar; const own = livingHeroOf(s); const picture = own ? '' : s.avatar || ''; const hero = picture ? null : normalizeHero(withStanding(own || fitting(guests[i], each[i]), standingOf(s, score)));
        return { id: s.id, name: s.name, hero, picture, guest: !own && !picture, pet: pet?.state === 'alive' && pet.typeId ? familiar(pet, s.id) : null };
    });
    const today = new Date();
    openPortraitRoom({
        className: cls.name || 'Our class', month: today.getMonth(), date: today.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), seed, room: homeOf(cls, state.get('allSchoolClasses') || []).room, kids, teacher: teacherNow(cls), teacherNow: () => teacherNow(cls),
        makeTeacher: isMine(cls) ? (done) => void import('../teacherHero/profile.js').then((m) => m.openMyFigure(done)).catch((error) => { console.error('Teacher maker:', error); showToast('The workshop could not open. Please try again.', 'error'); }) : undefined,
        keep: async (id, hero) => { const { saveLivingHero } = await import('../heroForge/openForge.js'); await saveLivingHero(id, hero, await asBase64(await heroPicture(hero, 512)), ''); },
        closed: (kept) => { if (!kept) return; showToast(`${kept} hero${kept === 1 ? ' is' : 'es are'} ready.`, 'success'); void refresh?.(); }
    });
}
