import { quizLaunchButtonHtml } from '../../../../ui/modals/quizStageMarkup.js';
/** Live Home tab, Projector wallpaper, certificates, and Hero Path assignment. */

import { homeTabHTML } from '../../../../templates/app/tabs/home.js';
import { wallpaperHTML } from '../../../../templates/app/screens/wallpaper.js';
import { reportsModalsHTML } from '../../../../templates/modals/reports.js';
import { studentModalsHTML } from '../../../../templates/modals/student.js';
import { heroClassModalsHTML } from '../../../../templates/modals/heroClass.js';
import { HERO_CLASSES } from '../../../../features/heroClasses.js';
import { HERO_SKILL_TREE } from '../../../../features/heroSkillTree.js';
import { GUILDS, getGuildEmblemUrl } from '../../../../features/guilds.js';
import { buildCertificateModel, certificateScene, certificateStyleVars, honourPicture, renderCertificateInner, CERTIFICATE_WIDTH } from '../../../../features/certificateCore.mjs';
import { honourIconHtml } from '../../../../ui/honourIcons.mjs';
import { familiarArtSvg } from '../../../../features/familiars.js';
import { hideAppScreen, hideExtras, captureWeatherCardHtml } from './fill-extras.js';
import { getDayRingEmblemHtml } from '../../../../features/homeSundial.js';
import { buildVillageHeroesHtml, buildClassVirtueHtml } from '../../../../features/homePartyCard.mjs';
import { buildRoadPlaqueHtml } from '../../../../features/homeQuestRoadCard.mjs';
import { homePageHtml } from '../../../../features/homePage.js';
import { noteHtml, nameRibbonHtml } from '../../../../features/homeNotes.mjs';
import { villagePicture, villageLandHtml, villageEarthHtml } from '../../../../features/homeVillage.mjs';
import { villageSrc } from '../../../../features/homeVillageArt.js';
import { nextStepHtml, toolEdgesHtml, awardStarsTool, soonCardHtml, storyCardHtml } from '../../../../features/homeVillageView.mjs';
import { getHomeClassActions } from '../../../../features/homeGlobalTools.mjs';
import { describeArc, getLessonDialArc } from '../../../../ui/wallpaperDeck.mjs';
import { buildSkyCardElement } from '../../../../ui/wallpaperScenes.js';
import { HOURGLASS } from '../../../../ui/wallpaperScene.mjs';
import { getWouldYouRatherCard } from '../../../../ui/wallpaperSkyCards.js';
import { hydrateAtlasCard } from '../../../../ui/wallpaperAtlasCards.js';

function startShow() {
  hideExtras();
  hideAppScreen();
}

function emblemUrl(guildId) {
  return String(getGuildEmblemUrl(guildId) || '').replace(/^\.\//, '/');
}

export function surfacesShellHtml() {
  return `${homeTabHTML}${wallpaperHTML}${reportsModalsHTML}${studentModalsHTML}${heroClassModalsHTML}`;
}

export function hideSurfaces() {
  hideHomeTab();
  hideProjector();
  hideCertificateForge();
  hideCertificatePrint();
  hideHeroClass();
}

function partyFace(emoji, bg) {
  return 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + bg + '"/><text x="32" y="44" font-size="32" text-anchor="middle">' + emoji + '</text></svg>'
  );
}

/** A small sample class for the village green. */
function sampleHeroes() {
  return [
    ['Alex', '🦊', '#fde68a', 6], ['Maria', '🐼', '#bfdbfe', 9], ['Nikos', '🦁', '#fecdd3', 4], ['Eleni', '🐯', '#fed7aa', 7, true],
    ['Robin', '🐸', '#bbf7d0', 3], ['Sofia', '🦉', '#ddd6fe', 5], ['Yannis', '', '', 2], ['Zoe', '🐨', '#e0f2fe', 8]
  ].map(([name, emoji, bg, monthlyStars, pendingSkillChoice], i) => ({
    id: `guide-${i}`, name, avatar: emoji ? partyFace(emoji, bg) : '', monthlyStars, pendingSkillChoice: !!pendingSkillChoice
  }));
}

/** The real day/night ring, frozen at 09:40 on a mid-September day so captures stay stable. */
function greetingRingHtml() {
  const at = (h, m) => new Date(2026, 8, 15, h, m).getTime();
  return getDayRingEmblemHtml('📚', { now: at(9, 40), sunrise: at(7, 5), sunset: at(19, 25), intro: false });
}

