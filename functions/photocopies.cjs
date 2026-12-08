// Server copy of features/photocopies/photocopyCore.mjs sanitizePhotocopies (the functions folder
// deploys on its own, so it can't import the app's file). tests/photocopies-core.test.mjs keeps
// the two in step.
const PHOTOCOPY_FOLDER = 'homework_sheets';
const MAX_PAGES = 24;
const MAX_FILES = 4;
const MAX_PDF_BYTES = 15 * 1024 * 1024;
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

function sanitizePhotocopies(raw, { uid = '' } = {}) {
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

module.exports = { sanitizePhotocopies, PHOTOCOPY_FOLDER };
