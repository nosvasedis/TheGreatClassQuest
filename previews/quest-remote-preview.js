// Quest Remote preview: every Wand screen and every projector overlay with sample data. The markup and
// styles are the real ones; there is no sign-in, no Firebase and nothing is ever sent.
// /quest-remote-preview.html?scene=stars   (add &shot=1 to hide the links, &lite=1 for a weak
// device, &light=night &tone=rain &month=5 for another sky)
import '../styles/quest_remote.css';
import '../styles/quest_remote_wand.css';
import '../styles/quest_remote_duels.css';
import { dressLand } from '../features/questRemote/remoteLand.js';
import { landHtml } from '../features/questRemote/remoteLandView.mjs';
import * as view from '../features/questRemote/remoteWandView.mjs';
import { duelsWandHtml, duelsLauncherHtml, showGamesHtml, teamLookSheetHtml } from '../features/questRemote/duelsWandView.mjs';
import * as stageView from '../features/questRemote/remoteStageView.mjs';
import { finishShowdown, createShowdown, scoreShowdown, showdownPanel, buildStageSummary, CHARM_SOUNDS } from '../features/questRemote/remoteCore.mjs';
import { TEAM_BANNERS, TEAM_ICONS } from '../features/teamMakerCore.mjs';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') || 'stars';
const lite = params.has('lite');
for (const [key, name] of [['light', 'wxLight'], ['tone', 'wxTone']]) if (params.has(key)) document.documentElement.dataset[name] = params.get(key);
if (['night', 'twilight'].includes(params.get('light'))) document.documentElement.dataset.wxNight = '1';
const WHEN = params.has('month') ? new Date(2026, Number(params.get('month')) - 1, 15) : new Date();
if (params.has('shot')) document.body.classList.add('pv-shot');

