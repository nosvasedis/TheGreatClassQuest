/**
 * specialQuestView.mjs: pure markup and state rules for the Special Quest window
 * (ui/modals/specialQuest.js). Also used by the guidebook capture, so the two never drift.
 * Each quest shape has its own board: gems, shields, chain links, sketch steps, story pages.
 */
import { escapeHtml as esc } from '../../utils/html.mjs';

export const QUEST_ICONS = Object.freeze({
  vocabulary_vault: '/assets/ceremony/quest-vocabulary-vault.svg',
  grammar_guardians: '/assets/ceremony/quest-grammar-guardians.svg',
  unbroken_chain: '/assets/ceremony/quest-unbroken-chain.svg',
  scribes_sketch: '/assets/ceremony/quest-scribes-sketch.svg',
  five_sentence_saga: '/assets/ceremony/quest-five-sentence-saga.svg'
});

export const questIcon = (type) => QUEST_ICONS[type] || QUEST_ICONS.vocabulary_vault;

const BOARDS = {
  vocabulary_vault: { heading: 'Vault Gems Collected', unit: 'Gems' },
  grammar_guardians: { heading: 'Grammar Runes Restored', unit: 'Rescued' },
  unbroken_chain: { heading: 'Active Turn Chain', unit: 'Links' },
  scribes_sketch: { heading: 'Scribe Checklist', unit: 'Steps' },
  five_sentence_saga: { heading: 'Storybook Saga', unit: 'Sentences' }
};

const SKETCH_STEPS = [
  { icon: 'fa-ear-listen', name: 'Listen' },
  { icon: 'fa-pencil', name: 'Sketch' },
  { icon: 'fa-palette', name: 'Add details' },
  { icon: 'fa-eye', name: 'Reveal & describe' }
];

/**
 * Where a run stands: 'active' (still playing), 'ready' (goal reached, reward not given yet),
 * 'completed' (reward given), 'reversing' (undo begun, not finished)
 * or 'reversed' (reward taken back).
 * Reaching the goal is NOT completing: the teacher still presses Complete Quest.
 */
export function questRunPhase(run) {
  if (run?.status === 'completed') return 'completed';
  if (run?.status === 'reversing') return 'reversing';
  if (run?.status === 'reversed') return 'reversed';
  return run?.progress?.completed ? 'ready' : 'active';
}

/** The server's copy of a run, keeping the children the teacher has ticked on this screen. */
export function mergeRunUpdate(localRun, serverRun) {
  if (!serverRun) return localRun;
  // Once the reward is being given the saved list is the only one that counts.
  if (serverRun.status !== 'active' || serverRun.rewardSummary?.startedPaying) return { ...serverRun };
  return { ...serverRun, finalRecipientIds: localRun?.finalRecipientIds ?? serverRun.finalRecipientIds };
}

/** Which pieces of the board are lit, in order. */
export function litPieces(type, progress = {}, target = 0) {
  if (type === 'scribes_sketch') {
    const done = new Set(progress.completedSteps || []);
    return SKETCH_STEPS.map((_, i) => done.has(i));
  }
  const current = Number(progress.current || 0);
  return Array.from({ length: Math.max(0, target) }, (_, i) => i < current);
}

const GEM_SVG = '<svg viewBox="0 0 40 38" aria-hidden="true"><path class="spq-fill" d="M10 4h20l8 11-18 20L2 15z"/><path class="spq-light" d="M10 4h20l-4 11H14z"/><path class="spq-shade" d="M26 15h12L20 35z"/><path class="spq-edge" d="M10 4h20l8 11-18 20L2 15zM2 15h36M14 15l6 20 6-20M10 4l4 11 6-11 6 11 4-11"/></svg>';
const SHIELD_SVG = '<svg viewBox="0 0 40 42" aria-hidden="true"><path class="spq-fill" d="M20 2 36 8v12c0 10-7 16-16 20C11 36 4 30 4 20V8z"/><path class="spq-shade" d="M20 2 36 8v12c0 10-7 16-16 20z"/><path class="spq-edge" d="M20 2 36 8v12c0 10-7 16-16 20C11 36 4 30 4 20V8z"/><path class="spq-mark" d="m12 20 6 6 11-12"/></svg>';

function pieceClass(name, lit, isNew) {
  return `spq-piece ${name}${lit ? ' is-lit' : ''}${isNew ? ' is-new' : ''}`;
}

/**
 * The quest's board. `previous` = the lit pieces last time it was drawn (only the piece that
 * has just been won pops). `stage` = the class is watching: sentences stay on the teacher's side.
 */
