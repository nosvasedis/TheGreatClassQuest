// ui/modals/heroDuels.js — Hero Duels (Home › Class Actions): every hero on the projector on their own.
// The game flies in the sky: every duellist stands on an isle of their own, and every point lifts it
// towards the golden line. The class waits on its cloud and cheers. Where things stand:
// features/heroDuelsSky.mjs; the pictures: heroDuelsArt.mjs; the look: styles/hero_duels.css.
// The teacher picks 2 to 6 heroes (or lets the arena pick the ones who have waited longest), they
// duel while the teacher gives points, one is crowned, and the next duellists are picked at once.
// Optional big teams (today's Team Maker teams, or new ones made here): every finished duel banks its
// points to the duellists' teams, so the team race grows duel by duel until the teacher finishes.
// The game is kept on this computer for the day (closing and reopening carries on); nothing is saved
// on the class. The optional reward at the finale pays Showdown stars (db/actions/showdownStars.js),
// once per game and hero. Rules live in features/heroDuelsCore.mjs.
import '../../styles/class_tools.css';
import '../../styles/hero_duels.css';
import * as utils from '../../utils.js';
import { popAway } from '../windowMotion.js';
import { heroReacts } from '../core/heroReacts.js';
import { playDuelSfx, setDuelMusic, stopDuelMusic, warmDuelAudio } from '../../features/heroDuelsAudio.js';
import { makeTeams, teamsForDay, teamBanner, TEAM_MODES, MAX_TEAMS } from '../../features/teamMakerCore.mjs';
import {
    MIN_DUEL, MAX_DUEL, WIN_BONUSES, DUEL_TARGETS, BANK_MODES, DEFAULT_RULES, normalizeRules,
    createDuels, normalizeDuels, startDuel, scoreDuel, crownDuel, cancelDuel, duelLeaders, duelGains,
    teamIndexOf, teamTotals, suggestDuel, duelsFinale, rewardIds, waitingHeroes
} from '../../features/heroDuelsCore.mjs';
import { esc, classById, classRoster, selectedToolClassId, followSelectedClass, faceHtml, readClassField, reducedMotion, enterFullscreen, leaveFullscreen } from './classTools.js';
// The Wand's tiny DOM morph: a live update changes only what differs, so running animations go on.
import { morphInto } from '../../features/questRemote/wandMorph.mjs';
import { openTeamLookEditor, TEAM_LOOKS_EVENT } from './teamLookEditor.js';
import { teamIconHtml } from '../teamIcons.mjs';
import { skyHtml, nearCloudsHtml, cloudImg, isleImg, artImg, sign, skyPictures, CROWN_HTML } from './heroDuelsArt.mjs';
import { isleSpots, riseOf, starSpot, classCloud, packHeroes, fleetSpots, crowdSpots } from '../../features/heroDuelsSky.mjs';

const ROOT_ID = 'hero-duels';
const STORE_KEY = 'gcq.heroDuels.v1';
const PREF_KEY = 'gcq.heroDuels.prefs';
const UNDO_KEEP = 40;

let ui = null;
let session = null;

// ─── Storage (this computer, today only) ────────────────────────────────────────

function readStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { return {}; }
}
function storedGame(classId) {
    const game = normalizeDuels(readStore()[classId]);
    return game && game.dateKey === utils.getTodayDateString() && !game.finished ? game : null;
}
function persist() {
    try {
        const all = readStore();
        const today = utils.getTodayDateString();
        // Yesterday's games are of no use: keep only today's.
        for (const [k, v] of Object.entries(all)) if (v?.dateKey !== today) delete all[k];
        if (ui?.game) all[ui.classId] = ui.game; else if (ui) delete all[ui.classId];
        localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch { /* private window: the game still runs */ }
}
function readPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch { return {}; }
}
function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ rules: ui.setup.rules, teamCount: ui.setup.teamCount, source: ui.setup.source, music: ui.music })); } catch { /* fine */ }
}

// ─── Model helpers ──────────────────────────────────────────────────────────────

const hero = (id) => ui.byId.get(id) || { id, name: 'Hero', first: 'Hero' };
const firstOf = (id) => hero(id).first;
const teamOf = (id) => (ui.game ? teamIndexOf(ui.game, id) : -1);
/** Team `i`'s banner, with the class's own names and icons. */
const banner = (i) => teamBanner(i, ui ? readClassField(ui.classId, 'teamLooks') : null);
const teamLook = (i) => (i >= 0 ? banner(i) : null);
const lite = () => !ui || ui.lite;
/** The arena's motion is transform/opacity only, so ordinary school laptops get the whole show;
 * only the weakest machines (2 cores or 2 GB) drop it, as Award Stars does. */
function veryWeakMachine() {
    const cores = Number(navigator.hardwareConcurrency) || 4;
    const memory = Number(navigator.deviceMemory) || 4;
    return cores <= 2 || memory <= 2;
}

function todaysTeams() {
    const today = teamsForDay(readClassField(ui.classId, 'teamMaker'), utils.getTodayDateString());
    if (!today) return null;
    const known = new Set(ui.roster.map((h) => h.id));
    const teams = today.teams.map((t) => t.filter((id) => known.has(id))).filter((t) => t.length);
    return teams.length >= 2 ? teams : null;
}

function setupHeroes() {
    return ui.roster.filter((h) => ui.setup.here.has(h.id));
}

/** (Re)build the setup's big teams from the chosen source and count. */
function buildSetupTeams() {
    const s = ui.setup;
    if (!s.teamCount) { s.teams = null; return; }
    const heroes = setupHeroes();
    if (s.source === 'today' && ui.today) {
        const here = new Set(heroes.map((h) => h.id));
        s.teams = ui.today.map((t) => t.filter((id) => here.has(id)));
        const placed = new Set(s.teams.flat());
        heroes.filter((h) => !placed.has(h.id)).forEach((h) => {
            const smallest = s.teams.reduce((b, t, i) => (t.length < s.teams[b].length ? i : b), 0);
            s.teams[smallest].push(h.id);
        });
        s.teamCount = s.teams.length;
        return;
    }
    if (s.source === 'today') s.source = 'guild';
    s.teams = makeTeams({ heroes, count: Math.min(s.teamCount, Math.max(2, heroes.length)), mode: s.source }).teams;
}

function loadClass(classId) {
    const prefs = readPrefs();
    const roster = classRoster(classId);
    const game = storedGame(classId);
    ui = {
        classId,
        roster,
        byId: new Map(roster.map((h) => [h.id, h])),
        game,
        undo: [],
        view: game ? 'arena' : 'setup',
        picked: [],
        finale: false,
        sheet: '',
        reward: { stars: 1, paid: new Set(), busy: false },
        lite: veryWeakMachine() || reducedMotion(),
        // The arena tune: on unless the teacher turned it off (weak laptops start quiet).
        music: typeof prefs.music === 'boolean' ? prefs.music : !veryWeakMachine(),
        today: null,
        setup: null
    };
    ui.today = todaysTeams();
    const here = new Set(roster.filter((h) => !h.away).map((h) => h.id));
    if (game) { here.clear(); game.heroes.forEach((id) => here.add(id)); }
    const source = ui.today ? 'today' : (TEAM_MODES.some((m) => m.key === prefs.source) ? prefs.source : 'guild');
    ui.setup = {
        here,
        teamCount: game ? (game.teams?.length || 0) : (ui.today ? ui.today.length : Math.max(0, Math.min(MAX_TEAMS, Number(prefs.teamCount) || 0))),
        source,
        teams: game?.teams ? game.teams.map((t) => [...t]) : null,
        rules: normalizeRules(game?.rules || prefs.rules || DEFAULT_RULES)
    };
    if (!game && ui.setup.teamCount) buildSetupTeams();
}

/** Apply a new game state, keeping the old one for Undo. */
function commit(next, { undoable = true } = {}) {
    if (!next || next === ui.game) return false;
    if (undoable && ui.game) {
        ui.undo.push(ui.game);
        if (ui.undo.length > UNDO_KEEP) ui.undo.shift();
    }
    ui.game = next;
    persist();
    return true;
}

// ─── Markup ─────────────────────────────────────────────────────────────────────

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const colours = (b) => `--c:${b.primary};--cd:${b.deep};--cs:${b.soft}`;
const className = () => { const cls = classById(ui.classId); return `${cls?.name || ''}`.trim(); };
/** Heroes in name order, so the teacher finds a child at a glance. */
const byName = (ids) => [...ids].sort((a, b) => hero(a).name.localeCompare(hero(b).name));
/** The colour a duellist flies: the team's, or (on their own) one of their own for the duel. */
const lookOf = (id, i) => teamLook(teamOf(id)) || banner(i);

function button({ attr, label, icon = '', tone = 'cloud', size = '', cls = '', off = false, title = '', aria = '' }) {
    return `<button type="button" class="hd-btn hd-btn--${tone}${size ? ` hd-btn--${size}` : ''}${label ? '' : ' hd-btn--orb'}${cls ? ` ${cls}` : ''}" ${attr}${off ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}${aria ? ` aria-label="${esc(aria)}"` : ''}>${icon ? sign(icon) : ''}${label ? `<span>${label}</span>` : ''}</button>`;
}

