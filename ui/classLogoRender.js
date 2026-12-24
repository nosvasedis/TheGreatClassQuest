// ui/classLogoRender.js
// Single lazy loader & renderer for all 401 custom Great Class Quest class logo SVGs
// (ui/classIcons/index.mjs). First-paint bundle stays lean: elements render with
// data-gcq-logo="<emoji>" and upgrade in place as soon as the lazy pack arrives.

let iconMod = null;
let loadPromise = null;
let scheduled = false;

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/** Upgrade every [data-gcq-logo] node currently in the DOM to its custom SVG. */
export function upgradeClassLogos(root = document) {
    if (!iconMod || !root?.querySelectorAll) return;
    for (const el of root.querySelectorAll('[data-gcq-logo]')) {
        if (el.querySelector('svg.gcq-cico')) continue;
        const logo = el.getAttribute('data-gcq-logo');
        const svg = iconMod.classIconSvg(logo);
        if (svg) el.innerHTML = svg;
    }
}

/** Lazily load ui/classIcons/index.mjs once and auto-upgrade every logo on screen. */
export function loadClassIcons() {
    if (iconMod) return Promise.resolve(iconMod);
    if (!loadPromise) {
        loadPromise = import('./classIcons/index.mjs').then((mod) => {
            iconMod = mod;
            if (typeof document !== 'undefined') upgradeClassLogos(document);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('gcq:class-icons-ready'));
            }
            return mod;
        }).catch((error) => {
            console.warn('Class icons could not be loaded:', error);
            loadPromise = null;
            return null;
        });
    }
    return loadPromise;
}

function scheduleLoad() {
    if (iconMod || scheduled || typeof window === 'undefined') return;
    scheduled = true;
    const run = () => { loadClassIcons(); };
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 2000 });
    } else {
        setTimeout(run, 180);
    }
}

/**
 * Returns HTML for a class logo: our custom storybook SVG once loaded, or the escaped
 * emoji wrapped with data-gcq-logo so it auto-upgrades seamlessly the instant the pack lands.
 */
export function classLogoHtml(logo, { className = 'gcq-cico', fallback = '📚' } = {}) {
    const raw = String(logo || fallback);
    if (iconMod) {
        const svg = iconMod.classIconSvg(raw, { className });
        if (svg) return `<span class="gcq-clogo" data-gcq-logo="${esc(raw)}">${svg}</span>`;
    } else {
        scheduleLoad();
    }
    return `<span class="gcq-clogo" data-gcq-logo="${esc(raw)}">${esc(raw)}</span>`;
}

/**
 * Paint a class logo directly inside an existing DOM element (e.g. header pill, setup preview,
 * bounty badge). Keeps the exact text fallback until the SVG chunk finishes loading.
 */
export function paintClassLogo(el, logo, { className = 'gcq-cico', fallback = '📚' } = {}) {
    if (!el) return;
    const raw = String(logo || fallback);
    el.setAttribute('data-gcq-logo', raw);
    if (iconMod) {
        const svg = iconMod.classIconSvg(raw, { className });
        if (svg) {
            el.innerHTML = svg;
            return;
        }
    } else {
        scheduleLoad();
    }
    el.textContent = raw;
}

/** Return the raw SVG markup for a class logo if loaded (null otherwise). */
export function getClassLogoSvgSync(logo, { className = 'gcq-cico' } = {}) {
    if (!iconMod) {
        scheduleLoad();
        return null;
    }
    return iconMod.classIconSvg(String(logo || ''), { className });
}
