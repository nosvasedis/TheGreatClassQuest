// ui/modals/classRoster.js — Home › School Schedule class peek (lazy).
// Shows any class on today's schedule: the teacher's own classes (with shortcuts)
// and colleagues' classes (read-only). View-model math lives in classRosterCore.mjs.
import { teacherFaceHtml, teacherPortraitOf } from '../../features/teacherHero/teacherFace.mjs';
import { heroEmblemHtml } from '../heroEmblems.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { getQuestLeagueDefinition } from '../../constants.js';
import { getRisingStar, peekRisingStar } from '../../features/risingStars.js';
import { getGuildById, getGuildEmblemUrl } from '../../features/guilds.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getHeroTitle } from '../../features/heroSkillTree.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { classLogoHtml } from '../classLogoRender.js';
import { escapeHtml } from '../../utils/html.mjs';
import { currentVillagePicture } from '../../features/homeScene.js';
import { villageSrc } from '../../features/homeVillageArt.js';
import '../../styles/class_window.css';
import { showAnimatedModal, hideModal } from './base.js';
import {
    buildClassRosterView,
    filterRosterHeroes,
    sortRosterHeroes
} from '../../features/classRosterCore.mjs';
import { charmPicture } from '../dayCharms.mjs';

const MODAL_ID = 'class-roster-modal';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const num = (n) => {
    const v = Math.round((Number(n) || 0) * 10) / 10;
    return v.toLocaleString('en-GB');
};
const plainText = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function formatLesson(dateKey) {
    if (!dateKey) return 'Not scheduled';
    const d = utils.parseDDMMYYYY(dateKey);
    if (!d || Number.isNaN(d.getTime())) return dateKey;
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function scheduleDaysLabel(classData) {
    const days = (classData.scheduleDays || [])
        .map(Number)
        .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)) // Monday first
        .map((d) => WEEKDAYS[d])
        .filter(Boolean);
    return days.length ? days.join(' · ') : 'Days not set';
}

function latestByCreated(items) {
    return items.slice().sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))[0] || null;
}

function latestLogFor(classId) {
    return (state.get('allAdventureLogs') || [])
        .filter((l) => l.classId === classId)
        .sort((a, b) => (utils.parseDDMMYYYY(b.date) || 0) - (utils.parseDDMMYYYY(a.date) || 0))[0] || null;
}

function gatherContext(classData) {
    const classId = classData.id;
    const myIds = new Set((state.get('allTeachersClasses') || []).map((c) => c.id));
    const isMine = myIds.has(classId);
    const league = getQuestLeagueDefinition(classData.questLevel);
    const gentle = league?.ageCategory === 'early';
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    const scoreList = state.get('allStudentScores') || [];
    const scores = new Map(scoreList.map((s) => [s.id, s]));
    const log = latestLogFor(classId);

    let heroStudentId = log?.heroStudentId || null;
    if (!heroStudentId && log?.hero) heroStudentId = students.find((s) => s.name === log.hero)?.id || null;

    const view = buildClassRosterView({
        students,
        scores,
        goldFor: (score) => getLiveYearGoldFromAppState(score, state),
        heroStudentId,
        gentle
    });

    const { totalStars } = utils.getClassMonthlyQuestStars(classData, students, scoreList, new Date(), scores);
    let goal = utils.calculateMonthlyClassGoal(
        classData, view.totals.count, state.get('schoolHolidayRanges'), state.get('allScheduleOverrides')
    );
    if (!goal || goal < 18) goal = 18;
    const progress = Math.min(100, Math.round((totalStars / goal) * 100));

    const classes = state.get('allSchoolClasses') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    const endDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};

    return {
        classData,
        isMine,
        risingStar: peekRisingStar(classId) || null,
        league,
        gentle,
        view,
        heroStudentId,
        log,
        assignment: latestByCreated((state.get('allQuestAssignments') || []).filter((a) => a.classId === classId)),
        classStars: Math.round(totalStars * 10) / 10,
        goal,
        progress,
        live: utils.isNowInClassWindow(classData.timeStart, classData.timeEnd),
        nextLesson: utils.getNextLessonDate(classId, classes, overrides, holidays, endDates),
        showGuilds: canUseFeature('guilds'),
        showHeroPath: canUseFeature('heroProgression')
    };
}

