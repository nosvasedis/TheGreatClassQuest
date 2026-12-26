// /ui/core/avatar.js
// The Hero Stage: press any portrait and it flies out of its place and lands as the sun over the
// hero's own card. Which press counts: ui/core/heroFaces.js. The flight: ui/core/heroStageFlight.js.
// Markup: ui/core/heroStageView.mjs. Satchel model: features/trophyRoomCore.mjs.
import * as state from '../../state.js';
import { liveMonthlyStars } from '../../features/monthlyStarsCore.mjs';
import { getLocalMonthKey } from '../../utils.js';
import { currentArtifactFor, isItemUsable } from '../../features/powerUps.js';
import { renderFamiliarSprite, openFamiliarStatsOverlay } from '../../features/familiars.js';
import { getGuildById, getGuildEmblemUrl } from '../../features/guilds.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { HERO_SKILL_TREE, getHeroReason, getReasonDisplayName, getHeroTitle, getHeroPathLabel, getHeroPathUnit } from '../../features/heroSkillTree.js';
import { buildTrophySatchel, buildActiveEffects } from '../../features/trophyRoomCore.mjs';
import { canUseFeature } from '../../utils/subscription.js';
import { quietly } from '../../utils/runtimeMetrics.js';
// The Skill Tree (its pictures, icons and sheet) loads with the first press.
const openSkillTreeModal = (studentId) => import('../modals/skillTree.js').then((m) => m.openSkillTreeModal(studentId)).catch(quietly('open skill tree'));
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { classLogoHtml } from '../classLogoRender.js';
import { escapeHtml } from '../../utils/html.mjs';
import { playSound } from '../../audio.js';
import { findFaceHome } from './heroFace.mjs';
import { faceUnder, heroIndex, setupHeroFaces } from './heroFaces.js';
import { fly, dust, stepAside, welcomeHome, settled, lessMotion, HOME_MS } from './heroStageFlight.js';

// The card's markup, look and painted land come before the first press (heroFaces.js asks for them), or with it.
let stageView = null;
let stageLoading = null;
const loadStageView = () => {
    stageLoading ||= Promise.all([
        import('./heroStageView.mjs'), import('../../features/homeVillage.mjs'), import('../../features/homeVillageArt.js'),
        import('../../features/skyWeatherStage.js'), import('../../styles/hero_stage.css')
    ]).then(([view, village, art, sky]) => {
        stageView = { ...view, landNow: () => landNow(village, art, sky) };
        return stageView;
    }).catch((err) => { stageLoading = null; throw err; });
    return stageLoading;
};

/** The village of this month and hour, as Home shows it. */
function landNow({ villagePicture }, { villageSrc }, { getSkyScene }) {
    const scene = getSkyScene() || {};
    const name = villagePicture(new Date().getMonth(), scene.light || 'day', scene.tone);
    return { src: villageSrc('realm', name), light: name.split('-')[1], snow: /^(dec|jan|feb)/.test(name), clouds: ['0', '2'].map((n) => villageSrc('cloud', n)) };
}

/** The same land for windows opened from the stage (the Satchel stands in it). */
export const loadLandNow = () => loadStageView().then((view) => view.landNow());

const landPictures = new Map();
export function prewarmHeroStage() {
    loadStageView().then((view) => {
        const { src, clouds } = view.landNow();
        [src, ...clouds].forEach((url) => {
            if (landPictures.has(url)) return;
            const img = new Image();
            img.src = url;
            landPictures.set(url, img);
        });
    }).catch(() => {}); // offline for a moment: the press itself asks again
}

/**
 * Wraps avatar HTML with the level-up indicator (arrow + glow) when the student has leveled up
 * but not yet been given a skill in the Skill Tree. Use on every tab where the student avatar appears.
 * @param {string} avatarInnerHtml - The img or div for the avatar.
 * @param {boolean} pendingSkillChoice - From scoreData.pendingSkillChoice.
 * @returns {string} HTML string: wrapper + optional arrow + avatar.
 */
