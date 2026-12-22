// ui/quietDragonPictures.js — the addresses of the Quiet Dragon's pictures, and getting them ready.
// Written out one by one so the build gives each file a name that changes with its content; the
// service worker then keeps them on the device, and the second opening needs no network.
export const DRAGON_PICTURES = {
    'pile-moon': new URL('../assets/quiet-dragon/pile-moon.webp', import.meta.url).href,
    'pile-gold': new URL('../assets/quiet-dragon/pile-gold.webp', import.meta.url).href,
    'sleep-far-wing': new URL('../assets/quiet-dragon/sleep-far-wing.webp', import.meta.url).href,
    'sleep-body': new URL('../assets/quiet-dragon/sleep-body.webp', import.meta.url).href,
    'sleep-tail': new URL('../assets/quiet-dragon/sleep-tail.webp', import.meta.url).href,
    'sleep-wing': new URL('../assets/quiet-dragon/sleep-wing.webp', import.meta.url).href,
    'sleep-head': new URL('../assets/quiet-dragon/sleep-head.webp', import.meta.url).href,
    'sleep-peek': new URL('../assets/quiet-dragon/sleep-peek.webp', import.meta.url).href,
    'awake-far-wing': new URL('../assets/quiet-dragon/awake-far-wing.webp', import.meta.url).href,
    'awake-body': new URL('../assets/quiet-dragon/awake-body.webp', import.meta.url).href,
    'awake-wing': new URL('../assets/quiet-dragon/awake-wing.webp', import.meta.url).href,
    'awake-head': new URL('../assets/quiet-dragon/awake-head.webp', import.meta.url).href,
    'awake-stern': new URL('../assets/quiet-dragon/awake-stern.webp', import.meta.url).href,
    'pleased-far-wing': new URL('../assets/quiet-dragon/pleased-far-wing.webp', import.meta.url).href,
    'pleased-body': new URL('../assets/quiet-dragon/pleased-body.webp', import.meta.url).href,
    'pleased-wing': new URL('../assets/quiet-dragon/pleased-wing.webp', import.meta.url).href,
    'pleased-head': new URL('../assets/quiet-dragon/pleased-head.webp', import.meta.url).href,
    'pleased-blink': new URL('../assets/quiet-dragon/pleased-blink.webp', import.meta.url).href,
    'treasure-1': new URL('../assets/quiet-dragon/treasure-1.webp', import.meta.url).href,
    'treasure-2': new URL('../assets/quiet-dragon/treasure-2.webp', import.meta.url).href,
    'treasure-3': new URL('../assets/quiet-dragon/treasure-3.webp', import.meta.url).href,
    'treasure-4': new URL('../assets/quiet-dragon/treasure-4.webp', import.meta.url).href,
    'treasure-5': new URL('../assets/quiet-dragon/treasure-5.webp', import.meta.url).href,
    'treasure-6': new URL('../assets/quiet-dragon/treasure-6.webp', import.meta.url).href,
    'treasure-7': new URL('../assets/quiet-dragon/treasure-7.webp', import.meta.url).href,
    'treasure-8': new URL('../assets/quiet-dragon/treasure-8.webp', import.meta.url).href,
    'cave-moon': new URL('../assets/quiet-dragon/cave-moon.webp', import.meta.url).href,
    'cave-gold': new URL('../assets/quiet-dragon/cave-gold.webp', import.meta.url).href,
    'cave-ember': new URL('../assets/quiet-dragon/cave-ember.webp', import.meta.url).href,
    'cave-front': new URL('../assets/quiet-dragon/cave-front.webp', import.meta.url).href,
    'arch-a': new URL('../assets/quiet-dragon/arch-a.webp', import.meta.url).href,
    'arch-b': new URL('../assets/quiet-dragon/arch-b.webp', import.meta.url).href
};

// What the way in and the sleeping dragon need. The rest can arrive while the class settles.
const FIRST = ['arch-a', 'arch-b', 'cave-moon', 'cave-front', 'pile-moon', 'sleep-far-wing', 'sleep-body', 'sleep-tail', 'sleep-wing', 'sleep-head'];

const ready = new Map();
function fetchPicture(name) {
    if (!ready.has(name)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = DRAGON_PICTURES[name];
        // decode() leaves the picture ready to paint, so the camera never waits for one mid-flight.
        ready.set(name, img.decode().then(() => img, () => { ready.delete(name); return null; }));
    }
    return ready.get(name);
}

/** Resolves when the first pictures can be painted, or after `wait` ms on a slow line. */
export function firstPicturesReady(wait = 1500) {
    return Promise.race([Promise.all(FIRST.map(fetchPicture)), new Promise((resolve) => setTimeout(resolve, wait))]);
}

/** Resolves when every picture has arrived or failed. */
export function allPicturesReady() {
    return Promise.all(Object.keys(DRAGON_PICTURES).map(fetchPicture));
}

/** One <img> on the stage, asked for once more if it failed. Resolves whether it can be painted. */
async function paintable(img, wait) {
    const decoded = () => img.decode().then(() => true, () => false);
    if (await decoded()) return true;
    await new Promise((resolve) => setTimeout(resolve, wait));
    const { src } = img;
    img.src = src;
    return decoded();
}

/**
 * Resolves true only if every one of these <img> can be painted, so a pose is never shown with a
 * part missing. It asks the stage's own pictures: a preloaded copy says nothing about a broken one.
 */
export function picturesWhole(imgs, { wait = 1200 } = {}) {
    return Promise.all([...imgs].map((img) => paintable(img, wait))).then((all) => all.every(Boolean));
}

/** Lets go of the decoded pictures when the stage closes (the browser's cache keeps the files). */
export function releasePictures() { ready.clear(); }
