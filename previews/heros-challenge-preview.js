// Dev-only: the whole Hero's Challenge tab, drawn by the app's own code for made-up heroes. No Firebase.
//   /heros-challenge-preview.html?case=full|ties|crowd|empty|noclass|prejunior|sealed|names|league|replay|new
//     [&time=22:30][&lite=1]
//   /heros-challenge-preview.html?sheet=badges|pets|chips      every class and level, every familiar, every chip
import * as state from '../state.js';
import { appHTML } from '../templates/app/index.js';
import { applySkyReading } from '../features/skyWeatherStage.js';
import { paintHeaderDateTime } from '../ui/headerClock.js';
import { setQuestHeaderLeague } from '../ui/tabs/questHeader.mjs';
import * as constants from '../constants.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { FAMILIAR_TYPES, renderFamiliarSprite } from '../features/familiars.js';
import { getFamiliarPresets } from '../features/familiarForge.mjs';
import { FAMILIAR_STAGE_BOND } from '../features/familiarProgression.mjs';
import { HERO_SKILL_TREE } from '../features/heroSkillTree.js';
import * as standings from '../ui/tabs/heroStandings.js';
import '../styles/league_controls.css';
import '../styles/quest_header.css';
import '../styles/hero_board.css';

const q = new URLSearchParams(location.search);
const show = q.get('case') || 'full';
const $ = (id) => document.getElementById(id);
const CLASSES = ['Guardian', 'Sage', 'Paladin', 'Artificer', 'Scholar', 'Vanguard', 'Nomad', 'Patron'];
const SPECIES = Object.keys(FAMILIAR_TYPES);
const GUILDS = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
const REASONS = ['teamwork', 'creativity', 'respect', 'focus', 'scholar_s_bonus', 'story_weaver', 'torn_map', 'round_table', 'vanishing_hoard', 'welcome_back', 'teacher_boon', 'pathfinder_map'];
const pet = (i, level) => {
    const typeId = SPECIES[i % SPECIES.length]; const presets = getFamiliarPresets(typeId);
    return { typeId, state: level ? 'alive' : 'egg', level, seenLevel: level, name: '', starsWhenPurchased: 0, bond: { banked: 0, anchor: 0, year: '2026-27' }, look: { v: 1, preset: presets[(i * 7) % presets.length].id, seed: 4242 + i * 7919 } };
};
// Drawn faces, so no real child is ever on this page.
const face = (i) => {
    const skin = ['#f6c9a0', '#eab58a', '#d99c6c', '#f9d9bd'][i % 4]; const hair = ['#4b2a1a', '#8a4b20', '#20180f', '#c98a34', '#6b3420'][i % 5]; const back = ['#bfe3ff', '#ffe1b8', '#d6f3c9', '#f5cfe6', '#dcd2ff'][i % 5];
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${back}"/><ellipse cx="50" cy="104" rx="36" ry="28" fill="${['#e4574f', '#3f86c8', '#43a06b', '#8c61c4'][i % 4]}"/><circle cx="50" cy="46" r="30" fill="${hair}"/><ellipse cx="50" cy="52" rx="23" ry="26" fill="${skin}"/><path d="M26 46C30 24 70 22 74 46 62 40 52 34 46 32 42 40 34 44 26 46Z" fill="${hair}"/><circle cx="41" cy="53" r="3" fill="#3a2418"/><circle cx="59" cy="53" r="3" fill="#3a2418"/><path d="M42 64q8 7 16 0" fill="none" stroke="#a8523f" stroke-width="3" stroke-linecap="round"/></svg>`)}`;
};

document.documentElement.classList.toggle('gcq-perf-low', q.has('lite'));
if (q.has('lite')) document.documentElement.dataset.wxLite = '1';

