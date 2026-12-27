// Hall of Prodigies preview: the real window with made-up heroes, no Firebase. Close the hall to pick another case.
// /prodigy-hall-preview.html?case=year|one|full|tie|many|new|growth|unread&light=day|golden|night|dawn|twilight[&month=2026-10][&slow=ms][&lite=1]
import '../styles/power_icons.css';
import * as state from '../state.js';
import { heroModalsHTML } from '../templates/modals/hero.js';
import { setProdigyMonthReader } from '../features/prodigyYear.js';
import { openProdigyModal } from '../ui/modals/prodigyHall.js';

const params = new URLSearchParams(location.search);
const kind = params.get('case') || 'year';
document.documentElement.dataset.wxLight = params.get('light') || 'day';
if (params.has('lite')) document.documentElement.dataset.wxLite = '1';

const face = (bg, hair, skin, top) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="b" cx=".35" cy=".25"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${bg}"/></radialGradient><radialGradient id="s" cx=".4" cy=".35"><stop offset="0" stop-color="#ffe6cf"/><stop offset="1" stop-color="${skin}"/></radialGradient></defs><rect width="100" height="100" fill="url(#b)"/><path d="M14 104c0-24 16-32 36-32s36 8 36 32" fill="${top}"/><path d="M22 52c-2-28 12-38 28-38s30 10 28 38c0 12-4 20-6 22H28c-2-2-6-10-6-22Z" fill="${hair}"/><ellipse cx="50" cy="52" rx="21" ry="23" fill="url(#s)"/><path d="M28 46c4-18 14-20 24-20s18 6 20 20c-8-2-14-6-18-11-6 7-14 10-26 11Z" fill="${hair}"/><circle cx="42" cy="54" r="2.800" fill="#2b2140"/><circle cx="58" cy="54" r="2.800" fill="#2b2140"/><path d="M43 64c4 4 10 4 14 0" fill="none" stroke="#9b4a3c" stroke-width="2.200" stroke-linecap="round"/><circle cx="36" cy="61" r="3.500" fill="#f29a8a" opacity=".5"/><circle cx="64" cy="61" r="3.500" fill="#f29a8a" opacity=".5"/></svg>`);
const students = [
    { id: 'alex', name: 'Alex Pine', avatar: face('#9fd0f2', '#6b3d1c', '#f0b98f', '#3f7fc4') },
    { id: 'long', name: 'Konstantina-Alexandra Papadopoulou', avatar: face('#f3b8cf', '#2f1d18', '#eab08a', '#c2477f') },
    { id: 'greek', name: 'Χρυσάνθη Οικονομοπούλου', avatar: '' },
    { id: 'niko', name: 'Niko Reed', avatar: face('#c9e6a8', '#c98a3a', '#f3c39c', '#4f8f4a') },
    { id: 'iris', name: 'Iris <Star> Stone', avatar: face('#d9c4f5', '#8a3a24', '#f2bd96', '#6f47a8') },
    { id: 'leo', name: 'Leo', avatar: '' }
].map((s) => ({ ...s, classId: 'c1' }));
state.setAllStudents(students);
state.setAllTeachersClasses([{ id: 'c1', name: 'Starlight A', questLevel: kind === 'growth' ? 'Pre-Junior' : 'A' }, { id: 'c2', name: 'Moon B', questLevel: 'B' }]);
const thing = (id, name, icon) => ({ id, name, icon });
state.setAllStudentScores([
    { id: 'alex', inventory: [thing('leg_quill', "Archivist's Quill", '✒️'), thing('w1', 'Moonlit Lantern', '🏮'), thing('w1', 'Moonlit Lantern', '🏮'), thing('w2', 'Golden Acorn', '🌰'), thing('w3', 'Crystal Orb', '🔮')] },
    { id: 'long', inventory: Array.from({ length: 17 }, (_, i) => thing(`t${i}`, `Treasure ${i + 1}`, ['🗺️', '🔔', '🐚', '💎', '📚'][i % 5])) }
]);

