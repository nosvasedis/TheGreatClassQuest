// utils/wallBeat.mjs
// Everything that moves for ever under `root` (twinkling stars, clouds, Lumi's bobbing) goes by the clock on the wall:
// so it is at the same point in every copy of a scene, and on both sides of an update's reload. index.html has the same
// few lines for the held valley, which stands there before any module has run: change both together.
export function keepBeat(root) {
    const now = Number(document.timeline?.currentTime) || 0;
    root?.getAnimations?.({ subtree: true }).forEach((animation) => {
        const { duration, delay, direction, iterations } = animation.effect.getTiming();
        if (iterations !== Infinity || !(duration > 0) || animation.playState !== 'running') return;
        const round = duration * (/alternate/.test(direction) ? 2 : 1);
        const past = (performance.timeOrigin + now) % round + Math.max(0, Math.ceil(delay / round)) * round;
        animation.startTime = now - past;
    });
}
