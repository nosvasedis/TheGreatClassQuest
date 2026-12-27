const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('characterization baseline was captured before optimization', () => {
  const contract = JSON.parse(read('tests/fixtures/baseline-contract.json'));
  assert.equal(contract.capturedBeforeOptimization, true);
  assert.equal(contract.existingTests, 54);
  assert.match(contract.baselineCommit, /^[a-f0-9]{12}$/);
});

test('login and listener hydration contain no automatic maintenance writes', () => {
  const app = read('app.js');
  const listeners = read('db/listeners.js');
  for (const forbidden of ['touchCurrentUserProfile(', 'archivePreviousDayStars(', 'repairStudentGender', 'migrateGuildGloryIfNeeded(', 'markTeacherOnboardingComplete(', 'claimFoundingSchoolAdmin(']) {
    assert.equal(app.includes(forbidden), false, `${forbidden} must not run from login`);
    assert.equal(listeners.includes(forbidden), false, `${forbidden} must not run from snapshot hydration`);
  }
  assert.match(listeners, /registerFeatureListener\("assessments"/);
  assert.match(listeners, /registerFeatureListener\("attendance"/);
  assert.match(listeners, /registerFeatureListener\("guilds"/);
  assert.match(listeners, /export function deactivateDataFeature/);
  assert.match(read('ui/tabs/navigation.js'), /deactivateDataFeature\('guilds'\)/);
  // The year's wheel log is costly to reopen, so leaving the Guild Hall must not close it.
  assert.match(read('ui/tabs/navigation.js'), /activateDataFeature\('wheelLog'\)/);
  assert.doesNotMatch(read('ui/tabs/navigation.js'), /deactivateDataFeature\('wheelLog'\)/);
});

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
    .filter((file) => /firebase\/(?:firestore|auth|storage|functions|app-check)/.test(fs.readFileSync(file, 'utf8')))
    .map((file) => path.relative(root, file));
  assert.deepEqual(offenders, []);
});

test('service worker uses revisioned caches and safe request strategies', () => {
  const worker = read('service-worker.js');
  assert.match(worker, /gcq-static-\$\{BUILD_ID\}/);
  assert.doesNotMatch(worker, /v0\.1\.0/);
  assert.match(worker, /request\.mode === 'navigate'[\s\S]*networkFirst/);
  assert.match(worker, /config\.json'[\s\S]*networkFirst/);
  assert.match(worker, /url\.origin !== self\.location\.origin/);
  assert.match(worker, /SKIP_WAITING/);
});

test('service worker caching never fails a response when storage is full', () => {
  const worker = read('service-worker.js');
  // Cache writes run beside the response, never in its path.
  const responders = worker.slice(worker.indexOf('async function networkFirst'));
  assert.doesNotMatch(responders, /await cache\.put/);
  assert.match(worker, /event\.waitUntil\(putSafely\(/);
  assert.match(worker, /QuotaExceededError/);
  // Opaque <img> responses cost Chrome several MB of quota each; never cache them.
  assert.doesNotMatch(worker, /type === 'opaque'/);
  assert.match(worker, /mode: 'cors'/);
});

test('service-worker update control mounts in the header without covering app actions', () => {
  const bootstrap = read('bootstrap.js');
  const header = read('templates/app/header.js');
  const badgeStyles = read('styles/update_badge.css');
  assert.match(header, /id="gcq-update-ready-mount" data-gcq-update-mount/);
  assert.match(read('templates/roles.js'), /data-gcq-update-mount/);
  assert.match(read('mobile/templates.js'), /data-gcq-update-mount/);
  const badge = read('ui/updateBadge.js');
  const update = read('ui/appUpdate.js');
  assert.match(bootstrap, /startAppUpdates\(\)/);
  assert.match(update, /showUpdateBadge\(/);
  assert.match(badge, /querySelectorAll\('\[data-gcq-update-mount\]'\)/);
  assert.match(badge, /gcq-update-ready-button/);
  assert.match(update, /watchForServiceWorkerUpdates/);
  assert.match(update, /registration\.update\(\)/);
  assert.match(update, /visibilitychange/);
  // One place reloads the page for an update, and only once (tests/app-update.test.mjs lives through it).
  assert.equal(update.match(/location\.reload\(/g).length, 1);
  assert.doesNotMatch(bootstrap, /location\.reload\(/);
  assert.doesNotMatch(bootstrap, /fixed bottom-4 right-4/);
  assert.match(badgeStyles, /@keyframes gcqUpdateArrive/);
  assert.match(badgeStyles, /@keyframes gcqUpdatePress/);
  assert.match(badgeStyles, /prefers-reduced-motion: reduce/);
});

test('authenticated home readiness cannot fail on optional decoration or browser storage', () => {
  const app = read('app.js');
  const home = read('features/home.js');
  assert.match(app, /hasAttribute\('data-gcq-home-ready'\)/);
  assert.match(app, /removeAttribute\('data-gcq-home-ready'\)/);
  assert.doesNotMatch(app, /Home decoration exceeded the readiness window/);
  assert.doesNotMatch(app, /showInitializationRecovery\(new Error\('Home readiness timed out'\)\)/);
  assert.match(home, /keeping the usable dashboard shell/);
  assert.match(home, /announceHomeRendered\(\{ degraded: true \}\)/);
  assert.match(home, /setAttribute\('data-gcq-home-ready', 'true'\)/);
  assert.match(home, /The coherent dashboard is now visible/);
  assert.match(read('features/liveWeather.js'), /Storage may be unavailable in hardened\/private browser profiles/);
});

test('device cache choice uses role-appropriate wording and never forces a disruptive reload', () => {
  const app = read('app.js');
  const deviceCache = read('utils/deviceCache.js') + read('ui/modals/deviceCachePrompt.js');
  // The prompt UI is lazy-loaded so it never weighs on the startup bundle.
  assert.match(read('utils/deviceCache.js'), /import\('\.\.\/ui\/modals\/deviceCachePrompt\.js'\)/);
  // Role-specific copy exists for every role this prompt can appear for.
  assert.match(deviceCache, /It is mine\. Students and guests never use it\./);
  assert.match(deviceCache, /Only the school office uses it\./);
  assert.match(deviceCache, /yesTitle: 'Only our family'/);
  assert.match(deviceCache, /Students, parents or guests use it as well\./);
  assert.match(deviceCache, /Your account and your classes stay exactly the same\./);
  // A teacher's question never uses technical words.
  assert.doesNotMatch(read('ui/modals/deviceCachePrompt.js').match(/const ROLE_COPY = \{[\s\S]*?\n\};/)[0], /Firebase|cach|browser|profile/i);
  // Saving the "trusted" choice must never force the current session to reload.
  assert.doesNotMatch(deviceCache, /window\.location\.reload\(\)/);
  assert.doesNotMatch(app, /stageLoadingPersonalization\([\s\S]{0,160}offerDeviceCacheChoice\(/);
  // The prompt must wait for the loading screen to fully settle (so it never
  // overlaps the personalized "Welcome" moment) before it can appear, and it
  // must be told which role is signed in so the wording matches. (Other idle work,
  // such as warming the sound engine, may sit between the two lines.)
  assert.match(app, /await routeAuthenticatedParent\([\s\S]{0,200}waitForLoadingScreenSettled\(loadingScreen\)[\s\S]{0,240}offerDeviceCacheChoice\(profile\.role\)/);
  assert.match(app, /await routeAuthenticatedTeacher\([\s\S]{0,300}waitForLoadingScreenSettled\(loadingScreen\)[\s\S]{0,120}offerDeviceCacheChoice\(profile\.role\)/);
});

test('authorization rules deny missing profiles and archived-year mutations', () => {
  const rules = read('firestore.rules');
  assert.match(rules, /function hasActiveProfile\(\)/);
  assert.match(rules, /currentProfile\(\)\.status == 'active'/);
  assert.match(rules, /data\.status in \['archived', 'closed'\]/);
  assert.match(rules, /allow read: if hasActiveProfile\(\).*request\.auth\.uid == userId/);
  assert.match(rules, /\(isTeacher\(\) && \(/);
});

test('billing and generation requests require verified identities and idempotency', () => {
  // Billing runs as Cloud Functions: callables carry the verified Firebase identity, the
  // webhook checks Stripe's signature and records each event once.
  const billing = read('functions/billing/billing.js');
  const stripeCore = read('functions/billing/stripeCore.cjs');
  const api = read('api.js');
  assert.match(billing, /requireAuthedCaller\(request\)/);
  assert.match(billing, /verifyStripeSignature\(req\.rawBody/);
  assert.match(stripeCore, /crypto\.timingSafeEqual/);
  assert.match(billing, /billing_webhook_events/);
  assert.match(billing, /idempotencyKey/);
  assert.match(api, /Authorization: `Bearer \$\{token\}`/);
  assert.match(api, /X-GCQ-Request-ID/);
  assert.match(api, /getIdToken\(forceRefresh\)/);
  assert.match(api, /error\?\.errorSource !== 'firebase-token'/);
  assert.match(api, /Your login expired\. Sign in again before using AI generation\./);
  assert.match(api, /error\?\.errorSource === 'app-check'/);
  assert.match(api, /normalizedError\?\.retryable === false/);
  const functionsSource = read('functions/index.js');
  assert.match(functionsSource, /secretaryRoleDoc\(\)/);
  assert.match(functionsSource, /roleSnap\.data\(\)\?\.uid !== caller\.uid/);
  assert.doesNotMatch(functionsSource, /profile\.schoolAdmin\s*===\s*true/);
});

test('live sources contain no obsolete school-year fallback', () => {
  const targets = ['constants.js', 'functions/index.js', 'utils/schoolYear.js', 'scripts/backfill-school-year-data.cjs'];
  for (const file of targets) {
    const source = read(file);
    assert.doesNotMatch(source, /2025-2026|2026-2027|2027-2028|2025-11-01|2026-06-30/, file);
  }
});

test('a confirmed year close seeds the following planned year without overwriting it', () => {
  const functions = read('functions/index.js');
  assert.match(functions, /function getFollowingSchoolYearKey\(yearKey\)/);
  assert.match(functions, /Number\(match\[2\]\) !== Number\(match\[1\]\) \+ 1/);
  assert.match(functions, /async function ensurePlannedSchoolYearRecord\(yearKey\)[\s\S]*if \(yearSnap\.exists\) return \{ created: false \};/);
  assert.match(functions, /await yearRef\.create\(\{[\s\S]*status: 'planned'/);
  assert.match(functions, /const followingYearKey = getFollowingSchoolYearKey\(nextYearKey\);/);
  assert.match(functions, /await ensurePlannedSchoolYearRecord\(followingYearKey\);/);
  assert.match(functions, /activeYearKey: nextYearKey,[\s\S]*nextYearKey: followingYearKey/);
  // The year is only ever closed by hand: the nightly jobs are the Market, the former-student
  // tidy-up and the Stripe summer pause, never a year rollover.
  const scheduledJobs = [...functions.matchAll(/exports\.(\w+) = scheduled\(/g)].map((match) => match[1]).sort();
  assert.deepEqual(scheduledJobs, ['maintainShopStock', 'prepareShopStock', 'purgeLeftSchoolStudents', 'stripeSummerPause']);
  assert.equal((functions.match(/onSchedule\(/g) || []).length, 1);
});

test('auth screen gates login behind school activation without the old signup badge', () => {
  const authTemplate = read('templates/auth.js');
  const app = read('app.js');
  const authCss = read('styles/auth.css');
  assert.doesNotMatch(authTemplate, /teacher-signup-availability/);
  assert.match(authTemplate, /id="auth-availability-panel"/);
  assert.match(authTemplate, /id="auth-interactive"/);
  assert.match(authTemplate, /id="auth-availability-retry"/);
  // A device that has seen the school open shows the login form at once; others wait for the check.
  assert.match(app, /schoolAuthState = knownOpen \? 'active' : 'checking'/);
  // An unknown school code gets its own message instead of "awaiting activation".
  assert.match(app, /nextState = status\?\.state === 'active' \? 'active' : \(status\?\.state === 'unknown' \? 'unknown' : 'locked'\)/);
  assert.match(app, /getSecretaryBootstrapStatus\(\{ schoolId: getSchoolId\(\) \}\)/);
  assert.match(app, /nextState = knownOpen \? 'active' : 'error'/);
  assert.match(app, /Awaiting school activation/);
  assert.match(app, /Couldn't confirm school activation/);
  assert.match(authCss, /\.auth-availability-panel/);
  assert.match(authCss, /\.auth-card--gated/);
});
