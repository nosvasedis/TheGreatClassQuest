// features/photocopies/imagePrep.js — turns a photo or scan into a light, clear page picture.
// Photos of paper are shrunk to PAGE_LONG_SIDE, can be turned, and can be "cleaned": the greyish
// paper of a phone photo is lifted to white and the ink darkened, like a fresh photocopy.
import { PAGE_LONG_SIDE, THUMB_LONG_SIDE, MAX_PAGE_BYTES } from './photocopyCore.mjs';

/** Decodes an image file (phone photos come upright: the browser applies their rotation tag). */
export async function decodeImage(blob) {
    if (typeof createImageBitmap === 'function') {
        try {
            return await createImageBitmap(blob, { imageOrientation: 'from-image' });
        } catch { /* HEIC and other odd files fall back to <img> below */ }
    }
    const url = URL.createObjectURL(blob);
    try {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        await img.decode();
        return img;
    } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}

function sourceSize(source) {
    return { w: source.naturalWidth || source.width, h: source.naturalHeight || source.height };
}

/** Draws `source` turned by `quarterTurns` × 90° and scaled to fit `longSide`. */
export function drawPage(source, { quarterTurns = 0, longSide = PAGE_LONG_SIDE } = {}) {
    const { w, h } = sourceSize(source);
    const scale = Math.min(1, longSide / Math.max(w, h));
    const dw = Math.max(1, Math.round(w * scale));
    const dh = Math.max(1, Math.round(h * scale));
    const turns = ((quarterTurns % 4) + 4) % 4;
    const canvas = document.createElement('canvas');
    canvas.width = turns % 2 ? dh : dw;
    canvas.height = turns % 2 ? dw : dh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((turns * Math.PI) / 2);
    ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return canvas;
}

/**
 * Makes a photographed sheet look photocopied: the paper's grey (the bright end of the picture)
 * becomes white and the ink's grey becomes darker. Colours stay, only stretched.
 */
export function cleanPage(canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = image.data;
    // One histogram per colour: lamp-lit paper is yellowish, so each colour is balanced on its own
    // and the paper comes out neutral white instead of cream.
    const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
    const step = Math.max(1, Math.floor(d.length / 4 / 60000)) * 4;
    let samples = 0;
    for (let i = 0; i < d.length; i += step) {
        hist[0][d[i]] += 1;
        hist[1][d[i + 1]] += 1;
        hist[2][d[i + 2]] += 1;
        samples += 1;
    }
    const at = (h, share) => {
        let seen = 0;
        for (let v = 0; v < 256; v += 1) {
            seen += h[v];
            if (seen >= samples * share) return v;
        }
        return 255;
    };
    const luts = hist.map((h) => {
        // Paper is most of a worksheet, so the 60th percentile is safely paper; ink sits in the darkest 2%.
        const paper = Math.max(at(h, 0.6), 110);
        const ink = Math.min(at(h, 0.02), paper - 60);
        const range = Math.max(40, paper - 4 - ink);
        const lut = new Uint8ClampedArray(256);
        for (let v = 0; v < 256; v += 1) {
            const t = Math.min(1, Math.max(0, (v - ink) / range));
            // A gentle curve keeps pencil lines visible while the paper goes clean white.
            lut[v] = Math.round(255 * Math.pow(t, 1.35));
        }
        return lut;
    });
    for (let i = 0; i < d.length; i += 4) {
        d[i] = luts[0][d[i]];
        d[i + 1] = luts[1][d[i + 1]];
        d[i + 2] = luts[2][d[i + 2]];
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
}

function toBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This picture could not be prepared.'))), 'image/jpeg', quality);
    });
}

/** JPEG under MAX_PAGE_BYTES (quality steps down for very busy pages). */
export async function encodePage(canvas) {
    let quality = 0.84;
    let blob = await toBlob(canvas, quality);
    while (blob.size > MAX_PAGE_BYTES * 0.92 && quality > 0.5) {
        quality -= 0.1;
        blob = await toBlob(canvas, quality);
    }
    return blob;
}

/** The full page and its small preview, ready to upload. */
export async function preparePage(source, { quarterTurns = 0, clean = false } = {}) {
    const canvas = drawPage(source, { quarterTurns });
    if (clean) cleanPage(canvas);
    const blob = await encodePage(canvas);
    const thumbCanvas = drawPage(canvas, { longSide: THUMB_LONG_SIDE });
    const thumb = await toBlob(thumbCanvas, 0.78);
    return { blob, thumb, w: canvas.width, h: canvas.height };
}

/** A quick on-screen preview of how the page will look (small, so turning/cleaning feels instant). */
export function previewUrl(source, { quarterTurns = 0, clean = false } = {}) {
    const canvas = drawPage(source, { quarterTurns, longSide: THUMB_LONG_SIDE });
    if (clean) cleanPage(canvas);
    return canvas.toDataURL('image/jpeg', 0.8);
}
