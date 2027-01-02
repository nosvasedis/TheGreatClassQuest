/**
 * Load config.json for each school deployment.
 * Local development may fall back to the hardcoded default config, but hosted
 * school deployments must provide config.json so they never connect to the
 * wrong Firebase project by accident.
 */

import { setupQuestCursor } from './ui/questCursor.js';
import { isChunkLoadError, recoverFromStaleBuild, startAppUpdates } from './ui/appUpdate.js';
import { setupQuestTips } from './ui/questTips.js';

setupQuestCursor();
setupQuestTips();
window.__GCQ_BUILD_ID__ = typeof __GCQ_BUILD_ID__ === 'string' ? __GCQ_BUILD_ID__ : 'development';

function logRuntimeFailure(label, error) {
    if (import.meta.env?.DEV) {
        console.error(label, error);
        return;
    }
    console.error(label, {
        name: String(error?.name || 'Error').slice(0, 80),
        code: String(error?.code || '').slice(0, 80)
    });
}

window.addEventListener('error', (event) => {
    logRuntimeFailure('GCQ runtime error', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event.reason)) void recoverFromStaleBuild();
    logRuntimeFailure('GCQ unhandled promise rejection', event.reason);
});

// Vite fires this when a lazy chunk or its preloads fail. The error still reaches the
// caller, so each feature keeps its own fallback; ui/appUpdate.js offers the new version.
window.addEventListener('vite:preloadError', (event) => {
    if (isChunkLoadError(event.payload)) void recoverFromStaleBuild();
});

function isLocalHost() {
  const host = window.location.hostname;
  return (
        window.location.protocol === 'file:' ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host.endsWith('.local')
  );
}

function renderConfigRequiredScreen() {
    const root = document.getElementById('app-root');
    if (!root) return;

    root.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-6" style="background: linear-gradient(135deg, #a8e0ff 0%, #8ee3f8 100%);">
            <div class="w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl border border-sky-100 p-8 md:p-10 text-center">
                <div class="w-20 h-20 mx-auto mb-5 rounded-[1.5rem] bg-sky-100 text-sky-600 flex items-center justify-center text-4xl">
                    <i class="fas fa-school-circle-exclamation"></i>
                </div>
                <h1 class="font-title text-4xl text-sky-700 mb-3">This School Site Is Not Configured Yet</h1>
                <p class="text-gray-600 text-lg leading-relaxed mb-6">
                    This hosted school site is missing its generated <code>config.json</code>, so GCQ stopped before connecting to the wrong Firebase school.
                </p>
                <div class="text-left bg-sky-50 border border-sky-100 rounded-2xl p-5 text-sm text-slate-700">
                    <p class="font-semibold text-sky-800 mb-2">Fix in your hosting provider:</p>
                    <p>Add the required school environment variables or GitHub Actions secrets, redeploy, and let the build create <code>config.json</code>.</p>
                    <p class="mt-3">Required vars: <code>GCQ_FIREBASE_API_KEY</code>, <code>GCQ_FIREBASE_AUTH_DOMAIN</code>, <code>GCQ_FIREBASE_PROJECT_ID</code>, <code>GCQ_FIREBASE_APP_ID</code>, plus the other school config values from the onboarding console.</p>
                </div>
            </div>
        </div>
    `;
}

function applyRuntimeConfig(c) {
    const firebase = c?.firebaseConfig || c;
    if (!firebase?.apiKey || !firebase?.projectId || !firebase?.appId) return false;
    window.__GCQ_FIREBASE_CONFIG__ = firebase;
    if (c.billingBaseUrl) window.__GCQ_BILLING_BASE_URL__ = c.billingBaseUrl;
    if (c.billingSchoolId) window.__GCQ_BILLING_SCHOOL_ID__ = c.billingSchoolId;
    if (c.functionsRegion) window.__GCQ_FIREBASE_FUNCTIONS_REGION__ = c.functionsRegion;
    if (c.appCheckSiteKey) window.__GCQ_APP_CHECK_SITE_KEY__ = c.appCheckSiteKey;
    if (c.aiTextConfig) window.__GCQ_AI_TEXT_CONFIG__ = c.aiTextConfig;
    if (c.certificateImageProxyUrl) window.__GCQ_CERTIFICATE_IMAGE_PROXY_URL__ = c.certificateImageProxyUrl;
    return true;
}

async function bootApplication() {
    if (isLocalHost()) {
        await import('./app.js');
        await import('./mobile/index.js');
        return;
    }

    let configLoaded = false;
    try {
        const response = await fetch(`./config.json?v=${encodeURIComponent(window.__GCQ_BUILD_ID__)}`, {
            cache: 'no-store',
        });
        if (response.ok) configLoaded = applyRuntimeConfig(await response.json());
    } catch (error) {
        console.warn('GCQ runtime configuration could not be loaded:', error);
    }

    if (!configLoaded) {
        renderConfigRequiredScreen();
        return;
    }
    await import('./app.js');
    await import('./mobile/index.js');
}

async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (isLocalHost()) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        return;
    }

    await startAppUpdates();
}

void bootApplication();
const register = () => void registerServiceWorker().catch((error) => console.warn('Service worker registration failed:', error));
// On a controlled navigation the next worker may already be waiting. Don't leave
// its handoff behind unrelated images, the load event, or an idle callback.
if (navigator.serviceWorker?.controller && !isLocalHost()) register();
else window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(register, { timeout: 5000 });
    else setTimeout(register, 3000);
}, { once: true });
