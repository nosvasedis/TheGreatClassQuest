// ui/modals/questBoardChoice.js — "Update the pinned homework, or pin a new one?" asked on the
// Quest Board before saving, when it isn't obvious: homework already pinned today, or a save with
// only photocopies. Resolves 'update', 'new' or null (back to the board).
import { escapeHtml } from '../../features/roles/shared.js';

export function askUpdateOrNew({ pinnedText = '', pinnedPages = 0, pinnedWhen = '', addingPages = 0, hasText = false } = {}) {
    const board = document.querySelector('#quest-assignment-modal .qb-board');
    if (!board) return Promise.resolve('new');
    board.querySelector('.qb-choice')?.remove();
    const preview = String(pinnedText || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3).join(' · ');
    const adding = [hasText ? 'the new words' : '', addingPages ? `${addingPages} photocopy ${addingPages === 1 ? 'page' : 'pages'}` : ''].filter(Boolean).join(' and ');
    const wrap = document.createElement('div');
    wrap.className = 'qb-choice';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'qb-choice-title');
    wrap.innerHTML = `
        <div class="qb-choice__card pop-in">
            <span class="qb-pin qb-pin--notice" aria-hidden="true"></span>
            <h3 id="qb-choice-title" class="qb-choice__title">Update, or new homework?</h3>
            <p class="qb-choice__lead">This class already has homework pinned${pinnedWhen ? ` <strong>${escapeHtml(pinnedWhen)}</strong>` : ''}:</p>
            <blockquote class="qb-choice__pinned">${escapeHtml(preview || 'Photocopy only')}${pinnedPages ? `<span><i class="fas fa-copy" aria-hidden="true"></i> ${pinnedPages} ${pinnedPages === 1 ? 'page' : 'pages'}</span>` : ''}</blockquote>
            <div class="qb-choice__options">
                <button type="button" class="qb-choice__opt qb-choice__opt--update" data-choice="update">
                    <i class="fas fa-pen-to-square" aria-hidden="true"></i>
                    <span><strong>Update it</strong><small>Add ${escapeHtml(adding || 'your changes')} to this homework.${hasText ? ' Your new words replace the old ones.' : ' Its words stay.'}</small></span>
                </button>
                <button type="button" class="qb-choice__opt qb-choice__opt--new" data-choice="new">
                    <i class="fas fa-thumbtack" aria-hidden="true"></i>
                    <span><strong>New homework</strong><small>Replace it with ${escapeHtml(adding || 'this')}${hasText ? '' : ' only'}. The old homework goes.</small></span>
                </button>
            </div>
            <button type="button" class="qb-choice__back" data-choice="">Back to the board</button>
        </div>`;
    board.appendChild(wrap);
    wrap.querySelector('[data-choice="update"]').focus();
    return new Promise((resolve) => {
        const done = (value) => {
            document.removeEventListener('keydown', onKey, true);
            wrap.remove();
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
