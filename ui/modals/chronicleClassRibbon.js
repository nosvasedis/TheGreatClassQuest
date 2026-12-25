// /ui/modals/chronicleClassRibbon.js
// The Hero's Chronicle and the Class Greenhouse in tandem. The Chronicle reads one child; the
// Greenhouse reads the whole class. This module carries the class view into the Chronicle:
// the ribbon on the cover (the child's growth profile, a tap opens their plant in
// the Greenhouse) and the "In the class" section at the top of the Oracle's reading.
// Everything here is computed on this computer from the Greenhouse records (no AI).

import { escapeHtml as esc } from '../../utils/html.mjs';
import { classRoleBrief } from '../../features/classGreenhouseCore.mjs';
import { growIcon } from '../growIcons.mjs';

const ROLE_CACHE_MS = 3 * 60 * 1000;
const roles = new Map(); // studentId → { at, role }

/** Where this child stands in their class (cached for a few minutes; null when unknown). */
export async function classRoleFor(studentId, { waitMs = 4000, fresh = false } = {}) {
    const hit = roles.get(studentId);
    if (!fresh && hit && Date.now() - hit.at < ROLE_CACHE_MS) return hit.role;
    try {
        const { readChildInClass } = await import('./classGreenhouseData.js');
        const role = await readChildInClass(studentId, { waitMs });
        roles.set(studentId, { at: Date.now(), role });
        return role;
    } catch (error) {
        console.warn('Chronicle class view:', error?.message);
        return null;
    }
}

/** The cached role only, for drawing without waiting. */
export function cachedClassRole(studentId) {
    const hit = roles.get(studentId);
    return hit && Date.now() - hit.at < ROLE_CACHE_MS ? hit.role : null;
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

/** Fills the cover's ribbon: "Needs tending in the class" with the profile's own colour. */
export function paintCoverRibbon(button, student) {
    if (!button) return;
    button.hidden = !student?.classId;
    if (!student?.classId) return;
    const first = String(student.name || '').trim().split(/\s+/)[0] || 'this hero';
    const label = button.querySelector('[data-ribbon-label]');
    const seed = button.querySelector('.hc-greenhouse-link__seed');
    button.dataset.profile = '';
    button.classList.remove('is-ready');
    if (label) label.textContent = `${first} in the class`;
    if (seed) seed.innerHTML = growIcon('sprout');
    button.title = `See ${first} among the whole class in the Class Greenhouse`;
    const studentId = student.id;
    const draw = (role) => {
        if (!role || button.closest('#hero-chronicle-modal')?.dataset.studentId !== studentId) return;
        button.dataset.profile = role.profile;
        if (label) label.textContent = role.profileLabel;
        if (seed) seed.innerHTML = growIcon(role.profileIcon);
        const plans = role.roles.length ? ` · ${role.roles.length} thing${role.roles.length === 1 ? '' : 's'} planned for next lesson` : '';
        button.title = `${role.meaning}${plans}. Tap to see ${first} among the whole class.`;
        requestAnimationFrame(() => button.classList.add('is-ready'));
    };
    const cached = cachedClassRole(studentId);
    if (cached) draw(cached);
    else classRoleFor(studentId).then(draw);
}

// ------------------------------------------------------------------ the Oracle's "In the class"

/** The "In the class" part of the Oracle reading: how the child grows, three facts, the class plan. */
export function classSectionHtml(role) {
    if (!role) return '';
    const n = role.numbers;
    const fact = (value, label, foot = '') => `<li><b>${esc(value)}</b>${label}${foot ? `<small>${esc(foot)}</small>` : ''}</li>`;
    const facts = [
        n.starsPerLesson != null ? fact(n.starsPerLesson, 'stars a lesson', n.classStarsPerLesson != null ? `class ${n.classStarsPerLesson}` : '') : '',
        n.papersVsClass != null ? fact(Math.abs(n.papersVsClass), `points ${n.papersVsClass < 0 ? 'below' : 'above'} the class`, n.papersAvg != null ? `average ${n.papersAvg}%` : '') : '',
        n.attendance != null ? fact(`${n.attendance}%`, 'attendance') : ''
    ].join('');
    const plan = role.roles.slice(0, 6).map((r) => `<li>${growIcon(r.icon)}<span><b>${esc(r.label)}</b>${r.text ? `<small>${esc(r.text)}</small>` : ''}</span></li>`).join('');
    const grouped = new Set(role.roles.filter((r) => r.id === 'group').map((r) => r.label));
    const shared = role.shared.filter((s) => !grouped.has(`${s.label} group`)).slice(0, 4).map((s) => `
        <span class="hco-chip">${growIcon(s.icon)}${esc(s.label)} <small>with ${esc(s.others.slice(0, 3).join(', '))}${s.others.length > 3 ? ` +${s.others.length - 3}` : ''}</small></span>`).join('');
    return `
        <section class="hco-class" data-profile="${esc(role.profile)}" aria-label="${esc(role.first)} in the class">
            <h4 class="hco-h">${growIcon(role.profileIcon)}<span>${esc(role.profileLabel)}<small>among ${esc(role.classSize)} in the class</small></span></h4>
            <p class="hco-class__meaning">${esc(role.meaning)}</p>
            ${facts ? `<ul class="hco-facts">${facts}</ul>` : ''}
            ${plan ? `<p class="hco-sub">In the plan for the next lesson</p><ul class="hco-roles">${plan}</ul>` : ''}
            ${shared ? `<p class="hco-sub">Shared with classmates</p><div class="hco-chips">${shared}</div>` : ''}
            <button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-class-greenhouse="${esc(role.id)}">${growIcon('sprout')}See ${esc(role.first)} in the Greenhouse</button>
        </section>`;
}