// ─── Rendering ────────────────────────────────────────────────────────────────
const starIcon = '<i class="fas fa-star" aria-hidden="true"></i>';

function faceHtml(hero) {
    return hero.avatar
        ? `<span class="cw-face"><img src="${escapeHtml(hero.avatar)}" alt="" loading="lazy" decoding="async" class="enlargeable-avatar" data-student-id="${escapeHtml(hero.id)}"></span>`
        : `<span${heroFaceAttr(hero.id)} class="cw-face cw-face--letter enlargeable-avatar" data-shade="${utils.simpleHashCode(hero.id) % 4}">${escapeHtml(hero.initials)}</span>`;
}

/** The top of the window: the village outside, and the class's own sign over the door. */
function renderHeader(ctx) {
    const { classData, league, isMine, live } = ctx;
    const teacher = classData.createdBy?.name || 'Unknown teacher';
    const time = [classData.timeStart, classData.timeEnd].filter(Boolean).join(' – ') || 'Time not set';
    const level = league ? `${league.name}, ages ${league.ageGroup.replace('-', '–')}` : (classData.questLevel || '');
    const picture = currentVillagePicture();
    return `
        <header class="cw-head">
            <img class="cw-view" src="${escapeHtml(villageSrc('wide', picture))}" alt="" decoding="async" draggable="false">
            <div class="cw-sign${isMine ? ' is-mine' : ''}">
                <span class="cw-sign__logo" aria-hidden="true">${classLogoHtml(classData.logo || '📚')}</span>
                <div>
                    <h2 id="crm-title" class="cw-sign__name">${escapeHtml(classData.name || 'Class')}</h2>
                    <p>${teacherFaceHtml(teacherPortraitOf(classData), 'cw-teacher')}${isMine ? 'Your class' : `With ${escapeHtml(teacher)}`}${level ? ` · ${escapeHtml(level)}` : ''}</p>
                </div>
            </div>
            <p class="cw-when"><span>${escapeHtml(scheduleDaysLabel(classData))}</span><span>${escapeHtml(time)}</span>${live ? '<b>Lesson on now</b>' : ''}</p>
            <button type="button" class="gcq-close" data-crm-close aria-label="Close"><i class="fas fa-times"></i></button>
        </header>`;
}

