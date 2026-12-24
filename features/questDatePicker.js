// /features/questDatePicker.js
// The paper calendar for picking one day. On the Quest Board's test notice it lies open beside the
// fields (mountQuestCalendar); on the marking sheet it folds out of the date button, a bottom sheet
// on phones (openQuestDatePicker). Lesson days carry a pin, closures are hatched, today is ringed and
// the picked day is stamped. Lazy-loaded with its CSS. Day arithmetic: features/questDateCore.mjs.
import * as state from '../state.js';
import { addDays, inRange, isoOf, monthWeeks, noon, parseIso, quickPicks, relativeWords, sameDay, sameDayInMonth } from './questDateCore.mjs';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const PHONE_QUERY = '(max-width: 640px)';
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

let cssReady = null;
const loadStyles = () => (cssReady ||= import('../styles/quest_date_picker.css').catch((err) => { cssReady = null; throw err; }));

let open = null; // { close }

function classContext(classId) {
    const classes = [...(state.get('allTeachersClasses') || []), ...(state.get('allSchoolClasses') || [])];
    const cls = classes.find((c) => c?.id === classId) || null;
    const lessonDays = new Set((Array.isArray(cls?.scheduleDays) ? cls.scheduleDays : []).map(String));
    const holidays = (state.get('schoolHolidayRanges') || []).filter((h) => h?.start && h?.end);
    const closureOf = (iso) => holidays.find((h) => iso >= h.start && iso <= h.end) || null;
    const isLesson = (d) => lessonDays.has(String(d.getDay())) && !closureOf(isoOf(d));
    return { lessonDays, closureOf, isLesson };
}

