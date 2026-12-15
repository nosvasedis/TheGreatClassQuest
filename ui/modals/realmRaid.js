// ui/modals/realmRaid.js — the Raid Hall (a JRPG boss battle) and the victory moment (Realm Raid).
// Opens over any screen, the projector included. Follows the live raid view from
// features/realmRaid.js: when new stars arrive, each class casts its league's skill at the shield.
// Markup is in realmRaidView.mjs; rules in features/realmRaidCore.mjs; words and jobs in
// features/realmRaidBattle.mjs; music and sounds in features/realmRaidAudio.js.
import '../../styles/realm_raid.css';
import * as state from '../../state.js';
import { playSound } from '../../audio.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { getRaidView, subscribeRaid, revealRaidHero, currentRaid, buildRaidView, ensureRaidLogs, raidViewById, raidOptions } from '../../features/realmRaid.js';
import { owedRaidRewards, raidsOfYear, raidOn, raidOutcome } from '../../features/realmRaidCore.mjs';
import { hallHtml, howItWorksHtml, victoryHtml, raidClasses } from './realmRaidView.mjs';
import { clashHtml } from '../../features/realmRaidClash.mjs';
import { classArt, strikeArts, isBigHit, caption } from '../../features/realmRaidBattle.mjs';
import { startRaidMusic, stopRaidMusic, setRaidMusicMode, raidMusicOn, setRaidMusicOn, playRaidSfx } from '../../features/realmRaidAudio.js';
import { faceHtml } from './classTools.js';
import { heroBattle, bandHeroes } from '../../features/realmRaidHeroes.mjs';
import { spotlightFormation } from '../../features/realmRaidParty.mjs';

const HALL_ID = 'realm-raid-hall';
const VICTORY_ID = 'realm-raid-victory';
const MAX_BOLTS = 8;

let hall = null; // { root, unsub, focusId, last, revealing, heroCard, onKey, onResize, intro }
let comboMod = null; // ./realmRaidCombo.js once loaded (the opening attack)
let comboToken = 0;

/**
 * The chosen class's attack (its hero arts strike the shield, with sound): when the hall opens and
 * when a class is picked. Lazy; a newer call or closing the hall cancels it.
 */
function startCombo({ delay = 0, short = false, all = false } = {}) {
    if (!hall) return;
    const token = ++comboToken;
    import('./realmRaidCombo.js').then((mod) => {
        comboMod = mod;
        if (!hall || token !== comboToken || hall.menu || hall.root.querySelector('.rr-help')) return;
        const view = hall.view();
        const classId = hall.focusId;
        if (!view || !classId) return;
        const today = hall.now ? hall.now() : new Date();
        // The hero battle: every hero of the class who struck today (else on the latest raid day)
        // takes a turn. On this device, heroes already watched sit out unless asked again (`all`).
        let battle = null;
        if (view.raid.phase === 'active') {
            const heroes = hall.heroes ? hall.heroes(view, classId) : heroesOf(classId);
            battle = heroBattle(view, classId, { today, heroes, all: true });
            if (battle && !all) battle = heroBattle(view, classId, { today, heroes, all: false, seen: readBattleSeen(view, classId, battle.day) });
        }
        const onSeen = battle ? (turn) => saveBattleSeen(view, classId, battle.day, turn) : null;
        // On open (and a class picked) the projector run; the ⚔️ button plays every hero's own turn.
        mod.playRaidCombo({ host: hall.root, view, classId, lite: hall.lite, still: reducedMotion(), delay, short: short || Boolean(battle), today, battle: battle?.turns?.length ? battle : null, onSeen, mode: all ? 'full' : 'parade' });
    }).catch((error) => console.warn('Realm Raid attack failed:', error));
}

const BATTLE_SEEN = 'gcq.raidBattle.v1';

function readBattleSeen(view, classId, day) {
    try { return JSON.parse(localStorage.getItem(`${BATTLE_SEEN}.${view.raid.raidId}.${classId}.${day}`) || '{}') || {}; } catch { return {}; }
}

