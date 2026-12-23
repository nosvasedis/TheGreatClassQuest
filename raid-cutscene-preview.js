// Realm Raid cutscenes preview on a made-up school, no Firebase.
// /raid-cutscene-preview.html?season=winter|carnival|summer&kind=opening|turn|final|brace|strain|valor|victory|legendary|held|herald
//   &league=Pre-Junior|B|D [&lite=1] [&shot=1] [&fresh=1] [&names=30] [&struck=0]   (→ / Space: next beat)
import './styles/tokens.css';
import './styles/gold_coin.css';
import './styles/realm_raid_card.css';
import { raidWindow, raidOn, computeShares, raidStatus, addDays, dayKey, raidDays } from './features/realmRaidCore.mjs';
import { cutsceneContext, cutsceneScript } from './features/raidCutsceneCore.mjs';
import { playRaidCutscene } from './ui/modals/raidCutscene.js';

const params = new URLSearchParams(location.search);
const seasonId = params.get('season') || 'winter';
const kind = params.get('kind') || 'opening';
const league = params.get('league') || 'B';
const lite = params.has('lite');
if (params.has('shot')) document.body.classList.add('pv-shot');

const holidays = [{ start: '2026-12-23', end: '2027-01-07' }];
const raid = raidWindow(seasonId, 2026, { holidays });
const dayOf = { herald: -3, opening: 0, turn: 2, final: 4, brace: 2, strain: 3, valor: 2, victory: 3, legendary: 4, held: 6 };
const day = addDays(raid.start, dayOf[kind] ?? 0);
const fillOf = { herald: 0, opening: 0.05, turn: 0.3, final: 0.7, brace: 0.5, strain: 0.8, valor: 0.6, victory: 1.05, legendary: 1.25, held: 0.7 };
const CLASSES = [
    ['c1', 'Little Owls', '🦉', 'Pre-Junior', ['1', '3'], 9], ['c2', 'Star Foxes', '🦊', 'A', ['2', '4'], 12],
    ['c3', 'Dragon Riders', '🐉', league, ['1', '2', '3', '4', '5'], 14], ['c4', 'Sea Turtles', '🐢', 'Junior A', ['5'], 7],
    ['c5', 'Moon Wolves', '🐺', 'C', ['2'], 11], ['c6', 'Sun Lions', '🦁', 'D', ['3', '5'], 15],
    ['c7', 'Bright Bees', '🐝', 'Junior B', ['1'], 8], ['c8', 'Thunder Hawks', '🦅', 'B', ['2', '5'], 13]
];
const classes = CLASSES.map(([id, name, logo, questLevel, scheduleDays, heroes]) => ({ id, name, logo, questLevel, scheduleDays, heroes }));
const meets = (id, d) => classes.find((c) => c.id === id).scheduleDays.includes(String(d.getDay()));
const shares = computeShares({ raid, classes, heroCounts: Object.fromEntries(classes.map((c) => [c.id, c.heroes])), meets });
const byClass = {};
shares.forEach((s, i) => { byClass[s.classId] = Math.round(s.share * (fillOf[kind] ?? 0.3) * (i % 2 ? 0.85 : 1.15) * 2) / 2; });
if (kind === 'valor') byClass.c3 = shares.find((s) => s.classId === 'c3').share + 2;
const status = raidStatus({ shares, tally: { byClass } });
const today = dayKey(day);
const rows = status.classes.map((r) => {
    const c = classes.find((x) => x.id === r.classId);
    return { ...r, name: c.name, logo: c.logo, league: c.questLevel, heroMix: { Guardian: 5, Sage: 3, Paladin: 2, '': 1 }, nextLesson: r.lessonDates.find((d) => d >= today) || null };
});
const byDay = {};
raidDays(raid).filter((d) => dayKey(d) <= today).forEach((d) => { byDay[dayKey(d)] = 20; });
const NAMES = ['Maria', 'Nikos', 'Eleni', 'Giorgos', 'Sofia', 'Dimitris', 'Katerina', 'Yannis', 'Anna', 'Kostas', 'Christina', 'Petros', 'Ioanna', 'Vasilis', 'Despina', 'Thanos', 'Marina', 'Alexandros', 'Zoe', 'Stelios', 'Irini', 'Michalis', 'Fotini', 'Lefteris', 'Chrysa', 'Panos', 'Rena', 'Takis', 'Evi', 'Manos'];
const CLASSES_OF_HEROES = ['Guardian', 'Sage', 'Paladin', 'Artificer', 'Scholar', 'Vanguard', 'Nomad', 'Patron', ''];
// Most heroes have a picture avatar (a made-up face here); every third has none (their initial shows).
const FACE = (hue) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='hsl(${hue},70%,78%)'/><circle cx='32' cy='38' r='20' fill='#f6c9a6'/><path d='M12,30 C12,10 52,10 52,30 C46,22 18,22 12,30 Z' fill='hsl(${(hue + 180) % 360},45%,30%)'/><circle cx='25' cy='38' r='3' fill='#1b1630'/><circle cx='39' cy='38' r='3' fill='#1b1630'/><path d='M25,47 C29,51 35,51 39,47' stroke='#1b1630' stroke-width='2.5' fill='none' stroke-linecap='round'/></svg>`)}`;
const names = NAMES.slice(0, Number(params.get('names')) || 14).map((name, i) => ({
    id: `h${i}`, name, avatar: i % 3 === 2 ? '' : FACE((i * 61) % 360), heroClass: CLASSES_OF_HEROES[i % CLASSES_OF_HEROES.length], stars: i % 3 ? 2 + (i % 4) : 0
}));
// The class's last raid day of strikes (the day before; ?struck=0 for none): every other hero.
const DAY_STARS = [1, 1.5, 2, 3, 4.5, 1, 2.5];
const byDayClassHero = {};
if (params.get('struck') !== '0' && kind !== 'herald' && kind !== 'opening') {
    const last = dayKey(addDays(day, -1));
    byDayClassHero[last] = { c3: Object.fromEntries(names.filter((_, i) => i % 2 === 0).map((n, k) => [n.id, DAY_STARS[k % DAY_STARS.length]])) };
}
const view = { raid: raidOn(raid, day), status, rows, tally: { byClass, byDay, byDayClassHero } };
const next = raidWindow(seasonId === 'winter' ? 'carnival' : 'summer', 2026, { holidays });
const ctx = cutsceneContext(view, 'c3', { names, now: day, next, fresh: params.has('fresh') });
ctx.shardRows = rows;
const script = cutsceneScript(kind, ctx, { covers: kind === 'legendary' ? ['victory'] : [] });

