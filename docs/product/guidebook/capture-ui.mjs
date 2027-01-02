import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');
const TARGET = path.join(__dirname, 'media', 'ui');
const OUT = fs.mkdtempSync(path.join(__dirname, '.capture-'));
const failures = [];
const PORTS = [4178, 4179, 4180];

fs.mkdirSync(TARGET, { recursive: true });

async function startVite() {
  let lastErr;
  for (const port of PORTS) {
    try {
      const vite = await createServer({
        configFile: path.join(ROOT, 'vite.config.mjs'),
        root: ROOT,
        base: '/',
        server: { hmr: false, port, strictPort: true, host: '127.0.0.1' }
      });
      await vite.listen();
      return { vite, port };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not start Vite for UI capture');
}

async function waitForCloudArt(page) {
  // Award clouds are inline SVG; only the portraits and guild emblems need to load.
  await page.evaluate(async () => {
    await Promise.all([...document.querySelectorAll('.aw-card img')].map((img) => (img.complete ? Promise.resolve() : new Promise((resolve) => {
      img.onload = img.onerror = resolve;
    }))));
  });
}

async function waitForBgImages(page, selector) {
  await page.evaluate(async (sel) => {
    const root = document.querySelector(sel);
    if (!root) return;
    const urls = new Set();
    const collect = (el) => {
      const bg = getComputedStyle(el).backgroundImage;
      for (const match of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        if (match[1] && match[1] !== 'none') urls.add(match[1]);
      }
    };
    collect(root);
    root.querySelectorAll('*').forEach(collect);
    await Promise.all([...urls].map((src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = img.onerror = resolve;
      img.src = src;
    })));
  }, selector);
}

async function shot(locator, file) {
  await locator.evaluate(async (root) => {
    await document.fonts.ready;
    root.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
    const visible = [...root.querySelectorAll('img')].filter(img => img.getClientRects().length && img.getAttribute("src"));
    await Promise.all(visible.map(img => img.decode().catch(() => {
      if (!img.naturalWidth) throw new Error('Broken image: ' + img.currentSrc.slice(0, 140));
    })));
  });
  console.log('Capturing', file);
  await locator.screenshot({
    path: path.join(OUT, file),
    animations: 'disabled',
    type: 'png'
  });
}

// The interactive app deliberately selects the scroll map on GPU-less hosts.
// Give only this local preview a software WebGL2 renderer when it needs one.
async function captureQuestWorld(browser, port, out) {
  const origin = `http://127.0.0.1:${port}`;
  const options = { viewport: { width: 1440, height: 980 }, deviceScaleFactor: 2, reducedMotion: 'reduce' };
  const supportsTravel = page => page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    const limit = gl?.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return limit >= 4096;
  });
  let software;
  let page = await browser.newPage(options);
  try {
    const supported = await supportsTravel(page);
    if (!supported) {
      console.log('Quest World: default WebGL2 suitable:', supported, 'using isolated SwiftShader');
      await page.close();
      software = await chromium.launch({
        channel: 'chrome',
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
      });
      page = await software.newPage(options);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin || ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'].includes(url.origin)) return route.continue();
        return route.abort();
      });
      if (!(await supportsTravel(page))) throw new Error('Quest World requires WebGL2 with 4096px textures');
    }
    page.on('pageerror', err => console.warn('Quest World preview:', err.message));
    page.on('console', msg => {
      if (/travelling map|travelMap/i.test(msg.text())) console.warn(msg.text());
    });
    await page.goto(`${origin}/previews/quest-travel-preview.html?race=0&light=morning&weather=partly&mine=books&month=5`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__travel, null, { timeout: 30000 });
    const map = page.locator('[data-travel]');
    if (!await map.count()) throw new Error('Quest World preview selected the scroll map');
    // The terrain is painted in a worker. On CPU renderers it can take
    // longer than the opening itself. Wait for the app's two distinct stages.
    const started = Date.now();
    const ready = async (stage, timeout) => {
      try {
        await page.waitForFunction(name => {
          const root = document.querySelector('[data-travel]');
          if (!root) throw new Error('Quest World renderer switched to the scroll map');
          return root.classList.contains(name);
        }, stage, { timeout, polling: 500 });
      } catch (error) {
        const state = await map.evaluate(el => [el.className, el.dataset.scroll, el.clientWidth, el.clientHeight, document.visibilityState]);
        throw new Error('Quest World waiting for ' + stage + ' at ' + state.join(' '), { cause: error });
      }
      console.log('Quest World:', stage, Date.now() - started, 'ms');
    };
    await ready('is-art-ready', 210000);
    await ready('is-underway', 30000);
    await page.waitForFunction(() => {
      const root = document.querySelector('[data-travel]');
      if (!root) throw new Error('Quest World renderer switched to the scroll map');
      const land = root.querySelector('.tv__land');
      return root.matches('.is-settled.is-underway') && land?.width > 300 && land.height > 150;
    }, null, { timeout: 30000 });
    await page.evaluate(async () => {
      const { setQuestHeaderMonth } = await import('/ui/tabs/questHeader.mjs');
      const { monthSprigSvg } = await import('/features/questArt/mapTitle.mjs');
      setQuestHeaderMonth(document.getElementById('quest-month-name'), 'May', monthSprigSvg('may'));
      await document.fonts.ready;
    });
    await page.mouse.move(0, 0);
    // Allow the seated heroes and full-resolution painting to finish fading in.
    await page.waitForTimeout(7000);
    const bytes = await map.screenshot({ path: path.join(out, 'quest-world.png'), type: 'png' });
    console.log('Quest World: captured fresh travelling map', bytes.length, 'bytes');
  } finally {
    if (software) await software.close();
    else await page.close();
  }
}

