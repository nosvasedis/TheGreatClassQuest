// ui/modals/questBoardChoice.js — "Update the pinned homework, or pin a new one?" asked on the
// Quest Board before saving, when it isn't obvious: homework already pinned today, or a save with
// only photocopies. Resolves 'update', 'new' or null (back to the board).
import { escapeHtml } from '../../features/roles/shared.js';
import { studySign } from '../../features/scholarStudyArt.mjs';
import { popIn, popAway } from '../windowMotion.js';

export function askUpdateOrNew({ pinnedText = '', pinnedPages = 0, pinnedWhen = '', addingPages = 0, hasText = false } = {}) {
    const board = document.querySelector('#quest-assignment-modal .qb-wall');
    if (!board) return Promise.resolve('new');
    board.querySelector('.qb-choice')?.remove();
    const preview = String(pinnedText || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4).join('\n');
    const adding = [hasText ? 'the new words' : '', addingPages ? `${addingPages} photocopy ${addingPages === 1 ? 'page' : 'pages'}` : ''].filter(Boolean).join(' and ');
    const wrap = document.createElement('div');
    wrap.className = 'qb-choice';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'qb-choice-title');
    const pagesHtml = pinnedPages ? `<b>${studySign('copy')} ${pinnedPages} ${pinnedPages === 1 ? 'page' : 'pages'}</b>` : '';
    const sheet = `<span class="qb-choice__sheet">${escapeHtml(preview || 'Photocopy only')}${pagesHtml}</span>`;
    wrap.innerHTML = `
        <h3 id="qb-choice-title" class="qb-choice__title">Update it, or pin new homework?</h3>
        <p class="qb-choice__lead">This class already has homework pinned${pinnedWhen ? ` ${escapeHtml(pinnedWhen)}` : ''}.</p>
        <div class="qb-choice__options">
            <button type="button" class="qb-choice__opt qb-choice__opt--update" style="--i:0" data-choice="update">
                <span class="qb-choice__sheets">${sheet}<span class="qb-choice__add">${studySign('plus')}${escapeHtml(adding || 'your changes')}</span></span>
                <span class="qb-choice__words">${hasText ? `Your new words replace the old ones.${pinnedPages ? ' Its pages stay.' : ''}` : 'Its words stay. The pages are added.'}</span>
                <span class="qb-choice__go">${studySign('pen')} Update it</span>
            </button>
            <button type="button" class="qb-choice__opt qb-choice__opt--new" style="--i:1" data-choice="new">
                <span class="qb-choice__sheets">${sheet}<span class="qb-choice__add">${studySign('pin')}${escapeHtml(adding || 'this')}${hasText ? '' : ' only'}</span></span>
                <span class="qb-choice__words">The old homework comes off the board.</span>
                <span class="qb-choice__go">${studySign('pin')} New homework</span>
            </button>
        </div>
        <button type="button" class="qb-btn" data-choice="">Back to the board</button>`;
    board.appendChild(wrap);
    popIn(wrap);
    wrap.querySelector('[data-choice="update"]').focus();
    return new Promise((resolve) => {
        const done = (value) => {
            document.removeEventListener('keydown', onKey, true);
            popAway(wrap);
            resolve(value);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(null); }
        };
        document.addEventListener('keydown', onKey, true);
        wrap.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-choice]');
            if (btn) done(btn.dataset.choice || null);
            else if (e.target === wrap) done(null);
        });
    });
}
