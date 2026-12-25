// ui/modals/heroClass.js: the window where a hero gets a class (markup: heroClassView.mjs).
import '../../styles/hero_class_ceremony.css';
import * as state from '../../state.js';
import { HERO_CLASSES, heroClassChangesRemaining, heroClassLockApplies } from '../../features/heroClasses.js';
import { canUseFeature } from '../../utils/subscription.js';
import { showUpgradePrompt } from '../../utils/upgradePrompt.js';
import { getUpgradeMessage } from '../../config/tiers/features.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { showAnimatedModal, hideModal } from './base.js';
import { playSound } from '../../audio.js';
import { showToast } from '../effects.js';
import { paintHeroLand } from '../heroLand.js';
import { treeBloom } from '../heroTree.mjs';
import { aOrAn, classChoiceHtml, classReadingHtml, classWelcomeHtml } from './heroClassView.mjs';

const MODAL_ID = 'hero-class-select-modal';
const FULL_BLOOM = treeBloom(1, 1);

let hero = null; // { id, name, avatar }
let reading = null; // the class whose tree is awake
let mode = 'choose'; // choose | welcome | settled
let saving = false;
let restoreEditStudentId = null;
let listenersWired = false;

const byId = (id) => document.getElementById(id);
const getStudent = (studentId) => (state.get('allStudents') || []).find((s) => s.id === studentId) || null;
const chooseBtn = () => byId('hcp-stage')?.querySelector('[data-hcp="choose"]');

function tint(name) {
    const accent = HERO_CLASSES[name]?.theme.accent;
    if (accent) byId('hcp-panel')?.style.setProperty('--hcp-aura', accent);
    else byId('hcp-panel')?.style.removeProperty('--hcp-aura');
}

function draw(html, nextMode, { lite = detectLowPowerTier() } = {}) {
    const panel = byId('hcp-panel');
    const stage = byId('hcp-stage');
    if (!panel || !stage) return;
    mode = nextMode;
    panel.dataset.mode = nextMode;
    panel.classList.toggle('is-lite', lite);
    stage.innerHTML = html;
    stage.scrollTop = 0;
}

/** The blossom climbs the tree: the new pictures must be drawn once at 0 before the edge may move. */
function wakeTree(bloom = FULL_BLOOM) {
    const art = byId('hcp-stage')?.querySelector('.htr-art');
    if (!art) return;
    void art.offsetWidth;
    art.style.setProperty('--htr-bloom', `${bloom}%`);
}

function setChooseButton() {
    const btn = chooseBtn();
    if (!btn) return;
    btn.disabled = !reading || saving;
    btn.textContent = saving ? 'Saving…' : reading ? `Become ${aOrAn(reading)} ${reading}` : 'Choose a class';
}

function read(name) {
    if (!HERO_CLASSES[name] || mode !== 'choose' || saving) return;
    reading = name;
    tint(name);
    byId('hcp-stage').querySelectorAll('.hcp-card').forEach((card) => {
        card.setAttribute('aria-selected', String(card.dataset.class === name));
    });
    const mount = byId('hcp-stage').querySelector('.hcp-reading');
    mount.innerHTML = classReadingHtml(name);
    mount.classList.add('is-read');
    wakeTree();
    setChooseButton();
    // On a phone the tree stands under the cards: bring it up.
    const stage = byId('hcp-stage');
    if (stage.scrollHeight > stage.clientHeight + 4) mount.scrollIntoView({ block: 'end', behavior: byId('hcp-panel').classList.contains('is-lite') ? 'auto' : 'smooth' });
}

/** Paints the choice with one class read, without saving anything (the handbook capture uses it). */
export function paintHeroClassDeck(className, { held = null, name = '' } = {}) {
    hero = { id: '', name, avatar: '' };
    reading = null;
    saving = false;
    tint(null);
    draw(classChoiceHtml(hero, { held }), 'choose', { lite: true });
    paintHeroLand(byId('hcp-land'));
    read(className);
}

async function finishClose() {
    hideModal(MODAL_ID);
    const restoreId = restoreEditStudentId;
    restoreEditStudentId = null;
    hero = null;
    reading = null;
    if (restoreId) {
        const { openEditStudentModal } = await import('./student.js');
        openEditStudentModal(restoreId, { tab: 'hero' });
        return;
    }
    const tabs = await import('../tabs/index.js');
    tabs.renderManageStudentsTab?.();
}

