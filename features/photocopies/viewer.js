// features/photocopies/viewer.js — the photocopy "light table": one page at a time on a warm desk,
// big arrows, swipe, pinch or double-tap to zoom, save, print. Shared by the Family Portal and the
// teacher's Quest Board. Built for parents who are not at home with apps: every button says what
// it does in words, in Greek first for Greek families.
import '../../styles/photocopies_viewer.css';
import { pageCountLabel, documentKind } from './photocopyCore.mjs';

const WORDS = {
    close: ['Close', 'Κλείσιμο'],
    prev: ['Previous page', 'Προηγούμενη σελίδα'],
    next: ['Next page', 'Επόμενη σελίδα'],
    save: ['Save page', 'Αποθήκευση'],
    print: ['Print', 'Εκτύπωση'],
    pdf: ['Open PDF', 'Άνοιγμα PDF'],
    word: ['Open in Word', 'Άνοιγμα Word'],
    page: ['Page', 'Σελίδα'],
    of: ['of', 'από'],
    zoom: ['Double-tap or pinch to zoom', 'Πατήστε δύο φορές ή ανοίξτε με δύο δάχτυλα για μεγέθυνση'],
    zoomIn: ['Zoom in', 'Μεγέθυνση'],
    zoomOut: ['Zoom out', 'Σμίκρυνση'],
    saved: ['Page saved', 'Η σελίδα αποθηκεύτηκε'],
    noSave: ['Could not save. Press and hold the page to save it instead.', 'Δεν έγινε αποθήκευση. Πατήστε παρατεταμένα τη σελίδα για να την αποθηκεύσετε.']
};

let open = null;

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function say(key, lang) {
    const [en, el] = WORDS[key];
    if (lang === 'el') return el;
    if (lang === 'bi') return el;
    return en;
}

function sayBi(key, lang) {
    const [en, el] = WORDS[key];
    if (lang === 'bi') return `${el}<small>${en}</small>`;
    return lang === 'el' ? el : en;
}

/**
 * @param {{ pages: Array<{url:string, thumb?:string, w?:number, h?:number}>, files?: Array<{url:string,name?:string}>,
 *           start?: number, lang?: 'el'|'en'|'bi', title?: string }} opts
 */
