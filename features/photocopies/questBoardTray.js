// features/photocopies/questBoardTray.js — the Quest Board's photocopy tray: a teacher snaps or
// drops a worksheet (photos, scans, PDFs or Word documents), and the pages upload in the background while they
// write the homework. Saving the homework attaches them; families see them in the Family Portal.
import '../../styles/photocopies_tray.css';
import { storage, ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from '../../firebase.js';
import * as state from '../../state.js';
import { showToast } from '../../ui/effects.js';
import { escapeHtml } from '../roles/shared.js';
import {
    PHOTOCOPY_FOLDER,
    MAX_PAGES,
    MAX_FILES,
    MAX_PDF_BYTES,
    sanitizePhotocopies,
    documentKind,
    DOCUMENT_TYPES,
    droppedPhotocopyPaths,
    photocopyPaths,
    pageCountLabel
} from './photocopyCore.mjs';
import { decodeImage, preparePage, previewUrl } from './imagePrep.js';

const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif|bmp|heic|heif)$/i;

let tray = null;

function newTray(root, board) {
    return {
        root,
        board,
        pages: [],        // { id, source, turns, clean, preview, status, progress, uploaded, uploadToken, existing, fromPdf }
        files: [],        // { id, name, size, status, progress, uploaded }
        orphans: new Set(), // uploaded this session, no longer used: deleted after save or close
        saved: null,      // photocopies of the homework being edited (still in use until saved)
        busy: 0,          // PDFs / Word files being drawn
        committed: false
    };
}

const uid = () => state.get('currentUserId') || '';
let seq = 0;
const nextId = () => `p${Date.now().toString(36)}${(seq += 1)}`;

// ── Uploads ─────────────────────────────────────────────────────────────────────────

// Dev previews swap in a pretend uploader (photocopy-tray-preview.html); the app never does.
let fakeStorage = null;
export function usePreviewStorage(fake) {
    fakeStorage = fake;
}

function uploadBlob(blob, path, contentType, onProgress) {
    if (fakeStorage) return fakeStorage.upload(blob, path, contentType, onProgress);
    return new Promise((resolve, reject) => {
        const task = uploadBytesResumable(storageRef(storage, path), blob, {
            contentType,
            cacheControl: 'public, max-age=31536000'
        });
        task.on('state_changed',
            (snap) => onProgress?.(snap.totalBytes ? snap.bytesTransferred / snap.totalBytes : 0),
            reject,
            () => getDownloadURL(task.snapshot.ref).then(resolve, reject));
    });
}

function forget(paths) {
    paths.forEach((path) => {
        if (!path) return;
        if (fakeStorage) { fakeStorage.remove(path); return; }
        deleteObject(storageRef(storage, path)).catch(() => { /* already gone or not ours: nothing to tidy */ });
    });
}

