// features/photocopies/photocopyCore.mjs — the shape of a homework's photocopies, shared by the
// teacher's Quest Board, the Family Portal and the Cloud Function that copies homework to families.
//
// A homework keeps its photocopies as
//   photocopies: { pages: [{ url, path, thumb, thumbPath, w, h }], files: [{ url, path, name, size }] }
// `pages` are pictures every phone can show (photos, scans, and the pages of a PDF drawn as
// pictures); `files` are the original PDFs, kept so families can print them as they were.
// Files live in Storage under homework_sheets/{teacherUid}/ (the teacher's own folder: no
// Firestore lookup in storage.rules).

export const PHOTOCOPY_FOLDER = 'homework_sheets';
export const MAX_PAGES = 24;
export const MAX_FILES = 4;
export const MAX_PDF_PAGES = 12;
export const MAX_PDF_BYTES = 15 * 1024 * 1024;
export const MAX_PAGE_BYTES = 2 * 1024 * 1024;
export const PAGE_LONG_SIDE = 2000;
export const THUMB_LONG_SIDE = 480;

/** Original files kept beside their page pictures, by kind. */
export const DOCUMENT_TYPES = {
    pdf: { ext: 'pdf', type: 'application/pdf' },
    docx: { ext: 'docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
};

/** 'pdf', 'docx', 'doc' (old Word: not readable here) or '' for anything else. Takes a File or { name }. */
export function documentKind(file) {
    const name = String(file?.name || '').toLowerCase();
    const type = String(file?.type || '').toLowerCase();
    if (type === DOCUMENT_TYPES.pdf.type || name.endsWith('.pdf')) return 'pdf';
    if (type === DOCUMENT_TYPES.docx.type || name.endsWith('.docx')) return 'docx';
    if (type === 'application/msword' || name.endsWith('.doc')) return 'doc';
    return '';
}

/** Homework saved with photocopies and no words gets this text (families see a Greek line instead). */
export const PHOTOCOPY_ONLY_TEXT = 'Photocopy: see the pages.';

const STORAGE_URL = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o\/[^?#]+\?(?:[^#]*&)?alt=media/;

function cleanText(value, max) {
    // eslint-disable-next-line no-control-regex
    return String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function ownPath(value, uid) {
    const path = cleanText(value, 300);
    if (!path || path.includes('..')) return '';
    const prefix = uid ? `${PHOTOCOPY_FOLDER}/${uid}/` : `${PHOTOCOPY_FOLDER}/`;
    return path.startsWith(prefix) ? path : '';
}

function storageUrl(value) {
    const url = cleanText(value, 2000);
    return STORAGE_URL.test(url) ? url : '';
}

function size(value, max) {
    const n = Math.round(Number(value) || 0);
    return n > 0 && n <= max ? n : 0;
}

/**
 * Keeps only well-formed photocopies stored in a homework_sheets folder (in `uid`'s own folder
 * when one is given). Returns null when nothing is left, so callers can store "no photocopies".
 */
export function sanitizePhotocopies(raw, { uid = '' } = {}) {
    if (!raw || typeof raw !== 'object') return null;
    const pages = (Array.isArray(raw.pages) ? raw.pages : []).map((page) => {
        if (!page || typeof page !== 'object') return null;
        const url = storageUrl(page.url);
        const path = ownPath(page.path, uid);
        if (!url || !path) return null;
        const thumb = storageUrl(page.thumb);
        const thumbPath = ownPath(page.thumbPath, uid);
        return {
            url,
            path,
            thumb: thumb && thumbPath ? thumb : url,
            thumbPath: thumb && thumbPath ? thumbPath : '',
            w: size(page.w, 10000),
            h: size(page.h, 10000)
        };
    }).filter(Boolean).slice(0, MAX_PAGES);
    const files = (Array.isArray(raw.files) ? raw.files : []).map((file) => {
        if (!file || typeof file !== 'object') return null;
        const url = storageUrl(file.url);
        const path = ownPath(file.path, uid);
        if (!url || !path) return null;
        return { url, path, name: cleanText(file.name, 120) || 'photocopy.pdf', size: size(file.size, MAX_PDF_BYTES) };
    }).filter(Boolean).slice(0, MAX_FILES);
    if (!pages.length && !files.length) return null;
    return { pages, files };
}

export function photocopyPageCount(photocopies) {
    return Array.isArray(photocopies?.pages) ? photocopies.pages.length : 0;
}

export function hasPhotocopies(item) {
    const p = item?.photocopies;
    return Boolean(p && ((p.pages && p.pages.length) || (p.files && p.files.length)));
}

/** Every Storage path a set of photocopies uses (pages, their thumbnails, PDFs). */
export function photocopyPaths(photocopies) {
    if (!photocopies) return [];
    const out = [];
    (photocopies.pages || []).forEach((page) => {
        if (page?.path) out.push(page.path);
        if (page?.thumbPath) out.push(page.thumbPath);
    });
    (photocopies.files || []).forEach((file) => { if (file?.path) out.push(file.path); });
    return out;
}

/** Paths in `before` that `after` no longer uses: safe to delete once `after` is saved. */
export function droppedPhotocopyPaths(before, after) {
    const keep = new Set(photocopyPaths(after));
    return photocopyPaths(before).filter((path) => !keep.has(path));
}

/** Earlier photocopies first, then the new pages; a page already there is not added twice. */
export function mergePhotocopies(earlier, added) {
    const seen = new Set();
    const pages = [...(earlier?.pages || []), ...(added?.pages || [])].filter((p) => p?.path && !seen.has(p.path) && seen.add(p.path));
    const files = [...(earlier?.files || []), ...(added?.files || [])].filter((f) => f?.path && !seen.has(f.path) && seen.add(f.path));
    return sanitizePhotocopies({ pages, files });
}

/** "1 page" / "3 pages", in English or Greek. */
export function pageCountLabel(count, greek = false) {
    if (greek) return count === 1 ? '1 σελίδα' : `${count} σελίδες`;
    return count === 1 ? '1 page' : `${count} pages`;
}