function headHtml(view) {
    const g = ui.game;
    const f = view === 'finale' ? duelsFinale(g, firstOf) : null;
    const champs = f ? f.winningTeams.map((i) => banner(i)) : [];
    const [over, title, note] = {
        setup: () => ['Hero Duels', ui.game ? 'Change the rules' : 'Who flies today?', ''],
        pick: () => [`Hero Duels · ${esc(className())}`, 'Who duels next?', lastDuelHtml()],
        duel: () => [`Hero Duels · ${esc(className())}`, `Duel ${g.current.n}`, ruleTagsHtml()],
        finale: () => [`${plural(f.duels, 'duel')} fought`, !champs.length ? 'Our champions!' : champs.length > 2 || (champs.length === 2 && champs[0].short.length + champs[1].short.length > 24) ? `${champs.length === 2 ? 'Two' : champs.length} teams share the win!` : champs.length > 1 ? `${champs.map((c) => esc(c.short)).join(' & ')} share the win!` : `The ${esc(champs[0].name)} win!`, crownsNoteHtml(f)]
    }[view]();
    return `
        <header class="hd-head" data-qw-key="head">
            <span class="hd-head__tools">
                ${button({ attr: 'data-hd-close', icon: 'close', aria: 'Close Hero Duels', title: 'Close (the game waits for you today)', cls: 'hd-close' })}
                ${button({ attr: `data-hd-music aria-pressed="${ui.music}"`, icon: ui.music ? 'music' : 'mute', aria: 'Music', title: ui.music ? 'Turn the music off' : 'Turn the music on' })}
                ${view === 'duel' ? button({ attr: 'data-hd-cancel', icon: 'stop', label: 'Call it off', title: 'Stop this duel. Nobody keeps its points' }) : ''}
            </span>
            <div class="hd-title${view === 'finale' ? ' hd-title--grand' : ''}${title.length > 30 ? ' hd-title--long' : ''}" data-qw-key="title-${view}-${g?.current?.n || g?.duels.length || 0}"><small>${over}</small><h2>${title}</h2>${note}</div>
            <span class="hd-head__tools">
                ${view === 'pick' || view === 'duel' ? `
                ${button({ attr: 'data-hd-undo', icon: 'undo', label: 'Undo', off: !ui.undo.length, title: 'Undo the last change' })}
                ${button({ attr: 'data-hd-setup', icon: 'rules', label: 'Rules', title: 'Players, teams and rules' })}
                ${button({ attr: 'data-hd-finish', icon: 'finish', label: 'Finish', tone: 'gold', off: !g.duels.length, title: 'End the game and meet the champions' })}` : ''}
            </span>
        </header>`;
}

/** Under "Duel 3": the rules, or, while two or more lead together, the button that shares the crown. */
function ruleTagsHtml() {
    if (duelLeaders(ui.game.current).length > 1) return `<div class="hd-tie">${button({ attr: 'data-hd-crown-tie', icon: 'crown', label: 'A tie! Share the crown', tone: 'gold' })}</div>`;
    const r = ui.game.rules;
    const tags = [r.target ? `First to ${r.target}` : 'You crown the winner', r.winBonus ? `Winner +${r.winBonus}` : '', r.bank === 'winner' ? 'Winner takes all' : ''].filter(Boolean);
    return `<p class="hd-note">${tags.join('<i></i>')}</p>`;
}

function lastDuelHtml() {
    const d = ui.game.duels.at(-1);
    if (!d) {
        const waiting = waitingHeroes(ui.game).length;
        return `<p class="hd-note">${waiting ? `${plural(waiting, 'hero', 'heroes')} waiting to fly` : 'Tap the heroes on the cloud'}</p>`;
    }
    const waiting = waitingHeroes(ui.game).length;
    return `<p class="hd-note">${CROWN_HTML}<b>${esc(d.winners.map(firstOf).join(' & '))}</b> won duel ${d.n}${waiting ? `<i></i>${waiting} still to fly` : ''}</p>`;
}

const crownsNoteHtml = (f) => (f.crowns.length && f.crowns.length <= 3 ? `<p class="hd-note">${CROWN_HTML}Most crowns: <b>${esc(f.crowns.map(firstOf).join(', '))}</b> (${f.mostCrowns})</p>` : '');

/** The team boards at the sides of the sky: left, right, left… */
function teamsHtml(view) {
    const rows = teamTotals(ui.game);
    if (!rows.length) return '';
    const top = Math.max(1, ...rows.map((r) => r.points));
    const board = (r) => {
        const b = banner(r.index);
        const lead = r.place === 1 && r.points > 0;
        return `<div class="hd-team${lead ? ' is-lead' : ''}" data-hd-team="${r.index}" data-qw-key="t-${r.index}" style="${colours(b)};--fill:${(r.points / top).toFixed(3)}">
            <span class="hd-team__crown" aria-hidden="true">${CROWN_HTML}</span>
            <span class="hd-team__icon" aria-hidden="true">${teamIconHtml(b.emoji)}</span>
            <b class="hd-team__pts" data-hd-team-pts>${r.points}</b>
            <span class="hd-team__name${b.short.length > 10 ? ' is-long' : ''}">${esc(b.short)}</span>
            ${view === 'finale' ? `<span class="hd-team__place">${r.place}</span>` : `<button type="button" class="hd-rename" data-hd-rename="${r.index}" title="Rename the ${esc(b.short)} or change the icon" aria-label="Rename the ${esc(b.short)}">${sign('pen')}</button>`}
            <span class="hd-team__track" aria-hidden="true"><i></i></span>
        </div>`;
    };
    return `<div class="hd-teams" data-qw-key="teams">${[0, 1].map((side) => `<div class="hd-teams__side">${rows.filter((r) => r.index % 2 === side).map(board).join('')}</div>`).join('')}</div>`;
}

// ── Setup ──

function segHtml(attr, options, current, label) {
    return `<span class="hd-seg" role="radiogroup" aria-label="${esc(label)}">${options.map((o) => {
        const on = String(o.value) === String(current);
        return `<button type="button" role="radio" aria-checked="${on}" class="hd-seg__opt${on ? ' is-on' : ''}" ${attr}="${esc(String(o.value))}"${o.disabled ? ' disabled' : ''}${o.hint ? ` title="${esc(o.hint)}"` : ''}>${esc(o.label)}</button>`;
    }).join('')}</span>`;
}

const miniHtml = (h, attr, { off = false, title = '' } = {}) => `<button type="button" class="hd-mini${off ? ' is-off' : ''}" ${attr} data-qw-key="m-${esc(h.id)}" title="${esc(title || h.name)}">${faceHtml(h)}<span>${esc(h.first)}</span></button>`;

/** The clouds the heroes stand on, row by row (the middle of the last row stands on the isle itself). */
function raftCloudsHtml(rows, cols, seed) {
    const n = Math.max(1, Math.round(cols / 3.4));
    return Array.from({ length: rows * n }, (_, k) => cloudImg(k + seed, 'hd-raft__cloud', `--row:${Math.floor(k / n)};--at:${((k % n) + 0.5) / n - 0.5};--span:${(cols / n).toFixed(2)}`)).join('');
}

/** The class on its isles before the game: one isle for each big team, or one for everybody. */
function fleetHtml() {
    const s = ui.setup;
    const groups = s.teamCount && s.teams ? s.teams : null;
    const spots = fleetSpots(groups ? groups.length : 1);
    return `<div class="hd-fleet" data-qw-key="fleet-${groups ? groups.length : 0}">${(groups || [null]).map((ids, i) => {
        const b = groups ? banner(i) : null;
        const list = ids ? byName(ids).map(hero) : ui.roster;
        const { rows, cell } = packHeroes(list.length, spots[i].crew);
        const minis = list.map((h) => (ids
            ? miniHtml(h, `data-hd-move="${esc(h.id)}"`, { title: `Move ${h.first} to the next team` })
            : miniHtml(h, `data-hd-here="${esc(h.id)}" aria-pressed="${s.here.has(h.id)}"`, { off: !s.here.has(h.id), title: s.here.has(h.id) ? `Leave ${h.first} out` : `Bring ${h.first} back` })));
        return `<section class="hd-raft" data-qw-key="raft-${i}" style="--x:${spots[i].x};--w:${spots[i].wide};--cell:${cell};--cols:${Math.ceil(list.length / rows)};--i:${i};${b ? colours(b) : ''}">
            <div class="hd-raft__bob">
                ${raftCloudsHtml(rows, Math.ceil(list.length / rows), i)}
                ${isleImg(b?.key || 'pearl', 'hd-raft__isle')}
                <div class="hd-raft__crew">${minis.join('')}</div>
                ${b ? `<div class="hd-raft__name"><span aria-hidden="true">${teamIconHtml(b.emoji)}</span><b>${esc(groups.length > 4 ? b.short : b.name)}</b><small>${ids.length}</small><button type="button" class="hd-rename" data-hd-rename="${i}" title="Rename the ${esc(b.short)} or change the icon" aria-label="Rename the ${esc(b.short)}">${sign('pen')}</button></div>` : ''}
            </div>
        </section>`;
    }).join('')}</div>`;
}

