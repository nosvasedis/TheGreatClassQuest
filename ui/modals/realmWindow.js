// ui/modals/realmWindow.js
// The picture window of the Realm Overview and the Crystal Portal: the living map itself
// (features/questWorld/worldScene.js, same land, month, light and weather) seen close up.
// Markup: ./realmWindowView.mjs; maths: features/questWorld/realmWindowCore.mjs;
// styles: styles/milestone_window.css.

import { realmCamera } from '../../features/questWorld/realmWindowCore.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';

export const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Hangs the map in `host`'s window and points it at `place`.
 * Returns { look(place, {glide}), destroy() }.
 */
export function hangRealmWindow(host, place, { league = null } = {}) {
    const frame = host.querySelector('[data-ro-window]');
    const camera = host.querySelector('[data-ro-camera]');
    let current = place;
    let scene = null;
    let gone = false;

    const aim = (glide = false) => {
        if (!frame?.clientWidth) return;
        const { scale, x, y } = realmCamera(current, frame.clientWidth, frame.clientHeight);
        camera.classList.toggle('is-gliding', glide);
        camera.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        // Medallions keep their size however close the camera is.
        camera.style.setProperty('--ro-counter', (1 / scale).toFixed(4));
    };
    aim();
    const resize = new ResizeObserver(() => aim());
    resize.observe(frame);

    // The entrance plays first; the map is hung once the window stands.
    const timer = setTimeout(() => {
        import('../../features/questWorld/worldScene.js').then(({ mountQuestWorld }) => {
            if (gone) return null;
            scene = mountQuestWorld(host.querySelector('[data-ro-map]'), { tier: reducedMotion() ? 'still' : 'lite' });
            // Every realm is awake here: the window shows the place itself.
            scene?.setExplored(99);
            scene?.setLeague?.(league);
            return scene?.ready;
        }).catch(quietly('ui/modals/realmWindow.js')).then(() => { if (!gone) frame.classList.add('is-painted'); });
    }, reducedMotion() ? 0 : 260);

    return {
        look(next, { glide = false } = {}) {
            current = next;
            aim(glide && !reducedMotion());
        },
        destroy() {
            gone = true;
            clearTimeout(timer);
            resize.disconnect();
            scene?.destroy();
            // The painted land is large: it goes with the window.
            frame?.remove();
        }
    };
}
