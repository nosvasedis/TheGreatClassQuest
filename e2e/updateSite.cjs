// A site that behaves like the live one through a deploy, for tests/browser/app-update.test.mjs: the app is built once with an
// invented school (app-update-preview.vite.mjs), and every next version is the same build under another build id and
// with every hashed file renamed. Like the host, it serves one version at a time, answers a file it no longer has with
// index.html and a 200, and sends /index.html to /.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.woff2': 'font/woff2' };
const HASHED = /-[A-Za-z0-9_-]{8}\.(?:js|css)$/;
const SCHOOL = { firebaseConfig: { apiKey: 'x', projectId: 'demo-gcq', appId: 'x', authDomain: 'x' } };

function buildSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gcq-update-'));
  const env = { ...process.env, GITHUB_SHA: '', GCQ_BUILD_ID: 'version-0001', GCQ_DIST_DIR: dir };
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'previews/app-update-preview.vite.mjs', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env, stdio: 'pipe' });
  execFileSync(process.execPath, ['scripts/finalize-vite-build.cjs'], { cwd: root, env, stdio: 'pipe' });
  return dir;
}

/** The files of version `n` (1, 2, 3…): text in memory, everything else from the one build. */
function versionOf(dir, n) {
  const files = new Map([['config.json', Buffer.from(JSON.stringify(SCHOOL))]]);
  const built = fs.readdirSync(path.join(dir, 'assets')).filter((name) => HASHED.test(name));
  // Always another name: the same name means the same contents, as with real hashes.
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const renamed = (name) => name.replace(/(.)(\.(?:js|css))$/, (_, last, ext) => letters[(Math.max(0, letters.indexOf(last.toLowerCase())) + n) % letters.length] + ext);
  const names = new RegExp(built.map((name) => name.replace(/[.$]/g, '\\$&')).join('|'), 'g');
  const retell = (text) => (n === 1 ? text : text.replace(names, renamed).replaceAll('version-0001', `version-000${n}`));
  for (const name of built) files.set(`assets/${n === 1 ? name : renamed(name)}`, Buffer.from(retell(fs.readFileSync(path.join(dir, 'assets', name), 'utf8'))));
  for (const name of ['index.html', 'service-worker.js', 'version.json', 'build-files.json']) files.set(name, Buffer.from(retell(fs.readFileSync(path.join(dir, name), 'utf8'))));
  return files;
}

async function openSite(built) {
  const { dir, versions } = built || (() => { const made = buildSite(); return { dir: made, versions: [1, 2, 3].map((n) => versionOf(made, n)) }; })();
  let live = versions[0];
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname).slice(1) || 'index.html';
    if (request.url.startsWith('/index.html')) { response.writeHead(308, { Location: '/' }); response.end(); return; }
    let body = live.get(name);
    if (!body && !(name.startsWith('assets/') && HASHED.test(name))) {
      const file = path.join(dir, name);
      if (file.startsWith(dir) && fs.existsSync(file) && fs.statSync(file).isFile()) body = fs.readFileSync(file);
    }
    response.writeHead(200, { 'Content-Type': (body && TYPES[path.extname(name)]) || (body ? 'application/octet-stream' : 'text/html'), 'Cache-Control': 'public, max-age=0, must-revalidate' });
    response.end(body || live.get('index.html'));
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  // A secure address, as workers need, but not plain "localhost", where the app never registers one.
  const origin = `http://gcq.localhost:${server.address().port}`;
  // Nothing but this site can be reached. Not with context.route(): having every request stopped and let go again by the
  // test held up one reload in three for some 14 seconds.
  const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE gcq.localhost'] });
  return {
    origin,
    /** The same builds on a site of its own, at version 1. */
    another: () => openSite({ dir, versions }),
    deploy(n) { live = versions[n - 1]; },
    /** A new browser profile. */
    visitor(options) {
      return browser.newContext(options);
    },
    async close() {
      await browser.close();
      server.closeAllConnections();
      await new Promise((resolve) => { server.close(resolve); });
      if (!built) fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

module.exports = { openSite };
