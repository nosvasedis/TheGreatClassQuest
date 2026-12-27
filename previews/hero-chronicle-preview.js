// Served by greenhouse-chronicle-preview.vite.mjs. Dev-only preview: the real Hero's Chronicle with a made-up child. Notes written here stay in this page, no AI is called.
// /hero-chronicle-preview.html?child=nikos&tab=notes|oracle|oaths&data=full|sparse&plan=elite|pro|starter&lang=en|el&page=1&old=1
import * as state from '../state.js';
import { params, seedSample, ORACLE_PAGE } from './greenhouse-chronicle-sample.js';
import { heroModalsHTML } from '../templates/modals/hero.js';
import { baseModalsHTML } from '../templates/modals/base.js';
import { showModal } from '../ui/modals/base.js';
import { primeRecords } from '../ui/modals/classGreenhouseData.js';
import * as hero from '../ui/modals/hero.js';

const { stamp } = seedSample();
document.body.insertAdjacentHTML('beforeend', heroModalsHTML + baseModalsHTML);
primeRecords('c1');
window.__pvHerald = () => ORACLE_PAGE;
const $ = (id) => document.getElementById(id);
const childId = params.get('child') || 'nikos';
const save = (notes) => { state.setAllHeroChronicleNotes(notes); hero.renderHeroChronicleContent($('hero-chronicle-modal').dataset.studentId); };

// The same wiring as ui/core/listeners.js, with the saves kept in this page.
$('hero-chronicle-close-btn').onclick = () => $('hero-chronicle-modal').classList.add('hidden');
$('chronicle-tab-notes').onclick = () => hero.switchHeroChronicleTab('notes');
$('chronicle-tab-oracle').onclick = () => hero.switchHeroChronicleTab('oracle');
document.querySelectorAll('.ai-insight-btn').forEach((b) => { b.onclick = () => hero.generateAIInsight($('hero-chronicle-modal').dataset.studentId, b.dataset.type); });
$('hero-chronicle-publish-parent-btn').onclick = () => hero.publishParentSummary($('hero-chronicle-modal').dataset.studentId);
$('hero-chronicle-cancel-edit-btn').onclick = () => hero.resetHeroChronicleForm();
$('hero-chronicle-note-form').onsubmit = (e) => {
    e.preventDefault();
    const id = $('hero-chronicle-note-id').value;
    const noteText = $('hero-chronicle-note-text').value.trim();
    const category = $('hero-chronicle-note-category').value;
    if (!noteText) return;
    const all = state.get('allHeroChronicleNotes');
    save(id ? all.map((n) => (n.id === id ? { ...n, noteText, category } : n))
        : [...all, { id: `new${all.length}`, studentId: $('hero-chronicle-modal').dataset.studentId, teacherId: 't1', category, noteText, createdAt: stamp(Date.now()) }]);
    hero.resetHeroChronicleForm();
};
$('hero-chronicle-notes-feed').addEventListener('click', (e) => {
    const edit = e.target.closest('.edit-chronicle-note-btn');
    const gone = e.target.closest('.delete-chronicle-note-btn');
    if (edit) hero.setupNoteForEditing(edit.dataset.noteId);
    if (gone) showModal('Delete Note?', 'Are you sure you want to permanently delete this note?', () => save(state.get('allHeroChronicleNotes').filter((n) => n.id !== gone.dataset.noteId)));
});

hero.openHeroChronicleModal(childId, { tab: params.get('tab') || 'notes' });
const until = async (ready) => { while (!ready()) await new Promise((done) => setTimeout(done, 60)); };
(async () => {
    await until(() => $('hero-chronicle-modal').dataset.studentId);
    if (params.get('tab') === 'oaths') hero.switchHeroChronicleTab('oaths');
    if (params.get('tab') === 'oracle') await until(() => document.querySelector('.hco-lede'));
    if (params.has('page')) (await import('../ui/modals/heroOracle.js')).previewCounselPage(childId, 'teacher', ORACLE_PAGE, { stale: params.has('old') });
    window.__ready = true;
})();