export function questBoardHtml(type, progress = {}, target = 0, { previous = null, stage = false } = {}) {
  const board = BOARDS[type];
  if (!board) return '';
  const lit = litPieces(type, progress, target);
  const count = lit.filter(Boolean).length;
  const fresh = lit.map((on, i) => Boolean(on && previous && !previous[i]));
  let pieces;

  if (type === 'scribes_sketch') {
    pieces = SKETCH_STEPS.map((step, i) => `
      <li class="${pieceClass('spq-step', lit[i], fresh[i])}">
        <i class="fas ${lit[i] ? 'fa-check' : step.icon} spq-step__icon" aria-hidden="true"></i>
        <span class="spq-step__name">${esc(step.name)}</span>
        <span class="sr-only">${lit[i] ? 'done' : 'to do'}</span>
      </li>`).join('');
  } else if (type === 'five_sentence_saga') {
    pieces = lit.map((on, i) => {
      const text = stage ? '' : (progress.sentences?.[i] || '');
      const line = on ? (text ? esc(text) : '<i class="fas fa-check" aria-hidden="true"></i><span class="sr-only">written</span>') : '<span class="spq-page__lines" aria-hidden="true"></span><span class="sr-only">still blank</span>';
      return `<li class="${pieceClass('spq-page', on, fresh[i])}"><b class="spq-page__no">${i + 1}</b><span class="spq-page__text">${line}</span></li>`;
    }).join('');
  } else {
    const name = { vocabulary_vault: 'spq-gem', grammar_guardians: 'spq-shield', unbroken_chain: 'spq-link' }[type];
    const art = { vocabulary_vault: GEM_SVG, grammar_guardians: SHIELD_SVG, unbroken_chain: '' }[type];
    pieces = lit.map((on, i) => `<li class="${pieceClass(name, on, fresh[i])}" aria-hidden="true">${art}</li>`).join('');
  }

  const best = type === 'unbroken_chain'
    ? `<span class="spq-board__best"><i class="fas fa-trophy" aria-hidden="true"></i> Best chain: ${Math.max(Number(progress.best) || 0, count)}</span>`
    : '';
  return `
    <section class="spq-board${stage ? ' spq-board--stage' : ''}${target > 16 ? ' spq-board--many' : ''}">
      <div class="spq-board__head">
        <span class="spq-board__title">${board.heading}</span>
        ${best}
        <span class="spq-board__count">${count} / ${target} ${board.unit}</span>
      </div>
      <ul class="spq-pieces">${pieces}</ul>
    </section>`;
}

const ACTIONS = {
  vocabulary_vault: [['increment', 'fa-gem', 'Add Word Gem']],
  grammar_guardians: [['increment', 'fa-shield-halved', 'Rescued Sentence']],
  unbroken_chain: [['success', 'fa-link', 'Successful Turn'], ['break', 'fa-link-slash', 'Chain Broke']],
  scribes_sketch: SKETCH_STEPS.map((step, i) => [JSON.stringify({ step: i }), step.icon, `Step ${i + 1}: ${step.name}`]),
  five_sentence_saga: [['next', 'fa-feather', 'Submit Sentence']]
};

/** The teacher's buttons, or the line that says what to do now. */
export function questControlsHtml(type, phase, progress = {}) {
  if (phase === 'ready') {
    return '<p class="spq-note spq-note--ready"><i class="fas fa-flag-checkered" aria-hidden="true"></i><span><b>Goal reached!</b> Check the children below, then press Complete Quest.</span></p>';
  }
  if (phase === 'completed') {
    return '<p class="spq-note spq-note--done"><i class="fas fa-award" aria-hidden="true"></i><span><b>Quest complete!</b> Every chosen child has the reward.</span></p>';
  }
  if (phase === 'reversing') {
    return '<p class="spq-note"><i class="fas fa-rotate-left" aria-hidden="true"></i><span><b>The undo is not finished.</b> Press Finish Undo to take back the rest of the reward.</span></p>';
  }
  if (phase === 'reversed') {
    return '<p class="spq-note"><i class="fas fa-rotate-left" aria-hidden="true"></i><span><b>Undone.</b> The Stars and Gold were taken back.</span></p>';
  }
  const done = new Set(progress.completedSteps || []);
  return (ACTIONS[type] || ACTIONS.vocabulary_vault).map(([action, icon, label], i) => {
    const isDone = type === 'scribes_sketch' && done.has(i);
    return `<button type="button" class="special-quest-action spq-action${action === 'break' ? ' spq-action--quiet' : ''}" data-action="${esc(action)}"${isDone ? ' disabled' : ''}><i class="fas ${isDone ? 'fa-check' : icon}" aria-hidden="true"></i> ${esc(label)}</button>`;
  }).join('');
}

export function questRecipientHtml(student, { selected = false, locked = false } = {}) {
  const name = esc(student.name || 'Learner');
  const face = student.avatar
    ? `<img src="${esc(student.avatar)}" class="spq-hero__face" alt="" loading="lazy">`
    : `<span class="spq-hero__face" aria-hidden="true">${esc(String(student.name || 'Learner').slice(0, 2).toUpperCase())}</span>`;
  return `
    <label class="spq-hero${selected ? ' is-chosen' : ''}${locked ? ' is-locked' : ''}">
      <input type="checkbox" data-recipient-id="${esc(student.id)}" class="sr-only"${selected ? ' checked' : ''}${locked ? ' disabled' : ''}>
      ${face}
      <span class="spq-hero__name">${name}</span>
      <i class="fas fa-check spq-hero__tick" aria-hidden="true"></i>
    </label>`;
}

export const recipientCountText = (count) => `${count} ${count === 1 ? 'child' : 'children'}`;

/** What the class sees. No teacher buttons, no names, no sentences. */
export function questStageHtml({ type, title, prompt, progress = {}, target = 0, previous = null }) {
  const count = litPieces(type, progress, target).filter(Boolean).length;
  const percent = target ? Math.min(100, Math.round((count / target) * 100)) : 0;
  return `
    <section class="special-quest-projector${percent >= 100 ? ' is-won' : ''}" data-quest="${esc(type)}" role="region" aria-live="polite" aria-label="Special Quest Presentation">
      <span class="spq-stars" aria-hidden="true"></span>
      <span class="spq-medal spq-medal--stage"><img src="${esc(questIcon(type))}" alt=""></span>
      <h1>${esc(title)}</h1>
      <p class="spq-stage__prompt">${esc(prompt)}</p>
      ${questBoardHtml(type, progress, target, { previous, stage: true })}
      <div class="spq-track"><div class="spq-track__fill" style="width:${percent}%"></div></div>
      <p class="spq-stage__count">${percent >= 100 ? 'Quest goal reached!' : `${count} / ${target}`}</p>
    </section>`;
}
