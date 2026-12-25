// A chosen face leaves its tile and lands on the stage (Hero's Boon, Teacher Boon).

const FLIGHT_MS = 420;
const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function flyFace(from, to) {
    if (!from || !to?.animate || lessMotion()) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const ghost = from.cloneNode(true);
    Object.assign(ghost.style, {
        position: 'fixed', zIndex: 120, margin: 0, pointerEvents: 'none',
        left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`
    });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const scale = b.width / a.width;
    const flight = ghost.animate([
        { transform: 'none' },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.72 - 24}px) scale(${1 + (scale - 1) * 0.6})`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }
    ], { duration: FLIGHT_MS, easing: 'cubic-bezier(0.35, 0, 0.25, 1)' });
    to.animate([{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], { duration: FLIGHT_MS });
    const land = () => ghost.remove();
    flight.finished.then(land, land);
}
