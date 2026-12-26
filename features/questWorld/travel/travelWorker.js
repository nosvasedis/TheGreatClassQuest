/** Paints away from the page: the wide land for the travelling view with its relief, or the clearing round one class's campfire and the leaves before it. */
import { createLandRenderer } from '../land/landRenderer.js';
import { CAMP_EYE, buildCampPlan, campLight } from '../land/campPlan.mjs';
import { PLACE_EYE } from '../land/placePlan.mjs';

async function paintCamp({ season, realm, place, cloth, light, soft, width, detail }) {
    const renderer = createLandRenderer(); const height = Math.round((width * 9) / 16);
    const layer = (front) => {
        const canvas = new OffscreenCanvas(width, height);
        const picture = renderer.renderPlan(buildCampPlan({ season, place, realm, cloth, front }), { ...(place ? PLACE_EYE : CAMP_EYE), light, soft, width, height, detail, shadow: 2048, sprite: true, lights: campLight, sun: { centre: [0, 2, -12], w: 44, h: 30 } });
        canvas.getContext('2d').drawImage(picture, 0, 0); picture.close?.(); return canvas;
    };
    const both = [layer(false), layer(true)]; renderer.destroy();
    const bitmaps = await Promise.all(both.map((c) => createImageBitmap(c)));
    self.postMessage({ camp: bitmaps }, bitmaps);
    self.postMessage({ blobs: await Promise.all(both.map((c) => c.convertToBlob({ type: 'image/webp', quality: 0.9 }))) });
}

self.onmessage = async ({ data }) => {
    try {
        if (data.camp) { await paintCamp(data); return; }
        const started = performance.now();
        const renderer = createLandRenderer();
        const height = Math.round((data.width * data.window[3]) / data.window[2]);
        const whole = new OffscreenCanvas(data.width, height);
        const ctx = whole.getContext('2d');
        const { relief } = await renderer.renderTravel(data, ({ picture, x, y, width, height: tall, lap }) => {
            ctx.drawImage(picture, lap, lap, width, tall, x, y, width, tall);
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
