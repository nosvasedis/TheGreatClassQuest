/**
 * "What we learned today" on a diary page, as the book shows it: each thing the class did stands beside its own small
 * drawing, the words hang on a line as cards (with their sculpted picture when the word IS that picture), and the
 * homework waits on a slip tucked into the school bag. The homework is for next time, so it never sits among the things
 * learned. Look: styles/diary_learned.css. A word card is read aloud by ui/diaryPageLive.js.
 * Pure: pictures come in as a function. Covered by tests/learned-today-view.test.mjs.
 */
import { charmSrc, draw, glint, shade } from './homeCharms.mjs';
import { escapeText } from './diaryPageText.mjs';
import { LEARNED_TODAY_SOURCES, nextQuestSteps } from './learnedTodayCore.mjs';
import { isThing, nameOfThing, THINGS } from './livingPage/things.mjs';

// ─── The small drawings ──────────────────────────────────────────────────────

const OWN = {
    bag: `${shade(32, 61, 21, 2.600)}<g transform="rotate(-12 20 16)"><rect x="13" y="4" width="14" height="24" rx="2" fill="{sapphire}"/><rect x="24" y="5.500" width="2.400" height="22" fill="{paper}"/><rect x="15.500" y="8.500" width="6.500" height="2.800" rx="1.400" fill="{gold}"/></g><g transform="rotate(13 45 16)"><path d="M41 9L44.500 1.500L48 9Z" fill="{paper}"/><path d="M43.300 4.200L44.500 1.500L45.700 4.200Z" fill="#54408f"/><rect x="41" y="9" width="7" height="22" fill="{gold}"/><rect x="45" y="9" width="3" height="22" fill="#a85f0a" opacity=".25"/></g><path d="M26 17C26 7 38 7 38 17" fill="none" stroke="#126663" stroke-width="3.400" stroke-linecap="round"/><path d="M11 38C6 39 5 43 5 48C5 54 8 57 12 57ZM53 38C58 39 59 43 59 48C59 54 56 57 52 57Z" fill="#126663"/><path d="M10 34C10 20 19 14 32 14S54 20 54 34V53C54 58 51 60 47 60H17C13 60 10 58 10 53Z" fill="{teal}"/><path d="M32 14C45 14 54 20 54 34V53C54 58 51 60 47 60H40C47 48 47 26 32 14Z" fill="#073f3d" opacity=".2"/><path d="M14 33C15 23 22 18 32 18S49 23 50 33" fill="none" stroke="{gold}" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="34" r="2.400" fill="{gold*}"/><path d="M16 41C16 38.500 18 37 20 37H44C46 37 48 38.500 48 41V52C48 55 46 57 43 57H21C18 57 16 55 16 52Z" fill="{teal}"/><path d="M16 41C16 38.500 18 37 20 37H44C46 37 48 38.500 48 41C48 46 40 48.500 32 48.500S16 46 16 41Z" fill="#fff" opacity=".28"/><rect x="28" y="44" width="8" height="8.500" rx="2.600" fill="{gold}"/><circle cx="32" cy="48" r="1.500" fill="#6b3f1f"/>${glint(20, 25, 4.500, 2, -42, 0.550)}`,
    map: `${shade(32, 57, 23)}<path d="M7 15L23 9L41 15L57 9V48L41 54L23 48L7 54Z" fill="{paper}"/><path d="M23 9L41 15V54L23 48Z" fill="#b98a45" opacity=".24"/><path d="M41 15L43.500 14V53L41 54ZM23 9L25 9.700V48.700L23 48Z" fill="#fff" opacity=".55"/><path d="M13 43C17 34 24 42 28 34S36 24 43 28" fill="none" stroke="#b5793a" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 5"/><path d="M45 21L53 29M53 21L45 29" stroke="{ruby}" stroke-width="4" stroke-linecap="round"/><path d="M12 24L17 16L22 24Z" fill="{emerald}"/><circle cx="13" cy="44" r="3.600" fill="{sapphire*}"/>`,
    candle: `<circle cx="32" cy="17" r="17" fill="{glow*}" opacity=".85"/>${shade(32, 59, 19)}<path d="M32 3C39 12 39 15 38 18.500C37 22 35 23.500 32 23.500S27 22 26 18.500C25 15 28 11 32 3Z" fill="{ember*}"/><path d="M32 11C35 15.500 35 17 34.500 19C34 20.500 33 21.300 32 21.300S30 20.500 29.500 19C29 17 30 15 32 11Z" fill="#fff9dc"/><path d="M24 27C24 24.500 27 24 32 24S40 24.500 40 27V49H24Z" fill="{paper}"/><path d="M24 27C26 29 27 28 27.500 32C28 36 30.500 35 31 31C31.500 28 38 30 40 27C40 24.500 37 24 32 24S24 24.500 24 27Z" fill="#fff" opacity=".85"/><path d="M12 47H52C52 54 44 58 32 58S12 54 12 47Z" fill="{gold}"/><ellipse cx="32" cy="47" rx="20" ry="3.600" fill="{honey}"/><path d="M50 48C58 45 60 54 50 54" fill="none" stroke="#d99a2e" stroke-width="3" stroke-linecap="round"/>`
};
const DRAWN_FOR = { quiz: 'question', map: 'map', story: 'quill', council: 'candle', hoard: 'jewels', quest: 'target', trial: 'scroll', homework: 'bag', teacher: 'bulb' };
const drawn = new Map();
/** The picture's address for one kind of learning. */
export function learnedSignSrc(source) {
    const name = DRAWN_FOR[source] || DRAWN_FOR.teacher;
    if (!OWN[name]) return charmSrc(name);
    if (!drawn.has(name)) drawn.set(name, draw(OWN[name]));
    return drawn.get(name);
}
export const learnedSignHtml = (source, cls = 'lt-sign') => `<img class="${cls}" src="${learnedSignSrc(source)}" alt="" draggable="false">`;

