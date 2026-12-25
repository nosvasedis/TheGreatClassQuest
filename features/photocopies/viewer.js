// features/photocopies/viewer.js — the photocopy reader. Pages sit one under another like a stapled
// worksheet: scroll down for the next page, exactly like any web page or chat a parent already knows.
// Zoom widens the pages (pinch, double-tap, Ctrl+wheel or the − / + buttons) so you simply scroll
// around a bigger sheet; nothing floats away or gets stuck. Shared by the Family Portal and the
// teacher's Quest Board. Every button says what it does in words, Greek first for Greek families.
import '../../styles/photocopies_viewer.css';
import { pageCountLabel, documentKind } from './photocopyCore.mjs';
import { glyph } from '../parent/icons.mjs';

const WORDS = {
    close: ['Close', 'Κλείσιμο'],
    save: ['Save page', 'Αποθήκευση'],
    print: ['Print', 'Εκτύπωση'],
    pdf: ['Open PDF', 'Άνοιγμα PDF'],
    word: ['Open in Word', 'Άνοιγμα Word'],
    page: ['Page', 'Σελίδα'],
    of: ['of', 'από'],
    hintMany: ['Scroll down for the next page · pinch or double-tap to zoom', 'Κυλήστε προς τα κάτω για την επόμενη σελίδα · δύο δάχτυλα ή διπλό πάτημα για μεγέθυνση'],
    hintOne: ['Pinch or double-tap to zoom', 'Δύο δάχτυλα ή διπλό πάτημα για μεγέθυνση'],
    zoomIn: ['Zoom in', 'Μεγέθυνση'],
    zoomOut: ['Zoom out', 'Σμίκρυνση'],
    fit: ['Fit to screen', 'Προσαρμογή στην οθόνη'],
    nextPage: ['Next page', 'Επόμενη σελίδα'],
    prevPage: ['Previous page', 'Προηγούμενη σελίδα'],
    saved: ['Page saved', 'Η σελίδα αποθηκεύτηκε'],
    noSave: ['Could not save. Press and hold the page to save it instead.', 'Δεν έγινε αποθήκευση. Πατήστε παρατεταμένα τη σελίδα για να την αποθηκεύσετε.']
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const MAX_PAGE_WIDTH = 860;

let open = null;

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function say(key, lang) {
    const [en, el] = WORDS[key];
    return lang === 'el' || lang === 'bi' ? el : en;
}

function sayBi(key, lang) {
    const [en, el] = WORDS[key];
    if (lang === 'bi') return `${el}<small>${en}</small>`;
    return lang === 'el' ? el : en;
}

/**
 * @param {{ pages: Array<{url:string, thumb?:string, w?:number, h?:number}>, files?: Array<{url:string,name?:string,path?:string}>,
 *           start?: number, lang?: 'el'|'en'|'bi', title?: string }} opts
 */
export function openPhotocopyViewer({ pages = [], files = [], start = 0, lang = 'en', title = '' } = {}) {
    if (open) open.close();
    if (!pages.length && files.length) {
        window.open(files[0].url, '_blank', 'noopener');
        return;
    }
    if (!pages.length) return;

    const many = pages.length > 1;
    const root = document.createElement('div');
    root.className = 'pcv';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', title || say('page', lang));
    root.dataset.lang = lang;
    root.innerHTML = `
        <div class="pcv__sky" aria-hidden="true"><i></i><i></i><i></i></div>
        <header class="pcv__top">
            <button type="button" class="pcv__close" data-pcv-close>${glyph('close')}<span>${sayBi('close', lang)}</span></button>
            <div class="pcv__heading">
                <p class="pcv__title">${esc(title)}</p>
                ${many ? `<p class="pcv__count" aria-live="polite"></p>` : ''}
            </div>
        </header>
        <div class="pcv__scroll" tabindex="-1">
            <div class="pcv__pages">
                ${pages.map((page, i) => `
                    <figure class="pcv__page" data-pcv-page="${i}" style="aspect-ratio:${page.w && page.h ? `${page.w} / ${page.h}` : '210 / 297'};${page.thumb ? `background-image:url('${esc(page.thumb)}')` : ''}">
                        <img data-src="${esc(page.url)}" alt="${esc(`${say('page', lang)} ${i + 1}`)}" draggable="false">
                        ${many ? `<figcaption>${i + 1} / ${pages.length}</figcaption>` : ''}
                    </figure>`).join('')}
            </div>
            <p class="pcv__hint">${esc(say(many ? 'hintMany' : 'hintOne', lang))}</p>
        </div>
        <footer class="pcv__bar">
            <div class="pcv__zoom" role="group" aria-label="${esc(say('zoomIn', lang))}">
                <button type="button" class="pcv__round" data-pcv-zoom="out" aria-label="${esc(say('zoomOut', lang))}">${glyph('minus')}</button>
                <button type="button" class="pcv__level" data-pcv-zoom="fit" aria-label="${esc(say('fit', lang))}">100%</button>
                <button type="button" class="pcv__round" data-pcv-zoom="in" aria-label="${esc(say('zoomIn', lang))}">${glyph('plus')}</button>
            </div>
            ${many ? `
            <div class="pcv__steps">
                <button type="button" class="pcv__round" data-pcv-step="-1" aria-label="${esc(say('prevPage', lang))}">${glyph('up')}</button>
                <button type="button" class="pcv__round" data-pcv-step="1" aria-label="${esc(say('nextPage', lang))}">${glyph('down')}</button>
            </div>` : ''}
            <div class="pcv__actions">
                <button type="button" class="pcv__btn" data-pcv-save>${glyph('save')}<span>${sayBi('save', lang)}</span></button>
                <button type="button" class="pcv__btn" data-pcv-print>${glyph('print')}<span>${sayBi('print', lang)}</span></button>
                ${files.slice(0, 2).map((file) => {
                    const word = documentKind({ name: file.path || file.name }) === 'docx';
                    return `<a class="pcv__btn" href="${esc(file.url)}" target="_blank" rel="noopener" ${word ? `download="${esc(file.name || 'photocopy.docx')}"` : ''}>${glyph('file')}<span>${sayBi(word ? 'word' : 'pdf', lang)}</span></a>`;
                }).join('')}
            </div>
        </footer>`;

    document.body.appendChild(root);
    const lastFocus = document.activeElement;
    const scroller = root.querySelector('.pcv__scroll');
    const stack = root.querySelector('.pcv__pages');
    const counter = root.querySelector('.pcv__count');
    const level = root.querySelector('.pcv__level');
    const figures = [...root.querySelectorAll('[data-pcv-page]')];
    let zoom = 1;
    let current = Math.min(Math.max(0, start), pages.length - 1);

    // ── Pictures load as they come near the screen; the small preview shows meanwhile. ──
    const load = (fig) => {
        const img = fig?.querySelector('img[data-src]');
        if (!img) return;
        img.onload = () => fig.classList.add('is-loaded');
        img.src = img.dataset.src;
        delete img.dataset.src;
    };
    let watcher = null;
    if ('IntersectionObserver' in window) {
        watcher = new IntersectionObserver((entries) => {
            entries.forEach((entry) => { if (entry.isIntersecting) { load(entry.target); watcher.unobserve(entry.target); } });
        }, { root: scroller, rootMargin: '120% 60%' });
        figures.forEach((fig) => watcher.observe(fig));
    } else {
        figures.forEach(load);
    }

    // ── Zoom = wider pages. The point under the fingers / mouse stays where it is. ──
    const baseWidth = () => Math.max(200, Math.min(scroller.clientWidth - 24, MAX_PAGE_WIDTH));
    const applyZoom = (next, focus) => {
        next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
        const fx = focus?.x ?? scroller.clientWidth / 2;
        const fy = focus?.y ?? scroller.clientHeight / 2;
        const relX = scroller.scrollLeft + fx - stack.offsetLeft;
        const relY = scroller.scrollTop + fy - stack.offsetTop;
        const ratio = next / zoom;
        zoom = next;
        stack.style.width = `${Math.round(baseWidth() * zoom)}px`;
        scroller.scrollLeft = relX * ratio + stack.offsetLeft - fx;
        scroller.scrollTop = relY * ratio + stack.offsetTop - fy;
        root.classList.toggle('is-zoomed', zoom > 1.01);
        level.textContent = `${Math.round(zoom * 100)}%`;
        root.querySelector('[data-pcv-zoom="out"]').disabled = zoom <= MIN_ZOOM + 0.001;
        root.querySelector('[data-pcv-zoom="in"]').disabled = zoom >= MAX_ZOOM - 0.001;
    };
    const fitWidth = () => { stack.style.width = `${Math.round(baseWidth() * zoom)}px`; };
    const pointIn = (clientX, clientY) => {
        const r = scroller.getBoundingClientRect();
        return { x: clientX - r.left, y: clientY - r.top };
    };

    // ── Which page is on screen ──
    const updateCurrent = () => {
        const top = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.4;
        let found = 0;
        figures.forEach((fig, i) => { if (fig.getBoundingClientRect().top <= top) found = i; });
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) found = figures.length - 1;
        current = found;
        if (counter) counter.textContent = `${say('page', lang)} ${current + 1} ${say('of', lang)} ${pages.length}`;
        root.querySelector('[data-pcv-step="-1"]')?.toggleAttribute('disabled', current === 0);
        root.querySelector('[data-pcv-step="1"]')?.toggleAttribute('disabled', current === figures.length - 1);
    };
    let ticking = false;
    scroller.addEventListener('scroll', () => {
        if (scroller.scrollTop > 40) root.classList.add('is-moved');
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; updateCurrent(); });
    }, { passive: true });
    const goTo = (i, smooth = true) => {
        const fig = figures[Math.min(Math.max(0, i), figures.length - 1)];
        if (!fig) return;
        load(fig);
        scroller.scrollTo({ top: fig.offsetTop - 12, behavior: smooth ? 'smooth' : 'auto' });
    };

    // ── Two-finger pinch and double-tap (phones). One finger always just scrolls. ──
    let pinch = null;
    let lastTap = { t: 0, x: 0, y: 0 };
    let touchMoved = false;
    let lastTouchZoom = 0;
    const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    scroller.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
            const [a, b] = e.touches;
            pinch = { d: dist(a, b), zoom };
            touchMoved = true;
            e.preventDefault();
        } else if (e.touches.length === 1) {
            touchMoved = false;
        }
    }, { passive: false });
    let pinchFrame = 0;
    scroller.addEventListener('touchmove', (e) => {
        if (!pinch || e.touches.length < 2) { touchMoved = true; return; }
        e.preventDefault();
        const [a, b] = e.touches;
        const next = pinch.zoom * (dist(a, b) / pinch.d);
        const mid = pointIn((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
        cancelAnimationFrame(pinchFrame);
        pinchFrame = requestAnimationFrame(() => applyZoom(next, mid));
        root.classList.add('is-moved');
    }, { passive: false });
    scroller.addEventListener('touchend', (e) => {
        if (pinch) {
            if (e.touches.length < 2) {
                pinch = null;
                if (zoom < 1.08) applyZoom(1);
            }
            return;
        }
        if (touchMoved || e.changedTouches.length !== 1) return;
        const t = e.changedTouches[0];
        const now = Date.now();
        if (now - lastTap.t < 320 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 40) {
            e.preventDefault();
            applyZoom(zoom > 1.01 ? 1 : 2.5, pointIn(t.clientX, t.clientY));
            lastTouchZoom = now;
            lastTap = { t: 0, x: 0, y: 0 };
            root.classList.add('is-moved');
        } else {
            lastTap = { t: now, x: t.clientX, y: t.clientY };
        }
    });
    scroller.addEventListener('dblclick', (e) => {
        if (Date.now() - lastTouchZoom < 700) return;
        applyZoom(zoom > 1.01 ? 1 : 2.5, pointIn(e.clientX, e.clientY));
    });
    scroller.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        applyZoom(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), pointIn(e.clientX, e.clientY));
    }, { passive: false });

    // ── Mouse: drag the sheet around while zoomed in ──
    let drag = null;
    scroller.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || zoom <= 1.01) return;
        drag = { x: e.clientX, y: e.clientY, l: scroller.scrollLeft, t: scroller.scrollTop };
        scroller.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', onDrag);
    window.addEventListener('pointerup', endDrag);
    function onDrag(e) {
        if (!drag) return;
        scroller.scrollLeft = drag.l - (e.clientX - drag.x);
        scroller.scrollTop = drag.t - (e.clientY - drag.y);
    }
    function endDrag() {
        drag = null;
        scroller.classList.remove('is-dragging');
    }

    root.addEventListener('click', (e) => {
        if (e.target.closest('[data-pcv-close]')) { close(); return; }
        const z = e.target.closest('[data-pcv-zoom]');
        if (z) {
            const how = z.dataset.pcvZoom;
            applyZoom(how === 'fit' ? 1 : how === 'in' ? zoom * 1.5 : zoom / 1.5);
            return;
        }
        const step = e.target.closest('[data-pcv-step]');
        if (step) { goTo(current + Number(step.dataset.pcvStep)); return; }
        if (e.target.closest('[data-pcv-save]')) { savePage(pages[current], current, lang, title); return; }
        if (e.target.closest('[data-pcv-print]')) printPages(pages, title);
    });
    const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
        if (e.key === 'Tab') {
            // Tab goes round the reader's own buttons, never to the page behind it.
            const stops = [...root.querySelectorAll('button:not(:disabled), a[href]')].filter((el) => el.offsetParent);
            const at = stops.indexOf(document.activeElement);
            if (e.shiftKey ? at <= 0 : at === stops.length - 1) {
                e.preventDefault();
                stops[e.shiftKey ? stops.length - 1 : 0]?.focus();
            }
            return;
        }
        if (e.target.closest?.('input, textarea, select')) return;
        if (e.key === '+' || e.key === '=') { e.preventDefault(); applyZoom(zoom * 1.5); }
        else if (e.key === '-' || e.key === '_') { e.preventDefault(); applyZoom(zoom / 1.5); }
        else if (e.key === '0') { e.preventDefault(); applyZoom(1); }
        else if (many && (e.key === 'PageDown' || (e.key === 'ArrowRight' && zoom <= 1.01))) { e.preventDefault(); goTo(current + 1); }
        else if (many && (e.key === 'PageUp' || (e.key === 'ArrowLeft' && zoom <= 1.01))) { e.preventDefault(); goTo(current - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    const onResize = () => { fitWidth(); updateCurrent(); };
    window.addEventListener('resize', onResize);
    // The phone's back button closes the viewer instead of leaving the portal.
    const onPop = () => close(true);
    try { history.pushState({ pcv: 1 }, ''); window.addEventListener('popstate', onPop); } catch { /* sandboxed preview */ }
    document.documentElement.classList.add('pcv-open');

    function close(fromHistory = false) {
        if (!open || open.root !== root) return;
        open = null;
        watcher?.disconnect();
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('popstate', onPop);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onDrag);
        window.removeEventListener('pointerup', endDrag);
        if (!fromHistory && history.state?.pcv) { try { history.back(); } catch { /* ignore */ } }
        document.documentElement.classList.remove('pcv-open');
        root.classList.add('is-leaving');
        setTimeout(() => root.remove(), 200);
        lastFocus?.focus?.();
    }

    open = { root, close };
    fitWidth();
    applyZoom(1);
    load(figures[current]);
    if (current > 0) goTo(current, false);
    updateCurrent();
    requestAnimationFrame(() => root.classList.add('is-in'));
    scroller.focus({ preventScroll: true });
}

