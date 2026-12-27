// /ui/modals/chronicleClassRibbon.js
// The Hero's Chronicle and the Class Chronicle in tandem. One reads a single child; the other
// reads the whole class (ui/modals/classGreenhouse.js, its old file name). This module carries the class view into the Chronicle:
// the ribbon on the cover (how brightly the child's lantern burns, a tap opens it in
// the Class Chronicle) and the "In the class" section at the top of the Oracle's reading.
// Everything here is computed on this computer from the class records (no AI).

import { escapeHtml as esc } from '../../utils/html.mjs';
import { classRoleBrief } from '../../features/classGreenhouseCore.mjs';
import { growIcon } from '../growIcons.mjs';
import { tr, inSentence, adviceLanguage } from '../../features/adviceLanguage.mjs';
import '../adviceLanguageSwitch.js'; // restores the chosen language

const ROLE_CACHE_MS = 3 * 60 * 1000;
const roles = new Map(); // studentId → { at, role, language }

const isFresh = (hit) => !!hit && hit.language === adviceLanguage() && Date.now() - hit.at < ROLE_CACHE_MS;

/** Where this child stands in their class (cached for a few minutes; null when unknown). */
export async function classRoleFor(studentId, { waitMs = 4000, fresh = false } = {}) {
    const hit = roles.get(studentId);
    if (!fresh && isFresh(hit)) return hit.role;
    try {
        const { readChildInClass } = await import('./classGreenhouseData.js');
        const role = await readChildInClass(studentId, { waitMs });
        roles.set(studentId, { at: Date.now(), role, language: adviceLanguage() });
        return role;
    } catch (error) {
        console.warn('Chronicle class view:', error?.message);
        return null;
    }
}

/** The cached role only, for drawing without waiting. */
export function cachedClassRole(studentId) {
    const hit = roles.get(studentId);
    return isFresh(hit) ? hit.role : null;
}

/** The class lines for the Oracle's AI brief (teacher counsels only; never the parent summary). */
export async function classBriefFor(studentId) {
    const role = cachedClassRole(studentId) || await classRoleFor(studentId, { waitMs: 2500 });
    return role ? classRoleBrief(role) : '';
}

export function forgetClassRole(studentId) {
    if (studentId) roles.delete(studentId);
    else roles.clear();
}

// ------------------------------------------------------------------ cover ribbon

/** Fills the cover's ribbon: "Needs warmth" with the profile's own colour. */
export function paintCoverRibbon(button, student) {
    if (!button) return;
    button.hidden = !student?.classId;
    if (!student?.classId) return;
    const first = String(student.name || '').trim().split(/\s+/)[0] || 'this hero';
    const label = button.querySelector('[data-ribbon-label]');
    const seed = button.querySelector('.hc-greenhouse-link__seed');
    button.dataset.profile = '';
    button.classList.remove('is-ready');
    if (label) label.textContent = tr(`${first} in the class`, 'Στην τάξη');
    if (seed) seed.innerHTML = growIcon('lantern');
    button.title = tr(`See ${first} among the whole class in the Class Chronicle`, 'Δες το παιδί μέσα στην τάξη, στο Class Chronicle');
    const studentId = student.id;
    const draw = (role) => {
        if (!role || button.closest('#hero-chronicle-modal')?.dataset.studentId !== studentId) return;
        button.dataset.profile = role.profile;
        if (label) label.textContent = role.profileLabel;
        if (seed) seed.innerHTML = growIcon(role.profileIcon);
        const plans = role.roles.length ? tr(` ${role.roles.length} thing${role.roles.length === 1 ? '' : 's'} planned for next lesson.`, ` Σχέδια για το επόμενο μάθημα: ${role.roles.length}.`) : '';
        button.title = `${role.meaning}${plans} ${tr(`Press to see ${first} among the whole class.`, 'Πάτησε για να δεις το παιδί μέσα στην τάξη.')}`;
        requestAnimationFrame(() => button.classList.add('is-ready'));
    };
    const cached = cachedClassRole(studentId);
    if (cached) draw(cached);
    else classRoleFor(studentId).then(draw);
}

// ------------------------------------------------------------------ the Oracle's "In the class"

/** The "In the class" part of the Oracle reading: how the child is doing, three facts, the class plan. */
export function classSectionHtml(role) {
    if (!role) return '';
    const n = role.numbers;
    const fact = (value, label, foot = '') => `<li><b>${esc(value)}</b>${label}${foot ? `<small>${esc(foot)}</small>` : ''}</li>`;
    const facts = [
        n.starsPerLesson != null ? fact(n.starsPerLesson, tr('stars a lesson', 'αστέρια το μάθημα'), n.classStarsPerLesson != null ? `${tr('class', 'τάξη')} ${n.classStarsPerLesson}` : '') : '',
        n.papersVsClass === 0 ? fact('=', tr('papers like the class', 'γραπτά όπως η τάξη'), n.papersAvg != null ? `${tr('average', 'μέσος όρος')} ${n.papersAvg}%` : '')
            : n.papersVsClass != null ? fact(Math.abs(n.papersVsClass), n.papersVsClass < 0 ? tr('points below the class', 'μονάδες κάτω από την τάξη') : tr('points above the class', 'μονάδες πάνω από την τάξη'), n.papersAvg != null ? `${tr('average', 'μέσος όρος')} ${n.papersAvg}%` : '') : '',
        n.attendance != null ? fact(`${n.attendance}%`, tr('attendance', 'παρουσίες')) : ''
    ].join('');
    const plan = role.roles.slice(0, 6).map((r) => `<li>${growIcon(r.icon)}<span><b>${esc(r.label)}</b>${r.text ? `<small>${esc(r.text)}</small>` : ''}</span></li>`).join('');
    const grouped = new Set(role.roles.filter((r) => r.id === 'group').map((r) => r.label));
    const shared = role.shared.filter((s) => !grouped.has(tr(`${s.label} group`, `Ομάδα: ${inSentence(s.label)}`))).slice(0, 4).map((s) => `
        <span class="hco-chip">${growIcon(s.icon)}${esc(s.label)} <small>${tr('with', 'με')} ${esc(s.others.slice(0, 3).join(', '))}${s.others.length > 3 ? ` +${s.others.length - 3}` : ''}</small></span>`).join('');
    return `
        <section class="hco-class" data-profile="${esc(role.profile)}" aria-label="${esc(tr(`${role.first} in the class`, `${role.first}, στην τάξη`))}">
            <h4 class="hco-h">${growIcon(role.profileIcon)}<span>${esc(role.profileLabel)}<small>${tr(`among ${esc(role.classSize)} in the class`, `ανάμεσα σε ${esc(role.classSize)} παιδιά`)}</small></span></h4>
            <p class="hco-class__meaning">${esc(role.meaning)}</p>
            ${facts ? `<ul class="hco-facts">${facts}</ul>` : ''}
            ${plan ? `<p class="hco-sub">${tr('In the plan for the next lesson', 'Στο σχέδιο για το επόμενο μάθημα')}</p><ul class="hco-roles">${plan}</ul>` : ''}
            ${shared ? `<p class="hco-sub">${tr('Shared with classmates', 'Κοινά με συμμαθητές')}</p><div class="hco-chips">${shared}</div>` : ''}
            <button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-class-greenhouse="${esc(role.id)}">${growIcon('lantern')}${tr(`See ${esc(role.first)} in the Class Chronicle`, 'Δες το παιδί στο Class Chronicle')}</button>
        </section>`;
}