async function chooseClass() {
    if (!reading || !hero || saving) return;
    const chosen = hero;
    const name = reading;
    saving = true;
    setChooseButton();
    try {
        const { saveStudentHeroClass } = await import('../../db/actions/index.js');
        const result = await saveStudentHeroClass(chosen.id, name);
        if (hero !== chosen) return; // closed while it saved
        if (!result?.saved) return;
        playSound('magic_chime');
        draw(classWelcomeHtml(chosen, name), 'welcome');
        wakeTree();
        byId('hcp-stage').querySelector('.hcp-btn--gold')?.focus({ preventScroll: true });
    } catch (error) {
        console.error('Choosing a Hero Class failed:', error);
        showToast(error?.message || 'Could not save this class.', 'error');
    } finally {
        saving = false;
        setChooseButton();
    }
}

/** The cards stand four in a row (two on a phone); up and down move a whole row. */
function moveFocus(key) {
    const cards = [...byId('hcp-stage').querySelectorAll('.hcp-card')];
    if (!cards.length) return;
    const at = cards.indexOf(document.activeElement);
    const from = at >= 0 ? at : cards.findIndex((card) => card.dataset.class === reading);
    if (from < 0) {
        cards[0].focus();
        return;
    }
    const perRow = cards.filter((card) => card.offsetTop === cards[0].offsetTop).length || 1;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow }[key];
    cards[(from + step + cards.length) % cards.length].focus();
}

function wireListeners() {
    const modal = byId(MODAL_ID);
    if (listenersWired || !modal) return;
    listenersWired = true;

    modal.addEventListener('click', (event) => {
        const card = event.target.closest('.hcp-card');
        const act = event.target.closest('[data-hcp]')?.dataset.hcp;
        if (card) read(card.dataset.class);
        else if (act === 'choose') chooseClass();
        else if (act === 'close') finishClose();
        else if (event.target === modal && mode === 'choose' && !saving) finishClose();
    });
    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            finishClose();
        } else if (mode === 'choose' && event.key.startsWith('Arrow')) {
            event.preventDefault();
            moveFocus(event.key);
        }
    });
}

/** Said over the cards when the hero already has a class. */
function changeNote(student, yearKey) {
    if (!HERO_CLASSES[student.heroClass]) return '';
    return heroClassChangesRemaining(student, yearKey) === 1
        ? `${student.name} is ${aOrAn(student.heroClass)} ${student.heroClass}. One class change is left this school year.`
        : `${student.name} is ${aOrAn(student.heroClass)} ${student.heroClass}. The class can change twice in a school year.`;
}

function hideEditStudent() {
    const edit = byId('edit-student-modal');
    if (!edit) return;
    edit.classList.add('hidden');
    edit.querySelector('.pop-in')?.classList.remove('is-modal-exiting', 'modal-origin-start', 'pop-out');
    edit.style.backgroundColor = '';
    edit.style.transition = '';
    edit.style.opacity = '';
}

export function openHeroClassSelectModal(studentId, options = {}) {
    if (!canUseFeature('heroProgression')) {
        showUpgradePrompt({
            feature: 'Hero Classes & Skill Tree',
            tier: 'Pro',
            message: getUpgradeMessage('Pro', 'heroProgression')
        });
        return;
    }
    const student = getStudent(studentId);
    if (!student) return;

    wireListeners();
    hero = { id: studentId, name: student.name || '', avatar: student.avatar || '' };
    reading = null;
    saving = false;
    restoreEditStudentId = options.restoreEditStudent ? studentId : null;
    if (options.restoreEditStudent) hideEditStudent();

    const yearKey = state.getActiveSchoolYearKey();
    const held = HERO_CLASSES[student.heroClass] ? student.heroClass : null;
    if (held && heroClassLockApplies(student, yearKey)) {
        const score = (state.get('allStudentScores') || []).find((s) => s.id === studentId);
        tint(held);
        draw(classWelcomeHtml(hero, held, { settled: true, level: Number(score?.heroLevel) || 0 }), 'settled');
    } else {
        tint(null);
        draw(classChoiceHtml(hero, { held, note: changeNote(student, yearKey) }), 'choose');
    }
    paintHeroLand(byId('hcp-land'));
    showAnimatedModal(MODAL_ID);
}

export function closeHeroClassSelectModal() {
    finishClose();
}

export function wireHeroClassSelectModal() {
    wireListeners();
}
