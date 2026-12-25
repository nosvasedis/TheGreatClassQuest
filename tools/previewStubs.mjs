// Dev-only: swaps app modules for in-memory stand-ins when a *-preview.html page is served,
// so invented pupils can never reach the school's database, storage or AI.
// Used by ceremony-preview.vite.mjs and lesson-change-preview.vite.mjs.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = pathKey(fileURLToPath(new URL('..', import.meta.url))).replace(/\/$/, '');
const at = (file) => `${root}/${file}`;

/** One spelling per file: Windows gives "C:\a\b.js", Vite gives "C:/a/b.js?v=1". */
export function pathKey(id) {
    return String(id).split('?')[0].replaceAll('\\', '/').replace(/^[a-z]:/, (drive) => drive.toUpperCase());
}

/** stubs: [{ file, id }] → a lookup from any spelling of the real file to its stand-in's id. */
export function createStubLookup(stubs) {
    const byPath = new Map(stubs.map(({ file, id }) => [pathKey(file), id]));
    return (resolvedId) => byPath.get(pathKey(resolvedId)) ?? null;
}

const firebaseStub = `
export * from ${JSON.stringify(at('firebase.js'))};
const store = (window.__pvStore = window.__pvStore || new Map());
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v, (k, x) => (x instanceof Date ? x.toISOString() : x))));
const pathOf = (q) => q?.path || q?._query?.path?.canonicalString?.() || q?._query?.path?.segments?.join('/') || '';
const offline = () => Object.assign(new Error('offline (preview)'), { code: 'unavailable' });
const check = async () => { if (window.__pvFail) throw offline(); };
const newId = () => 'pv' + Math.random().toString(36).slice(2, 8);
function snap(ref, data) { return { id: ref.id, ref, exists: () => data !== undefined, data: () => clone(data) }; }

// Field changes (increment and friends) are worked out here, on write.
const OP = '__pvOp';
const isMap = (v) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
export function serverTimestamp() { return new Date(); }
export function increment(by) { return { [OP]: 'increment', by }; }
export function arrayUnion(...items) { return { [OP]: 'arrayUnion', items }; }
export function deleteField() { return { [OP]: 'deleteField' }; }
function put(obj, key, value, deep) {
    const prev = obj[key];
    if (value?.[OP] === 'deleteField') delete obj[key];
    else if (value?.[OP] === 'increment') obj[key] = (Number(prev) || 0) + value.by;
    else if (value?.[OP] === 'arrayUnion') {
        const out = Array.isArray(prev) ? [...prev] : [];
        const seen = new Set(out.map((x) => JSON.stringify(x)));
        clone(value.items).forEach((x) => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
        obj[key] = out;
    } else if (isMap(value)) obj[key] = merge(deep ? prev : {}, value, deep);
    else if (value !== undefined) obj[key] = clone(value);
}
function merge(a, b, deep = true) {
    const out = isMap(a) ? { ...a } : {};
    Object.entries(b || {}).forEach(([k, v]) => put(out, k, v, deep));
    return out;
}
const write = {
    set(ref, data, opts) { store.set(ref.path, merge(opts?.merge ? store.get(ref.path) : {}, data)); },
    update(ref, data) {
        const next = clone(store.get(ref.path) || {});
        Object.entries(data).forEach(([dotted, v]) => {
            const keys = dotted.split('.');
            let obj = next;
            keys.slice(0, -1).forEach((k) => { obj = obj[k] = isMap(obj[k]) ? obj[k] : {}; });
            put(obj, keys.at(-1), v, false);
        });
        store.set(ref.path, next);
    },
    delete(ref) { store.delete(ref.path); }
};
export async function getDoc(ref) { await check(); return snap(ref, store.get(ref.path)); }
export async function setDoc(ref, data, opts) { await check(); write.set(ref, data, opts); }
export async function updateDoc(ref, data) { await check(); write.update(ref, data); }
export async function addDoc(ref, data) { await check(); const id = newId(); const path = ref.path + '/' + id; write.set({ path }, data); return { id, path }; }
export async function deleteDoc(ref) { await check(); write.delete(ref); }
export async function getDocs(q) {
    await check();
    const p = pathOf(q);
    const name = p.split('/').filter(Boolean).at(-1);
    const rows = (window.__pvCollections?.[name] || []);
    const docs = rows.map((row) => snap({ id: row.id, path: p + '/' + row.id }, row));
    return { docs, empty: !docs.length, size: docs.length, forEach: (fn) => docs.forEach(fn) };
}
export const getDocsFromCache = getDocs;
export async function countDocs(q) { return (await getDocs(q)).size; }
export function onSnapshot() { return () => {}; }
export function writeBatch() {
    const ops = [];
    const batch = { async commit() { await check(); ops.splice(0).forEach(([kind, args]) => write[kind](...args)); } };
    ['set', 'update', 'delete'].forEach((kind) => { batch[kind] = (...args) => { ops.push([kind, args]); return batch; }; });
    return batch;
}
export async function runTransaction(_db, fn) {
    const tx = writeBatch();
    tx.get = getDoc;
    const result = await fn(tx);
    await tx.commit();
    return result;
}

// Storage keeps nothing, and Cloud Functions answer only if the page supplies window.__pvCallable(name, data).
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export async function uploadString(ref) { await check(); return { ref }; }
export function uploadBytesResumable(ref) {
    const snapshot = { ref, state: 'success', bytesTransferred: 1, totalBytes: 1 };
    const done = check().then(() => snapshot);
    return {
        snapshot, cancel: () => false, pause: () => false, resume: () => false,
        on(_event, next, error, complete) { done.then(() => { (next?.next || next)?.(snapshot); complete?.(); }, error); return () => {}; },
        then: (ok, bad) => done.then(ok, bad), catch: (bad) => done.catch(bad)
    };
}
export async function getDownloadURL() { return PIXEL; }
export async function deleteObject() {}
export function httpsCallable(_functions, name) {
    return async (data) => {
        if (window.__pvFail || !window.__pvCallable) throw offline();
        return { data: await window.__pvCallable(name, data) };
    };
}
`;

