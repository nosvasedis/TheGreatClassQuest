// Hero Duels preview: the real arena with a sample class, no Firebase writes (rewards are not paid here).
// /hero-duels-preview.html?teams=0|2..6[&size=2][&count=22][&long=1][&faces=1][&shot=1][&wand=1][&living=1]  (pick heroes and play as on
// the projector; long=1: long names and renamed teams; faces=1: invented drawn faces instead of letters)
import * as state from '../state.js';
import { openHeroDuels } from '../ui/modals/heroDuels.js';

const params = new URLSearchParams(location.search);
if (params.has('shot')) document.body.classList.add('pv-shot');
try { if (!params.has('keep')) localStorage.removeItem('gcq.heroDuels.v1'); } catch { /* fine */ }
try { localStorage.setItem('gcq.heroDuels.prefs', JSON.stringify({ teamCount: Number(params.get('teams') ?? 2), source: 'guild', rules: { size: Number(params.get('size') || 2) } })); } catch { /* fine */ }

const names = ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Kostas Ioannou', 'Sofia Nikolaou', 'Giorgos Pappas', 'Anna Vlachou', 'Dimitris Karras', 'Katerina Lazarou', 'Yannis Michail', 'Ioanna Christou', 'Petros Alexiou', 'Christina Raptis', 'Alexandros Doukas', 'Despina Kyriakou', 'Stavros Manos', 'Vasiliki Zervou', 'Panos Spyrou', 'Irini Koutsou', 'Thanos Rigas', 'Lena Petrou', 'Manos Sideris'];
while (names.length < Number(params.get('count') || 22)) names.push(`${['Aris', 'Danae', 'Filippos', 'Myrto', 'Orestis'][names.length % 5]} ${names.length}`);
names.length = Number(params.get('count') || 22);
if (params.has('long')) names.splice(0, 4, 'Konstantinos-Alexandros Papadimitriou', 'Panagiota-Eleftheria Karagiannopoulou', 'Wilhelmina-Magdalena Wu', 'Jo Li');
/** An invented face: hair, skin and shirt drawn from the hero's number. */
const drawnFace = (i) => {
    const hair = ['#3b2a22', '#6b4226', '#a9672c', '#1f1b2e', '#d9a441', '#8a3b1e'][i % 6];
    const skin = ['#ffd9bd', '#f3c19c', '#d99f74', '#ffe2cc'][(i * 3) % 4];
    const wear = ['#7c9cf5', '#f58fb0', '#6fcf97', '#f5b04c', '#b18cf0'][(i * 7) % 5];
    const long = i % 2 === 0;
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#eaf4ff"/><stop offset="1" stop-color="#bcd8ff"/></linearGradient><radialGradient id="s" cx=".4" cy=".35"><stop stop-color="${skin}"/><stop offset="1" stop-color="${skin}" stop-opacity=".82"/></radialGradient></defs><rect width="100" height="100" fill="url(#b)"/>${long ? `<path d="M24 82V46a26 28 0 0 1 52 0v36z" fill="${hair}"/>` : ''}<ellipse cx="50" cy="104" rx="34" ry="24" fill="${wear}"/><rect x="43" y="66" width="14" height="18" rx="6" fill="${skin}"/><ellipse cx="50" cy="52" rx="21" ry="24" fill="${skin}"/><path d="M28 50c-3-30 47-36 45-1-6-3-9-9-11-14-8 8-22 9-34 15z" fill="${hair}"/><circle cx="42" cy="54" r="2.8" fill="#2b2340"/><circle cx="58" cy="54" r="2.8" fill="#2b2340"/><path d="M43 63q7 6 14 0" fill="none" stroke="#a6523f" stroke-width="2.4" stroke-linecap="round"/><circle cx="37" cy="61" r="4" fill="#ff8f7a" opacity=".35"/><circle cx="63" cy="61" r="4" fill="#ff8f7a" opacity=".35"/></svg>`)}`;
};
const guilds = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
const cls = { id: 'c1', name: 'Junior B · Owls', logo: '🦉', questLevel: 'Junior B', ...(params.has('long') ? { teamLooks: [{ name: 'Thunder Wolves WWW' }, { name: 'Marvellous Mermaid' }] } : {}) };
state.setAllTeachersClasses([cls]);
state.setAllSchoolClasses([cls]);
state.setAllStudents(names.map((name, i) => ({ id: `s${i}`, name, classId: 'c1', guildId: guilds[i % 4], ...(params.has('faces') ? { avatar: drawnFace(i) } : {}) })));
state.set('globalSelectedClassId', 'c1');
if (params.has('living')) await (await import('../tools/livingPreview.js')).dressPreview({ count: 22 });
document.getElementById('pv-toolbar').innerHTML = ['0', '2', '3', '4'].map((t) => `<a href="?teams=${t}">${t === '0' ? 'on their own' : `${t} teams`}</a>`).join('');