/** The real Home of a class (features/homePage.js) with made-up children. */
function homeDashboardHtml() {
  const tools = [awardStarsTool('capture'), ...getHomeClassActions({ classId: 'capture', heroCount: 8, absentToday: 1 })];
  const edges = toolEdgesHtml(tools, { left: ['roll-call', 'award-stars', 'team-maker', 'fair-picker'], right: ['bounty', 'hero-duels', 'roster'] });
  return homePageHtml({
    kind: 'class', part: 'morning', ringHtml: greetingRingHtml(),
    greeting: { key: 'guide', hello: 'Good Morning', name: 'Junior B', line: 'A fresh page. What will you write on it?', icon: 'fa-sun' },
    landHtml: villageLandHtml(villageSrc('wide', 'september-day'), 'september-day'),
    earthHtml: villageEarthHtml(villageSrc('foot', 'september-day'), 'september-day', villageSrc('glade', 'september-day'), 4),
    ribbonHtml: nameRibbonHtml('Your School', 'Ms Elena'),
    weatherHtml: captureWeatherCardHtml(),
    notesHtml: noteHtml({ tone: 'rose', emoji: '🎂', title: 'Happy birthday, Maria!', line: 'Today', today: true })
      + noteHtml({ tone: 'gold', icon: 'fa-trophy', title: 'September Ceremony', line: 'Everything is ready. Begin!', extraClass: 'hv-note--ceremony', tagName: 'button' }),
    words: buildRoadPlaqueHtml({ stars: 86, goal: 138, logo: '📚' }) + '<div class="hv-do">' + nextStepHtml({ kind: 'stars', lead: 'The lesson is on, 30 minutes left', button: 'Award stars', act: 'stars' }) + '<div class="hv-quiz">' + quizLaunchButtonHtml({ questionCount: 8 }) + '</div></div>',
    stage: buildVillageHeroesHtml({ students: sampleHeroes(), absentIds: ['guide-6'] }),
    ...edges,
    cards: `${soonCardHtml([{ icon: '🎂', title: "Maria's birthday", when: 'today', inDays: 0 }, { icon: '📜', title: 'Unit 1 test', when: 'in 3 days', inDays: 3 }])}
      ${buildClassVirtueHtml({ teamwork: 34, creativity: 18, respect: 12, focus: 9 })}
      ${storyCardHtml({ cls: { name: 'Junior B', logo: '📚' }, log: { id: 'guide' }, date: new Date(2026, 8, 14) }, 'Alex led the teamwork circle today.')}`
  });
}

export function showHomeTab() {
  startShow();
  const tab = document.getElementById('about-tab');
  const dash = document.getElementById('home-dashboard-container');
  if (!tab || !dash) return;
  tab.classList.remove('hidden');
  tab.classList.add('capture-home');
  dash.innerHTML = homeDashboardHtml();
}

export function hideHomeTab() {
  const tab = document.getElementById('about-tab');
  tab?.classList.add('hidden');
  tab?.classList.remove('capture-home');
}

/** A Sky Card exactly as the Director builds it (ui/wallpaperDeck.mjs frame + a real card body). */
function wallpaperSkyCard(family, card, pos, lifeLeft = 0.6) {
  const el = buildSkyCardElement({ id: `guide_${family}`, family, ...card, sigil: card.sigil, html: card.html });
  el.classList.add('is-placed', 'is-settled');
  el.style.cssText = `top:${pos.top};left:${pos.left};opacity:1;--card-rotate:${pos.rotate || '0deg'};--life-left:${lifeLeft};`;
  return el.outerHTML;
}

function fillAnalogueClock() {
  const ticks = document.getElementById('clock-minor-ticks');
  if (ticks && ticks.children.length === 0) {
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) continue;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const angle = i * 6;
      const rad = (angle - 90) * (Math.PI / 180);
      const outerR = 85;
      const innerR = 79;
      line.setAttribute('x1', String(100 + outerR * Math.cos(rad)));
      line.setAttribute('y1', String(100 + outerR * Math.sin(rad)));
      line.setAttribute('x2', String(100 + innerR * Math.cos(rad)));
      line.setAttribute('y2', String(100 + innerR * Math.sin(rad)));
      ticks.appendChild(line);
    }
  }
  const hour = document.getElementById('wall-clock-hour');
  const minute = document.getElementById('wall-clock-minute');
  const second = document.getElementById('wall-clock-second');
  if (hour) hour.style.transform = 'rotate(277.5deg)';
  if (minute) minute.style.transform = 'rotate(90deg)';
  if (second) second.style.transform = 'rotate(0deg)';
}

