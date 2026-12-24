// ui/confirmLook.mjs
// Pure: how the shared question card (ui/modals/base.js#showModal) dresses itself for a title.
//   danger     something is lost: rose, the safe button is the calm one
//   milestone  a gift to the class: gold
//   book-*     Story Weavers' own questions, bound like its storybooks (styles/story_windows.css)
//   default    everything else: violet

const LOOKS = [
    [/Milestone!$/, 'milestone', 'fa-star'],
    [/Delete|Purge/, 'danger', 'fa-trash-can'],
    [/Reset/, 'danger', 'fa-rotate-left'],
    [/Remove|Suspend/, 'danger', 'fa-triangle-exclamation'],
    [/^Start a New Story/, 'book-blank', 'fa-rotate-left'],
    [/^Finish this Storybook/, 'book-close', 'fa-book-bookmark'],
    [/Story/, 'default', 'fa-book-open'],
    [/Promise/i, 'default', 'fa-fire'],
    [/School year/i, 'default', 'fa-door-open'],
    [/Subscription/, 'default', 'fa-circle-info'],
];

/** @returns {{tone: 'default'|'danger'|'milestone'|'book-blank'|'book-close', icon: string}} icon is a Font Awesome solid name. */
export function confirmLook(title) {
    const words = String(title ?? '');
    const found = LOOKS.find(([rule]) => rule.test(words));
    return found ? { tone: found[1], icon: found[2] } : { tone: 'default', icon: 'fa-question' };
}