/** Draws the calendar into `panel` and keeps it in step with `input`. onPicked(date|null) runs after the input changed. */
function buildCalendar(panel, { input, classId, mode = 'plan', min = '', max = '', onPicked }) {
    const today = noon(new Date());
    const ctx = classContext(classId);
    let selected = parseIso(input.value);
    let view = new Date((selected || today).getFullYear(), (selected || today).getMonth(), 1, 12);
    let focusDay = selected || today;
    const picks = quickPicks({ mode, today, isLesson: ctx.isLesson, min, max });

    panel.classList.add('qdp', `qdp--${mode}`);
    panel.innerHTML = `
        <div class="qdp-binding" aria-hidden="true">${'<span></span>'.repeat(8)}</div>
        <div class="qdp-head">
            <button type="button" class="qdp-nav" data-qdp-step="-1" aria-label="Previous month"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
            <div class="qdp-title" aria-live="polite"><span class="qdp-title__month"></span><span class="qdp-title__year"></span></div>
            <button type="button" class="qdp-nav" data-qdp-step="1" aria-label="Next month"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
        </div>
        <div class="qdp-quick">${picks.map((p) => `<button type="button" class="qdp-chip${p.lesson ? ' qdp-chip--lesson' : ''}" data-qdp-pick="${isoOf(p.date)}">${p.lesson ? '<i class="fas fa-thumbtack" aria-hidden="true"></i>' : ''}${p.label}</button>`).join('')}</div>
        <div class="qdp-weekdays" aria-hidden="true">${WEEKDAYS.map((w, i) => `<span${i > 4 ? ' class="is-weekend"' : ''}>${w}</span>`).join('')}</div>
        <div class="qdp-grid-wrap"><div class="qdp-grid" role="grid"></div></div>
        <div class="qdp-foot">
            <div class="qdp-readout"></div>
            <div class="qdp-foot__row">
                <div class="qdp-legend" aria-hidden="true">
                    ${ctx.lessonDays.size ? '<span><i class="qdp-legend__pin"></i>Lesson</span>' : ''}
                    <span><i class="qdp-legend__closed"></i>No school</span>
                </div>
                ${mode === 'plan' ? '<div class="qdp-actions"><button type="button" class="qdp-link" data-qdp-today>Today</button><button type="button" class="qdp-link qdp-link--clear" data-qdp-clear>Clear</button></div>' : ''}
            </div>
        </div>`;

    const grid = panel.querySelector('.qdp-grid');
    const monthEl = panel.querySelector('.qdp-title__month');
    const yearEl = panel.querySelector('.qdp-title__year');
    const readout = panel.querySelector('.qdp-readout');
    const [prevBtn, nextBtn] = panel.querySelectorAll('.qdp-nav');

    function renderReadout() {
        readout.innerHTML = selected
            ? `<span class="qdp-readout__day">${selected.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span><span class="qdp-readout__rel">${relativeWords(selected, today)}</span>`
            : `<span class="qdp-readout__empty">${mode === 'plan' ? 'Tap the day of the test' : 'Tap the day it was written'}</span>`;
    }

    function dayHtml(d, i) {
        const iso = isoOf(d);
        const closure = ctx.closureOf(iso);
        const lesson = ctx.isLesson(d);
        const off = !inRange(iso, min, max);
        const cls = ['qdp-day'];
        if (d.getMonth() !== view.getMonth()) cls.push('is-outside');
        if (i > 4) cls.push('is-weekend');
        if (mode === 'plan' ? d < today : d > today) cls.push('is-past');
        if (sameDay(d, today)) cls.push('is-today');
        if (sameDay(d, selected)) cls.push('is-selected');
        if (closure) cls.push('is-closed');
        if (lesson) cls.push('is-lesson');
        const label = `${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${sameDay(d, today) ? ', today' : ''}${lesson ? ', lesson day' : ''}${closure ? ', no school' : ''}`;
        return `<button type="button" role="gridcell" class="${cls.join(' ')}" data-qdp-day="${iso}" tabindex="${sameDay(d, focusDay) ? 0 : -1}" aria-selected="${sameDay(d, selected)}" aria-label="${label}"${off ? ' disabled' : ''}${closure?.name ? ` title="${esc(closure.name)}"` : ''}><span class="qdp-day__n">${d.getDate()}</span></button>`;
    }

    function renderGrid(direction = 0) {
        monthEl.textContent = view.toLocaleDateString('en-GB', { month: 'long' });
        yearEl.textContent = String(view.getFullYear());
        prevBtn.disabled = Boolean(min) && isoOf(addDays(view, -1)) < min;
        nextBtn.disabled = Boolean(max) && isoOf(sameDayInMonth(view, 1)) > max;
        grid.innerHTML = monthWeeks(view).map((week) => `<div class="qdp-week" role="row">${week.map(dayHtml).join('')}</div>`).join('');
        grid.classList.remove('is-slide-next', 'is-slide-prev');
        if (direction) {
            void grid.offsetWidth;
            grid.classList.add(direction > 0 ? 'is-slide-next' : 'is-slide-prev');
        }
    }

    function showMonthOf(date) {
        const step = (date.getFullYear() - view.getFullYear()) * 12 + (date.getMonth() - view.getMonth());
        focusDay = date;
        view = new Date(date.getFullYear(), date.getMonth(), 1, 12);
        renderGrid(step);
    }

    function moveFocus(to) {
        if (!inRange(isoOf(to), min, max)) return;
        showMonthOf(to);
        grid.querySelector(`[data-qdp-day="${isoOf(to)}"]`)?.focus();
    }

    function commit(date) {
        selected = date;
        input.value = date ? isoOf(date) : '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        if (date) showMonthOf(date);
        else renderGrid();
        renderReadout();
        if (date) grid.querySelector(`[data-qdp-day="${isoOf(date)}"]`)?.classList.add('is-stamping');
        onPicked?.(date);
    }

    panel.onkeydown = (e) => {
        const cell = e.target.closest?.('[data-qdp-day]');
        if (!cell) return;
        const cur = parseIso(cell.dataset.qdpDay);
        const weekday = (cur.getDay() + 6) % 7;
        const to = {
            ArrowLeft: () => addDays(cur, -1), ArrowRight: () => addDays(cur, 1),
            ArrowUp: () => addDays(cur, -7), ArrowDown: () => addDays(cur, 7),
            PageUp: () => sameDayInMonth(cur, -1), PageDown: () => sameDayInMonth(cur, 1),
            Home: () => addDays(cur, -weekday), End: () => addDays(cur, 6 - weekday)
        }[e.key];
        if (!to) return;
        e.preventDefault();
        moveFocus(to());
    };

    panel.onclick = (e) => {
        const step = e.target.closest('[data-qdp-step]');
        if (step) { showMonthOf(sameDayInMonth(new Date(view.getFullYear(), view.getMonth(), focusDay.getDate() > 28 ? 28 : focusDay.getDate(), 12), Number(step.dataset.qdpStep))); return; }
        const pick = e.target.closest('[data-qdp-pick], [data-qdp-day]');
        if (pick) { commit(parseIso(pick.dataset.qdpPick || pick.dataset.qdpDay)); return; }
        if (e.target.closest('[data-qdp-today]')) { commit(today); return; }
        if (e.target.closest('[data-qdp-clear]')) commit(null);
    };

    // Swipe between months on touch screens.
    let swipe = null;
    grid.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') swipe = { x: e.clientX, y: e.clientY }; });
    grid.addEventListener('pointerup', (e) => {
        if (!swipe) return;
        const dx = e.clientX - swipe.x;
        const dy = e.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showMonthOf(sameDayInMonth(view, dx < 0 ? 1 : -1));
    });
    grid.addEventListener('pointercancel', () => { swipe = null; });

    renderGrid();
    renderReadout();
    return {
        focus: () => grid.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }),
        refresh: () => { selected = parseIso(input.value); showMonthOf(selected || today); renderReadout(); }
    };
}

