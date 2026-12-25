// features/parent/touch.js: every press in the Family Portal answers the finger. Warm light opens
// from the exact spot that was touched, and a phone that can will give one tiny tap back. The
// press itself (sinking and springing back) is CSS, and its sound is the app's own (utils/sound/taps.js).

export const PRESSABLE = [
    '.fp-btn', '.fp-chip', '.fp-coin', 'button.fp-answer', '.fp-tile', '.fp-copy', '.fp-write', '.fp-envelope', '.fp-item', '.fp-shelf',
    '.fp-tip-chip', '.fp-topic', '.fp-send', '.fp-link', '.fp-lang-sheet__opt', '.fp-idea__done', '.fp-idea > summary', '.fp-fold > summary'
].join(',');

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function light(host, x, y) {
    const box = host.getBoundingClientRect();
    const reach = Math.hypot(Math.max(x - box.left, box.right - x), Math.max(y - box.top, box.bottom - y));
    const glow = document.createElement('span');
    glow.className = 'fp-touch';
    glow.setAttribute('aria-hidden', 'true');
    glow.innerHTML = `<i style="left:${Math.round(x - box.left)}px;top:${Math.round(y - box.top)}px;--reach:${(reach / 20).toFixed(2)}"></i>`;
    host.append(glow);
    setTimeout(() => glow.remove(), 650);
}

export function wireTouch(screen) {
    screen?.addEventListener('pointerdown', (event) => {
        if (event.button || calm()) return;
        const host = event.target.closest?.(PRESSABLE);
        if (host && !host.disabled) light(host, event.clientX, event.clientY);
    }, { passive: true });
    screen?.addEventListener('click', (event) => {
        // Only a finger that really pressed, never a scroll that began on a button.
        if (!event.isTrusted || event.pointerType !== 'touch' || calm()) return;
        if (event.target.closest?.(`${PRESSABLE}, .fp-nav__btn, .fp-pet`)) navigator.vibrate?.(9);
    });
}
