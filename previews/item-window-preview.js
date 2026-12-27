// Item window preview: the close-up of one Satchel item and the Use moment, with a made-up hero.
// Nothing is read or saved: pressing Use here plays a pretend answer.
// /item-window-preview.html?[item=<number>][&one=1][&hero=long][&rite=ask|blocked|keepsake|fail][&lite=1][&mobile=1]
import '../styles/legendary_relics.css';
import '../ui/core/relicAurora.js';
import * as state from '../state.js';
import { buildOathKeepsake } from '../features/emberOathCore.mjs';
import { keepsakeFor } from '../features/oathStarPath.mjs';
import { currentArtifactFor } from '../features/powerUps.js';
import { legendaryArtSvg } from '../features/legendaryArt.mjs';
import { openItemCloseUp } from '../ui/core/itemCloseUp.js';
import { openItemUseRite } from '../ui/core/itemUseRite.js';

const q = new URLSearchParams(location.search);
if (q.has('mobile')) document.body.classList.add('gcq-mobile');
if (q.has('lite')) document.documentElement.dataset.wxLite = '1';

const ART = '/assets/ceremony/art/';
const load = (src) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });

/** A square picture like the Market paints: one thing on a background of its own. */
async function picture(thing, paint, { size = 512, scale = 0.72, foot = 0.86 } = {}) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    paint(g, size);
    const img = await load(ART + thing + '.webp');
    const k = Math.min(size * scale / img.width, size * scale / img.height);
    const w = img.width * k; const h = img.height * k;
    const x = (size - w) / 2; const y = size * foot - h;
    const s = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.46);
    s.addColorStop(0, 'rgba(30,12,30,.5)'); s.addColorStop(1, 'rgba(30,12,30,0)');
    g.save(); g.translate(size / 2, size * foot - h * 0.02); g.scale(1, 0.2); g.fillStyle = s; g.fillRect(-w, -w, w * 2, w * 2); g.restore();
    g.drawImage(img, x, y, w, h);
    return c.toDataURL('image/jpeg', 0.82);
}
const flat = (color) => (g, s) => { g.fillStyle = color; g.fillRect(0, 0, s, s); };
const round = (a, b) => (g, s) => { const r = g.createRadialGradient(s * 0.5, s * 0.42, 0, s * 0.5, s * 0.5, s * 0.72); r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, s, s); };
const twoColours = (g, s) => {
    g.fillStyle = '#f2b8a2'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#5d8f86'; g.fillRect(0, s * 0.68, s, s);
};
const busy = (hills) => (g, s) => {
    g.drawImage(hills, hills.width * 0.1, 0, hills.height, hills.height, 0, 0, s, s);
    for (let i = 0; i < 260; i++) {
        const v = Math.sin(i * 127.1) * 43758.5; const r1 = v - Math.floor(v); const u = Math.sin(i * 311.7) * 24634.6; const r2 = u - Math.floor(u);
        g.fillStyle = ['#ffd35a', '#e24d61', '#fff6d6', '#7a51c9', '#41b87b'][i % 5]; g.globalAlpha = 0.75;
        g.beginPath(); g.arc(r1 * s, r2 * s, 3 + (i % 7), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
};

const hills = await load(ART + 'castle-sunset.webp');
const [white, grey, dark, split, wild, cream, small] = await Promise.all([
    picture('garden-pot-gold', flat('#ffffff')),
    picture('lantern', round('#d9d9de', '#8f9097')),
    picture('crown', round('#4a2f74', '#0d0820'), { foot: 0.76 }),
    picture('garden-pot', twoColours),
    picture('shield-gold', busy(hills), { scale: 0.66, foot: 0.84 }),
    picture('bowl', round('#fff2cf', '#e6b877'), { foot: 0.8 }),
    picture('seal', flat('#bfe3d2'), { size: 160 }),
]);

const face = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#7dd3fc"/><circle cx="28" cy="30" r="13" fill="#f9a28b"/><circle cx="72" cy="30" r="13" fill="#f9a28b"/><circle cx="50" cy="54" r="32" fill="#f9a28b"/><circle cx="39" cy="50" r="4" fill="#3a2340"/><circle cx="61" cy="50" r="4" fill="#3a2340"/><ellipse cx="50" cy="64" rx="8" ry="5" fill="#7a3d3a"/></svg>');
const ware = (id, name, tier, acquiredAt, image, description, extra = {}) => ({ id, name, icon: '🎁', tier, acquiredAt, image, description, ...extra });
const relic = (id) => ({ id, name: currentArtifactFor({ id }).name, icon: currentArtifactFor({ id }).icon });

export const ITEMS = [
    ware('w1', 'Golden Garden Pot', 'common', '2026-10-02', white, 'Whatever you plant in it grows a little brighter than the seed promised.'),
    ware('w2', 'Moonlit Lantern', 'rare', '2026-11-12', grey, 'A warm glow for dark reading corners.'),
    ware('w3', 'Crown of the Quiet Night', 'legendary', '2026-12-10', dark, 'It hums softly when somebody nearby tells the truth.', { source: 'quiz_prize' }),
    ware('w4', 'Terracotta Wish Pot', 'common', '2026-10-15', split, 'Drop in a wish and shake twice.'),
    ware('w5', 'Festival Shield', 'legendary', '2026-12-19', wild, 'Painted by every hand in the class on the last day before the holidays.'),
    ware('w6', "Grandmother Frost's Extraordinary Marshmallow Snowglobe Bowl", 'legendary', '2026-12-21', cream, 'A thoroughly extraordinary bowl whose marshmallow snowflakes never, ever stop falling. Shake it on the first cold morning of December, count to eleven, and the smallest snowflake will whisper what tomorrow brings to everyone who listened carefully all week.'),
    ware('w7', 'Counterclockwise Thunderstormwatcher', 'common', '2026-10-19', small, 'Small picture, long word.'),
    ware('w8', 'Golden Acorn', 'common', '2026-09-12', '', 'It fell from the oldest tree in the realm.'),
    ware('w9', 'Dragon Egg Lamp', 'legendary', '2026-12-03', '/no-such-picture.webp', 'Its picture is lost, so our own drawing stands in.'),
    buildOathKeepsake({ id: 'o1', legendLine: "Kept The Artist's Promise: I draw a four-picture comic every week and show it to my little brother." }, '2026-10-21'),
    keepsakeFor(3, { studentId: 'helen', date: '2026-10-28' }),
    keepsakeFor(8, { studentId: 'helen', date: '2026-11-28' }),
    { id: 'old1', name: 'Πυξίδα του Χειμωνιάτικου Ουρανού', icon: '🧭', price: 40, acquiredAt: '2026-01-19', description: 'Δείχνει πάντα τον δρόμο για το σπίτι.' },
    relic('leg_aurum'), relic('leg_aurum'), relic('leg_kindness'), relic('leg_pathfinder'), relic('leg_hourglass'), relic('leg_glory_crown'), relic('leg_quill'), relic('leg_protagonist'), relic('leg_luck'),
];
const student = { id: 'helen', name: q.get('hero') === 'long' ? 'Konstantinos-Alexandros Papadimitrakopoulos' : 'Helen Example', classId: 'c1', guildId: 'owl_wisdom', avatar: face };
const inventory = q.has('one') ? [ITEMS[Number(q.get('item') || 0)]] : ITEMS;
state.setAllStudents([student]);
state.setAllStudentScores([{ id: 'helen', gold: 40, inventory, hasGildedEffect: true, storyWeaverDoubleNext: true }]);
state.setAllTeachersClasses([{ id: 'c1', name: 'The A Crowns', logo: '👑', questLevel: 'A' }]);

/** A pretend Use, with the same words the real one says. Never touches the school. */
function pretendUse(studentId, index, mode = '') {
    const item = inventory[index];
    const now = currentArtifactFor(item) || item;
    const riteItem = { id: now.id, name: now.name, icon: now.icon, image: item.image, artId: legendaryArtSvg(now.id) ? now.id : '' };
    if (mode === 'keepsake') { openItemUseRite({ kind: 'keepsake', student, item: riteItem, blockedTitle: `${now.name} is a keepsake`, blocked: 'It has no power to use. It stays in the Satchel for good, a memory of the quest.' }); return Promise.resolve(); }
    if (mode === 'blocked') { openItemUseRite({ kind: 'relic', student, item: riteItem, blockedTitle: 'The map is resting', blocked: 'The class already used the Pathfinder’s Map this month. Keep it for next month’s quest.' }); return Promise.resolve(); }
    return new Promise((resolve) => openItemUseRite({
        kind: 'relic', student, item: riteItem, question: `Use the ${now.name.replace(/^The\s+/i, '')}?`, effect: now.description, note: 'A relic is spent when it is used.',
        onCancel: resolve,
        onConfirm: async () => { await new Promise((r) => setTimeout(r, 500)); resolve(); return mode === 'fail' ? { ok: false, message: 'No active timer found for this class right now.' } : { ok: true, feedback: { icon: now.icon, title: 'Voucher activated', body: `${student.name} now has 50% off their next Mystic Market purchase this month.` } }; },
    }));
}

const box = document.getElementById('pv');
box.innerHTML = inventory.map((it, i) => `<button type="button" class="pv-tile" data-i="${i}">${legendaryArtSvg(it.id) || (it.image ? '<img alt="">' : `<b>${it.icon}</b>`)}<span></span></button>`).join('');
box.querySelectorAll('.pv-tile').forEach((el, i) => {
    el.querySelector('span').textContent = inventory[i].name;
    const img = el.querySelector('img');
    if (img && !legendaryArtSvg(inventory[i].id)) img.src = inventory[i].image;
    el.addEventListener('click', () => openItemCloseUp({ item: inventory[i], studentId: 'helen', index: i, from: el.firstElementChild, useItem: pretendUse }));
});
if (q.has('rite')) pretendUse('helen', Number(q.get('item') || 13), q.get('rite'));
else if (q.has('item')) box.querySelector(`[data-i="${q.has('one') ? 0 : Number(q.get('item'))}"]`)?.click();
window.pvReady = true;
