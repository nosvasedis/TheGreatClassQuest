// /ui/modals/skillTree.js — Ascension Path (Skill Tree) modal: open, render, choose + awaken a skill.
// Model: features/skillTreeCore.mjs · Markup: ui/modals/skillTreeView.mjs · Styles: styles/skill_tree.css
import '../../styles/skill_tree.css';
import * as state from '../../state.js';
import { showToast } from '../effects.js';
import { showAnimatedModal } from './index.js';
import { playSound, playHeroFanfare } from '../../audio.js';
import { HERO_SKILL_TREE, getHeroPathLabel, getHeroPathUnit } from '../../features/heroSkillTree.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { buildSkillTreeModel } from '../../features/skillTreeCore.mjs';
import {
    renderSkillTreeStage,
    renderSkillRiteHtml,
    renderAwakenBurstHtml,
    skillTreeThemeStyle
} from './skillTreeView.mjs';
import { legendQuestState, addLegendStep, removeLatestLegendStep } from '../../features/legendQuestCore.mjs';
import { renderLegendCrownHtml, renderLegendBornHtml } from './legendQuestView.mjs';
import { db, doc, updateDoc } from '../../firebase.js';
import { requireProHeroProgression } from '../../utils/upgradePrompt.js';
import { PUBLIC_DATA_PATH as publicDataPath } from '../../utils/tenant.mjs';


let legendStylesLoaded = null;
const loadLegendStyles = () => (legendStylesLoaded ||= import('../../styles/legend_quest.css').catch(() => { legendStylesLoaded = null; }));

/** Local calendar day as YYYY-MM-DD (one Legend Quest step per lesson day). */
function localDayKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function legendFor(student, scoreData, model) {
    return legendQuestState({
        heroClass: student.heroClass,
        pathComplete: Boolean(model.hasPath && model.isMax && model.awakenedCount === model.maxLevel),
        legendQuest: scoreData.legendQuest || null,
        todayKey: localDayKey()
    });
}

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function syncLocalStudentScore(studentId, updatedScore) {
    const allScores = state.get('allStudentScores') || [];
    state.setAllStudentScores(allScores.map((score) => score.id === studentId ? updatedScore : score));
}

async function refreshVisibleSkillIndicators() {
    const tabs = await import('../tabs/index.js');
    const activeRenderers = [
        ['award-stars-tab', () => tabs.renderAwardStarsStudentList?.(state.get('globalSelectedClassId'), false)],
        ['manage-students-tab', () => tabs.renderManageStudentsTab?.()],
        ['student-leaderboard-tab', () => tabs.renderStudentLeaderboardTab?.()],
        ['class-leaderboard-tab', () => tabs.renderClassLeaderboardTab?.()]
    ];

    activeRenderers.forEach(([tabId, render]) => {
        const tab = document.getElementById(tabId);
        if (tab && !tab.classList.contains('hidden')) render();
    });

    const { renderHomeTab } = await import('../../features/home.js');
    renderHomeTab();
}

function modelFor(student, scoreData) {
    const heroClass = student.heroClass || null;
    const tree = heroClass ? HERO_SKILL_TREE[heroClass] : null;
    return buildSkillTreeModel({
        heroClass,
        tree,
        classIcon: HERO_CLASSES[heroClass]?.icon || '⭐',
        studentName: student.name,
        heroSkills: scoreData.heroSkills || [],
        starsInReason: tree ? (scoreData.starsByReason || {})[tree.reason] || 0 : 0,
        heroLevel: scoreData.heroLevel || 0,
        reasonLabel: tree ? getHeroPathLabel(heroClass) : '',
        unit: tree ? getHeroPathUnit(heroClass) : null,
        titles: tree?.titles || []
    });
}

// ─── OPEN ─────────────────────────────────────────────────────────────────────

export function openSkillTreeModal(studentId) {
    if (!requireProHeroProgression({ feature: 'Skill Tree' })) return;

    const student = state.get('allStudents').find(s => s.id === studentId);
    const scoreData = state.get('allStudentScores').find(s => s.id === studentId);
    if (!student || !scoreData) {
        showToast('Student data not found.', 'error');
        return;
    }

    loadLegendStyles();
    _renderTree(student, scoreData, { entering: true });
    showAnimatedModal('skill-tree-modal');
    _scrollToFocus(false);
}

// ─── RENDER ───────────────────────────────────────────────────────────────────

