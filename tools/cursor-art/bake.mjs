// Paints every picture of the Quest cursor and writes ui/questCursorArt/*.js.
//   node tools/cursor-art/bake.mjs          (about 20 seconds; needs Playwright's Chromium for WebP)
// The list of pictures is ui/questCursorCore.mjs#ALL_FRAMES, the drawings are shapes.mjs.
import { availableParallelism } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ALL_FRAMES, CARRY_SIZES, FIRST_FRAMES, FOLD_SIZES, GLINTS, LOOPS, NUDGES, PRESS, ROAD_STEPS, SIZES } from '../../ui/questCursorCore.mjs';
import { form, melt, pose } from './shapes.mjs';
import { paint } from './render.mjs';

/** A picture's name, drawn. */
export function drawFrame(name) {
    let match;
    if ((match = name.match(/^(wait|progress)\.(\d+)$/))) return form(match[1], LOOPS[match[1]][match[2]]);
    if ((match = name.match(/^(.+)>(.+)\.(\d+)$/))) {
        const [, from, to, i] = match;
        return melt(form(from), form(to), ROAD_STEPS[i]);
    }
    if ((match = name.match(/^(.+)~(\d+)$/))) return pose(form(match[1], LOOPS[match[1]]?.[0]), { size: FOLD_SIZES[match[2]], glow: 1 + (1 - FOLD_SIZES[match[2]]) * 1.6 });
    if ((match = name.match(/^(.+)\+(\d+)$/))) return pose(form(match[1]), { charm: CARRY_SIZES[match[2]] });
    if ((match = name.match(/^(.+)!(.+)$/))) return pose(form(match[1]), PRESS[match[2]] || NUDGES[match[2]]);
    if ((match = name.match(/^(.+)\*(\d+)$/))) return pose(form(match[1]), { sheen: GLINTS[match[1]][match[2]] });
    return form(name);
}

if (!isMainThread && workerData?.cursorJobs) {
    parentPort.postMessage(workerData.cursorJobs.map(([name, size]) => {
        const made = drawFrame(name);
        return { name, size, hot: made.hot, rgba: paint(made, size).toString('base64') };
    }));
} else if (isMainThread && process.argv[1]?.endsWith('bake.mjs')) {
    const jobs = SIZES.flatMap(size => ALL_FRAMES.map(name => [name, size]));
    const hands = Math.max(1, Math.min(8, availableParallelism() - 2));
    const painted = (await Promise.all(Array.from({ length: hands }, (_, i) => new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { cursorJobs: jobs.filter((_, j) => j % hands === i) } });
        worker.once('message', resolve).once('error', reject);
    })))).flat();
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    const page = await browser.newPage();
    // Lossless: lossy WebP halves the colour resolution, which washes the thin gold edge out at 32px.
    // Rounding the colours to steps the eye cannot tell apart is what keeps the files small.
    const coded = await page.evaluate(painted => painted.map(({ rgba, size }) => {
        const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
        const bytes = Uint8ClampedArray.from(atob(rgba), c => c.charCodeAt(0));
        for (let i = 0; i < bytes.length; i++) bytes[i] = i % 4 === 3 ? Math.round(bytes[i] / 17) * 17 : Math.round(bytes[i] / 8) * 8;
        canvas.getContext('2d').putImageData(new ImageData(bytes, size), 0, 0);
        return canvas.toDataURL('image/webp', 1).split(',')[1];
    }), painted);
    await browser.close();
    const folder = new URL('../../ui/questCursorArt/', import.meta.url);
    mkdirSync(folder, { recursive: true });
    const table = Object.fromEntries(painted.map((item, i) => [`${item.size}/${item.name}`, [...item.hot, coded[i]]]));
    for (const size of SIZES) for (const part of ['first', 'more']) {
        const names = ALL_FRAMES.filter(name => FIRST_FRAMES.includes(name) === (part === 'first'));
        const text = ['// Made by tools/cursor-art/bake.mjs: do not edit. { picture: [aiming point x, y, WebP] }', 'export default {',
            ...names.map(name => `    '${name}': ${JSON.stringify(table[`${size}/${name}`]).replaceAll('"', '\'').replaceAll(',', ', ')},`), '};', ''].join('\r\n');
        writeFileSync(new URL(`${part}${size}.js`, folder), text);
        console.log(part, size, names.length, 'pictures', Math.round(text.length / 1024), 'KiB');
    }
}
