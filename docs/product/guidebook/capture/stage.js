import '../../../../styles/home_village.css';
import '../../../../styles/home_sundial.css';
import '../../../../styles/home_cards.css';
import '../../../../styles/wallpaper_tower.css';
import '../../../../styles/wallpaper_cards.css';
import '../../../../styles/wallpaper_deck.css';
import '../../../../styles/wallpaper_card_art.css';
import '../../../../styles/wallpaper_quest_cards.css';
import '../../../../styles/hero_seals.css';
import '../../../../styles/fortunes_wheel_stage.css';
import '../../../../styles/ceremony_arena.css';
import '../../../../styles/ceremony_garden.css';
import '../../../../styles/ceremony_months.css';
import '../../../../styles/ceremony_art.css';
import '../../../../styles/ceremony_cards.css';
// Feature sheets that load with their modules in the app (no longer in style.css).
import '../../../../styles/fortunes_wheel.css';
import '../../../../styles/plan_screen.css';
import '../../../../styles/hero_board.css';
import '../../../../styles/hero_ranks.css';
import '../../../../styles/league_archive.css';
import '../../../../styles/trial_history.css';
import '../../../../styles/move_student.css';
import '../../../../styles/hero_class_ceremony.css';
import '../../../../styles/prodigy_hall.css';
import '../../../../styles/honour_window.css';
import '../../../../styles/certificate.css';
import '../../../../styles/weekly_report.css';
import '../../../../styles/sorting_ceremony.css';
import '../../../../styles/hero_stats.css';
import '../../../../styles/starfall.css';
import '../../../../styles/office_wizards.css';
import '../../../../styles/secretary_office.css';
import '../../../../styles/secretary_office_pages.css';
import '../../../../styles/school_calendar_office.css';
import '../../../../styles/bounty_poster.css';
import '../../../../styles/family_portal.css';
import '../../../../styles/family_portal_pages.css';
import '../../../../styles/family_portal_progress.css';
import '../../../../styles/family_portal_windows.css';
import '../../../../styles/adventurers_guide.css';
import '../../../../styles/student_roster.css';
import '../../../../styles/legendary_relics.css';
import '../../../../styles/training_grounds.css';
// Moved out of style.css on 2026-11-21 (first-paint slimming): same order as they were there.
import '../../../../styles/hero_logs.css';
import '../../../../styles/guild_hall.css';
import '../../../../styles/guild_spotlight.css';
import '../../../../styles/fortune_ledger.css';
import '../../../../styles/story.css';
import '../../../../styles/scholar_study.css';
import '../../../../styles/student_analytics.css';
import '../../../../styles/bulk_trial.css';
import '../../../../styles/mystic_market.css';
import '../../../../styles/market_wares.css';
import '../../../../styles/market_charms.css';
import '../../../../styles/market_till.css';
import '../../../../styles/special_quests.css';
import '../../../../styles/day_book.css';
import '../../../../styles/quiz_of_the_week.css';
import '../../../../styles/desk.css';
import '../../../../styles/chronicle.css';
import '../../../../styles/hero_oracle.css';
import '../../../../styles/student_profile.css';
import '../../../../styles/skill_tree.css';
import '../../../../styles/team_quest_cards.css';
import '../../../../styles/milestone_window.css';
import '../../../../styles/party_book.css';
import '../../../../styles/league_controls.css';
import '../../../../styles/quest_header.css';
import '../../../../styles/team_quest_phone.css';
import '../../../../styles/hall_of_heroes.css';
import '../../../../styles/attendance_register.css';
import '../../../../styles/quest_board.css';
import '../../../../styles/teacher_settings.css';
import '../../../../styles/quiz_setup.css';
import '../../../../styles/award_stars.css';
import '../../../../styles/boons.css';
import '../../../../styles/hero_boon.css';
import '../../../../styles/plan_window.css';
import { headerHTML, svgFiltersHTML } from '../../../../templates/app/header.js';
import { navHTML } from '../../../../templates/app/nav.js';
import { ceremonyHTML } from '../../../../templates/app/screens/ceremony.js';
import { grandGuildCeremonyHTML } from '../../../../templates/app/screens/grandGuildCeremony.js';
import '../../../../styles/ceremony_grand.css';
import { heroModalsHTML } from '../../../../templates/modals/hero.js';
import { attendanceModalsHTML } from '../../../../templates/modals/attendance.js';
import {
  hideAttendanceChronicle,
  hideCeremony,
  hideGrandCeremony,
  showAttendanceChronicle,
  showCeremony,
  showGrandCeremony,
} from './fill-stage.js';
import {
  extrasShellHtml,
  hideAdventureLog,
  hideExtras,
  hideFortuneWheel,
  hideHallOfHeroes,
  hideQuiz,
  hideShop,
  hideSkillTree,
  showFortuneWheel,
  showHallOfHeroes,
  showQuiz,
  showShop,
  showSkillTree
} from './fill-extras.js';
import {
  deeperShellHtml,
  hideBulkTrial,
  hideCalendar,
  hideChronicle,
  hideDayPlanner,
  hideDeeper,
  hideGuildHall,
  hideQuizPlay,
  hideRoster,
  hideSettings,
  hideSortingQuiz,
  hideSpecialQuestProjector,
  hideSpecialQuestRunner,
  hideStarfall,
  hideTrainingGame,
  showBulkTrial,
  showCalendar,
  showChronicle,
  showDayPlanner,
  showGuildHall,
  showQuizPlay,
  showRoster,
  showSettings,
  showSortingQuiz,
  showSpecialQuestProjector,
  showSpecialQuestRunner,
  showStarfall,
  showTrainingGame
} from './fill-deeper.js';
import {
  guideCloudCard,
  hideAwardStarsTab,
  hideFortuneLedger,
  hideGuildPowerExplainer,
  hideHallOfProdigies,
  hideHerosChallenge,
  hideTeamQuest,
  hideTrophyRoom,
  showAwardStarsTab,
  showFortuneLedger,
  showGuildPowerExplainer,
  showHallOfProdigies,
  showHerosChallenge,
  showTeamQuest,
  showTrophyRoom
} from './fill-classroom.js';
import {
  hideCertificateForge,
  hideCertificatePrint,
  hideHeroClass,
  hideHomeTab,
  hideProjector,
  showCertificateForge,
  showCertificatePrint,
  showHeroClass,
  showHomeTab,
  showProjector
} from './fill-surfaces.js';
import {
  hideRedesign,
  redesignShellHtml,
  showAdventureLogDiary as showAdventureLog,
  showAdventurersGuide,
  showAvatarForge,
  showBountyPoster,
  showClassCharter,
  showEmblemCase,
  showGuildBanner,
  showOffice,
  showOfficeClassFile,
  showPassport,
  showTeacherBoon,
  showHeroBoon
} from './fill-redesign.js';
import {
  hideCampfire,
  showCampfireScene,
  showOathBoard
} from './fill-campfire.js';
import { hideRemote, showProjectorRemote, showWand } from './fill-remote.js';