/** What to know about the class, on one sheet of paper beside the children. */
function renderFacts(ctx) {
    const { view, classStars, goal, progress, log, assignment, nextLesson, showGuilds } = ctx;
    const hero = view.heroes.find((h) => h.isHero);
    const homework = plainText(assignment?.text) || assignment?.testData?.title || '';
    const facts = [
        view.celebrations.length && ['fa-cake-candles', 'Celebrating today', view.celebrations.map((h) => `${h.firstName}${h.isBirthday ? "'s birthday" : "'s name day"}`).join(', ')],
        ['fa-calendar-day', 'Next lesson', formatLesson(nextLesson)],
        (hero || log?.hero) && ['fa-crown', 'Hero of the Day', `${hero?.name || log.hero}, ${formatLesson(log?.date)}`],
        homework && ['fa-book', 'Homework', homework],
        log && (log.title || log.text) && ['fa-compass', 'Last adventure', plainText(log.title || log.text)]
    ].filter(Boolean);
    const guilds = showGuilds && view.guilds.length ? `<ul class="cw-guilds" aria-label="Guilds">${view.guilds.map(({ guildId, count }) => {
        const g = getGuildById(guildId);
        if (!g) return '';
        const url = getGuildEmblemUrl(guildId);
        return `<li title="${escapeHtml(g.name)}">${url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(g.name)}">` : escapeHtml(g.emoji || '🛡️')}<b>${count}</b></li>`;
    }).join('')}</ul>` : '';
    return `
        <aside class="cw-facts" aria-label="About the class">
            <div class="cw-road"><h3>Road to the Portal</h3><b>${progress}%</b><span class="hv-bar" aria-hidden="true"><i style="--share:${progress / 100}"></i></span><p>${num(classStars)} of ${num(goal)} ${starIcon} this month</p></div>
            <dl class="cw-list">${facts.map(([icon, name, words]) => `<div><dt><i class="fas ${icon}" aria-hidden="true"></i>${name}</dt><dd>${escapeHtml(words)}</dd></div>`).join('')}</dl>
            <p class="cw-year">This year: <b>${num(view.totals.total)}</b> stars and <b>${num(view.totals.gold)}</b> gold</p>
            ${guilds}
        </aside>`;
}

function renderHeroCard(hero, ctx) {
    const guild = ctx.showGuilds && hero.guildId ? getGuildById(hero.guildId) : null;
    const heroClass = ctx.showHeroPath && hero.heroClass && HERO_CLASSES[hero.heroClass] ? HERO_CLASSES[hero.heroClass] : null;
    const title = heroClass ? (hero.heroLevel > 0 ? getHeroTitle(hero.heroClass, hero.heroLevel) : hero.heroClass) : '';
    const rising = ctx.risingStar?.id === hero.id ? (ctx.risingStar.monthName ? `${ctx.risingStar.monthName}'s Rising Star` : 'Rising Star') : '';
    const honours = [
        hero.isHero && ['fa-crown', 'Latest Hero of the Day'], rising && ['fa-meteor', rising],
        hero.isBirthday && ['cake', 'Birthday today'], hero.isNameday && ['balloon', 'Name day today']
    ].filter(Boolean).slice(0, 2).map(([icon, words]) => (icon.startsWith('fa-') ? `<i class="fas ${icon}" title="${escapeHtml(words)}"></i>` : `<i title="${escapeHtml(words)}">${charmPicture(icon)}</i>`)).join('');
    // Little ones are never ranked; for the others the month's first three wear a medal.
    const medal = !ctx.gentle && hero.rank && hero.rank <= 3 ? `<span class="cw-medal" data-place="${hero.rank}" title="Place ${hero.rank} this month">${hero.rank}</span>` : '';
    return `
        <button type="button" class="cw-hero" data-crm-student="${escapeHtml(hero.id)}"${guild ? ` style="--guild:${escapeHtml(guild.primary)}"` : ''} aria-label="${escapeHtml(`${hero.name}, ${num(hero.monthlyStars)} stars this month. Open`)}">
            <span class="cw-hero__face">${faceHtml(hero)}${medal}${honours ? `<span class="cw-honours">${honours}</span>` : ''}</span>
            <span class="cw-hero__name">${escapeHtml(hero.name)}</span>
            <span class="cw-hero__stars">${num(hero.monthlyStars)}${starIcon}</span>
            <small>${[guild && escapeHtml(guild.name), title && `${heroEmblemHtml(hero.heroClass)}${escapeHtml(title)}`].filter(Boolean).join(' · ')}</small>
            <small>${num(hero.totalStars)} this year · ${num(hero.gold)} gold</small>
        </button>`;
}

function renderRosterList(ctx, ui) {
    const list = sortRosterHeroes(filterRosterHeroes(ctx.view.heroes, ui.query), ui.sort);
    if (!ctx.view.heroes.length) {
        return '<p class="cw-empty">Nobody lives here yet. Add children in My Classes and they will move in.</p>';
    }
    if (!list.length) return `<p class="cw-empty">No hero called “${escapeHtml(ui.query)}” in this class.</p>`;
    return list.map((h) => renderHeroCard(h, ctx)).join('');
}

function renderRosterSection(ctx, ui) {
    const n = ctx.view.totals.count;
    return `
        <section class="cw-class">
            <div class="cw-class__head">
                <h3>${n} ${n === 1 ? 'hero' : 'heroes'}</h3>
                ${n > 6 ? `<label class="cw-search"><i class="fas fa-search" aria-hidden="true"></i><input type="search" placeholder="Find a hero" value="${escapeHtml(ui.query)}" data-crm-search aria-label="Find a hero"></label>` : ''}
                ${ctx.gentle || n < 2 ? '' : `<div class="cw-sort" role="group" aria-label="Order">
                    <button type="button" data-crm-sort="name" aria-pressed="${ui.sort === 'name'}">By name</button><button type="button" data-crm-sort="stars" aria-pressed="${ui.sort === 'stars'}">By stars</button></div>`}
            </div>
            <div class="cw-heroes" data-crm-roster>${renderRosterList(ctx, ui)}</div>
        </section>`;
}

function renderFooter(ctx) {
    if (!ctx.isMine) return `<footer class="cw-foot"><p>${escapeHtml(ctx.classData.createdBy?.name || 'Another teacher')} looks after this class. You are visiting.</p></footer>`;
    return `
        <footer class="cw-foot">
            <button type="button" class="cw-btn" data-crm-action="edit">Edit class</button>
            <button type="button" class="cw-btn cw-btn--gold" data-crm-action="award">Award stars</button>
            <button type="button" class="hv-next__go" data-crm-action="enter">Enter class</button>
        </footer>`;
}