function sheetHtml(name, title, body) {
    const open = ui.sheet === name;
    return `<div class="hd-sheet${open ? ' is-open' : ''}" data-hd-sheetof="${name}" data-qw-key="sheet-${name}" ${open ? 'role="dialog" aria-modal="true"' : 'aria-hidden="true"'} aria-label="${esc(title)}">
        <div class="hd-sheet__veil" data-hd-sheet=""></div>
        <div class="hd-sheet__card"><header><h3>${title}</h3>${button({ attr: 'data-hd-sheet=""', icon: 'close', aria: 'Close' })}</header>${body}</div>
    </div>`;
}

function setupHtml() {
    const s = ui.setup;
    const r = s.rules;
    const heroes = setupHeroes();
    const resuming = Boolean(ui.game);
    const teamOpts = [{ value: 0, label: 'None' }].concat([2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n), disabled: heroes.length < n })));
    const sourceOpts = [
        ...(ui.today ? [{ value: 'today', label: "Today's teams", hint: 'The teams Team Maker saved today' }] : []),
        ...TEAM_MODES.map((m) => ({ value: m.key, label: m.label, hint: m.hint }))
    ];
    const dial = (label, seg) => `<div class="hd-dial"><span>${label}</span>${seg}</div>`;
    const row = (label, hint, seg) => `<div class="hd-rule"><span><b>${label}</b><small>${hint}</small></span>${seg}</div>`;
    return `
        ${fleetHtml()}
        <div class="hd-dock" data-qw-key="dock">
            <p class="hd-hint">${s.teamCount ? 'Tap a hero to move them to the next team' : 'Tap a hero to leave them out'}</p>
            <div class="hd-dials">
                ${dial('Heroes in a duel', segHtml('data-hd-size', [2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) })), r.size, 'Heroes in a duel'))}
                ${dial('Big teams', segHtml('data-hd-teams', teamOpts, s.teamCount, 'Big teams'))}
                ${dial('First to', segHtml('data-hd-target', DUEL_TARGETS.filter(Boolean).map((n) => ({ value: n, label: String(n) })).concat({ value: 0, label: 'I decide', hint: 'You crown the winner when you like' }), r.target, 'When a duel ends'))}
            </div>
            <div class="hd-dock__foot">
                <span>
                    ${button({ attr: 'data-hd-sheet="who"', icon: 'heroes', label: `${heroes.length} of ${ui.roster.length} here` })}
                    ${resuming ? button({ attr: 'data-hd-fresh', icon: 'again', label: 'New game', title: 'Forget this game and start again' }) : ''}
                </span>
                ${button({ attr: 'data-hd-open', icon: 'bolt', label: resuming ? 'Back to the duels' : 'Take off!', tone: 'sun', size: 'lg', cls: 'hd-go is-ready', off: heroes.length < MIN_DUEL })}
                <span>
                    ${s.teamCount && s.source !== 'today' ? button({ attr: 'data-hd-shuffle', icon: 'shuffle', label: 'Shuffle' }) : ''}
                    ${button({ attr: 'data-hd-sheet="rules"', icon: 'rules', label: 'More rules' })}
                </span>
            </div>
        </div>
        ${sheetHtml('who', 'Who is here?', `<p class="hd-sheet__hint">Tap a hero to leave them out or bring them back.${resuming ? ' New heroes join with 0 points.' : ''}</p>
            <div class="hd-sheet__who">${ui.roster.map((h) => miniHtml(h, `data-hd-here="${esc(h.id)}" aria-pressed="${s.here.has(h.id)}"`, { off: !s.here.has(h.id), title: h.away ? `${h.name}: away today` : h.name })).join('')}</div>`)}
        ${sheetHtml('rules', 'More rules', `
            ${row("Winner's bonus", 'Extra points for the crown', segHtml('data-hd-bonus', WIN_BONUSES.map((n) => ({ value: n, label: n ? `+${n}` : 'None' })), r.winBonus, "Winner's bonus"))}
            ${row('Points to keep', 'What heroes take home from a duel', segHtml('data-hd-bank', BANK_MODES.map((m) => ({ value: m.key, label: m.label, hint: m.hint })), r.bank, 'Points to keep'))}
            ${s.teamCount ? row('Make the teams', 'How the class is shared out', segHtml('data-hd-source', sourceOpts, s.source, 'How to make the teams')) : ''}`)}`;
}

// ── The isles (choosing and duelling use the same ones, so they fly from one to the other) ──

function islesHtml(view) {
    const g = ui.game;
    const cur = g.current;
    const ids = cur ? cur.ids : Array.from({ length: Math.max(MIN_DUEL, g.rules.size, ui.picked.length) }, (_, i) => ui.picked[i] || null);
    const spots = isleSpots(ids.length, { boards: Boolean(g.teams) });
    const leaders = cur ? duelLeaders(cur) : [];
    const top = cur ? Math.max(0, ...ids.map((id) => cur.scores[id] || 0)) : 0;
    const { target } = g.rules;
    const near = cur && target && ids.some((id) => cur.scores[id] === target - 1);
    return `
        ${cur && target ? `<div class="hd-goal${near ? ' is-near' : ''}" data-qw-key="goal" style="--k:${spots[0].k}" aria-hidden="true"><i></i><span style="left:${starSpot(spots)}%">${artImg('star')}<b>${target}</b></span></div>` : ''}
        <div class="hd-isles hd-isles--${view}" data-qw-key="isles" style="--n:${ids.length};--high:${cur ? 0 : classCloud(g.heroes.length).high}"${cur ? '' : ` aria-live="polite" aria-label="${ui.picked.length ? `${ui.picked.length} chosen` : `Tap ${MIN_DUEL} to ${MAX_DUEL} heroes`}"`}>${ids.map((id, i) => isleHtml(id, i, { spot: spots[i], cur, leaders, top, n: ids.length })).join('')}</div>`;
}

function isleHtml(id, i, { spot, cur, leaders, top, n }) {
    const g = ui.game;
    const look = id ? lookOf(id, i) : null;
    const score = cur ? cur.scores[id] || 0 : 0;
    const lead = leaders.includes(id);
    const name = id ? esc(firstOf(id)) : '';
    const cls = ['hd-isle', cur && 'hd-duellist', !id && 'is-empty', lead && 'is-lead', lead && leaders.length > 1 && 'is-tied'].filter(Boolean).join(' ');
    const side = n === 1 ? 0 : i < n / 2 ? 1 : -1;
    return `<article class="${cls}" data-qw-key="isle-${i}"${cur ? ` data-hd-duellist="${esc(id)}"` : ''} style="--i:${i};--x:${spot.x};--k:${spot.k};--f:${cur ? riseOf(score, { target: g.rules.target, top }) : 0};--side:${side};${look ? colours(look) : ''}">
        <div class="hd-isle__move"><div class="hd-isle__lunge"><div class="hd-isle__bob">
            <span class="hd-isle__beam" aria-hidden="true"></span>
            <span class="hd-isle__puffs" aria-hidden="true">${cloudImg(0)}${cloudImg(1)}${cloudImg(3)}</span>
            ${isleImg('pearl', 'hd-isle__pic')}
            ${look ? isleImg(look.key, 'hd-isle__pic hd-isle__pic--silk').replace('<img ', `<img data-qw-key="silk-${look.key}" `) : ''}
            ${id ? `<div class="hd-isle__hero" data-qw-key="on-${esc(id)}">
                <span class="hd-isle__halo" aria-hidden="true"></span>
                <button type="button" class="hd-isle__face" ${cur ? 'tabindex="-1" aria-hidden="true"' : `data-hd-hero="${esc(id)}" title="Take ${name} out"`}>${faceHtml(hero(id))}</button>
                <strong class="hd-isle__name">${name}</strong>
            </div>` : '<span class="hd-isle__seat" aria-hidden="true">?</span>'}
            ${cur ? `<span class="hd-isle__crown" aria-hidden="true">${CROWN_HTML}</span><b class="hd-isle__score" data-hd-score aria-live="polite">${score}</b>` : ''}
        </div></div></div>
        ${cur ? padHtml(id, name, { lead, tied: lead && leaders.length > 1, two: n > 3 }) : ''}
    </article>`;
}

function padHtml(id, name, { lead, tied, two }) {
    const pt = (d) => `<button type="button" class="hd-pt${d < 0 ? ' hd-pt--less' : ''}" data-hd-pt="${d}" data-hd-who="${esc(id)}" aria-label="${d < 0 ? `Take a point from ${name}` : `Give ${name} ${plural(d, 'point')}`}">${d < 0 ? '−1' : `+${d}`}</button>`;
    const crown = `<button type="button" class="hd-pt hd-pt--crown${lead && !tied ? ' is-ready' : ''}" data-hd-crown="${esc(id)}" title="Crown ${name} the winner" aria-label="Crown ${name} the winner">${CROWN_HTML}</button>`;
    return `<div class="hd-pad${two ? ' hd-pad--two' : ''}">${two ? `<span>${pt(1)}${pt(2)}${pt(3)}</span><span>${pt(-1)}${crown}</span>` : `${pt(-1)}${pt(1)}${pt(2)}${pt(3)}${crown}`}</div>`;
}

