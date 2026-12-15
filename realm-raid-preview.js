// Realm Raid preview: the hall, the victory moment and the projector card on a made-up school,
// no Firebase. /realm-raid-preview.html?season=winter|carnival|summer&phase=herald|active|broken|legendary|won|held
//   &view=hall|victory|card|help[&lite=1][&shot=1][&focus=<classId>]
import './styles/tokens.css'; // shared fonts + tokens (this preview skips style.css)
import './styles/gold_coin.css';
import './styles/realm_raid.css';
import './styles/realm_raid_card.css';
import { raidWindow, findRaid, computeShares, raidStatus, addDays, dayKey, getRaidSeason, raidDays } from './features/realmRaidCore.mjs';
import { bandHeroes } from './features/realmRaidHeroes.mjs';
import { menuSheetHtml, hallHtml, howItWorksHtml, victoryHtml, raidCardHtml, skyHtml, stageHtml } from './ui/modals/realmRaidView.mjs';

const params = new URLSearchParams(location.search);
const seasonId = ['winter', 'carnival', 'summer'].includes(params.get('season')) ? params.get('season') : 'winter';
const phase = params.get('phase') || 'active';
const viewName = params.get('view') || 'hall';
const lite = params.has('lite');
if (params.has('shot')) document.body.classList.add('pv-shot');

const holidays = [{ start: '2026-12-23', end: '2027-01-07' }];
const raid = raidWindow(seasonId, 2026, { holidays });
const day = phase === 'herald' ? addDays(raid.start, -3) : (phase === 'won' || phase === 'held') ? addDays(raid.end, 2) : addDays(raid.start, 2);
const live = findRaid(day, { holidays });

const CLASSES = [
    ['c1', 'Little Owls', '🦉', 'Pre-Junior', ['1', '3'], 9],
    ['c2', 'Star Foxes', '🦊', 'A', ['2', '4'], 12],
    ['c3', 'Dragon Riders', '🐉', 'B', ['1', '4'], 14],
    ['c4', 'Sea Turtles', '🐢', 'Junior A', ['5'], 7],
    ['c5', 'Moon Wolves', '🐺', 'C', ['2'], 11],
    ['c6', 'Sun Lions', '🦁', 'D', ['3', '5'], 15],
    ['c7', 'Bright Bees', '🐝', 'Junior B', ['1'], 8],
    ['c8', 'Thunder Hawks', '🦅', 'B', ['2', '5'], 13],
    ['c9', 'Crystal Cats', '🐱', 'C', ['4'], 10],
    ['c10', 'Ocean Whales', '🐋', 'D', ['3'], 9]
];
if (params.has('many')) {
    const extra = [['Golden Eagles', '🦅'], ['Silver Seals', '🦭'], ['Ruby Robins', '🐦'], ['Jade Frogs', '🐸'], ['Amber Bears', '🐻'], ['Coral Crabs', '🦀'], ['Pearl Swans', '🦢'], ['Iron Rhinos', '🦏'], ['Misty Owls', '🦉'], ['Swift Deer', '🦌'], ['Brave Pandas', '🐼'], ['Lucky Koalas', '🐨']];
    extra.forEach(([n, l], i) => CLASSES.push([`x${i}`, n, l, ['A', 'B', 'C', 'D', 'Junior A', 'Pre-Junior'][i % 6], [String(1 + (i % 5))], 8 + (i % 7)]));
}
if (params.has('count')) CLASSES.splice(Math.max(1, Number(params.get('count')) || 1));
const classes = CLASSES.map(([id, name, logo, questLevel, scheduleDays, heroes]) => ({ id, name, logo, questLevel, scheduleDays, heroes, createdBy: { uid: id === 'c3' || id === 'c7' ? 'me' : 'other' } }));
const heroCounts = Object.fromEntries(classes.map((c) => [c.id, c.heroes]));
const meets = (id, d) => classes.find((c) => c.id === id).scheduleDays.includes(String(d.getDay()));
const shares = computeShares({ raid, classes, heroCounts, meets });