export async function showProjector() {
  startShow();
  const wall = document.getElementById('dynamic-wallpaper-screen');
  if (!wall) return;
  wall.classList.remove('hidden', 'wallpaper-exit');
  wall.classList.add('capture-wall');
  wall.classList.remove('wallpaper-enter');
  const { syncVillage } = await import('../../../../features/homeScene.js');
  await syncVillage();

  const timeEl = document.getElementById('wall-time');
  const dateEl = document.getElementById('wall-date');
  const className = document.getElementById('wall-class-name');
  const classLevel = document.getElementById('wall-class-level');
  const quote = document.getElementById('wall-quote-text');
  const quoteBox = document.getElementById('wall-quote-container');
  if (timeEl) timeEl.textContent = '09:15';
  if (dateEl) dateEl.textContent = 'Monday 28 September';
  if (className) className.innerHTML = '<span class="sky-hub__logo" aria-hidden="true">📚</span><span class="sky-hub__name">Junior B</span>';
  if (classLevel) classLevel.textContent = 'Quest League · Junior B';
  if (quote) quote.textContent = 'Courage is a star you can share.';
  quoteBox?.classList.remove('opacity-0');
  quoteBox?.classList.add('opacity-100');

  fillAnalogueClock();

  let timerOverlay = document.getElementById('wall-timer-overlay');
  if (!timerOverlay) {
    timerOverlay = document.createElement('div');
    timerOverlay.id = 'wall-timer-overlay';
    timerOverlay.className = 'absolute top-4 left-4 z-50 pointer-events-none';
    wall.appendChild(timerOverlay);
  }
  timerOverlay.innerHTML = `
        <div class="wall-timer-pill wall-timer-pill--warning" data-wall-timer-card>
            <span class="wall-timer-pill__icon">${HOURGLASS}</span>
            <span class="wall-timer-pill__title">Star sprint</span>
            <span class="wall-timer-pill__sep"></span>
            <span class="wall-timer-pill__clock">4:12</span>
        </div>`;

  // Day arc (sun a little past the morning), lesson ring (09:00–10:00 at 09:15).
  const marker = document.getElementById('wall-day-marker');
  const dayDone = document.getElementById('wall-day-done');
  marker?.setAttribute('transform', 'translate(78.3 23.8)');
  dayDone?.setAttribute('d', 'M 20 58 A 130 46 0 0 1 78.3 23.8');
  const rise = document.getElementById('wall-sunrise');
  const set = document.getElementById('wall-sunset');
  if (rise) rise.textContent = '07:05';
  if (set) set.textContent = '19:52';
  const arc = getLessonDialArc('09:00', '10:00', new Date(2026, 7, 30, 9, 15));
  document.getElementById('wall-lesson-track')?.setAttribute('d', describeArc(100, 100, 93, arc.startDeg, arc.sweepDeg));
  document.getElementById('wall-lesson-done')?.setAttribute('d', describeArc(100, 100, 93, arc.startDeg, arc.elapsedDeg));
  const caption = document.getElementById('wall-lesson-caption');
  if (caption) {
    caption.textContent = `Lesson ends in ${arc.minutesLeft} min`;
    caption.classList.add('is-visible');
  }
  wall.classList.add('wall-awake');

  const area = document.getElementById('wall-floating-area');
  if (area) {
    const stars = hydrateAtlasCard('sky_constellation', null, 'Junior B');
    const talk = getWouldYouRatherCard('Junior B');
    area.innerHTML = [
      wallpaperSkyCard('sky', stars, { top: '14%', left: '3%', rotate: '-1deg' }, 0.7),
      wallpaperSkyCard('heart', talk, { top: '30%', left: '68%', rotate: '1deg' }, 0.35)
    ].join('');
  }
}

export function hideProjector() {
  const wall = document.getElementById('dynamic-wallpaper-screen');
  wall?.classList.add('hidden');
  wall?.classList.remove('capture-wall', 'wallpaper-enter');
}

export function showCertificateForge() {
  startShow();
  const modal = document.getElementById('certificate-modal');
  const content = document.getElementById('certificate-modal-content');
  if (!modal || !content) return;
  modal.classList.remove('hidden');
  modal.classList.add('capture-cert-forge');
  const model = sampleCertificateModel();
  paintCertificateTemplate(model, '');
  const student = document.getElementById('certificate-modal-student');
  if (student) student.textContent = `${model.name} · ${model.className}`;
  modal.querySelectorAll('[data-hw-icon]').forEach((el) => { el.innerHTML = honourIconHtml(el.dataset.hwIcon); });
  const scene = document.getElementById('certificate-scene');
  if (scene) { scene.src = certificateAssets(model).scene; scene.classList.add('is-in'); }
  content.innerHTML = `
        <div class="cert-desk"><div id="cert-preview" class="cert-preview"></div></div>
        <aside class="cert-scribe">
            <section class="cert-card">
                <p class="cert-card__label">${honourIconHtml('🏅')}Honours on the page</p>
                <ul class="cert-honours-list">${model.allHonours.map((h) => `<li><span class="cert-h-icon">${honourPicture(h, certificateAssets(model))}</span><span class="cert-h-text"><span class="cert-h-value">${h.value}</span><span class="cert-h-label">${h.label}</span></span></li>`).join('')}</ul>
                <p class="cert-honours-note">Counted from ${model.periodLabel} only.</p>
            </section>
            <section class="cert-card cert-inscription">
                <p class="cert-card__label">${honourIconHtml('✒️')}Words of praise</p>
                <p class="cert-inscription__intro">The Oracle can write a short text from Alex's month, in words that suit Junior B. Or write your own. You can change every word before you save.</p>
                <div class="cert-inscription__actions"><button type="button" id="generate-cert-btn" class="hw-btn hw-btn--violet">${honourIconHtml('🔮')}Ask the Oracle</button>
                <button type="button" class="hw-btn hw-btn--ivory">${honourIconHtml('✒️')}Write my own</button></div>
            </section>
        </aside>`;
  const preview = document.getElementById('cert-preview');
  const clone = document.getElementById('certificate-template').cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  preview.appendChild(clone);
  requestAnimationFrame(() => { clone.style.transform = `scale(${preview.clientWidth / CERTIFICATE_WIDTH})`; });
}

