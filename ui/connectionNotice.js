// One calm notice when the internet goes, and one when it returns (teachers and the School Office;
// families have their own screens and language). Loaded once the app is open, because it cannot be
// fetched after the connection has gone. Timing rules: ui/connectionCore.mjs.
import { notify } from './effects.js';
import { createConnectionTeller } from './connectionCore.mjs';

let started = false;
let card = null;

export function startConnectionNotice() {
    if (started) return;
    started = true;
    const teller = createConnectionTeller({
        tellGone() {
            card = notify({
                type: 'warning',
                mood: 'sorry',
                icon: '<i class="fas fa-cloud"></i>',
                title: 'No internet',
                message: 'New stars and changes may not save until it comes back.',
                key: 'connection',
                sticky: true
            });
        },
        tellBack() {
            card?.dismiss('back');
            card = null;
            notify({ type: 'success', mood: 'cheer', title: 'Back online', message: 'The internet is back. You can carry on.', key: 'connection' });
        }
    });
    window.addEventListener('offline', () => teller.lost());
    window.addEventListener('online', () => teller.found());
    if (navigator.onLine === false) teller.lost();
}