// ─── Words with a picture ────────────────────────────────────────────────────

/** Not what an English lesson means by these words (a wax seal, a page's own symbols). */
const OTHER_MEANING = new Set(['seal', 'letters', 'key', 'star', 'board']);
const NAMED = new Map(Object.keys(THINGS).filter((id) => isThing(id) && !OTHER_MEANING.has(id)).map((id) => [nameOfThing(id).toLowerCase(), id]));
/** A word card teaches, so it shows a picture only when the word names exactly that thing: never a horse for "zebra". */
export function pictureOfWord(word) {
    const w = String(word || '').trim().toLowerCase().replace(/^(?:an?|the)\s+/, '');
    const one = [w, w.replace(/s$/, ''), w.replace(/es$/, '')].find((form) => NAMED.has(form));
    return one ? NAMED.get(one) : '';
}

// ─── One thing learned: what it was, and what about ──────────────────────────

/** Openings the collector writes itself (learnedTodayCore.mjs). Anything else stays exactly as the teacher wrote it. */
const OPENINGS = {
    story: ['Word of the Day'], map: ['Riddle we solved'], council: ['We talked about'], hoard: ['Treasures we named'], trial: ['Test', 'Dictation']
};
export function readLearnedItem(item) {
    const label = String(item?.label || '').trim();
    const at = label.indexOf(': ');
    const head = at > 0 ? label.slice(0, at) : '';
    if (head && (item.source === 'quest' || OPENINGS[item.source]?.includes(head))) return { about: head, text: label.slice(at + 2).trim() };
    const about = item?.source === 'teacher' ? '' : (LEARNED_TODAY_SOURCES[item?.source]?.label || '');
    return { about: about === label ? '' : about, text: label };
}

// ─── The page ────────────────────────────────────────────────────────────────

const LONG_LINE = 34;
function itemHtml(item) {
    const { about, text } = readLearnedItem(item);
    return `<li class="lt-item${text.length > LONG_LINE ? ' lt-item--long' : ''}">${learnedSignHtml(item.source)}<span class="lt-item__copy">${about ? `<span class="lt-item__about">${escapeText(about)}</span>` : ''}<span class="lt-item__text">${escapeText(text)}</span></span></li>`;
}

function wordHtml(word, pictureUrl) {
    const thing = pictureOfWord(word);
    const src = thing ? pictureUrl(thing) : '';
    return `<li><button type="button" class="lt-word" title="Press to hear it">${src ? `<img src="${escapeText(src)}" alt="" draggable="false" loading="lazy">` : ''}<span>${escapeText(word)}</span></button></li>`;
}

function questHtml(item) {
    const { intro, steps } = nextQuestSteps(item);
    if (!intro && !steps.length) return '';
    return `
            <div class="lt-quest">
                ${learnedSignHtml('homework', 'lt-quest__bag')}
                <div class="lt-slip">
                    <p class="lt-slip__title">Our next quest</p>
                    ${intro ? `<p class="lt-slip__text">${escapeText(intro)}</p>` : ''}
                    ${steps.length ? `<ol class="lt-steps">${steps.map((step) => `<li>${escapeText(step)}</li>`).join('')}</ol>` : ''}
                </div>
            </div>`;
}

/** The whole section, or '' when nothing was collected. `pictureUrl(thing)` gives the address of a sculpted picture. */
export function learnedTodayHtml(learned, { pictureUrl = () => '' } = {}) {
    const items = (learned?.items || []).filter((item) => item?.label);
    const words = (learned?.words || []).filter(Boolean);
    const did = items.filter((item) => item.source !== 'homework');
    const quest = items.filter((item) => item.source === 'homework').map(questHtml).join('');
    if (!did.length && !words.length && !quest) return '';
    return `
        <section class="learned-today" aria-label="${did.length || words.length ? 'What we learned today' : 'Our next quest'}">
            ${did.length || words.length ? '<p class="lt-title">What we learned today</p>' : ''}
            ${did.length ? `<ul class="lt-list">${did.map(itemHtml).join('')}</ul>` : ''}
            ${words.length ? `<ul class="lt-words" aria-label="Words of today">${words.map((word) => wordHtml(word, pictureUrl)).join('')}</ul>` : ''}
            ${quest}
        </section>`;
}
