// The Special Quest window. Filled by ui/modals/specialQuest.js; look: styles/special_quests.css.
export const specialQuestModalHTML = `
<div id="special-quest-runner-modal" class="fixed inset-0 bg-slate-950/70 z-[80] hidden flex items-center justify-center p-3 md:p-4">
  <div class="special-quest-runner pop-in" data-quest="vocabulary_vault" role="dialog" aria-modal="true" aria-labelledby="special-quest-runner-title">

    <header id="special-quest-runner-banner" class="spq-banner">
      <span class="spq-stars" aria-hidden="true"></span>
      <span class="spq-medal"><img id="special-quest-runner-badge-img" src="/assets/ceremony/quest-vocabulary-vault.svg" alt=""></span>
      <div class="spq-banner__words">
        <div class="spq-banner__tags">
          <span id="special-quest-runner-status" class="quest-status-chip quest-status-chip--active">Active</span>
          <span id="special-quest-runner-reward-badge" class="spq-reward"></span>
        </div>
        <h2 id="special-quest-runner-title" class="spq-banner__title">Special Quest</h2>
        <p id="special-quest-runner-instructions" class="spq-banner__line"></p>
      </div>
      <div class="spq-banner__tools">
        <button id="special-quest-projector-toggle" type="button" class="spq-glass" aria-label="Toggle Projector Mode">
          <i class="fas fa-expand"></i> <span>Projector</span>
        </button>
        <button id="special-quest-runner-close" type="button" class="spq-glass spq-glass--round" aria-label="Close">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </header>

    <!-- What the class sees -->
    <div id="special-quest-projector-view" class="spq-stage-host hidden"></div>

    <!-- What the teacher uses -->
    <div id="special-quest-runner-body" class="spq-body">
      <div class="spq-scroll">
        <div class="spq-goal">
          <div class="spq-goal__row">
            <span><i class="fas fa-bullseye" aria-hidden="true"></i> Quest Objective</span>
            <span id="special-quest-runner-count" class="spq-goal__count">0 / 0</span>
          </div>
          <div class="spq-track"><div id="special-quest-runner-progress" class="spq-track__fill" style="width: 0%"></div></div>
        </div>

        <div id="special-quest-runner-interactive"></div>

        <div id="special-quest-runner-saga" class="spq-saga hidden">
          <label for="special-quest-sentence"><i class="fas fa-feather" aria-hidden="true"></i> The next sentence</label>
          <textarea id="special-quest-sentence" maxlength="240" rows="2" placeholder="Write or speak the next sentence in the saga..."></textarea>
        </div>

        <div id="special-quest-runner-controls" class="spq-controls"></div>

        <section class="spq-heroes">
          <div class="spq-heroes__head">
            <div>
              <h3>Who took part?</h3>
              <p>Every child you tick receives the reward.</p>
            </div>
            <div class="spq-heroes__tools">
              <button id="special-quest-select-all" type="button">Select All</button>
              <button id="special-quest-deselect-all" type="button">Clear</button>
              <span id="special-quest-recipient-count" class="spq-heroes__count">0 children</span>
            </div>
          </div>
          <div id="special-quest-recipient-list" class="spq-hero-grid" aria-label="Quest reward recipients"></div>
        </section>
      </div>

      <footer class="spq-footer">
        <button id="special-quest-runner-undo" type="button" class="spq-undo" disabled>
          <i class="fas fa-rotate-left" aria-hidden="true"></i> Undo
        </button>
        <button id="special-quest-runner-complete" type="button" class="spq-complete" disabled>
          <i class="fas fa-award" aria-hidden="true"></i> Complete Quest
        </button>
      </footer>
    </div>
  </div>
</div>
`;