function stamp() {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function uploadPage(page) {
    const token = (page.uploadToken || 0) + 1;
    page.uploadToken = token;
    page.status = 'uploading';
    page.progress = 0.04;
    render();
    try {
        const prepared = await preparePage(page.source, { quarterTurns: page.turns, clean: page.clean });
        if (!tray || page.uploadToken !== token) return;
        const base = `${PHOTOCOPY_FOLDER}/${uid()}/${stamp()}`;
        const [url, thumb] = await Promise.all([
            uploadBlob(prepared.blob, `${base}.jpg`, 'image/jpeg', (p) => { page.progress = 0.05 + p * 0.9; paintProgress(page); }),
            uploadBlob(prepared.thumb, `${base}_t.jpg`, 'image/jpeg')
        ]);
        const uploaded = { url, path: `${base}.jpg`, thumb, thumbPath: `${base}_t.jpg`, w: prepared.w, h: prepared.h };
        if (!tray || page.uploadToken !== token || !tray.pages.includes(page)) {
            // Turned again, removed, or the board closed while this went up.
            forget(photocopyPaths({ pages: [uploaded] }));
            return;
        }
        // The older picture of this page goes once the homework is saved (or the board closes).
        if (page.uploaded) photocopyPaths({ pages: [page.uploaded] }).forEach((p) => tray.orphans.add(p));
        page.uploaded = uploaded;
        page.existing = false;
        page.status = 'done';
        page.progress = 1;
    } catch (error) {
        console.warn('Photocopy page upload failed:', error);
        if (!tray || page.uploadToken !== token) return;
        page.status = 'error';
    }
    render();
}

async function uploadDocumentFile(entry, file) {
    entry.status = 'uploading';
    try {
        const { ext, type } = DOCUMENT_TYPES[entry.kind];
        const path = `${PHOTOCOPY_FOLDER}/${uid()}/${stamp()}.${ext}`;
        const url = await uploadBlob(file, path, type, (p) => { entry.progress = p; });
        if (!tray || !tray.files.includes(entry)) {
            forget([path]);
            return;
        }
        entry.uploaded = { url, path, name: entry.name, size: entry.size };
        entry.status = 'done';
    } catch (error) {
        console.warn('Photocopy document upload failed:', error);
        if (tray) entry.status = 'error';
    }
    render();
}

// ── Adding pages ────────────────────────────────────────────────────────────────────

function roomLeft() {
    return MAX_PAGES - tray.pages.length;
}

function addPageFromSource(source, { clean = false, fromPdf = '' } = {}) {
    if (roomLeft() <= 0) return null;
    const page = {
        id: nextId(), source, turns: 0, clean, fromPdf,
        preview: previewUrl(source, { clean }),
        status: 'uploading', progress: 0, uploaded: null, existing: false
    };
    tray.pages.push(page);
    uploadPage(page);
    return page;
}

const KIND_WORD = { pdf: 'PDF', docx: 'Word file' };

async function addDocument(file, kind) {
    if (file.size > MAX_PDF_BYTES) {
        showToast(`"${file.name}" is too big (over ${Math.round(MAX_PDF_BYTES / 1048576)} MB). Try saving it smaller, or snap the pages instead.`, 'info');
        return;
    }
    if (tray.files.length >= MAX_FILES) {
        showToast(`Up to ${MAX_FILES} files (PDF or Word) per homework.`, 'info');
        return;
    }
    const entry = { id: nextId(), kind, name: file.name || `photocopy.${DOCUMENT_TYPES[kind].ext}`, size: file.size, status: 'drawing', progress: 0, uploaded: null };
    tray.files.push(entry);
    tray.busy += 1;
    render();
    uploadDocumentFile(entry, file);
    const word = KIND_WORD[kind];
    try {
        const draw = kind === 'docx'
            ? (await import('./docxPages.js')).drawDocxPages
            : (await import('./pdfPages.js')).drawPdfPages;
        const { total, drawn } = await draw(file, (canvas) => {
            if (!tray) return;
            addPageFromSource(canvas, { fromPdf: entry.id });
            render();
        });
        if (total > drawn) showToast(`Only the first ${drawn} pages of "${entry.name}" are shown as pictures; families can still open the whole ${word}.`, 'info');
    } catch (error) {
        console.warn(`${word} pages could not be drawn:`, error);
        showToast(`The pages of "${entry.name}" could not be shown as pictures; families get the ${word} to open instead.`, 'info');
    } finally {
        if (tray) {
            tray.busy -= 1;
            render();
        }
    }
}

async function addFiles(list, { fromCamera = false } = {}) {
    if (!tray) return;
    const files = [...(list || [])];
    if (!files.length) return;
    let skipped = 0;
    for (const file of files) {
        const kind = documentKind(file);
        if (kind === 'doc') {
            showToast(`"${file.name}" is an old Word file (.doc). In Word choose Save As → Word Document (.docx) or PDF, then add it again.`, 'info');
            continue;
        }
        if (kind) {
            await addDocument(file, kind);
            continue;
        }
        if (!IMAGE_TYPES.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) {
            skipped += 1;
            continue;
        }
        if (roomLeft() <= 0) {
            showToast(`A homework can hold ${MAX_PAGES} pages.`, 'info');
            break;
        }
        try {
            const source = await decodeImage(file);
            // A phone photo of paper is greyish and uneven: clean it up unless the teacher says no.
            const looksLikePhoto = fromCamera || (/jpe?g|heic|heif/i.test(file.type || file.name) && Math.max(source.width, source.height) >= 1500);
            addPageFromSource(source, { clean: looksLikePhoto });
            render();
        } catch (error) {
            console.warn('Photocopy picture could not be read:', error);
            showToast(`"${file.name || 'That picture'}" could not be opened. Try a JPG or PNG.`, 'info');
        }
    }
    if (skipped) showToast('Photocopies can be photos, scans, PDFs or Word (.docx) files.', 'info');
    render();
}

// ── Page tools ──────────────────────────────────────────────────────────────────────

function findPage(id) {
    return tray?.pages.find((page) => page.id === id) || null;
}

let reuploadTimers = new Map();
function scheduleReupload(page) {
    clearTimeout(reuploadTimers.get(page.id));
    page.status = 'waiting';
    reuploadTimers.set(page.id, setTimeout(() => {
        reuploadTimers.delete(page.id);
        if (tray && tray.pages.includes(page)) uploadPage(page);
    }, 700));
}

async function ensureSource(page) {
    if (page.source) return true;
    // A page saved earlier: fetch it back so it can be turned or cleaned.
    try {
        const blob = await (await fetch(page.uploaded?.url || page.originalUrl)).blob();
        page.source = await decodeImage(blob);
        return true;
    } catch {
        showToast('That page could not be fetched to change it. Remove it and add it again.', 'info');
        return false;
    }
}

async function turnPage(page) {
    if (!(await ensureSource(page))) return;
    page.turns = (page.turns + 1) % 4;
    page.preview = previewUrl(page.source, { quarterTurns: page.turns, clean: page.clean });
    scheduleReupload(page);
    render();
}

async function toggleClean(page) {
    if (!(await ensureSource(page))) return;
    page.clean = !page.clean;
    page.preview = previewUrl(page.source, { quarterTurns: page.turns, clean: page.clean });
    scheduleReupload(page);
    render();
}

function removePage(page) {
    tray.pages = tray.pages.filter((p) => p !== page);
    page.uploadToken = (page.uploadToken || 0) + 1;
    if (page.uploaded && !page.existing) photocopyPaths({ pages: [page.uploaded] }).forEach((p) => tray.orphans.add(p));
    // A PDF or Word file whose pages are all gone goes too.
    if (page.fromPdf && !tray.pages.some((p) => p.fromPdf === page.fromPdf)) {
        const file = tray.files.find((f) => f.id === page.fromPdf);
        if (file && tray.busy === 0) removeFile(file);
    }
    render();
}

function removeFile(file) {
    tray.files = tray.files.filter((f) => f !== file);
    if (file.uploaded && !file.existing) tray.orphans.add(file.uploaded.path);
    render();
}

function movePage(page, delta) {
    const from = tray.pages.indexOf(page);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= tray.pages.length) return;
    tray.pages.splice(from, 1);
    tray.pages.splice(to, 0, page);
    render();
    tray.root.querySelector(`[data-qbp-page="${page.id}"] [data-qbp-move="${delta}"]`)?.focus();
}

