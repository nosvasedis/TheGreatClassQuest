// Everything that needs a database: tests/rules/, against Firebase's emulators with invented schools. Nothing here can
// reach the live project ("demo-" projects have no cloud side).
//   npm run test:emulator               all of it
//   npm run test:emulator -- stars      only the files with "stars" in their name
// The emulators need Java 25 or newer. This looks for one itself, because JAVA_HOME often still names an older one.
const { spawnSync } = require('node:child_process');
const { existsSync, readdirSync } = require('node:fs');
const path = require('node:path');

const NEEDED = 25;
const root = path.resolve(__dirname, '..');
const exe = process.platform === 'win32' ? 'java.exe' : 'java';

function versionOf(home) {
  const program = home ? path.join(home, 'bin', exe) : exe;
  if (home && !existsSync(program)) return 0;
  const told = spawnSync(program, ['-version'], { encoding: 'utf8' });
  return Number(/version "(?:1\.)?(\d+)/.exec(`${told.stderr}${told.stdout}`)?.[1]) || 0;
}

/** The home of a new enough Java; '' when the one on the PATH will do; null when there is none. */
function findJava() {
  const { JAVA_HOME, ProgramFiles, LOCALAPPDATA, HOME } = process.env;
  if (JAVA_HOME ? versionOf(JAVA_HOME) >= NEEDED : versionOf('') >= NEEDED) return JAVA_HOME || '';
  const shelves = process.platform === 'win32'
    ? ['Java', 'Eclipse Adoptium', 'Microsoft', 'Zulu', 'Amazon Corretto'].flatMap((maker) => [ProgramFiles, LOCALAPPDATA && path.join(LOCALAPPDATA, 'Programs')].filter(Boolean).map((base) => path.join(base, maker)))
    : ['/usr/lib/jvm', '/Library/Java/JavaVirtualMachines', HOME && path.join(HOME, '.sdkman/candidates/java')].filter(Boolean);
  const homes = shelves.filter(existsSync).flatMap((shelf) => readdirSync(shelf).map((name) => path.join(shelf, name)))
    .map((home) => (existsSync(path.join(home, 'Contents/Home')) ? path.join(home, 'Contents/Home') : home));
  if (versionOf('') >= NEEDED) return '';
  return homes.find((home) => versionOf(home) >= NEEDED) ?? null;
}

const java = findJava();
if (java === null) {
  console.error(`The Firebase emulators need Java ${NEEDED} or newer, and none was found. Install one (for example Eclipse Temurin), or set JAVA_HOME.`);
  process.exit(1);
}
if (!existsSync(path.join(root, 'functions/node_modules/firebase-admin'))) {
  console.error('The Cloud Functions are tested too and need their own packages first: npm ci --prefix functions');
  process.exit(1);
}

const wanted = process.argv.slice(2);
const files = readdirSync(path.join(root, 'tests/rules')).filter((file) => /\.test\.[cm]?js$/.test(file))
  .filter((file) => !wanted.length || wanted.some((word) => file.includes(word))).map((file) => `tests/rules/${file}`);
if (!files.length) { console.error(`No file in tests/rules/ has "${wanted.join('", "')}" in its name.`); process.exit(1); }

// No key of this computer goes along: a call that missed its emulator must fail here, not knock on a real project.
const env = { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: path.join(root, 'no-keys-in-tests.json') };
if (java) {
  const pathKey = Object.keys(env).find((key) => key.toUpperCase() === 'PATH') || 'PATH';
  Object.assign(env, { JAVA_HOME: java, [pathKey]: `${path.join(java, 'bin')}${path.delimiter}${env[pathKey]}` });
}
// Every file has a project of its own in the emulator, so they can run side by side.
const run = spawnSync(process.execPath, ['node_modules/firebase-tools/lib/bin/firebase.js', 'emulators:exec', '--only', 'auth,firestore,storage', '--project', 'demo-gcq',
  `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test --test-concurrency=4 ${files.join(' ')}`], { cwd: root, env, stdio: 'inherit' });
process.exit(run.status ?? 1);
