// Dev-only Vite config for scholars-scroll-preview.html: the real Scholar's Scroll with Firestore
// swapped for a stand-in that really filters, so month reads can be watched (window.__pvReads).
//   npx vite --config previews/scholars-scroll-preview.vite.mjs --host 127.0.0.1 --port 5191
import base from '../vite.config.mjs';
import { previewServer, previewStubs, SHARED_FIREBASE } from '../tools/previewStubs.mjs';

const firebaseStub = `
export * from ${JSON.stringify(SHARED_FIREBASE)};

export const collection = (_db, path) => ({ path, id: path.split('/').at(-1), filters: [], pv: true });
export const doc = (first, path, id) => {
    const full = first?.pv ? first.path + '/' + (path || 'pv' + Math.random().toString(36).slice(2, 8)) : [path, id].filter(Boolean).join('/');
    return { path: full, id: full.split('/').at(-1) };
};
export const where = (field, op, value) => ({ field, op, value });
export const orderBy = (field, dir) => ({ sort: field, dir });
export const limit = (n) => ({ limit: n });
export const query = (from, ...parts) => ({ ...from, filters: [...(from.filters || []), ...parts] });
const at = (row, path) => path.split('.').reduce((v, k) => v?.[k], row);
const OPS = { '==': (a, b) => a === b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, in: (a, b) => b.includes(a) };
const run = (q) => {
    let rows = [...(window.__pvCollections?.[q.id] || [])];
    q.filters.forEach((f) => {
        if (f.op) rows = rows.filter((r) => OPS[f.op](at(r, f.field), f.value));
        if (f.limit) rows = rows.slice(0, f.limit);
    });
    return rows;
};
export async function getDocs(q) {
    window.__pvReads.questions += 1;
    await new Promise((r) => setTimeout(r, window.__pvSlow ?? 500));
    if (window.__pvFail) throw new Error('offline (preview)');
    const rows = run(q);
    window.__pvReads.rows += Math.max(1, rows.length);
    const docs = rows.map((row) => ({ id: row.id, data: () => ({ ...row }), exists: () => true, ref: { path: q.path + '/' + row.id, id: row.id } }));
    return { docs, empty: !docs.length, size: docs.length, metadata: { fromCache: false }, forEach: (fn) => docs.forEach(fn) };
}
export function writeBatch() {
    const ops = [];
    const rowsOf = (ref) => [ref.path.split('/').at(-2), ref.id];
    return {
        set(ref, data) { ops.push(() => { const [c, id] = rowsOf(ref); window.__pvCollections[c].push({ id, ...data }); }); return this; },
        update(ref, data) { ops.push(() => { const [c, id] = rowsOf(ref); const row = window.__pvCollections[c]?.find((r) => r.id === id); if (row) Object.assign(row, data); }); return this; },
        delete(ref) { ops.push(() => { const [c, id] = rowsOf(ref); window.__pvCollections[c] = window.__pvCollections[c].filter((r) => r.id !== id); }); return this; },
        async commit() { await new Promise((r) => setTimeout(r, 250)); ops.forEach((op) => op()); }
    };
}

`;

export default {
    ...base,
    server: previewServer(base.server),
    plugins: [...(base.plugins || []), previewStubs([{ file: 'firebase.js', code: firebaseStub }])]
};
