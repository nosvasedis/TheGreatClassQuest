// Hero Campfire "gathering" veil (initial bundle; keep it small). It appears the instant the teacher taps
// Gather, so the projector shows the fire is on its way while the lesson, words and promises load.
// When the scene is ready underneath, the leaves part. Transform/opacity only.

const STEPS = [
    ['words', 'Gathering tonight’s words'],
    ['seats', 'Finding a seat for every hero'],
    ['fire', 'Waking the embers']
];
const SLOW_LINE = 'The fire is taking its time. Almost there…';
// Dark leaves close over the screen and part again: four scalloped layers a side, one flat path each.
const LEAVES = [[560, '#2a3578'], [430, '#1f2861'], [300, '#161d4b'], [170, '#0e1338']].map(([edge, fill], n) => {
    let d = 'M0 -40H' + edge;
    // Fir branches, one under the other: out and down to a tip, then back in under it.
    for (let i = 0, y = -40; y < 860; i++) {
        const drop = 92 + 22 * Math.sin(i * 1.9 + n * 2), out = 74 + 24 * Math.sin(i * 2.7 + n), back = out - 6 * Math.cos(i + n);
        d += 'q' + (out * 0.25).toFixed(0) + ' ' + (drop * 0.7).toFixed(0) + ' ' + out.toFixed(0) + ' ' + drop.toFixed(0) + 'q' + (-back * 0.6).toFixed(0) + ' 8 ' + (-back).toFixed(0) + ' -12';
        y += drop - 12;
    }
    return '<svg viewBox="0 0 640 800" preserveAspectRatio="none" style="--n:' + n + '"><path fill="' + fill + '" d="' + d + 'H0Z"/></svg>';
}).join('');
const LANTERN = '<svg class="cf-veil__lantern" viewBox="0 0 120 260"><path d="M60 -500V118" stroke="#d49a55" stroke-width="4"/><path d="M42 128q18-26 36 0" fill="none" stroke="#d49a55" stroke-width="5"/>' +
    '<rect x="24" y="142" width="72" height="92" rx="26" fill="#3b4490"/><g class="cf-veil__lit"><rect x="24" y="142" width="72" height="92" rx="26" fill="#ffc451"/><ellipse cx="60" cy="194" rx="25" ry="34" fill="#fff2b4"/><path d="M61 168c13 17 18 24 13 35-6 11-24 10-28-2-3-13 13-18 15-33Z" fill="#ff8a3a"/></g>' +
    '<rect x="30" y="126" width="60" height="19" rx="8" fill="#b4552c"/><rect x="30" y="229" width="60" height="19" rx="8" fill="#b4552c"/></svg>';

/** Pure markup (also used by the preview studio). */
export function campfireVeilMarkup({ held = false, step = 'words' } = {}) {
    const at = Math.max(0, STEPS.findIndex(([key]) => key === step));
    return '<div class="cf-veil__leaves" aria-hidden="true">' + LEAVES + '</div><div class="cf-veil__leaves is-right" aria-hidden="true">' + LEAVES + '</div>' +
        '<div class="cf-veil__body"><span class="cf-veil__glow" aria-hidden="true"></span><span class="cf-veil__swing" aria-hidden="true">' + LANTERN + '</span>' +
        '<h2 class="cf-veil__title">' + (held ? 'Relighting our fire…' : 'Gather round…') + '</h2>' +
        '<p class="cf-veil__step" aria-live="polite">' + STEPS[at][1] + '</p></div>' +
        '<button type="button" class="cf-veil__cancel" data-veil-cancel>Not now</button>';
}

/**
 * Show the veil at once. `step(key)` turns the lantern up; `lift()` parts the leaves over the scene;
 * `cancel` (Not now / Esc) calls onCancel and removes it.
 */
export function showCampfireVeil({ held = false, onCancel = () => {} } = {}) {
    document.querySelector('.cf-veil')?.remove();
    const el = document.createElement('div');
    el.className = 'cf-veil';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', 'Opening the Hero Campfire');
    el.innerHTML = campfireVeilMarkup({ held });
    document.body.append(el);
    const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    let gone = false, cancelled = false, current = 0;
    const slow = setTimeout(() => { if (!gone) el.querySelector('.cf-veil__step').textContent = SLOW_LINE; }, 7000);
    const remove = () => { if (gone) return; gone = true; clearTimeout(slow); document.removeEventListener('keydown', onKey, true); };
    const cancel = () => { if (gone) return; cancelled = true; remove(); el.remove(); onCancel(); };
    function onKey(event) { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); cancel(); } }
    document.addEventListener('keydown', onKey, true);
    el.querySelector('[data-veil-cancel]').onclick = cancel;
    el.querySelector('[data-veil-cancel]').focus({ preventScroll: true });
    return {
        step(key) {
            const at = STEPS.findIndex(([k]) => k === key);
            if (gone || at < current) return;
            current = at;
            el.querySelector('.cf-veil__step').textContent = STEPS[at][1];
            el.dataset.light = at;
        },
        /** Part once whatever is underneath has had a frame to paint. */
        lift() {
            if (gone) return;
            remove();
            if (reduced) { el.remove(); return; }
            requestAnimationFrame(() => requestAnimationFrame(() => {
                el.classList.add('is-lifting');
                setTimeout(() => el.remove(), 950);
            }));
        },
        get cancelled() { return cancelled; }
    };
}
