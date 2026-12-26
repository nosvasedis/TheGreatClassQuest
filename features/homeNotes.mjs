// Home's notes: small paper letters that hang on one golden cord, each closed with a wax seal in
// its own colour. Pure markup for the computer and the phone; styles in styles/home_village.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { dayCharmHtml } from '../ui/dayCharms.mjs';
import { teacherFaceHtml } from './teacherHero/teacherFace.mjs';

/**
 * One note: a seal, a title, and one quiet line under it.
 * Text is escaped here; `sealHtml`, `trailingHtml` and `attrs` are trusted markup.
 * `tone` picks the wax (see .hv-note[data-tone]); `today` warms the paper.
 */
export function noteHtml({ tone = 'plum', icon = 'fa-star', emoji = '', sealHtml = '', title = '', line = '', today = false, trailingHtml = '', extraClass = '', tagName = 'div', attrs = '' } = {}) {
    const seal = sealHtml || (emoji ? dayCharmHtml(emoji) : `<i class="fas ${esc(icon)}"></i>`);
    return `<${tagName}${tagName === 'button' ? ' type="button"' : ''} class="hv-note${tagName === 'button' ? ' hv-note--press' : ''}${today ? ' is-today' : ''}${extraClass ? ` ${extraClass}` : ''}" data-tone="${esc(tone)}" ${attrs}><span class="hv-note__seal" aria-hidden="true">${seal}</span><span class="hv-note__words"><b>${esc(title)}</b>${line ? `<small>${esc(line)}</small>` : ''}</span>${trailingHtml}</${tagName}>`;
}

/** School and teacher, embroidered on one velvet ribbon under the greeting. */
export function nameRibbonHtml(school, teacher, portrait = '') {
    return `<p class="hv-ribbon"><span data-school-name>${esc(school)}</span><i class="hv-ribbon__star" aria-hidden="true"></i>${teacherFaceHtml(portrait, 'hv-ribbon__face')}<span class="hv-ribbon__teacher">${esc(teacher)}</span></p>`;
}
