// Dev-only Vite config for diary-pages-preview.html: the Adventure Log, its living pictures, the Attendance
// Register and the Ember Oaths with invented pupils. Nothing reaches the school's database, storage or AI.
//   npx vite --config previews/diary-pages-preview.vite.mjs --host 127.0.0.1 --port 5193 --strictPort
import base from '../vite.config.mjs';
import { previewServer, previewStubs } from '../tools/previewStubs.mjs';

export default { ...base, cacheDir: 'node_modules/.vite-diary-pages', server: previewServer(base.server), plugins: [...(base.plugins || []), previewStubs()] };
