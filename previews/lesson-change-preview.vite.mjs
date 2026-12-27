// Dev-only Vite config for lesson-change-preview.html: the real Lesson Change slip with
// Firestore swapped for an in-memory batch that writes into the preview's schedule state.
//   npx vite --config previews/lesson-change-preview.vite.mjs --port 3008
//   then open http://127.0.0.1:3008/lesson-change-preview.html
import base from '../vite.config.mjs';
import { previewServer, previewStubs, realFile, SHARED_FIREBASE } from '../tools/previewStubs.mjs';

const firebaseStub = `
export * from ${JSON.stringify(SHARED_FIREBASE)};
let seq = 0;
export function collection(_db, path) { return { path }; }
export function doc(first, pathOrCol, id) {
    if (first && first.path && pathOrCol === undefined) return { path: first.path + '/new' + (++seq), id: 'new' + seq, col: first.path };
    return { path: pathOrCol + '/' + id, id, col: pathOrCol };
}
export function writeBatch() {
    const ops = [];
    return {
        set(ref, data) { ops.push(['set', ref, data]); return this; },
        update(ref, data) { ops.push(['update', ref, data]); return this; },
        delete(ref) { ops.push(['delete', ref]); return this; },
        async commit() { await new Promise((r) => setTimeout(r, 250)); window.__lcApply(ops); }
    };
}
`;
const adminStub = `
export * from ${JSON.stringify(realFile('utils/adminRuntime.js'))};
export async function syncQuestAssignmentToParentHomework(p) { console.log('[preview] family homework sync', p); return { ok: true }; }
`;

export default {
    ...base,
    server: previewServer(base.server),
    plugins: [
        ...(base.plugins || []),
        previewStubs([
            { file: 'firebase.js', code: firebaseStub },
            { file: 'utils/adminRuntime.js', code: adminStub }
        ])
    ]
};