// ── Drawing the tray ────────────────────────────────────────────────────────────────

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches;

function paintProgress(page) {
    const el = tray?.root.querySelector(`[data-qbp-page="${page.id}"] .qbp-sheet__ring`);
    if (el) el.style.setProperty('--qbp-p', String(Math.round((page.progress || 0) * 100)));
}

function statusBadge(page) {
    if (page.status === 'done') return '<span class="qbp-sheet__ok" aria-label="Ready"><i class="fas fa-check"></i></span>';
    if (page.status === 'error') return '<button type="button" class="qbp-sheet__retry" data-qbp-retry aria-label="Try the upload again"><i class="fas fa-rotate-right"></i></button>';
    return `<span class="qbp-sheet__ring" style="--qbp-p:${Math.round((page.progress || 0) * 100)}" aria-label="Uploading"></span>`;
}

function sheetHtml(page, index, total) {
    const img = page.preview || page.uploaded?.thumb || '';
    const canEdit = !page.fromPdf;
    return `
        <li class="qbp-sheet${page.status === 'error' ? ' is-error' : ''}" data-qbp-page="${page.id}" style="--qbp-tilt:${(index % 3) - 1}">
            <span class="qbp-sheet__clip" aria-hidden="true"></span>
            <button type="button" class="qbp-sheet__paper" data-qbp-view aria-label="Look at page ${index + 1}">
                ${img ? `<img src="${escapeHtml(img)}" alt="" loading="lazy" draggable="false">` : ''}
                <span class="qbp-sheet__num">${index + 1}</span>
                ${statusBadge(page)}
            </button>
            <div class="qbp-sheet__tools">
                <button type="button" data-qbp-move="-1" ${index === 0 ? 'disabled' : ''} aria-label="Move earlier" title="Move earlier"><i class="fas fa-arrow-left"></i></button>
                ${canEdit ? `<button type="button" data-qbp-turn aria-label="Turn the page" title="Turn"><i class="fas fa-rotate-right"></i></button>` : ''}
                ${canEdit ? `<button type="button" data-qbp-clean class="${page.clean ? 'is-on' : ''}" aria-pressed="${page.clean}" aria-label="Clean up the photo" title="${page.clean ? 'Cleaned like a photocopy (tap for the original photo)' : 'Clean up: white paper, darker ink'}"><i class="fas fa-wand-magic-sparkles"></i></button>` : ''}
                <button type="button" data-qbp-move="1" ${index === total - 1 ? 'disabled' : ''} aria-label="Move later" title="Move later"><i class="fas fa-arrow-right"></i></button>
                <button type="button" data-qbp-remove class="qbp-sheet__bin" aria-label="Remove page ${index + 1}" title="Remove"><i class="fas fa-trash-can"></i></button>
            </div>
        </li>`;
}