const pic = (emoji, bg) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><text x="32" y="45" font-size="36" text-anchor="middle">${emoji}</text></svg>`)}`;
const HEROES = [
    ['a', 'Alex', '🦊', '#fde68a', { stars: 2 }], ['b', 'Maya', '🐼', '#bfdbfe', {}], ['c', 'Sam', '', '', { stars: 1 }],
    ['d', 'Robin', '🦁', '#fecdd3', {}], ['e', 'Eleni', '🐯', '#fed7aa', { pending: true }], ['f', 'Nikos', '', '', { away: true }],
    ['g', 'Sofia', '🦉', '#ddd6fe', { stars: 3 }], ['h', 'Yannis', '🐸', '#bbf7d0', {}], ['i', 'Daphne', '🐬', '#bae6fd', {}],
    ['j', 'Konstantina', '🐰', '#fbcfe8', {}], ['k', 'Petros', '', '', {}], ['l', 'Lena', '🐨', '#e2e8f0', { stars: 1 }]
].map(([id, first, e, bg, more]) => ({ id, first, avatar: e ? pic(e, bg) : '', stars: 0, away: false, pending: false, ...more }));
const member = (id, first) => ({ id, first });
const FORGE = {
    className: '📚 Junior B', here: 11, away: 1, awayNames: ['Nikos'], split: 'fair', count: 3, minCount: 2, maxCount: 6,
    canToday: true, canGuilds: true, canTug: false, mode: 'race', growth: false,
    teams: [
        { name: 'Foxes', color: '#f97316', emoji: '🦊', slot: 0, stars: 41, members: [member('a', 'Alex'), member('b', 'Maya'), member('c', 'Sam'), member('j', 'Konstantina')] },
        { name: 'Dolphins', color: '#0ea5e9', emoji: '🐬', slot: 1, stars: 40, members: [member('d', 'Robin'), member('e', 'Eleni'), member('g', 'Sofia'), member('k', 'Petros')] },
        { name: 'Turtles', color: '#10b981', emoji: '🐢', slot: 2, stars: 39, members: [member('h', 'Yannis'), member('i', 'Daphne'), member('l', 'Lena')] }
    ],
    rules: { style: 'buzz', goal: 'points', goalN: 10, clock: 20, autoClock: true, streak: true, underdog: false, hotseat: true, deck: 'words', mode: 'race', lives: 3, tugN: 5 },
    words: {
        leagues: [{ id: 'junior-b', label: 'Junior B', on: true }, { id: 'a', label: 'A', on: false }, { id: 'b', label: 'B', on: false }],
        topics: [['🏠', 'Home'], ['🐾', 'Animals'], ['🍎', 'Food'], ['⚽', 'Sports'], ['🌦️', 'Weather'], ['🎒', 'School'], ['👕', 'Clothes'], ['🚌', 'Travel']].map(([icon, label], i) => ({ n: i + 1, icon, label, on: i >= 2 && i <= 4 })),
        kinds: [{ key: 'meaning', label: 'Meanings', hint: 'Greek both ways', on: true }, { key: 'gap', label: 'Gap-fill', hint: 'From the book’s sentences', on: true }, { key: 'spell', label: 'Spelling', hint: 'Which is spelled right', on: false }],
        summary: ['Food', 'Sports', 'Weather']
    }
};
const FACES = Object.fromEntries(HEROES.map((h) => [h.id, { name: h.first, avatar: h.avatar }]));
function showdown(rules = {}) {
    let sd = createShowdown([
        { name: 'Foxes', color: '#f97316', emoji: '🦊', members: ['a', 'b', 'c'] }, { name: 'Dolphins', color: '#0ea5e9', emoji: '🐬', members: ['d', 'e', 'g'] },
        { name: 'Turtles', color: '#10b981', emoji: '🐢', members: ['h', 'i', 'l'] }, { name: 'Bees', color: '#eab308', emoji: '🐝', members: ['j', 'k'] }
    ], { title: '📚 Junior B · Tuesday', rules: { goal: 'points', goalN: 10, clock: 20, ...rules } });
    [0, 1, 0, 0, 2, 0, 1, 3].forEach((i) => { sd = scoreShowdown(sd, i); });
    return sd;
}
/** Two teams: Tug of War, or a Growth Festival garden. */
function duo(rules = {}, growth = false) {
    let sd = createShowdown([
        { name: 'Foxes', color: '#f97316', emoji: '🦊', members: ['a', 'b', 'c', 'd'] }, { name: 'Dolphins', color: '#0ea5e9', emoji: '🐬', members: ['e', 'g', 'h', 'i'] }
    ], { title: '📚 Junior B · Tuesday', growth, rules: { goal: 'points', goalN: 5, ...rules } });
    [0, 0, 1, 0].forEach((i) => { sd = scoreShowdown(sd, i); });
    return sd;
}
const pad = (id, label, group, x, y, more = {}) => ({ id, label, group, x, y, inView: y <= 1, bg: '#ffffff', fg: '#7c2d12', border: '#fdba74', round: 'pill', ...more });
const GAMES = 'Training Grounds games';
const HOARD = 'The Vanishing Hoard';
const controls = buildStageSummary({
    surface: 'tab', tab: 'reward-ideas-tab', title: 'Training Grounds', scrollable: true,
    padActions: [
        pad('g1', 'Story Weavers', GAMES, 0.2, 0.12, { icon: 'fa-feather', kind: 'tab', on: false, bg: '#ec4899', bg2: '#be185d', fg: '#ffffff' }),
        pad('g2', HOARD, GAMES, 0.4, 0.12, { icon: 'fa-gem', kind: 'tab', on: true, bg: '#f59e0b', bg2: '#c2410c', fg: '#5b2408' }),
        pad('g3', 'The Torn Map', GAMES, 0.6, 0.12, { icon: 'fa-map', kind: 'tab', on: false, bg: '#8b5cf6', bg2: '#4338ca', fg: '#ffffff' }),
        pad('h1', 'Use lesson words', HOARD, 0.25, 0.4, { kind: 'toggle', on: true, bg: undefined }),
        pad('h2', 'Lesson words, separated by commas', HOARD, 0.5, 0.46, { kind: 'text', multiline: true, value: 'castle, lantern, brave' }),
        pad('h6', 'Treasures', HOARD, 0.7, 0.5, { kind: 'select', value: '6', options: [{ label: 'Six', value: '6' }, { label: 'Eight', value: '8' }] }),
        pad('h3', 'Hide the treasure', HOARD, 0.4, 0.62, { icon: 'fa-eye-slash', bg: '#f59e0b', bg2: '#c2410c', fg: '#ffffff' }),
        pad('h4', 'Reveal', HOARD, 0.6, 0.62, { icon: 'fa-eye' }),
        ...Array.from({ length: 9 }, (_, i) => pad(`m${i}`, `Treasure ${i + 1}`, 'On the table', 0.1 + i * 0.09, i > 5 ? 1.3 : 0.8, { icon: 'fa-gem', bg: i % 2 ? '#e0f2fe' : '#fef3c7', round: 'soft' }))
    ]
});
controls.scroll = { canUp: false, canDown: true, at: 0.1 };
const home = { ...buildStageSummary({ tab: 'award-stars-tab', title: 'Award Stars' }), crown: { mode: 'crown' }, scroll: { canUp: true, canDown: true, at: 0.4 } };
const running = { ...home, timer: { id: 1, label: 'Pair', total: 60, remainingMs: 42000 } };
const withPanel = (title, panel) => ({ ...buildStageSummary({ surface: 'overlay', tab: 'guilds-tab', title, panel, padActions: [pad('w1', 'Close', title, 0.93, 0.06, { icon: 'fa-times', bg: '#1e293b', fg: '#e2e8f0' }), pad('w2', 'Fortune Ledger', title, 0.5, 0.9, { icon: 'fa-book', bg: '#7c3aed', fg: '#ffffff' })] }), covered: true, scroll: { canUp: false, canDown: false, at: 0 } });
const quiz = withPanel('Quiz of the Week', { kind: 'quiz', screen: 'turn', question: 'Which word means “a very old building with towers”?', student: 'Maya', progress: '3 / 10', options: [{ text: 'cottage' }, { text: 'castle' }, { text: 'lantern', closed: true }, { text: 'tent' }], canSkip: true });
const wheel = withPanel('Fortune’s Wheel', { kind: 'wheel', ready: true, caption: 'Dragon Flame steps up to the wheel.', next: '' });
const picker = withPanel('Fair Picker', { kind: 'picker', name: 'Daphne', progress: '4 of 11 this round', canPass: true });
const wall = withPanel('Projector Mode', { kind: 'wall', pinned: false });
const DUEL_HEROES = HEROES.slice(0, 11).map((h, i) => ({ id: h.id, n: h.first, p: i * 2 % 7, c: ['#f97316', '#0ea5e9'][i % 2], d: i % 3 ? 1 : 0, w: i === 1 ? 2 : 0, k: i === 3 ? 1 : i === 4 ? 2 : 0 }));
const duelTeams = [{ name: 'Foxes', color: '#f97316', emoji: '🦊', pts: 12, lead: true, size: 6, names: 'Alex, Sam, Eleni, Sofia', slot: 0 }, { name: 'Dolphins', color: '#0ea5e9', emoji: '🐬', pts: 9, size: 5, names: 'Maya, Robin, Yannis', slot: 1 }];
const duels = {
    duelsetup: { view: 'setup', className: '📚 Junior B', here: 11, away: 1, teamCount: 2, source: 'guild', size: 2, bonus: 1, target: 5, bank: 'all', teams: duelTeams, music: true, canToday: true },
    duelpick: { view: 'pick', className: '📚 Junior B', duelNo: 3, teams: duelTeams, heroes: DUEL_HEROES, picked: 2, size: 2, waiting: 4, crownN: 2, crownNames: 'Robin', crownGain: 4, crownTeam: 'Dolphins', crownColor: '#0ea5e9', undo: true, music: true, canFinish: true },
    duelring: { view: 'duel', className: '📚 Junior B', duelNo: 3, target: 5, bonus: 1, teams: duelTeams, leader: 'd', undo: true, fighters: [{ id: 'd', n: 'Robin', s: 3, team: 'Dolphins', color: '#0ea5e9', lead: true }, { id: 'e', n: 'Eleni', s: 1, team: 'Foxes', color: '#f97316' }] },
    duelfinale: { view: 'finale', champ: 'Foxes win!', duels: 6, teams: duelTeams, podium: [{ place: 1, n: 'Robin', p: 12 }, { place: 2, n: 'Eleni', p: 9 }, { place: 3, n: 'Maya', p: 1 }], stars: 1, groups: [{ key: 'team', label: 'Winning team', owed: 6 }, { key: 'podium', label: 'Podium', owed: 0 }] }
};
const deckPanel = { ...showdownPanel(showdown({ deck: 'words', hotseat: true })), q: 'Which word means «φανάρι»?', opts: [{ t: 'lantern' }, { t: 'ladder' }, { t: 'letter' }, { t: 'lizard' }], card: 4, cards: 12, cardSrc: 'Yeti 2 · Unit 4' };
const avatarOf = (id) => HEROES.find((h) => h.id === id)?.avatar || '';
const LOG = [{ at: Date.now() - 4000, ok: true, text: 'Maya +2 Teamwork' }, { at: Date.now() - 90000, ok: true, text: 'Pair 1:00' }, { at: Date.now() - 130000, ok: false, text: 'That control is no longer on screen' }];
const CLASSES = [{ id: 'c1', name: 'Junior B · Tue/Thu', logo: '📚' }, { id: 'c2', name: 'A Class', logo: '🚀' }, { id: 'c3', name: 'Pre-Junior', logo: '🌸' }];
const showTabs = (game, html) => showGamesHtml(game) + html;

