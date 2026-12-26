// The dock is present on the sign-in page too. Keep the village, weather
// cards and teacher tools out of its dependency graph until a phone needs them.
import * as state from '../state.js';

let home;
let loading;

function needsHome() {
    return document.body.classList.contains('gcq-mobile')
        && (state.get('currentUserId') || document.querySelector('#app-screen:not(.hidden)'));
}

export function renderMobileHome() {
    if (!needsHome()) return;
    if (home) return home.renderMobileHome();
    if (loading) return;
    loading = import('./home.js').then((module) => {
        if (!needsHome()) return;
        module.initMobileHome();
        home = module;
    }).catch((error) => console.warn('Mobile home failed to load:', error))
        .finally(() => { loading = null; });
}

export function initMobileHome() {
    state.subscribe('currentUserId', renderMobileHome);
    renderMobileHome();
}
