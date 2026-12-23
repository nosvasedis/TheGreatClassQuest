// ui/confirmLook.mjs
// Pure: how the shared question card (ui/modals/base.js#showModal) dresses itself for a title.
//   danger     something is lost: rose, the safe button is the calm one
//   milestone  a gift to the class: gold
//   default    everything else: violet

const LOOKS = [
    [/Milestone!$/, 'milestone', 'fa-star'],
    [/Delete|Purge/, 'danger', 'fa-trash-can'],
    [/Reset/, 'danger', 'fa-rotate-left'],
    [/Remove|Suspend/, 'danger', 'fa-triangle-exclamation'],
    [/Story/, 'default', 'fa-book-open'],
    [/Promise/i, 'default', 'fa-fire'],
    [/School year/i, 'default', 'fa-door-open'],
    [/Subscription/, 'default', 'fa-circle-info'],
];

/** @returns {{tone: 'default'|'danger'|'milestone', icon: string}} icon is a Font Awesome solid name. */
export function confirmLook(title) {
    const words = String(title ?? '');
    const found = LOOKS.find(([rule]) => rule.test(words));
    return found ? { tone: found[1], icon: found[2] } : { tone: 'default', icon: 'fa-question' };
}
