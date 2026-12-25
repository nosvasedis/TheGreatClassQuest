/**
 * <sky-cloud name="tower-1">: one sculpted cloud. Write it into any HTML; it fetches its picture,
 * lights it for the sky of the moment (skyCloudLight.mjs) and, when the hour or the weather turns,
 * lets the new light rise over the old one. `flipped` = the page mirrors it, `far` = 0 near to 1 far.
 *
 * Weak laptops: a cloud is lit once, on a small canvas, and then only moves. Finished clouds are
 * kept and shared between skies, one is lit per frame, and a sky that is not on screen waits.
 */
import { cloudLight, cloudLightKey, paintCloudLight } from './skyCloudLight.mjs';
import { CLOUD_FILES } from './skyCloudFiles.mjs';

/** [width, height, address] of a cloud by name. */
function fileOf(name) {
    const [family, i] = String(name).split('-');
    return CLOUD_FILES[family]?.[i] || CLOUD_FILES.cumulus[0];
}

let sky = null;
const shown = new Set();

/** The stage tells every cloud what light it stands in (skyWeatherStage.js#applySkyScene). */
export function setCloudSky(scene) {
    const turned = !sky || cloudLightKey(sky) !== cloudLightKey(scene);
    sky = scene;
    if (turned) shown.forEach((el) => el.relight());
}

// ─── Lighting, one cloud a frame ─────────────────────────────────────────────
const pictures = new Map();
function pictureOf(name) {
    if (!pictures.has(name)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = fileOf(name)[2];
        pictures.set(name, img.decode().then(() => img).catch((e) => { pictures.delete(name); throw e; }));
    }
    return pictures.get(name);
}

const KEEP = 40;
const finished = new Map();
let line = Promise.resolve();
const frame = () => new Promise((go) => { if (document.hidden) setTimeout(go, 0); else requestAnimationFrame(go); });

function litCloud(name, width, flipped, far, scene) {
    const key = [name, width, flipped, far, cloudLightKey(scene)].join('|');
    let made = finished.get(key);
    if (made) finished.delete(key);
    else {
        made = pictureOf(name).then((img) => {
            const turn = line.then(frame).then(() => {
                const c = document.createElement('canvas');
                c.width = width;
                c.height = Math.round((width * img.naturalHeight) / img.naturalWidth);
                const g = c.getContext('2d', { willReadFrequently: true });
                g.imageSmoothingQuality = 'high';
                g.drawImage(img, 0, 0, c.width, c.height);
                const data = g.getImageData(0, 0, c.width, c.height);
                paintCloudLight(data.data, cloudLight(scene), { flipped, far });
                g.putImageData(data, 0, 0);
                return c;
            });
            line = turn.catch(() => {});
            return turn;
        });
        made.catch(() => finished.delete(key));
    }
    finished.set(key, made);
    if (finished.size > KEEP) finished.delete(finished.keys().next().value);
    return made;
}

// ─── The element ─────────────────────────────────────────────────────────────
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
const MELT = 8000;
let watcher = null;
/** Watches the sky a cloud belongs to, not the cloud: it is ready before it drifts in. */
function watch(el) {
    if (typeof IntersectionObserver === 'undefined') { el.wake(); return; }
    watcher ||= new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        watcher.unobserve(target);
        target.skyClouds?.forEach((cloud) => cloud.wake());
        target.skyClouds = null;
    }));
    const home = el.closest('.wx-clouds') || el.parentElement;
    (home.skyClouds ||= new Set()).add(el);
    watcher.observe(home);
}

class SkyCloud extends Base {
    connectedCallback() {
        const [w, h] = fileOf(this.getAttribute('name'));
        this.style.aspectRatio = `${w} / ${h}`;
        shown.add(this);
        watch(this);
    }

    disconnectedCallback() { shown.delete(this); }

    wake() { this.awake = true; this.relight(); }

    async relight() {
        const scene = sky;
        if (!this.awake || !this.isConnected || !scene) return;
        const key = cloudLightKey(scene);
        if (this.wanted === key) return;
        this.wanted = key;
        const far = Number(this.getAttribute('far')) || 0;
        const near = far < 0.34;
        const lite = document.documentElement.dataset.wxLite === '1';
        const [w] = fileOf(this.getAttribute('name'));
        const width = Math.round(w * (lite ? 0.5 : near ? 1 : 0.62));
        let lit;
        try { lit = await litCloud(this.getAttribute('name'), width, this.hasAttribute('flipped'), far, scene); } catch { this.wanted = null; return; }
        if (this.wanted !== key || !this.isConnected) return;
        const next = document.createElement('canvas');
        next.width = lit.width; next.height = lit.height;
        next.getContext('2d').drawImage(lit, 0, 0);
        const old = [...this.children];
        this.append(next);
        const quick = document.documentElement.classList.contains('wx-instant') || !next.animate;
        if (quick) { old.forEach((c) => c.remove()); return; }
        next.animate({ opacity: [0, 1] }, { duration: old.length ? MELT : 700, easing: 'ease-in-out' }).finished
            .then(() => old.forEach((c) => c.remove())).catch(() => {});
    }
}
if (typeof customElements !== 'undefined' && !customElements.get('sky-cloud')) customElements.define('sky-cloud', SkyCloud);
