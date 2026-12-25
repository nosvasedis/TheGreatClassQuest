/**
 * The race header: one board that carries a race tab's title, month, league choice and
 * archive. Pure markup, no app state (previews and the guidebook draw the same thing).
 *
 *   questHeaderHtml({ theme, title, kicker, month, league, archive, crest, deck })
 *
 * Three slots sit on one outline: `when` (month + archive) | `title` | `who` (league).
 * Two are optional: `crest` (a jewel on the board's crown) and `deck` (a second row that
 * hangs under the board: the tab's switches and doors). A tab without a month archive or a
 * league gives its own markup for those slots: `when`, `who` (Guild Hall, ui/tabs/guildHeader.mjs).
 * Layout, sizes and motion live under `.qh` in styles/quest_header.css and read only
 * `--qh-*` tokens. A tab's own look is a theme class, `.qh--<theme>`, that sets those
 * tokens (and may restyle the outline). Team Quest is `.qh--road`,
 * Hero's Challenge is `.qh--crown`, the Guild Hall is `.qh--guild`.
 *
 * Live parts: setQuestHeaderMonth() for the month and its emblem, setQuestHeaderLeague()
 * for the league's icon. The league's words are written by ui/tabs/log.js
 * (updateAllLeagueSelectors) into `.league-bar__pick`, the same hook in both race tabs.
 */

import { leagueSignHtml } from '../../features/questArt/leagueSigns.mjs';

const icon = (name) => `<i class="fas ${name}" aria-hidden="true"></i>`;

// One outline, stretched to any width: strokes keep their thickness (non-scaling).
const OUTLINE = 'M16 20H318C344 20 340 3 366 3H634C660 3 656 20 682 20H984Q985 29 997 31V75Q985 77 984 86H682C656 86 660 97 634 97H366C340 97 344 86 318 86H16Q15 77 3 75V31Q15 29 16 20Z';

export function questHeaderHtml({ theme, title, kicker = '', month, league, archive, crest = '', deck = '', when = '', who = '' }) {
    return `<header class="qh qh--${theme}${deck ? ' qh--decked' : ''}">
        <svg class="qh__board" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><linearGradient id="qh-face-${theme}" x1="0" y1="0" x2="0" y2="1"><stop class="qh__stop-a" offset="0"/><stop class="qh__stop-b" offset="1"/></linearGradient></defs>
            <path class="qh__edge" d="${OUTLINE}"/><path class="qh__face" d="${OUTLINE}" style="fill:url(#qh-face-${theme})"/><path class="qh__grain" d="M22 36Q150 30 330 38T662 30T978 38M24 62Q220 70 380 58T700 66T976 58M370 14Q500 20 632 12M364 86Q490 78 640 88M30 75Q170 78 320 74M690 78Q830 72 972 77"/><path class="qh__rim" d="${OUTLINE}"/>
        </svg>
        ${crest ? `<span class="qh__crest" aria-hidden="true">${crest}</span>` : ''}
        <div class="qh__title">
            ${kicker ? `<span class="qh__kicker">${kicker}</span>` : ''}
            <h2 class="font-title qh__name">${title}</h2>
        </div>
        <div class="qh__when">${when || `
            <div class="qh__month"${month.id ? ` id="${month.id}"` : ''}>
                <span class="qh__emblem" data-qh-emblem aria-hidden="true"></span>
                <span class="qh__copy"><span class="qh__label">${month.label}</span><span class="qh__value" id="${month.nameId}"></span></span>
            </div>
            <button type="button" id="${archive.id}" class="qh__quiet bubbly-button" title="${archive.title}">${icon('fa-clock-rotate-left')}<span>${archive.label}</span></button>`}
        </div>
        <div class="qh__who" role="group"${who ? '' : ' aria-label="Quest League"'}>${who || `
            <button type="button" id="${league.pickerId}" class="qh__pick bubbly-button" title="Choose a Quest League" aria-haspopup="dialog" aria-expanded="false">
                <span class="qh__league" data-qh-league aria-hidden="true">${leagueSignHtml()}</span>
                <span class="qh__copy"><span class="qh__label">Quest League</span><span class="league-bar__pick"><span class="league-bar__pick-name">Select a League</span>${icon('fa-chevron-down league-bar__pick-caret')}</span></span>
            </button>
            <button type="button" id="${league.matchId}" class="qh__home bubbly-button hidden" title="Show the league for your selected class">${icon('fa-rotate-left')}<span>My class</span></button>`}
        </div>
        ${deck ? `<div class="qh__deck">${deck}</div>` : ''}
    </header>`;
}

/** Two-way switch for a deck. options: [{ id, icon, label, more }]; `more` gives way on narrow screens. */
export function questSwitchHtml(label, options) {
    return `<div class="qh-switch" role="group" aria-label="${label}" style="--seg-i:0">
            <span class="qh-switch__thumb" aria-hidden="true"></span>
            ${options.map((o, i) => `<button type="button" id="${o.id}" class="qh-switch__btn${i ? '' : ' is-active'}" aria-pressed="${!i}">${icon(o.icon)}<span>${o.label}${o.more ? `<span class="qh-switch__more"> ${o.more}</span>` : ''}</span></button>`).join('')}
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