/** The calendar lying open inside a window. */
export async function mountQuestCalendar(host, options) {
    if (!host || !options?.input) return null;
    await loadStyles();
    host.className = 'qdp-inline';
    host.innerHTML = '<div></div>';
    return buildCalendar(host.firstElementChild, options);
}

/** The calendar folding out of its date button. */
export async function openQuestDatePicker({ trigger, input, classId, mode = 'plan', min = '', max = '' } = {}) {
    if (!trigger || !input) return;
    if (open) { open.close(); return; }
    await loadStyles();
    const isPhone = window.matchMedia(PHONE_QUERY).matches;
    const root = document.createElement('div');
    root.className = `qdp-layer${isPhone ? ' qdp-layer--sheet' : ''}`;
    root.innerHTML = '<div class="qdp-scrim" data-qdp-close></div><div role="dialog" aria-modal="true" aria-label="Choose the date"></div>';
    document.body.appendChild(root);
    const panel = root.lastElementChild;

    let closing = false;
    const onKey = (e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        close();
    };
    function place() {
        if (isPhone) return;
        const r = trigger.getBoundingClientRect();
        const w = panel.offsetWidth;
        const h = panel.offsetHeight;
        const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
        const below = r.bottom + 14;
        const fits = below + h <= window.innerHeight - 12;
        const beside = !fits && r.right + 14 + w <= window.innerWidth - 12;
        const top = fits ? below : Math.max(18, Math.min(beside ? r.top - 60 : r.top - h - 10, window.innerHeight - h - 12));
        panel.style.left = `${beside ? r.right + 14 : left}px`;
        panel.style.top = `${top}px`;
        panel.classList.toggle('is-above', top < r.top);
    }
    function close() {
        if (closing) return;
        closing = true;
        trigger.setAttribute('aria-expanded', 'false');
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', place);
        root.classList.add('is-leaving');
        window.setTimeout(() => root.remove(), 220);
        open = null;
        trigger.focus({ preventScroll: true });
    }

    const calendar = buildCalendar(panel, { input, classId, mode, min, max, onPicked: (date) => window.setTimeout(close, date ? 420 : 0) });
    root.firstElementChild.addEventListener('click', close);
    place();
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    requestAnimationFrame(() => {
        root.classList.add('is-open');
        calendar.focus();
    });
    open = { close };
}

export function closeQuestDatePicker() {
    open?.close();
}
