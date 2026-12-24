// ui/modals/raidBake.js — the raid's painted world as finished pictures.
//
// The place, Eldhorn and the glass are vector drawings with soft blurs. The browser draws such a picture
// again every time its size on screen changes, so a moving camera made it repaint the whole world and the
// film froze for a moment. Here each drawing is painted once onto a canvas; from then on the graphics
// card only slides and scales it. The film does this behind its dark curtain, and the Raid Hall that
// opens after a film borrows the same pictures. If anything fails, the drawings stay as they are.
import { coatFor } from '../../features/realmRaidArt.mjs';

const PLACES = ['sky', 'far', 'mid', 'near'];
const VIEW = 1300; // the shield's drawing board
/** How the glass looks inside its own picture (the page's stylesheet does not reach in there). */
const GLASS_CSS = `.eld-pane__dark{opacity:.34}.is-focus .eld-pane__dark{opacity:.55}
.eld-pane__lit{transform-box:view-box;transform-origin:50% 50%;transform:scale(var(--k))}
.eld-pane__facet{fill:#fff;opacity:.14}.eld-pane__edge{fill:none;stroke:rgba(8,12,34,.82);stroke-width:5}
.is-full .eld-pane__edge{stroke:#fff2bf}.is-focus .eld-pane__edge{stroke:#fff;stroke-width:9}
.eld-pane__logo{font-family:'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif}`;

/** The last place painted: { key, places, stag }. Dropped a while after the raid screens close. */
let painted = null;
let dropTimer = 0;

function canvasOf(w, h, className = '') {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    canvas.className = className;
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
}

async function pictureOf(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
}

/** Waits until the graphics card has really finished a canvas, not only been asked to. */
async function settled(canvas) {
    if (typeof createImageBitmap !== 'function') return;
    (await createImageBitmap(canvas, 0, 0, 1, 1)).close();
}

async function paint(sources, w, h, className, filter = '') {
    const canvas = canvasOf(w, h, className);
    const g = canvas.getContext('2d');
    if (filter) g.filter = filter;
    for (const src of sources) g.drawImage(await pictureOf(src), 0, 0, canvas.width, canvas.height);
    await settled(canvas);
    return canvas;
}

const canFilter = () => 'filter' in CanvasRenderingContext2D.prototype;

/** Paints the place and Eldhorn of `world` (an `.eld-world`), or hands back the ones already painted. */
async function paintPlace(world, { season, lite, dark }) {
    const long = Math.max(window.innerWidth, window.innerHeight * (16 / 9));
    const w = Math.min(lite ? 1280 : 2240, Math.round(long * (lite ? 0.85 : 1.2)));
    const stagW = Math.min(lite ? 800 : 1300, Math.round(Math.min(window.innerWidth, window.innerHeight) * (lite ? 0.85 : 1.25)));
    const shade = dark && canFilter() ? 'brightness(.16) saturate(.6)' : '';
    const crown = Boolean(world.querySelector('img.eld-stag__crown'));
    const key = [season, w, stagW, shade ? 1 : 0, crown ? 1 : 0].join('|');
    if (painted?.key === key) return painted;
    const src = (sel) => world.querySelector(sel)?.src;
    const places = {};
    for (const name of PLACES) places[name] = await paint([src(`img.eld-place--${name}`)], w, w * (9 / 16), `eld-place eld-place--${name}`);
    const part = (names, cls) => paint(names.map((n) => src(`img.eld-stag__${n}`)), stagW, stagW * 1.08, `eld-stag__${cls}`, shade);
    const stag = { body: await part(['body'], 'body'), head: await part(['antlers', 'head'], 'head'), lids: await part(['lids'], 'lids') };
    if (crown) stag.crown = await part(['crown'], 'crown');
    painted = { key, season, dark: Boolean(shade), places, stag };
    return painted;
}

function copyOf(canvas) {
    const copy = canvasOf(canvas.width, canvas.height, canvas.className);
    copy.getContext('2d').drawImage(canvas, 0, 0);
    return copy;
}

/** Puts the finished pictures where the drawings are. */
function hang(world, { places, stag }, copy) {
    const put = (old, canvas) => old?.replaceWith(copy ? copyOf(canvas) : canvas);
    PLACES.forEach((name) => put(world.querySelector(`img.eld-place--${name}`), places[name]));
    world.querySelector('img.eld-stag__antlers')?.remove();
    Object.entries(stag).forEach(([name, canvas]) => put(world.querySelector(`img.eld-stag__${name}`), canvas));
}

