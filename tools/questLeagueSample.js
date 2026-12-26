// A made-up league for the Team Quest previews (quest-world-preview.js, quest-travel-preview.js), read from the page's address:
// ?over=owls:121,books:104 &inside=owls &kids=24 &heroes=0 &seals=0 &classes=1
import { evaluatePortal } from '../features/questRanksCore.mjs';
import { sealStones } from '../features/sealRoadCore.mjs';
import { PRESETS } from '../functions/livingHero/catalogue.mjs';
import { CALLINGS } from '../functions/livingHero/classClothes.mjs';
import { heroFromPreset } from '../functions/livingHero/recipe.mjs';

const params = new URLSearchParams(location.search);
const PARTIES = [
    { id: 'owls', name: 'Junior A', logo: '🦉', share: 1 },
    { id: 'books', name: 'Junior B', logo: '📚', share: 0.86 },
    { id: 'stars', name: 'Junior C', logo: '🌟', share: 0.6 },
    { id: 'foxes', name: 'Junior D', logo: '🦊', share: 0.33 },
    { id: 'dragons', name: 'Junior E', logo: '🐉', share: 0.12 },
    ...(params.has('many') ? [{ id: 'cats', name: 'Junior F', logo: '🐱', share: 0.58 }, { id: 'whales', name: 'Junior G', logo: '🐳', share: 0.61 }, { id: 'bees', name: 'Junior H', logo: '🐝', share: 0.35 }, { id: 'bears', name: 'Junior I', logo: '🐻', share: 0.84 }] : [])
];

// WMO weather codes, the same ones the live weather reading carries.
export const WEATHER = {
    clear: { code: 0, cloudCover: 4, windSpeed: 6 },
    partly: { code: 2, cloudCover: 45, windSpeed: 12 },
    overcast: { code: 3, cloudCover: 95, windSpeed: 14 },
    fog: { code: 45, cloudCover: 90, windSpeed: 3 },
    drizzle: { code: 53, cloudCover: 90, windSpeed: 10 },
    rain: { code: 63, cloudCover: 95, windSpeed: 18 },
    heavy: { code: 65, cloudCover: 100, windSpeed: 30 },
    showers: { code: 80, cloudCover: 60, windSpeed: 16 },
    snow: { code: 73, cloudCover: 95, windSpeed: 8 },
    storm: { code: 95, cloudCover: 100, windSpeed: 34 },
    windy: { code: 2, cloudCover: 40, windSpeed: 42, windDirection: 270 }
};

const HOUR = 60 * 60 * 1000;
/** A clock (now + sunrise + sunset) that lands in the chosen light. */
export function clockFor(time) {
    const now = Date.now();
    const table = {
        dawn: { sunrise: now + 10 * 60 * 1000, sunset: now + 12 * HOUR },
        morning: { sunrise: now - 2 * HOUR, sunset: now + 9 * HOUR },
        noon: { sunrise: now - 6 * HOUR, sunset: now + 6 * HOUR },
        golden: { sunrise: now - 11 * HOUR, sunset: now + 40 * 60 * 1000 },
        twilight: { sunrise: now - 12 * HOUR, sunset: now - 20 * 60 * 1000 },
        night: { sunrise: now + 8 * HOUR, sunset: now - 3 * HOUR }
    };
    return table[time] ? { now, ...table[time] } : null;
}

// &over=owls:121,books:104 sets those parties' share of the goal (past 100% too).
const overs = new Map((params.get('over') || '').split(',').filter(Boolean).map((pair) => pair.split(':')));

const KIDS = ['Anna', 'Nikos', 'Maria', 'Petros', 'Eleni', 'Alexandros', 'Dafne', 'Leo', 'Zoe', 'Orion', 'Iris', 'Kostas', 'Christina', 'Filippos', 'Melina', 'Stathis', 'Ariadne', 'Vasilis', 'Thalia', 'Minas'];

// Most children have made their Living Hero; &heroes=0 shows a school where nobody has yet.
const HOUSES = ['dragon_flame', 'owl_wisdom', 'phoenix_rising', 'grizzly_might'];
const heroFor = (party, i) => (params.get('heroes') === '0' || (party * 3 + i) % 4 === 3 ? null : { ...heroFromPreset(PRESETS[(party * 11 + i * 5) % PRESETS.length].id), calling: CALLINGS[(party + i) % CALLINGS.length], house: HOUSES[(party + i) % 4] });

// Hero Seals of the class in session, on the road behind it (&seals=0 leaves them out).
const PRESSED = [['virtue_focus', 0.08], ['steadfast', 0.27], ['virtue_creativity', 0.45], ['wild_early_light', 0.46], ['open_hand', 0.63], ['four_winds', 0.85]];
const sealsFor = (progress) => (params.get('seals') === '0' ? [] : sealStones(PRESSED.map(([sealId, share], i) => ({
    studentId: `k${i}`, name: KIDS[i], sealId, date: `2026-10-${String(3 + i * 2).padStart(2, '0')}`, found: i, at: Math.min(100, progress) * share
}))));

export function league(leaderPercent) {
    const goal = 140;
    const board = PARTIES.slice(0, Number(params.get('classes') ?? PARTIES.length)).map((party, index) => {
        const over = Number(overs.get(party.id)) || 0;
        const stars = over ? Math.round((goal * over) / 100) : Math.round((goal * leaderPercent * party.share) / 100);
        return {
            id: party.id,
            name: party.name,
            logo: party.logo,
            rank: index + 1,
            goals: { diamond: goal },
            currentMonthlyStars: stars,
            progress: (stars / goal) * 100,
            classQuestBonus: index === 0 ? 4 : 0,
            weeklyStars: 12 - index * 2,
            difficulty: [2, 3, 0, 4, 6][index] ?? 0,
            portal: evaluatePortal({
                level: ([2, 3, 0, 4, 6][index] ?? 0) + 1,
                goal,
                heroStars: Array.from({ length: 10 }, (_, i) => (index === 0 && i > 6 ? 1 : (index === 0 ? stars / 7 : stars / 10))),
                virtueStars: { teamwork: stars / 4, creativity: stars / 4, respect: stars / 4, focus: index === 1 ? 2 : stars / 4 },
                completed: (params.get('inside') || '').split(',').includes(party.id)
            }),
            createdBy: { uid: 'preview' },
            topSkill: 'teamwork',
            totalGold: 240,
            adventureCount: 3,
            seals: sealsFor((stars / goal) * 100),
            // &kids=24 fills the parties, to see big classes in the Party Book.
            heroes: Array.from({ length: Number(params.get('kids') ?? 9) }, (_, i) => ({ id: `${party.id}-k${i}`, name: KIDS[i % KIDS.length] + (i >= KIDS.length ? ' B' : ''), stars: 14 - i, hero: heroFor(index, i) }))
        };
    }).sort((a, b) => b.progress - a.progress);
    board.forEach((party) => { delete party.rank; });
    return board;
}
