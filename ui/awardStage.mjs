// One big moment at a time. A scene takes the stage; whatever else wants to be seen (a notice, a
// level-up) waits until it is empty. Pure, tested in tests/award-stage.test.mjs.

let current = null;

/** Take the stage. Returns the function that gives it back (safe to call twice). */
export function takeStage(maxMs = 15000) {
    let free;
    const show = new Promise((resolve) => { free = resolve; });
    current = show;
    const leave = () => {
        clearTimeout(timer);
        if (current === show) current = null;
        free();
    };
    // Whatever goes wrong in a scene, the ones waiting are shown in the end.
    const timer = setTimeout(leave, maxMs);
    timer?.unref?.();
    return leave;
}

/** Run `show` now, or as soon as nobody is on stage. */
export function whenStageClears(show) {
    if (!current) show();
    else current.then(() => whenStageClears(show));
}