/** Everyone who is not duelling, on the clouds behind the isles: they jump for their team. */
function crowdHtml() {
    const g = ui.game;
    const out = (g.teams ? g.teams.flatMap((ids) => byName(ids)) : byName(g.heroes)).filter((id) => !g.current.ids.includes(id));
    const { size, places } = crowdSpots(out.length, isleSpots(g.current.ids.length, { boards: Boolean(g.teams) }));
    return `<div class="hd-crowd" data-qw-key="crowd" style="--face:calc(${size} * var(--u) * .92)" aria-hidden="true">${out.slice(0, places.length).map((id, i) => {
        const b = teamLook(teamOf(id));
        return `<span data-qw-key="c-${esc(id)}" data-team="${teamOf(id)}" style="--i:${(i * 7) % 11};--x:${places[i].x};--row:${places[i].row};${b ? colours(b) : ''}">${faceHtml(hero(id))}</span>`;
    }).join('')}</div>`;
}

function duelHtml() {
    return `
        ${crowdHtml()}
        ${islesHtml('duel')}`;
}

// ── Choosing ──

function heroCardHtml(id) {
    const g = ui.game;
    const h = hero(id);
    const b = teamLook(teamOf(id));
    const picked = ui.picked.indexOf(id) + 1;
    const wins = g.wins[id] || 0;
    const played = g.played[id] || 0;
    const points = g.points[id] || 0;
    const cls = ['hd-hero', picked && 'is-picked', !played && 'is-new', g.duels.at(-1)?.winners.includes(id) && 'is-crowned'].filter(Boolean).join(' ');
    const said = `${h.name}: ${played ? `${plural(points, 'point')}, ${plural(played, 'duel')}${wins ? `, ${plural(wins, 'crown')}` : ''}` : 'has not duelled yet'}`;
    return `<button type="button" class="${cls}" data-hd-hero="${esc(id)}" data-qw-key="h-${esc(id)}" style="${b ? colours(b) : ''}" aria-pressed="${picked > 0}" title="${esc(said)}">
        <span class="hd-hero__face">${faceHtml(h)}</span>
        ${wins ? `<span class="hd-hero__crowns">${CROWN_HTML}${wins > 1 ? `<b>${wins}</b>` : ''}</span>` : ''}
        ${picked ? `<b class="hd-hero__pick">${picked}</b>` : played ? `<b class="hd-hero__pts" data-hd-pts>${points}</b>` : '<em class="hd-hero__new">New</em>'}
        <span class="hd-hero__name">${esc(h.first)}</span>
    </button>`;
}

function pickHtml() {
    const g = ui.game;
    const size = classCloud(g.heroes.length);
    const ready = ui.picked.length >= MIN_DUEL;
    const missing = Math.max(MIN_DUEL, g.rules.size) - ui.picked.length;
    return `
        ${islesHtml('pick')}
        <div class="hd-class" data-qw-key="class" style="--cols:${size.cols};--cell:${size.cell};--high:${size.high}">
            <div class="hd-class__cloud" aria-hidden="true">${[[0, -9, 42], [1, 14, 42], [2, 42, 42], [3, 68, 42]].map(([c, left, width]) => cloudImg(c, '', `left:${left}%;width:${width}%`)).join('')}<i></i></div>
            <div class="hd-class__bar">
                ${button({ attr: 'data-hd-suggest', icon: 'dice', label: `Pick ${g.rules.size} for me`, title: `The heroes who have waited longest${g.teams ? ', one from each team' : ''}` })}
                ${button({ attr: 'data-hd-start', icon: 'bolt', label: ready ? 'Start the duel!' : `Tap ${missing} ${ui.picked.length ? 'more' : plural(missing, 'hero', 'heroes').split(' ')[1]}`, tone: 'sun', size: 'lg', cls: `hd-go${ready ? ' is-ready' : ''}`, off: !ready })}
                ${button({ attr: 'data-hd-clear', icon: 'clear', label: 'Clear', off: !ui.picked.length })}
            </div>
            <div class="hd-roster">${byName(g.heroes).map(heroCardHtml).join('')}</div>
        </div>`;
}

// ── The champions ──

function finaleHtml() {
    const g = ui.game;
    const f = duelsFinale(g, firstOf);
    const r = ui.reward;
    const champs = f.winningTeams.map((i) => banner(i));
    const groups = [
        g.teams && f.winningTeams.length && { key: 'team', label: champs.length > 1 ? 'Winning teams' : (champs[0]?.short.length || 0) > 12 ? 'Winning team' : `The ${champs[0]?.short || 'winners'}`, icon: 'flag' },
        f.podium.length && { key: 'podium', label: 'The podium', icon: 'podium' },
        { key: 'winners', label: 'Every crowned hero', icon: 'crown' },
        { key: 'all', label: 'Everyone', icon: 'heroes' }
    ].filter(Boolean);
    const steps = [2, 1, 3].map((p) => f.podium.filter((x) => x.place === p));
    const step = (list, slot) => {
        if (!list.length) return '';
        const place = list[0].place;
        const shown = list.slice(0, list.length > 4 ? 3 : 4);
        const more = list.length - shown.length;
        const look = g.teams ? teamLook(teamOf(list[0].id)) : null;
        const all = list.map((x) => firstOf(x.id)).join(', ');
        return `<section class="hd-stand hd-stand--${place}" style="--slot:${slot};--m:${shown.length + (more ? 1 : 0)};${look ? colours(look) : ''}" data-qw-key="stand-${place}" title="${esc(all)}">
            <div class="hd-stand__bob">
                ${isleImg(list.length === 1 && look ? look.key : 'pearl', 'hd-stand__isle')}
                ${place === 1 ? `<span class="hd-stand__laurel" aria-hidden="true">${artImg('laurel')}</span>` : ''}
                <div class="hd-stand__heroes">${shown.map((x) => `<span>${place === 1 ? CROWN_HTML : ''}${faceHtml(hero(x.id))}</span>`).join('')}${more ? `<em>+${more}</em>` : ''}</div>
                <p><b>${esc(all)}</b></p>
                <span class="hd-stand__medal"><b>${place}</b></span>
                <small>${plural(list[0].points, 'point')}</small>
            </div>
        </section>`;
    };
    return `
        <div class="hd-podium" data-qw-key="podium">${f.podium.length ? steps.map(step).join('') : `<p class="hd-podium__none">${artImg('star')}Well flown, everyone!</p>`}</div>
        <div class="hd-prize" data-qw-key="prize">
            <div class="hd-prize__stars">
                <span class="hd-prize__label"><b>Reward stars</b><small>If you like. Once for each hero</small></span>
                <span class="hd-prize__pick" role="radiogroup" aria-label="Stars">${[1, 2, 3].map((n) => `<button type="button" role="radio" aria-checked="${r.stars === n}" class="${r.stars === n ? 'is-on' : ''}" data-hd-stars="${n}" aria-label="${plural(n, 'star')}">${artImg('star').repeat(n)}</button>`).join('')}</span>
                <span class="hd-prize__who">${groups.map((x) => {
                    const owed = rewardIds(g, x.key).filter((id) => !r.paid.has(id)).length;
                    return button({ attr: `data-hd-pay="${x.key}"`, icon: x.icon, label: `${esc(x.label)} <small>${owed || '✓'}</small>`, off: !owed || r.busy });
                }).join('')}</span>
            </div>
            <div class="hd-prize__foot">
                ${button({ attr: 'data-hd-back', icon: 'back', label: 'Back to the duels' })}
                ${button({ attr: 'data-hd-close', icon: 'done', label: 'Done', tone: 'sun', size: 'lg' })}
                ${button({ attr: 'data-hd-fresh', icon: 'again', label: 'New game' })}
            </div>
        </div>`;
}

const viewNow = () => {
    const g = ui.game;
    if (ui.view !== 'arena' || !g) return 'setup';
    return ui.finale ? 'finale' : g.current ? 'duel' : 'pick';
};

function render() {
    const root = document.getElementById(ROOT_ID);
    const stage = root?.querySelector(':scope > .hd-stage');
    if (!root || !stage || !ui) return;
    const view = viewNow();
    if (root.dataset.view && root.dataset.view !== view) leaveBehind(root, stage);
    root.dataset.view = view;
    morphInto(stage, `
        ${{ setup: setupHtml, pick: pickHtml, duel: duelHtml, finale: finaleHtml }[view]()}
        ${view === 'setup' ? '' : teamsHtml(view)}
        ${headHtml(view)}`);
    syncMusic();
}

/** What the next view has no place for flies off on its own: a lifeless copy that is gone in half a second. */
function leaveBehind(root, stage) {
    if (lite()) return;
    root.querySelectorAll(':scope > .is-ghost').forEach((el) => el.remove());
    for (const el of stage.querySelectorAll('.hd-class, .hd-fleet, .hd-dock, .hd-crowd, .hd-podium, .hd-prize, .hd-pad')) {
        const copy = el.cloneNode(true);
        for (const x of [copy, ...copy.querySelectorAll('*')]) for (const { name } of [...x.attributes]) if (/^(data-|id$|aria-live)/.test(name)) x.removeAttribute(name);
        if (el.classList.contains('hd-pad')) { copy.style.setProperty('--x', el.parentElement.style.getPropertyValue('--x')); copy.style.cssText += `;--c:${el.parentElement.style.getPropertyValue('--c')};--cd:${el.parentElement.style.getPropertyValue('--cd')}`; }
        copy.classList.add('is-ghost');
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        root.append(copy);
        setTimeout(() => copy.remove(), 520);
    }
}

