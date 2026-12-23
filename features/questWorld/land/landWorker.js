/**
 * Paints Quest World pictures away from the page, so nothing stutters while the
 * land is drawn. One job in, one picture out: `{ id, kind, options }` →
 * `{ id, bitmap, blob }`. The page keeps the blobs (worldPainter.js).
 */

import { createLandRenderer } from './landRenderer.js';

let renderer = null;

async function paint({ kind, options }) {
    renderer ||= createLandRenderer();
    const bitmap = kind === 'land' ? renderer.renderLand(options)
        : kind === 'ink' ? renderer.renderInk(options)
        : renderer.renderSprite(kind, options);
    // The bitmap goes straight on screen; the copy is packed for the next visit.
    const copy = new OffscreenCanvas(bitmap.width, bitmap.height);
    copy.getContext('2d').drawImage(bitmap, 0, 0);
    return { bitmap, blob: () => copy.convertToBlob({ type: 'image/webp', quality: 0.93 }) };
}

let queue = Promise.resolve();
self.onmessage = ({ data }) => {
    queue = queue.then(async () => {
        try {
            const { bitmap, blob } = await paint(data);
            self.postMessage({ id: data.id, bitmap }, [bitmap]);
            self.postMessage({ id: data.id, blob: await blob() });
        } catch (error) {
            self.postMessage({ id: data.id, error: String(error?.message || error) });
        }
    });
};
