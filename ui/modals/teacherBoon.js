// Teacher Boon window: who shone, what for, and two stars that come down from the sky.
// One screen, no steps. Markup: ui/modals/teacherBoonView.mjs, shell templates/modals/misc.js,
// styles/boons.css (.tb-*). Saving: features/boons.js#awardTeacherBoon.

import '../../styles/boons.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { playSound, prepareAwardSounds } from '../../audio.js';
import { showToast } from '../effects.js';
import { flyFace } from '../flyFace.js';
import { takeStage } from '../awardStage.mjs';
import { hideModal, showAnimatedModal } from './base.js';
import { shortNames } from './heroBoonView.mjs';
import { boonLine, boonStarSvg, heavensSvg, heroSlotHtml, heroesHtml, hillSvg, letterHtml, reasonsHtml, skyHtml } from './teacherBoonView.mjs';
import { TEACHER_BOON_PRESETS, awardTeacherBoon, formatTeacherBoonReason, getClassDataById, getTeacherBoonForMonth, getTeacherBoonPreset } from '../../features/boons.js';
import { isMonthFinaleLesson, monthFinaleContextFrom } from '../../features/monthFinale.js';
import { getReigningProdigies, peekReigningProdigies, rankClassHeroesThisMonth } from '../../features/heroMonthStandings.js';
import { formatStandingsStars } from '../tabs/heroStandings.js';
import { getRisingStar, peekRisingStar } from '../../features/risingStars.js';

const TEACHER_BOON_FIXED_STARS = 2;
const $ = (id) => document.getElementById(id);

const boon = {
    classId: null,
    studentId: '',
    presetKey: '',
    words: '',
    existing: null,
    isSubmitting: false,
    names: new Map()
};

/** The class's last lesson of the month: month stars stay sealed until the Ceremony. */
function isTeacherBoonMonthSealed() {
    return isMonthFinaleLesson(boon.classId, monthFinaleContextFrom((key) => state.get(key)));
}

