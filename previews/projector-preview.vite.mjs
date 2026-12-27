// Dev-only Vite config for projector-preview.html: the app's own Home and Projector Mode with invented pupils.
// Nothing reaches the school's database, storage or AI.
//   npx vite --config previews/projector-preview.vite.mjs --host 127.0.0.1 --port 5211 --strictPort
import base from '../vite.config.mjs';
import { previewServer, previewStubs } from '../tools/previewStubs.mjs';

export default { ...base, cacheDir: 'node_modules/.vite-projector', optimizeDeps: { entries: ['previews/projector-preview.html'] }, server: { ...previewServer(base.server), watch: { ignored: ['**/node_modules/**', '**/.claude/**/.claude/**'] } }, plugins: [...(base.plugins || []), previewStubs()] };
