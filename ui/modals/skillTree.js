// /ui/modals/skillTree.js: the Skill Tree window: open, draw, pick and wake a skill, mark the Legend Quest.
// Model: features/skillTreeCore.mjs. Markup: ui/modals/skillTreeView.mjs. Tree: ui/heroTree.mjs. Styles: styles/skill_tree.css
import '../../styles/skill_tree.css';
import * as state from '../../state.js';
import { showToast } from '../effects.js';
import { showAnimatedModal, hideModal } from './index.js';
import { playSound, playHeroFanfare, playLevelUpSfx } from '../../audio.js';
import { HERO_SKILL_TREE, getHeroPathLabel, getHeroPathUnit } from '../../features/heroSkillTree.js';
import { buildSkillTreeModel } from '../../features/skillTreeCore.mjs';
import {
    renderSkillTreeStage,
    renderSkillCardHtml,
    renderAwakenBurstHtml,
    skillTreeThemeStyle,
    skillTreeBloom,
    defaultSelection
} from './skillTreeView.mjs';
import { legendQuestState, addLegendStep, removeLatestLegendStep } from '../../features/legendQuestCore.mjs';
import { renderLegendCardHtml, renderLegendBornHtml } from './legendQuestView.mjs';
import { db, doc, updateDoc } from '../../firebase.js';
import { requireProHeroProgression } from '../../utils/upgradePrompt.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { PUBLIC_DATA_PATH as publicDataPath } from '../../utils/tenant.mjs';

/** The open window: whose tree, which card its page shows ('choice', 'legend' or a skill's id) and the skill picked so far. */
let view = null;
let saving = false;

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
        studentName: student.name,
        heroSkills: scoreData.heroSkills || [],
        starsInReason: tree ? (scoreData.starsByReason || {})[tree.reason] || 0 : 0,
        heroLevel: scoreData.heroLevel || 0,
        reasonLabel: tree ? getHeroPathLabel(heroClass) : '',
        unit: tree ? getHeroPathUnit(heroClass) : null,
        titles: tree?.titles || []
    });
}

// ─── OPEN AND DRAW ────────────────────────────────────────────────────────────

const heroNow = (studentId) => ({
    student: state.get('allStudents').find((s) => s.id === studentId),
    scoreData: state.get('allStudentScores').find((s) => s.id === studentId)
});

export function openSkillTreeModal(studentId) {
    if (!requireProHeroProgression({ feature: 'Skill Tree' })) return;

    const { student, scoreData } = heroNow(studentId);
    if (!student || !scoreData) {
        showToast('Student data not found.', 'error');
        return;
    }

    view = { studentId, selected: null, pick: '' };
    saving = false;
    const panel = document.getElementById('skill-tree-modal-panel');
    panel?.querySelector('.skt-born')?.remove();
    wire(panel);
    paintLand();
    _renderTree(student, scoreData);
    panel?.classList.add('is-entering');
    clearTimeout(panel?._enter);
    if (panel) panel._enter = setTimeout(() => panel.classList.remove('is-entering'), 1600);
    showAnimatedModal('skill-tree-modal');
}

/** The village of this month and hour, far behind the tree. */
function paintLand() {
    const land = document.getElementById('skill-tree-land');
    if (!land) return;
    import('../core/avatar.js').then((m) => m.loadLandNow()).then(({ src, light, snow, clouds }) => {
        land.dataset.light = light;
        land.toggleAttribute('data-snow', Boolean(snow));
        land.innerHTML = `${(clouds || []).slice(0, 2).map((c, i) => `<img class="skt-cloud skt-cloud--${i + 1}" src="${c}" alt="">`).join('')}<img class="skt-land__pic" src="${src}" alt="">`;
    }).catch(quietly('skill tree land'));
}

