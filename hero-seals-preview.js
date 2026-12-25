// Hero Seals preview: the real markup with sample heroes, no Firebase.
// /hero-seals-preview.html?view=catalogue|folio|trophy|notice|pressing|opens|class[&seal=steadfast][&lite=1][&shot=1]
import './styles/student_analytics.css';
import './styles/notifications.css';
import './styles/hero_seals.css';
import './styles/satchel.css';
import './styles/seal_scene.css';
import { notify } from './ui/effects.js';
import { openSealPressing } from './features/sealScene.js';
import { sealStones } from './features/sealRoadCore.mjs';
import { classSheetHtml, sealSceneHtml } from './features/sealSceneView.mjs';
import { sealOutlook, sealsWithinReach } from './features/sealProgressCore.mjs';
import { SEALS, bookSealIds, buildSealBook, buildSealBookView, collectNewSeals, sealArtHtml } from './features/heroSealsCore.mjs';
import { heroSealsNoticeCopy, escSeal, pickedStoryHtml, sealBadgeHtml, sealBookPanelHtml } from './features/heroSealsView.mjs';
import { studentAnalyticsModalHTML } from './templates/modals/studentAnalytics.js';
import { trophyRoomModalsHTML } from './templates/modals/trophyRoom.js';
import { renderTrophyRosterHtml, renderTrophySatchelHtml } from './ui/modals/trophyRoomView.js';
import { buildTrophySatchel } from './features/trophyRoomCore.mjs';

const params = new URLSearchParams(location.search);
const viewName = params.get('view') || 'catalogue';
const lite = params.has('lite');
const root = document.getElementById('pv-root');
const T = Date.now();

const maria = { id: 'maria', name: 'Maria Papadopoulou', heroClass: 'Guardian', guildId: 'owl_wisdom', birthday: '2016-10-02' };
const nikos = { id: 'nikos', name: 'Nikos Georgiou', heroClass: 'Sage', guildId: 'dragon_flame' };
const eleni = { id: 'eleni', name: 'Eleni Dimitriou', guildId: 'phoenix_rising' };

const press = (date, note, ago, extra = {}) => ({ date, note, found: T - ago, ...extra });
const mariaSeals = {
    book: buildSealBook({ studentId: 'maria', heroClass: 'Guardian', guildId: 'owl_wisdom', trials: [{ pct: 74 }], hasOccasion: true }),
    earned: {
        virtue_respect: press('2026-09-09', 'First Respect star', 9e6, { late: true }),
        virtue_teamwork: press('2026-09-16', 'First Teamwork star', 9e6, { late: true }),
        open_hand: press('2026-09-23', "First Hero's Boon given", 9e6, { late: true }),
        wild_candle: press('2026-10-02', 'A star on a special day', 9e6, { late: true }),
        virtue_focus: press('2026-10-04', 'First Focus star', 3000),
        path_guardian: press('2026-10-04', 'Hero Path level 1', 2500),
    },
};
const nikosSeals = {
    book: buildSealBook({ studentId: 'nikos', heroClass: 'Sage', guildId: 'dragon_flame', trials: [{ pct: 91 }] }),
    earned: { steadfast: press('2026-10-04', 'Ten lessons in a row', 2000), quiz_champion: press('2026-10-04', 'Quiz Champion', 1900) },
};
const eleniSeals = {
    book: buildSealBook({ studentId: 'eleni', guildId: 'phoenix_rising', recentAbsences: 2 }),
    earned: { hearth_return: press('2026-10-04', 'A star on the first lesson back', 1500) },
};

const rows = [
    { student: maria, heroSeals: mariaSeals, classLabel: 'Fifth Grade Owls' },
    { student: nikos, heroSeals: nikosSeals, classLabel: 'Fifth Grade Owls' },
    { student: eleni, heroSeals: eleniSeals, classLabel: 'Fifth Grade Owls' },
];

