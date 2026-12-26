/**
 * Trial History markup: a road of months on the left, the marked papers of those months on the right.
 * A month that has not been read yet is a closed folder; it opens in its own place. Pure: no state, no DOM.
 * Hooks read by trialHistory.js: [data-th-month] opens or goes to a month, .th-trial__head opens a paper,
 * .edit-trial-btn / .delete-trial-btn[data-trial-id], [data-th-clear-search].
 */
import { esc, formatPct, mean, tierBarHtml, tierCounts, tierForPercent, trendFor } from './scholarScrollCore.mjs';
import { folioIcon } from './scholarFolioArt.mjs';
import { owlSvg, studySign } from './scholarStudyArt.mjs';

const WORD = { test: 'test', dictation: 'dictation' };
export const countText = (n, kind) => (n ? `${n} ${WORD[kind]}${n === 1 ? '' : 's'}` : `No ${WORD[kind]}s`);
const day = (time, opts) => new Date(time).toLocaleDateString('en-GB', opts);
const shortDay = (time) => day(time, { day: 'numeric', month: 'short' });

export const kindTabHtml = (kind, label, on) => `
    <button type="button" role="tab" data-view="${kind}" aria-selected="${on}" class="toggle-btn th-kind${on ? ' active-toggle' : ''}">${folioIcon(kind)}<span>${label}</span></button>`;

export const segHtml = (attr, options, active, label) => `<div class="th-seg" role="group" aria-label="${esc(label)}">${options.map(([value, text]) => `
    <button type="button" class="th-seg__btn${value === active ? ' is-on' : ''}" data-${attr}="${value}" aria-pressed="${value === active}">${text}</button>`).join('')}</div>`;

/** months: [{ key, name, state: 'open'|'closed'|'reading'|'failed', count }] newest first. */
export function roadHtml(months, { kind, here }) {
    return months.map((m) => {
        const note = { open: countText(m.count, kind), reading: 'Opening…', failed: 'Try again' }[m.state] || '';
        return `
        <li class="th-stop th-stop--${m.state}${m.key === here ? ' is-here' : ''}">
            <button type="button" data-th-month="${esc(m.key)}"${m.key === here ? ' aria-current="true"' : ''} aria-label="${esc(m.name)}${note ? `, ${note}` : ', not opened yet'}">
                <span class="th-stop__stone" aria-hidden="true"></span><span class="th-stop__name">${esc(m.name)}</span><small>${note}</small>
            </button>
        </li>`;
    }).join('');
}

function resultHtml(r, { avatar, gentle }) {
    const { score, name, student, pct, label, unmarkable, later, mine } = r;
    const tier = unmarkable ? 'none' : tierForPercent(pct);
    const showPct = !gentle && !unmarkable && pct !== null && score.scoreNumeric != null && !score.scoreQualitative && !String(label).endsWith('/100');
    return `
        <li class="th-result trial-history-item${student ? '' : ' is-former'}" data-tier="${tier}">
            ${avatar(student || { name: '?' }, 'th-av')}
            <span class="th-result__name">${esc(name)}${later ? `<small>Sat it on ${esc(shortDay(later))}</small>` : ''}</span>
            <span class="th-result__mark"${unmarkable ? ' title="Could not be marked"' : ''}><b>${esc(label)}</b>${showPct ? `<small>${formatPct(pct, 0)}</small>` : ''}</span>
            ${mine ? `<span class="th-result__tools">
                <button type="button" data-trial-id="${esc(score.id)}" class="edit-trial-btn th-tool" title="Correct this mark" aria-label="Correct ${esc(name)}'s mark">${studySign('pen')}</button>
                <button type="button" data-trial-id="${esc(score.id)}" class="delete-trial-btn th-tool th-tool--bin" title="Delete this mark" aria-label="Delete ${esc(name)}'s mark">${studySign('bin')}</button>
            </span>` : `<span class="th-result__tools" title="Logged by another teacher">${studySign('lock')}</span>`}
        </li>`;
}

function paperHtml(s, { kind, avatar, gentle, markOf }) {
    const title = s.title || (kind === 'dictation' ? 'Dictation' : 'Test');
    const pcts = s.results.map((r) => r.pct).filter((p) => p !== null);
    const avg = mean(pcts);
    const id = `th-trial-${s.key.replace(/[^a-z0-9]/gi, '-')}`;
    const meta = [s.filtered ? `${s.results.length} found` : `${s.results.length} marked`, s.makeups && !s.filtered ? `${s.makeups} sat it later` : ''].filter(Boolean).join(', ');
    return `
        <article class="th-trial${s.open ? ' is-open' : ''}" data-key="${esc(s.key)}">
            <button type="button" class="th-trial__head" aria-expanded="${s.open}" aria-controls="${id}">
                <span class="th-date" aria-hidden="true"><small>${s.time ? day(s.time, { weekday: 'short' }) : ''}</small><b>${s.time ? new Date(s.time).getDate() : '?'}</b></span>
                <span class="th-trial__main"><span class="th-trial__title">${esc(title)}</span><span class="th-trial__meta">${esc(meta)}</span></span>
                ${tierBarHtml(tierCounts(pcts))}
                <span class="th-trial__avg" data-tier="${tierForPercent(avg)}"><b>${esc(markOf(avg))}</b>${gentle || s.filtered ? '' : '<small>class</small>'}</span>
                <span class="th-trial__chev">${studySign('down')}</span>
            </button>
            <div class="th-trial__body" id="${id}">${s.open ? `<ul class="th-results">${s.results.map((r) => resultHtml(r, { avatar, gentle })).join('')}</ul>` : ''}</div>
        </article>`;
}