function saveBattleSeen(view, classId, day, turn) {
    const seen = readBattleSeen(view, classId, day);
    seen[turn.studentId] = Math.max(Number(seen[turn.studentId]) || 0, turn.stars);
    try { localStorage.setItem(`${BATTLE_SEEN}.${view.raid.raidId}.${classId}.${day}`, JSON.stringify(seen)); } catch { /* private mode */ }
}

/** A class's students as heroes: short unique names, avatars, hero classes. */
function heroesOf(classId) {
    const list = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    const names = shortNames(list);
    return Object.fromEntries(list.map((s, i) => [s.id, { id: s.id, name: names[i].name, avatar: s.avatar || '', heroClass: s.heroClass || '' }]));
}

/** The heroes each class shows on the field (its stars leaders first), when its students are known. */
function bandsFor(view) {
    const byHero = view.tally?.byHero || {};
    return Object.fromEntries(view.rows.map((r) => {
        const list = Object.values(heroesOf(r.classId));
        return [r.classId, list.length ? bandHeroes(list, byHero, 3) : null];
    }));
}

function stopCombo() {
    comboToken++;
    comboMod?.stopRaidCombo();
}

function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function isLite() {
    return detectLowPowerTier() || reducedMotion();
}

/** The class the hall features: the header's class, else the teacher's first class in the raid. */
function pickFocus(view) {
    const selected = state.get('globalSelectedClassId');
    if (selected && view.rows.some((r) => r.classId === selected)) return selected;
    return view.rows.find((r) => r.own && r.share > 0)?.classId
        || view.rows.find((r) => r.share > 0)?.classId || '';
}

function heroCardFor(view, classId) {
    const row = view.rows.find((r) => r.classId === classId);
    const hero = row?.receipt?.hero;
    if (!hero) return null;
    if (hero.none) return { none: true };
    const student = (state.get('allStudents') || []).find((s) => s.id === hero.studentId);
    return {
        ...hero,
        name: student?.name || 'Our hero',
        faceHtml: faceHtml({ id: hero.studentId, name: student?.name, avatar: student?.avatar }, 'ct-face rr-hero__face')
    };
}

function canRevealFor(view, classId) {
    const row = view.rows.find((r) => r.classId === classId);
    if (!row?.own || state.get('currentUserRole') !== 'teacher') return false;
    return owedRaidRewards({ status: view.status, classRow: row, receipt: row.receipt, raid: view.raid, today: new Date() }).heroReady;
}

/** Short names that stay unique inside one class: "Maria", or "Maria P." when two share it. */
export function shortNames(students = []) {
    const first = (s) => String(s?.name || '').trim().split(/\s+/)[0] || 'Hero';
    const counts = {};
    students.forEach((s) => { counts[first(s)] = (counts[first(s)] || 0) + 1; });
    return students.map((s) => {
        const parts = String(s?.name || '').trim().split(/\s+/);
        const name = counts[first(s)] > 1 && parts[1] ? `${first(s)} ${parts[1][0]}.` : first(s);
        return { id: s.id, name, fullName: s.name || name, heroClass: s.heroClass || '' };
    });
}

/** Every hero of a class, with the stars they sent at the shield this raid. */
function rosterFor(view, classId) {
    if (!classId) return [];
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const byHero = view.tally?.byHero || {};
    return shortNames(students).map((h) => ({ ...h, stars: Number(byHero[h.id]?.stars) || 0 }));
}

/** The year's three raids for the top bar: won, held, now, or still to come. */
function yearFor(view) {
    const classes = state.get('allSchoolClasses') || [];
    const now = new Date();
    return raidsOfYear(view.raid.start, raidOptions()).map((window) => {
        const raid = raidOn(window, now);
        let stateWord = 'soon';
        if (window.raidId === view.raid.raidId && raid.phase !== 'herald') {
            stateWord = raid.phase === 'active' ? 'live' : raidOutcome({ status: view.status });
        } else if (raid.phase === 'active') stateWord = 'live';
        else if (raid.phase !== 'herald') stateWord = raidOutcome({ receipts: classes.map((c) => c.realmRaids?.[window.raidId]) });
        return { raidId: window.raidId, season: window.season, start: window.start, state: stateWord };
    });
}

