/**
 * The markup of diary text, one renderer for every screen: the Adventure Log page, the Home
 * Chronicle and the phone. Each sentence is one span (so it can appear, or be read aloud, line by
 * line) and the words found by features/diaryWords.mjs wear their colour and their small sign.
 * All text is escaped here. Look: styles/diary_words.css. Behaviour: ui/diaryPageLive.js.
 * Pure; covered by tests/diary-words.test.mjs.
 */
import { WORD_KINDS, chooseDiaryWords, diaryEvidence } from './diaryWords.mjs';
import { countWords, splitSentences } from './diaryStoryPlan.mjs';
import { normalizeChroniclerText } from './adventurePageCore.mjs';

export const escapeText = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Pages longer than this were written before the diary became one paragraph: they open with their first lines. */
export const LONG_PAGE_WORDS = 110;
const FIRST_LINES_WORDS = 50;

function wordHtml(find, text, order, tap) {
    const kind = WORD_KINDS[find.kind];
    const gentle = find.kind === 'name' && !find.hero;
    const tip = find.kind === 'word' ? 'Word of today: press to hear it.' : [find.title, find.tip].filter(Boolean).join(': ');
    const touch = tap && !gentle ? ` role="button" tabindex="0" data-dw="${find.kind}" data-gtip="${escapeText(tip)}" aria-description="${escapeText(tip)}"` : '';
    const cls = `dw dw--${find.kind}${find.hero ? ' dw--hero' : ''}`;
    const icon = find.hero ? WORD_KINDS.hero.icon : kind.icon;
    return `<span class="${cls}" style="--dw:${find.ink};--w:${order}"${touch}>${icon && !gentle ? `<i class="dw__sign fas ${icon}" aria-hidden="true"></i>` : ''}<span class="dw__t">${escapeText(text)}</span></span>`;
}

/** Sentences with their place in the text, paragraph by paragraph. */
function linesOf(source) {
    const lines = [];
    let from = 0;
    for (const paragraph of source.split('\n')) {
        for (const sentence of splitSentences(paragraph)) {
            const start = source.indexOf(sentence, from);
            lines.push({ start, end: start + sentence.length });
            from = start + sentence.length;
        }
    }
    return lines;
}

/**
 * @param {string} text the saved diary text (plain words)
 * @param {{ evidence?: object, names?: string[], tap?: boolean, fold?: boolean }} options
 *   tap = words answer to a press or a hover; fold = a long page shows its first lines and "Read more"
 */
export function diaryTextHtml(text, { evidence = diaryEvidence(), names = [], tap = false, fold = false } = {}) {
    const source = normalizeChroniclerText(text);
    const lines = linesOf(source);
    let cut = lines.length;
    if (fold && countWords(source) > LONG_PAGE_WORDS) {
        let words = 0;
        cut = lines.findIndex((l) => (words += countWords(source.slice(l.start, l.end))) >= FIRST_LINES_WORDS) + 1;
    }
    const seen = [];
    let order = 0;
    const part = (from, to) => {
        const chunk = lines.slice(from, to);
        if (!chunk.length) return '';
        const base = chunk[0].start;
        const lit = chooseDiaryWords(source.slice(base, chunk.at(-1).end), evidence, { names, seen });
        lit.forEach((f) => seen.push(f.key));
        return chunk.map((line, i) => {
            let html = '', at = line.start;
            for (const f of lit) {
                const start = f.start + base, end = f.end + base;
                if (start < at || end > line.end) continue;
                html += escapeText(source.slice(at, start)) + wordHtml(f, source.slice(start, end), order++, tap);
                at = end;
            }
            html += escapeText(source.slice(at, line.end));
            const next = chunk[i + 1];
            return `<span class="dt-line" style="--l:${i}">${html}</span>${next ? source.slice(line.end, next.start) : ''}`;
        }).join('');
    };
    const head = part(0, cut);
    if (cut >= lines.length) return head;
    return `${head}<span class="dt-rest" hidden>${source.slice(lines[cut - 1].end, lines[cut].start)}${part(cut, lines.length)}</span>`;
}

/** The names of a class, for the gentle ink under children's names. */
export const classNames = (students, classId) => (students || []).filter((s) => s.classId === classId).map((s) => s.name).filter(Boolean);