const apiStub = `
export * from ${JSON.stringify(at('api.js'))};
const offline = () => Object.assign(new Error('offline (preview)'), { code: 'unavailable' });
export async function callGeminiApi() { await new Promise((r) => setTimeout(r, 300)); return window.__pvHerald ? window.__pvHerald() : ''; }
export async function callGeminiApiDetailed() { return { content: await callGeminiApi() }; }
export async function callSpeechApi() { throw offline(); }
export async function callCloudflareAiImageApi() { throw offline(); }
`;

const appCheckStub = `
export function getAppCheckInstance() { return null; }
export async function getAppCheckHeader() { return {}; }
`;

// Import this from an extra firebase stand-in to build on the shared one.
export const SHARED_FIREBASE = 'virtual:pv-firebase';

const SHARED_STUBS = [
    { file: 'firebase.js', code: firebaseStub },
    { file: 'firebaseAppCheck.js', code: appCheckStub },
    { file: 'api.js', code: apiStub }
];

// The safety net: whatever a stand-in misses, the page itself may only talk to its dev server.
const CONNECT_ONLY_HERE = "connect-src 'self' data: blob: ws://127.0.0.1:* ws://localhost:*";

/** extra: [{ file, code }] adds stand-ins, or replaces a shared one for the same file. */
export function previewStubs(extra = []) {
    const own = extra.map(({ file, code }) => ({ file, code, id: `\0pv-own:${file}` }));
    const shared = SHARED_STUBS.map(({ file, code }) => ({ file, code, id: `\0pv:${file}` }));
    const lookup = createStubLookup([...shared, ...own].map(({ file, id }) => ({ file: at(file), id })));
    const codeById = new Map([...shared, ...own].map(({ id, code }) => [id, code]));
    return {
        name: 'gcq-preview-stubs',
        enforce: 'pre',
        async resolveId(source, importer, options) {
            if (source === SHARED_FIREBASE) return '\0pv:firebase.js';
            // A stand-in's own "export * from" must reach the real file.
            if (!importer || importer.startsWith('\0pv')) return null;
            const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
            return resolved ? lookup(resolved.id) : null;
        },
        load(id) { return codeById.get(id) ?? null; },
        transformIndexHtml: () => [{
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: CONNECT_ONLY_HERE },
            injectTo: 'head-prepend'
        }]
    };
}

/** The real file, for a stand-in's "export * from". */
export const realFile = at;

/** The dev server's settings; a worktree borrows the main checkout's node_modules (icon fonts live there). */
export const previewServer = (server = {}) => ({
    ...server,
    fs: { allow: [root, pathKey(createRequire(import.meta.url).resolve('vite/package.json')).replace(/\/vite\/package\.json$/, '')] }
});