// How full each class's shard is, by the phase shown.
const FILL = {
    herald: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    active: [1.15, 0.8, 0.62, 1.02, 0.3, 0.55, 0.9, 0.4, 0.2, 0.45],
    broken: [1.3, 1.1, 1.02, 1.1, 0.85, 0.98, 1.2, 0.95, 0.9, 0.8],
    legendary: [1.5, 1.3, 1.2, 1.4, 1.0, 1.15, 1.35, 1.1, 1.05, 1.2],
    won: [1.3, 1.1, 1.02, 1.1, 0.85, 1.0, 1.2, 0.95, 0.9, 0.95],
    held: [1.1, 0.7, 0.6, 1.0, 0.3, 0.6, 0.8, 0.5, 0.4, 0.5]
}[phase] || [];
const byClass = {};
shares.forEach((s, i) => { if (s.share) byClass[s.classId] = Math.round(s.share * (FILL[i] ?? FILL[i % 10] ?? 0) * 2) / 2; });
const status = raidStatus({ shares, tally: { byClass } });
const today = dayKey(day);
const HERO_CLASSES = ['Guardian', 'Sage', 'Paladin', 'Artificer', 'Scholar', 'Vanguard', 'Nomad', 'Patron'];
const REASONS = ['respect', 'creativity', 'teamwork', 'focus', 'scholar_s_bonus', 'story_weaver', 'welcome_back', 'peer_boon', 'quiz_of_the_week'];
const idx = (id) => classes.findIndex((c) => c.id === id);
function splitReasons(stars, k) {
    const a = REASONS[k % REASONS.length];
    const b = REASONS[(k + 2) % REASONS.length];
    const c = REASONS[(k + 5) % REASONS.length];
    const x = Math.round(stars * 0.5 * 2) / 2;
    const y = Math.round(stars * 0.3 * 2) / 2;
    return { [a]: x, [b]: y, [c]: Math.max(0, stars - x - y) };
}
const rows = status.classes.map((row) => {
    const cls = classes.find((c) => c.id === row.classId);
    return {
        ...row,
        name: cls.name,
        logo: cls.logo,
        league: cls.questLevel,
        own: cls.createdBy.uid === 'me',
        receipt: null,
        nextLesson: row.lessonDates.find((d) => d >= today) || null,
        lessonsLeft: row.lessonDates.filter((d) => d >= today).length,
        heroMix: { [HERO_CLASSES[idx(row.classId) % HERO_CLASSES.length]]: 5, [HERO_CLASSES[(idx(row.classId) + 3) % HERO_CLASSES.length]]: 3, [HERO_CLASSES[(idx(row.classId) + 5) % HERO_CLASSES.length]]: 2, ...(idx(row.classId) % 3 ? {} : { '': 1 }) },
        reasons: row.stars > 0 ? splitReasons(row.stars, idx(row.classId)) : {}
    };
});
const next = raidWindow(seasonId === 'winter' ? 'carnival' : seasonId === 'carnival' ? 'summer' : 'winter', seasonId === 'summer' ? 2027 : 2026, { holidays });
// Stars per raid day, spread over the days that have passed.
const byDay = {};
const passed = raidDays(raid).filter((d) => dayKey(d) <= today);
const total = Object.values(byClass).reduce((a, b) => a + b, 0);
const weightOf = (d) => [0, 1.2, 0.8, 1.5, 1.1, 1, 0][d.getDay()];
const wsum = passed.reduce((sum, d) => sum + weightOf(d), 0) || 1;
const byDayClass = {};
passed.forEach((d) => {
    const key = dayKey(d);
    byDay[key] = Math.round((total * weightOf(d) / wsum) * 2) / 2;
    byDayClass[key] = {};
    shares.forEach((sh) => { if (byClass[sh.classId] && sh.lessonDates.includes(key)) byDayClass[key][sh.classId] = Math.round(byClass[sh.classId] / Math.max(1, sh.lessonDates.filter((k) => k <= today).length) * 2) / 2; });
});
const byClassReason = Object.fromEntries(rows.map((r) => [r.classId, r.reasons]));
// Today's stars by reason (the hall's opening attack strikes with these); ?today=0 leaves today empty.
const byDayClassReason = params.get('today') === '0' ? {} : { [today]: Object.fromEntries(Object.entries(byDayClass[today] || {}).map(([id, n]) => [id, splitReasons(n, idx(id) + 1)])) };