function render(view) {
    if (!hall || !view) return;
    const focusId = hall.focusId || pickFocus(view);
    hall.focusId = focusId;
    const heroCard = hall.heroCard || heroCardFor(view, focusId);
    const intro = hall.intro;
    hall.intro = false;
    hall.root.innerHTML = hallHtml(view, {
        focusId,
        heroCard,
        canReveal: !heroCard && !hall.revealing && canRevealFor(view, focusId),
        lite: hall.lite,
        roster: hall.roster ? hall.roster(view, focusId) : rosterFor(view, focusId),
        year: hall.year ? hall.year(view) : yearFor(view),
        now: hall.now ? hall.now() : new Date(),
        intro,
        musicOn: raidMusicOn(),
        menu: Boolean(hall.menu),
        bands: hall.bands ? hall.bands(view) : bandsFor(view)
    });
    if (hall.last) {
        animateHp(hall.last, view);
        strike(hall.last, view, { lite: hall.lite });
    }
    // The "Round N" banner plays once per round, not on every new star.
    // (When the hall opens, the clash's title says it instead.)
    const banner = hall.root.querySelector('.rr-fieldbanner.is-round b') || hall.root.querySelector('.rr-clash__title b');
    if (banner) {
        const seen = `${view.raid.raidId}:${banner.textContent}`;
        if (hall.roundSeen === seen) banner.closest('.rr-fieldbanner')?.remove();
        hall.roundSeen = seen;
    }
    layoutParty();
    followPointer();
    if (intro) setTimeout(() => hall?.root.querySelector('.rr-clash--open')?.remove(), 2400);
    syncMusic(view);
    hall.last = view;
}

/** The boss HP bar drops from where it was (the white "ghost" follows a moment later). */
function animateHp(before, after) {
    const was = before.status.hp ? Math.max(0, before.status.hp - before.status.dealt) / before.status.hp : 1;
    const now = after.status.hp ? Math.max(0, after.status.hp - after.status.dealt) / after.status.hp : 1;
    if (Math.abs(was - now) < 0.0001) return;
    const bars = hall.root.querySelectorAll('.rr-hp__fill, .rr-hp__ghost');
    bars.forEach((bar) => {
        bar.style.transition = 'none';
        bar.style.setProperty('--p', was.toFixed(4));
    });
    void hall.root.offsetWidth;
    requestAnimationFrame(() => bars.forEach((bar) => {
        bar.style.transition = '';
        bar.style.setProperty('--p', now.toFixed(4));
    }));
}

/**
 * The party fits its real box: the view lays the classes out for a wide field; here the formation
 * is worked out again for the field's true shape (a phone's field is tall and narrow), and names
 * hide when the heroes stand too small to read them.
 */
function layoutParty() {
    const party = hall?.root.querySelector('.rr-party');
    if (!party) return;
    const box = party.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const units = [...party.querySelectorAll('.rr-unit')];
    const band = box.width >= 480;
    party.classList.toggle('is-solo', !band);
    const focusIdx = Math.max(0, units.findIndex((u) => u.classList.contains('is-focus')));
    const spots = spotlightFormation(units.length, focusIdx, { aspect: box.width / box.height, band });
    units.forEach((unit, i) => {
        const spot = spots[i];
        unit.style.left = `${spot.x}%`;
        unit.style.top = `${spot.y}%`;
        unit.style.setProperty('--h', spot.h);
        unit.style.setProperty('--d', (spot.y / 100).toFixed(3));
        unit.style.zIndex = spot.z;
        unit.classList.toggle('is-spotlight', Boolean(spot.spotlight));
        unit.classList.toggle('is-ally', !spot.spotlight);
    });
    const allies = spots.filter((s) => !s.spotlight);
    const row = allies.length ? allies.filter((s) => Math.abs(s.y - allies[0].y) < 3) : spots;
    const pitch = row.length > 1 ? Math.abs(row[1].x - row[0].x) * box.width / 100 : box.width * 0.35;
    party.style.setProperty('--rr-pitch', `${Math.max(76, pitch - 4).toFixed(0)}px`);
    party.classList.toggle('is-tiny', allies.length > 14 && pitch < 60);
}

