// The picture card that opens under a day on the Quest Calendar's month strip: the day standing in its
// own little land, then what it is and whether the school is open. Used by ui/tabs/selectors.js and
// ui/tabs/rescueCalendar.js; styles in styles/quest_almanac.css (.qc-special-tip).
import { escapeHtml as esc } from '../utils/html.mjs';

/** `picture` is trusted markup (ui/dayCharms.mjs); every other text is escaped here. */
export function dayTipHtml({ picture, title, greek = '', when = '', state = '', closed = false, blurb = '', hint = '', extraClass = '' }) {
    return `<span class="qc-special-tip${extraClass ? ` ${extraClass}` : ''}" role="tooltip">
                <span class="qc-special-tip__land" aria-hidden="true">${picture}</span>
                <span class="qc-special-tip__body">
                    <strong>${esc(title)}</strong>
                    ${greek ? `<span class="qc-special-tip__greek" lang="el">${esc(greek)}</span>` : ''}
                    <span class="qc-special-tip__when">${esc(when)}</span>
                    ${blurb ? `<span class="qc-special-tip__blurb">${esc(blurb)}</span>` : ''}
                    ${state ? `<span class="qc-special-tip__state${closed ? ' is-closed' : ''}">${esc(state)}</span>` : ''}
                    ${hint ? `<span class="qc-special-tip__hint">${esc(hint)}</span>` : ''}
                </span>
            </span>`;
}
