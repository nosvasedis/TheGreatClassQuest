// /ui/modals/questBoardImport.js — Quest Board "Copy from league":
// fills the notepad with the homework another class in the same league has right now.
// It fills the textarea and copies the photocopies onto this board's tray (as the teacher's own
// copies, so they stay even if the other class's homework changes); nothing is saved until Save.
import '../../styles/quest_board.css';
import * as state from '../../state.js';
import { popIn, popAway } from '../windowMotion.js';
import { db, query, collection, where, getDocs } from '../../firebase.js';
import { showToast } from '../effects.js';
import { escapeHtml } from '../../features/roles/shared.js';
import { studySign } from '../../features/scholarStudyArt.mjs';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { PHOTOCOPY_ONLY_TEXT } from '../../features/photocopies/photocopyCore.mjs';

const LEGACY_DATE_PREFIX = /^\s*\d{1,2}[/-]\d{1,2}[/-]\d{4}\s*[:-]?\s*/; // same as the Edit button strips

let openForClassId = null;
let loadToken = 0;

function getLeagueSiblings(classId) {
    const all = state.get('allSchoolClasses') || [];
    const current = all.find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    const league = current?.questLevel;
    if (!league) return [];
    return all.filter((c) => c.id !== classId && c.questLevel === league);
}

function describeSetAt(seconds) {
    if (!seconds) return '';
    const date = new Date(seconds * 1000);
    const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((dayStart(new Date()) - dayStart(date)) / 86400000);
    if (days <= 0) return 'set today';
    if (days === 1) return 'set yesterday';
    return `set ${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`;
}

/** Latest assignment per sibling class in the active school year (any teacher). */
async function loadLeagueHomework(siblings) {
    const activeYear = state.getActiveSchoolYearKey?.() || null;
    const ids = siblings.map((c) => c.id);
    const latestByClass = new Map();
    for (let i = 0; i < ids.length; i += 30) {
        const snapshot = await getDocs(query(
            collection(db, `${PUBLIC_DATA_PATH}/quest_assignments`),
            where('classId', 'in', ids.slice(i, i + 30))
        ));
        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (activeYear && data.schoolYearKey && data.schoolYearKey !== activeYear) return;
            if (!String(data.text || '').trim()) return;
            const seconds = data.createdAt?.seconds || 0;
            const prev = latestByClass.get(data.classId);
            if (!prev || seconds > prev.seconds) latestByClass.set(data.classId, { ...data, seconds });
        });
    }
    return siblings
        .filter((c) => latestByClass.has(c.id))
        .map((c) => ({ classData: c, assignment: latestByClass.get(c.id) }))
        .sort((a, b) => b.assignment.seconds - a.assignment.seconds);
}

function getEls() {
    return {
        btn: document.getElementById('qb-league-import-btn'),
        panel: document.getElementById('qb-league-import-panel'),
        textarea: document.getElementById('quest-assignment-textarea')
    };
}

function closePanel() {
    const { btn, panel } = getEls();
    openForClassId = null;
    loadToken += 1;
    if (panel && !panel.classList.contains('hidden')) popAway(panel, { then: () => { panel.classList.add('hidden'); panel.innerHTML = ''; } });
    btn?.setAttribute('aria-expanded', 'false');
    btn?.classList.remove('is-open');
}

const panelHead = (hint) => `
    <header class="qb-import__head">
        <div><h3 class="qb-import__title">What did the others set?</h3>${hint ? `<p>${hint}</p>` : ''}</div>
        <button type="button" class="qb-btn" data-import-back>${studySign('left')} Back</button>
    </header>`;
const stateHtml = (icon, text, loading = false) => `<p class="qb-import__state${loading ? ' is-loading' : ''}">${studySign(icon)}<span>${text}</span></p>`;

