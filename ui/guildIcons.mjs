// The Guild Hall's own icons: small pictures drawn for The Great Class Quest (assets/guild-hall/icons/*.svg),
// used in the Hall, its windows and the Guild Spotlight instead of a stock icon font or emoji. Pure markup; the
// pictures hang on `.ghi--<name>` in styles/guild_icons.css, so each is painted once however often it is shown.

export const GUILD_ICONS = [
    'book', 'castle', 'class', 'climb', 'crest', 'crown', 'down', 'flag', 'gift', 'glory', 'growth', 'heroes',
    'horn', 'left', 'month', 'note', 'quill', 'right', 'scroll', 'search', 'shield', 'slip', 'snow', 'sparkle', 'speaker',
    'star', 'stats', 'stop', 'storm', 'trophy', 'unity', 'wheel', 'wind'
];

/** One icon, as tall as the words beside it unless a class says otherwise. */
export function guildIconHtml(name, className = '') {
    if (!GUILD_ICONS.includes(name)) throw new Error(`Unknown guild icon: ${name}`);
    return `<i class="ghi ghi--${name}${className ? ` ${className}` : ''}" aria-hidden="true"></i>`;
}

/** Glory's fleur, beside a number or the word. */
export const GLORY_ICON_HTML = guildIconHtml('glory');