// ?hall=1: the Raid Hall opens behind the film as it ends, as in the app.
const onLeave = !params.has('hall') ? null : async () => {
    const { openRaidHall } = await import('./ui/modals/realmRaid.js');
    return openRaidHall({ view, focusId: 'c3', roster: () => names, year: () => [], now: () => day, behind: true });
};
window.__cutscene = playRaidCutscene(script, ctx, { lite, onLeave });

const links = [];
for (const s of ['winter', 'carnival', 'summer']) links.push(`<a class="${s === seasonId ? 'is-on' : ''}" href="?season=${s}&kind=${kind}&league=${league}">${s}</a>`);
for (const k of ['herald', 'opening', 'turn', 'final', 'brace', 'strain', 'valor', 'victory', 'legendary', 'held']) links.push(`<a class="${k === kind ? 'is-on' : ''}" href="?season=${seasonId}&kind=${k}&league=${league}">${k}</a>`);
for (const l of ['Pre-Junior', 'B', 'D']) links.push(`<a class="${l === league ? 'is-on' : ''}" href="?season=${seasonId}&kind=${kind}&league=${l}">${l}</a>`);
links.push(`<a href="?season=${seasonId}&kind=${kind}&league=${league}&lite=1">lite</a>`);
document.getElementById('pv-toolbar').innerHTML = links.join('');
