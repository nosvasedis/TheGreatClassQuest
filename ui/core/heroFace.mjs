// ui/core/heroFace.mjs: which hero is under this press?
// Any portrait of a hero counts, wherever it is drawn: its picture's own address says whose it is, so a
// screen needs no special class. A letter in place of a picture carries data-hero-face="<student id>"
// (`heroFaceAttr`). Pure apart from reading the elements it is given; ui/core/heroFaces.js listens.
import { escapeHtml } from '../../utils/html.mjs';

/** Something that does a job of its own when pressed. A face inside it opens on press and hold instead. */
export const CONTROL = 'button, a[href], label, summary, select, [role="button"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [data-face-hold]';
const FACE = 'img, [data-hero-face], .enlargeable-avatar';
/** Never here: the open card itself, what is opened from it, and pictures that are being made or printed. */
const QUIET = '.hero-stage, .icu-overlay, .iur-overlay, .familiar-stats-overlay, #avatar-maker-modal, #hero-forge-modal, .gcq-cert, [data-no-hero-face], #parent-screen, #secretary-screen';

/** For a letter that stands in for a portrait: ` data-hero-face="id"`. */
export const heroFaceAttr = (id) => (id ? ` data-hero-face="${escapeHtml(String(id))}"` : '');

/** Portraits live at avatars/<student id>/avatar.webp, so the address names the hero even after a new portrait. */
export function studentIdFromPortraitUrl(url) {
    const m = String(url || '').match(/avatars(?:%2F|\/)([^/%?#]+)(?:%2F|\/)[^/?#]+/i);
    if (!m) return '';
    try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

/** Finds a hero by id or by portrait. Remade only when the list of students changes. */
export function createHeroIndex() {
    let source = null;
    let ids = new Set();
    let byPicture = new Map();
    return (students) => {
        if (students !== source) {
            source = students;
            ids = new Set();
            byPicture = new Map();
            (students || []).forEach((s) => {
                ids.add(s.id);
                if (s.avatar) byPicture.set(s.avatar, s.id);
            });
        }
        return {
            has: (id) => ids.has(id),
            /** The hero's id, '' for a portrait of someone not on the list, null when it is no portrait at all. */
            ofPicture(src) {
                const known = byPicture.get(src);
                if (known) return known;
                const id = studentIdFromPortraitUrl(src);
                return id ? (ids.has(id) ? id : '') : null;
            }
        };
    };
}

/** Whose face `el` is: an id, '' (a face, hero unknown) or null (not a face). */
export function heroOfElement(el, index) {
    const own = el.dataset?.heroFace;
    if (own && index.has(own)) return own;
    if (el.tagName === 'IMG') {
        const id = index.ofPicture(el.getAttribute('src') || '');
        if (id) return id;
        if (id === '' && !el.classList.contains('enlargeable-avatar')) return '';
    }
    if (!el.classList?.contains('enlargeable-avatar')) return null;
    if (index.has(el.dataset.studentId)) return el.dataset.studentId;
    const card = el.closest('[data-studentid], [data-id]');
    const near = card && (card.dataset.studentid || card.dataset.id);
    return near && index.has(near) ? near : '';
}

const holds = (el, x, y) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
};

/**
 * The face under a press: { el, studentId, hold } or null. Rings, laurels and badges are often drawn
 * over a portrait and take the press, so the closest few boxes around the target are searched too.
 */
export function findHeroFace(target, { index, x = NaN, y = NaN }) {
    if (!target?.closest || target.closest(QUIET)) return null;
    const result = (el, studentId) => {
        const control = el.closest(CONTROL);
        return { el, studentId, hold: Boolean(control) && control !== el && !el.classList.contains('enlargeable-avatar') };
    };
    const direct = target.closest(FACE);
    if (direct) {
        const id = heroOfElement(direct, index);
        if (id !== null) return result(direct, id);
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const control = target.closest(CONTROL);
    for (let box = target, up = 0; box && box !== document.body && up < 3; box = box.parentElement, up += 1) {
        const faces = box.querySelectorAll(FACE);
        if (faces.length > 4) return null; // a list, not a portrait and its frame
        for (const el of faces) {
            if (el.closest(CONTROL) !== control || !holds(el, x, y)) continue; // a badge with its own job keeps it
            const id = heroOfElement(el, index);
            if (id !== null) return result(el, id);
        }
    }
    return null;
}

/** Where the portrait flies home when its list was drawn again meanwhile: the same hero's nearest face on screen. */
export function findFaceHome(studentId, rect, index, root = document) {
    if (!studentId) return null;
    let best = null;
    let bestGap = Infinity;
    for (const el of root.querySelectorAll(FACE)) {
        if (el.closest(QUIET) || heroOfElement(el, index) !== studentId) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) continue;
        const gap = Math.hypot(r.left - rect.left, r.top - rect.top);
        if (gap < bestGap) { best = el; bestGap = gap; }
    }
    return best;
}