export function wrapAvatarWithLevelUpIndicator(avatarInnerHtml, pendingSkillChoice) {
    if (!pendingSkillChoice) return avatarInnerHtml;
    const badge = '<span class="level-up-badge" aria-hidden="true" title="Level up! A new skill is waiting in the Skill Tree"></span>';
    return `<div class="avatar-with-level-up-wrap">${badge}${avatarInnerHtml}</div>`;
}

// Crystal of Clarity is "used on your card": make the portrait on the open Hero Stage shine.
document.addEventListener('clarity-glimmer', (e) => {
    const { studentId } = e.detail || {};
    const slot = document.querySelector(`.hs-card[data-student-id="${CSS.escape(String(studentId || ''))}"] [data-hs-portrait]`);
    if (!slot) return;
    slot.classList.remove('clarity-glimmer');
    void slot.offsetWidth;
    slot.classList.add('clarity-glimmer');
    setTimeout(() => slot.classList.remove('clarity-glimmer'), 1500);
});

function findClass(classId) {
    if (!classId) return null;
    return (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || null;
}

/** Hero Path: level, title and the road to the next level (null when the school has no Hero Paths). */
export function buildPath(student, scoreData) {
    if (!canUseFeature('heroProgression') || !student.heroClass || !HERO_CLASSES[student.heroClass]) return null;
    const heroClass = HERO_CLASSES[student.heroClass];
    const tree = HERO_SKILL_TREE[student.heroClass];
    const level = Number(scoreData.heroLevel) || 0;
    const path = {
        icon: heroClass.icon,
        name: student.heroClass,
        title: level > 0 ? getHeroTitle(student.heroClass, level) : '',
        level,
        color: tree?.auraColor || heroClass.theme?.accent || '',
        reason: getHeroReason(student.heroClass),
        titles: (tree?.levels || []).map((_, i) => getHeroTitle(student.heroClass, i + 1)),
        avatar: student.avatar || '',
        progress: null,
    };
    const levels = tree?.levels || [];
    if (!levels.length) return path;
    if (level >= levels.length) {
        path.progress = { mastered: true };
        return path;
    }
    const stars = Number((scoreData.starsByReason || {})[tree.reason]) || 0;
    const from = level > 0 ? Number(levels[level - 1]?.threshold) || 0 : 0;
    const to = Number(levels[level]?.threshold) || 0;
    if (!to) return path;
    path.progress = {
        pct: to > from ? Math.min(1, Math.max(0, (stars - from) / (to - from))) : 0,
        toNext: Math.max(0, to - stars),
        nextLevel: level + 1,
        nextTitle: getHeroTitle(student.heroClass, level + 1),
        reasonLabel: getHeroPathLabel(student.heroClass),
        unitOne: getHeroPathUnit(student.heroClass).one,
        unitMany: getHeroPathUnit(student.heroClass).many,
    };
    return path;
}

/** Everything that changes when an item is used (stats, path, effects, satchel). */
function buildStageBody(studentId) {
    const { stageSatchelTiles } = stageView;
    const scoreData = (state.get('allStudentScores') || []).find((s) => s.id === studentId) || {};
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId) || {};
    const satchel = buildTrophySatchel(scoreData.inventory, { isUsable: isItemUsable, present: currentArtifactFor });
    const today = (state.get('todaysStars') || {})[studentId];
    return {
        firstName: String(student.name || 'Hero').trim().split(/\s+/)[0] || 'Hero',
        stats: {
            monthlyStars: liveMonthlyStars(scoreData),
            totalStars: scoreData.totalStars,
            gold: getLiveYearGoldFromAppState(scoreData, state),
            todayStars: Number(today?.stars) || 0,
        },
        path: buildPath(student, scoreData),
        effects: buildActiveEffects(scoreData, getLocalMonthKey()),
        satchel: stageSatchelTiles(satchel),
        total: satchel.total,
        ready: satchel.relicCount,
    };
}

