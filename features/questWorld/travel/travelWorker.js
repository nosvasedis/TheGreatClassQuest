/** Paints the wide land for the travelling view away from the page: one job, one picture and its relief. */
import { createLandRenderer } from '../land/landRenderer.js';

self.onmessage = async ({ data }) => {
    try {
        const started = performance.now();
        const renderer = createLandRenderer();
        const height = Math.round((data.width * data.window[3]) / data.window[2]);
        const whole = new OffscreenCanvas(data.width, height);
        const ctx = whole.getContext('2d');
        const { relief } = renderer.renderTravel(data, ({ picture, x, width, lap }) => {
            ctx.drawImage(picture, lap, 0, width, height, x, 0, width, height);
            picture.close?.();
        });
        renderer.destroy();
        const bitmap = await createImageBitmap(whole);
        self.postMessage({ bitmap, relief, ms: Math.round(performance.now() - started) }, [bitmap]);
        self.postMessage({ blob: await whole.convertToBlob({ type: 'image/webp', quality: 0.92 }) });
    } catch (error) {
        self.postMessage({ error: String(error?.stack || error) });
    }
};
