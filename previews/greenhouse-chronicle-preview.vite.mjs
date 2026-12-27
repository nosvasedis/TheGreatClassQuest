// Dev-only Vite config for class-greenhouse-preview.html and hero-chronicle-preview.html: the real
// screens with Firestore and the AI swapped for in-memory stand-ins (tools/previewStubs.mjs).
//   npx vite --config previews/greenhouse-chronicle-preview.vite.mjs --host 127.0.0.1 --port 3012
//   then open http://127.0.0.1:3012/class-greenhouse-preview.html or /hero-chronicle-preview.html
import base from '../vite.config.mjs';
import { previewServer, previewStubs } from '../tools/previewStubs.mjs';

export default { ...base, server: previewServer(base.server), plugins: [...(base.plugins || []), previewStubs()] };
