// templates/index.js

import { getLoadingHTML, initLoadingAtmosphere, initLoadingTips } from './loading.js';
import { authHTML } from './auth.js';
import { setupHTML } from './setup.js';
import { appHTML } from './app/index.js';
import { roleShellsHTML } from './roles.js';
import { allModalsHTML } from './modals/index.js';

// The plan screen's empty frame; ui/planScreen.js fills it the first time it is needed.
const planShell = '<div id="subscribe-screen" class="hidden"></div>';

export function injectHTML() {
    document.getElementById('app-root').innerHTML =
        getLoadingHTML() +
        authHTML +
        planShell +
        setupHTML +
        appHTML +
        roleShellsHTML +
        allModalsHTML;

    // Randomize the sky scene so each loading feels fresh
    initLoadingAtmosphere();

    // Start rotating fun tips on the loading screen
    initLoadingTips();
}
