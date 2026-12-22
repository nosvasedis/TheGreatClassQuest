// The Special Quest window: runs one quest event with the class, then gives the reward.
// Markup and state rules are pure in specialQuestView.mjs; saving is in features/specialQuestService.js.
import '../../styles/special_quests.css';
import { emptyStateHtml } from '../emptyStateView.mjs';
import { showAnimatedModal, hideModal } from './base.js';
import { startQuestRun, updateQuestProgress, completeQuestRun, reverseQuestCompletion, readQuestRun } from '../../features/specialQuestService.js';
import { QUEST_DEFINITIONS, normalizeQuestType } from '../../features/specialQuestEngine.js';
import { showToast } from '../effects.js';
import { playSound, playWinnerFanfare } from '../../audio.js';
import * as state from '../../state.js';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { litPieces, mergeRunUpdate, questBoardHtml, questControlsHtml, questIcon, questRecipientHtml, questRunPhase, questStageHtml, recipientCountText } from './specialQuestView.mjs';

let activeEvent = null;
let activeRun = null;
let isProjectorMode = false;
let previousLit = null; // the board as last drawn, so only a newly won piece pops
let isSaving = false;

const PHASE_CHIPS = {
  active: ['Active', 'active'],
  ready: ['Goal reached', 'ready'],
  completed: ['Completed', 'completed'],
  reversing: ['Undo not finished', 'missed'],
  reversed: ['Undone', 'missed']
};

const byId = (id) => document.getElementById(id);

/** One save at a time: a second press while the first is still travelling does nothing. */
async function whileSaving(work) {
  if (isSaving) return;
  isSaving = true;
  const runner = document.querySelector('.special-quest-runner');
  runner?.setAttribute('aria-busy', 'true');
  try {
    await work();
  } catch (error) {
    showToast(error.message, 'error');
    // Another device, or a half-saved step, may have moved the quest on: show where it really stands.
    const latest = activeEvent && await readQuestRun(activeEvent.id).catch(() => null);
    if (latest) activeRun = mergeRunUpdate(activeRun, latest);
  } finally {
    isSaving = false;
    runner?.removeAttribute('aria-busy');
    renderRunner();
  }
}

function questFacts() {
  const type = normalizeQuestType(activeEvent.type);
  const progress = activeRun.progress || {};
  return { type, progress, target: Number(progress.target || QUEST_DEFINITIONS[type]?.defaultTarget || 0) };
}

function renderRunner() {
  if (!activeEvent || !activeRun) return;
  const { type, progress, target } = questFacts();
  const phase = questRunPhase(activeRun);
  const current = Number(progress.current || 0);
  const lit = litPieces(type, progress, target);

  // 1. Banner
  document.querySelector('.special-quest-runner')?.setAttribute('data-quest', type);
  const badge = byId('special-quest-runner-badge-img');
  if (badge) badge.src = questIcon(type);
  byId('special-quest-runner-title').textContent = QUEST_DEFINITIONS[type]?.title || activeEvent.details?.title || activeEvent.type;
  byId('special-quest-runner-instructions').textContent = activeEvent.presentation?.instructions || activeEvent.details?.instructions || '';

  // Per child, from the scheduled event (0.5 / 1 / 1.5 / 2 Stars, same Gold)
  const stars = Number(activeEvent.rewardSpec?.starsPerRecipient ?? activeEvent.details?.completionBonus ?? 1);
  const gold = stars * Number(activeEvent.rewardSpec?.goldPerStar ?? 1);
  byId('special-quest-runner-reward-badge').innerHTML = `<span>⭐ +${stars} ${stars === 1 ? 'Star' : 'Stars'}</span> <span>${GOLD_COIN_HTML} +${gold} Gold</span>`;
  const [chipText, chipTone] = PHASE_CHIPS[phase];
  const chip = byId('special-quest-runner-status');
  chip.textContent = chipText;
  chip.className = `quest-status-chip quest-status-chip--${chipTone}`;

  // 2. Objective and board
  byId('special-quest-runner-count').textContent = `${current} / ${target}`;
  byId('special-quest-runner-progress').style.width = `${target ? Math.min(100, (current / target) * 100) : 0}%`;
  byId('special-quest-runner-interactive').innerHTML = questBoardHtml(type, progress, target, { previous: previousLit });
  if (isProjectorMode) renderSpecialQuestProjector(byId('special-quest-projector-view'), activeEvent, activeRun, previousLit);
  previousLit = lit;

  // 3. Teacher controls
  byId('special-quest-runner-saga').classList.toggle('hidden', type !== 'five_sentence_saga' || phase !== 'active');
  byId('special-quest-runner-controls').innerHTML = questControlsHtml(type, phase, progress);

  // 4. Children
  const chosen = new Set(activeRun.finalRecipientIds || []);
  const locked = ['completed', 'reversing', 'reversed'].includes(phase) || Boolean(activeRun.rewardSummary?.startedPaying);
  const eligible = new Set(activeRun.eligibleStudentIds || []);
  const students = (state.get('allStudents') || []).filter((student) => eligible.has(student.id));
  byId('special-quest-recipient-list').innerHTML = students.length
    ? students.map((student) => questRecipientHtml(student, { selected: chosen.has(student.id), locked })).join('')
    : emptyStateHtml({ icon: 'fa-user-group', title: 'No learners to choose yet', line: 'Students in this class who can take part will appear here.', size: 'sm' });
  byId('special-quest-recipient-count').textContent = recipientCountText(chosen.size);
  byId('special-quest-select-all').disabled = locked;
  byId('special-quest-deselect-all').disabled = locked;

  // 5. Footer: Complete wakes when the goal is reached, Undo once the reward has been given
  byId('special-quest-runner-complete').disabled = phase !== 'ready' || chosen.size === 0;
  const undo = byId('special-quest-runner-undo');
  undo.disabled = phase !== 'completed' && phase !== 'reversing';
  undo.innerHTML = `<i class="fas fa-rotate-left" aria-hidden="true"></i> ${phase === 'reversing' ? 'Finish Undo' : 'Undo'}`;
}

