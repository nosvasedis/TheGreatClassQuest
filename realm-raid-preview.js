// Realm Raid preview: the hall and the projector card on a made-up school, no Firebase.
// /realm-raid-preview.html?season=winter|carnival|summer&phase=herald|active|broken|legendary|won|held
//   &view=hall|menu|card|help[&shot=1][&focus=<classId>][&many=1][&count=n][&heroes=n][&names=n][&hero=1][&hit=ms][&break=ms]
import './styles/tokens.css'; // shared fonts + tokens (this preview skips style.css)
import './styles/gold_coin.css';
import './styles/realm_raid_world.css';
import './styles/realm_raid_card.css';
import { raidWindow, findRaid, computeShares, raidStatus, addDays, dayKey, raidDays } from './features/realmRaidCore.mjs';
import { raidCardHtml } from './ui/modals/realmRaidView.mjs';
import { openRaidHall, rerenderRaidHall } from './ui/modals/realmRaid.js';

const params = new URLSearchParams(location.search);
const seasonId = ['winter', 'carnival', 'summer'].includes(params.get('season')) ? params.get('season') : 'winter';
const phase = params.get('phase') || 'active';
const viewName = params.get('view') || 'hall';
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
    id: `${c.id}s${k}`, name: FIRST[(ci * 3 + k) % FIRST.length], fullName: FIRST[(ci * 3 + k) % FIRST.length], avatar: (k + ci) % 3 === 2 ? '' : FACE((ci * 47 + k * 61) % 360),
    heroClass: [...HERO_CLASSES, ''][(ci + k * 2) % 9]
}))]));
const DAY_STARS = [1, 1.5, 2, 3, 4.5, 1, 6];
const byDayClassHero = { [today]: {} };
if (params.get('today') !== '0' && phase !== 'herald') shares.filter((sh) => sh.share).forEach(({ classId: id }) => studentsByClass[id].forEach((s, k) => { if (k < (params.get('heroes') ? Number(params.get('heroes')) : 7)) (byDayClassHero[today][id] ||= {})[s.id] = DAY_STARS[k % DAY_STARS.length]; }));
const byHeroAll = Object.fromEntries(Object.values(studentsByClass).flat().map((s, k) => [s.id, { studentId: s.id, stars: (k * 7) % 9 }]));
const view = { raid: live, status, rows, guilds: { dragon_flame: 64, grizzly_might: 51.5, owl_wisdom: 72, phoenix_rising: 58 }, tally: { byClass, byHero: byHeroAll, byDay, byDayClass, byClassReason, byDayClassReason, byDayClassHero }, record: {}, loading: false, next, brokenOn: ['broken', 'legendary', 'won'].includes(phase) ? addDays(raid.start, 3).getTime() : null };
// The class on the card: its heroes, with the stars of the week (never fewer than today's).
const EXTRA = ['Vasilis', 'Despina', 'Thanos', 'Marina', 'Alexandros', 'Zoe', 'Stelios', 'Irini', 'Michalis', 'Fotini', 'Lefteris', 'Chrysa', 'Panos', 'Rena', 'Takis', 'Evi', 'Manos', 'Ioanna'];
const rosterOf = (v, id) => [...(studentsByClass[id] || []), ...EXTRA.slice(0, Math.max(0, (Number(params.get('names')) || 12) - 7)).map((name, k) => ({ id: `${id}x${k}`, name, avatar: k % 3 ? FACE(k * 47 % 360) : '', heroClass: HERO_CLASSES[k % 8] }))]
    .map((h, k) => ({ ...h, stars: phase === 'herald' ? 0 : Math.max(byDayClassHero[today]?.[id]?.[h.id] || 0, k < 9 ? k % 4 : 0) }));
const yearState = { winter: 'won', carnival: 'soon', summer: 'soon' };
const year = ['winter', 'carnival', 'summer'].map((s) => {
    const w = raidWindow(s, 2026, { holidays });
    return { raidId: w.raidId, season: w.season, start: w.start, state: s === seasonId ? (phase === 'active' || phase === 'broken' || phase === 'legendary' ? 'live' : phase === 'won' ? 'won' : phase === 'held' ? 'held' : 'soon') : yearState[s] };
});
const focusId = params.get('focus') || 'c3';
if (params.has('hero')) view.rows.forEach((r) => { r.receipt = { hero: { studentId: 'x', days: 2, stars: 5.5, prize: { kind: 'treasure', name: 'Starlit Snow Globe', icon: '🌟' } } }; });

const root = document.getElementById('pv-root');
if (viewName === 'card') {
    root.innerHTML = `<div class="pv-card"><div class="sky-card"><h3>🛡️ ${live.season.name}</h3>${raidCardHtml(view, { focusId })}</div></div>`;
} else {
    await openRaidHall({ view, focusId, roster: rosterOf, year: () => year, now: () => day });
    if (viewName !== 'hall') document.querySelector('[data-rr-menu]').click();
    if (viewName === 'help') document.querySelector('[data-rr-help]').click();
    // ?hit=ms: a few more stars arrive while the hall is open. ?break=ms: enough to break the shield.
    const more = (share) => {
        const rowsMore = view.rows.map((r, i) => {
            const extra = share ? Math.max(0, Math.ceil(r.share * 1.05 - r.stars)) : i % 3 === 0 && r.share ? 2 + i : 0;
            const stars = r.stars + extra;
            return { ...r, stars, pct: r.share ? stars / r.share : 0, valor: stars >= r.share, reasons: { ...r.reasons, [REASONS[i % 4]]: (r.reasons[REASONS[i % 4]] || 0) + extra } };
        });
        const dealt = rowsMore.reduce((sum, r) => sum + r.stars, 0);
        rerenderRaidHall({ ...view, rows: rowsMore, status: { ...view.status, dealt, broken: dealt >= view.status.hp }, tally: { ...view.tally, byClassReason: Object.fromEntries(rowsMore.map((r) => [r.classId, r.reasons])) } });
    };
    if (params.has('hit')) setTimeout(() => more(false), Number(params.get('hit')) || 2500);
    if (params.has('break')) setTimeout(() => more(true), Number(params.get('break')) || 2500);
}

const links = [];
for (const s of ['winter', 'carnival', 'summer']) links.push(`<a href="?season=${s}&phase=${phase}&view=${viewName}">${s}</a>`);
for (const p of ['herald', 'active', 'broken', 'legendary', 'won', 'held']) links.push(`<a href="?season=${seasonId}&phase=${p}&view=${viewName}">${p}</a>`);
for (const v of ['hall', 'menu', 'card', 'help']) links.push(`<a href="?season=${seasonId}&phase=${phase}&view=${v}">${v}</a>`);
document.getElementById('pv-toolbar').innerHTML = links.join('');
