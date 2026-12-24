// This week's story on Home opens and folds like a page: the paper runs down to its new length while
// the words that were hidden come up sentence by sentence, and folds back the same way.
// Used by features/home.js and mobile/home.js; looks in styles/home_village.css. Reduced motion just changes.

const OPEN_MS = 680;
const FOLD_MS = 460;
const EASE = 'cubic-bezier(.3, .75, .2, 1)';

const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const labels = { true: 'Fold the page', false: 'Read the whole page' };

/** Opens or folds the page the button belongs to. A press in the middle turns it round from where it is. */
export function turnStoryPage(button, open) {
    const card = button.closest('.hv-card');
    const page = card.querySelector('.hv-story');
    const from = page.getBoundingClientRect().height;
    page.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    card.classList.toggle('is-told', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = labels[open];
    if (!open) keepInView(card);
    if (calm() || typeof page.animate !== 'function') return;

    const to = page.getBoundingClientRect().height;
    const ms = open ? OPEN_MS : FOLD_MS;
    page.animate([{ height: `${from}px`, maxHeight: 'none' }, { height: `${to}px`, maxHeight: 'none' }], { duration: ms, easing: EASE });
    button.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
    if (!open) return;
    const top = page.getBoundingClientRect().top;
    // Sentence by sentence, as if the ink were just appearing.
    [...page.querySelectorAll('.dt-line')].map((line) => ({ line, box: line.getBoundingClientRect() })).filter(({ box }) => box.bottom - top > from * 0.72).slice(0, 14).forEach(({ line, box }, i) => line.animate(
        [{ opacity: box.top - top < from * 0.9 ? 0.4 : 0 }, { opacity: 1 }],
        { duration: 480, delay: 60 + i * 80, easing: 'ease-out', fill: 'backwards' }
    ));
}

/** A long page folded from its end would leave the teacher far below it: bring its top back. */
function keepInView(card) {
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
}