// Maria's month so far, as plain facts: what her waiting seals still need is worked out by the real code.
const day = (d) => `2026-10-${String(d).padStart(2, '0')}`;
const facts = {
    today: day(16), lessons: [day(2), day(4), day(7), day(9), day(11), day(14), day(16)], absences: [],
    awards: [[2, 'respect'], [4, 'focus'], [7, 'teamwork'], [9, 'respect'], [11, 'teamwork'], [14, 'focus'], [16, 'respect']].map(([d, reason]) => ({ date: day(d), reason, stars: 1 })),
    trials: [{ date: day(4), type: 'test', pct: 78 }, { date: day(9), type: 'test', pct: 74 }, { date: day(14), type: 'test', pct: 81 }],
    boonsGiven: [day(4)], boonsReceived: [], heroClass: 'Guardian', heroLevel: 1, guildId: 'owl_wisdom', inventoryCount: 2, occasions: ['10-02'],
};
const outlook = sealOutlook(bookSealIds(mariaSeals.book), facts, mariaSeals.earned);

function catalogue() {
    root.innerHTML = `<div class="pv-cat">${Object.values(SEALS).map((s) => `
        <figure>${sealArtHtml(s, { size: 72 })}<figcaption>${s.name}<small>${s.family}</small></figcaption></figure>`).join('')}
        <figure>${sealArtHtml('steadfast', { earned: false, size: 72 })}<figcaption>Not yet pressed<small>impression</small></figcaption></figure>
    </div>`;
}

function folio() {
    root.innerHTML = studentAnalyticsModalHTML;
    const overlay = document.getElementById('student-analytics-modal');
    overlay.classList.remove('hidden');
    if (lite) overlay.classList.add('sf--lite');
    document.getElementById('sf-head').innerHTML = `<div class="sf-id"><div class="sf-portrait"><span class="sf-portrait__initial">M</span><span class="sf-portrait__badge">🛡️</span></div>
        <div class="sf-id__text"><p class="sf-id__kicker">Scholar’s Folio</p><h2 id="sf-name" class="sf-id__name">Maria Papadopoulou</h2>
        <p class="sf-id__meta"><span>🛡️ Guardian</span><span>🦉 Fifth Grade Owls</span></p>
        <div class="sf-id__chips"><span class="sf-chip">2nd of 18</span><button type="button" class="sf-chip sf-chip--seals">${sealBadgeHtml('path_guardian', 28)}6 Hero Seals</button></div></div></div>`;
    document.querySelectorAll('.sf-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.sfTab === 'seals'));
    document.getElementById('sf-seal-count').textContent = '6';
    document.getElementById('sf-range').hidden = true;
    ['overview', 'trials', 'oracle'].forEach((n) => { document.getElementById(`sf-panel-${n}`).hidden = true; });
    const panel = document.getElementById('sf-panel-seals');
    panel.hidden = false;
    panel.classList.add('is-entering');
    const seals = buildSealBookView({ student: maria, heroSeals: mariaSeals, outlook });
    document.getElementById('sf-seal-mark').innerHTML = sealBadgeHtml('path_guardian', 26);
    const draw = (pick) => { panel.innerHTML = sealBookPanelHtml(seals, maria, { pick }); };
    draw(params.get('seal') || '');
    panel.addEventListener('click', (event) => {
        const pick = event.target.closest('[data-seal-pick]')?.dataset.sealPick;
        if (!pick) return;
        panel.querySelector('[data-seal-story]').innerHTML = pickedStoryHtml(seals, pick);
        panel.querySelectorAll('.sbk-place').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.sealPick === pick)));
    });
}

function trophy() {
    root.innerHTML = trophyRoomModalsHTML;
    const modal = document.getElementById('trophy-room-modal');
    modal.classList.remove('hidden');
    document.getElementById('trophy-room-roster').innerHTML = renderTrophyRosterHtml([
        { id: 'maria', name: 'Maria Papadopoulou', total: 3, ready: 1 }, { id: 'nikos', name: 'Nikos Georgiou', total: 1, ready: 0 },
        { id: 'eleni', name: 'Eleni Dimitriou', total: 0, ready: 0 }, { id: 'kostas', name: 'Kostas Ioannou', total: 2, ready: 0 },
    ], 'maria');
    const satchel = buildTrophySatchel([
        { name: 'Elixir of Luck', icon: '🍀', description: '50% chance of a bonus star.' },
        { name: 'Owl Reading Lamp', icon: '🦉', description: 'A cosy autumn treasure.', acquiredAt: '2026-09-20' },
        { name: 'A Kept Promise', icon: '🔥', description: 'A small promise, kept with care.', source: 'ember_oath', acquiredAt: '2026-09-28' },
    ], { isUsable: (n) => n === 'Elixir of Luck' });
    document.getElementById('trophy-room-content').innerHTML = renderTrophySatchelHtml({
        student: maria, tab: 'seals', classLabel: '🦉 Fifth Grade Owls', gold: 46, satchel, effects: [],
        seals: buildSealBookView({ student: maria, heroSeals: mariaSeals }),
    });
    document.querySelector('.tr-satchel')?.classList.add('tr-satchel--enter');
}