// Every class's heroes (a few with picture avatars), and who struck today, for the hero battle.
const FACE = (hue) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='hsl(${hue},70%,78%)'/><circle cx='32' cy='38' r='20' fill='#f6c9a6'/><path d='M12,30 C12,10 52,10 52,30 C46,22 18,22 12,30 Z' fill='hsl(${(hue + 180) % 360},45%,30%)'/><circle cx='25' cy='38' r='3' fill='#1b1630'/><circle cx='39' cy='38' r='3' fill='#1b1630'/><path d='M25,47 C29,51 35,51 39,47' stroke='#1b1630' stroke-width='2.5' fill='none' stroke-linecap='round'/></svg>`)}`;
const FIRST = ['Maria', 'Nikos', 'Eleni', 'Giorgos', 'Sofia', 'Dimitris', 'Katerina', 'Yannis', 'Anna', 'Kostas', 'Christina', 'Petros'];
const studentsByClass = Object.fromEntries(classes.map((c, ci) => [c.id, Array.from({ length: 7 }, (_, k) => ({
    id: `${c.id}s${k}`, name: FIRST[(ci * 3 + k) % FIRST.length], avatar: (k + ci) % 3 === 2 ? '' : FACE((ci * 47 + k * 61) % 360),
    heroClass: [...HERO_CLASSES, ''][(ci + k * 2) % 9]
}))]));
const DAY_STARS = [1, 1.5, 2, 3, 4.5, 1, 6];
const byDayClassHero = { [today]: {} };
Object.entries(byDayClass[today] || {}).forEach(([id]) => studentsByClass[id].forEach((s, k) => { if (k < (params.get('heroes') ? Number(params.get('heroes')) : 7)) (byDayClassHero[today][id] ||= {})[s.id] = DAY_STARS[k % DAY_STARS.length]; }));
const byHeroAll = Object.fromEntries(Object.values(studentsByClass).flat().map((s, k) => [s.id, { studentId: s.id, stars: (k * 7) % 9 }]));
const view = { raid: live, status, rows, guilds: { dragon_flame: 64, grizzly_might: 51.5, owl_wisdom: 72, phoenix_rising: 58 }, tally: { byClass, byHero: byHeroAll, byDay, byDayClass, byClassReason, byDayClassReason, byDayClassHero }, record: {}, loading: false, next, brokenOn: ['broken', 'legendary', 'won'].includes(phase) ? addDays(raid.start, 3).getTime() : null };
const HEROES = ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Giorgos Ioannou', 'Sofia Konstantinou', 'Dimitris Nikolaou', 'Katerina Pappa', 'Yannis Vlachos', 'Anna Michailidou', 'Kostas Karras', 'Maria Antoniou', 'Christina Lamprou', 'Petros Alexiou', 'Ioanna Zervou'];
const struck = phase === 'herald' ? 0 : phase === 'active' ? 9 : 12;
const roster = HEROES.map((full, i) => {
    const first = full.split(' ')[0];
    const dup = HEROES.filter((h) => h.split(' ')[0] === first).length > 1;
    return { id: `s${i}`, name: dup ? `${first} ${full.split(' ')[1][0]}.` : first, fullName: full, heroClass: HERO_CLASSES[(i * 3) % HERO_CLASSES.length], stars: i < struck ? 1 + (i % 3) : 0 };
}).sort((a, b) => a.name.localeCompare(b.name));
const yearState = { winter: 'won', carnival: 'soon', summer: 'soon' };
const year = ['winter', 'carnival', 'summer'].map((s) => {
    const w = raidWindow(s, 2026, { holidays });
    return { raidId: w.raidId, season: w.season, start: w.start, state: s === seasonId ? (phase === 'active' || phase === 'broken' || phase === 'legendary' ? 'live' : phase === 'won' ? 'won' : phase === 'held' ? 'held' : 'soon') : yearState[s] };
});
const focusId = params.get('focus') || 'c3';
const heroCard = params.has('hero') ? {
    name: 'Maria Papadopoulou', days: 2, stars: 5.5,
    faceHtml: '<span class="ct-face rr-hero__face" style="--ct-tone:#ec4899">M</span>',
    prize: { kind: 'treasure', name: seasonId === 'winter' ? 'Starlit Snow Globe' : 'Masquerade Mask', icon: seasonId === 'winter' ? '🌟' : '🎭' }
} : null;

