// features/photocopies/docxPages.js — draws a Word document (.docx) as page pictures (loaded only
// when a teacher adds one), so families see the worksheet on any phone without a Word app. The
// original .docx is kept as well, for families who want to open or print it.
import { MAX_PDF_PAGES, PAGE_LONG_SIDE } from './photocopyCore.mjs';

const A4_RATIO = 297 / 210;

let libsPromise = null;
function loadLibs() {
    if (!libsPromise) {
        libsPromise = Promise.all([import('docx-preview'), import('html2canvas-pro')])
            .then(([docx, h2c]) => ({ renderAsync: docx.renderAsync, html2canvas: h2c.default || h2c }))
            .catch((error) => {
                libsPromise = null;
                throw error;
            });
    }
    return libsPromise;
}

function waitForImages(root) {
    return Promise.all([...root.querySelectorAll('img')].map((img) => (img.complete ? null
        : new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; }))));
}

/** A page taller than A4 (Word saved no page marks) is cut into A4-shaped pieces. */
function* slices(canvas) {
    const pageHeight = Math.round(canvas.width * A4_RATIO);
    if (canvas.height <= pageHeight * 1.08) {
        yield canvas;
        return;
    }
    for (let top = 0; top < canvas.height; top += pageHeight) {
        const height = Math.min(pageHeight, canvas.height - top);
        if (height < pageHeight * 0.06) break; // a sliver of empty margin is not a page
        const piece = document.createElement('canvas');
        piece.width = canvas.width;
        piece.height = pageHeight;
        const ctx = piece.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, piece.width, piece.height);
        ctx.drawImage(canvas, 0, top, canvas.width, height, 0, 0, canvas.width, height);
        yield piece;
    }
}

/**
 * Calls onPage(canvas, index, total) for each page (at most MAX_PDF_PAGES), in order.
 * Returns { total, drawn } like drawPdfPages.
 */
export async function drawDocxPages(file, onPage) {
    const { renderAsync, html2canvas } = await loadLibs();
    const host = document.createElement('div');
    // Laid out off screen at full size: html2canvas needs real layout, the teacher sees nothing.
    host.style.cssText = 'position:fixed;left:-30000px;top:0;width:1000px;pointer-events:none;background:#fff;';
    host.setAttribute('aria-hidden', 'true');
    const styles = document.createElement('div');
    const body = document.createElement('div');
    host.append(styles, body);
    document.body.appendChild(host);
    try {
        await renderAsync(file, body, styles, {
            inWrapper: false,
            breakPages: true,
            ignoreLastRenderedPageBreak: false,
            renderHeaders: true,
            renderFooters: true,
            renderComments: false,
            renderChanges: false,
            useBase64URL: true,
            experimental: true
        });
        await waitForImages(body);
        try { await document.fonts?.ready; } catch { /* fonts API missing: draw with what is there */ }
        const sections = [...body.querySelectorAll('section.docx')];
        if (!sections.length) throw new Error('This Word file has no pages to show.');

        const pages = [];
        for (const section of sections) {
            section.style.margin = '0';
            section.style.boxShadow = 'none';
            const width = section.offsetWidth || 794;
            const canvas = await html2canvas(section, {
                backgroundColor: '#ffffff',
                scale: Math.min(2.5, PAGE_LONG_SIDE / Math.round(width * A4_RATIO)),
                useCORS: true,
                logging: false
            });
            for (const piece of slices(canvas)) {
                pages.push(piece);
                if (pages.length > MAX_PDF_PAGES) break;
            }
            if (pages.length > MAX_PDF_PAGES) break;
        }
        const drawn = Math.min(pages.length, MAX_PDF_PAGES);
        for (let i = 0; i < drawn; i += 1) await onPage(pages[i], i, drawn);
        return { total: pages.length, drawn };
    } finally {
        host.remove();
    }
}