/** The tune follows the game: light while choosing, driving in a duel, light again for the champions. */
function syncMusic() {
    if (!ui || !session) return;
    setDuelMusic(!ui.music ? 'off' : viewNow() === 'duel' ? 'duel' : 'calm');
}

// ─── Effects ────────────────────────────────────────────────────────────────────

let fx = null;
async function effects() {
    if (!fx) fx = await import('../../features/questRemote/remoteFx.js').catch(() => ({}));
    return fx;
}

function restart(el, cls) {
    if (!el || lite()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
}

/** Runs later, unless Hero Duels has closed by then. */
function later(ms, fn) {
    const mine = session;
    setTimeout(() => { if (session && session === mine && ui) fn(); }, ms);
}

/** The class on the clouds jumps: a hero's own team for a point, everyone for a crown. */
function cheer(big = false, team = -1) {
    const crowd = document.querySelector(`#${ROOT_ID} .hd-stage > .hd-crowd`);
    if (!crowd || lite()) return;
    crowd.classList.remove('is-cheer', 'is-roar');
    crowd.querySelectorAll('.is-calm').forEach((el) => el.classList.remove('is-calm'));
    if (team >= 0 && !big) crowd.querySelectorAll(`[data-team]:not([data-team="${team}"])`).forEach((el) => el.classList.add('is-calm'));
    void crowd.offsetWidth;
    crowd.classList.add(big ? 'is-roar' : 'is-cheer');
}

const boxOf = (el) => { const r = el?.getBoundingClientRect(); return r?.width ? r : null; };

/** Fireworks over the sky: `count` bursts, one after the other. */
function fireworks(count, { colors = ['#fcd34d', '#f472b6', '#38bdf8', '#a3e635', '#c4b5fd'], gap = 330, still = () => true } = {}) {
    if (lite()) return;
    effects().then((f) => {
        for (let i = 0; i < count; i += 1) later(i * gap, () => {
            if (!still()) return;
            const side = i % 2 ? 0.62 : 0.1;
            f.burstAt?.(innerWidth * (side + Math.random() * 0.28), innerHeight * (0.14 + Math.random() * 0.28), { color: colors[i % colors.length], count: 30, speed: 0.42, gravity: 0.00026 });
            if (i % 2 === 0) playDuelSfx('spark', { k: i });
        });
    });
}

/** Points fly as golden stars from the duellists to their team's board, which then counts them. */
function flyToTeams(from, before = []) {
    if (lite() || !ui.game?.teams) return;
    const gains = new Map();
    for (const { id, gain } of from) { const ti = teamOf(id); if (gain && ti >= 0) gains.set(ti, (gains.get(ti) || 0) + gain); }
    if (!gains.size) return;
    const wait = 1250;
    gains.forEach((gain, ti) => {
        const pts = document.querySelector(`#${ROOT_ID} [data-hd-team="${ti}"] [data-hd-team-pts]`);
        const was = before.find((r) => r.index === ti)?.points;
        if (!pts || !Number.isFinite(was)) return;
        pts.textContent = String(was);
        later(wait + 880, () => countUp(pts, was, was + gain));
    });
    later(wait + 800, () => playDuelSfx('bank'));
    later(wait, () => from.forEach(({ id, rect, gain }, n) => {
        const ti = teamOf(id);
        const board = document.querySelector(`#${ROOT_ID} [data-hd-team="${ti}"]`);
        const to = boxOf(board?.querySelector('[data-hd-team-pts]'));
        if (!to || !gain) return;
        const at = boxOf(document.querySelector(`#${ROOT_ID} .hd-crowning [data-who="${CSS.escape(id)}"]`)) || rect;
        const chip = document.createElement('span');
        chip.className = 'hd-flychip';
        chip.style.cssText = `left:${at.left + at.width / 2}px;top:${at.top + at.height / 2}px;--i:${n};--dx:${to.left + to.width / 2 - (at.left + at.width / 2)}px;--dy:${to.top + to.height / 2 - (at.top + at.height / 2)}px`;
        chip.innerHTML = `${artImg('star')}<b>+${gain}</b>`;
        document.getElementById(ROOT_ID).append(chip);
        setTimeout(() => { chip.remove(); restart(board, 'is-bump'); }, 860 + n * 60);
    }));
}

/** A number ticking up to its new value. */
function countUp(el, from, to) {
    const steps = Math.min(12, Math.max(1, to - from));
    let k = 0;
    const tick = () => {
        if (!el.isConnected || !ui?.game) return;
        k += 1;
        el.textContent = String(Math.round(from + ((to - from) * k) / steps));
        if (k < steps) setTimeout(tick, 55);
    };
    tick();
}

function crowningHtml(duel) {
    const names = duel.winners.map(firstOf);
    const look = teamLook(teamOf(duel.winners[0])) || banner(duel.ids.indexOf(duel.winners[0]));
    const teamWord = ui.game.teams && teamLook(teamOf(duel.winners[0]));
    const gain = Math.max(0, ...duel.winners.map((id) => duel.gains[id] || 0));
    const oneTeam = new Set(duel.winners.map(teamOf)).size === 1;
    return `<div class="hd-crowning" aria-live="assertive" style="${colours(look)};--n:${duel.winners.length}">
        <div class="hd-crowning__veil" aria-hidden="true"></div>
        <div class="hd-crowning__rays" aria-hidden="true"></div>
        <div class="hd-crowning__row">${duel.winners.map((id, i) => {
            const b = teamLook(teamOf(id)) || banner(duel.ids.indexOf(id));
            return `<div class="hd-victor" style="--i:${i};${colours(b)}">${isleImg(b.key, 'hd-victor__isle')}<span class="hd-victor__laurel" aria-hidden="true">${artImg('laurel')}</span><span class="hd-victor__face" data-who="${esc(id)}">${faceHtml(hero(id))}</span><span class="hd-victor__crown" aria-hidden="true">${CROWN_HTML}</span></div>`;
        }).join('')}</div>
        <div class="hd-crowning__words"><h2>${esc(names.join(' & '))}</h2><p>${names.length > 1 ? 'share the crown!' : 'wins the duel!'}</p>
        ${gain ? `<span class="hd-crowning__gain">${artImg('star')}+${gain}${teamWord && oneTeam ? ` for the ${esc(teamWord.short)}` : names.length > 1 ? ' each' : ''}</span>` : ''}</div>
    </div>`;
}

const endCrowning = () => document.querySelector(`#${ROOT_ID} > .hd-crowning`)?.remove();

function showCrowning(duel) {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    endCrowning();
    root.insertAdjacentHTML('beforeend', crowningHtml(duel));
    const el = root.querySelector(':scope > .hd-crowning');
    setTimeout(() => el?.remove(), lite() ? 1800 : 3500);
    if (lite()) return;
    const colors = duel.winners.map((id) => teamLook(teamOf(id))?.primary).filter(Boolean);
    effects().then((f) => {
        later(400, () => { if (el.isConnected) f.burstOn?.(el.querySelector('.hd-victor__crown'), { color: '#fcd34d', count: 34, speed: 0.4 }); });
        later(700, () => { if (el.isConnected) f.confettiRain?.({ colors: colors.length ? [...colors, '#fcd34d', '#ffffff'] : undefined, count: 90 }); });
    });
    later(650, () => fireworks(5, { gap: 360, colors: [...colors, '#fcd34d', '#f9a8d4', '#7dd3fc'], still: () => el.isConnected }));
}

// ─── Actions ────────────────────────────────────────────────────────────────────

function openArena() {
    const s = ui.setup;
    const heroes = setupHeroes().map((h) => h.id);
    if (heroes.length < MIN_DUEL) return;
    const teams = s.teamCount && s.teams ? s.teams.map((t) => t.filter((id) => s.here.has(id))) : null;
    savePrefs();
    ui.sheet = '';
    if (ui.game) {
        // Carry on: new rules, teams and players; every hero keeps the points they banked.
        const old = ui.game;
        const next = createDuels({ id: old.id, classId: ui.classId, dateKey: old.dateKey, heroes, teams, rules: s.rules, now: old.createdAt });
        for (const id of heroes) {
            next.points[id] = old.points[id] || 0;
            next.wins[id] = old.wins[id] || 0;
            next.played[id] = old.played[id] || 0;
        }
        next.duels = old.duels;
        next.current = old.current && old.current.ids.every((id) => heroes.includes(id)) ? old.current : null;
        commit(next);
        ui.view = 'arena';
        ui.picked = ui.picked.filter((id) => heroes.includes(id));
        playDuelSfx('chosen');
        render();
        return;
    }
    ui.game = createDuels({ id: `duels-${ui.classId}-${Date.now().toString(36)}`, classId: ui.classId, dateKey: utils.getTodayDateString(), heroes, teams, rules: s.rules });
    ui.undo = [];
    ui.view = 'arena';
    ui.picked = [];
    persist();
    render();
    playDuelSfx('open');
}

function freshGame() {
    ui.game = null;
    ui.undo = [];
    ui.picked = [];
    ui.finale = false;
    ui.sheet = '';
    ui.reward = { stars: ui.reward.stars, paid: new Set(), busy: false };
    ui.view = 'setup';
    ui.setup.here = new Set(ui.roster.filter((h) => !h.away).map((h) => h.id));
    ui.today = todaysTeams();
    if (ui.today && ui.setup.source === 'today') ui.setup.teamCount = ui.today.length;
    buildSetupTeams();
    persist();
    playDuelSfx('undo');
    render();
}

function togglePick(id) {
    const g = ui.game;
    if (!g || g.current) return;
    const out = ui.picked.includes(id);
    if (out) ui.picked = ui.picked.filter((x) => x !== id);
    else if (ui.picked.length < MAX_DUEL) ui.picked = [...ui.picked, id];
    else return;
    playDuelSfx(out ? 'unpick' : 'pick', { step: ui.picked.length });
    endCrowning();
    render();
    if (!out && !lite()) effects().then((f) => f.burstOn?.(document.querySelector(`#${ROOT_ID} .hd-isle [data-hd-hero="${CSS.escape(id)}"]`), { color: lookOf(id, ui?.picked.indexOf(id) ?? 0).primary, count: 12 }));
}

/** "Pick for me": a light dances over the class, then lands on the heroes who have waited longest. */
async function suggest() {
    const g = ui.game;
    if (!g || g.current || ui.rolling) return;
    endCrowning();
    const chosen = suggestDuel(g, g.rules.size);
    if (!lite()) {
        ui.rolling = true;
        ui.picked = [];
        render();
        const root = document.getElementById(ROOT_ID);
        root?.classList.add('is-rolling');
        const cards = [...(root?.querySelectorAll('.hd-roster .hd-hero') || [])];
        let lit = [];
        const steps = 13;
        for (let k = 0; k < steps && cards.length; k += 1) {
            lit.forEach((el) => el.classList.remove('is-scan'));
            lit = Array.from({ length: Math.min(chosen.length, cards.length) }, () => cards[Math.floor(Math.random() * cards.length)]);
            lit.forEach((el) => el.classList.add('is-scan'));
            playDuelSfx('roll', { k: k / steps });
            await new Promise((r) => setTimeout(r, 55 + k * k * 1.6));
            if (!ui || ui.game !== g) return;
        }
        lit.forEach((el) => el.classList.remove('is-scan'));
        root?.classList.remove('is-rolling');
        ui.rolling = false;
    }
    ui.picked = chosen;
    playDuelSfx('chosen');
    render();
    if (!lite()) effects().then((f) => document.querySelectorAll(`#${ROOT_ID} .hd-isle__hero`).forEach((el) => f.burstOn?.(el, { color: '#fcd34d', count: 14 })));
}

/** The clash: "Duel N" drops in, the isles lunge, two swords cross with a flash, then "Ready… GO!".
 * Timed with the 'clash' sound (the swords ring at 0.45 s, GO at 1.25 s). */
function showClash(cur) {
    const root = document.getElementById(ROOT_ID);
    if (!root || lite()) return;
    root.querySelector(':scope > .hd-clash')?.remove();
    root.insertAdjacentHTML('beforeend', `<div class="hd-clash" aria-hidden="true">
        <div class="hd-clash__veil"></div>
        <h2>Duel ${cur.n}</h2>
        <div class="hd-clash__flash"></div>
        <div class="hd-clash__ring"></div>
        ${artImg('swordA', 'hd-clash__sword hd-clash__sword--a')}${artImg('swordB', 'hd-clash__sword hd-clash__sword--b')}
        <p class="hd-clash__ready">Ready…</p>
        <p class="hd-clash__go">GO!</p>
    </div>`);
    const el = root.querySelector(':scope > .hd-clash');
    restart(root, 'is-clashing');
    effects().then((f) => later(440, () => {
        if (!el.isConnected) return;
        const at = { x: innerWidth * 0.5, y: innerHeight * 0.44 };
        const box = boxOf(root);
        if (box) { at.x = box.left + box.width / 2; at.y = box.top + box.height * 0.44; }
        f.burstAt?.(at.x, at.y, { color: '#fff3b0', count: 40, speed: 0.62, gravity: 0.0007 });
        f.burstAt?.(at.x, at.y, { color: '#fcd34d', count: 22, speed: 0.34 });
    }));
    later(450, () => cheer());
    later(1250, () => cheer(true));
    setTimeout(() => { el?.remove(); root.classList.remove('is-clashing'); }, 2050);
}

function begin() {
    if (ui.picked.length < MIN_DUEL || ui.rolling) return;
    if (!commit(startDuel(ui.game, ui.picked))) return;
    endCrowning();
    ui.picked = [];
    playDuelSfx('clash');
    render();
    showClash(ui.game.current);
}

function givePoint(id, delta, from = null) {
    const before = duelLeaders(ui.game.current);
    const had = ui.game.current.scores[id] || 0;
    const { game, reached } = scoreDuel(ui.game, id, delta);
    if (delta < 0 && !had) { restart(isleOf(id), 'is-shy'); return; }
    if (!commit(game)) return;
    const { target } = game.rules;
    const after = duelLeaders(game.current);
    const ti = teamOf(id);
    const slot = game.current.ids.indexOf(id);
    const color = lookOf(id, slot).primary;
    if (delta > 0) {
        heroReacts(id, delta > 1 ? 'right' : 'point', isleOf(id));
        // Now and then the ones across the sky answer: a little cross, or already making up their mind.
        const other = game.current.ids.filter((o) => o && o !== id)[Math.floor(Math.random() * (game.current.ids.length - 1))];
        if (other && !reached && Math.random() < 0.4) heroReacts(other, 'rival', isleOf(other), { late: 750, to: Math.sign((boxOf(isleOf(id))?.left || 0) - (boxOf(isleOf(other))?.left || 0)) });
    }
    if (delta > 0) playDuelSfx('point', { key: ti >= 0 ? ti : slot, delta });
    else playDuelSfx('minus');
    if (delta > 0 && !reached) {
        if (target && game.current.scores[id] === target - 1) later(480, () => playDuelSfx('near'));
        else if (after.length === 1 && after[0] === id && before.length && before[0] !== id) later(420, () => playDuelSfx('lead'));
        else if (after.length > 1 && after.includes(id) && before.length === 1) later(420, () => playDuelSfx('tie'));
    }
    render();
    const isle = isleOf(id);
    restart(isle, delta > 0 ? 'is-boost' : 'is-sink');
    if (delta > 0) {
        cheer(delta > 2, ti);
        const origin = boxOf(from);
        const score = isle?.querySelector('[data-hd-score]');
        if (!lite()) effects().then((f) => {
            const start = origin ? { x: origin.left + origin.width / 2, y: origin.top } : null;
            for (let i = 0; i < delta; i += 1) later(i * 80, () => f.sparkTo?.(score, { color: i % 2 ? '#fcd34d' : color, size: 24, duration: 380, burst: 7 + delta * 3, from: start }));
        });
    }
    if (reached) later(lite() ? 300 : 900, () => { if (ui.game?.current?.ids.includes(reached) && ui.game.current.scores[reached] >= target) crown([reached]); });
}

const isleOf = (id) => document.querySelector(`#${ROOT_ID} [data-hd-duellist="${CSS.escape(id)}"]`);

function crown(winners) {
    const g = ui.game;
    if (!g?.current) return;
    const from = g.current.ids.map((id) => ({ id, rect: boxOf(isleOf(id)?.querySelector('.hd-isle__face')) || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }, gain: duelGains(g, winners)[id] || 0 }));
    const before = teamTotals(g);
    const { game, duel } = crownDuel(g, winners);
    if (!duel || !commit(game)) return;
    playDuelSfx('crown');
    render();
    showCrowning(duel);
    flyToTeams(from, before);
}