/** The closed folder of a month: its shape stays put while the papers come, so nothing jumps. */
export function folderHtml(m, { next = false } = {}) {
    if (m.state === 'reading') {
        return `<div class="th-folder th-folder--reading" role="status" aria-label="Opening ${esc(m.name)}">
            <span class="sr-only">Opening ${esc(m.name)}</span>${'<span class="th-ghost" aria-hidden="true"><i></i><i></i><i></i></span>'.repeat(3)}</div>`;
    }
    const text = m.state === 'failed' ? 'It could not be opened. Tap to try again.' : (next && m.key !== 'earlier' ? 'Keep going to open it' : 'Tap to open it');
    return `<button type="button" class="th-folder${m.state === 'failed' ? ' is-failed' : ''}${next ? ' is-next' : ''}" data-th-month="${esc(m.key)}">
        <span class="th-folder__art" aria-hidden="true"></span><span><b>${esc(m.name)}</b><small>${text}</small></span></button>`;
}

/** months: road months plus `sessions` for the open ones. */
export function monthsHtml(months, options) {
    const next = months.find((m) => m.state !== 'open')?.key;
    return months.map((m) => {
        const body = m.state === 'open'
            ? (m.sessions.length ? m.sessions.map((s) => paperHtml(s, options)).join('') : `<p class="th-none">${countText(0, options.kind)} in ${esc(m.name)}</p>`)
            : folderHtml(m, { next: m.key === next });
        return `
        <section class="th-month${m.state === 'open' && !m.sessions.length ? ' is-empty' : ''}" data-month="${esc(m.key)}">
            ${m.state === 'open' && m.sessions.length || m.state === 'reading' ? `<h3 class="th-month__title">${esc(m.title)}<small>${m.state === 'open' ? countText(m.sessions.length, options.kind) : 'Opening…'}</small></h3>` : ''}
            ${body}
        </section>`;
    }).join('');
}

/** cards: [{ student, marks: [{ score, time, pct, label, title, unmarkable, mine }], pcts, avg }] */
export function scholarsHtml(cards, without, { kind, avatar, gentle, markOf, span }) {
    const list = cards.map(({ student, marks, pcts, avg }) => {
        const trend = trendFor(pcts);
        return `
        <article class="th-scholar">
            ${avatar(student, 'th-av th-av--lg')}
            <span class="th-scholar__who"><b>${esc(student.name)}</b><small>${countText(marks.length, kind)}${trend ? `, ${{ up: 'getting better', down: 'slipping', steady: 'steady' }[trend.dir]}` : ''}</small></span>
            <span class="th-marks">${marks.map((m) => {
        const tip = `${m.title}, ${m.time ? day(m.time, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}${m.unmarkable ? '. Could not be marked' : ''}`;
        const inner = `<small>${m.time ? shortDay(m.time) : ''}</small><b>${esc(m.label)}</b>`;
        const tier = m.unmarkable ? 'none' : tierForPercent(m.pct);
        return m.mine
            ? `<button type="button" class="th-mark edit-trial-btn" data-tier="${tier}" data-trial-id="${esc(m.score.id)}" title="${esc(tip)}. Tap to correct">${inner}</button>`
            : `<span class="th-mark" data-tier="${tier}" title="${esc(tip)}">${inner}</span>`;
    }).join('')}</span>
            <span class="th-trial__avg" data-tier="${tierForPercent(avg)}"><b>${esc(markOf(avg))}</b>${gentle ? '' : '<small>average</small>'}</span>
        </article>`;
    }).join('');
    return `<div class="th-scholars">${list}</div>${without.length ? `<p class="th-none">No ${WORD[kind]}s in ${esc(span)}: ${without.map((s) => esc(s.name)).join(', ')}</p>` : ''}`;
}

export function historyEmptyHtml({ mood = 'sleep', title, text = '', action = '' }) {
    return `<div class="th-empty"><span aria-hidden="true">${owlSvg(mood)}</span><div><p class="th-empty__title">${esc(title)}</p>${text ? `<p>${esc(text)}</p>` : ''}${action}</div></div>`;
}

/** Under a search or the scholars: which months these marks come from, and the next one to add. */
export function searchedHtml({ span, next, search }) {
    return `<div class="th-searched"><p>${search ? 'Looked in' : 'Marks from'} ${esc(span)}.</p>${next
        ? (next.state === 'reading' ? '<p>Opening…</p>' : `<button type="button" class="th-btn" data-th-month="${esc(next.key)}">${studySign(search ? 'search' : 'plus')}<span>${search ? 'Look in' : 'Add'} ${esc(next.name)}${search ? ' too' : ''}</span></button>`) : ''}</div>`;
}