const { vite, port } = await startVite();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 980 },
    deviceScaleFactor: 2
  });
  // The Office example must never request the real school's staff list.
  await page.route('**/listSchoolTeachers', route => route.fulfill({
    json: { result: { teachers: [{ uid: 'guide-teacher', name: 'Ms Eleftheriou' }] } }
  }));
  await page.clock.setFixedTime(new Date(2026, 8, 28, 10, 15));
  await page.goto(`http://127.0.0.1:${port}/docs/product/guidebook/capture/stage.html`, {
    waitUntil: 'load',
    timeout: 90000
  });
  await page.waitForSelector('html.capture-ready');
  await page.waitForSelector('#main-app-title');
  if (await page.locator('vite-error-overlay').count()) {
    const detail = await page.locator('vite-error-overlay').innerText();
    throw new Error(`Vite error overlay on capture stage:\n${detail.slice(0, 800)}`);
  }
  await page.waitForFunction(() => {
    const title = document.getElementById('main-app-title');
    if (!title) return false;
    const family = getComputedStyle(title).fontFamily.toLowerCase();
    const display = getComputedStyle(document.getElementById('app-screen')).display;
    return family.includes('fredoka') && display.includes('flex');
  }, null, { timeout: 30000 });

  await shot(page.locator('#award-header-atmosphere'), 'header-day.png');

  await page.evaluate(() => window.__gcqCapture.fillHeader(true));
  await page.waitForTimeout(200);
  await shot(page.locator('#award-header-atmosphere'), 'header-night.png');

  await page.evaluate(() => window.__gcqCapture.fillHeader(false));
  await page.waitForTimeout(150);

  // The cloud dock sinks away when idle on a mouse PC; always shoot it awake.
  await page.evaluate(() => document.getElementById('bottom-nav-bar')?.classList.remove('cloud-dock--asleep'));
  await shot(page.locator('#bottom-nav-bar'), 'nav-dock.png');
  await waitForCloudArt(page);
  await shot(page.locator('#capture-cloud-frame'), 'award-cloud.png');

  await page.evaluate(() => {
    document.getElementById('app-screen')?.classList.add('hidden');
  });
  try {
    await page.evaluate(() => window.__gcqCapture.showHeroOfTheDay());
    await page.waitForSelector('#hero-celebration-modal.is-ready', { timeout: 20000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, 'hero-of-the-day.png') });
  } catch (err) {
    failures.push(err);
    console.warn('Hero of the Day capture skipped:', err.message);
  }

  await page.evaluate(() => {
    const hcdModal = document.getElementById('hero-celebration-modal');
    hcdModal?.classList.add('hidden');
    window.__gcqCapture.hideAttendanceChronicle();
    return window.__gcqCapture.showCeremony('intro');
  });
  try {
    await page.locator('#ceremony-screen.capture-ceremony').waitFor({ state: 'attached', timeout: 8000 });
    await page.waitForTimeout(200);
    await page.waitForSelector('.cer-stands.is-painted canvas', { state: 'attached' });
    await waitForBgImages(page, '#ceremony-screen');
    await shot(page.locator('#ceremony-screen'), 'ceremony-intro.png');
    const ceremonyShots = [
      ['team', 'ceremony-team-quest.png'],
      ['duel', 'ceremony-duel.png'],
      ['transition', 'ceremony-transition.png'],
      ['hero', 'ceremony-hero.png'],
      ['standings', 'ceremony-standings.png'],
      ['growth-intro', 'ceremony-growth-intro.png'],
      ['growth-garden', 'ceremony-growth-garden.png'],
      ['growth-bloom', 'ceremony-growth-bloom.png'],
      ['growth-finale', 'ceremony-growth-finale.png']
    ];
    for (const [mode, file] of ceremonyShots) {
      await page.evaluate((m) => window.__gcqCapture.showCeremony(m), mode);
      await page.waitForTimeout(200);
      await shot(page.locator('#ceremony-screen'), file);
    }
    await page.evaluate(() => window.__gcqCapture.hideCeremony());
    for (const mode of ['opening', 'prodigies', 'crowning', 'champion']) {
      await page.evaluate((m) => window.__gcqCapture.showGrandCeremony(m), mode);
      await page.evaluate(async () => {
        await Promise.all([...document.images].map((img) => (img.complete ? Promise.resolve() : new Promise((resolve) => {
          img.onload = img.onerror = resolve;
        }))));
      });
      await page.waitForTimeout(200);
      await shot(page.locator('#grand-guild-ceremony-screen'), `grand-ceremony-${mode}.png`);
    }
  } catch (err) {
    failures.push(err);
    console.warn('Ceremony capture skipped:', err.message);
  }

  await page.evaluate(() => {
    window.__gcqCapture.hideCeremony();
    window.__gcqCapture.hideGrandCeremony();
    window.__gcqCapture.showAttendanceChronicle();
  });
  try {
    const ac = page.locator('#attendance-chronicle-modal.capture-ac');
    await ac.waitFor({ state: 'visible', timeout: 8000 });
    await shot(ac, 'attendance-chronicle.png');
  } catch (err) {
    failures.push(err);
    console.warn('Attendance Chronicle capture skipped:', err.message);
  }

  await page.evaluate(() => {
    window.__gcqCapture.hideCeremony();
    window.__gcqCapture.hideAttendanceChronicle();
  });

  const REDESIGN_SHOTS = new Set([
    'skill-tree.png', 'hero-class.png', 'starfall.png', 'guild-sorting-quiz.png',
    'adventure-log.png', 'campfire-entry.png', 'bounty-poster.png', 'bounty-poster-timer.png',
    'adventurers-passport.png', 'avatar-forge.png', 'class-charter.png', 'class-emblem-case.png',
    'guild-banner.png', 'teacher-boon-modal.png', 'heros-boon-modal.png', 'office-home.png', 'office-registry.png', 'office-class-file.png', 'adventurers-guide.png'
  ]);

  async function captureExtra(label, run, locator, file) {
    try {
      if (await page.locator('vite-error-overlay').count()) {
        const detail = await page.locator('vite-error-overlay').innerText();
        throw new Error(`Vite error overlay during ${label}:\n${detail.slice(0, 800)}`);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(run);
      const el = page.locator(locator);
      await el.waitFor({ state: 'visible', timeout: 12000 });
      if (file === 'award-stars-tab.png' || file === 'award-cloud.png') {
        await waitForCloudArt(page);
      }
      if (REDESIGN_SHOTS.has(file)) await waitForBgImages(page, locator);
      await page.waitForTimeout(file === 'fortune-ledger.png' || file === 'award-stars-tab.png' || file === 'projector.png' || file === 'home-tab.png' || file === 'special-quest-projector.png' || file === 'special-quest-runner.png' || file === 'campfire-scene.png' || file === 'campfire-words.png' || file === 'ember-oaths.png' || file === 'campfire-entry.png' ? 400 : 220);
      await shot(el, file);
    } catch (err) {
      failures.push(err);
      console.warn(`${label} capture skipped:`, err.message);
    }
  }

  await captureExtra('Market legendaries', () => window.__gcqCapture.showShop('legendaries'), '#shop-tab.capture-shop', 'market-legendaries.png');
  await captureExtra('Market seasonal', () => window.__gcqCapture.showShop('seasonal'), '#shop-tab.capture-shop', 'market-seasonal.png');
  await captureExtra('Market eggs', () => window.__gcqCapture.showShop('eggs'), '#shop-tab.capture-shop', 'market-eggs.png');
  await captureExtra("Fortune's Wheel", () => window.__gcqCapture.showFortuneWheel(), '#fortunes-wheel-modal.capture-fw .fw-card', 'fortunes-wheel.png');
  await captureExtra('Skill Tree', () => window.__gcqCapture.showSkillTree(), '#skill-tree-modal.capture-skill #skill-tree-modal-panel', 'skill-tree.png');
  await captureExtra('Hall of Heroes', () => window.__gcqCapture.showHallOfHeroes(), '#history-modal.capture-hoh #history-modal-panel', 'hall-of-heroes.png');
  await captureExtra('Quiz of the Week', () => window.__gcqCapture.showQuiz(), '#capture-quiz-host.capture-quiz .quiz-week-btn-wrap', 'quiz-of-the-week.png');
  await captureExtra('Bulk trial', () => window.__gcqCapture.showBulkTrial('dictation'), '#bulk-trial-modal.capture-bulk #bulk-trial-shell', 'scroll-bulk.png');
  await captureExtra('Bulk trial test', () => window.__gcqCapture.showBulkTrial('test'), '#bulk-trial-modal.capture-bulk #bulk-trial-shell', 'scroll-bulk-test.png');
  await captureExtra('Starfall', () => window.__gcqCapture.showStarfall(), '#starfall-modal.capture-starfall #starfall-modal-content', 'starfall.png');
  await captureExtra('The Torn Map', () => window.__gcqCapture.showTrainingGame('map'), '#reward-ideas-tab.capture-training', 'training-map.png');
  await captureExtra('Story Weavers', () => window.__gcqCapture.showTrainingGame('story'), '#reward-ideas-tab.capture-training', 'training-story.png');
  await captureExtra('The Round Table', () => window.__gcqCapture.showTrainingGame('council'), '#reward-ideas-tab.capture-training', 'training-council.png');
  await captureExtra('The Vanishing Hoard', () => window.__gcqCapture.showTrainingGame('hoard'), '#reward-ideas-tab.capture-training', 'training-hoard.png');
  await captureExtra('Settings Student Tools', () => window.__gcqCapture.showSettings('manage'), '#options-tab.capture-settings', 'settings-tools.png');
  await captureExtra('Settings My Classes', () => window.__gcqCapture.showSettings('classes'), '#options-tab.capture-settings', 'settings-classes.png');
  await captureExtra('Settings Profile', () => window.__gcqCapture.showSettings('profile'), '#options-tab.capture-settings', 'settings-profile.png');
  await captureExtra('Settings Planning', () => window.__gcqCapture.showSettings('planning'), '#options-tab.capture-settings', 'settings-planning.png');
  await captureExtra('Settings Grading', () => window.__gcqCapture.showSettings('assessments'), '#options-tab.capture-settings', 'settings-grading.png');
  await captureExtra('Settings Family Access', () => window.__gcqCapture.showSettings('access'), '#options-tab.capture-settings', 'settings-family.png');
  await captureExtra('Settings Quiz', () => window.__gcqCapture.showSettings('quiz'), '#options-tab.capture-settings', 'settings-quiz.png');
  await captureExtra('Manage Students', () => window.__gcqCapture.showRoster(), '#manage-students-tab.capture-roster', 'settings-roster.png');
  await captureExtra("Hero's Chronicle", () => window.__gcqCapture.showChronicle(), '#hero-chronicle-modal.capture-chronicle > div', 'settings-chronicle.png');
  await captureExtra('Guild Sorting Quiz', () => window.__gcqCapture.showSortingQuiz(), '#sorting-quiz-modal.capture-sort', 'guild-sorting-quiz.png');
  await captureExtra('Guild Hall', () => window.__gcqCapture.showGuildHall(), '#guilds-tab.capture-guilds', 'guild-hall.png');
  await captureExtra('Quest Calendar month', () => window.__gcqCapture.showCalendar(), '#calendar-tab.capture-calendar', 'calendar-month.png');
  await captureExtra('Day Planner schedule', () => window.__gcqCapture.showDayPlanner('schedule'), '#day-planner-modal.capture-planner > div', 'calendar-planner.png');
  await captureExtra('Day Planner event', () => window.__gcqCapture.showDayPlanner('event'), '#day-planner-modal.capture-planner > div', 'calendar-planner-event.png');
  await captureExtra('Day Planner special quest', () => window.__gcqCapture.showDayPlanner('event', 'vault'), '#day-planner-modal.capture-planner > div', 'calendar-planner-special.png');
  await captureExtra('Special Quest runner', () => window.__gcqCapture.showSpecialQuestRunner(), '#special-quest-runner-modal.capture-sq .special-quest-runner', 'special-quest-runner.png');
  await captureExtra('Special Quest projector', () => window.__gcqCapture.showSpecialQuestProjector(), '#capture-sq-projector.capture-sq-proj', 'special-quest-projector.png');
  await captureExtra('Quiz play intro', () => window.__gcqCapture.showQuizPlay('intro'), '#quiz-of-week-modal.capture-quiz-play #quiz-modal-inner', 'quiz-play-intro.png');
  await captureExtra('Quiz play question', () => window.__gcqCapture.showQuizPlay('question'), '#quiz-of-week-modal.capture-quiz-play #quiz-modal-inner', 'quiz-play-question.png');
  await captureExtra('Quiz play results', () => window.__gcqCapture.showQuizPlay('results'), '#quiz-of-week-modal.capture-quiz-play #quiz-modal-inner', 'quiz-play-results.png');
  await captureExtra('Award Stars tab', () => window.__gcqCapture.showAwardStarsTab(), '#award-stars-tab.capture-award', 'award-stars-tab.png');
  await captureExtra("Hero's Challenge", () => window.__gcqCapture.showHerosChallenge(), '#student-leaderboard-tab.capture-hc', 'heros-challenge.png');
  await captureExtra('Team Quest', () => window.__gcqCapture.showTeamQuest(), '#class-leaderboard-tab.capture-tq', 'team-quest.png');
  await captureExtra('Fortune Ledger', () => window.__gcqCapture.showFortuneLedger(), '#fortunes-wheel-section', 'fortune-ledger.png');
  await captureExtra('Trophy Room', () => window.__gcqCapture.showTrophyRoom(), '#trophy-room-modal.capture-trophy > div', 'trophy-room.png');
  await captureExtra('Hall of Prodigies', () => window.__gcqCapture.showHallOfProdigies(), '#prodigy-modal.capture-prodigy .pgy', 'hall-of-prodigies.png');
  await captureExtra('Crown Race explainer', () => window.__gcqCapture.showGuildPowerExplainer(), '#guild-power-explainer-overlay.capture-gpex .guild-power-explainer-card', 'guild-power.png');
  await captureExtra('Home tab', () => window.__gcqCapture.showHomeTab(), '#about-tab.capture-home', 'home-tab.png');
  await captureExtra('Projector wallpaper', () => window.__gcqCapture.showProjector(), '#dynamic-wallpaper-screen.capture-wall', 'projector.png');
  await captureExtra('Certificate forge', () => window.__gcqCapture.showCertificateForge(), '#certificate-modal.capture-cert-forge > div', 'certificate-forge.png');
  await captureExtra('Certificate print', () => window.__gcqCapture.showCertificatePrint(), '#certificate-template.capture-cert', 'certificate.png');
  await captureExtra('Hero class assignment', () => window.__gcqCapture.showHeroClass(), '#hero-class-select-modal.capture-hero-class #hcp-panel', 'hero-class.png');
  await captureExtra('Ember Oaths board', () => window.__gcqCapture.showOathBoard(), '#ember-oaths-modal.capture-eo .eo-shell', 'ember-oaths.png');
  await captureExtra('Campfire word embers', () => window.__gcqCapture.showCampfireScene('words'), '#hero-campfire-scene.capture-cf', 'campfire-words.png');
  await captureExtra('Campfire oath circle', () => window.__gcqCapture.showCampfireScene('circle'), '#hero-campfire-scene.capture-cf', 'campfire-scene.png');

  await captureExtra('Adventure Log', () => window.__gcqCapture.showAdventureLog(), '#adventure-log-tab.capture-log', 'adventure-log.png');
  await captureExtra('Adventure Log campfire', () => window.__gcqCapture.showAdventureLog('gather'), '#adventure-log-tab.capture-log', 'campfire-entry.png');
  await captureExtra('Post a Bounty: Star Hunt', () => window.__gcqCapture.showBountyPoster('standard'), '#create-bounty-modal.capture-bp', 'bounty-poster.png');
  await captureExtra('Post a Bounty: Race the Clock', () => window.__gcqCapture.showBountyPoster('timer'), '#create-bounty-modal.capture-bp', 'bounty-poster-timer.png');
  await captureExtra("Adventurer's Passport", () => window.__gcqCapture.showPassport(), '#edit-student-modal.capture-sp', 'adventurers-passport.png');
  await captureExtra('Avatar Forge', () => window.__gcqCapture.showAvatarForge(), '#avatar-maker-modal.capture-af', 'avatar-forge.png');
  await captureExtra('Class charter', () => window.__gcqCapture.showClassCharter(), '#create-class-modal.capture-cc', 'class-charter.png');
  await captureExtra('Class emblem case', () => window.__gcqCapture.showEmblemCase(), '#logo-picker-modal.capture-lp', 'class-emblem-case.png');
  await captureExtra('Guild banner', () => window.__gcqCapture.showGuildBanner(), '#guild-lore-overlay.capture-lore', 'guild-banner.png');
  await captureExtra('Teacher Boon', () => window.__gcqCapture.showTeacherBoon(), '#teacher-boon-modal.capture-tb', 'teacher-boon-modal.png');
  await captureExtra("Hero's Boon", () => window.__gcqCapture.showHeroBoon(), '#bestow-boon-modal.capture-hb', 'heros-boon-modal.png');
  await captureExtra('Office front desk', () => window.__gcqCapture.showOffice('home'), '#secretary-screen.capture-office', 'office-home.png');
  await captureExtra('Office Students & Classes', () => window.__gcqCapture.showOffice('registry'), '#secretary-screen.capture-office', 'office-registry.png');
  await captureExtra('Office class file', () => window.__gcqCapture.showOfficeClassFile(), '#class-desk-wizard.capture-desk .class-desk-panel', 'office-class-file.png');
  await captureExtra("Adventurer's Guide", () => window.__gcqCapture.showAdventurersGuide(), '#app-info-modal.capture-ag .ag-book', 'adventurers-guide.png');
  // Quest Remote last: its capture layer sits above everything until the shoot ends.
  await captureExtra('Quest Remote binding circle', () => window.__gcqCapture.showProjectorRemote('bind'), '#capture-quest-remote .qr-bind', 'quest-remote-bind.png');
  await captureExtra('Quest Remote Showdown', () => window.__gcqCapture.showProjectorRemote('showdown'), '#capture-quest-remote .qr-sd', 'quest-remote-showdown.png');
  await captureExtra('Quest Remote timer', () => window.__gcqCapture.showProjectorRemote('timer'), '#capture-quest-remote .capture-qr-timer-stage', 'quest-remote-timer.png');
  await captureExtra('Wand: stars', () => window.__gcqCapture.showWand('stars'), '#capture-quest-remote .qw', 'wand-stars.png');
  await captureExtra('Wand: several', () => window.__gcqCapture.showWand('several'), '#capture-quest-remote .qw', 'wand-several.png');
  await captureExtra('Wand: award', () => window.__gcqCapture.showWand('award'), '#capture-quest-remote .qw', 'wand-award.png');
  await captureExtra('Quest Remote star ribbon', () => window.__gcqCapture.showProjectorRemote('ribbon'), '#capture-quest-remote .capture-qr-ribbon-stage', 'quest-remote-ribbon.png');
  await captureExtra('Wand: stage', () => window.__gcqCapture.showWand('stage'), '#capture-quest-remote .qw', 'wand-stage.png');
  await captureExtra('Wand: Training Grounds controls', () => window.__gcqCapture.showWand('controls'), '#capture-quest-remote .qw', 'wand-controls.png');
  await captureExtra('Wand: magic', () => window.__gcqCapture.showWand('magic'), '#capture-quest-remote .qw', 'wand-magic.png');
  await captureExtra('Wand: show', () => window.__gcqCapture.showWand('show'), '#capture-quest-remote .qw', 'wand-show.png');
  await captureExtra('Wand: lesson', () => window.__gcqCapture.showWand('lesson'), '#capture-quest-remote .qw', 'wand-lesson.png');
  await captureExtra('Wand: team forge', () => window.__gcqCapture.showWand('forge'), '#capture-quest-remote .qw', 'wand-forge.png');
  await page.evaluate(() => window.__gcqCapture.hideRemote());

  // The living Team Quest map, from its own preview page (fake league, morning, partly cloudy).
  try {
    const mapPage = await browser.newPage({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 2 });
    // Living Heroes: the Maker as teachers see it, with an invented child.
    await mapPage.goto(`http://127.0.0.1:${port}/previews/living-heroes-preview.html?view=forge&hero=princess`, { waitUntil: 'load', timeout: 90000 });
    await mapPage.waitForSelector('living-hero');
    await mapPage.waitForTimeout(5000);
    await mapPage.screenshot({ path: path.join(OUT, 'living-heroes.png'), type: 'png' });
    await mapPage.close();
    await captureQuestWorld(browser, port, OUT);
  } catch (err) {
    failures.push(err);
    console.warn('Quest World capture skipped:', err.message);
  }


  if (failures.length) throw new AggregateError(failures, 'Incomplete capture. Kept previous images. Review ' + OUT);
  fs.cpSync(OUT, TARGET, { recursive: true });
  fs.rmSync(OUT, { recursive: true });
  console.log('Captured UI chrome into', TARGET);
} finally {
  await browser.close();
  await vite.close();
}