function _renderTree(student, scoreData, { entering = false } = {}) {
    const model = modelFor(student, scoreData);
    const panel = document.getElementById('skill-tree-modal-panel');
    const stage = document.getElementById('skill-tree-stage');
    if (!panel || !stage) return model;

    panel.setAttribute('style', skillTreeThemeStyle(model));
    panel.classList.toggle('is-pathless', !model.hasPath);
    panel.classList.toggle('is-entering', entering && !prefersReducedMotion());
    const sigil = document.getElementById('skill-tree-class-bg-icon');
    if (sigil) sigil.textContent = model.icon;

    const legend = legendFor(student, scoreData, model);
    stage.innerHTML = renderSkillTreeStage(model, { legend, legendHtml: renderLegendCrownHtml(legend, model) });
    if (entering) {
        clearTimeout(panel._stEnterTimer);
        panel._stEnterTimer = setTimeout(() => panel.classList.remove('is-entering'), 2400);
    }

    stage.querySelectorAll('.st-skill.is-choosable').forEach(card => {
        card.addEventListener('click', () => {
            _handleChooseSkill(student.id, card.dataset.branchId, parseInt(card.dataset.levelIndex, 10), card);
        });
    });
    stage.querySelectorAll('[data-legend]').forEach(btn => {
        btn.addEventListener('click', () => _handleLegendStep(student.id, btn.dataset.legend, btn));
    });
    return model;
}