/**
 * The camera follows the mouse a little: each layer of the place moves by a different amount, so
 * the field has depth. Only with a mouse, and never on the lite tier.
 */
function followPointer() {
    const field = hall?.root.querySelector('.rr-field');
    if (!field || hall.lite || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    const host = hall.root;
    host.onpointermove = (event) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const f = host.querySelector('.rr-field');
            if (!f) return;
            const r = f.getBoundingClientRect();
            const x = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1));
            const y = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1));
            f.style.setProperty('--px', x.toFixed(3));
            f.style.setProperty('--py', y.toFixed(3));
        });
    };
}

/** The music follows the fight: calm before and after, the battle theme, a bright one once broken. */
function syncMusic(view) {
    const { raid, status } = view;
    const mode = raid.phase === 'active' ? (status.broken ? 'triumph' : 'battle') : (raid.phase === 'herald' ? 'calm' : (status.broken ? 'triumph' : 'calm'));
    if (hall.musicSeason === raid.season.id) { setRaidMusicMode(mode); return; }
    hall.musicSeason = raid.season.id;
    startRaidMusic(raid.season.id, mode, { lite: hall.lite });
}

/**
 * Stars that arrived since the last render: each class that struck casts its league's skill. The
 * skill flies from its row in the alliance to its shard, the boss flinches, the number pops.
 */
/** Plays a one-off class on an element again from the start (the camera push, the shake). */
function kick(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el[`_${cls}`]);
    el[`_${cls}`] = setTimeout(() => el.classList.remove(cls), ms);
}