/** The class in the Hero's Challenge order; by name while the month is sealed. */
function getHeroes(sealed) {
    if (!sealed) return rankClassHeroesThisMonth(boon.classId);
    return state.get('allStudents')
        .filter((student) => student.classId === boon.classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

function honourOf(studentId) {
    const prodigies = peekReigningProdigies()[boon.classId];
    if (prodigies?.has(studentId)) {
        return prodigies.size > 1
            ? { kind: 'prodigy', label: 'Co-Prodigy', title: 'Reigning Co-Prodigy' }
            : { kind: 'prodigy', label: 'Prodigy', title: 'Reigning Prodigy of the Month' };
    }
    const rising = peekRisingStar(boon.classId);
    return rising?.id === studentId
        ? { kind: 'rising', label: 'Rising Star', title: rising.monthName ? `${rising.monthName}'s Rising Star` : 'Rising Star' }
        : null;
}

const getStudent = () => state.get('allStudents').find((student) => student.id === boon.studentId) || null;
const presetLabel = () => getTeacherBoonPreset(boon.presetKey)?.label || '';
const monthName = (date) => date.toLocaleDateString('en-GB', { month: 'long' });
const dayAndMonth = (date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** First day of next month's last week (utils/teacherBoonWindow.mjs), or '' when school is over by then. */
function nextOpening(now = new Date()) {
    const opens = new Date(now.getFullYear(), now.getMonth() + 2, -6);
    const year = state.get('allSchoolYears')?.find((item) => item.id === state.getActiveSchoolYearKey());
    return year?.endsAt && opens > new Date(`${year.endsAt}T23:59:59`) ? '' : dayAndMonth(opens);
}

/** One tab stop per group: the chosen tile, else the first. */
function setTabStop(group) {
    const tiles = [...group.querySelectorAll('[role="radio"]')];
    const stop = tiles.find((tile) => tile.getAttribute('aria-checked') === 'true') || tiles[0];
    tiles.forEach((tile) => { tile.tabIndex = tile === stop ? 0 : -1; });
}

function markChosen(group, attr, value) {
    group.querySelectorAll('[role="radio"]').forEach((tile) => {
        const on = tile.getAttribute(attr) === value;
        tile.classList.toggle('is-selected', on);
        tile.setAttribute('aria-checked', String(on));
    });
    setTabStop(group);
}

function drawHeroes() {
    const grid = $('teacher-boon-student-grid');
    if (!grid) return;
    const sealed = isTeacherBoonMonthSealed();
    const heroes = getHeroes(sealed).map((student) => ({ ...student, honour: honourOf(student.id) }));
    const focusedId = grid.contains(document.activeElement) ? document.activeElement.dataset.teacherBoonStudent : '';
    boon.names = shortNames(heroes);
    grid.innerHTML = heroesHtml(heroes, { selectedId: boon.studentId, names: boon.names, sealed, format: formatStandingsStars });
    setTabStop(grid);
    if (focusedId) [...grid.children].find((tile) => tile.dataset.teacherBoonStudent === focusedId)?.focus({ preventScroll: true });
}

function drawReasons() {
    const group = $('teacher-boon-presets');
    group.innerHTML = reasonsHtml(TEACHER_BOON_PRESETS, boon.presetKey);
    setTabStop(group);
}

function drawHeroSlot() {
    const student = getStudent();
    let stars = null;
    if (student && !boon.existing && !isTeacherBoonMonthSealed()) {
        stars = formatStandingsStars(rankClassHeroesThisMonth(boon.classId).find((hero) => hero.id === student.id)?.stars);
    }
    $('teacher-boon-hero').innerHTML = heroSlotHtml(student, { name: boon.names.get(boon.studentId), stars, given: Boolean(boon.existing) });
}

function drawSky() {
    $('teacher-boon-sky').innerHTML = skyHtml({ presetKey: boon.presetKey, label: presetLabel(), words: boon.words.trim() });
}

/** The sentence, the button and which page is open. */
function drawPage() {
    const shell = $('teacher-boon-shell');
    const words = boon.words.trim();
    const hasReason = Boolean(boon.presetKey || words);
    const given = Boolean(boon.existing);
    const ready = Boolean(boon.studentId && hasReason);
    shell.classList.toggle('is-ready', ready || given);
    shell.classList.toggle('is-given', given);
    shell.classList.toggle('is-sending', boon.isSubmitting);
    $('teacher-boon-form').hidden = given;
    $('teacher-boon-given').hidden = !given;

    if (given) {
        const at = boon.existing.awardedAt?.toDate?.() || (boon.existing.isFresh ? new Date() : null);
        $('teacher-boon-letter').innerHTML = letterHtml({
            heroName: getStudent()?.name, month: monthName(new Date()), label: presetLabel(), words,
            teacher: boon.existing.awardedBy?.name, givenOn: at ? dayAndMonth(at) : '', opensOn: nextOpening()
        });
        return;
    }
    const { sentence, button } = boonLine({ name: boon.studentId ? boon.names.get(boon.studentId) : '', label: presetLabel(), words });
    if ($('teacher-boon-sentence').textContent !== sentence) $('teacher-boon-sentence').textContent = sentence;
    const confirm = $('teacher-boon-confirm-btn');
    confirm.disabled = !ready || boon.isSubmitting;
    confirm.innerHTML = boon.isSubmitting
        ? '<i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i><span>Calling the stars…</span>'
        : '<i class="fas fa-star" aria-hidden="true"></i><span></span>';
    if (!boon.isSubmitting) confirm.lastElementChild.textContent = button;
    $('teacher-boon-form').inert = boon.isSubmitting;
}

function chooseHero(tile) {
    const id = tile.dataset.teacherBoonStudent;
    if (id === boon.studentId) return;
    boon.studentId = id;
    playSound('award_tap');
    markChosen($('teacher-boon-student-grid'), 'data-teacher-boon-student', id);
    drawHeroSlot();
    drawPage();
    flyFace(tile.querySelector('.tb-hero__face'), $('teacher-boon-hero').querySelector('.tb-medal'));
}

function chooseReason(tile, { toggle = false } = {}) {
    const key = tile.dataset.teacherBoonPreset;
    if (key === boon.presetKey && !toggle) return;
    // A second tap takes the reason back, so own words can stand alone.
    boon.presetKey = key === boon.presetKey ? '' : key;
    playSound('award_tap');
    markChosen($('teacher-boon-presets'), 'data-teacher-boon-preset', boon.presetKey);
    drawSky();
    drawPage();
}

/** The gift itself, over the whole screen; the letter waits underneath. False when it was not drawn. */
async function playGift() {
    const student = getStudent();
    try {
        const { playTeacherBoonMoment } = await import('../awardMoments.js');
        return playTeacherBoonMoment({
            name: student?.name, avatar: student?.avatar || '', reason: boon.words.trim() || presetLabel(), stars: TEACHER_BOON_FIXED_STARS, teacher: state.get('teacherHero'),
            // An open window ends on the letter, which says it all.
            withNotice: $('teacher-boon-modal').classList.contains('hidden')
        });
    } catch (error) {
        // Saved already: whatever happens to the show, the stars are given.
        quietly('ui/modals/teacherBoon.js')(error);
        playSound('teacher_boon');
        return false;
    }
}

async function submitTeacherBoon() {
    if (boon.existing || boon.isSubmitting || !boon.studentId) return;
    const { classId } = boon;
    boon.isSubmitting = true;
    drawPage();
    // Held for the gift's own moment: a level-up it brings waits its turn.
    const leaveStage = takeStage(30000);
    try {
        const result = await awardTeacherBoon({
            classId,
            studentId: boon.studentId,
            stars: TEACHER_BOON_FIXED_STARS,
            presetKey: boon.presetKey,
            customReason: boon.words
        });
        if (state.get('globalSelectedClassId') === classId) $('open-teacher-boon-btn')?.classList.add('hidden');
        // The window may have been closed and opened again for another class meanwhile.
        if (boon.classId !== classId) return;
        const drawn = await playGift();
        // The page turns to the letter once the scene covers it. Without a scene, the stars land right here.
        if (drawn) await new Promise((resolve) => setTimeout(resolve, 340));
        if (boon.classId !== classId) return;
        boon.existing = { ...result, isFresh: true };
        boon.isSubmitting = false;
        $('teacher-boon-shell').classList.toggle('is-landing', !drawn);
        drawHeroSlot();
        drawPage();
        if (!$('teacher-boon-modal').classList.contains('hidden')) $('teacher-boon-done-btn').focus({ preventScroll: true });
    } catch (error) {
        showToast(error?.message || 'The Teacher Boon could not be saved. Please try again.', 'error');
        if (boon.classId !== classId) return;
        boon.isSubmitting = false;
        drawPage();
    } finally {
        leaveStage();
    }
}

export function openTeacherBoonModal() {
    // The teacher's own figure stands in the scene after the gift: its painter is ready by then.
    if (state.get('teacherHero')?.look) void import('../../features/heroArt/element.js').then((m) => m.heroPicture(state.get('teacherHero'), 64)).catch(quietly('teacher figure'));
    const classId = state.get('globalSelectedClassId');
    if (!classId) {
        showToast('Select a class first.', 'info');
        return;
    }
    if (!utils.isTeacherBoonWindow()) {
        showToast('Teacher Boon opens in the last week of the month.', 'info');
        return;
    }
    const classData = getClassDataById(classId);
    if (!classData) {
        showToast('Selected class not found.', 'error');
        return;
    }

    // Still saving: show the same window again instead of a fresh, empty one.
    if (!(boon.isSubmitting && boon.classId === classId)) {
        const existing = getTeacherBoonForMonth(classData, utils.getLocalMonthKey());
        const reason = existing ? formatTeacherBoonReason(existing) : '';
        const preset = getTeacherBoonPreset(existing?.presetKey);
        Object.assign(boon, {
            classId,
            studentId: existing?.studentId || '',
            presetKey: preset?.key || '',
            words: reason && reason !== preset?.label ? reason : '',
            existing: existing || null,
            isSubmitting: false
        });
    }

    if (!$('teacher-boon-scene').firstChild) {
        $('teacher-boon-scene').innerHTML = `${heavensSvg()}${hillSvg()}<span class="tb-beam"></span>`;
        $('teacher-boon-stars').innerHTML = `<span class="tb-burst"></span>${[1, 2].map((n) => `<span class="tb-star tb-star--${n}"><span>${boonStarSvg()}</span></span>`).join('')}`;
    }
    $('teacher-boon-shell').classList.remove('is-landing');
    $('teacher-boon-class-name').textContent = classData.name || '';
    $('teacher-boon-custom-reason').value = boon.words;
    drawHeroes();
    drawReasons();
    drawHeroSlot();
    drawSky();
    drawPage();
    showAnimatedModal('teacher-boon-modal');
    prepareAwardSounds(['award_tap', 'teacher_boon']).catch(quietly('ui/modals/teacherBoon.js'));
    $('teacher-boon-student-grid').scrollTop = 0;
    $('teacher-boon-shell').focus({ preventScroll: true });

    // Last month's Prodigy crowns and Rising Star come from the same cache as the Hero's Challenge.
    const honours = () => `${[...(peekReigningProdigies()[classId] || [])].sort()}|${peekRisingStar(classId)?.id || ''}`;
    const shown = honours();
    const refresh = () => { if (boon.classId === classId && honours() !== shown) drawHeroes(); };
    getReigningProdigies().then(refresh).catch(quietly('ui/modals/teacherBoon.js'));
    getRisingStar(classId).then(refresh).catch(quietly('ui/modals/teacherBoon.js'));
}

export function wireTeacherBoonModal() {
    const modal = $('teacher-boon-modal');
    if (!modal || modal.dataset.wired === 'true') return;
    modal.dataset.wired = 'true';

    const close = () => hideModal('teacher-boon-modal');
    ['teacher-boon-close-btn', 'teacher-boon-cancel-btn', 'teacher-boon-done-btn'].forEach((id) => $(id)?.addEventListener('click', close));
    $('teacher-boon-confirm-btn')?.addEventListener('click', submitTeacherBoon);
    $('teacher-boon-custom-reason')?.addEventListener('input', (event) => {
        boon.words = event.target.value || '';
        drawSky();
        drawPage();
    });

    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            close();
            return;
        }
        const tile = event.target.closest('[role="radio"]');
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!tile || !step) return;
        event.preventDefault();
        const tiles = [...tile.parentElement.querySelectorAll('[role="radio"]')];
        const next = tiles[(tiles.indexOf(tile) + step + tiles.length) % tiles.length];
        next.focus();
        if (next.dataset.teacherBoonStudent) chooseHero(next);
        else chooseReason(next);
    });

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            close();
            return;
        }
        if (boon.existing || boon.isSubmitting) return;
        const hero = event.target.closest('[data-teacher-boon-student]');
        if (hero) chooseHero(hero);
        const reason = event.target.closest('[data-teacher-boon-preset]');
        if (reason) chooseReason(reason, { toggle: true });
    });
}
