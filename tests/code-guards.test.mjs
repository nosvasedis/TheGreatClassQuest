import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import ceremonyConfig from '../previews/ceremony-preview.vite.mjs';
import lessonConfig from '../previews/lesson-change-preview.vite.mjs';
import { firebaseEnv, isTransientDiscoveryFailure } from '../scripts/lib/firebase-cli.cjs';
import { createStubLookup, pathKey } from '../tools/previewStubs.mjs';
import { readFileSync, ROOT } from './helpers/source.mjs';

describe('Optimization guards', () => {
const root = path.resolve(ROOT);
const read = (file) => readFileSync(path.join(root, file), 'utf8');

test('normal startup is fail-closed and server-filtered to the active year', () => {
  const listeners = read('db/listeners.js');
  const schoolYear = read('utils/schoolYear.js');
  assert.match(listeners, /where\("activeSchoolYearKey", "==", activeYearKey\)/);
  assert.match(listeners, /where\("schoolYearKey", "==", activeYearKey\)/);
  assert.doesNotMatch(listeners, /collection\(db, `\$\{publicDataPath\}\/school_years`\)/);
  assert.match(schoolYear, /activeYearKey: null/);
  assert.match(schoolYear, /Data is read-only until the school-year configuration reconnects/);
});

test('historical monthly reads include an explicit school-year constraint', () => {
  const state = read('state.js');
  // Per-student reads inside this school's root, never a collection group spanning every school.
  assert.doesNotMatch(state, /collectionGroup\(/);
  assert.match(state, /\/monthly_history\/\$\{monthKey\}/);
  assert.match(state, /data\.schoolYearKey !== activeYearKey \|\| data\.month !== monthKey/);
  assert.doesNotMatch(state, /offset\s*\(/);
});

// A button that is renamed or dropped in the markup leaves its click handler silently dead (or stops start-up).
test('every element the app looks up by id is drawn somewhere', () => {
  // Given to the markup by a helper or a choice between two names, so no plain id="…" shows them.
  const COMPOSED = ['school-year-preview-body', 'family-key-password', 'trigger-ceremony-btn', 'ceremony-seen-pill'];
  // Left over from retired screens; each lookup allows for nothing being there. Remove the lookup, then the name.
  const LEFTOVER = ['setup-ai-note', 'setup-assessment-section', 'setup-location-results', 'setup-location-status', 'setup-roles-section',
    'setup-school-copy', 'setup-school-location-search', 'setup-school-name', 'setup-school-section', 'setup-search-location-btn', 'setup-secretary-card', 'shop-modal'];
  const app = ['app.js', 'bootstrap.js', 'state.js', 'audio.js', 'index.html'];
  for (const dir of ['db', 'features', 'ui', 'utils', 'mobile', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), { recursive: true })) if (/\.m?js$/.test(file)) app.push(path.join(dir, file));
  }
  const lookup = /getElementById\(\s*(['"`])([\w-]+)\1\s*\)/g;
  const wanted = new Map(), written = new Set();
  for (const file of app) {
    const text = read(file);
    for (const [, , id] of text.matchAll(lookup)) wanted.set(id, file);
    // Drawn: id="…" in markup, .id = '…', a constant like MODAL_ID or a field like titleId; in templates/, any word handed to a helper.
    for (const [, id, set] of text.matchAll(/\b(?:id|\w*Id|\w*ID)\s*[:=]\s*\\?['"`]([\w-]+)|setAttribute\(\s*['"`]id['"`]\s*,\s*['"`]([\w-]+)/g)) written.add(id || set);
    if (/templates/.test(file)) for (const [, id] of text.matchAll(/['"`]([\w-]+)(?=['"`])/g)) written.add(id);
  }
  assert.ok(wanted.size > 800, 'the lookups were found');
  assert.deepEqual([...wanted].filter(([id]) => !written.has(id) && !COMPOSED.includes(id) && !LEFTOVER.includes(id)).map(([id, file]) => `${id} (${file})`), []);
  assert.deepEqual(LEFTOVER.filter((id) => !wanted.has(id) || written.has(id)), [], 'these no longer need a place on the list');
});

test('all application Firebase calls go through the shared adapters', () => {
  const allowed = new Set(['firebase.js', 'firebaseAuth.js', 'firebaseAppCheck.js']);
  const files = [];
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (['node_modules', 'dist', '.git', '.claude', '.codex', 'scratch'].includes(entry.name)) continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (entry.name.endsWith('.js')) files.push(absolute);
    }
  };
  walk(root);
  const offenders = files
    .filter((file) => !allowed.has(path.basename(file)))
    .filter((file) => /firebase\/(?:firestore|auth|storage|functions|app-check)/.test(readFileSync(file, 'utf8')))
    .map((file) => path.relative(root, file));
  assert.deepEqual(offenders, []);
});

// Sounds are composed in a worker. Were the page to import the scores or the synthesiser, every start-up would pay for them.
test('the page loads only the names of sounds and their players, never the scores', () => {
  const light = { awardSound: ['player.js', 'cues.mjs'], familiarSound: ['player.js', 'cues.mjs'], sound: ['engine.js', 'taps.js', 'cues.mjs'] };
  for (const [folder, files] of Object.entries(light)) for (const file of files) {
    assert.doesNotMatch(read(`utils/${folder}/${file}`), /^(?:import|export) .*(?:synth|scores|voices|throat|tone|lazyLibraries)\b/mi, `${folder}/${file}`);
  }
});

test('live sources contain no obsolete school-year fallback', () => {
  const targets = ['constants.js', 'functions/index.js', 'utils/schoolYear.js', 'scripts/backfill-school-year-data.cjs'];
  for (const file of targets) {
    const source = read(file);
    assert.doesNotMatch(source, /2025-2026|2026-2027|2027-2028|2025-11-01|2026-06-30/, file);
  }
});
});

describe('Functions free tier', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');

// What each function may cost (instances, CPU, sharing) is read from the real functions in
// tests/rules/school-office.emulator.test.cjs; these are the choices that do not show there.
test('Cloud Functions run on Node.js 24, never the v1 SDK, and share an instance safely', () => {
    assert.equal(JSON.parse(read('functions/package.json')).engines.node, '24');
    const files = fs.readdirSync(path.join(rootDir, 'functions'), { recursive: true })
        .filter((file) => /\.(c|m)?js$/.test(file) && !file.startsWith('node_modules'));
    assert.ok(files.length > 10);
    for (const file of files) {
        const source = read(path.join('functions', file));
        assert.doesNotMatch(source, /firebase-functions\/v1|functionsV1|\.runWith\(|pubsub\.schedule/, file);
        assert.doesNotMatch(source, /minInstances|minimumInstances/, `${file} must not keep instances warm (it bills even when idle)`);
    }
    // Sharing an instance is only safe because the school of each call is per-request.
    assert.match(read('functions/tenant.js'), /new AsyncLocalStorage\(\)/);
    // Firestore over REST: a faster first call after a cold start.
    assert.match(read('functions/index.js'), /const db = getFirestore\(\);\ndb\.settings\(\{ preferRest: true \}\);/);
});
});

// Storage rules may make at most 2 firestore.exists()/get() calls per request (more = permission
// denied), and only repeated identical calls may be cached. An exists() + get() pair on the
// teacher's profile was enough to refuse every diary picture upload, so the rules look each
// document up once, with get() only.
describe('Storage rules lookups', () => {
const source = readFileSync(new URL('../storage.rules', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const code = source.split('\n').filter(line => !line.trim().startsWith('//')).join('\n');

test('storage rules never call firestore.exists()', () => {
  assert.equal(/firestore\.exists\s*\(/.test(code), false);
});

test('the profile is read through one helper', () => {
  const profileReads = code.match(/firestore\.get\(profilePath\(\)\)/g) || [];
  assert.equal(profileReads.length, 1);
});
});

describe('Firebase cli', () => {
test('firebase invocations use file-based functions discovery instead of a random port', () => {
  assert.equal(firebaseEnv().FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH, 'true');
});

test('extra environment values win over the discovery defaults', () => {
  const env = firebaseEnv({ GOOGLE_APPLICATION_CREDENTIALS: 'key.json' });
  assert.equal(env.GOOGLE_APPLICATION_CREDENTIALS, 'key.json');
  assert.equal(env.FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH, 'true');
});

test('the intermittent Windows discovery failure is treated as retryable', () => {
  assert.equal(
    isTransientDiscoveryFailure(
      1,
      'Error: User code failed to load. Cannot determine backend specification. Timeout after 10000.',
    ),
    true,
  );
  assert.equal(isTransientDiscoveryFailure(3221226505, ''), true);
});

test('real deploy errors are never retried', () => {
  assert.equal(isTransientDiscoveryFailure(0, ''), false);
  assert.equal(isTransientDiscoveryFailure(1, 'SyntaxError: Unexpected token in functions/index.js'), false);
  assert.equal(
    isTransientDiscoveryFailure(1, 'Error: HTTP Error: 403, The caller does not have permission'),
    false,
  );
});
});

describe('Preview stubs', () => {
test('a stand-in is found however the path is spelled', () => {
    const lookup = createStubLookup([{ file: 'C:\\gcq\\db\\queries.js', id: 'stub' }]);
    assert.equal(lookup('C:/gcq/db/queries.js'), 'stub');
    assert.equal(lookup('C:\\gcq\\db\\queries.js'), 'stub');
    assert.equal(lookup('c:/gcq/db/queries.js?v=12'), 'stub');
    assert.equal(lookup('C:/gcq/queries.js'), null);
    assert.equal(pathKey('/home/gcq/api.js?t=1'), '/home/gcq/api.js');
});

for (const [name, config, expected] of [
    ['ceremony', ceremonyConfig, {
        '../firebase.js': '\0pv:firebase.js', '../api.js': '\0pv:api.js',
        '../firebaseAppCheck.js': '\0pv:firebaseAppCheck.js', '../db/queries.js': '\0pv-own:db/queries.js'
    }],
    ['lesson change', lessonConfig, {
        '../firebase.js': '\0pv-own:firebase.js', '../api.js': '\0pv:api.js',
        '../utils/adminRuntime.js': '\0pv-own:utils/adminRuntime.js'
    }]
]) {
    test(`Vite really serves the stand-ins with the ${name} preview config`, async () => {
        const root = fileURLToPath(new URL('..', import.meta.url));
        const server = await createServer({
            ...config, root, configFile: false, logLevel: 'silent',
            server: { middlewareMode: true, ws: false, watch: null },
            optimizeDeps: { noDiscovery: true, include: [] }
        });
        try {
            const importer = pathKey(fileURLToPath(new URL('../features/familiars.js', import.meta.url)));
            for (const [source, id] of Object.entries(expected)) {
                assert.equal((await server.pluginContainer.resolveId(source, importer))?.id, id, source);
            }
            // The stand-in itself still reaches the real file, not itself.
            const real = await server.pluginContainer.resolveId(pathKey(`${root}/firebase.js`), '\0pv:firebase.js');
            assert.match(real.id, /[^:]\/firebase\.js$/);
            const page = await server.transformIndexHtml('/x-preview.html', '<html><head></head><body></body></html>');
            assert.match(page, /Content-Security-Policy[^>]*connect-src/);
        } finally {
            await server.close();
        }
    });
}
});