function undo() {
    const prev = ui.undo.pop();
    if (!prev) return;
    endCrowning();
    ui.game = prev;
    ui.picked = [];
    persist();
    playDuelSfx('undo');
    render();
}

async function pay(scope) {
    const g = ui.game;
    const r = ui.reward;
    if (!g || r.busy) return;
    const awayIds = new Set(classRoster(ui.classId).filter((h) => h.away).map((h) => h.id));
    const ids = rewardIds(g, scope).filter((id) => !r.paid.has(id) && !awayIds.has(id));
    const { showToast } = await import('../effects.js');
    if (!ids.length) { showToast('Everyone in that group already has their reward.', 'info'); return; }
    r.busy = true;
    render();
    try {
        const { payShowdownStars } = await import('../../db/actions/showdownStars.js');
        const { paid, already } = await payShowdownStars({
            classId: ui.classId, showId: g.id, heroIds: ids, stars: r.stars,
            noteOf: (id) => `Hero Duels: ${g.wins[id] ? `${g.wins[id]} ${g.wins[id] === 1 ? 'crown' : 'crowns'}, ` : ''}${g.points[id] || 0} points`
        });
        [...paid, ...already].forEach((id) => r.paid.add(id));
        if (paid.length) {
            playDuelSfx('stars');
            showToast(`${paid.length} ${paid.length === 1 ? 'hero gets' : 'heroes get'} ${r.stars} ${r.stars === 1 ? 'star' : 'stars'} from Hero Duels!`, 'success');
        } else showToast('Those heroes already had their Hero Duels stars.', 'info');
    } catch (error) {
        console.warn('Hero Duels reward failed', error);
        showToast('The reward stars could not be saved. Please try again.', 'error');
    } finally {
        if (ui) { r.busy = false; render(); }
    }
}