function _scrollToFocus(smooth) {
    requestAnimationFrame(() => {
        const scroller = document.getElementById('skill-tree-content');
        const focus = scroller?.querySelector('.st-tier.is-focus, .st-legend.is-focus');
        if (!scroller || !focus) return;
        const top = focus.offsetTop - (scroller.clientHeight - focus.offsetHeight) / 2;
        scroller.scrollTo({ top: Math.max(0, top), behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
    });
}

// ─── CHOOSE SKILL ─────────────────────────────────────────────────────────────

function _askRite(branch, tier) {
    const panel = document.getElementById('skill-tree-modal-panel');
    const rite = document.createElement('div');
    rite.className = 'st-rite';
    rite.innerHTML = renderSkillRiteHtml(branch, tier);
    panel.appendChild(rite);
    requestAnimationFrame(() => rite.classList.add('is-open'));
    rite.querySelector('[data-rite="ok"]')?.focus({ preventScroll: true });

    return new Promise(resolve => {
        const close = (result) => {
            document.removeEventListener('keydown', onKey, true);
            rite.classList.remove('is-open');
            setTimeout(() => { rite.remove(); resolve(result); }, prefersReducedMotion() ? 0 : 260);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(false); }
        };
        document.addEventListener('keydown', onKey, true);
        rite.addEventListener('click', (e) => {
            if (e.target === rite) return close(false);
            const action = e.target.closest('[data-rite]')?.dataset.rite;
            if (action) close(action === 'ok');
        });
    });
}

async function _handleChooseSkill(studentId, branchId, levelIndex, card) {
    const student = state.get('allStudents').find(s => s.id === studentId);
    const scoreData = state.get('allStudentScores').find(s => s.id === studentId);
    if (!student || !scoreData) return;
    const model = modelFor(student, scoreData);
    const tier = model.tiers[levelIndex];
    const branch = tier?.branches.find(b => b.id === branchId);
    if (!branch || branch.state !== 'choosable') return;

    card?.classList.add('is-considered');
    const confirmed = await _askRite(branch, tier);
    card?.classList.remove('is-considered');
    if (!confirmed) return;

    try {
        const scoreRef = doc(db, `${publicDataPath}/student_scores`, studentId);
        const latest = state.get('allStudentScores').find(s => s.id === studentId) || scoreData;
        const currentSkills = [...(latest.heroSkills || [])];
        currentSkills[levelIndex] = branchId;
        // A path that jumped several seals at once keeps its "new skill" mark until each is chosen.
        const unchosenSeal = model.tiers.some((t, i) => i !== levelIndex && (t.state === 'choosing' || t.state === 'waiting'));

        await updateDoc(scoreRef, {
            heroSkills: currentSkills,
            pendingSkillChoice: unchosenSeal
        });

        const updatedScore = { ...latest, heroSkills: currentSkills, pendingSkillChoice: unchosenSeal };
        syncLocalStudentScore(studentId, updatedScore);
        refreshVisibleSkillIndicators().catch((error) => console.warn('Could not refresh skill indicators:', error));

        playSound('magic_chime');
        showToast(`Skill awakened: ${branch.name}!`, 'success');

        // Re-render with the new state (the listener still reconciles allStudentScores), then play the awakening.
        _renderTree(student, updatedScore);
        _playAwakening(branchId, levelIndex);
    } catch (err) {
        console.error('Failed to save skill choice:', err);
        showToast('Failed to save skill. Please try again.', 'error');
    }
}

function _playAwakening(branchId, levelIndex) {
    const stage = document.getElementById('skill-tree-stage');
    const tierEl = stage?.querySelector(`.st-tier[data-level="${levelIndex + 1}"]`);
    const node = tierEl?.querySelector(`.st-skill[data-branch-id="${CSS.escape(branchId)}"]`);
    const scroller = document.getElementById('skill-tree-content');
    if (!tierEl || !node || !scroller) return;

    const top = tierEl.offsetTop - (scroller.clientHeight - tierEl.offsetHeight) / 2;
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    if (prefersReducedMotion()) return;

    tierEl.classList.add('is-just-awakened');
    node.classList.add('is-just-awakened');
    node.querySelector('.st-skill-orb')?.insertAdjacentHTML('beforeend', renderAwakenBurstHtml());
    setTimeout(() => {
        tierEl.classList.remove('is-just-awakened');
        node.classList.remove('is-just-awakened');
        node.querySelector('.st-burst')?.remove();
        // If another seal is already open, glide up to it.
        if (stage.querySelector('.st-tier.is-choosing')) _scrollToFocus(true);
    }, 1900);
}

// ─── LEGEND QUEST ─────────────────────────────────────────────────────────────

async function _handleLegendStep(studentId, action, btn) {
    const student = state.get('allStudents').find(s => s.id === studentId);
    const scoreData = state.get('allStudentScores').find(s => s.id === studentId);
    if (!student || !scoreData) return;
    const model = modelFor(student, scoreData);
    const legend = legendFor(student, scoreData, model);
    if (legend.status !== 'open') return;

    const result = action === 'undo'
        ? removeLatestLegendStep({ heroClass: student.heroClass, legendQuest: scoreData.legendQuest })
        : legend.canMark
            ? addLegendStep({ heroClass: student.heroClass, legendQuest: scoreData.legendQuest, todayKey: localDayKey(), nowIso: new Date().toISOString() })
            : { changed: false };
    if (!result.changed) return;

    if (btn) btn.disabled = true;
    try {
        await updateDoc(doc(db, `${publicDataPath}/student_scores`, studentId), { legendQuest: result.record });
        const updatedScore = { ...scoreData, legendQuest: result.record };
        syncLocalStudentScore(studentId, updatedScore);
        _renderTree(student, updatedScore);
        _scrollToFocus(false);
        if (result.fulfilled) {
            refreshVisibleSkillIndicators().catch((error) => console.warn('Could not refresh legend titles:', error));
            const fresh = modelFor(student, updatedScore);
            _showLegendBorn(legendFor(student, updatedScore, fresh), fresh);
        } else if (action !== 'undo') {
            playSound('magic_chime');
            const left = Math.max(0, legend.stepsNeeded - result.record.steps.length);
            showToast(`Legend Quest step marked. ${left} to go!`, 'success');
        }
    } catch (err) {
        console.error('Failed to save Legend Quest step:', err);
        showToast('Could not save the Legend Quest. Please try again.', 'error');
        if (btn?.isConnected) btn.disabled = false;
    }
}

function _showLegendBorn(legend, model) {
    const panel = document.getElementById('skill-tree-modal-panel');
    if (!panel || legend.status !== 'legend') return;
    playHeroFanfare();
    const rite = document.createElement('div');
    rite.className = `st-rite lq-born${prefersReducedMotion() ? ' is-still' : ''}`;
    rite.innerHTML = renderLegendBornHtml(legend, model);
    panel.appendChild(rite);
    requestAnimationFrame(() => rite.classList.add('is-open'));
    rite.querySelector('[data-rite="ok"]')?.focus({ preventScroll: true });
    const close = () => {
        document.removeEventListener('keydown', onKey, true);
        rite.classList.remove('is-open');
        setTimeout(() => rite.remove(), prefersReducedMotion() ? 0 : 260);
    };
    const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
    };
    document.addEventListener('keydown', onKey, true);
    rite.addEventListener('click', (e) => {
        if (e.target === rite || e.target.closest('[data-rite]')) close();
    });
}