const DATE_TEXT = 'Sunday, 30 August 2026';
const TIME_TEXT = '09:15';
const QUOTE = 'Courage is a star you can share.';

function awardCloudHtml() {
  const card = guideCloudCard({ id: 'guide-alex', name: 'Alex', cloud: 'a', guildId: 'dragon_flame', title: 'Sentinel', aura: '#16a34a', month: 18, total: 86, gold: 42, reason: 'teamwork', starsVisible: true });
  return `<div id="capture-cloud-frame">${card.replace('data-guide-active title=', 'title=').replace('aw-virtue--teamwork"', 'aw-virtue--teamwork active"')}</div>`;
}

function fillHeader(night) {
  const quote = document.getElementById('header-quote-container');
  const quoteText = document.getElementById('header-quote-text');
  const classText = document.getElementById('header-class-selector-text');
  const classLogo = document.getElementById('header-class-selector-logo');
  const dateEl = document.getElementById('current-date');
  const timeEl = document.getElementById('current-time');
  const header = document.querySelector('#award-header-atmosphere header');

  quote?.classList.remove('hidden');
  document.getElementById('header-class-selector-panel')?.classList.add('hidden');
  if (quoteText) quoteText.textContent = QUOTE;
  if (classText) classText.textContent = 'Junior B';
  if (classLogo) classLogo.textContent = '📚';
  if (dateEl) {
    dateEl.dataset.text = DATE_TEXT;
    dateEl.textContent = DATE_TEXT;
  }
  if (timeEl) {
    timeEl.dataset.text = TIME_TEXT;
    timeEl.textContent = TIME_TEXT;
  }

  document.body.classList.toggle('night-mode', night);
  header?.classList.toggle('header-night', night);
  // The shared sky palette (styles/sky_weather.css) reads the light from <html>.
  document.documentElement.dataset.wxLight = night ? 'night' : 'day';
  document.documentElement.dataset.wxNight = night ? '1' : '0';
}