function toggleMusic() {
    ui.music = !ui.music;
    savePrefs();
    playDuelSfx('tap', { on: ui.music });
    render();
}

// ─── Shell + wiring ─────────────────────────────────────────────────────────────

function close() {
    if (!session) return;
    const quick = lite();
    session.dispose();
    const root = document.getElementById(ROOT_ID);
    leaveFullscreen();
    playDuelSfx('close');
    stopDuelMusic();
    if (!root) return;
    root.classList.add('is-leaving');
    setTimeout(() => root.remove(), quick ? 0 : 620);
}

function onSetupClick(t) {
    const s = ui.setup;
    const sheet = t.closest('[data-hd-sheet]');
    if (sheet) { ui.sheet = sheet.dataset.hdSheet; playDuelSfx('tap', { on: Boolean(ui.sheet) }); return render(); }
    const here = t.closest('[data-hd-here]');
    if (here) {
        const id = here.dataset.hdHere;
        if (s.here.has(id)) s.here.delete(id); else s.here.add(id);
        if (s.teams) {
            if (!s.here.has(id)) s.teams = s.teams.map((tm) => tm.filter((x) => x !== id));
            else if (!s.teams.flat().includes(id)) {
                const smallest = s.teams.reduce((b, tm, i) => (tm.length < s.teams[b].length ? i : b), 0);
                s.teams[smallest].push(id);
            }
        }
        playDuelSfx('tap');
        return render();
    }
    const teams = t.closest('[data-hd-teams]');
    if (teams) {
        s.teamCount = Number(teams.dataset.hdTeams) || 0;
        if (s.source === 'today' && ui.today && s.teamCount !== ui.today.length) s.source = 'guild';
        buildSetupTeams();
        playDuelSfx('tap');
        return render();
    }
    const source = t.closest('[data-hd-source]');
    if (source) {
        s.source = source.dataset.hdSource;
        if (s.source === 'today' && ui.today) s.teamCount = ui.today.length;
        buildSetupTeams();
        playDuelSfx('chosen');
        return render();
    }
    if (t.closest('[data-hd-shuffle]')) { buildSetupTeams(); playDuelSfx('roll', { k: 0.8 }); return render(); }
    const move = t.closest('[data-hd-move]');
    if (move && s.teams) {
        const id = move.dataset.hdMove;
        const from = s.teams.findIndex((tm) => tm.includes(id));
        const to = (from + 1) % s.teams.length;
        s.teams = s.teams.map((tm) => tm.filter((x) => x !== id));
        s.teams[to].push(id);
        playDuelSfx('tap');
        return render();
    }
    const rule = t.closest('[data-hd-size], [data-hd-bonus], [data-hd-target], [data-hd-bank]');
    if (rule) {
        const d = rule.dataset;
        if (d.hdSize) s.rules.size = Number(d.hdSize);
        if (d.hdBonus != null) s.rules.winBonus = Number(d.hdBonus);
        if (d.hdTarget != null) s.rules.target = Number(d.hdTarget);
        if (d.hdBank) s.rules.bank = d.hdBank;
        s.rules = normalizeRules(s.rules);
        playDuelSfx('tap');
        return render();
    }
    if (t.closest('[data-hd-open]')) return openArena();
    return undefined;
}

function onArenaClick(t) {
    const g = ui.game;
    if (ui.rolling) return undefined;
    const pt = t.closest('[data-hd-pt]');
    if (pt) return givePoint(pt.dataset.hdWho, Number(pt.dataset.hdPt), pt);
    const crownBtn = t.closest('[data-hd-crown]');
    if (crownBtn) return crown([crownBtn.dataset.hdCrown]);
    if (t.closest('[data-hd-crown-tie]')) return crown(duelLeaders(g.current));
    if (t.closest('[data-hd-cancel]')) { commit(cancelDuel(g)); playDuelSfx('cancel'); return render(); }
    const h = t.closest('[data-hd-hero]');
    if (h) return togglePick(h.dataset.hdHero);
    if (t.closest('[data-hd-suggest]')) return suggest();
    if (t.closest('[data-hd-clear]')) { ui.picked = []; playDuelSfx('unpick'); return render(); }
    if (t.closest('[data-hd-start]')) return begin();
    if (t.closest('[data-hd-undo]')) return undo();
    if (t.closest('[data-hd-setup]')) {
        ui.view = 'setup';
        ui.setup.here = new Set(g.heroes);
        ui.setup.teams = g.teams ? g.teams.map((tm) => [...tm]) : null;
        ui.setup.teamCount = g.teams?.length || 0;
        ui.setup.rules = { ...g.rules };
        if (ui.setup.source === 'today') ui.setup.source = 'guild';
        playDuelSfx('tap');
        return render();
    }
    if (t.closest('[data-hd-finish]')) {
        if (g.current) { commit(cancelDuel(g)); }
        ui.finale = true;
        ui.picked = [];
        endCrowning();
        playDuelSfx('finale');
        render();
        if (!lite()) effects().then((f) => {
            later(1300, () => { if (ui.finale) f.confettiRain?.({ count: 110 }); });
            later(3200, () => { if (ui.finale) f.confettiRain?.({ count: 90 }); });
        });
        later(1350, () => fireworks(14, { gap: 420, still: () => ui?.finale }));
        return undefined;
    }
    if (t.closest('[data-hd-back]')) { ui.finale = false; playDuelSfx('undo'); return render(); }
    const stars = t.closest('[data-hd-stars]');
    if (stars) { ui.reward.stars = Number(stars.dataset.hdStars) || 1; playDuelSfx('tap'); return render(); }
    const payBtn = t.closest('[data-hd-pay]');
    if (payBtn) return pay(payBtn.dataset.hdPay);
    return undefined;
}

/** Open Hero Duels for the class selected in the header (or the given one). */
export async function openHeroDuels(classId = null) {
    const id = selectedToolClassId() || classId;
    if (!id) {
        const { showToast } = await import('../effects.js');
        showToast('Select one of your classes first, then open Hero Duels.', 'info');
        return;
    }
    if (classRoster(id).length < MIN_DUEL) {
        const { showToast } = await import('../effects.js');
        showToast('Hero Duels needs at least two heroes in the class.', 'info');
        return;
    }
    session?.dispose();
    document.getElementById(ROOT_ID)?.remove();
    loadClass(id);
    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.className = `hd${ui.lite ? ' hd--lite' : ''}`;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Hero Duels');
    root.innerHTML = `<div class="hd-sky" aria-hidden="true">${skyHtml()}</div><div class="hd-stage"></div>${nearCloudsHtml()}${ui.lite ? '' : `<div class="hd-curtain" aria-hidden="true">${[0, 1, 2, 3, 0, 1].map((c, i) => cloudImg(c, '', `--i:${i}`)).join('')}<i></i></div>`}`;
    document.body.append(root);
    warmDuelAudio();

    const onClick = (e) => {
        if (!ui) return;
        const t = e.target;
        const showing = root.querySelector(':scope > .hd-crowning');
        if (showing?.contains(t)) { popAway(showing); return undefined; }
        if (t.closest('[data-hd-close]')) return close();
        if (t.closest('[data-hd-fresh]')) return freshGame();
        if (t.closest('[data-hd-music]')) return toggleMusic();
        const rename = t.closest('[data-hd-rename]');
        if (rename && !ui.rolling) { openTeamLookEditor({ classId: ui.classId, index: Number(rename.dataset.hdRename) }); return undefined; }
        if (ui.view === 'setup' || !ui.game) return onSetupClick(t);
        return onArenaClick(t);
    };
    const onKey = (e) => {
        if (e.key !== 'Escape' || !document.getElementById(ROOT_ID)) return;
        e.stopPropagation();
        if (root.querySelector(':scope > .hd-crowning')) { endCrowning(); return; }
        if (ui.sheet) { ui.sheet = ''; render(); return; }
        if (ui.finale) { ui.finale = false; render(); return; }
        if (ui.rolling) return;
        if (ui.picked.length) { ui.picked = []; render(); return; }
        if (ui.view === 'setup' && ui.game) { ui.view = 'arena'; render(); return; }
        close();
    };
    // Like Team Maker, Hero Duels follows the class selected in the header.
    const unfollow = followSelectedClass((next) => {
        if (!next) { close(); return; }
        if (next !== ui?.classId) { loadClass(next); render(); }
    });
    const onLooks = (e) => { if (ui && e.detail?.classId === ui.classId) render(); };
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener(TEAM_LOOKS_EVENT, onLooks);
    session = {
        dispose() {
            stopDuelMusic();
            root.removeEventListener('click', onClick);
            window.removeEventListener(TEAM_LOOKS_EVENT, onLooks);
            document.removeEventListener('keydown', onKey, true);
            unfollow();
            session = null;
            ui = null;
        }
    };
    render();
    // The clouds part once every picture is ready (or after a moment, on a slow line).
    const keys = [0, 1, 2, 3, 4, 5].map((i) => banner(i).key);
    const ready = Promise.all(skyPictures(keys).map((src) => { const img = new Image(); img.src = src; return img.decode?.().catch(() => {}); }));
    Promise.race([ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
        if (!root.isConnected) return;
        root.classList.add('is-in');
        playDuelSfx('gust');
        setTimeout(() => root.querySelector(':scope > .hd-curtain')?.remove(), 1500);
    });
    // The whole page goes full screen (not just this window), so notifications still show on top.
    enterFullscreen(document.documentElement);
    requestAnimationFrame(() => root.querySelector('.hd-stage .hd-go:not(:disabled), .hd-close')?.focus({ preventScroll: true }));
}

