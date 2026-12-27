// Marking sheet (Log New Trial) preview: the real markup, rows and sheet, sample scholars, no Firebase.
// /trial-sheet-preview.html?type=test|dictation[&mobile=1][&tabs=0][&many=1][&hint=1]
import { attendanceModalsHTML } from '../templates/modals/attendance.js';
import { trialRowHtml, trialScaleLegendHtml, trialTipHtml, trialTally, trialTallyText, trialDateLabel, trialAverageText, trialColumnRows } from '../features/trialLogCore.mjs';
import '../styles/bulk_trial.css';

const params = new URLSearchParams(location.search);
const kind = params.get('type') === 'dictation' ? 'dictation' : 'test';
if (params.has('mobile')) document.body.classList.add('gcq-mobile');
document.getElementById('pv-root').innerHTML = attendanceModalsHTML;

const DICTATION = { mode: 'qualitative', scale: [
    { label: 'Great!!!', normalizedPercent: 100 }, { label: 'Great!!', normalizedPercent: 75 },
    { label: 'Great!', normalizedPercent: 50 }, { label: 'Nice Try!', normalizedPercent: 25 }] };
const TEST = { mode: 'numeric', maxScore: 20 };
const scheme = kind === 'test' ? TEST : DICTATION;

const names = ['Alexandra Papadopoulou', 'Νίκος Γεωργίου', 'Eleni Dimitriou', 'Kostas Ioannou', 'Sofia Alexiou',
    'Giorgos Nikolaou', 'Κατερίνα Βλάχου', 'Dimitris Pappas', 'Anna Konstantinou', 'Yannis Christou',
    'Ioanna Makri', 'Petros Karras', 'Marina Lekka', 'Stelios Daskalakis'];
const testVals = ['18', '15', '', null, '11', '19.5', '?', '7', '', '20', '', '13', '', ''];
const dictVals = ['Great!!!', 'Great!', 'Great!!', null, '', 'Nice Try!', '?', '', 'Great!!!', '', '', 'Great!!', '', ''];
const count = params.has('many') ? 14 : 8;
const rows = names.slice(0, count).map((name, i) => {
    const v = (kind === 'test' ? testVals : dictVals)[i];
    return { student: { id: `s${i}`, name }, absent: v === null, value: v || '', note: i === 2 && params.has('note') ? 'Make-up from Tue 2 Dec' : '' };
});

const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
const modal = document.getElementById('bulk-trial-modal');
modal.classList.remove('hidden');
modal.dataset.type = kind;
set('bulk-trial-title', kind === 'test' ? 'Log Test' : 'Log Dictation');
set('bulk-trial-subtitle', '📚 Junior B');
set('bulk-trial-date-display', trialDateLabel('2026-12-08', '2026-12-08'));
document.getElementById('bulk-trial-title-wrapper')?.classList.toggle('hidden', kind !== 'test');
document.getElementById('bulk-trial-name').value = kind === 'test' ? 'Unit 3 Vocabulary Quiz' : '';
document.getElementById('bulk-trial-legend').innerHTML = trialScaleLegendHtml(scheme);
document.getElementById('bulk-trial-tip-default').innerHTML = trialTipHtml(scheme);
if (params.get('tabs') !== '0') {
    const tabs = document.getElementById('bulk-trial-type-switch');
    tabs.classList.remove('hidden');
    tabs.querySelectorAll('.tl-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.trialType === kind));
    document.getElementById('bulk-trial-shell').classList.add('tl-board--tabbed');
}
if (params.has('hint')) {
    document.getElementById('bulk-trial-scheduled-hint').classList.remove('hidden');
    set('bulk-trial-scheduled-hint-body', 'Scheduled on the Quest Board for today: Unit 3 Vocabulary Quiz.');
}
document.getElementById('bulk-student-list').innerHTML = rows.map((r) => trialRowHtml({ student: r.student, scheme, isAbsent: r.absent, value: r.value, note: r.note })).join('');
const tally = trialTally(rows);
set('bulk-trial-tally', trialTallyText(tally));
document.getElementById('bulk-trial-tally-fill').style.width = `${Math.round((tally.graded / tally.present) * 100)}%`;
const list = document.getElementById('bulk-student-list');
list.style.setProperty('--tl-rows', String(trialColumnRows(rows.length)));
const avg = kind === 'test' ? trialAverageText(rows.filter((r) => !r.absent).map((r) => r.value), 20) : '';
const avgEl = document.getElementById('bulk-trial-average');
avgEl.textContent = avg; avgEl.classList.toggle('hidden', !avg);
if (params.has('focus')) list.querySelectorAll('.bulk-grade-input')[2]?.focus();
document.querySelectorAll('[data-school-name]').forEach((el) => { el.textContent = 'Aegean Language School'; });