function fileHtml(file) {
    const kb = file.size ? (file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`) : '';
    const note = file.status === 'error' ? 'Upload failed: remove it and try again'
        : file.status === 'done' ? 'Families can open and print the original'
            : 'Uploading…';
    return `
        <li class="qbp-file${file.status === 'error' ? ' is-error' : ''}" data-qbp-file="${file.id}">
            <span class="qbp-file__icon qbp-file__icon--${file.kind === 'docx' ? 'word' : 'pdf'}" aria-hidden="true"><i class="fas ${file.kind === 'docx' ? 'fa-file-word' : 'fa-file-pdf'}"></i></span>
            <span class="qbp-file__text"><strong>${escapeHtml(file.name)}</strong><span>${kb ? `${kb} · ` : ''}${note}</span></span>
            <button type="button" class="qbp-file__bin" data-qbp-remove-file aria-label="Remove ${escapeHtml(file.name)}"><i class="fas fa-xmark"></i></button>
        </li>`;
}

function render() {
    if (!tray) return;
    const { root, pages, files } = tray;
    const touch = isTouch();
    const count = pages.length;
    const empty = !count && !files.length && !tray.busy;
    const uploading = pages.filter((p) => p.status !== 'done' && p.status !== 'error').length + files.filter((f) => f.status === 'uploading').length;
    root.classList.toggle('is-empty', empty);
    root.innerHTML = `
        <div class="qbp-head">
            <h3 class="qb-col__label qbp-head__label"><i class="fas fa-copy" aria-hidden="true"></i> Photocopies <span class="qbp-head__for">for the families</span></h3>
            ${count ? `<span class="qbp-head__count">${pageCountLabel(count)}${uploading ? ` · <i class="fas fa-cloud-arrow-up" aria-hidden="true"></i> uploading ${uploading}` : ' · <i class="fas fa-check" aria-hidden="true"></i> ready'}</span>` : ''}
        </div>
        ${empty ? `
            <div class="qbp-tray" data-qbp-drop>
                <span class="qbp-tray__stack" aria-hidden="true"><span></span><span></span><span></span></span>
                <div class="qbp-tray__copy">
                    <p class="qbp-tray__title">Giving out a photocopy?</p>
                    <p class="qbp-tray__hint">${touch ? 'Snap each page with the camera, or pick photos, a PDF or a Word file.' : 'Drop a scan, photo, PDF or Word file here, paste a picture (Ctrl+V), or choose files.'} Families see it with the homework.</p>
                </div>
                <div class="qbp-tray__actions">
                    <button type="button" class="qbp-btn qbp-btn--camera" data-qbp-camera><i class="fas fa-camera" aria-hidden="true"></i><span>${touch ? 'Snap a page' : 'Take a photo'}</span></button>
                    <button type="button" class="qbp-btn" data-qbp-pick><i class="fas fa-paperclip" aria-hidden="true"></i><span>Photos, PDF or Word</span></button>
                </div>
            </div>` : `
            <ol class="qbp-sheets" data-qbp-drop>
                ${pages.map((page, i) => sheetHtml(page, i, count)).join('')}
                ${tray.busy ? '<li class="qbp-sheet qbp-sheet--drawing" aria-label="Reading the pages"><span class="qbp-sheet__paper"><i class="fas fa-file-lines"></i><span>Reading the pages…</span></span></li>' : ''}
                ${count < MAX_PAGES ? `
                <li class="qbp-add">
                    <button type="button" class="qbp-add__btn qbp-add__btn--camera" data-qbp-camera><i class="fas fa-camera" aria-hidden="true"></i><span>${count ? 'Snap next page' : 'Snap a page'}</span></button>
                    <button type="button" class="qbp-add__btn" data-qbp-pick><i class="fas fa-plus" aria-hidden="true"></i><span>Add files</span></button>
                </li>` : ''}
            </ol>
            ${files.length ? `<ul class="qbp-files">${files.map(fileHtml).join('')}</ul>` : ''}
            ${pages.some((p) => p.clean) ? '<p class="qbp-note"><i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i> Photos are cleaned to look photocopied (white paper, dark ink). Tap the wand on a page to keep the original photo.</p>' : ''}`}
        <input type="file" class="hidden" data-qbp-input-camera accept="image/*" capture="environment">
        <input type="file" class="hidden" data-qbp-input-files accept="image/*,application/pdf,.pdf,.heic,.heif,.docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" multiple>`;
}

// ── Viewer for the teacher (same light table families get) ──────────────────────────

function viewPage(page) {
    const ready = tray.pages.filter((p) => p.uploaded || p.preview);
    const index = Math.max(0, ready.indexOf(page));
    import('./viewer.js').then((m) => m.openPhotocopyViewer({
        pages: ready.map((p) => ({ url: p.uploaded?.url || p.preview, thumb: p.preview || p.uploaded?.thumb, w: p.uploaded?.w, h: p.uploaded?.h })),
        files: tray.files.filter((f) => f.uploaded).map((f) => f.uploaded),
        start: index,
        lang: 'en',
        title: 'Photocopy'
    })).catch((error) => console.warn('Photocopy viewer failed to open:', error));
}

// ── Wiring ──────────────────────────────────────────────────────────────────────────

function wire(root, board) {
    root.addEventListener('click', (event) => {
        if (!tray) return;
        const t = event.target;
        if (t.closest('[data-qbp-camera]')) {
            const input = root.querySelector('[data-qbp-input-camera]');
            // Desktops have no camera picker: the same button just opens the file chooser.
            input.click();
            return;
        }
        if (t.closest('[data-qbp-pick]')) { root.querySelector('[data-qbp-input-files]').click(); return; }
        const fileRow = t.closest('[data-qbp-file]');
        if (fileRow && t.closest('[data-qbp-remove-file]')) {
            const file = tray.files.find((f) => f.id === fileRow.dataset.qbpFile);
            if (file) {
                tray.pages.filter((p) => p.fromPdf === file.id).forEach((p) => {
                    tray.pages = tray.pages.filter((x) => x !== p);
                    p.uploadToken = (p.uploadToken || 0) + 1;
                    if (p.uploaded && !p.existing) photocopyPaths({ pages: [p.uploaded] }).forEach((x) => tray.orphans.add(x));
                });
                removeFile(file);
            }
            return;
        }
        const sheet = t.closest('[data-qbp-page]');
        const page = sheet ? findPage(sheet.dataset.qbpPage) : null;
        if (!page) return;
        if (t.closest('[data-qbp-retry]')) { ensureSource(page).then((ok) => ok && uploadPage(page)); return; }
        if (t.closest('[data-qbp-remove]')) { removePage(page); return; }
        if (t.closest('[data-qbp-turn]')) { turnPage(page); return; }
        if (t.closest('[data-qbp-clean]')) { toggleClean(page); return; }
        const move = t.closest('[data-qbp-move]');
        if (move) { movePage(page, Number(move.dataset.qbpMove)); return; }
        if (t.closest('[data-qbp-view]')) viewPage(page);
    });
    root.addEventListener('change', (event) => {
        const input = event.target;
        if (!input.matches('[data-qbp-input-camera], [data-qbp-input-files]')) return;
        const files = [...(input.files || [])];
        input.value = '';
        addFiles(files, { fromCamera: input.matches('[data-qbp-input-camera]') });
    });

    // Drop anywhere on the board; the tray lights up while a file hovers.
    let depth = 0;
    const hasFiles = (event) => [...(event.dataTransfer?.types || [])].includes('Files');
    board.addEventListener('dragenter', (event) => {
        if (!tray || !hasFiles(event)) return;
        event.preventDefault();
        depth += 1;
        root.classList.add('is-dragging');
    });
    board.addEventListener('dragover', (event) => {
        if (!tray || !hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
    });
    board.addEventListener('dragleave', () => {
        depth = Math.max(0, depth - 1);
        if (!depth) root.classList.remove('is-dragging');
    });
    board.addEventListener('drop', (event) => {
        if (!tray || !hasFiles(event)) return;
        event.preventDefault();
        depth = 0;
        root.classList.remove('is-dragging');
        addFiles(event.dataTransfer.files);
        root.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    // A picture pasted while the board is open (a screenshot, a copied scan) becomes a page.
    board.addEventListener('paste', (event) => {
        if (!tray) return;
        const files = [...(event.clipboardData?.files || [])].filter((f) => IMAGE_TYPES.test(f.type) || documentKind(f));
        if (!files.length) return;
        event.preventDefault();
        addFiles(files);
        showToast(files.length === 1 ? 'Pasted picture added as a photocopy page.' : `${files.length} pasted pictures added as photocopy pages.`, 'success');
    });
}

function tidyUnsaved() {
    if (!tray || tray.committed) return;
    // Closed without saving: every upload of this visit that the saved homework doesn't use goes.
    const keep = new Set(photocopyPaths(tray.saved));
    const paths = [
        ...tray.orphans,
        ...photocopyPaths(currentPhotocopies(false))
    ].filter((path) => !keep.has(path));
    forget([...new Set(paths)]);
    tray.orphans.clear();
}

/** Mounts a fresh, empty tray each time the Quest Board opens. */
export function mountPhotocopyTray(modal) {
    const root = modal.querySelector('#qb-photocopies');
    const board = modal.querySelector('.qb-board');
    if (!root || !board) return;
    if (tray) tidyUnsaved();
    tray = newTray(root, board);
    if (!root.dataset.wired) {
        root.dataset.wired = '1';
        wire(root, board);
        // The board closing (Cancel, ✕, Esc, saving) hides the modal: tidy what wasn't saved.
        new MutationObserver(() => {
            if (modal.classList.contains('hidden')) {
                if (tray) tray.closed = true;
                tidyUnsaved();
            }
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
    render();
}

/** Edit: the homework's saved photocopies come back onto the tray. */
export function loadPhotocopies(photocopies) {
    if (!tray) return;
    const clean = sanitizePhotocopies(photocopies);
    tray.saved = clean;
    tray.pages = (clean?.pages || []).map((page) => ({
        id: nextId(), source: null, turns: 0, clean: false, fromPdf: '',
        preview: page.thumb, status: 'done', progress: 1, uploaded: page, existing: true
    }));
    tray.files = (clean?.files || []).map((file) => ({ id: nextId(), kind: documentKind({ name: file.path }) || 'pdf', name: file.name, size: file.size, status: 'done', uploaded: file, existing: true }));
    render();
}

function currentPhotocopies(onlyReady = true) {
    if (!tray) return null;
    return sanitizePhotocopies({
        pages: tray.pages.filter((p) => p.uploaded && (!onlyReady || p.status === 'done')).map((p) => p.uploaded),
        files: tray.files.filter((f) => f.uploaded).map((f) => f.uploaded)
    }, { uid: uid() });
}

/**
 * Copy from league: another class's photocopies are fetched and uploaded again into this
 * teacher's own folder, so they stay even when the other class's homework changes. Pages already
 * on the tray from the same source are not added twice.
 */
export async function importPhotocopies(photocopies) {
    const target = tray;
    if (!target) return;
    const clean = sanitizePhotocopies(photocopies);
    if (!clean) return;
    // The board was closed or opened for another class while pictures were still coming:
    // stop, so nothing lands on a board it wasn't meant for.
    const stillHere = () => tray === target && !target.closed;
    (clean.files || []).forEach((file) => {
        if (target.files.length >= MAX_FILES || target.files.some((f) => f.importedFrom === file.path)) return;
        const kind = documentKind({ name: file.path }) || 'pdf';
        const entry = { id: nextId(), kind, name: file.name, size: file.size, status: 'uploading', progress: 0, uploaded: null, importedFrom: file.path };
        target.files.push(entry);
        fetch(file.url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
            .then((blob) => {
                if (!stillHere() || !target.files.includes(entry)) return;
                return uploadDocumentFile(entry, blob);
            })
            .catch((error) => {
                console.warn('League photocopy file could not be copied:', error);
                if (stillHere()) { entry.status = 'error'; render(); }
            });
    });
    // Saved homework doesn't record which page came from which file, so imported pages stand on
    // their own: removing the PDF never takes an unrelated photo with it.
    for (const original of clean.pages) {
        if (!stillHere() || MAX_PAGES - target.pages.length <= 0) break;
        if (target.pages.some((p) => p.importedFrom === original.path)) continue;
        const page = {
            id: nextId(), source: null, turns: 0, clean: false, fromPdf: '', importedFrom: original.path, originalUrl: original.url,
            preview: original.thumb, status: 'uploading', progress: 0.02, uploaded: null, existing: false
        };
        target.pages.push(page);
        render();
        try {
            const blob = await (await fetch(original.url)).blob();
            const source = await decodeImage(blob);
            if (!stillHere()) break;
            page.source = source;
            if (target.pages.includes(page)) uploadPage(page);
        } catch (error) {
            console.warn('League photocopy page could not be copied:', error);
            if (stillHere()) { page.status = 'error'; render(); }
        }
    }
    if (stillHere()) render();
}

export function trayPageCount() {
    return tray ? tray.pages.length : 0;
}

export function hasTrayPages() {
    return Boolean(tray && (tray.pages.length || tray.files.length));
}

/** Waits for uploads (up to ~90 s) and returns what to save, or throws with a teacher-friendly message. */
export async function collectPhotocopiesForSave() {
    if (!tray) return null;
    const started = Date.now();
    const pending = () => tray.busy || tray.pages.some((p) => p.status === 'uploading' || p.status === 'waiting')
        || tray.files.some((f) => f.status === 'uploading' || f.status === 'drawing');
    while (pending()) {
        if (Date.now() - started > 90000) throw new Error('The photocopies are still uploading. Check the connection and try again.');
        reuploadTimers.forEach((timer, id) => {
            clearTimeout(timer);
            reuploadTimers.delete(id);
            const page = findPage(id);
            if (page) uploadPage(page);
        });
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (tray.pages.some((p) => p.status === 'error') || tray.files.some((f) => f.status === 'error')) {
        throw new Error('A photocopy page did not upload. Tap its ↻ to try again, or remove it.');
    }
    return currentPhotocopies(true);
}

/**
 * After the homework saved: delete pages that were removed or replaced, and the photocopies of
 * the homework this one replaced (`previous`, each an older saved photocopies object).
 */
export function afterPhotocopiesSaved(savedPhotocopies, previous = []) {
    if (!tray) return;
    tray.committed = true;
    const keep = new Set(photocopyPaths(savedPhotocopies));
    const dropped = [
        ...tray.orphans,
        ...previous.flatMap((old) => droppedPhotocopyPaths(old, savedPhotocopies))
    ].filter((path) => !keep.has(path) && path.startsWith(`${PHOTOCOPY_FOLDER}/${uid()}/`));
    forget([...new Set(dropped)]);
    tray.orphans.clear();
    tray.saved = savedPhotocopies;
}
