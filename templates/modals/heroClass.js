// templates/modals/heroClass.js: the shell of the window where a hero gets a class.
// ui/modals/heroClassView.mjs draws the choice, the welcome and the "already chosen" page into #hcp-stage.
export const heroClassModalsHTML = `
    <div id="hero-class-select-modal" class="fixed inset-0 z-[95] flex items-center justify-center p-3 md:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="hcp-title">
        <div id="hcp-panel" class="hcp pop-in" data-no-hero-face>
            <div id="hcp-land" class="htr-land" aria-hidden="true"></div>
            <div id="hcp-stage" class="hcp-stage"></div>
            <button type="button" id="hcp-close-btn" class="hcp-close" data-hcp="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
    </div>
`;
