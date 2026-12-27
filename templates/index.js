// templates/index.js

import { getLoadingHTML, initLoadingAtmosphere, initLoadingTips, takeOverHeldScene } from './loading.js';
import { authHTML } from './auth.js';
import { setupHTML } from './setup.js';
import { appHTML } from './app/index.js';
import { roleShellsHTML } from './roles.js';
import { allModalsHTML } from './modals/index.js';

// The plan screen's empty frame; ui/planScreen.js fills it the first time it is needed.
const planShell = '<div id="subscribe-screen" class="hidden"></div>';

export function injectHTML() {
    // After an update the old version's scene is still up (index.html). It has the loading screen's own id, for its
    // styles: behind the living one in the page, it is never the one found.
    const held = document.getElementById('gcq-held-scene');
    if (held) document.body.append(held);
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
    takeOverHeldScene();

    // Start rotating fun tips on the loading screen
    initLoadingTips();
}
