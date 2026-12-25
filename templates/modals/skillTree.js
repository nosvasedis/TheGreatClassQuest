// templates/modals/skillTree.js: the Skill Tree window's shell.
// Its page and tree are drawn by ui/modals/skillTreeView.mjs into #skill-tree-stage, its land by skillTree.js.
export const skillTreeModalHTML = `
    <div id="skill-tree-modal" class="fixed inset-0 z-[90] flex items-center justify-center p-3 md:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="skill-tree-modal-title">
        <div id="skill-tree-modal-panel" class="skt pop-in" data-no-hero-face>
            <div id="skill-tree-land" class="skt-land" aria-hidden="true"></div>
            <div id="skill-tree-stage" class="skt-stage"></div>
            <button id="skill-tree-close-btn" type="button" class="skt-close" aria-label="Close the Skill Tree"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
    </div>
`;