const root = document.getElementById('pv-root');
if (viewName === 'coats') {
    root.innerHTML = `<div style="position:fixed;inset:0;display:grid;grid-template-columns:repeat(3,1fr);">${['winter', 'carnival', 'summer'].map((s, i) => `
        <div class="rr-hall--${s}" style="position:relative;overflow:hidden;display:grid;place-items:center;">
            ${skyHtml(s, { lite })}
            <div class="rr-stage" style="width:96%;">${stageHtml(getRaidSeason(s), { mood: i === 1 ? 'brace' : 'proud', rows, pct: [0.35, 0.6, 0.8][i], prefix: 'pc' + s, lite })}</div>
            <p style="position:absolute;bottom:4%;left:0;right:0;text-align:center;color:#fff;font:400 1.4rem 'Fredoka One',sans-serif;">${getRaidSeason(s).coat}</p>
        </div>`).join('')}</div>`;
} else if (viewName === 'victory') {
    root.innerHTML = `<div class="rr-host rr-host--victory is-open">${victoryHtml(view, { legendary: phase === 'legendary', lite })}</div>`;
} else if (viewName === 'card') {
    root.innerHTML = `<div class="pv-card"><div class="sky-card"><h3>🛡️ ${live.season.name}</h3>${raidCardHtml(view, { focusId })}</div></div>`;
} else {
    root.innerHTML = `<div class="rr-host is-open">${hallHtml(view, { focusId, heroCard, canReveal: params.has('reveal'), lite, roster, year, now: day, intro: params.has('intro') })}</div>`;
    if (viewName === 'help') root.querySelector('.rr-hall').insertAdjacentHTML('beforeend', howItWorksHtml(view));
    if (viewName === 'menu') root.querySelector('.rr-hall').insertAdjacentHTML('beforeend', menuSheetHtml(view, { year }));
}

const links = [];
for (const s of ['winter', 'carnival', 'summer']) links.push(`<a href="?season=${s}&phase=${phase}&view=${viewName}">${s}</a>`);
for (const p of ['herald', 'active', 'broken', 'legendary', 'won', 'held']) links.push(`<a href="?season=${seasonId}&phase=${p}&view=${viewName}">${p}</a>`);
for (const v of ['hall', 'menu', 'victory', 'card', 'help', 'coats']) links.push(`<a href="?season=${seasonId}&phase=${phase}&view=${v}">${v}</a>`);
document.getElementById('pv-toolbar').innerHTML = links.join('');

// ?hit=1 opens the real hall, then sends a few more stars to show the bolts and damage numbers.
if (params.has('hit') || params.has('real')) {
    const { openRaidHall, rerenderRaidHall } = await import('./ui/modals/realmRaid.js');
    root.innerHTML = '';
    await openRaidHall({
        view, focusId, roster: () => roster, year: () => year, now: () => day,
        heroes: (v, id) => Object.fromEntries((studentsByClass[id] || []).map((s) => [s.id, s])),
        bands: (v) => Object.fromEntries(v.rows.map((r) => [r.classId, bandHeroes(studentsByClass[r.classId] || [], byHeroAll, 3)]))
    });
    if (params.has('hit')) setTimeout(() => {
        const rowsMore = view.rows.map((r, i) => (i % 3 === 0 && r.share ? { ...r, stars: r.stars + 2 + i, reasons: { ...r.reasons, [REASONS[i % 4]]: (r.reasons[REASONS[i % 4]] || 0) + 2 + i } } : r));
        const gained = rowsMore.reduce((sum, r, i) => sum + r.stars - view.rows[i].stars, 0);
        const todayHits = { ...(byDayClass[today] || {}) };
        rowsMore.forEach((r, i) => { if (r.stars > view.rows[i].stars) todayHits[r.classId] = (todayHits[r.classId] || 0) + r.stars - view.rows[i].stars; });
        const more = { ...view, rows: rowsMore, status: { ...view.status, dealt: view.status.dealt + gained }, tally: { ...view.tally, byClassReason: Object.fromEntries(rowsMore.map((r) => [r.classId, r.reasons])), byDayClass: { ...byDayClass, [today]: todayHits } } };
        rerenderRaidHall(more);
    }, Number(params.get('hitAt')) || 3600);
}