function _renderTree(student, scoreData, { bloom } = {}) {
    const model = modelFor(student, scoreData);
    const panel = document.getElementById('skill-tree-modal-panel');
    const stage = document.getElementById('skill-tree-stage');
    if (!panel || !stage) return model;
    const legend = legendFor(student, scoreData, model);
    view.drawn = drawnKey(model);
    view.selected ??= defaultSelection(model, legend);

    panel.setAttribute('style', skillTreeThemeStyle(model));
    panel.classList.toggle('is-lite', detectLowPowerTier());
    stage.innerHTML = renderSkillTreeStage(model, {
        legend, legendHtml: renderLegendCardHtml(legend, model), avatar: student.avatar, selected: view.selected, pick: view.pick, bloom
    });
    return model;
}

/** What the tree on screen shows; stars or a class that change behind the open window ask for a new drawing. */
const drawnKey = (model) => [model.heroClass, model.level, model.stars, ...model.tiers.map((t) => t.state)].join('|');

/** Another card on the hero's page, without touching the tree's pictures. */
function showCard(selected, pick = '') {
    const { student, scoreData } = heroNow(view.studentId);
    const stage = document.getElementById('skill-tree-stage');
    const slot = document.getElementById('skt-card');
    if (!student || !scoreData || !stage || !slot) return;
    const model = modelFor(student, scoreData);
    const legend = legendFor(student, scoreData, model);
    if (view.drawn !== drawnKey(model)) {
        const known = selected === 'choice' ? model.hasChoice : selected === 'legend' || model.tiers.some((t) => t.branches.some((b) => b.id === selected));
        const stillOpen = model.tiers.some((t) => t.state === 'choosing' && t.branches.some((b) => b.id === pick));
        Object.assign(view, { selected: known ? selected : null, pick: stillOpen ? pick : '' });
        _renderTree(student, scoreData);
        return;
    }
    view.selected = selected;
    view.pick = pick;
    slot.innerHTML = renderSkillCardHtml(model, { selected, pick, legendHtml: renderLegendCardHtml(legend, model) });
    stage.querySelectorAll('.skt-node').forEach((node) => node.classList.toggle('is-on', node.dataset.skill === (pick || selected)));
    stage.querySelector('.skt-crown')?.classList.toggle('is-on', selected === 'legend');
    stage.querySelector('.skt-scene')?.classList.toggle('is-choosing', selected === 'choice');
}

function wire(panel) {
    if (!panel || panel._wired) return;
    panel._wired = true;
    panel.addEventListener('click', (e) => {
        if (!view || saving) return;
        const hit = (selector) => e.target.closest(selector);
        const pick = hit('[data-pick]');
        if (pick) {
            showCard('choice', pick.dataset.pick);
            document.querySelector(`#skt-card [data-pick="${CSS.escape(pick.dataset.pick)}"]`)?.focus({ preventScroll: true });
            return;
        }
        const wake = hit('[data-awaken]');
        if (wake) { _handleChooseSkill(view.studentId, wake.dataset.awaken, Number(wake.dataset.levelIndex)); return; }
        if (hit('[data-choose-class]')) {
            const { studentId } = view;
            hideModal('skill-tree-modal');
            import('./heroClass.js').then((m) => m.openHeroClassSelectModal(studentId)).catch(quietly('open hero classes'));
            return;
        }
        if (hit('[data-back]')) { showCard('choice'); return; }
        const step = hit('[data-legend]');
        if (step) { _handleLegendStep(view.studentId, step.dataset.legend, step); return; }
        if (hit('[data-legend-open]')) { showCard('legend'); return; }
        const node = hit('.skt-node');
        if (node) {
            if (node.classList.contains('is-choosable')) showCard('choice', node.dataset.skill);
            else showCard(node.dataset.skill);
        }
    });
    // The two skills of a choice are one group: the arrow keys move between them.
    panel.addEventListener('keydown', (e) => {
        if (!e.target.closest?.('[data-pick]') || !/^Arrow/.test(e.key)) return;
        const other = [...panel.querySelectorAll('[data-pick]')].find((b) => b !== e.target.closest('[data-pick]'));
        if (!other) return;
        e.preventDefault();
        other.click();
    });
}

