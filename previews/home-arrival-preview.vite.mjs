// Dev-only Vite config for home-arrival-preview.html: the app's own loading screen, header and Home with invented
// pupils. Nothing reaches the school's database, storage or AI.
//   npx vite --config previews/home-arrival-preview.vite.mjs --host 127.0.0.1 --port 5197 --strictPort
import base from '../vite.config.mjs';
import { previewServer, previewStubs } from '../tools/previewStubs.mjs';

export default { ...base, cacheDir: 'node_modules/.vite-home-arrival', optimizeDeps: { entries: ['previews/home-arrival-preview.html'] }, server: { ...previewServer(base.server), watch: null }, plugins: [...(base.plugins || []), previewStubs()] };
