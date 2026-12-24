// Award Stars: the cloud under the pointer comes to the front of its neighbours without a snap.
// The plan is features/awardCloudPassPlan.mjs. A cloud stays in front after the pointer leaves it,
// so clouds change places only here, while their edges are apart. Only the cloud art moves (transform),
// never the buttons on it.

import { PASS_TIMES, billowKeyframes, bringToFront, edgePulls, mergePulls, pullTransform } from '../features/awardCloudPassPlan.mjs';

const bound = new WeakSet();

const mountsOf = (list) => [...list.querySelectorAll(':scope > .award-card-mount')];
const depthOf = (mount) => Number(mount.style.zIndex) || 0;
const artOf = (mount) => mount.querySelector('.aw-cloud');
const boxOf = (mount) => mount.querySelector('.aw-cloud__rim')?.getBoundingClientRect();
const isCalm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Back to front, as the browser stacks them now. */
const stackOf = (mounts) => mounts
    .map((mount, place) => ({ mount, place }))
    .sort((a, b) => depthOf(a.mount) - depthOf(b.mount) || a.place - b.place)
    .map(({ mount }) => mount);

function putInFront(list, mount) {
    bringToFront(stackOf(mountsOf(list)), mount).forEach((el, depth) => {
        if (depthOf(el) !== depth) el.style.zIndex = String(depth);
    });
}

/** The neighbours lying over `mount`, with how far every touching edge must draw in. */
function planPass(list, mount) {
    const mine = boxOf(mount);
    if (!mine?.width) return [];
    const stack = stackOf(mountsOf(list));
    const mineToo = [];
    const others = [];
    stack.slice(stack.indexOf(mount) + 1).forEach((other) => {
        const box = boxOf(other);
        const pulls = box?.width ? edgePulls(mine, box) : null;
        if (!pulls) return;
        mineToo.push(pulls.mine);
        others.push({ mount: other, box, pull: pulls.other });
    });
    return others.length ? [{ mount, box: mine, pull: mergePulls(mineToo), inFront: true }, ...others] : [];
}

/** Draws the edges in; resolves when they are apart. The glow round a special cloud dips with them. */
function part(movers) {
    const timing = { duration: PASS_TIMES.part, easing: 'cubic-bezier(0.4, 0, 0.5, 1)', fill: 'forwards' };
    return movers.map(({ mount, box, pull }) => {
        const art = artOf(mount);
        return [
            art.animate([{ transform: pullTransform(box, pull) }], timing),
            art.querySelector('.aw-cloud__halo')?.animate([{ opacity: 0 }], timing)
        ].filter(Boolean);
    }).flat();
}

function billow(movers) {
    movers.forEach(({ mount, box, pull, inFront }) => {
        const art = artOf(mount);
        art.animate(billowKeyframes(box, pull, inFront), { duration: PASS_TIMES.billow });
        art.querySelector('.aw-cloud__halo')?.animate([{ opacity: 0 }, {}], { duration: PASS_TIMES.billow, easing: 'ease-out' });
    });
}

/** Watches the grid once. Phones show one cloud at a time and never need it. */
export function bindAwardCloudPass(list) {
    if (!list || bound.has(list)) return;
    bound.add(list);
    let wanted = null;
    let busy = false;

    const pass = async () => {
        if (busy) return;
        busy = true;
        try {
            while (wanted) {
                const mount = wanted;
                wanted = null;
                if (!mount.isConnected) continue;
                const movers = isCalm() || !mount.animate ? [] : planPass(list, mount);
                const parting = part(movers);
                await Promise.all(parting.map((a) => a.finished.catch(() => {})));
                putInFront(list, mount);
                billow(movers.filter((m) => m.mount.isConnected));
                parting.forEach((a) => a.cancel());
            }
        } finally {
            busy = false;
        }
    };

    const choose = (event) => {
        if (document.body.classList.contains('gcq-mobile')) return;
        const mount = event.target.closest?.('.aw-card')?.closest('.award-card-mount');
        if (!mount || mount.parentElement !== list) return;
        wanted = mount;
        void pass();
    };
    list.addEventListener('pointerover', (event) => {
        // Moving about inside one cloud is not news.
        const card = event.target.closest?.('.aw-card');
        if (card && !card.contains(event.relatedTarget)) choose(event);
    }, { passive: true });
    list.addEventListener('focusin', choose);
}
