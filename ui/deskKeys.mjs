// ui/deskKeys.mjs: Escape closes a desk window, but never throws away work.
// `hasWork()` says whether something is typed, chosen or being painted; then Escape does nothing
// and the teacher closes the window with its own buttons.

/** Pure: should this key close the window? */
export const escapeMayClose = ({ key, prevented = false, open, covered = false, hasWork = false }) =>
    key === 'Escape' && !prevented && open && !covered && !hasWork;

const wired = new Set();
const isOpen = (el) => Boolean(el) && !el.classList.contains('hidden');

/** Call it every time the window opens; it listens once. */
export function closeOnEscape(modalId, { close, hasWork = () => false }) {
    if (wired.has(modalId)) return;
    wired.add(modalId);
    document.addEventListener('keydown', (event) => {
        const modal = document.getElementById(modalId);
        if (event.key !== 'Escape' || !isOpen(modal)) return;
        const focus = document.activeElement;
        // Focus in another window means that window lies on top and answers for itself.
        const covered = Boolean(focus) && focus !== document.body && !modal.contains(focus)
            && isOpen(focus.closest('[id$="-modal"]'));
        if (!escapeMayClose({ key: event.key, prevented: event.defaultPrevented, open: true, covered, hasWork: hasWork(modal) })) return;
        event.preventDefault();
        close(modalId);
    });
}
