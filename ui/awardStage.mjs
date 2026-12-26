// One big moment at a time. A scene takes the stage; whatever else wants to be seen (a notice, a
// level-up) waits until it is empty. Pure, tested in tests/award-stage.test.mjs.

const active = new Set();

/** Take the stage. Returns the function that gives it back (safe to call twice). */
export function takeStage(maxMs = 15000) {
    let free;
    const show = new Promise((resolve) => { free = resolve; });
    active.add(show);
    const leave = () => {
        clearTimeout(timer);
        active.delete(show);
        free();
    };
    // Whatever goes wrong in a scene, the ones waiting are shown in the end.
    const timer = setTimeout(leave, maxMs);
    timer?.unref?.();
    return leave;
}

/** Run `show` now, or as soon as nobody is on stage. */
export function whenStageClears(show) {
    if (!active.size) show();
    else Promise.all([...active]).then(() => whenStageClears(show));
}
