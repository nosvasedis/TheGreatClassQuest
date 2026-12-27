// The shared small pieces, side by side (shared-kit-preview.html). No Firebase, no real data.
import { notify, showToast, showPraiseToast, showUndoToast } from '../ui/effects.js';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { setupQuestTips } from '../ui/questTips.js';
import { emptyStateHtml } from '../ui/emptyStateView.mjs';

const query = new URLSearchParams(location.search);
document.body.classList.toggle('gcq-lite', query.has('low'));
document.documentElement.classList.toggle('gcq-perf-low', query.has('low'));
document.body.classList.toggle('gcq-mobile', query.has('phone'));

const section = (title, html) => `<section style="margin:0 0 1.6rem"><h2 class="font-title" style="margin:0 0 .7rem;font-size:1.3rem;color:var(--gcq-ink)">${title}</h2><div style="display:flex;flex-wrap:wrap;gap:.8rem;align-items:center">${html}</div></section>`;
const btn = (label, mod = '', extra = '') => `<button type="button" class="gcq-btn ${mod}" ${extra}>${label}</button>`;
const LOOKS = ['quest', 'header', 'home', 'standings', 'map', 'market', 'guild', 'sky', 'diary', 'scholar', 'calendar', 'story', 'classes', 'office', 'passport', 'greenhouse', 'arena', 'ember'];

document.getElementById('kit').innerHTML = [
    section('Buttons', btn('Save') + btn('Not now', 'gcq-btn--quiet') + btn('Open', 'gcq-btn--gold') + btn('Start', 'gcq-btn--go') + btn('Delete', 'gcq-btn--danger')
        + btn('Small', 'gcq-btn--sm') + btn('Not ready', '', 'disabled') + btn('<i class="fas fa-spinner fa-spin"></i> Saving', '', 'aria-busy="true"')
        + '<button type="button" class="gcq-close" aria-label="Close"><i class="fas fa-xmark"></i></button><span style="display:inline-flex;padding:.5rem;border-radius:1rem;background:#312e81"><button type="button" class="gcq-close gcq-close--dark" aria-label="Close"><i class="fas fa-xmark"></i></button></span>'),
    section('Fields', `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:.8rem;width:100%">
        <input class="gcq-field" placeholder="Class name"><input class="gcq-field" value="Star Seekers" aria-invalid="true"><input class="gcq-field" value="Closed" disabled>
        <select class="gcq-field" id="pick"><option value="">Select a league…</option><option selected>Junior A</option><option>Junior B</option><option disabled>League C</option><option>League D</option></select>
        <input class="gcq-field" type="date" value="2026-12-23"><input class="gcq-field" type="time" value="16:00"></div>`),
    section('Ticks', ['<input type="checkbox">', '<input type="checkbox" checked>', '<input type="checkbox" checked style="--gcq-check:#0d9488">', '<input type="checkbox" checked disabled>', '<input type="radio" name="r">', '<input type="radio" name="r" checked>'].map((c, i) => `<label style="display:inline-flex;gap:.5rem;align-items:center">${c} Choice ${i + 1}</label>`).join('')
        + '<input type="range" value="60">'),
    section('Chips', '<span class="gcq-chip">Today</span><span class="gcq-chip" style="--chip:#059669">Saved</span><span class="gcq-chip" style="--chip:#d97706"><i class="fas fa-star"></i> 12</span><span class="gcq-chip" style="--chip:#e11d48">Missed</span>'),
    section('Waiting', '<p class="gcq-wait"><i class="fas fa-spinner fa-spin"></i>Opening the diary…</p>'),
    section('Tooltips (hover)', LOOKS.map((look) => `<button type="button" class="gcq-btn gcq-btn--quiet gcq-btn--sm" data-gtip-look="${look}" title="Unity Seal: every hero earned a star in the same lesson.">${look}</button>`).join('')),
    section('Notifications', btn('Saved', 'gcq-btn--sm', 'data-say="ok"') + btn('Problem', 'gcq-btn--sm', 'data-say="bad"') + btn('Undo', 'gcq-btn--sm', 'data-say="undo"') + btn('Praise', 'gcq-btn--sm', 'data-say="praise"') + btn('Heads up', 'gcq-btn--sm', 'data-say="warn"') + btn('Good to know', 'gcq-btn--sm', 'data-say="info"') + btn('Praise for a power', 'gcq-btn--sm', 'data-say="power"') + btn('A choice that waits', 'gcq-btn--sm', 'data-say="ask"') + btn('Long, with a button', 'gcq-btn--sm', 'data-say="long"')),
    section('Nothing here yet', emptyStateHtml({ icon: 'fa-users', title: 'No heroes here yet', line: 'Add your first student with the form.' }) + emptyStateHtml({ icon: 'fa-scroll', title: 'No trials yet', line: 'Log a test to begin.', size: 'sm' })),
    section('Folding part', '<details style="width:100%"><summary>More choices</summary><p>Folded words appear here.</p></details>')
].join('');

const SAY = {
    ok: () => showToast('Saved the lesson plan.', 'success'),
    bad: () => showToast('Could not save. Check the internet and try again.', 'error'),
    undo: () => showUndoToast('2 stars for Alex Pine', () => {}),
    warn: () => showToast('Lock in the Word of the Day first, then use the card.', 'warning'),
    info: () => showToast('Choose a class from the header first.', 'info'),
    power: () => showPraiseToast('Pure magic!', powerIconHtml('creativity'), 'Creativity'),
    ask: () => notify({ type: 'info', sticky: true, className: 'herald--page', title: "Today's Page", message: 'How shall we write it?', actions: [{ label: 'Auto', onClick() {} }, { label: 'Manual', className: 'tpn-manual', onClick() {} }] }),
    boon: () => notify({ type: 'praise', mood: 'love', title: 'Hero’s Boon', message: 'Maria gave Alex a gift of 1 ★' }),
    wow: () => notify({ type: 'praise', mood: 'wow', title: 'Hero of the Day', message: 'Maria claimed the Hero’s Bonus!' }),
    praise: () => showPraiseToast('Great helper, Maria!'),
    long: () => notify({ type: 'info', title: 'Hero Seals', message: 'The Seal Book opens. 155 seals already earned this year by 26 heroes.', duration: 9000, action: { label: 'See who', icon: 'fa-scroll', onClick() {} } })
};
document.addEventListener('click', (event) => SAY[event.target.closest('[data-say]')?.dataset.say]?.());
window.__say = SAY;
setupQuestTips();