openHeroDuels('c1');

// ?wand=1: a phone-sized Wand beside the projector, wired like the real Quest Remote (panel sanitised,
// commands validated, the projector button pressed with a spark), minus Firestore.
if (params.has('wand')) (async () => {
    const [{ getHeroDuelsPanel, runHeroDuelsCommand }, { duelsWandHtml, showGamesHtml, duelsLauncherHtml }, core, { morphInto }, fx, view] = await Promise.all([
        import('../ui/modals/heroDuels.js'), import('../features/questRemote/duelsWandView.mjs'), import('../features/questRemote/remoteCore.mjs'),
        import('../features/questRemote/wandMorph.mjs'), import('../features/questRemote/remoteFx.js'), import('../features/questRemote/remoteWandView.mjs'),
        import('../styles/quest_remote_wand.css'), import('../styles/quest_remote_kit.css'), import('../styles/quest_remote_duels.css')
    ]);
    const style = document.createElement('style');
    style.textContent = `#hero-duels { right: 400px !important; width: auto !important; }
        .pv-wand.qw { left: auto; width: 400px; opacity: 1; transform: none; border-left: 2px solid #312e81; }
        .pv-wand .qw-main { overflow-y: auto; padding: 12px 14px 20px; }`;
    document.head.appendChild(style);
    const wand = document.createElement('div');
    wand.className = 'qw pv-wand is-in';
    wand.innerHTML = view.wandShellHtml({ lite: false });
    wand.querySelector('.qw-modes').remove();
    document.body.appendChild(wand);
    const main = wand.querySelector('[data-qw-main]');
    main.innerHTML = '<div class="qw-view qw-view--show"></div>';
    const pane = main.firstElementChild;
    let last = '';
    const draw = () => {
        const panel = core.buildStageSummary({ surface: 'duels', title: 'Hero Duels', panel: getHeroDuelsPanel() }).panel;
        const html = panel ? duelsWandHtml(panel) : showGamesHtml('duels') + duelsLauncherHtml({ className: 'Junior B · Owls' });
        if (html !== last) { last = html; morphInto(pane, html); }
    };
    let timer = 0;
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 60); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    draw();
    // The team name sheet, as on the phone (saved through the same path the projector uses).
    const sheet = wand.querySelector('[data-qw-sheet]');
    const [{ TEAM_BANNERS, TEAM_ICONS, teamBanner }, { applyTeamLook }, { readClassField }, { teamLookSheetHtml }] = await Promise.all([
        import('../features/teamMakerCore.mjs'), import('../ui/modals/teamLookEditor.js'), import('../ui/modals/classTools.js'), import('../features/questRemote/duelsWandView.mjs')]);
    let edit = null;
    wand.addEventListener('click', (e) => {
        const open = e.target.closest('[data-qw-teamlook]');
        if (open) {
            const slot = Number(open.dataset.qwTeamlook);
            const now = teamBanner(slot, readClassField('c1', 'teamLooks'));
            edit = { slot, name: now.name !== TEAM_BANNERS[slot].name ? now.name : '', emoji: now.emoji };
            sheet.innerHTML = teamLookSheetHtml(edit, TEAM_BANNERS[slot], TEAM_ICONS);
            sheet.classList.add('is-open');
            return;
        }
        const icon = e.target.closest('[data-qw-tlicon]');
        if (icon && edit) { edit.emoji = icon.dataset.qwTlicon; edit.name = sheet.querySelector('[data-qw-tlname]').value; sheet.innerHTML = teamLookSheetHtml(edit, TEAM_BANNERS[edit.slot], TEAM_ICONS); sheet.classList.add('is-open'); return; }
        if (e.target.closest('[data-qw="tl-save"]') && edit) {
            applyTeamLook('c1', edit.slot, { name: sheet.querySelector('[data-qw-tlname]').value, emoji: edit.emoji });
            sheet.classList.remove('is-open');
            edit = null;
        }
    });
    wand.addEventListener('click', async (e) => {
        const el = e.target.closest('[data-qw-cmd]');
        if (!el || el.disabled) return;
        const d = el.dataset;
        const p = { action: d.action };
        if (d.student) p.studentId = d.student;
        if (d.delta) p.delta = Number(d.delta);
        if (d.scope) p.scope = d.scope;
        if (d.rule) { p.rule = d.rule; if (d.value != null) p.value = d.value; }
        const v = core.validateCommand({ type: d.qwCmd, payload: p, clientSeq: 1 });
        if (!v.ok) { console.error('wand command refused', v, p); return; }
        const res = await runHeroDuelsCommand(p, { sparkTo: fx.sparkTo });
        window.__wandLog = [...(window.__wandLog || []), { p, res }];
    });
})();