function renderRows(panel, rows, leagueName) {
    if (!rows.length) {
        panel.innerHTML = panelHead('') + stateHtml('pin', `No other ${escapeHtml(leagueName)} class has homework on its board right now.`);
        return;
    }
    panel.innerHTML = `${panelHead('Nothing is saved until you press Save.')}
        <ul class="qb-import__list">
            ${rows.map(({ classData, assignment }, index) => {
                const rawText = String(assignment.text || '').replace(LEGACY_DATE_PREFIX, '').trim();
                const text = rawText === PHOTOCOPY_ONLY_TEXT ? '' : rawText;
                const pages = assignment.photocopies?.pages?.length || 0;
                const files = assignment.photocopies?.files?.length || 0;
                const copies = pages ? `Photocopy, ${pages} ${pages === 1 ? 'page' : 'pages'}` : files ? 'Photocopy file' : '';
                const meta = [describeSetAt(assignment.seconds), assignment.createdBy?.name && `by ${assignment.createdBy.name}`].filter(Boolean).join(' ');
                return `
                <li>
                    <button type="button" class="qb-import__row" style="--i:${index}" data-import-index="${index}">
                        <span class="qb-import__roof"><span class="qb-import__logo" aria-hidden="true">${escapeHtml(classData.logo || '📘')}</span><span class="qb-import__name">${escapeHtml(classData.name || 'Class')}</span></span>
                        <span class="qb-import__body">
                            <span class="qb-import__meta">${escapeHtml(meta)}</span>
                            ${text ? `<span class="qb-import__preview">${escapeHtml(text)}</span>` : ''}
                            ${copies ? `<span class="qb-import__copies">${studySign('copy')} ${copies}</span>` : ''}
                        </span>
                        <span class="qb-import__go">${studySign('copy')} Copy this</span>
                    </button>
                </li>`;
            }).join('')}
        </ul>`;

    panel.querySelectorAll('[data-import-index]').forEach((rowBtn) => {
        rowBtn.addEventListener('click', () => {
            const row = rows[Number(rowBtn.dataset.importIndex)];
            const { textarea } = getEls();
            if (!row || !textarea) return;
            const copied = String(row.assignment.text || '').replace(LEGACY_DATE_PREFIX, '');
            textarea.value = copied.trim() === PHOTOCOPY_ONLY_TEXT ? '' : copied;
            const copies = row.assignment.photocopies;
            if (copies?.pages?.length || copies?.files?.length) {
                import('../../features/photocopies/questBoardTray.js')
                    .then((m) => m.importPhotocopies(copies))
                    .catch((error) => {
                        console.warn('League photocopies could not be copied:', error);
                        showToast('The homework was copied, but its photocopy could not be. Add it again from the folder.', 'info');
                    });
            }
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            closePanel();
            textarea.focus();
            textarea.setSelectionRange(0, 0);
            textarea.scrollTop = 0;
            const pad = textarea.closest('.qb-notepad');
            if (pad) {
                pad.classList.remove('qb-notepad--imported');
                void pad.offsetWidth;
                pad.classList.add('qb-notepad--imported');
            }
            const n = copies?.pages?.length || 0;
            showToast(`Copied ${row.classData.name || 'the class'}'s homework${n ? ` and its ${n}-page photocopy` : ''}. Press Save to pin it.`, 'success');
        });
    });
}

async function openPanel(classId) {
    const { btn, panel } = getEls();
    if (!btn || !panel) return;
    const siblings = getLeagueSiblings(classId);
    const leagueName = siblings[0]?.questLevel || 'league';
    openForClassId = classId;
    const token = ++loadToken;
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('is-open');
    panel.classList.remove('hidden');
    popIn(panel, { near: true });
    panel.innerHTML = panelHead('') + stateHtml('wait', `Walking to the other ${escapeHtml(leagueName)} boards…`, true);
    try {
        const rows = await loadLeagueHomework(siblings);
        if (token !== loadToken) return;
        renderRows(panel, rows, leagueName);
    } catch (error) {
        console.error('Could not load league homework:', error);
        if (token !== loadToken) return;
        panel.innerHTML = panelHead('') + stateHtml('alert', 'Could not reach the other boards. Go back and try again.');
    }
}

/** Called every time the Quest Board opens for a class. */
export function setupLeagueHomeworkImport(classId) {
    const { btn } = getEls();
    if (!btn) return;
    closePanel();
    btn.classList.toggle('hidden', getLeagueSiblings(classId).length === 0);
    const { panel } = getEls();
    if (panel) panel.onclick = (event) => {
        if (!event.target.closest('[data-import-back]')) return;
        closePanel();
        btn.focus();
    };
    btn.onclick = () => {
        if (openForClassId === classId) closePanel();
        else openPanel(classId);
    };
}
