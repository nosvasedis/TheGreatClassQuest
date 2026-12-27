// The Great Rescue on a made-up school: the real stage, nothing saved, no Firebase calls.
// /great-rescue-preview.html?season=carnival|summer|winter&phase=news|start|middle|enough|won|lost&league=A&kind=ask|act|guide|build&stars=n&classes=n&film=open|end&shot=1&story=0
import '../styles/tokens.css';
import '../styles/kit.css';
import * as state from '../state.js';
import { rescueWindow, addDays, dayKey, rescueOn } from '../features/rescue/rescueDates.mjs';
import { planParts, rescueStatus, stepKey, endingAt } from '../features/rescue/rescueCore.mjs';
import { openRescueStage } from '../ui/modals/rescueStage.js';

const q = new URLSearchParams(location.search);
const season = q.get('season') || 'carnival', phase = q.get('phase') || 'middle';
if (q.has('shot')) document.body.classList.add('pv-shot');
const all = ['news', 'start', 'middle', 'enough', 'won', 'lost'];
document.getElementById('pv-toolbar').innerHTML = ['carnival', 'summer', 'winter'].map((s) => `<a href="?season=${s}&phase=${phase}">${s}</a>`).join('') + all.map((p) => `<a href="?season=${season}&phase=${p}">${p}</a>`).join('') + ['open', 'end'].map((f) => `<a href="?season=${season}&phase=${f === 'end' ? 'won' : 'middle'}&film=${f}">film ${f}</a>`).join('');

const NAMES = [['c1', 'Star Foxes', '🦊', q.get('league') || 'A', ['2', '4']], ['c2', 'Little Owls', '🦉', 'Pre-Junior', ['1', '3']], ['c3', 'Dragon Riders', '🐉', 'B', ['1', '4']], ['c4', 'Sea Turtles', '🐢', 'Junior A', ['5']], ['c5', 'Moon Wolves', '🐺', 'C', ['2']], ['c6', 'Sun Lions', '🦁', 'D', ['3', '5']], ['c7', 'Bright Bees', '🐝', 'Junior B', ['1']], ['c8', 'Thunder Hawks', '🦅', 'B', ['2', '5']], ['c9', 'Crystal Cats', '🐱', 'C', ['4']], ['c10', 'Ocean Whales', '🐋', 'D', ['3']], ['c11', 'Golden Eagles', '🦅', 'A', ['1', '3']], ['c12', 'Jade Frogs', '🐸', 'Junior B', ['2', '4']], ['c13', 'Ruby Robins', '🐦', 'B', ['5']], ['c14', 'Amber Bears', '🐻', 'A', ['1']]];
const classes = NAMES.slice(0, Number(q.get('classes')) || 10).map(([id, name, logo, questLevel, days]) => ({ id, name, logo, questLevel, days }));
const rescue0 = rescueWindow(season, 2026);
const day = phase === 'news' ? addDays(rescue0.start, -3) : ['won', 'lost'].includes(phase) ? addDays(rescue0.end, 3) : addDays(rescue0.start, phase === 'start' ? 0 : 1);
const now = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 17, 0);
const rescue = rescueOn(rescue0, now);
const pupils = ['Maria', 'Nikos', 'Eleni', 'Kostas', 'Sofia', 'Giorgos', 'Anna', 'Dimitris', 'Katerina'].map((name, i) => ({ id: `s${i}`, name, avatar: '' }));
const plan = planParts({ rescue, classes, heroCounts: Object.fromEntries(classes.map((c) => [c.id, 9])), meets: (id, d) => classes.find((x) => x.id === id).days.includes(String(d.getDay())) });
const parts = {};
const add = (target, by, back = 1) => { const on = dayKey(addDays(now, -back)); const p = parts[target] || (parts[target] = { steps: {} }); p.steps[stepKey(by, addDays(now, -back))] = { by, on, name: classes.find((c) => c.id === by)?.name, spoke: [] }; };
const ready = { news: 0, start: 0, middle: 4, enough: 8, won: 9, lost: 5 }[phase];
plan.slice(['won', 'lost'].includes(phase) ? 0 : 1).slice(0, ready).forEach((p, i) => { for (let k = 0; k < p.missions; k++) add(p.classId, i === 2 && k ? 'c1' : p.classId, k + 1); });
const record = { parts };
let listener = null;
function view() {
    const status = rescueStatus({ plan, record });
    const endsAt = endingAt(rescue, plan);
    const over = ['won', 'lost'].includes(phase);
    return { rescue, record, loaded: true, status, endsAt, over, outcome: over ? phase : null, rows: status.parts.map((p) => { const c = classes.find((x) => x.id === p.classId); return { ...p, name: c.name, logo: c.logo, league: c.questLevel, own: true }; }), others: [] };
}
const seen = new Set(q.get('story') === '0' || !q.has('film') ? ['open', 'end'] : []);
const stars = Number(q.get('stars') ?? 14);
state.set('globalSelectedClassId', q.get('class') ?? 'c1');
const api = {
    now: () => now, subscribeRescue: (cb) => { listener = cb; return () => {}; }, waitingStory: () => (q.get('film') && !seen.has(q.get('film')) ? q.get('film') : ''), markSeen: (_, __, what) => { seen.add(what); },
    todayInClass: () => ({ heroes: pupils, byHero: Object.fromEntries(pupils.map((p, i) => [p.id, i % 3])), stars, guild: 'phoenix_rising' }), loadWords: async () => null,
    saveMission: async ({ targetId, classId }) => { add(targetId, classId, 0); const v = view(); setTimeout(() => listener?.(v), 50); return { ready: v.status.parts.find((p) => p.classId === targetId).ready }; },
    saveTry: async () => {}
};
window.__rescue = { view, api, open: () => openRescueStage(view(), { api }) };
if (q.get('kind')) rescue.season = { ...rescue.season, missions: [q.get('kind'), q.get('kind')] };
openRescueStage(view(), { api });
