// Dev-only Vite config for ceremony-preview.html (and any other *-preview.html): the real
// screens with Firestore, the award log query and the AI swapped for in-memory stand-ins
// (tools/previewStubs.mjs), so everything (loading, locking, resume, every scene) runs
// without a network.
//   npx vite --config previews/ceremony-preview.vite.mjs --port 3007
//   then open http://127.0.0.1:3007/ceremony-preview.html
import base from '../vite.config.mjs';
import { previewServer, previewStubs, realFile } from '../tools/previewStubs.mjs';

const queriesStub = `
export * from ${JSON.stringify(realFile('db/queries.js'))};
export async function fetchLogsForMonth(year, month, options = {}) {
    if (window.__pvFail) { if (options.throwOnError) throw Object.assign(new Error('offline (preview)'), { code: 'unavailable' }); return []; }
    const from = new Date(year, month - 1, 1).getTime();
    const to = new Date(year, month, 1).getTime();
    return (window.__pvLogs || []).filter((log) => { const t = new Date(log.createdAt).getTime(); return t >= from && t < to; });
}
`;

export default {
    ...base,
    server: previewServer(base.server),
    plugins: [...(base.plugins || []), previewStubs([{ file: 'db/queries.js', code: queriesStub }])]
};