// ─── WAKE A SKILL ─────────────────────────────────────────────────────────────

async function _handleChooseSkill(studentId, branchId, levelIndex) {
    const student = state.get('allStudents').find(s => s.id === studentId);
    const scoreData = state.get('allStudentScores').find(s => s.id === studentId);
    if (!student || !scoreData) return;
    const model = modelFor(student, scoreData);
    const tier = model.tiers[levelIndex];
    const branch = tier?.branches.find(b => b.id === branchId);
    if (!branch || branch.state !== 'choosable') return;

    saving = true;
    const button = document.querySelector('#skt-card [data-awaken]');
    if (button) button.disabled = true;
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

        // The teacher may have closed the window, or opened another hero's, while it was saving.
        if (view?.studentId !== studentId) return;
        // Draw the new tree with its old bloom, then let it climb.
        view = { studentId, selected: branchId, pick: '' };
        const fresh = _renderTree(student, updatedScore, { bloom: skillTreeBloom(model) });
        _playAwakening(branchId, fresh);
    } catch (err) {
        console.error('Failed to save skill choice:', err);
        showToast('Failed to save skill. Please try again.', 'error');
        if (button?.isConnected) button.disabled = false;
    } finally {
        saving = false;
    }
}

function _playAwakening(branchId, model) {
    const stage = document.getElementById('skill-tree-stage');
    const node = stage?.querySelector(`.skt-node[data-skill="${CSS.escape(branchId)}"]`);
    const art = stage?.querySelector('.htr-art');
    if (!node || !art) return;
    playLevelUpSfx('burst', { max: model.bloomLevels === model.maxLevel });
    requestAnimationFrame(() => requestAnimationFrame(() => art.style.setProperty('--htr-bloom', `${skillTreeBloom(model)}%`)));
    if (!prefersReducedMotion()) {
        node.classList.add('is-waking');
        node.querySelector('.skt-orb')?.insertAdjacentHTML('beforeend', renderAwakenBurstHtml(detectLowPowerTier() ? 8 : 16));
    }
    const open = view;
    setTimeout(() => {
        node.classList.remove('is-waking');
        node.querySelector('.skt-burst')?.remove();
        // Another level is waiting for its skill: its choice comes next.
        if (view === open && view.selected === branchId && model.hasChoice) showCard('choice');
    }, 2200);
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
    saving = true;
    try {
        await updateDoc(doc(db, `${publicDataPath}/student_scores`, studentId), { legendQuest: result.record });
        const updatedScore = { ...scoreData, legendQuest: result.record };
        syncLocalStudentScore(studentId, updatedScore);
        if (view?.studentId !== studentId) return;
        view.selected = 'legend';
        _renderTree(student, updatedScore);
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
    } finally {
        saving = false;
    }
}

function _showLegendBorn(legend, model) {
    const panel = document.getElementById('skill-tree-modal-panel');
    if (!panel || legend.status !== 'legend') return;
    playHeroFanfare();
    const born = document.createElement('div');
    born.className = 'skt-born';
    born.innerHTML = renderLegendBornHtml(legend, model);
    panel.appendChild(born);
    requestAnimationFrame(() => born.classList.add('is-open'));
    born.querySelector('[data-born-ok]')?.focus({ preventScroll: true });
    const close = () => {
        document.removeEventListener('keydown', onKey, true);
        born.classList.remove('is-open');
        setTimeout(() => born.remove(), prefersReducedMotion() ? 0 : 260);
    };
    const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
    };
    document.addEventListener('keydown', onKey, true);
    born.addEventListener('click', (e) => {
        if (e.target === born || e.target.closest('[data-born-ok]')) close();
    });
}