/** scene → [mode, stage, main html, sheet html, phase] */
const WAND = {
    choose: () => ['stars', null, view.chooserHtml([{ id: 'x', code: 'KM4R' }, { id: 'y', code: 'TW7A', wandId: 'z' }]), '', 'choose'],
    nobody: () => ['stars', null, view.chooserHtml([]), '', 'choose'],
    stars: () => ['stars', home, view.starsHtml(HEROES, {})],
    several: () => ['stars', running, view.starsHtml(HEROES, { multi: true, picked: ['b', 'd', 'h'] })],
    waiting: () => ['stars', home, view.starsHtml(HEROES.map((h) => ({ ...h, stars: 1 })), { waiting: true })],
    award: () => ['stars', home, view.starsHtml(HEROES, {}), view.awardSheetHtml(HEROES[1], { reason: 'teamwork', size: 'auto' })],
    awardmany: () => ['stars', home, view.starsHtml(HEROES, { multi: true, picked: ['b', 'd'] }), view.awardSheetHtml([HEROES[1], HEROES[3], HEROES[7], HEROES[8], HEROES[9]], { reason: '', size: '2' })],
    shining: () => ['stars', home, view.starsHtml(HEROES, {}), view.awardSheetHtml(HEROES[0], {})],
    stage: () => ['stage', controls, view.stageHtml(controls, {})],
    wheel: () => ['stage', wheel, view.stageHtml(wheel, {})],
    picker: () => ['stage', picker, view.stageHtml(picker, {})],
    wall: () => ['stage', wall, view.stageHtml(wall, {})],
    magic: () => ['magic', home, view.magicHtml(home, {})],
    lesson: () => ['lesson', running, view.lessonHtml(running, {})],
    curtained: () => ['lesson', { ...running, blackout: true, spotlight: true }, view.lessonHtml({ ...home, blackout: true, spotlight: true }, {})],
    quiz: () => ['show', quiz, view.showHtml(quiz, { secret: { quizCorrect: 1 } })],
    forge: () => ['show', home, showTabs('showdown', view.showHtml(home, { forge: FORGE }))],
    arena: () => ['show', { title: 'Showdown Arena', panel: { kind: 'showdown' } }, view.showHtml({ panel: showdownPanel(showdown()) }, { points: 1, clock: 7 })],
    deck: () => ['show', { title: 'Showdown Arena', panel: { kind: 'showdown' } }, view.showHtml({ panel: deckPanel }, { points: 1, secret: { sdCorrect: 0 } })],
    survivor: () => ['show', { title: 'Showdown Arena', panel: { kind: 'showdown' } }, view.showHtml({ panel: showdownPanel(showdown({ mode: 'survivor', goal: 'open' })) }, { points: 1, multi: true, picks: [0, 2] })],
    finale: () => ['show', { title: 'Showdown Arena', panel: { kind: 'showdown' } }, view.showHtml({ panel: { ...showdownPanel(showdown()), finished: true, stars: [{ name: 'Maya', pts: 4 }, { name: 'Robin', pts: 3 }] } }, {})],
    duels: () => ['show', home, showTabs('duels', duelsLauncherHtml({ className: '📚 Junior B' }))],
    ...Object.fromEntries(Object.entries(duels).map(([k, p]) => [k, () => ['show', { title: 'Hero Duels', panel: { kind: 'duels' } }, duelsWandHtml(p, { avatarOf })]])),
    classes: () => ['stars', home, view.starsHtml(HEROES, {}), view.classSheetHtml(CLASSES, 'c1', { follow: true })],
    spells: () => ['stars', home, view.starsHtml(HEROES, {}), view.spellsSheetHtml(LOG, Date.now(), { bound: true })],
    teamlook: () => ['show', home, showTabs('showdown', view.showHtml(home, { forge: FORGE })), teamLookSheetHtml({ slot: 0, name: '', emoji: TEAM_BANNERS[0].emoji }, TEAM_BANNERS[0], TEAM_ICONS)]
};

