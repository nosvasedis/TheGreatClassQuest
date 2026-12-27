// Dev-only preview of the Quest Board photocopy tray with a pretend uploader (nothing leaves the
// browser). Open /photocopy-tray-preview.html under `npm run dev`.
import { miscModalsHTML } from '../templates/modals/misc.js';
import * as state from '../state.js';
import '../styles/quest_board.css';

document.getElementById('app-root').innerHTML = miscModalsHTML;
const modal = document.getElementById('quest-assignment-modal');
modal.classList.remove('hidden');
state.setCurrentUserId('teacher1');
document.getElementById('previous-assignment-text').innerHTML = '<p class="qb-card__text">Workbook p. 24</p>';

const tray = await import('../features/photocopies/questBoardTray.js');
const removed = [];
tray.usePreviewStorage({
    upload: (blob, path, type, onProgress) => new Promise((resolve) => {
        let p = 0;
        const tick = setInterval(() => {
            p += 0.2;
            onProgress?.(Math.min(1, p));
            if (p >= 1) {
                clearInterval(tick);
                resolve(`${URL.createObjectURL(blob)}#https://firebasestorage.googleapis.com/v0/b/x/o/${encodeURIComponent(path)}?alt=media`);
            }
        }, 120);
    }),
    remove: (path) => removed.push(path)
});
tray.mountPhotocopyTray(modal);

window.__tray = { tray, removed };
document.body.dataset.ready = '1';