/** The virtue this hero has shown most this year, once there is enough to tell. */
function brightestVirtue(scoreData) {
    const [reason, stars] = ['teamwork', 'creativity', 'respect', 'focus']
        .map((key) => [key, Number(scoreData.starsByReason?.[key]) || 0])
        .sort((a, b) => b[1] - a[1])[0];
    return stars >= 3 ? { reason, label: getReasonDisplayName(reason) } : null;
}

function buildStageView(studentId) {
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId) || { id: studentId, name: 'Hero' };
    const scoreData = (state.get('allStudentScores') || []).find((s) => s.id === studentId) || {};
    const cls = findClass(student.classId);
    const guildDef = canUseFeature('guilds') && student.guildId ? getGuildById(student.guildId) : null;
    return {
        student: { id: studentId, name: student.name || 'Hero' },
        classHtml: cls ? `${classLogoHtml(cls.logo)}<span>${escapeHtml(cls.name || '')}</span>` : '',
        guild: guildDef ? { name: guildDef.name, emoji: guildDef.emoji, emblem: getGuildEmblemUrl(student.guildId), primary: guildDef.primary } : null,
        shines: brightestVirtue(scoreData),
        land: stageView.landNow(),
        pendingSkillChoice: !!scoreData.pendingSkillChoice,
        hasFamiliar: !!scoreData.familiar,
        showFolio: canUseFeature('scholarScroll'),
        ...buildStageBody(studentId),
    };
}

/**
 * The item close-up (also used from the Satchel modal). Pass the student and the item's
 * inventory index so the card can flip through the Satchel and use relics.
 */
export function showInventoryItemDetail(itemData, options = {}) {
    return import('./itemCloseUp.js')
        .then((m) => m.openItemCloseUp({ item: itemData, ...options }))
        .catch((err) => console.error('Item close-up failed to open:', err));
}

/** Hero stats = the hero's record of the year (ui/modals/heroStats.js, lazy). */
async function openHeroView(studentId) {
    try {
        const { openHeroStatsModal } = await import('../modals/heroStats.js');
        if (await openHeroStatsModal(studentId)) return;
    } catch (err) {
        console.error('Hero stats failed to open:', err);
    }
    const { showToast } = await import('../effects.js');
    showToast("This hero's stats could not be opened.", 'error');
}

// --- THE HERO STAGE ---
let openStage = null;

/** Opens the stage of the hero whose portrait is `el`. Always answers: the portrait takes off at once. */
export function openHeroStageFrom(el, studentId) {
    try {
        openHeroStage(el, studentId || '');
    } catch (err) {
        openStage?.drop();
        console.error('Hero Stage failed to open:', err);
    }
}

/** Every portrait in the app, from one place (called once by ui/core/listeners.js). */
export const setupHeroPortraits = () => setupHeroFaces({ open: openHeroStageFrom, prewarm: prewarmHeroStage });

/** Familiars, and portraits opened by keyboard; a pressed portrait is caught earlier, by heroFaces.js. */
export function handleAvatarClick(e) {
    if (e.target.closest('.familiar-stats-overlay, .icu-overlay, .iur-overlay')) return;
    const familiarEl = e.target.closest('.enlargeable-familiar');
    if (familiarEl) {
        e.stopPropagation();
        const studentId = familiarEl.dataset.studentId;
        if (studentId) openFamiliarStatsOverlay(studentId);
        return;
    }
    const face = faceUnder(e);
    if (!face || face.hold) return;
    e.stopPropagation();
    openHeroStageFrom(face.el, face.studentId);
}