function drawWand([mode, stage, main, sheet = '', phase = 'bound']) {
    const el = document.createElement('div');
    el.className = `qw is-in${lite ? ' qw-lite' : ''}${params.has('shot') ? ' qw-still' : ''}`;
    el.dataset.phase = phase;
    el.dataset.mode = mode;
    el.style.setProperty('--mode-i', String(Math.max(0, view.WAND_MODES.findIndex((m) => m.key === mode))));
    el.innerHTML = view.wandShellHtml({ lite });
    dressLand(el, { now: WHEN });
    el.querySelector('[data-qw-link]').dataset.state = phase === 'choose' ? 'connecting' : 'bound';
    el.querySelector('[data-qw-link-text]').textContent = phase === 'choose' ? 'Choose a projector' : 'Bound · K M 4 R';
    el.querySelector('[data-qw-class]').textContent = '📚 Junior B';
    el.querySelectorAll('[data-qw-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.qwMode === mode));
    const now = el.querySelector('[data-qw-now]');
    if (now) { now.innerHTML = view.nowStripHtml(stage, { mode, lastStar: scene === 'award' || scene === 'waiting' ? { who: 'Maya', stars: 2 } : null }); now.hidden = !now.innerHTML; }
    el.querySelector('[data-qw-main]').innerHTML = `<div class="qw-view">${main}</div>`;
    if (sheet) {
        const s = el.querySelector('[data-qw-sheet]');
        s.innerHTML = sheet;
        s.classList.add('is-open');
    }
    if (params.has('shot')) el.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    document.body.appendChild(el);
    const y = Number(params.get('y') || 0);
    if (y) el.querySelector('[data-qw-main]').scrollTop = y;
}

function layer(cls, html) {
    const el = document.createElement('div');
    el.className = `${cls}${lite ? ' qr-lite' : ''}`;
    const scenic = /qr-(sd|bind)\b/.test(cls);
    el.innerHTML = (scenic ? landHtml({ lite }) : '') + html;
    if (scenic) { dressLand(el, { now: WHEN, light: scene === 'sdsurvivor' || scene === 'sdsplash' ? 'night' : '' }); el.dataset.mode = scene === 'sdsplash' ? 'survivor' : 'race'; }
    document.body.appendChild(el);
    return el;
}
const QR = `<svg viewBox="0 0 29 29"><rect width="29" height="29" fill="#fff"/>${Array.from({ length: 420 }, (_, i) => (((i * 7919) % 13) > 6 ? `<rect x="${i % 29}" y="${Math.floor(i / 29) * 2 % 29}" width="1" height="1" fill="#1e1b4b"/>` : '')).join('')}</svg>`;
const opts = { nameOf: (id) => FACES[id]?.name || '', faceOf: (id) => FACES[id] || null };
const BIG = {
    bind: () => layer('qr-bind is-open', stageView.bindingHtml({ qrSvg: QR, code: 'KM4R', lite })),
    bound: () => layer('qr-bind is-open', stageView.bindingHtml({ qrSvg: QR, code: 'KM4R', bound: true, lite })),
    ribbon: () => { layer('qr-ribbon is-in', stageView.starRibbonHtml({ name: 'Maya', avatar: pic('🐼', '#bfdbfe'), stars: 2, reason: 'teamwork' })); BIG.timer(); },
    timer: () => layer('qr-timer is-in', stageView.timerHtml({ label: 'Pair', seconds: 60, remainingMs: 42000 })),
    curtain: () => layer('qr-curtain is-down', stageView.curtainHtml({ lite })),
    spotlight: () => layer('qr-spot is-on', stageView.spotlightHtml({ name: 'Maya', avatar: pic('🐼', '#bfdbfe') })),
    beacon: () => { const el = layer('qr-beacon is-on', stageView.beaconHtml()); el.style.left = '62%'; el.style.top = '45%'; },
    charm: () => layer('qr-charm', stageView.charmBurstHtml(CHARM_SOUNDS[Number(params.get('n') || 0)])),
    sd: () => layer('qr-sd is-in', stageView.showdownHtml(showdown({ hotseat: true }), { secondsLeft: 7, ...opts })),
    sdcard: () => layer('qr-sd is-in', stageView.showdownHtml(showdown({ hotseat: true }), { secondsLeft: 4, secondsTotal: 20, ...opts, card: { q: 'Which word means «φανάρι»?', opts: ['lantern', 'ladder', 'letter', 'lizard'], src: 'Yeti 2 · Unit 4', n: 4, total: 12, revealed: params.has('n'), correct: 0, why: 'A lantern gives light.' } })),
    sdfinale: () => { const el = layer('qr-sd is-in', stageView.showdownFinaleHtml(finishShowdown(showdown({ hotseat: true })), opts)); el.insertAdjacentHTML('beforeend', stageView.paidBannerHtml(3, 1)); },
    sdtreasure: () => layer('qr-sd is-in', stageView.showdownHtml(showdown({ mode: 'treasure' }), opts)).dataset.mode = 'treasure',
    sdsplash: () => layer('qr-sd is-in', stageView.showdownHtml(showdown({ mode: 'survivor', goal: 'open' }), opts) + stageView.modeSplashHtml(showdown({ mode: 'survivor', goal: 'open' }))),
    sdtug: () => layer('qr-sd is-in', stageView.showdownHtml(duo({ mode: 'tug' }), opts)).dataset.mode = 'tug',
    sdgarden: () => layer('qr-sd is-in', stageView.showdownHtml(duo({}, true), opts)),
    sdgardenend: () => layer('qr-sd is-in', stageView.showdownFinaleHtml(finishShowdown(duo({}, true)), opts)),
    sdsurvivor: () => layer('qr-sd is-in', stageView.showdownHtml(showdown({ mode: 'survivor', goal: 'open' }), opts)).dataset.mode = 'survivor'
};

if (WAND[scene]) drawWand(WAND[scene]());
else {
    document.body.insertAdjacentHTML('beforeend', '<div class="pv-app"><b>Award Stars</b><span>the classroom projector</span></div>');
    (BIG[scene] || BIG.bind)();
}
document.getElementById('pv-nav').innerHTML = [...Object.keys(WAND), ...Object.keys(BIG)].map((k) => `<a href="?scene=${k}">${k}</a>`).join('');
