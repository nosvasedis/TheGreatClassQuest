/**
 * The Guild Hall's header and the painted parts of the hall. Pure markup, no app state
 * (tests/guild-header.test.mjs, and the guidebook draws the same thing).
 *
 * The board is the shared race header (ui/tabs/questHeader.mjs) in its `.qh--guild` look;
 * colours, sizes and motion live in styles/guild_hall.css. The pictures come from tools/hall-art/render.py.
 */
import { guildIconHtml } from '../guildIcons.mjs';
import { questHeaderHtml } from './questHeader.mjs';

/** The hall's own coat of arms: a shield quartered in the four guilds' colours. */
const CREST = guildIconHtml('crest', 'gh-arms');

/** A hanging lantern with a star for a flame. `side` picks its place on the header board. */
export function lanternHtml(side = '') {
    return `<span class="gh-lantern${side ? ` gh-lantern--${side}` : ''}" aria-hidden="true"></span>`;
}

/** The painted arch, window and pillars a banner hangs in (assets/guild-hall/bay-*.avif). */
export function bayHtml() {
    return '<span class="gh-bay" aria-hidden="true"></span>';
}

/** The crystal flask, drawn over the light inside it. */
export function flaskHtml() {
    return '<span class="gh-vial__glass" aria-hidden="true"></span>';
}

/** Candles floating under the ceiling: left %, top rem, size, seconds per bob. */
const CANDLES = [[3.4, 0.4, 0.86, 7], [22.6, 0.9, 0.72, 8.5], [27, -0.2, 0.95, 7.8], [48.2, 0.2, 0.95, 8.2], [52, 1.1, 0.7, 7.2], [73, -0.2, 0.95, 9], [77.3, 0.8, 0.72, 7.6], [96.6, 0.4, 0.86, 8.8]];
export function candlesHtml() {
    return `<div class="gh-candles" aria-hidden="true">${CANDLES.map(([x, y, s, d], i) => `<i style="left:${x}%;top:${y}rem;--s:${s};--d:${d}s;--dl:${-i * 1.7}s"></i>`).join('')}</div>`;
}

/**
 * The header board. `chapter` = { name, days, frozen }, `wheel`, `stats`, `herald`, `payout`
 * and `info` are ready markup from ui/tabs/guilds.js (their ids and hooks are used elsewhere).
 */
export function guildHeaderHtml({ chapterName = '', frozen = false, wheel = '', stats = '', herald = '', payout = '', info = '' }) {
    const when = `<div class="gh-chapter" data-gh="chapter">${frozen ? `
            <span class="gh-chapter__dial gh-chapter__dial--frozen" aria-hidden="true">${guildIconHtml('snow')}</span>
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
    return board.replace('</header>', `${lanternHtml('l')}${lanternHtml('r')}</header>`);
}