/** Numbers on the jewels count up as the portrait lands. */
function countUp(root) {
    const els = [...root.querySelectorAll('[data-hs-count]')];
    if (!els.length || lessMotion()) return;
    const start = performance.now();
    const targets = els.map((el) => Number(el.dataset.hsCount) || 0);
    const step = (now) => {
        const t = Math.min(1, (now - start) / 800);
        const eased = 1 - Math.pow(1 - t, 3);
        els.forEach((el, i) => {
            const value = targets[i] * eased;
            el.textContent = t >= 1 ? el.dataset.hsCount : String(Number.isInteger(targets[i]) ? Math.round(value) : Math.round(value * 10) / 10);
        });
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

/** A clean medal with the hero's face on the front and a gold star on the back. */
function makeFlyer(el, student) {
    const src = student?.avatar || (el.tagName === 'IMG' ? el.currentSrc || el.src : '');
    const flyer = document.createElement('div');
    flyer.className = 'hs-flyer';
    flyer.setAttribute('aria-hidden', 'true');
    flyer.innerHTML = '<div class="hs-coin"><span class="hs-coin__face"></span><span class="hs-coin__back"></span></div>';
    const face = flyer.querySelector('.hs-coin__face');
    const letter = () => {
        const look = getComputedStyle(el);
        if (el.tagName !== 'IMG' && (look.backgroundImage !== 'none' || !/, 0\)$|transparent/.test(look.backgroundColor))) {
            face.style.background = `${look.backgroundImage !== 'none' ? look.backgroundImage : ''} ${look.backgroundColor}`;
            face.style.color = look.color;
        }
        face.textContent = (String(student?.name || '').trim() || el.textContent.trim() || '?').charAt(0).toUpperCase();
    };
    if (src) {
        const img = new Image();
        img.alt = '';
        img.draggable = false;
        img.onerror = () => { img.remove(); letter(); };
        img.src = src;
        face.append(img);
    } else letter();
    return flyer;
}

/** The highest layer `el` lives in, so what the stage opens can stand above the window it came from. */
function layerOf(el) {
    let top = 0;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const z = Number(getComputedStyle(n).zIndex);
        if (z > top) top = z;
    }
    return top;
}

const DOOR_WINDOWS = ['trophy-room-modal', 'hero-stats-modal', 'skill-tree-modal', 'student-analytics-modal'];
/** A door of the stage opened a window: over a game or a full screen it must stand higher than usual. */
function liftDoorWindows(layer) {
    [...DOOR_WINDOWS.map((id) => document.getElementById(id)), document.querySelector('.familiar-stats-overlay')].forEach((modal) => {
        if (!modal) return;
        modal.style.zIndex = '';
        if (layer > 60 && !modal.classList.contains('hidden') && (Number(getComputedStyle(modal).zIndex) || 0) <= layer) modal.style.zIndex = String(layer + 1);
    });
}

