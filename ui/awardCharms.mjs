// The Award Stars' own icons: small pictures drawn for The Great Class Quest (assets/award-charms/*.svg),
// used instead of a stock icon font. Pure markup; the pictures hang on `.aw-charm--<name>` in
// styles/award_charms.css, so a cloud full of them costs one picture each, however many heroes there are.
// Virtues and star tiers keep their own sets (ui/powerIcons.mjs, ui/starTiers.mjs).

export const AWARD_CHARMS = [
    'today', 'month', 'total', 'sun', 'moon', 'cloud', 'star', 'heart', 'heart-rest', 'undo', 'crown', 'laurel', 'comet',
    'cake', 'gift', 'up', 'raincloud', 'suncloud', 'bolt', 'hourglass', 'podium', 'feather', 'shield',
    'makeup', 'no-lesson'
];

/** One icon, as tall as the words beside it unless a class says otherwise. */
export function charmHtml(name, className = '') {
    if (!AWARD_CHARMS.includes(name)) throw new Error(`Unknown award charm: ${name}`);
    return `<i class="aw-charm aw-charm--${name}${className ? ` ${className}` : ''}" aria-hidden="true"></i>`;
}