// The year of each case: month -> winners.
const years = {
    year: [['alex'], ['alex'], ['long'], ['greek', 'niko'], [], ['niko']],
    one: [['alex']],
    full: [['alex'], ['long'], ['niko'], ['alex'], ['greek'], ['iris'], ['alex', 'niko'], ['leo'], ['long'], ['alex'], ['niko']],
    tie: [['leo'], ['alex', 'long']],
    many: [['alex'], ['alex', 'niko', 'iris'], ['alex', 'long', 'greek', 'niko', 'iris']],
    growth: [['iris'], ['alex'], ['alex', 'leo']],
    unread: [['alex'], null, ['niko'], null]
};
const year = years[kind] || [];
const nowFor = new Date(2026, 8 + year.length, 12, 10);
const pad = (n) => String(n).padStart(2, '0');
const reasons = ['teamwork', 'respect', 'creativity', 'focus', 'quiz_of_the_week', 'story_weaver', 'welcome_back', 'peer_boon'];
state.set('schoolYearState', { activeYearKey: '2026-2027' });
let healed = false;
setProdigyMonthReader(async (classId, at) => {
    await new Promise((done) => setTimeout(done, Number(params.get('slow')) || 250));
    const i = (at.getFullYear() - 2026) * 12 + at.getMonth() - 8;
    const winners = year[i];
    if (winners === null && !healed) throw new Error('made-up lost connection');
    if (classId !== 'c1') return { logs: [], archived: {} };
    const date = `${pad(3)}-${pad(at.getMonth() + 1)}-${at.getFullYear()}`;
    const logs = [];
    const archived = {};
    (winners || []).forEach((id) => {
        reasons.slice(0, 5 + (i % 4)).forEach((reason, k) => { for (let n = 0; n < Math.max(1, 5 - k); n += 1) logs.push({ studentId: id, classId, reason, stars: n === 0 && k < 3 ? 3 : 2, date }); });
        archived[id] = logs.filter((log) => log.studentId === id).reduce((sum, log) => sum + log.stars, 0);
    });
    // In the third month another hero had as many Stars, with fewer big awards.
    if (winners?.length === 1 && i === 2) { archived.niko = archived[winners[0]]; if (winners[0] === 'niko') { delete archived.niko; archived.alex = 30; archived.niko = 30; } }
    if (winners?.length) archived.leo = winners.includes('leo') ? archived.leo : 9;
    return { logs, archived };
}, () => nowFor);
state.setAllWrittenScores?.([
    { studentId: 'alex', classId: 'c1', date: '2026-10-08', type: 'test', scoreNumeric: 92, maxScore: 100 },
    { studentId: 'niko', classId: 'c1', date: '2027-02-08', type: 'test', scoreNumeric: 78, maxScore: 100 }
]);

document.getElementById('pv-root').innerHTML = heroModalsHTML;
document.getElementById('pv-bar').innerHTML = `<button id="pv-open">Open the hall</button><button id="pv-class">Other class</button>${Object.keys(years).concat('new').map((c) => `<a href="?case=${c}&light=${document.documentElement.dataset.wxLight}">${c}</a>`).join('')}${['day', 'golden', 'night'].map((l) => `<a href="?case=${kind}&light=${l}">${l}</a>`).join('')}`;
state.setGlobalSelectedClass('c1', false);
document.getElementById('pv-open').onclick = () => { healed = false; openProdigyModal(); };
document.getElementById('pv-class').onclick = () => state.setGlobalSelectedClass(state.get('globalSelectedClassId') === 'c1' ? 'c2' : 'c1', false);
window.pv = { state, heal: () => { healed = true; } };
openProdigyModal().then(() => { healed = true; if (params.has('month')) document.querySelector(`[data-prodigy-month="${params.get('month')}"]`)?.click(); });
