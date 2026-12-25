/**
 * The header of every tab but Home and Award Stars: a silk valance that comes out from under the sky's gold cord
 * and hangs from the same stars. Pure markup, no app state (previews and the guidebook draw it too).
 *
 *   questHeaderHtml({ theme, tab, title, kicker, month, league, archive, deck, when, who })
 *
 * Three places, one per swag: `when` (left) | `title` | `who` (right). `tab` is the tab's id: its own
 * drawn icon (ui/navIcons.mjs) is the brooch on the hem. `deck` (optional) hangs under the cloth on
 * gold cords: the tab's switches and doors. A tab without a month archive or a league gives its own
 * markup for those places: `when`, `who`. `hang` replaces the two tassels (the Guild Hall's lanterns).
 *
 * Cloth, hem and folds: ui/tabs/valance.mjs. Layout, colours and motion: styles/quest_header.css,
 * where a tab's look is a theme class, `.qh--<theme>`, that sets `--qh-*` tokens and nothing else.
 *
 * Live parts: setQuestHeaderMonth() for the month and its emblem, setQuestHeaderLeague()
 * for the league's icon. The league's words are written by ui/tabs/log.js
 * (updateAllLeagueSelectors) into `.league-bar__pick`, the same hook in both race tabs.
 */

import { charmHtml } from '../../features/homeCharms.mjs';
import { leagueSignHtml } from '../../features/questArt/leagueSigns.mjs';
import { navIconSvg } from '../navIcons.mjs';
import { tasselHtml, valanceHtml } from './valance.mjs';

/** One of the app's own small drawings, sized by the words beside it. */
export const headerCharm = (name) => charmHtml(name, { cls: 'qh-charm' });
export const chevron = (way, cls = '') => `<svg class="qh-chevron${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${{ left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7' }[way]}"/></svg>`;

/** A name with its picture: which class, which month, how many. `art`, `label` and `value` are ready markup. */
export const headerPlateHtml = ({ art, label, value, attrs = '' }) => `<div class="qh__plate"${attrs}>${art}<span class="qh__copy">${label}${value}</span></div>`;

export function questHeaderHtml({ theme, tab, title, titleId = '', kicker = '', month, league, archive, deck = '', when = '', who = '', hang = '' }) {
    return `<header class="qh qh--${theme}${deck ? ' qh--decked' : ''}">
        ${valanceHtml(theme)}
        ${hang || tasselHtml('l') + tasselHtml('r')}
        <div class="qh__title">
            ${kicker ? `<span class="qh__kicker">${kicker}</span>` : ''}
            <h2${titleId ? ` id="${titleId}"` : ''} class="font-title qh__name">${title}</h2>
        </div>
        <div class="qh__when">${when || `
            <div class="qh__month"${month.id ? ` id="${month.id}"` : ''}>
                <span class="qh__emblem" data-qh-emblem aria-hidden="true"></span>
                <span class="qh__copy"><span class="qh__label">${month.label}</span><span class="qh__value" id="${month.nameId}"></span></span>
            </div>
            <button type="button" id="${archive.id}" class="qh__quiet bubbly-button" title="${archive.title}">${headerCharm('hourglass')}<span>${archive.label}</span></button>`}
        </div>
        <div class="qh__who" role="group"${who ? '' : ' aria-label="Quest League"'}>${who || `
            <button type="button" id="${league.pickerId}" class="qh__pick bubbly-button" title="Choose a Quest League" aria-haspopup="dialog" aria-expanded="false">
                <span class="qh__league" data-qh-league aria-hidden="true">${leagueSignHtml()}</span>
                <span class="qh__copy"><span class="qh__label">Quest League</span><span class="league-bar__pick"><span class="league-bar__pick-name">Select a League</span>${chevron('down', 'league-bar__pick-caret')}</span></span>
            </button>
            <button type="button" id="${league.matchId}" class="qh__home bubbly-button hidden" title="Show the league for your selected class">${headerCharm('cottage')}<span>My class</span></button>`}
        </div>
        <span class="qh__brooch" aria-hidden="true">${navIconSvg(tab) || ''}</span>
        ${deck ? `<div class="qh__deck">${deck}</div>` : ''}
    </header>`;
}

/** Two-way switch for a deck. options: [{ id, icon, label, more }]; `more` gives way on narrow screens. */
export function questSwitchHtml(label, options) {
    return `<div class="qh-switch qh-hung" role="group" aria-label="${label}" style="--seg-i:0">
            <span class="qh-switch__thumb" aria-hidden="true"></span>
            ${options.map((o, i) => `<button type="button" id="${o.id}" class="qh-switch__btn${i ? '' : ' is-active'}" aria-pressed="${!i}">${headerCharm(o.icon)}<span>${o.label}${o.more ? `<span class="qh-switch__more"> ${o.more}</span>` : ''}</span></button>`).join('')}
        </div>`;
}

/** Writes the month (and its emblem) only when it changed, so the new one can arrive. */
export function setQuestHeaderMonth(nameEl, monthName, emblemHtml = '') {
    if (!nameEl || nameEl.textContent === monthName) return false;
    nameEl.innerHTML = '<span class="qh__fresh"></span>';
    nameEl.firstChild.textContent = monthName;
    const emblem = nameEl.closest('.qh')?.querySelector('[data-qh-emblem]');
    if (emblem) emblem.innerHTML = emblemHtml;
    return true;
}

/** The league's own sign on the picker (its definition's `pickerIcon`); a shield while none is chosen. */
export function setQuestHeaderLeague(pickerBtn, iconName) {
    const slot = pickerBtn?.querySelector('[data-qh-league]');
    const next = iconName || 'fa-shield-halved';
    if (!slot || slot.dataset.qhLeague === next) return false;
    slot.dataset.qhLeague = next;
    slot.innerHTML = leagueSignHtml(next);
    return true;
}