function openHeroStage(el, studentId) {
    if (openStage) {
        if (!openStage.closing) return;
        openStage.drop();
    }
    const still = lessMotion();
    const host = document.fullscreenElement || document.body;
    const layer = layerOf(el);
    const student = studentId ? (state.get('allStudents') || []).find((s) => s.id === studentId) : null;
    const from = el.getBoundingClientRect();
    const returnFocusTo = document.activeElement;

    const container = document.createElement('div');
    container.className = 'enlarged-avatar-container hero-stage';
    container.tabIndex = -1;
    const flyer = makeFlyer(el, student);
    container.append(flyer);
    host.append(container);
    const size = flyer.offsetWidth;

    let card = null;
    let slot = null;
    let docked = false;
    let comeBack = stepAside(el);
    let restHero = null; // a Living Hero that stepped out of the medal
    const stage = openStage = { closing: false, close, drop };

    /** Everything off the screen at once, whatever was moving. */
    function drop() {
        window.removeEventListener('keydown', onKey, true);
        comeBack?.();
        comeBack = null;
        container.remove();
        if (openStage === stage) openStage = null;
    }

    const wait = () => ({ left: (window.innerWidth - size) / 2, top: Math.max(24, (window.innerHeight - size) / 2 - 40), width: size, height: size });
    const land = async () => {
        const target = slot ? slot.getBoundingClientRect() : wait();
        const start = flyer.getBoundingClientRect();
        await fly(flyer, start.width ? start : from, target, size, { turns: slot ? 1 : 0 });
        if (stage.closing || !slot || docked) return;
        docked = true;
        flyer.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        flyer.style.transform = '';
        flyer.classList.add('is-docked');
        slot.append(flyer);
        container.classList.add('is-landed');
        if (!still) playSound('magic_chime');
        countUp(container);
        if (student?.livingHero && student.avatar && student.avatar === student.livingPortrait) {
            Promise.all([import('./heroStageLiving.js'), import('../../features/heroForge/heroClothes.js')]).then(([m, c]) => {
                if (!stage.closing && container.isConnected) restHero = m.wakeHero(slot, c.heroNow(student.id) || student.livingHero, String(student.name || 'Hero').trim().split(/\s+/)[0]);
            }).catch(quietly('living hero on the stage'));
        }
    };

    const showCard = () => {
        const holder = document.createElement('div');
        holder.innerHTML = student
            ? stageView.renderHeroStageHtml(buildStageView(studentId))
            : stageView.renderPortraitOnlyHtml({ land: stageView.landNow(), name: el.getAttribute('alt') || '' });
        card = holder.firstElementChild;
        container.prepend(card);
        slot = card.querySelector('[data-hs-portrait]');
        const familiar = (state.get('allStudentScores') || []).find((s) => s.id === studentId)?.familiar;
        const familiarBtn = card.querySelector('.hs-familiar');
        if (familiarBtn && familiar) familiarBtn.innerHTML = renderFamiliarSprite(familiar, 'small', studentId);
        void land();
        if (!still) {
            // The card opens out of the very spot that was pressed.
            const box = card.getBoundingClientRect();
            const dx = from.left + from.width / 2 - (box.left + box.width / 2);
            const dy = from.top + from.height / 2 - (box.top + box.height / 2);
            card.animate([
                { transform: `translate(${dx}px, ${dy}px) scale(${Math.max(0.06, from.width / box.width)})`, opacity: 0 },
                { opacity: 1, offset: 0.35 },
                { transform: 'none', opacity: 1 }
            ], { duration: 540, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
        }
        (card.querySelector('.hs-close') || container).focus({ preventScroll: true, focusVisible: false });
    };

    requestAnimationFrame(() => container.classList.add('active'));
    setTimeout(() => container.classList.add('active'), 60); // a sleeping tab draws no frames
    if (!still) {
        const flare = document.createElement('i');
        flare.className = 'hs-flare';
        Object.assign(flare.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
        container.prepend(flare);
    }
    flyer.style.transform = `translate(${from.left}px, ${from.top}px) scale(${from.width / size})`;
    container.focus({ preventScroll: true });
    if (stageView) {
        showCard();
        dust(container, from, slot.getBoundingClientRect());
    } else {
        // First press on a slow line: the portrait waits in the middle, then the card opens under it.
        void land();
        container.classList.add('is-waiting');
        loadStageView().catch(() => new Promise((again) => { setTimeout(again, 900); }).then(loadStageView)).then(() => {
            if (stage.closing) return;
            container.classList.remove('is-waiting');
            showCard();
        }).catch((err) => {
            console.error('Hero Stage failed to load:', err);
            if (stage.closing) return;
            container.classList.remove('is-waiting');
            const note = document.createElement('p');
            note.className = 'hs-offline';
            note.textContent = `${student?.name || 'This hero'}'s card needs the internet. Try again in a moment.`;
            container.append(note);
        });
    }

    async function close() {
        if (stage.closing) return;
        stage.closing = true;
        window.removeEventListener('keydown', onKey, true);
        restHero?.();
        const now = (docked ? slot : flyer).getBoundingClientRect();
        flyer.classList.remove('is-docked');
        container.append(flyer);
        const home = (el.isConnected && el.getBoundingClientRect().width > 0) ? el : findFaceHome(studentId, from, heroIndex());
        if (home !== el) { comeBack?.(); comeBack = home ? stepAside(home) : null; }
        container.classList.remove('active');
        container.classList.add('is-closing');
        if (returnFocusTo?.isConnected) returnFocusTo.focus?.({ preventScroll: true });
        const to = home?.getBoundingClientRect();
        if (card && !still) {
            const box = card.getBoundingClientRect();
            const goal = to || from;
            card.animate([
                { transform: 'none', opacity: 1 },
                { transform: `translate(${(goal.left + goal.width / 2 - box.left - box.width / 2) * 0.5}px, ${(goal.top + goal.height / 2 - box.top - box.height / 2) * 0.5}px) scale(0.5)`, opacity: 0 }
            ], { duration: 260, easing: 'ease-in', fill: 'forwards' });
        }
        if (to) await fly(flyer, now, to, size, { ms: HOME_MS, turns: -1 });
        else {
            flyer.style.transform = `translate(${now.left}px, ${now.top}px) scale(${now.width / size})`;
            if (!still) await settled(flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }), 220);
        }
        if (!container.isConnected) return;
        drop();
        if (home) welcomeHome(home);
    }

    /** A door: the card steps out of the way and the window opens above whatever was there. */
    const openDoor = async (door) => {
        void close();
        try {
            if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
            await door();
            liftDoorWindows(layer);
        } catch (err) {
            console.error('Hero Stage door failed to open:', err);
            const { showToast } = await import('../effects.js');
            showToast('That page could not be opened. Please try again.', 'error');
        }
    };
    const DOORS = {
        vault: () => import('../modals/index.js').then((m) => m.openTrophyRoomModal(studentId)),
        stats: () => openHeroView(studentId),
        skills: () => openSkillTreeModal(studentId),
        folio: () => import('../modals/studentAnalytics.js').then((m) => m.openStudentAnalyticsModal(studentId)),
        familiar: () => openFamiliarStatsOverlay(studentId)
    };

    function onKey(e) {
        if (document.querySelector('.icu-overlay, .iur-overlay')) return;
        if (e.key === 'Escape') {
            e.stopPropagation();
            e.preventDefault();
            void close();
        } else if (e.key === 'Tab') {
            const stops = [...container.querySelectorAll('button')].filter((b) => b.offsetWidth);
            if (!stops.length) return;
            const i = stops.indexOf(document.activeElement);
            e.preventDefault();
            stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
        }
    }
    window.addEventListener('keydown', onKey, true);

    container.addEventListener('click', (e) => {
        e.stopPropagation();
        if (stage.closing) return;
        if (!e.target.closest('.hs-card, .hs-flyer')) { void close(); return; }

        const action = e.target.closest('[data-hs-action]')?.dataset.hsAction;
        if (action === 'close') { void close(); return; }
        if (action && DOORS[action] && studentId) { playSound('click'); void openDoor(DOORS[action]); return; }

        const zoomEl = e.target.closest('[data-hs-zoom]');
        if (!zoomEl || !studentId) return;
        const index = parseInt(zoomEl.dataset.hsZoom, 10);
        const item = (state.get('allStudentScores') || []).find((s) => s.id === studentId)?.inventory?.[index];
        if (!item) return;
        showInventoryItemDetail(item, {
            studentId,
            index,
            from: zoomEl,
            // After a relic is used, the card's stars, spells and satchel catch up.
            onUsed: () => {
                const body = container.querySelector('[data-hs-body]');
                if (!body || stage.closing) return;
                body.innerHTML = stageView.renderHeroStageBodyHtml(buildStageBody(studentId));
                body.classList.add('is-refreshed');
            },
        });
    });
}