export function openPhotocopyViewer({ pages = [], files = [], start = 0, lang = 'en', title = '' } = {}) {
    if (open) open.close();
    if (!pages.length && files.length) {
        window.open(files[0].url, '_blank', 'noopener');
        return;
    }
    if (!pages.length) return;

    const root = document.createElement('div');
    root.className = 'pcv';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', title || say('page', lang));
    root.dataset.lang = lang;
    const many = pages.length > 1;
    root.innerHTML = `
        <div class="pcv__top">
            <p class="pcv__title">${esc(title)}<span class="pcv__count" aria-live="polite"></span></p>
            <button type="button" class="pcv__close" data-pcv-close><i class="fas fa-xmark" aria-hidden="true"></i><span>${sayBi('close', lang)}</span></button>
        </div>
        <div class="pcv__stage">
            <div class="pcv__track">
                ${pages.map((page, i) => `
                    <figure class="pcv__slide" data-pcv-slide="${i}">
                        <div class="pcv__paper" style="${page.w && page.h ? `--pcv-ratio:${page.w}/${page.h}` : ''}">
                            <img ${i === start ? `src="${esc(page.url)}"` : `data-src="${esc(page.url)}"`} alt="${esc(`${say('page', lang)} ${i + 1}`)}" draggable="false"
                                style="${page.thumb ? `background-image:url('${esc(page.thumb)}')` : ''}">
                        </div>
                    </figure>`).join('')}
            </div>
            ${many ? `
                <button type="button" class="pcv__arrow pcv__arrow--prev" data-pcv-step="-1" aria-label="${esc(say('prev', lang))}"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                <button type="button" class="pcv__arrow pcv__arrow--next" data-pcv-step="1" aria-label="${esc(say('next', lang))}"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>` : ''}
            <p class="pcv__hint">${esc(say('zoom', lang))}</p>
        </div>
        ${many ? `<div class="pcv__dots" role="tablist">${pages.map((page, i) => `<button type="button" class="pcv__dot" data-pcv-go="${i}" aria-label="${esc(`${say('page', lang)} ${i + 1}`)}"><img src="${esc(page.thumb || page.url)}" alt="" loading="lazy"><span>${i + 1}</span></button>`).join('')}</div>` : ''}
        <div class="pcv__bar">
            <button type="button" class="pcv__btn" data-pcv-save><i class="fas fa-download" aria-hidden="true"></i><span>${sayBi('save', lang)}</span></button>
            <button type="button" class="pcv__btn" data-pcv-print><i class="fas fa-print" aria-hidden="true"></i><span>${sayBi('print', lang)}</span></button>
            ${files.slice(0, 2).map((file) => {
                const word = documentKind({ name: file.path || file.name }) === 'docx';
                return `<a class="pcv__btn" href="${esc(file.url)}" target="_blank" rel="noopener" ${word ? `download="${esc(file.name || 'photocopy.docx')}"` : ''}><i class="fas ${word ? 'fa-file-word' : 'fa-file-pdf'}" aria-hidden="true"></i><span>${sayBi(word ? 'word' : 'pdf', lang)}</span></a>`;
            }).join('')}
            <span class="pcv__zoom">
                <button type="button" class="pcv__btn pcv__btn--round" data-pcv-zoom="-1" aria-label="${esc(say('zoomOut', lang))}"><i class="fas fa-magnifying-glass-minus" aria-hidden="true"></i></button>
                <button type="button" class="pcv__btn pcv__btn--round" data-pcv-zoom="1" aria-label="${esc(say('zoomIn', lang))}"><i class="fas fa-magnifying-glass-plus" aria-hidden="true"></i></button>
            </span>
        </div>`;

    document.body.appendChild(root);
    const lastFocus = document.activeElement;
    const track = root.querySelector('.pcv__track');
    const stage = root.querySelector('.pcv__stage');
    const counter = root.querySelector('.pcv__count');
    let index = Math.min(Math.max(0, start), pages.length - 1);
    let zoom = { scale: 1, x: 0, y: 0 };

    const currentImg = () => root.querySelector(`[data-pcv-slide="${index}"] img`);
    const applyZoom = (animate = true) => {
        const img = currentImg();
        if (!img) return;
        img.style.transition = animate ? 'transform 0.22s ease' : 'none';
        img.style.transform = zoom.scale === 1 ? '' : `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
        root.classList.toggle('is-zoomed', zoom.scale > 1);
    };
    const resetZoom = () => { zoom = { scale: 1, x: 0, y: 0 }; applyZoom(false); };
    const clampPan = () => {
        const img = currentImg();
        if (!img) return;
        const maxX = (img.clientWidth * (zoom.scale - 1)) / 2;
        const maxY = (img.clientHeight * (zoom.scale - 1)) / 2;
        zoom.x = Math.min(maxX, Math.max(-maxX, zoom.x));
        zoom.y = Math.min(maxY, Math.max(-maxY, zoom.y));
    };

    const load = (i) => {
        const img = root.querySelector(`[data-pcv-slide="${i}"] img`);
        if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    };
    const go = (next, animate = true) => {
        if (next < 0 || next >= pages.length) return;
        resetZoom();
        index = next;
        load(index); load(index + 1); load(index - 1);
        track.style.transition = animate ? 'transform 0.32s cubic-bezier(.2,.8,.2,1)' : 'none';
        track.style.transform = `translateX(${-index * 100}%)`;
        counter.textContent = many ? ` · ${say('page', lang)} ${index + 1} ${say('of', lang)} ${pages.length}` : '';
        root.querySelectorAll('[data-pcv-go]').forEach((dot) => dot.classList.toggle('is-on', Number(dot.dataset.pcvGo) === index));
        root.querySelector('.pcv__dot.is-on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: animate ? 'smooth' : 'auto' });
        root.querySelector('[data-pcv-step="-1"]')?.toggleAttribute('disabled', index === 0);
        root.querySelector('[data-pcv-step="1"]')?.toggleAttribute('disabled', index === pages.length - 1);
    };

    const setZoom = (scale, cx = 0, cy = 0) => {
        const next = Math.min(4, Math.max(1, scale));
        // Keep the point under the finger in place.
        const ratio = next / zoom.scale;
        zoom.x = (zoom.x - cx) * ratio + cx;
        zoom.y = (zoom.y - cy) * ratio + cy;
        zoom.scale = next;
        if (next === 1) { zoom.x = 0; zoom.y = 0; }
        clampPan();
        applyZoom();
    };

    // ── Touch / mouse: swipe between pages, pinch and drag to zoom/pan, double-tap to zoom ──
    const pointers = new Map();
    let gesture = null;
    let lastTap = 0;
    const centre = (e) => {
        const r = stage.getBoundingClientRect();
        return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
    };
    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        stage.setPointerCapture?.(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            gesture = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), scale: zoom.scale, mid: centre({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }) };
        } else {
            gesture = { kind: zoom.scale > 1 ? 'pan' : 'swipe', x: e.clientX, y: e.clientY, zx: zoom.x, zy: zoom.y, t: Date.now(), moved: false };
        }
    });
    stage.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId) || !gesture) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (gesture.kind === 'pinch' && pointers.size >= 2) {
            const [a, b] = [...pointers.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            zoom.scale = Math.min(4, Math.max(1, gesture.scale * (dist / gesture.dist)));
            clampPan();
            applyZoom(false);
            return;
        }
        const dx = e.clientX - gesture.x;
        const dy = e.clientY - gesture.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
        if (gesture.kind === 'pan') {
            zoom.x = gesture.zx + dx;
            zoom.y = gesture.zy + dy;
            clampPan();
            applyZoom(false);
        } else if (gesture.kind === 'swipe' && many) {
            track.style.transition = 'none';
            const edge = (index === 0 && dx > 0) || (index === pages.length - 1 && dx < 0) ? 0.3 : 1;
            track.style.transform = `translateX(calc(${-index * 100}% + ${dx * edge}px))`;
        }
    });
    const end = (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.delete(e.pointerId);
        if (!gesture) return;
        if (gesture.kind === 'pinch') {
            if (pointers.size < 2) gesture = null;
            if (zoom.scale < 1.05) resetZoom();
            return;
        }
        const dx = e.clientX - gesture.x;
        if (gesture.kind === 'swipe') {
            const fast = Math.abs(dx) > 40 && Date.now() - gesture.t < 350;
            if (many && (Math.abs(dx) > stage.clientWidth * 0.18 || fast)) go(index + (dx < 0 ? 1 : -1));
            else go(index);
        }
        if (!gesture.moved && e.pointerType !== 'mouse') {
            const now = Date.now();
            if (now - lastTap < 320) {
                const c = centre(e);
                setZoom(zoom.scale > 1 ? 1 : 2.4, c.x, c.y);
                lastTap = 0;
            } else lastTap = now;
        }
        gesture = null;
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('dblclick', (e) => {
        if (e.target.closest('button')) return;
        const c = centre(e);
        setZoom(zoom.scale > 1 ? 1 : 2.4, c.x, c.y);
    });
    stage.addEventListener('wheel', (e) => {
        if (!e.ctrlKey && zoom.scale === 1) return;
        e.preventDefault();
        const c = centre(e);
        setZoom(zoom.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), c.x, c.y);
    }, { passive: false });

    root.addEventListener('click', (e) => {
        if (e.target.closest('[data-pcv-close]')) { close(); return; }
        const step = e.target.closest('[data-pcv-step]');
        if (step) { go(index + Number(step.dataset.pcvStep)); return; }
        const dot = e.target.closest('[data-pcv-go]');
        if (dot) { go(Number(dot.dataset.pcvGo)); return; }
        const z = e.target.closest('[data-pcv-zoom]');
        if (z) { setZoom(Number(z.dataset.pcvZoom) > 0 ? zoom.scale * 1.6 : 1); return; }
        if (e.target.closest('[data-pcv-save]')) { savePage(pages[index], index, lang, title); return; }
        if (e.target.closest('[data-pcv-print]')) printPages(pages, title);
    });
    const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        else if (e.key === 'ArrowRight') go(index + 1);
        else if (e.key === 'ArrowLeft') go(index - 1);
    };
    document.addEventListener('keydown', onKey, true);
    // The phone's back button closes the viewer instead of leaving the portal.
    const onPop = () => close(true);
    try { history.pushState({ pcv: 1 }, ''); window.addEventListener('popstate', onPop); } catch { /* sandboxed preview */ }
    document.documentElement.classList.add('pcv-open');

    function close(fromHistory = false) {
        if (!open || open.root !== root) return;
        open = null;
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('popstate', onPop);
        if (!fromHistory && history.state?.pcv) { try { history.back(); } catch { /* ignore */ } }
        document.documentElement.classList.remove('pcv-open');
        root.classList.add('is-leaving');
        setTimeout(() => root.remove(), 200);
        lastFocus?.focus?.();
    }

    open = { root, close };
    go(index, false);
    requestAnimationFrame(() => root.classList.add('is-in'));
    root.querySelector('[data-pcv-close]').focus();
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