const [{ heroRankBadgeHtml }] = await Promise.all([import('../ui/heroRankBadge.mjs'), import('../styles/hero_board.css'), import('../styles/hero_ranks.css')]);
if (q.has('sheet')) {
    document.body.classList.toggle('night-mode', q.has('night'));
    const at = (cls, level, legend = '') => {
        const tree = HERO_SKILL_TREE[cls];
        return { cls, aura: tree.auraColor, title: level ? tree.titles[level - 1] : cls, level, maxLevel: tree.titles.length, perk: '+10 Gold', next: tree.titles[level] || '', legend };
    };
    const sheet = {
        badges: () => CLASSES.map((cls) => `<div style="display:flex;align-items:center;gap:14px;padding:3px 8px"><b style="width:80px">${cls}</b>${[...HERO_SKILL_TREE[cls].titles, 'Legend', ''].map((_, l, all) => { const hc = l > HERO_SKILL_TREE[cls].titles.length ? at(cls, l - 1, 'Legend') : at(cls, l); return `<span style="display:inline-flex;align-items:end">${heroRankBadgeHtml(hc).replace('style="', 'style="--hrb:3.5rem;')}${heroRankBadgeHtml(hc).replace('style="', 'style="--hrb:6rem;')}</span>`; }).join('')}</div>`).join(''),
        pets: () => SPECIES.map((_, i) => `<ol style="display:inline-flex;gap:10px;padding:6px;margin:0">${[0, 1, 2, 3, 4, 5].map((l) => `<li class="hcs-row" style="--hcs-accent:${['#dc2626', '#a16207', '#2563eb', '#ea580c'][i % 4]};display:block;padding:14px;list-style:none"><div class="hcs-row__portrait" style="width:fit-content"><span class="hcs-halo"></span><img class="w-16 h-16 rounded-full border-4 border-white" src="${face(i)}"><span class="hcs-pet"><div class="familiar-chip hero-challenge-familiar-chip">${renderFamiliarSprite(pet(i, l), 'small', `p${i}${l}`)}</div></span></div></li>`).join('')}</ol>`).join(''),
        chips: () => `<div class="hcs-list" style="display:flex;flex-wrap:wrap;gap:8px">${REASONS.map((key) => standings.renderHeroTraitsHtml({ skill: { key, name: key } })).join('')}${standings.renderHeroTraitsHtml({ prodigy: true, risingStar: 'November', weekStars: 6, streak: 4, egg: { kind: 'ready' } })}${standings.renderHeroTraitsHtml({ prodigy: true, coProdigy: true, egg: { kind: 'soon', remaining: 3 } })}${standings.renderHeroRoleBadgesHtml({ champion: true, topHero: true, color: '#2563eb' })}</div>`
    };
    $('app-root').innerHTML = `<div id="sheet"${q.has('night') ? ' style="color:#fff"' : ''}><div class="hcs-list">${sheet[q.get('sheet')]?.() || ''}</div></div>`;
} else {
    $('app-root').innerHTML = appHTML;
    $('app-screen').classList.remove('hidden');
    if (window.innerWidth < 1024) {
        await import('../mobile/styles/mobile.css');
        const { injectMobileShells } = await import('../mobile/templates.js');
        document.body.classList.add('gcq-mobile');
        injectMobileShells();
    }
    const [h, m] = (q.get('time') || '10:20').split(':').map(Number);
    const clock = (hh, mm) => new Date(2026, 11, 14, hh, mm);
    const scene = applySkyReading({ code: 1, temp: 14, windSpeed: 9, windDirection: 270, hours: [] }, { now: clock(h, m).getTime(), sunrise: clock(7, 20).getTime(), sunset: clock(17, 30).getTime() });
    document.body.classList.toggle('night-mode', scene.isNight);
    document.querySelector('.gcq-sky-header').classList.toggle('header-night', scene.isNight);
    paintHeaderDateTime(clock(h, m));
    document.querySelectorAll('.nav-button').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'student-leaderboard-tab'));
    document.querySelectorAll('.app-tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'student-leaderboard-tab'));

    const LONG = ['Konstantinos-Alexandros Papadimitrakopoulos', 'Αικατερίνη Χατζηκωνσταντίνου', 'Maria-Magdalini Theodorakopoulou', 'Παναγιώτης Αναγνωστόπουλος', 'Christina Oikonomopoulou', 'Ευαγγελία Παπαδοπούλου'];
    const SHORT = ['Maria', 'Alexandros', 'Eleni', 'Nikos', 'Sofia', 'Yannis', 'Zoe', 'Dimitra', 'Kostas', 'Anna', 'Petros', 'Ioanna', 'Leon', 'Myrto', 'Stavros', 'Danae', 'Orestis', 'Phaedra', 'Iris', 'Markos', 'Kleio', 'Ares', 'Nefeli', 'Jason'];
    const league = show === 'prejunior' ? 'Pre-Junior' : 'Junior B';
    const starsOf = { ties: [21, 21, 17, 17, 14, 9, 5, 2, 0], crowd: [18, 18, 18, 18, 18, 12, 12, 9, 4], new: [] }[show];
    const names = show === 'names' ? [...LONG, ...SHORT] : SHORT;
    const count = show === 'new' ? 8 : 24;
    const cls = { id: 'c1', name: show === 'names' ? 'Οι Μικροί Εξερευνητές του Κόσμου' : 'Junior B Owls', logo: '🦉', questLevel: league };
    const year = '2026-2027';
    const students = names.slice(0, count).map((name, i) => ({
        id: `s${i}`, name: show === 'names' ? name : `${name} ${'ΑBΓDEKΛMNΠ'[i % 10]}.`, classId: i % 2 && show === 'league' ? 'c2' : 'c1', activeSchoolYearKey: year,
        guildId: i === 10 ? '' : GUILDS[i % 4], avatar: i % 7 === 4 ? null : face(i), heroClass: i === 9 ? '' : CLASSES[i % 8]
    }));
    const scores = students.map((s, i) => {
        const max = HERO_SKILL_TREE[s.heroClass]?.titles.length || 0; const level = i < 8 ? [5, 3, 5, 4, 2, 1, 1, 3][i] : (i * 5 + 2) % 6;
        const monthly = starsOf ? starsOf[i] ?? 0 : [24, 19.5, 17, 15, 14, 12, 12, 10, 9, 8, 7, 6, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 0, 0][i];
        const familiar = i === 5 || !Object.keys(FAMILIAR_TYPES).length ? null : pet(i, (i * 2 + 3) % 6);
        return { id: s.id, monthlyStars: monthly, totalStars: familiar?.level ? FAMILIAR_STAGE_BOND[familiar.level] + 10 : 40 + monthly, gold: 25 + ((i * 37) % 160), activeSchoolYearKey: year, lastMonthlyResetDate: new Date().toISOString().slice(0, 8) + '01',
            heroLevel: Math.min(level, max), pendingSkillChoice: i === 4, familiar,
            ...(i === 0 ? { legendQuest: { heroClass: s.heroClass, steps: ['2026-12-01', '2026-12-03', '2026-12-08'], completedAt: '2026-12-08T10:00:00Z' } } : {}) };
    });
    const today = new Date(); const dd = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    const logs = show === 'new' ? [] : students.flatMap((s, i) => (scores[i].monthlyStars ? Array.from({ length: i % 3 === 0 ? 3 : 1 }, (_, k) => ({ id: `l${i}${k}`, studentId: s.id, classId: s.classId, stars: 3, reason: starsOf ? 'teamwork' : REASONS[i % REASONS.length], date: dd(new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - k))) })) : []));

    applySubscriptionPreview({ tier: 'elite' });
    state.set('schoolYearState', { activeYearKey: year, rolloverStatus: 'active', openedAt: '2026-09-07' });
    state.set('allSchoolYears', [{ id: year, startsAt: '2026-09-07' }]);
    const classes = show === 'noclass' ? [] : [cls, { id: 'c2', name: 'Junior B Foxes', logo: '🦊', questLevel: league }];
    state.setAllTeachersClasses(classes); state.setAllSchoolClasses(classes);
    state.set('allStudents', show === 'empty' ? [] : students); state.set('allStudentScores', scores); state.set('allAwardLogs', logs); state.set('allWrittenScores', []);
    if (show === 'sealed') state.set('allScheduleOverrides', [{ id: 'o1', type: 'one-time', classId: 'c1', date: dd(today), startTime: '10:00', endTime: '11:00', timeStart: '10:00', timeEnd: '11:00' }]);
    state.set('globalSelectedClassId', 'c1');
    state.set('globalSelectedLeague', league);
    state.set('studentStarMetric', q.get('metric') || 'monthly');
    state.set('studentLeaderboardView', show === 'league' ? 'league' : 'class');
    const picker = $('student-leaderboard-league-picker-btn');
    setQuestHeaderLeague(picker, constants.getQuestLeagueDefinition(league)?.pickerIcon);
    picker.querySelector('.league-bar__pick-name').textContent = league;
    ['open-prodigy-btn', 'open-trophy-room-btn'].forEach((id) => { $(id).disabled = false; });
    const board = await import('../ui/tabs/leaderboard.js');
    localStorage.removeItem('gcq.heroStandings.v1');
    await board.renderStudentLeaderboardTab({ freshVisit: true });
    // ?case=replay: two seconds in, four heroes earn stars and climb.
    if (show === 'replay') setTimeout(() => {
        state.set('allStudentScores', scores.map((s, i) => (i === 6 ? { ...s, monthlyStars: 21, totalStars: 90 } : i === 3 ? { ...s, monthlyStars: 26 } : s)));
        board.renderStudentLeaderboardTab();
    }, Number(q.get('after') || 2600));
    // ?living=1: the heroes are Living Heroes and the podium comes alive.
    if (q.has('living')) await (await import('../tools/livingPreview.js')).dressPreview({ before: () => board.renderStudentLeaderboardTab() });
    window.__hc = { board, state, scores };
}
window.__pvReady = true;