// ─── Shell + wiring ───────────────────────────────────────────────────────────
function ensureShell() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'fixed inset-0 cw-veil z-[70] flex items-center justify-center p-3 sm:p-5 hidden';
    modal.innerHTML = '<div class="cw pop-in" role="dialog" aria-modal="true" aria-labelledby="crm-title"></div>';
    document.body.append(modal);
    return modal;
}

let session = null;

/**
 * Open the roster peek for a class on the school schedule. Tapping a hero opens their
 * Hero stats (ui/modals/heroStats.js) above the roster; closing it comes back here.
 * @param {string} classId
 * @param {{ onEnterClass?: (id:string)=>void, onAwardStars?: (id:string)=>void, onEditClass?: (id:string)=>void }} [hooks]
 */
export function openClassRosterModal(classId, hooks = {}) {
    const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
    if (!classData) return;
    session?.dispose();

    const modal = ensureShell();
    const shell = modal.querySelector('.cw');
    const ctx = gatherContext(classData);
    const ui = { sort: 'name', query: '' };
    shell.innerHTML = `
        ${renderHeader(ctx)}
        <div class="cw-body">${renderRosterSection(ctx, ui)}${renderFacts(ctx)}</div>
        ${renderFooter(ctx)}`;

    const refreshRoster = () => {
        const host = shell.querySelector('[data-crm-roster]');
        if (host) host.innerHTML = renderRosterList(ctx, ui);
        shell.querySelectorAll('[data-crm-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.crmSort === ui.sort)));
    };

    // Last month's Rising Star wears a comet badge once the Ceremony's answer is read.
    if (peekRisingStar(classId) === undefined) {
        getRisingStar(classId).then((star) => {
            if (!star || ctx.risingStar?.id === star.id || !shell.isConnected || ctx.classData.id !== classId) return;
            ctx.risingStar = star;
            refreshRoster();
        }).catch(() => {});
    }

    const close = () => { session?.dispose(); hideModal(MODAL_ID); };
    let heroStats = null;
    const loadHeroStats = () => {
        heroStats ||= import('./heroStats.js');
        return heroStats;
    };
    const showHero = (heroId) => loadHeroStats()
        .then((m) => m.openHeroStatsModal(heroId, { fromRoster: true }))
        .catch((error) => console.error('Hero stats unavailable:', error));

    const onClick = (event) => {
        if (event.target === modal) return close();
        if (event.target.closest('.enlargeable-avatar')) return; // portrait zoom handles itself
        const el = event.target.closest('[data-crm-close], [data-crm-sort], [data-crm-action], [data-crm-student]');
        if (!el) return;
        if (el.hasAttribute('data-crm-close')) return close();
        if (el.dataset.crmSort) { ui.sort = el.dataset.crmSort; refreshRoster(); return; }
        if (el.dataset.crmStudent) return showHero(el.dataset.crmStudent);
        if (!ctx.isMine) return;
        const action = el.dataset.crmAction;
        if (action) {
            close();
            if (action === 'enter') hooks.onEnterClass?.(classId);
            else if (action === 'award') hooks.onAwardStars?.(classId);
            else if (action === 'edit') hooks.onEditClass?.(classId);
        }
    };
    const onInput = (event) => {
        if (!event.target.matches('[data-crm-search]')) return;
        ui.query = event.target.value;
        refreshRoster();
    };
    const onKey = (event) => {
        if (event.key !== 'Escape' || modal.classList.contains('hidden')) return;
        if (document.querySelector('.enlarged-avatar-container')) return;
        // Hero stats sits above the roster and closes first.
        if (document.querySelector('#hero-stats-modal:not(.hidden)')) return;
        event.stopPropagation();
        close();
    };

    modal.addEventListener('click', onClick);
    modal.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey, true);
    session = {
        dispose() {
            modal.removeEventListener('click', onClick);
            modal.removeEventListener('input', onInput);
            document.removeEventListener('keydown', onKey, true);
            session = null;
        }
    };

    showAnimatedModal(MODAL_ID);
    requestAnimationFrame(() => shell.querySelector('.gcq-close')?.focus({ preventScroll: true }));
}