document.body.insertAdjacentHTML('afterbegin', svgFiltersHTML);
document.getElementById('app-root').innerHTML = `
  <div id="app-screen" class="capture-still flex flex-1 flex-col overflow-hidden">
    <div id="award-header-atmosphere" class="award-header-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">
      ${headerHTML}
    </div>
    <div id="capture-cloud-stage">${awardCloudHtml()}</div>
    ${navHTML}
  </div>
`;

fillHeader(false);
document.body.insertAdjacentHTML('beforeend', heroModalsHTML);
document.body.insertAdjacentHTML('beforeend', ceremonyHTML + grandGuildCeremonyHTML);
document.body.insertAdjacentHTML('beforeend', attendanceModalsHTML);
document.body.insertAdjacentHTML('beforeend', extrasShellHtml());
document.body.insertAdjacentHTML('beforeend', deeperShellHtml());
document.body.insertAdjacentHTML('beforeend', redesignShellHtml());
document.getElementById('about-tab')?.classList.add('hidden');
/** The real show, brought straight to its last picture: the sun is up, the hero has a name and a story. */
async function showHeroOfTheDay() {
  const { openHeroOfDayShow } = await import('../../../../ui/modals/heroOfDayReveal.js');
  const heroes = ['Alex', 'Sofia', 'Nikos', 'Eleni', 'Yannis', 'Maria', 'Petros', 'Zoe'].map((name) => ({ id: name, name, avatar: null }));
  const show = openHeroOfDayShow({ classId: 'guidebook', heroes, muted: true, calm: true, act: 'flight' });
  show.crown({ heroId: 'Alex', awards: [{ reason: 'teamwork', stars: 2 }] });
}

document.documentElement.dataset.captureMode = 'day';
window.__gcqCapture = {
  showHeroOfTheDay,
  fillHeader,
  showCeremony,
  hideCeremony,
  showGrandCeremony,
  hideGrandCeremony,
  showAttendanceChronicle,
  hideAttendanceChronicle,
  hideExtras,
  showShop,
  hideShop,
  showFortuneWheel,
  hideFortuneWheel,
  showSkillTree,
  hideSkillTree,
  showAdventureLog,
  hideAdventureLog,
  showHallOfHeroes,
  hideHallOfHeroes,
  showQuiz,
  hideQuiz,
  hideDeeper,
  showBulkTrial,
  hideBulkTrial,
  showStarfall,
  hideStarfall,
  showTrainingGame,
  hideTrainingGame,
  showSettings,
  hideSettings,
  showRoster,
  hideRoster,
  showChronicle,
  hideChronicle,
  showSortingQuiz,
  hideSortingQuiz,
  showGuildHall,
  hideGuildHall,
  showCalendar,
  hideCalendar,
  showDayPlanner,
  hideDayPlanner,
  showSpecialQuestRunner,
  hideSpecialQuestRunner,
  showSpecialQuestProjector,
  hideSpecialQuestProjector,
  showQuizPlay,
  hideQuizPlay,
  showAwardStarsTab,
  hideAwardStarsTab,
  showHerosChallenge,
  hideHerosChallenge,
  showTeamQuest,
  hideTeamQuest,
  showFortuneLedger,
  hideFortuneLedger,
  showTrophyRoom,
  hideTrophyRoom,
  showHallOfProdigies,
  hideHallOfProdigies,
  showGuildPowerExplainer,
  hideGuildPowerExplainer,
  showHomeTab,
  hideHomeTab,
  showProjector,
  hideProjector,
  showCertificateForge,
  hideCertificateForge,
  showCertificatePrint,
  hideCertificatePrint,
  showHeroClass,
  hideHeroClass,
  hideCampfire,
  showOathBoard,
  showWand,
  showProjectorRemote,
  hideRemote,
  showCampfireScene,
  hideRedesign,
  showBountyPoster,
  showPassport,
  showAvatarForge,
  showClassCharter,
  showEmblemCase,
  showGuildBanner,
  showTeacherBoon,
  showHeroBoon,
  showOffice,
  showOfficeClassFile,
  showAdventurersGuide
};
document.documentElement.classList.add('capture-ready');
