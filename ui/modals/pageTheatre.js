// The diary page shown to the class: the living picture as large as the screen allows, and the story under it, one
// sentence at a time, for everyone to read aloud. Nothing is read from the database: the page is the one in the book.
import '../../styles/page_theatre.css';
import { diarySign } from '../../features/diarySigns.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { bindDiaryText } from '../diaryPageLive.js';
import { canLive, raisePage, restPages } from '../../features/livingPage/stage.js';

let close = null;
/** pages: the month's pages that have a picture (oldest first); id: the one to open; names(id); story(page) → html. */
export function openPageTheatre({ pages, id, names, story }) {
    close?.();
    let at = Math.max(0, pages.findIndex((p) => p.id === id)); if (!pages[at]) return;
    const back = document.activeElement; const root = document.createElement('div'); root.className = 'pgt'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'pgt-title');
    root.innerHTML = `<div class="pgt__stage"><figure class="lp pgt__picture"><img class="lp__flat" alt=""></figure></div>
        <div class="pgt__words diary-text-content"><h2 id="pgt-title" class="pgt__title"></h2><p class="pgt__line" aria-live="polite"></p></div>
        <div class="pgt__bar"><button type="button" class="pgt__btn" data-pgt="before">${diarySign('left')}<span class="sr-only">The day before</span></button>
            <button type="button" class="pgt__btn pgt__btn--wide" data-pgt="draw">${diarySign('draw')}<span>Draw it again</span></button>
            <button type="button" class="pgt__btn pgt__btn--main" data-pgt="read">${diarySign('book')}<span></span></button>
            <button type="button" class="pgt__btn" data-pgt="after">${diarySign('right')}<span class="sr-only">The next day</span></button></div>
        <button type="button" class="pgt__btn pgt__close" data-pgt="close">${diarySign('close')}<span class="sr-only">Close</span></button>`;
    const $ = (s) => root.querySelector(s); const figure = $('.pgt__picture'); const read = $('[data-pgt="read"]'); let stage = null; let lines = []; let line = -1;
    const say = () => { const p = $('.pgt__line'); p.innerHTML = lines[line] || ''; p.classList.remove('is-new'); void p.offsetWidth; p.classList.add('is-new'); root.classList.toggle('is-reading', line >= 0); read.hidden = !lines.length; read.querySelector('span').textContent = line < 0 ? 'Read together' : line + 1 < lines.length ? 'Next line' : 'Back to the title'; };
    const raise = (draw) => { stage?.end(); stage = null; const page = pages[at]; if (page.livingPage && canLive()) stage = raisePage(figure, page.livingPage, { names, draw }); };
    function show(draw) {
        const page = pages[at]; const holder = document.createElement('template'); holder.innerHTML = story(page); lines = [...holder.content.querySelectorAll('.dt-line')].map((l) => l.innerHTML).filter((h) => h.trim()); line = -1;
        figure.classList.toggle('is-own', !page.livingPage); $('.lp__flat').src = page.imageUrl || page.imageBase64; $('.pgt__title').innerHTML = escapeHtml(page.title || 'Our day'); $('[data-pgt="draw"]').hidden = !page.livingPage || !canLive(); $('[data-pgt="before"]').disabled = !at; $('[data-pgt="after"]').disabled = at + 1 >= pages.length; say(); raise(draw);
    }
    const next = () => { line = line + 1 < lines.length ? line + 1 : -1; say(); };
    const turn = (by) => { if (!pages[at + by]) return; at += by; show(false); };
    const key = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); turn(e.key === 'ArrowRight' ? 1 : -1); return; }
        if (e.key !== 'Tab') return; const all = [...root.querySelectorAll('button:not([hidden]):not(:disabled), [tabindex="0"]')]; const first = all[0]; const last = all.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    root.addEventListener('click', (e) => { const what = e.target.closest('[data-pgt]')?.dataset.pgt; if (what === 'close') close(); else if (what === 'read') next(); else if (what === 'draw') raise(true); else if (what) turn(what === 'after' ? 1 : -1); });
    close = () => { close = null; stage?.end(); root.removeEventListener('keydown', key); root.classList.add('is-leaving'); document.body.classList.remove('pgt-open'); restPages(false); setTimeout(() => root.remove(), 260); back?.focus?.({ preventScroll: true }); };
    restPages(true); bindDiaryText(root); root.addEventListener('keydown', key); document.body.append(root); document.body.classList.add('pgt-open'); show(true); read.focus({ preventScroll: true });
}