function runAction(raw) {
  return whileSaving(async () => {
    let action = raw.startsWith('{') ? JSON.parse(raw) : raw;
    const textarea = byId('special-quest-sentence');
    if (action === 'next') {
      action = { type: 'next', index: activeRun.progress?.current, text: textarea?.value || '' };
      playSound('writing');
    } else {
      playSound(action === 'break' ? 'star_remove' : 'star2');
    }
    activeRun = mergeRunUpdate(activeRun, await updateQuestProgress(activeEvent.id, action, { runVersion: activeRun.runVersion }));
    if (action.type === 'next' && textarea) textarea.value = '';
  });
}

function setProjectorMode(on) {
  isProjectorMode = on;
  byId('special-quest-runner-body')?.classList.toggle('hidden', on);
  byId('special-quest-projector-view')?.classList.toggle('hidden', !on);
  document.querySelector('.special-quest-runner')?.classList.toggle('is-stage', on);
  const toggle = byId('special-quest-projector-toggle');
  if (toggle) toggle.innerHTML = on ? '<i class="fas fa-compress"></i> <span>Controls</span>' : '<i class="fas fa-expand"></i> <span>Projector</span>';
}

export async function openSpecialQuestRunner(event) {
  try {
    const run = await startQuestRun(event);
    activeEvent = event;
    activeRun = run;
    previousLit = null;
    setProjectorMode(false);
    renderRunner();
    showAnimatedModal('special-quest-runner-modal');
  } catch (error) {
    showToast(error.message || 'Could not start quest.', 'error');
  }
}

export function setupSpecialQuestRunnerListeners() {
  byId('special-quest-runner-close')?.addEventListener('click', () => hideModal('special-quest-runner-modal'));

  byId('special-quest-projector-toggle')?.addEventListener('click', () => {
    setProjectorMode(!isProjectorMode);
    renderRunner();
  });

  byId('special-quest-runner-controls')?.addEventListener('click', (event) => {
    const button = event.target.closest('.special-quest-action');
    if (button && !button.disabled && activeRun) void runAction(button.dataset.action);
  });

  byId('special-quest-recipient-list')?.addEventListener('change', (event) => {
    const input = event.target.closest('[data-recipient-id]');
    if (!input || !activeRun) return;
    const id = input.dataset.recipientId;
    const next = new Set(activeRun.finalRecipientIds || []);
    if (input.checked) next.add(id); else next.delete(id);
    activeRun.finalRecipientIds = [...next];
    renderRunner();
    // The list was redrawn: keep the keyboard on the same child.
    [...document.querySelectorAll('#special-quest-recipient-list [data-recipient-id]')].find((el) => el.dataset.recipientId === id)?.focus({ preventScroll: true });
  });

  byId('special-quest-select-all')?.addEventListener('click', () => {
    if (!activeRun) return;
    activeRun.finalRecipientIds = [...(activeRun.eligibleStudentIds || [])];
    renderRunner();
  });

  byId('special-quest-deselect-all')?.addEventListener('click', () => {
    if (!activeRun) return;
    activeRun.finalRecipientIds = [];
    renderRunner();
  });

  byId('special-quest-runner-undo')?.addEventListener('click', () => whileSaving(async () => {
    if (!activeEvent) return;
    await reverseQuestCompletion(activeEvent.id);
    activeRun = { ...activeRun, status: 'reversed' };
    showToast('Quest reward reversed.', 'success');
  }));

  byId('special-quest-runner-complete')?.addEventListener('click', () => whileSaving(async () => {
    const result = await completeQuestRun(activeEvent, { recipientIds: activeRun.finalRecipientIds });
    activeRun = { ...activeRun, status: 'completed', finalRecipientIds: result.recipientIds };
    playWinnerFanfare();
    showToast(`Quest complete! +${result.totalStars} Stars shared by ${recipientCountText(result.recipientIds.length)}!`, 'success');
  }));
}

// The teacher's own prompt appears only when "Show prompt on projector" was ticked in the planner.
function projectorPrompt(event) {
  const { prompt, showTextOnProjector } = event?.presentation || {};
  return (showTextOnProjector && prompt) || 'Work together as a class to complete the quest objective!';
}

/** Read-only projector surface: no action buttons, names or sentences are rendered. */
export function renderSpecialQuestProjector(container, event, run, previous = null) {
  if (!container) return;
  const type = normalizeQuestType(event?.type);
  const definition = QUEST_DEFINITIONS[type];
  const progress = run?.progress || {};
  container.innerHTML = questStageHtml({
    type,
    title: definition?.title || event?.type,
    prompt: projectorPrompt(event),
    progress,
    target: Number(progress.target || definition?.defaultTarget || 0),
    previous
  });
}
