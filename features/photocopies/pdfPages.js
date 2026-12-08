// features/photocopies/pdfPages.js — draws a PDF's pages as pictures (loaded only when a teacher
// adds a PDF), so families see the pages straight away on any phone instead of a file to open.
import { MAX_PDF_PAGES, PAGE_LONG_SIDE } from './photocopyCore.mjs';

let pdfjsPromise = null;

function loadPdfJs() {
    if (!pdfjsPromise) {
        pdfjsPromise = Promise.all([
            import('pdfjs-dist/legacy/build/pdf.min.mjs'),
            import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
        ]).then(([pdfjs, worker]) => {
            pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
            return pdfjs;
        }).catch((error) => {
            pdfjsPromise = null;
            throw error;
        });
    }
    return pdfjsPromise;
}

/**
 * Calls onPage(canvas, index, total) for each page (at most MAX_PDF_PAGES), in order.
 * Returns { total, drawn } so the caller can say when a long PDF was cut short.
 */
export async function drawPdfPages(file, onPage) {
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    const task = pdfjs.getDocument({ data, isEvalSupported: false });
    const doc = await task.promise;
    try {
        const total = doc.numPages;
        const count = Math.min(total, MAX_PDF_PAGES);
        for (let index = 1; index <= count; index += 1) {
            const page = await doc.getPage(index);
            const base = page.getViewport({ scale: 1 });
            const scale = Math.min(3, PAGE_LONG_SIDE / Math.max(base.width, base.height));
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: ctx, viewport, background: '#ffffff' }).promise;
            page.cleanup();
            await onPage(canvas, index - 1, count);
        }
        return { total, drawn: count };
    } finally {
        task.destroy();
    }
}
