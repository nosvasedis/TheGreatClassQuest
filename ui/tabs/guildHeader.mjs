/**
 * The Guild Hall's header and the drawn parts of the hall. Pure markup, no app state
 * (tests/guild-header.test.mjs, and the guidebook draws the same thing).
 *
 * The board is the shared race header (ui/tabs/questHeader.mjs) in its `.qh--guild` look;
 * colours, sizes and motion live in styles/guild_hall.css.
 */
import { questHeaderHtml } from './questHeader.mjs';

/** A shield quartered in the four guilds' colours: the hall's own coat of arms. */
const CREST = `<svg viewBox="0 0 60 66" focusable="false">
    <path d="M30 3C40 9 48 10 56 9V32C56 48 46 57 30 63C14 57 4 48 4 32V9C12 10 20 9 30 3Z" fill="#f0b94a" stroke="#140d24" stroke-width="4" stroke-linejoin="round"/>
    <path d="M28 10V32H9V14C16 14.5 22 13 28 10Z" fill="#dc2626"/><path d="M32 10C38 13 44 14.5 51 14V32H32Z" fill="#1e50c8"/>
    <path d="M9 36H28V57C16 52 10 46 9 36Z" fill="#b45c12"/><path d="M32 36H51C50 46 44 52 32 57Z" fill="#c21d68"/>
    <path d="M13 18C18 18 22 17 25 15V19C21 21 17 22 13 22Z" fill="#fff" opacity=".4"/>
    <circle cx="30" cy="34" r="8.5" fill="#ffd65c" stroke="#140d24" stroke-width="3"/><path d="M30 28.800L31.7 32.300L35.5 32.800L32.7 35.500L33.4 39.300L30 37.500L26.6 39.300L27.3 35.500L24.5 32.800L28.3 32.300Z" fill="#8a3b06"/>
</svg>`;

/** A wall torch: iron cup, wooden stem and a two-tone flame. `side` picks its place on the board. */
export function torchHtml(side = '') {
    // The fire is its own picture behind the holder, so its flicker only moves a finished layer.
    return `<span class="gh-flame${side ? ` gh-flame--${side}` : ''}" aria-hidden="true"><svg class="gh-flame__fire" viewBox="0 0 36 68" focusable="false"><path d="M18 2C22 11 30 15 29 25C28 33 23 36 18 36C13 36 8 33 7 25C6 18 12 15 13 9C16 11 17 8 18 2Z" fill="#ff8a1f" stroke="#7a2503" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 15C20 20 24 22 23.5 27.500C23 32 21 34 18 34C15 34 12.5 32 12.5 27.500C12.5 23 17 21 18 15Z" fill="#ffe27a"/></svg><svg viewBox="0 0 36 68" focusable="false">
        <path d="M14 38H22L20 65H16Z" fill="#7a441d" stroke="#140d24" stroke-width="3" stroke-linejoin="round"/>
        <path d="M7 33H29L25 43H11Z" fill="#5a4e7c" stroke="#140d24" stroke-width="3" stroke-linejoin="round"/><path d="M11 36.500H22" stroke="#b9aee0" stroke-width="2" stroke-linecap="round"/>
    </svg></span>`;
}

/** The stone arch a banner hangs in; it stretches with its column (strokes keep their width). */
export function alcoveSvg() {
    return `<svg class="gh-alcove" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path class="gh-alcove__dark" d="M18 400V72Q60 22 150 12Q240 22 282 72V400Z"/>
        <path class="gh-alcove__glow" d="M30 400V78Q70 34 150 24Q230 34 270 78V400Z"/>
        <path class="gh-alcove__stone" d="M-14 400V62H-2Q50 6 150 -4Q250 6 302 62H314V400H284V78Q240 32 150 22Q60 32 16 78V400Z"/>
        <path class="gh-alcove__joints" d="M42 30L54 48M94 9L101 28M206 9L199 28M258 30L246 48M-14 130H16M-14 200H16M-14 270H16M-14 340H16M284 130H314M284 200H314M284 270H314M284 340H314"/>
        <path class="gh-alcove__lit" d="M8 60Q58 13 146 3M-6 80V124M292 80V124"/>
        <path class="gh-alcove__stone" d="M136 -10H164L159 30H141Z"/><path class="gh-alcove__stone" d="M-20 62H24V80H-20ZM276 62H320V80H276Z"/>
    </svg>`;
}

/** The potion bottle's glass, drawn over the liquid: outline, neck, cork and two shines. */
export function bottleSvg() {
    return `<svg class="gh-vial__glass" viewBox="0 0 84 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M29 3H55V17H29Z" fill="#b87a3c" stroke="#140d24" stroke-width="3.5" stroke-linejoin="round"/><path d="M34 8H47" stroke="#e8b878" stroke-width="3" stroke-linecap="round"/>
        <path d="M27 17H57V29Q79 31 79 50V114Q79 136 57 136H27Q5 136 5 114V50Q5 31 27 29Z" fill="none" stroke="#140d24" stroke-width="7" stroke-linejoin="round"/>
        <path d="M27 17H57V29Q79 31 79 50V114Q79 136 57 136H27Q5 136 5 114V50Q5 31 27 29Z" fill="#fff" fill-opacity=".06" stroke="#e4ecff" stroke-width="3" stroke-linejoin="round"/>
        <path d="M16 56V104" stroke="#fff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"/><path d="M16 114V118" stroke="#fff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"/>
        <path d="M60 55H71M64 76H71M60 97H71M64 118H71" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`;
}

/**
 * The header board. `chapter` = { name, days, frozen }, `wheel`, `stats`, `herald`, `payout`
 * and `info` are ready markup from ui/tabs/guilds.js (their ids and hooks are used elsewhere).
 */
export function guildHeaderHtml({ chapterName = '', frozen = false, wheel = '', stats = '', herald = '', payout = '', info = '' }) {
    const when = `<div class="gh-chapter" data-gh="chapter">${frozen ? `
            <span class="gh-chapter__dial gh-chapter__dial--frozen" aria-hidden="true"><i class="fas fa-snowflake"></i></span>
            <span class="gh-chapter__text"><span class="gh-chapter__name">Season frozen</span><span class="gh-chapter__kicker">Wakes with the school year</span></span>` : `
            <span class="gh-chapter__dial" data-gh="dial" aria-hidden="true"><span class="gh-chapter__days" data-gh="days"></span></span>
            <span class="gh-chapter__text"><span class="gh-chapter__name"><span data-gh="chapterName">${chapterName}</span> Chapter</span><span class="gh-chapter__kicker" data-gh="daysText">days left</span></span>`}
        </div>`;
    const board = questHeaderHtml({
        theme: 'guild',
        title: 'Guild Hall',
        kicker: 'Win the month, take the Crowns',
        crest: CREST,
        when,
        who: wheel,
        deck: frozen ? stats : `${payout}${info}${herald}${stats}`,
    });
    return board.replace('</header>', `${torchHtml('l')}${torchHtml('r')}</header>`);
}