// ─── The Wand (Quest Remote) ────────────────────────────────────────────────────
// The phone sees the game as a small panel (getHeroDuelsPanel) and sends `duel-…` actions on the
// Showdown command type. Each one presses the same button the teacher would press on the projector,
// so the class sees the Wand's spark land on it and every rule stays in one place.

function lastDuelText() {
    const d = ui.game?.duels.at(-1);
    if (!d) return '';
    return `Duel ${d.n}: ${d.winners.map(firstOf).join(' & ')} ${d.winners.length > 1 ? 'shared the crown' : 'took the crown'}`;
}

/** What the Wand shows: null when Hero Duels is not on the projector. */
export function getHeroDuelsPanel() {
    if (!ui || !document.getElementById(ROOT_ID)) return null;
    const cls = classById(ui.classId);
    const g = ui.game;
    const base = { kind: 'duels', className: `${cls?.logo || ''} ${cls?.name || ''}`.trim(), undo: ui.undo.length > 0, music: ui.music };
    if (!g || ui.view === 'setup') {
        const s = ui.setup;
        return {
            ...base, view: 'setup', resuming: Boolean(g), here: s.here.size, away: ui.roster.filter((h) => h.away).length,
            teamCount: s.teamCount || 0, source: s.source, canToday: Boolean(ui.today), size: s.rules.size, bonus: s.rules.winBonus,
            target: s.rules.target, bank: s.rules.bank,
            teams: (s.teamCount && s.teams ? s.teams : []).map((ids, i) => {
                const b = banner(i);
                return { slot: i, name: b.name, emoji: b.emoji, color: b.primary, size: ids.length, names: byName(ids).map(firstOf).join(', ').slice(0, 78) };
            })
        };
    }
    const totals = teamTotals(g);
    const teams = totals.map((r) => {
        const b = banner(r.index);
        return { name: b.short, emoji: b.emoji, color: b.primary, pts: r.points, lead: r.place === 1 && r.points > 0 };
    });
    if (ui.finale) {
        const f = duelsFinale(g, firstOf);
        const champs = f.winningTeams.map((i) => banner(i));
        const groups = [
            g.teams && f.winningTeams.length && { key: 'team', label: champs.length > 1 ? 'Winning teams' : `The ${champs[0]?.short || 'winners'}` },
            f.podium.length && { key: 'podium', label: 'The podium' },
            { key: 'winners', label: 'Every crowned hero' },
            { key: 'all', label: 'Everyone' }
        ].filter(Boolean).map((x) => ({ ...x, owed: rewardIds(g, x.key).filter((id) => !ui.reward.paid.has(id)).length }));
        return {
            ...base, view: 'finale', duels: f.duels, teams, stars: ui.reward.stars, busy: ui.reward.busy, groups,
            champ: champs.length ? `${champs.map((c) => `${c.emoji} ${c.name}`).join(' & ')} ${champs.length > 1 ? 'share the win' : 'win'}` : '',
            podium: f.podium.slice(0, 6).map((x) => ({ n: firstOf(x.id), p: x.points, place: x.place }))
        };
    }
    if (g.current) {
        const cur = g.current;
        const leaders = duelLeaders(cur);
        return {
            ...base, view: 'duel', duelNo: cur.n, teams, target: g.rules.target, bonus: g.rules.winBonus, tie: leaders.length > 1,
            leader: leaders.length === 1 ? leaders[0] : '',
            fighters: cur.ids.map((id, i) => {
                const b = teamLook(teamOf(id));
                return { id, n: firstOf(id), s: cur.scores[id] || 0, color: (b || banner(i)).primary, team: b ? `${b.emoji} ${b.short}` : '', lead: leaders.includes(id) };
            })
        };
    }
    const lastDuel = g.duels.at(-1);
    const crownLook = lastDuel ? teamLook(teamOf(lastDuel.winners[0])) : null;
    return {
        ...base, view: 'pick', duelNo: g.duels.length + 1, teams, size: g.rules.size, picked: ui.picked.length, rolling: Boolean(ui.rolling),
        canFinish: g.duels.length > 0, last: lastDuelText(), waiting: waitingHeroes(g).length,
        // The last crowning, so the Wand can celebrate it too (once per duel).
        crownN: lastDuel?.n || 0, crownNames: lastDuel ? lastDuel.winners.map(firstOf).join(' & ') : '',
        crownGain: lastDuel ? Math.max(0, ...lastDuel.winners.map((id) => lastDuel.gains[id] || 0)) : 0,
        crownTeam: crownLook && g.teams ? `${crownLook.emoji} ${crownLook.short}` : '', crownColor: crownLook?.primary || '',
        heroes: (g.teams ? g.teams.flatMap((ids) => byName(ids)) : byName(g.heroes)).map((id) => ({
            id, n: firstOf(id), p: g.points[id] || 0, w: g.wins[id] || 0, d: g.played[id] || 0,
            c: teamLook(teamOf(id))?.primary || '', k: ui.picked.indexOf(id) + 1
        }))
    };
}

const DUEL_RULE_ATTR = { teams: 'data-hd-teams', source: 'data-hd-source', size: 'data-hd-size', bonus: 'data-hd-bonus', target: 'data-hd-target', bank: 'data-hd-bank', stars: 'data-hd-stars' };
const DUEL_BUTTONS = {
    'duel-shuffle': '[data-hd-shuffle]', 'duel-arena': '[data-hd-open]', 'duel-fresh': '[data-hd-fresh]', 'duel-setup': '[data-hd-setup]',
    'duel-suggest': '[data-hd-suggest]', 'duel-clear': '[data-hd-clear]', 'duel-start': '[data-hd-start]', 'duel-share': '[data-hd-crown-tie]',
    'duel-cancel': '[data-hd-cancel]', 'duel-undo': '[data-hd-undo]', 'duel-finish': '[data-hd-finish]', 'duel-back': '[data-hd-back]', 'duel-close': '[data-hd-close]',
    'duel-music': '[data-hd-music]'
};

/** The projector button a Wand action stands for ('' when there is none). */
function duelSelector(p) {
    const id = CSS.escape(String(p.studentId || ''));
    switch (p.action) {
        case 'duel-rule': return DUEL_RULE_ATTR[p.rule] ? `[${DUEL_RULE_ATTR[p.rule]}="${CSS.escape(String(p.value))}"]` : '';
        case 'duel-here': return `[data-hd-here="${id}"]`;
        case 'duel-move': return `[data-hd-move="${id}"]`;
        case 'duel-pick': return `.hd-roster [data-hd-hero="${id}"]`;
        case 'duel-point': return `[data-hd-pt="${Number(p.delta)}"][data-hd-who="${id}"]`;
        case 'duel-crown': return `.hd-duellist [data-hd-crown="${id}"]`;
        case 'duel-pay': return `[data-hd-pay="${CSS.escape(String(p.scope || ''))}"]`;
        default: return DUEL_BUTTONS[p.action] || '';
    }
}

/** Runs a Wand action on the projector. Returns { ok, message }. */
export async function runHeroDuelsCommand(p, { sparkTo = null } = {}) {
    if (p.action === 'duel-open') {
        if (document.getElementById(ROOT_ID)) return { ok: true, message: 'Hero Duels is open' };
        await openHeroDuels();
        return document.getElementById(ROOT_ID) ? { ok: true, message: 'Hero Duels opens on the projector' } : { ok: false, message: 'Choose one of your classes first' };
    }
    const root = document.getElementById(ROOT_ID);
    if (!root || !ui) return { ok: false, message: 'Hero Duels is not on the projector' };
    if (ui.rolling) return { ok: false, message: 'The light is still choosing' };
    const sel = duelSelector(p);
    const btn = sel ? root.querySelector(sel) : null;
    // A rule that rests in a closed sheet: the spark lands on the button that opens the sheet.
    const shut = btn?.closest('.hd-sheet:not(.is-open)');
    const seen = shut ? root.querySelector(`.hd-dock [data-hd-sheet="${shut.dataset.hdSheetof}"]`) || btn : btn;
    if (!btn || btn.disabled) return { ok: false, message: 'That is not on the projector right now' };
    // Points and picks fly fast so a quick game keeps its pace; the rest take the full spark.
    const quick = p.action === 'duel-point' || p.action === 'duel-pick';
    if (sparkTo) await sparkTo(seen, quick ? { size: 18, duration: 360, burst: 8 } : { size: 22, duration: 520, burst: 12 });
    if (!btn.isConnected || btn.disabled) return { ok: false, message: 'That is not on the projector right now' };
    btn.click();
    if (p.action === 'duel-point') return { ok: true, message: `${Number(p.delta) > 0 ? '+' : ''}${Number(p.delta)} for ${firstOf(String(p.studentId))}` };
    if (p.action === 'duel-crown') return { ok: true, message: `${firstOf(String(p.studentId))} is crowned` };
    if (p.action === 'duel-music') return { ok: true, message: ui?.music ? 'The music plays' : 'The music is off' };
    return { ok: true, message: '' };
}