function sampleCertificateModel() {
  return buildCertificateModel({
    scope: 'monthly',
    now: new Date(2026, 8, 30),
    student: { id: 'alex', name: 'Alex', heroClass: 'Guardian', guildId: 'dragon_flame' },
    studentClass: { name: 'Junior B', logo: '📚', questLevel: 'Junior B' },
    ageCategory: 'junior',
    scoreData: { monthlyStars: 18, totalStars: 96, heroLevel: 2, heroSkills: ['guardian_1a', 'guardian_2b'], lastMonthlyResetDate: '2026-09-01',
      familiar: { typeId: 'emberfang', name: 'Cinder', state: 'alive', level: 2 } },
    awardLogs: [{ studentId: 'alex', reason: 'teamwork', stars: 3, date: '12-09-2026' }, { studentId: 'alex', reason: 'respect', stars: 2, date: '18-09-2026' }],
    writtenScores: [{ studentId: 'alex', date: '15-09-2026', scoreNumeric: 18, maxScore: 20 }],
    oaths: [{ studentId: 'alex', status: 'kept', text: 'I will help a classmate every week', keptAt: '2026-09-20' }],
    guild: GUILDS.dragon_flame,
    heroDef: HERO_CLASSES.Guardian,
    heroTree: HERO_SKILL_TREE.Guardian,
    familiarTypes: { emberfang: { name: 'Emberfang', levelNames: ['Hatchling', 'Flame Drake', 'Inferno Dragon'] } },
    teacherName: 'Ms. Elena',
    schoolName: 'Your School',
  });
}

function certificateAssets(model) {
  const scene = certificateScene(model);
  return {
    guildEmblem: emblemUrl('dragon_flame'),
    scene: villageSrc('realm', villagePicture(scene.month, scene.light)),
    familiarSvg: familiarArtSvg({ typeId: 'emberfang', name: 'Cinder', state: 'alive', level: 2 }, 'alex'),
  };
}

function paintCertificateTemplate(model, citation) {
  const tpl = document.getElementById('certificate-template');
  if (!tpl) return null;
  tpl.className = `gcq-cert gcq-cert--${model.band}`;
  tpl.setAttribute('style', certificateStyleVars(model));
  tpl.innerHTML = renderCertificateInner(model, {
    citation,
    assets: certificateAssets(model),
  });
  return tpl;
}

export function hideCertificateForge() {
  const modal = document.getElementById('certificate-modal');
  modal?.classList.add('hidden');
  modal?.classList.remove('capture-cert-forge');
}

export function showCertificatePrint() {
  startShow();
  const model = sampleCertificateModel();
  const tpl = paintCertificateTemplate(model, 'This month you led Dragon Flame like a true Warden: 18 stars, a kept Ember Oath, and a class that moved farther down the map together.');
  if (!tpl) return;
  tpl.parentElement?.classList.add('capture-cert-wrap');
  tpl.classList.add('capture-cert');
}

export function hideCertificatePrint() {
  const tpl = document.getElementById('certificate-template');
  tpl?.classList.remove('capture-cert');
  tpl?.parentElement?.classList.remove('capture-cert-wrap');
}

export async function showHeroClass() {
  startShow();
  const modal = document.getElementById('hero-class-select-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('capture-hero-class');
  // The live ceremony's own painter, so the guidebook shows the real window.
  const { paintHeroClassDeck } = await import('../../../../ui/modals/heroClass.js');
  paintHeroClassDeck('Guardian', { name: 'Alex' });
}

export function hideHeroClass() {
  const modal = document.getElementById('hero-class-select-modal');
  modal?.classList.add('hidden');
  modal?.classList.remove('capture-hero-class');
}