function strike(before, after, { lite = false } = {}) {
    const prev = new Map(before.rows.map((r) => [r.classId, r.stars]));
    const gains = after.rows
        .map((r) => ({ id: r.classId, gain: r.stars - (prev.get(r.classId) || 0) }))
        .filter((g) => g.gain > 0)
        .slice(0, MAX_BOLTS);
    if (!gains.length) return;
    const root = hall.root;
    const host = root.querySelector('.rr-hall');
    const box = host.getBoundingClientRect();
    const arena = root.querySelector('.rr-arena');
    const layer = root.querySelector('.rr-dmg-layer');
    const flash = root.querySelector('.rr-flash');
    const byId = new Map(after.rows.map((r) => [r.classId, r]));
    const travel = lite ? 0 : 650;
    const tier = ['young', 'senior'].find((t) => host.classList.contains(`rr-tier--${t}`)) || 'mid';
    const cast = root.querySelector('.rr-cast');
    const gap = lite ? 500 : 900;
    gains.forEach(({ id, gain }, i) => {
        const row = byId.get(id);
        // The art of the stars just earned (a Respect star strikes as a Guardian's Bulwark), else the class's own.
        const was = before.tally?.byClassReason?.[id] || {};
        const now = after.tally?.byClassReason?.[id] || {};
        const gained = Object.fromEntries(Object.entries(now).map(([r, n]) => [r, n - (Number(was[r]) || 0)]));
        const job = strikeArts(gained)[0]?.art || classArt(row);
        const from = root.querySelector(`.rr-unit[data-banner="${CSS.escape(id)}"]`) || root.querySelector(`.rr-ally__row[data-banner="${CSS.escape(id)}"]`);
        const to = root.querySelector(`[data-shard="${CSS.escape(id)}"]`) || root.querySelector('.rr-stage__shield');
        const big = isBigHit(gain, row?.share ? row.share / 2 : 0);
        const start = i * gap;
        setTimeout(() => {
            if (!from?.isConnected) return;
            from.classList.remove('is-acting');
            // The band member whose art this is steps out to strike (else the one in front).
            const heroes = [...from.querySelectorAll('.rr-unit__sprite')].filter((h) => h.getClientRects().length);
            const striker = heroes.find((h) => h.dataset.sprite === job.sprite) || from.querySelector('.rr-unit__sprite--0') || heroes[0];
            heroes.forEach((h) => h.classList.toggle('is-striker', h === striker));
            striker?.style.setProperty('--strike', job.color);
            void from.offsetWidth;
            from.classList.add('is-acting');
            setTimeout(() => { from.classList.remove('is-acting'); striker?.classList.remove('is-striker'); }, 1400);
            if (!lite) kick(root.querySelector('.rr-field'), 'is-cam', 1150);
            if (cast) {
                cast.innerHTML = '';
                const line = document.createElement('div');
                line.className = 'rr-cast__line';
                line.style.setProperty('--art', job.color);
                const icon = document.createElement('span');
                icon.textContent = job.icon;
                const name = document.createElement('small');
                name.textContent = row?.name || '';
                line.append(icon, document.createTextNode(` ${job.art}! `), name);
                cast.appendChild(line);
            }
            if (!lite && to) {
                const a = from.getBoundingClientRect();
                const b = to.getBoundingClientRect();
                const orb = document.createElement('span');
                orb.className = 'rr-skill';
                orb.textContent = job.icon;
                orb.style.setProperty('--art', job.color);
                const x0 = a.left + a.width * 0.85;
                const y0 = a.top + a.height * 0.4;
                orb.style.left = `${x0 - box.left - 20}px`;
                orb.style.top = `${y0 - box.top - 20}px`;
                host.appendChild(orb);
                const dx = b.left + b.width / 2 - x0;
                const dy = b.top + b.height / 2 - y0;
                const anim = orb.animate([
                    { transform: 'translate(0, 0) scale(.4)', opacity: 0 },
                    { transform: 'translate(0, 0) scale(1.3)', opacity: 1, offset: 0.12 },
                    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(1.15) rotate(200deg)`, opacity: 1, offset: 0.55 },
                    { transform: `translate(${dx}px, ${dy}px) scale(.9) rotate(360deg)`, opacity: 1 }
                ], { duration: travel, delay: 180, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
                anim.onfinish = () => orb.remove();
            }
        }, start);
        setTimeout(() => {
            if (!layer?.isConnected) return;
            const pop = document.createElement('span');
            pop.className = `rr-dmg${big ? ' is-big' : ''}`;
            pop.style.setProperty('--art-deep', job.deep);
            const b = to?.getBoundingClientRect();
            const lb = layer.getBoundingClientRect();
            // Just outside the shield's rim, in line with the shard that was hit: each class's number
            // pops on its own side of the shield, so numbers never pile up or cover the core.
            const shieldBox = root.querySelector('.rr-stage__shield')?.getBoundingClientRect();
            let px = 75;
            let py = 55;
            if (b && shieldBox?.width) {
                const cx = shieldBox.left + shieldBox.width / 2;
                const cy = shieldBox.top + shieldBox.height / 2;
                const ang = Math.atan2(b.top + b.height / 2 - cy, b.left + b.width / 2 - cx) || -Math.PI / 2;
                const r = shieldBox.width * 0.5 + 18 + (i % 2) * 22;
                px = ((cx + Math.cos(ang) * r - lb.left) / lb.width) * 100;
                py = ((cy + Math.sin(ang) * r - lb.top) / lb.height) * 100;
            } else if (b) {
                px = ((b.left + b.width / 2 - lb.left) / lb.width) * 100;
                py = ((b.top + b.height / 2 - lb.top) / lb.height) * 100;
            }
            pop.style.setProperty('--x', `${Math.min(96, Math.max(4, px)).toFixed(1)}%`);
            pop.style.setProperty('--y', `${Math.min(94, Math.max(6, py)).toFixed(1)}%`);
            pop.textContent = `${Math.round(gain * 2) / 2}`;
            if (big) {
                const word = document.createElement('small');
                word.textContent = caption('big', tier);
                pop.appendChild(word);
            }
            layer.appendChild(pop);
            setTimeout(() => pop.remove(), 1400);
            if (!lite && b) {
                const burst = document.createElement('span');
                burst.className = 'rr-burst';
                burst.style.setProperty('--art', job.color);
                burst.style.left = `${b.left + b.width / 2 - box.left}px`;
                burst.style.top = `${b.top + b.height / 2 - box.top}px`;
                host.appendChild(burst);
                setTimeout(() => burst.remove(), 520);
                // Stars burst off the shard in the art's colour.
                const sparks = document.createElement('span');
                sparks.className = 'rr-sparks';
                sparks.style.setProperty('--art', job.color);
                sparks.style.left = burst.style.left;
                sparks.style.top = burst.style.top;
                for (let k = 0; k < (big ? 10 : 7); k++) {
                    const star = document.createElement('i');
                    star.textContent = '✦';
                    star.style.setProperty('--a', `${Math.round((360 / (big ? 10 : 7)) * k + i * 17)}deg`);
                    star.style.setProperty('--r', `${(big ? 5.5 : 4) + (k % 3) * 0.8}rem`);
                    sparks.appendChild(star);
                }
                host.appendChild(sparks);
                setTimeout(() => sparks.remove(), 900);
                to.classList?.add('is-hit');
                setTimeout(() => to.classList?.remove('is-hit'), 600);
            }
            if (big && !lite) kick(root.querySelector('.rr-field'), 'is-shake', 420);
            arena?.classList.remove('is-struck');
            void arena?.offsetWidth;
            arena?.classList.add('is-struck');
            if (flash && !lite) {
                flash.classList.remove('is-on');
                void flash.offsetWidth;
                flash.classList.add('is-on');
            }
            playRaidSfx('hit', { big });
        }, start + travel + 180);
    });
    if (!before.status.broken && after.status.broken) {
        setTimeout(() => playRaidSfx('shatter'), gains.length * gap + travel + 300);
    }
}

function onClick(event) {
    const target = event.target;
    if (target.closest('[data-rr-close]')) { closeRaidHall(); return; }
    if (target.closest('[data-rr-menu]')) { setMenu(true); return; }
    if (target.closest('[data-rr-menu-close]') || target.classList.contains('rr-sheet')) { setMenu(false); return; }
    const step = target.closest('[data-rr-step]');
    if (step) { stepClass(Number(step.dataset.rrStep) || 1); return; }
    if (target.closest('[data-rr-music]')) { toggleMusic(); return; }
    if (target.closest('[data-rr-story]')) { watchStory(); return; }
    if (target.closest('[data-rr-battle]')) { stopCombo(); startCombo({ delay: 150, all: true }); return; }
    if (target.closest('[data-rr-help]')) { hall.menu = false; hall.root.querySelector('.rr-sheet')?.remove(); openHelp(); return; }
    if (target.closest('[data-rr-help-close]') || target.classList.contains('rr-help')) { hall.root.querySelector('.rr-help')?.remove(); return; }
    const other = target.closest('[data-rr-raid]');
    if (other) {
        if (other.dataset.rrRaid !== hall.view()?.raid?.raidId) openRaidHall({ raidId: other.dataset.rrRaid, focusId: hall.focusId, keepSound: true });
        else setMenu(false);
        return;
    }
    const banner = target.closest('[data-banner]');
    if (banner) { focusClass(banner.dataset.banner); return; }
    if (target.closest('[data-rr-reveal]')) revealHero();
}

/** "Watch the story": the focused class's film again (its opening, or the raid's ending). */
function watchStory() {
    const view = hall?.view();
    const classId = hall?.focusId;
    if (!view || !classId) return;
    const selected = state.get('globalSelectedClassId');
    closeRaidHall();
    import('../../features/raidCutscenes.js')
        .then(({ replayCutscene }) => {
            if (state.get('globalSelectedClassId') !== selected) return false;
            return replayCutscene(view, classId, { selected });
        })
        .catch((error) => console.warn('Realm Raid story failed:', error));
}

/** Picks a class to feature (a row of the alliance): its window, its words, its heroes. */
function focusClass(classId) {
    if (!classId || classId === hall.focusId) return;
    hall.focusId = classId;
    hall.heroCard = null;
    stopCombo();
    playRaidSfx('cursor');
    render(hall.view());
    startCombo({ delay: 250, short: true });
}

/** The previous or next class on the card (youngest league first, as on the field from back to front). */
function stepClass(dir) {
    const list = raidClasses(hall.view()).map((r) => r.classId);
    if (!list.length) return;
    const at = Math.max(0, list.indexOf(hall.focusId));
    focusClass(list[(at + dir + list.length) % list.length]);
}

/** Opens or closes the menu sheet (the year's raids, the guilds, the hero arts, music, how to play). */
function setMenu(open) {
    if (!hall) return;
    hall.menu = open;
    if (open) stopCombo();
    playRaidSfx(open ? 'open' : 'cursor');
    render(hall.view());
    if (open) hall.root.querySelector('.rr-sheet [data-rr-menu-close]')?.focus({ preventScroll: true });
    else hall.root.querySelector('[data-rr-menu]')?.focus({ preventScroll: true });
}

function toggleMusic() {
    const on = !raidMusicOn();
    setRaidMusicOn(on);
    const btn = hall.root.querySelector('[data-rr-music]');
    btn?.classList.toggle('is-off', !on);
    btn?.setAttribute('aria-pressed', String(on));
    if (on) {
        hall.musicSeason = '';
        syncMusic(hall.view());
    }
}

function openHelp() {
    const view = hall.view();
    stopCombo();
    playRaidSfx('open');
    hall.root.querySelector('.rr-help')?.remove();
    hall.root.querySelector('.rr-hall')?.insertAdjacentHTML('beforeend', howItWorksHtml(view));
}

async function revealHero() {
    const view = hall.view();
    const classId = hall.focusId;
    if (!view || hall.revealing) return;
    hall.revealing = true;
    render(view);
    try {
        await revealRaidHero(classId, view);
        // The receipt arrives through the class listener; show it now from the saved one.
        const fresh = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
        const hero = fresh?.realmRaids?.[view.raid.raidId]?.hero;
        if (hero) {
            const row = view.rows.find((r) => r.classId === classId);
            if (row) row.receipt = { ...(row.receipt || {}), hero };
        }
        hall.heroCard = heroCardFor(view, classId);
        playRaidSfx('chest', { step: 2 });
        playSound('hero_fanfare');
    } catch (error) {
        console.warn('Raid Hero reveal failed:', error);
        import('../effects.js').then(({ showToast }) => showToast('The Raid Hero could not be chosen. Try again in a moment.', 'error'));
    } finally {
        hall.revealing = false;
        render(hall.view());
        hall.root.querySelector('.rr-hero')?.classList.add('is-new');
    }
}

/**
 * Opens the Raid Hall on the live raid. `view` (and `focusId`) let the preview page open it on a
 * made-up raid. Returns false when no raid is near.
 */
export async function openRaidHall({ view: given = null, focusId = '', raidId = '', keepSound = false, roster = null, year = null, now = null, heroes = null, bands = null } = {}) {
    // A raid other than the live one (from the Calendar or the year's medallions): a still view.
    if (!given && raidId && raidId !== (getRaidView()?.raid?.raidId || currentRaid()?.raidId)) {
        given = await raidViewById(raidId);
        if (!given) return false;
    }
    let source = () => given || getRaidView();
    if (!source()) {
        const raid = currentRaid();
        if (!raid) {
            import('../effects.js').then(({ showToast }) => showToast('No Realm Raid this week. Eldhorn visits three school weeks a year: mid-December, the week before Clean Monday, and the first week of June.', 'info', 6000));
            return false;
        }
        await ensureRaidLogs(raid);
        const built = buildRaidView(raid);
        source = () => given || getRaidView() || built;
    }
    closeRaidHall({ instant: keepSound });
    const root = document.createElement('div');
    root.id = HALL_ID;
    root.className = 'rr-host';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'rr-hall-title');
    document.body.appendChild(root);
    hall = { root, focusId, last: null, revealing: false, heroCard: null, lite: isLite(), view: source, roster, year, now, heroes, bands, intro: !keepSound && !reducedMotion(), musicSeason: '' };
    hall.onKey = (event) => {
        if (event.key === 'Escape') {
            if (root.querySelector('.rr-help')) root.querySelector('.rr-help').remove();
            else if (root.querySelector('.rr-sheet')) setMenu(false);
            else closeRaidHall();
            return;
        }
        if (root.querySelector('.rr-help, .rr-sheet')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '')) return;
            event.preventDefault();
            stepClass(event.key === 'ArrowRight' ? 1 : -1);
        }
    };
    document.addEventListener('keydown', hall.onKey);
    hall.onResize = () => { cancelAnimationFrame(hall?.resizeFrame); if (hall) hall.resizeFrame = requestAnimationFrame(layoutParty); };
    window.addEventListener('resize', hall.onResize);
    root.addEventListener('click', onClick);
    hall.unsub = given ? () => {} : subscribeRaid((view) => { if (view) render(view); });
    render(source());
    if (keepSound) root.classList.add('is-open', 'is-swap');
    else requestAnimationFrame(() => root.classList.add('is-open'));
    if (keepSound) playRaidSfx('cursor');
    else if (root.querySelector('.rr-clash--open')) {
        // The sword and shield meet at .5s; the curtain splits and Eldhorn appears at 1.15s.
        setTimeout(() => playRaidSfx('whoosh'), 120);
        setTimeout(() => playRaidSfx('clash'), 470);
        setTimeout(() => playRaidSfx('appear', { soft: true }), 1150);
    } else setTimeout(() => playRaidSfx('appear'), hall.lite ? 200 : 650);
    // The chosen class attacks once the title card has wiped away.
    startCombo({ delay: keepSound ? 300 : (reducedMotion() ? 600 : 2300) });
    return true;
}

export function closeRaidHall({ instant = false } = {}) {
    if (!hall) return;
    stopCombo();
    hall.unsub?.();
    document.removeEventListener('keydown', hall.onKey);
    window.removeEventListener('resize', hall.onResize);
    const { root, lite } = hall;
    hall = null;
    if (!instant) stopRaidMusic();
    if (instant) { root.remove(); return; }
    // The curtain slams shut and the sword and shield cross once more, then the hall fades.
    const inside = root.querySelector('.rr-hall');
    if (inside && !reducedMotion()) {
        root.classList.add('is-closing');
        inside.querySelector('.rr-clash')?.remove();
        inside.insertAdjacentHTML('beforeend', clashHtml(inside.className.match(/rr-hall--(\w+)/)?.[1] || 'winter', { mode: 'close', lite }));
        setTimeout(() => playRaidSfx('clash', { close: true }), 280);
        setTimeout(() => root.classList.remove('is-open'), 520);
        setTimeout(() => root.remove(), 800);
        return;
    }
    root.classList.remove('is-open');
    setTimeout(() => root.remove(), 260);
}

/** Re-renders the open hall on a new view (the preview page uses it to show live hits). */
export function rerenderRaidHall(view) {
    if (!hall || !view) return;
    hall.view = () => view;
    render(view);
}

export function isRaidHallOpen() {
    return Boolean(hall);
}

/** The shield breaks: a short full-screen moment, then the spoils. Plays once per device. */
export function playRaidVictory(view, { legendary = false, autoCloseMs = 22000 } = {}) {
    document.getElementById(VICTORY_ID)?.remove();
    const host = document.createElement('div');
    host.id = VICTORY_ID;
    host.className = 'rr-host rr-host--victory';
    host.innerHTML = victoryHtml(view, { legendary, lite: isLite() });
    stopRaidMusic({ fade: 0.3 });
    document.body.appendChild(host);
    requestAnimationFrame(() => host.classList.add('is-open'));
    const lite = isLite();
    setTimeout(() => playRaidSfx('shatter'), lite ? 700 : 1050);
    setTimeout(() => playRaidSfx('fanfare', { legendary }), lite ? 1400 : 2400);
    [0, 1, 2].forEach((i) => setTimeout(() => playRaidSfx('chest', { step: i }), (lite ? 5000 : 5750) + i * 300));
    let closer = null;
    const close = () => {
        clearTimeout(closer);
        document.removeEventListener('keydown', onKey);
        host.classList.remove('is-open');
        setTimeout(() => host.remove(), 300);
    };
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    host.addEventListener('click', (event) => {
        if (event.target.closest('[data-rr-victory-close]')) close();
        if (event.target.closest('[data-rr-open-hall]')) { close(); openRaidHall(); }
    });
    if (autoCloseMs) closer = setTimeout(close, autoCloseMs);
    return close;
}
