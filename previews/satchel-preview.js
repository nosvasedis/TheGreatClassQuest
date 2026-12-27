// Satchel preview: the real window with made-up heroes, no Firebase.
// /satchel-preview.html?hero=helen|nikos|empty|none[&tab=relics|treasures|seals][&mobile=1]
import '../styles/hero_seals.css';
import '../styles/legendary_relics.css';
import '../ui/core/relicAurora.js';
import * as state from '../state.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { trophyRoomModalsHTML } from '../templates/modals/trophyRoom.js';
import { openTrophyRoomModal } from '../ui/modals/trophyRoom.js';
import { buildSealBook } from '../features/heroSealsCore.mjs';
import { buildOathKeepsake } from '../features/emberOathCore.mjs';

applySubscriptionPreview({ tier: 'elite' });
const params = new URLSearchParams(location.search);
if (params.has('mobile')) document.body.classList.add('gcq-mobile');
document.getElementById('pv-root').innerHTML = trophyRoomModalsHTML;

const face = (bg, fur) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><circle cx="28" cy="30" r="13" fill="${fur}"/><circle cx="72" cy="30" r="13" fill="${fur}"/><circle cx="50" cy="58" r="32" fill="${fur}"/><circle cx="39" cy="54" r="5" fill="#2b2140"/><circle cx="61" cy="54" r="5" fill="#2b2140"/><ellipse cx="50" cy="68" rx="7" ry="5" fill="#7a3040"/></svg>`);
const ware = (id, name, icon, tier, acquiredAt) => ({ id, name, icon, tier, acquiredAt, description: 'A made-up treasure for this preview.' });
const press = (date) => ({ date, note: 'Sample', found: Date.now() - 9e6 });

const students = [
    { id: 'helen', name: 'Helen Oikonomopoulou', classId: 'c1', heroClass: 'Guardian', guildId: 'owl_wisdom', avatar: face('#7dd3fc', '#f9a28b') },
    { id: 'nikos', name: 'Nikos Georgiou', classId: 'c1', avatar: face('#fde68a', '#a16207') },
    { id: 'empty', name: 'Eleni Dimitriou', classId: 'c1', avatar: face('#c4b5fd', '#64748b') },
    ...['Kostas', 'Sofia', 'Marios', 'Anna', 'Petros', 'Iris', 'Lukas', 'Zoe'].map((name, i) => ({ id: `s${i}`, name: `${name} Example`, classId: 'c1' })),
];
state.setAllStudents(students);
state.setAllStudentScores([
    {
        id: 'helen', gold: 121.5, hasGildedEffect: true, gloryBannerCharges: 2,
        heroSeals: {
            book: buildSealBook({ studentId: 'helen', heroClass: 'Guardian', guildId: 'owl_wisdom', trials: [{ pct: 74 }], hasOccasion: true }),
            earned: { virtue_respect: press('2026-09-09'), virtue_teamwork: press('2026-09-16'), open_hand: press('2026-09-23'), wild_candle: press('2026-10-02'), path_guardian: press('2026-10-04') },
        },
        inventory: [
            { id: 'leg_aurum', name: 'Aurum Satchel', icon: '💰' }, { id: 'leg_aurum', name: 'Aurum Satchel', icon: '💰' }, { id: 'leg_quill', name: "Archivist's Quill", icon: '✒️' }, { id: 'leg_kindness', name: 'Kindness Locket', icon: '💗' },
            ware('w1', 'Moonlit Lantern', '🏮', 'rare', '2026-10-02'), ware('w2', 'Golden Acorn', '🌰', 'common', '2026-09-12'), ware('w3', 'Singing Shell', '🐚', 'common', '2026-10-11'),
            ware('w4', 'Sky Map', '🗺️', 'common', '2026-10-15'), ware('w5', 'Bronze Bell', '🔔', 'common', '2026-10-19'), ware('w6', 'Snow Globe', '🔮', 'common', '2026-12-03'),
            ware('w7', 'Dragon Egg Lamp', '🐉', 'legendary', '2026-12-10'),
            { id: 'quiz', name: 'Quiz Crown', icon: '👑', source: 'quiz_prize', tier: 'rare', acquiredAt: '2026-10-28' },
            buildOathKeepsake({ id: 'o1', legendLine: "Kept The Artist's Promise: I draw a four-picture comic." }, '2026-10-21'),
        ],
    },
    { id: 'nikos', gold: 40, inventory: [ware('n1', 'Golden Acorn', '🌰', 'common', '2026-09-12')] },
    { id: 'empty', gold: 5, inventory: [] },
]);
state.setAllTeachersClasses([{ id: 'c1', name: 'The A Crowns', logo: '👑', questLevel: 'A' }]);
state.setGlobalSelectedClass?.('c1', false);

const hero = params.get('hero') || 'helen';
openTrophyRoomModal(hero === 'none' ? 'helen' : hero);
if (params.has('tab')) document.querySelector(`[data-tr-tab="${params.get('tab')}"]`)?.click();
if (hero === 'none') import('../ui/modals/trophyRoom.js').then((m) => m.renderTrophyRoomContent(''));