/** One part of the shield as its own picture, cut to `box` of the drawing board. */
async function paintGlass(defs, nodes, box, scale, className) {
    const body = nodes.map((n) => new XMLSerializer().serializeToString(n)).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" width="${VIEW}" height="${VIEW}"><style>${GLASS_CSS}</style>${defs}${body}</svg>`;
    const img = await pictureOf(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    const canvas = canvasOf(box.w * scale, box.h * scale, className);
    const g = canvas.getContext('2d');
    g.setTransform(canvas.width / box.w, 0, 0, canvas.height / box.h, 0, 0);
    g.drawImage(img, -box.x, -box.y, VIEW, VIEW);
    const pc = (n) => `${((n / VIEW) * 100).toFixed(3)}%`;
    canvas.style.cssText = `position:absolute;left:${pc(box.x)};top:${pc(box.y)};width:${pc(box.w)};height:${pc(box.h)};transform-origin:${(((VIEW / 2 - box.x) / box.w) * 100).toFixed(2)}% ${(((VIEW / 2 - box.y) / box.h) * 100).toFixed(2)}%`;
    return canvas;
}

/** The shield as pictures: the dome and rim, the cracks there are, the cracks to come, and every pane. */
async function paintShield(svg, { lite, cracksComing }) {
    const stage = Math.min(window.innerWidth, window.innerHeight) * 1.04;
    const scale = Math.min(lite ? 0.8 : 1.5, (stage / VIEW) * (lite ? 1 : 1.5));
    const defs = new XMLSerializer().serializeToString(svg.querySelector('defs'));
    const all = { x: 0, y: 0, w: VIEW, h: VIEW };
    const holder = document.createElement('div');
    holder.className = svg.getAttribute('class');
    holder.dataset.cracks = svg.dataset.cracks;
    const flat = Math.min(1, scale);
    holder.append(await paintGlass(defs, [svg.querySelector('.eld-shield__dome'), svg.querySelector('.eld-shield__rim')], all, flat, 'eld-shield__dome'));
    const lines = svg.querySelector('.eld-shield__cracks');
    const now = Number(svg.dataset.cracks) || 0;
    const some = (keep) => {
        const group = lines.cloneNode(false);
        group.removeAttribute('class');
        [...lines.children].forEach((c, i) => { if (keep(i + 1)) { const line = c.cloneNode(false); line.removeAttribute('class'); group.append(line); } });
        return group;
    };
    if (now) holder.append(await paintGlass(defs, [some((n) => n <= now)], all, flat, 'eld-shield__cracks rc-cracks'));
    if (cracksComing > now) holder.append(await paintGlass(defs, [some((n) => n > now && n <= cracksComing)], all, flat, 'eld-shield__cracks rc-cracks rc-cracks--new'));
    for (const pane of svg.querySelectorAll('.eld-pane')) {
        const edge = pane.querySelector('.eld-pane__edge').getBBox();
        const box = { x: edge.x - 8, y: edge.y - 8, w: edge.width + 16, h: edge.height + 16 };
        const canvas = await paintGlass(defs, [pane], box, scale, pane.getAttribute('class'));
        canvas.dataset.shard = pane.dataset.shard;
        ['--i', '--tx', '--ty', '--tr'].forEach((name) => canvas.style.setProperty(name, pane.style.getPropertyValue(name)));
        holder.append(canvas);
    }
    await settled(holder.lastElementChild);
    return holder;
}

/** Eldhorn's glow: a small soft picture, stretched. */
function paintHalo(halo, season) {
    const canvas = canvasOf(256, 256, halo.className);
    const g = canvas.getContext('2d');
    const light = g.createRadialGradient(128, 128, 0, 128, 128, 128 * 1.414 * 0.66);
    light.addColorStop(0, `${coatFor(season).hornGlow}61`);
    light.addColorStop(1, `${coatFor(season).hornGlow}00`);
    g.fillStyle = light;
    g.fillRect(0, 0, 256, 256);
    halo.replaceWith(canvas);
}

/** Snow, confetti or seeds: each sheet of tiles as one picture that only slides. */
async function paintWeather(sheet) {
    const look = getComputedStyle(sheet);
    const tile = parseFloat(look.backgroundSize) || 400;
    const src = look.backgroundImage.match(/url\("(.*)"\)/s)?.[1];
    if (!src) return;
    const k = 0.7;
    const { offsetWidth: w, offsetHeight: h } = sheet;
    const canvas = canvasOf(w * k, h * k, sheet.className);
    const g = canvas.getContext('2d');
    const img = await pictureOf(src);
    const one = canvasOf(tile * k, tile * k);
    one.getContext('2d').drawImage(img, 0, 0, one.width, one.height);
    for (let y = 0; y < canvas.height; y += one.height) for (let x = 0; x < canvas.width; x += one.width) g.drawImage(one, x, y);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    await settled(canvas);
    sheet.replaceWith(canvas);
}

/**
 * Turns every drawing of a film's `world` into a finished picture. `dark` is the first film's shadow
 * of Eldhorn; `cracksComing` how many cracks the story will add. Resolves true when all went well.
 */
export async function bakeFilm(world, { season, lite = false, dark = false, cracksComing = 0 }) {
    clearTimeout(dropTimer);
    try {
        const place = await paintPlace(world, { season, lite, dark });
        const svg = world.querySelector('svg.eld-shield');
        const shield = await paintShield(svg, { lite, cracksComing });
        if (!world.isConnected) return false;
        hang(world, place, false);
        svg.replaceWith(shield);
        paintHalo(world.querySelector('.eld-stage__halo'), season);
        for (const sheet of world.querySelectorAll('.eld-weather__sheet')) await paintWeather(sheet);
        world.classList.add('is-baked');
        return true;
    } catch (error) {
        console.warn('Realm Raid pictures stay as drawings:', error);
        return false;
    }
}

/** The hall after a film: the same place, already painted. Does nothing when there is none. */
export function borrowPictures(world, season) {
    if (!world || painted?.season !== season || painted.dark || Boolean(world.querySelector('img.eld-stag__crown')) !== Boolean(painted.stag.crown)) return;
    hang(world, painted, true);
}

/** The film is over: its pictures are kept a little for a second look, then given back. */
export function releasePictures(ms = 60000) {
    clearTimeout(dropTimer);
    dropTimer = setTimeout(() => { painted = null; }, ms);
}
