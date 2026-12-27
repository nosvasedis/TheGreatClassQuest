import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createLogger, defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

function getBuildId() {
  const configured = String(process.env.GITHUB_SHA || process.env.GCQ_BUILD_ID || '').trim();
  if (configured) return `${pkg.version}-${configured.slice(0, 12)}`;
  try {
    const sha = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
    if (sha) return `${pkg.version}-${sha}`;
  } catch {
    // Source archives may not contain Git metadata.
  }
  return `${pkg.version}-local`;
}

const buildId = getBuildId();
const logger = createLogger();
const warn = logger.warn.bind(logger);
const warnOnce = logger.warnOnce.bind(logger);
const isKnownBuildNotice = (message) => {
  const text = String(message || '');
  return text.includes('[INEFFECTIVE_DYNAMIC_IMPORT]') || text.includes('[PLUGIN_TIMINGS]');
};
logger.warn = (message, options) => {
  if (!isKnownBuildNotice(message)) warn(message, options);
};
logger.warnOnce = (message, options) => {
  if (!isKnownBuildNotice(message)) warnOnce(message, options);
};

const chromeModules = new Set([
  'skyMemory.mjs', 'weatherProviders.mjs', 'skyWeather.mjs', 'clock.mjs', 'lumiFlight.mjs',
  'friendlyErrors.js', 'pricing.mjs', 'html.mjs', 'dayCharms.mjs', 'restWhenCovered.mjs',
  'homeCharms.mjs', 'homeVillage.mjs', 'homeVillageMap.mjs', 'questHeader.mjs', 'leagueSigns.mjs',
  'navIcons.mjs', 'nav.js', 'valance.mjs', 'guildIcons.mjs', 'diarySigns.mjs', 'classLogoRender.js',
  'trainingGroundsCore.mjs', 'languageScaffolds.mjs', 'leagueKey.mjs', 'wallpaperIcons.mjs',
  'wallpaperScene.mjs', 'scholarFolioArt.mjs', 'scholarScrollCore.mjs', 'scholarStudyArt.mjs',
  'starHeroArt.js', 'oathForge.mjs', 'classRosterCore.mjs', 'monthlyStarsCore.mjs', 'deskIcons.mjs',
  // What the files above need themselves. Left in another chunk, the two would import each other, and
  // whichever ran first could read constants that are not there yet (tests/browser/app-update.test.mjs).
  'homeVillagePicture.mjs', 'constants.js', 'classLogos.js', 'tenant.mjs',
]);

export default defineConfig({
  base: './',
  publicDir: false,
  // Linked checkouts can contain thousands of copies of the same preview pages.
  server: { watch: { ignored: ['**/.claude/**', '**/.codex/**'] } },
  customLogger: logger,
  define: {
    __GCQ_BUILD_ID__: JSON.stringify(buildId),
  },
  plugins: [
    {
      // The preview pages live in previews/ and keep their short address: /quest-world-preview.html.
      name: 'gcq-previews',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          req.url = req.url.replace(/^\/(?=[\w-]+-preview\.html(?:\?|$))/, '/previews/');
          next();
        });
      },
    },
    {
      name: 'gcq-build-id',
      transformIndexHtml(html) {
        return html.replaceAll('%GCQ_BUILD_ID%', buildId);
      },
    },
  ],
  resolve: {
    // jspdf lazily imports the old html2canvas for doc.html(). The app already ships
    // html2canvas-pro (utils/lazyLibraries.js), so point that import there: one chunk, not two.
    alias: [{ find: /^html2canvas$/, replacement: 'html2canvas-pro' }],
  },
  build: {
    // Shared signs and artwork appear together in the initial page templates.
    // Keep their consumers lazy without fetching a separate chunk per sign.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            name: 'quest-chrome',
            test: (id) => {
              const path = id.replaceAll('\\', '/');
              if (path.includes('/node_modules/')) return false;
              return chromeModules.has(path.slice(path.lastIndexOf('/') + 1))
                || path.endsWith('/utils/roles.js')
                || path.endsWith('/features/roles/shared.js')
                || /\/assets\/(?:celestial\/moon\.jpg|star-hero\/[^?]+\.avif)\?url/.test(path);
            },
            includeDependenciesRecursively: false,
          }, {
            // Both are used by the sign-in shell and already share Firebase.
            name: 'school-access',
            test: /[\\/]utils[\\/](?:adminRuntime|subscription)\.js$/,
            includeDependenciesRecursively: false,
          }],
        },
      },
    },
    target: 'es2020',
    sourcemap: false,
    manifest: true,
    cssCodeSplit: true,
    // Feature chunks are loaded on demand; the largest remains below the
    // project's tested 700 KiB lazy-chunk ceiling.
    chunkSizeWarningLimit: 700,
  },
});