async function savePage(page, index, lang, title) {
    const name = `${(title || 'photocopy').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'photocopy'}-${index + 1}.jpg`;
    try {
        const blob = await (await fetch(page.url)).blob();
        const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
        // Phones: the share sheet has "Save image" / "Save to Photos", which parents know.
        if (navigator.canShare?.({ files: [file] }) && window.matchMedia?.('(pointer: coarse)').matches) {
            await navigator.share({ files: [file], title: name });
            return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast(say('saved', lang));
    } catch (error) {
        if (error?.name === 'AbortError') return;
        toast(say('noSave', lang));
    }
}

function toast(text) {
    import('../../ui/effects.js').then((m) => m.showToast(text, 'info')).catch(() => {});
}

/** Prints every page, one per sheet of paper. */
function printPages(pages, title) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title || 'Photocopy')}</title>
        <style>@page{margin:8mm}html,body{margin:0}img{display:block;width:100%;height:auto;max-height:100vh;object-fit:contain;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}</style>
        </head><body>${pages.map((p) => `<img src="${esc(p.url)}" alt="">`).join('')}</body></html>`;
    const runPrint = (win, cleanup) => {
        const imgs = [...win.document.images];
        Promise.all(imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))))
            .then(() => setTimeout(() => {
                win.focus();
                win.print();
                cleanup?.();
            }, 150));
    };
    // iPhones and iPads print the whole page from a hidden frame, so they get a page of their own.
    if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
        const win = window.open('', '_blank');
        if (!win) return;
        win.document.write(html);
        win.document.close();
        runPrint(win);
        return;
    }
    const frame = document.createElement('iframe');
    frame.className = 'pcv-print-frame';
    frame.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frame);
    frame.contentDocument.open();
    frame.contentDocument.write(html);
    frame.contentDocument.close();
    runPrint(frame.contentWindow, () => setTimeout(() => frame.remove(), 60000));
}

export { pageCountLabel };