const pressing = (since = T - 60000) => openSealPressing(collectNewSeals(rows, since));

/** The class's page with a made-up month. */
function classPage() {
    const names = ['Anna Vlachou', 'Dafne Ioannou', 'Kostas Alexiou', 'Leo Markou', 'Melina Kyriakou', 'Orion Pappas', 'Petros Nikolaou', 'Thalia Roussou', 'Zoe Laskari'];
    const ids = Object.keys(SEALS);
    const heroes = [maria, nikos, eleni, ...names.map((name, i) => ({ id: `h${i}`, name }))].sort((a, b) => a.name.localeCompare(b.name));
    const press = (student, sealId, d, at) => ({ at, seals: [{ studentId: student.id, name: student.name, sealId, date: day(d), found: d, at }], top: { studentId: student.id, sealId } });
    const shared = press(heroes[3], 'virtue_creativity', 7, 34);
    shared.seals.push({ studentId: 'nikos', name: 'Nikos Georgiou', sealId: 'wild_early_light', date: day(7), found: 6, at: 34 });
    const others = heroes.map((student, i) => ({ student, outlook: { [['four_winds', 'steadfast', 'wild_chain', 'virtue_creativity', 'wild_generous', 'guild_dragon_flame'][i % 6]]: [
        { have: 3, need: 4, next: 'Creativity this month', near: 0.75 }, { have: 8, need: 10, next: '2 more lessons in a row', near: 0.8 }, { have: 4, need: 5, next: '1 more lesson in a row with a star', near: 0.81 },
        { have: 0, need: 1, next: 'One star for Creativity', near: 0.55 }, { have: 2, need: 3, next: "1 more Hero's Boon to give", near: 0.66 }, { have: 9, need: 10, next: '1 more star this month', near: 0.9 }][i % 6] } }));
    const host = document.createElement('div');
    host.className = 'ssc is-in';
    host.innerHTML = sealSceneHtml(classSheetHtml({
        name: 'Fifth Grade Owls', logo: '🦉', month: 'October', reach: 72, canOpen: true,
        stones: sealStones([press(maria, 'virtue_focus', 4, 9), press(nikos, 'steadfast', 5, 21), shared, press(heroes[6], 'open_hand', 9, 48), press(maria, 'four_winds', 14, 66)].flatMap((stone) => stone.seals), innerWidth < 760 ? 15 : 5),
        close: sealsWithinReach(others, { limit: params.has('solo') ? 0 : 6 }),
        heroes: heroes.map((student, i) => ({ student, count: 3 + ((i * 5) % 9), total: 16, latest: [ids[i], ids[(i * 7 + 4) % 35], ids[(i * 3 + 11) % 35]].map((id) => SEALS[id]) }))
    }));
    document.body.appendChild(host);
}

function notice() {
    catalogue();
    const host = document.createElement('div');
    host.id = 'toast-container';
    document.body.appendChild(host);
    const groups = collectNewSeals(rows, T - 60000);
    const { title, sub } = heroSealsNoticeCopy(groups);
    notify({
        type: 'praise',
        title: 'Hero Seals',
        icon: sealArtHtml(groups[0].seals[0], { size: 46, className: 'hs-herald-seal' }),
        message: `${escSeal(title)}<span class="hs-herald-sub">${escSeal(sub)}</span>`,
        duration: 0,
        action: { label: 'See them pressed', icon: 'fa-stamp', onClick: () => pressing() },
    });
}

({ catalogue, folio, trophy, notice, pressing: () => pressing(), opens: () => pressing(1), class: classPage })[viewName]?.();
if (params.has('shot')) document.body.classList.add('pv-shot');
document.getElementById('pv-toolbar').innerHTML = ['catalogue', 'folio', 'trophy', 'notice', 'pressing', 'opens', 'class']
    .map((v) => `<a href="?view=${v}">${v}</a>`).join('') + `<a href="?view=${viewName}&lite=1">lite</a>`;
