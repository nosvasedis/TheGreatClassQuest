// The Quest cursor is always a real system cursor: it moves with no delay and never blurs. Its life
// comes from swapping ready pictures on the hovered element: one form melts into the next, the glass
// gives way to a press, sand runs in the hourglass. What to show is decided in questCursorCore.mjs;
// The browser picks the cursor of a new element before the page hears of the move, so the element is
// marked one step earlier, at the raw mouse move: otherwise the system cursor flashes in between.
// the pictures in questCursorArt/ are painted by tools/cursor-art/bake.mjs.
import { ALL_FRAMES, ANIMATED_STATES, CARRIED, FIRST_FRAMES, FORMS, GLINTS, NUDGES, PRESSED, STEP_MS, cursorCss, cursorPath,
    edgeCss, edgeCuts, edgesAt, loopFrameAt, patience, resolveQuestCursor, restFrame, sizeFor } from './questCursorCore.mjs';

const STORAGE_KEY = 'gcq-quest-cursor-enabled';
const PICKED = ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file', 'date', 'time', 'month', 'week', 'datetime-local'];
const INTERACTIVE = `button, a[href], select, summary, label[for], ${PICKED.map(type => `input[type="${type}"]`).join(', ')}, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], .cursor-pointer`;
const TEXT_INPUT = `textarea, input${[...PICKED, 'hidden'].map(type => `:not([type="${type}"])`).join('')}, [contenteditable=""], [contenteditable="true"], [role="textbox"]`;
const WAITING = '#loading-screen:not(.hidden), [data-cursor-busy="wait"]';
const BUSY = '[aria-busy="true"], [data-cursor-busy="true"]';
// Two beloved places where the hand offers what the button is about.
const GIFTS = [['star', '.aw-stars button'], ['coin', '.shop-buy-btn']];
const MEDIA = '(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)';
// The cursor is inherited, so a new picture on a huge container restyles all it holds: a short show there.
const HEAVY = 1800;
const HEAVY_LITE = 600;
// How much of the page around the mouse carries the present picture: the wider part a form at rest
// and a few in-betweens, the closer one all of them.
const AROUND = 1800;
const AROUND_LITE = 600;
const CLOSE = 500;
// After a press, for so long, whatever the page opens or redraws elsewhere gets the present picture too:
// a window that slides in under a resting mouse.
const ANSWER_MS = 1500;
const CARRIERS = 24;
// What such a press sends past a resting mouse (a pane sliding down over its own button) is only passing:
// the form changes when it has stayed this long, or when the mouse moves.
const PASSING_MS = 800;
const RESTING_MS = 80;
const KEYWORDS = [...new Set(Object.values(FORMS).map(form => form[2]))];
// Leaving and re-entering a busy place quickly keeps the hourglass where it was.
const HOURGLASS_MEMORY = 1500;
const GLINT = { rest: 7000, again: 15000, step: 60, times: 3 };
const ART = {
    32: [() => import('./questCursorArt/first32.js'), () => import('./questCursorArt/more32.js')],
    40: [() => import('./questCursorArt/first40.js'), () => import('./questCursorArt/more40.js')],
    48: [() => import('./questCursorArt/first48.js'), () => import('./questCursorArt/more48.js')],
    64: [() => import('./questCursorArt/first64.js'), () => import('./questCursorArt/more64.js')],
};
const MILESTONE = />\w+\.[036]$|~1$|^seed$/;
let teardown;

// text_selection.css marks selectable regions with --gcq-select because Firefox reports a
// child of an unselectable parent as user-select: auto even though it can't be selected.
function selectable(style) {
    return style.userSelect !== 'none' && style.webkitUserSelect !== 'none' &&
        style.getPropertyValue('--gcq-select').trim() !== 'none';
}

// A picture's CSS keyword: the form it is, or the one it is becoming.
const keywordOf = name => (FORMS[name.replace(/^.+>/, '').replace(/[.+!*~]\d*[a-z]*\d*$/, '')] || FORMS.default)[2];
function cursorRules(art, size, imageSet) {
    const rules = [];
    for (const [name, picture] of Object.entries(art)) {
        const css = cursorCss(picture, size, keywordOf(name), imageSet);
        // Until its own picture has arrived, a form that carries something is the plain arrow or hand.
        for (const state of Object.keys(FORMS)) if (restFrame(state) === name || CARRIED[state] === name) rules.push(`[data-gcq-cursor="${state}"] { cursor: ${css} !important; }`);
        rules.push(`[data-gcq-cursor][data-gcq-frame="${name}"] { cursor: ${css} !important; }`,
            `[data-gcq-now="${name}"] { --gcq-cursor-now: ${css.slice(0, css.lastIndexOf(',') + 1)}; }`);
    }
    return `@media ${MEDIA} {\n${rules.join('\n')}\n}`;
}
const decoded = (picture, size) => new Promise(resolve => {
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().then(() => resolve(img), () => resolve(img)) : resolve(img));
    img.onerror = () => resolve(null);
    img.src = cursorCss(picture, size, '').match(/data:[^"]+/)[0];
});

export function setupQuestCursor() {
    if (teardown) return teardown;
    const root = document.documentElement;
    const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)');
    const contrast = matchMedia('(forced-colors: active)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const abort = new AbortController();
    let enabled = true;
    try { enabled = localStorage.getItem(STORAGE_KEY) !== 'false'; } catch { /* private browsing */ }

    const sheets = ['gcq-quest-cursor-frames', 'gcq-quest-cursor-more', 'gcq-quest-cursor-edge', 'gcq-quest-cursor-plain'].map(id => Object.assign(document.createElement('style'), { id }));
    document.head.append(...sheets);
    const effects = document.createElement('div');
    effects.className = 'gcq-cursor-effects';
    effects.setAttribute('aria-hidden', 'true');
    document.body.append(effects);

    let target = null;
    let mode = 'native'; // the form that belongs here
    let goal = 'native'; // the form the glass has, or is turning into: it follows `mode` with patience
    let frame = null; // the picture shown; null is the form at rest
    let pointer = null;
    let pointerHit = null;
    let looking = 0;
    let raf = 0;
    // The pictures that are in the page, by name: { picture, img }. Holding on to the decoded images
    // also keeps the browser from dropping one and showing the system cursor while it is read again.
    let ready = new Map();
    let imageSet = true;
    let edges = '';
    let edgeRule = '';
    const edgeRules = new Map();
    let blobs = [];
    let artSize = 0;
    let revision = 0;
    let dragging = false;
    let pressed = false;
    const carriers = new Map(); // the parts of the page that carry the present picture: element -> is it a big one
    let covered = null; // the target they were chosen for
    let pressedAt = -Infinity;
    let bare = false; // the plain arrow the page already has: nothing to mark
    let timer = 0; // the one clock: a change of form, the sand or the glint
    let painted = 0; // ... which waits for the screen, so a busy page delays the pictures and never drops them
    let wished = null; // the form that patience is for
    let passing = false; // ... and whether it is the long one, for something passing a resting mouse
    let spot = null; // where the mouse last really moved to, and when
    let travelledAt = -Infinity;
    let scouted = null;
    let waiting = 0; // the patience before a change of form
    let movedAt = 0;
    let glints = 0;
    let sandBegan = 0;
    let sandLeft = -Infinity;
    let seen = null;
    const allowed = () => ready.has('default') && enabled && fine.matches && !contrast.matches && pointer !== 'touch';
    const animate = () => !motion.matches && !document.hidden;
    const lite = () => root.dataset.wxLite === '1';
    const turning = () => /[>~+]|seed/.test(frame || '');
    const heavy = () => target.getElementsByTagName('*').length > (lite() ? HEAVY_LITE : HEAVY);

    function show(next) {
        frame = next;
        if (!target) return;
        surround();
        if (bare && goal === 'default' && next === null && !edges) { unmark(); return; }
        if (target.getAttribute('data-gcq-cursor') !== goal) target.setAttribute('data-gcq-cursor', goal);
        if (next === null) target.removeAttribute('data-gcq-frame');
        else if (target.getAttribute('data-gcq-frame') !== next) target.setAttribute('data-gcq-frame', next);
        if (edges) showEdge();
        else target.removeAttribute('data-gcq-edge');
    }
    function unmark() {
        for (const name of ['data-gcq-cursor', 'data-gcq-frame', 'data-gcq-edge']) target?.removeAttribute(name);
    }
    const presentPicture = () => [frame, restFrame(goal), CARRIED[goal], 'default'].find(item => ready.has(item));
    /** The browser picks the cursor of a new element before the page hears of it, and a click may put new
        elements under the mouse. So the parts of the page round the target carry the present picture too,
        and keep it when the mouse goes on, until the cursor is the arrow again. */
    function surround() {
        const name = presentPicture();
        if (name === 'default') { dropCarriers(); return; } // the page itself rests as the arrow
        if (covered !== target) {
            covered = target;
            for (const limit of [CLOSE, lite() ? AROUND_LITE : AROUND]) carry(partAround(target.parentElement, limit), name);
        }
        for (const [part, big] of carriers) {
            if ((!big || frame === null || MILESTONE.test(frame)) && part.getAttribute('data-gcq-now') !== name) part.setAttribute('data-gcq-now', name);
            if (part.hasAttribute('data-gcq-edge') !== Boolean(edges)) part.toggleAttribute('data-gcq-edge', Boolean(edges));
        }
    }
    /** The largest part of the page round an element that is not too much to restyle. */
    function partAround(element, limit) {
        let part = null;
        for (let up = element; up && !up.getElementsByTagName('*')[limit]; up = up.parentElement) part = up;
        return part;
    }
    function carry(part, name) {
        if (!part || carriers.has(part)) return;
        const own = getComputedStyle(part).cursor.split(',').at(-1).trim(), keyword = own === 'auto' ? 'default' : own;
        if (!KEYWORDS.includes(keyword)) return;
        if (carriers.size >= CARRIERS) drop([...carriers.keys()].find(old => !old.contains(target)) || carriers.keys().next().value);
        carriers.set(part, Boolean(part.getElementsByTagName('*')[CLOSE]));
        part.setAttribute('data-gcq-around', keyword);
        part.setAttribute('data-gcq-now', name);
    }
    const carried = node => { for (const part of carriers.keys()) if (part.contains(node)) return true; return false; };
    const plain = () => !target || goal === 'default' && !frame;
    /** What a press opens or redraws elsewhere on the page. */
    function welcome(records) {
        if (plain() || performance.now() - pressedAt > ANSWER_MS) return;
        const size = node => node.getElementsByTagName('*').length;
        const fresh = [...new Set(records.flatMap(({ type, target: changed, addedNodes }) => type === 'childList' ? [...addedNodes] : [changed]))]
            .filter(node => node instanceof HTMLElement).map(node => [node, size(node)]).sort((a, b) => b[1] - a[1]); // a window before its trimmings
        for (const [node, held] of fresh) {
            if (carriers.size >= CARRIERS) return;
            if (held <= AROUND && node.isConnected && !node.contains(target) && !carried(node)) carry(node, presentPicture());
        }
    }
    /** What lies under the pressed thing: a press may take that away. */
    function lookBeneath() {
        if (plain()) return;
        for (const node of document.elementsFromPoint(pointer.x, pointer.y)) {
            if (carriers.size >= CARRIERS / 4) return;
            if (!node.contains(target) && !carried(node)) carry(partAround(node, CLOSE) || partAround(node, AROUND), presentPicture());
        }
    }
    /** What the mouse is heading for: a frame or so ahead of it. */
    function scout(from, to) {
        const dx = to.x - from.x, dy = to.y - from.y;
        if (plain() || Math.abs(dx) + Math.abs(dy) < 4) return;
        const ahead = document.elementFromPoint(to.x + dx * 1.5, to.y + dy * 1.5);
        if (ahead && ahead !== target && !ahead.contains(target) && !carried(ahead)) carry(partAround(ahead, CLOSE), presentPicture());
    }
    function drop(part) {
        for (const name of ['data-gcq-around', 'data-gcq-now', 'data-gcq-edge']) part.removeAttribute(name);
        carriers.delete(part);
    }
    function dropCarriers(keep = () => false) {
        for (const part of [...carriers.keys()]) if (!keep(part)) drop(part);
        covered = null;
    }
    /** Near an edge of the window: the same picture with cuts that still fit (see edgeCuts). */
    function showEdge() {
        const name = presentPicture(), key = `${name} ${edges}`;
        if (!edgeRules.has(key)) edgeRules.set(key, cutRule(name));
        if (edgeRule !== key) sheets[2].textContent = edgeRules.get(key);
        edgeRule = key;
        if (!target.hasAttribute('data-gcq-edge')) target.setAttribute('data-gcq-edge', '');
    }
    function cutsOf({ picture, img }, sides) {
        const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), scale = artSize / 32;
        return edgeCuts(picture, sides).map(([left, top, right, bottom]) => {
            canvas.width = Math.max(1, Math.floor((32 - left - right) * scale));
            canvas.height = Math.max(1, Math.floor((32 - top - bottom) * scale));
            pen.drawImage(img, -left * scale, -top * scale, artSize, artSize);
            return [picture[0] - left, picture[1] - top, canvas.toDataURL()];
        });
    }
    function cutRule(name) {
        const { picture } = ready.get(name);
        const css = edgeCss(picture, cutsOf(ready.get(name), edges), artSize, keywordOf(name), imageSet);
        return `@media ${MEDIA} {\n[data-gcq-cursor][data-gcq-edge] { cursor: ${css} !important; }\n[data-gcq-now][data-gcq-edge] { --gcq-cursor-now: ${css.slice(0, css.lastIndexOf(',') + 1)}; }\n}`;
    }
    function stop() {
        clearTimeout(timer);
        cancelAnimationFrame(painted);
        timer = painted = 0;
    }
    /** Shows pictures one after another, then the resting form, or `stay` until something else happens. */
    function play(frames, step = STEP_MS, stay = null) {
        stop();
        const queue = animate() ? frames.filter(name => ready.has(name)) : [];
        const next = () => {
            timer = 0;
            if (queue.length) {
                show(queue.shift());
                timer = setTimeout(() => { painted = requestAnimationFrame(next); }, step - 10);
                return;
            }
            show(ready.has(stay) ? stay : null);
            if (stay) return;
            if (pressed && PRESSED.includes(goal) && !heavy()) { squeeze(); return; }
            if (ANIMATED_STATES.has(goal)) runSand();
            else restForGlint();
        };
        next();
    }
    function calmDown() {
        clearTimeout(waiting);
        waiting = 0;
        wished = null;
        passing = false;
    }
    /** The browser also reports moves when only the page moved: count those that go somewhere. */
    function travel(at) {
        if (spot && Math.abs(at.x - spot.x) + Math.abs(at.y - spot.y) < 3) return;
        spot = at;
        travelledAt = performance.now();
        if (!passing) return;
        passing = false;
        clearTimeout(waiting);
        waiting = setTimeout(become, patience(goal, mode));
    }
    /** The glass turns into the form that belongs here, from whatever it looks like now. */
    function become() {
        calmDown();
        if (!target || goal === mode) return;
        const from = goal, now = performance.now(), shown = frame || restFrame(from);
        goal = mode;
        if (ANIMATED_STATES.has(from)) sandLeft = now;
        const between = from === 'native' || !animate() || heavy() && lite() ? [] : cursorPath(shown, goal, lite());
        if (heavy()) between.splice(0, Infinity, ...between.filter((_, i) => i % 3 === 1));
        if (ANIMATED_STATES.has(goal) && now - sandLeft > HOURGLASS_MEMORY) sandBegan = now + between.length * STEP_MS;
        play(between);
    }
    function restForGlint(wait = GLINT.rest) {
        if (timer || !GLINTS[goal] || !animate() || lite() || glints >= GLINT.times) return;
        timer = setTimeout(() => {
            timer = 0;
            const still = performance.now() - movedAt;
            if (still < GLINT.rest) { restForGlint(GLINT.rest - still); return; }
            if (!target || pressed || heavy()) return;
            glints++;
            play(GLINTS[goal].map((_, i) => `${goal}*${i}`), GLINT.step);
        }, glints ? Math.max(wait, GLINT.again) : wait);
    }
    function runSand() {
        stop();
        if (!animate()) { show(null); return; }
        const { frame: name, remaining, turning } = loopFrameAt(goal, performance.now() - sandBegan);
        // Over something huge the sand moves about once a second, and the glass is not seen turning.
        const slow = heavy(), next = slow && turning ? restFrame(goal) : name;
        if (ready.has(next) && frame !== next) show(next);
        timer = setTimeout(runSand, Math.max(slow ? 1000 : 16, remaining));
    }
    function apply(nextTarget, nextMode, plain = false) {
        const movedOn = nextTarget !== target;
        if (movedOn) {
            unmark();
            target = nextTarget;
            glints = 0;
        }
        mode = nextMode;
        bare = plain;
        if (!target) {
            dropCarriers();
            stop();
            calmDown();
            goal = 'native';
            frame = null;
            pressed = false;
            return;
        }
        if (mode === goal) {
            // The same form on something new, or back in time: carry on exactly where it was.
            calmDown();
            show(frame);
            if (!timer && !pressed) ANIMATED_STATES.has(goal) ? runSand() : restForGlint();
            return;
        }
        // Another form belongs here. Keep the present one for a breath: the mouse may only be passing.
        const patient = heavy() ? 0 : patience(goal, mode);
        if (!patient) { become(); return; }
        show(frame);
        if (waiting && wished === mode) return;
        calmDown();
        wished = mode;
        passing = movedOn && ['default', 'pointer', 'text', 'quill'].includes(mode) &&
            performance.now() - pressedAt < ANSWER_MS && performance.now() - travelledAt > RESTING_MS;
        waiting = setTimeout(become, passing ? PASSING_MS : patient);
    }
    function hide() {
        pointer = null;
        pointerHit = null;
        pressed = false;
        seen = scouted = null;
        apply(null, 'native');
        effects.replaceChildren();
    }
    function syncPreference() {
        const toggle = document.getElementById('quest-cursor-toggle');
        if (toggle) toggle.checked = enabled;
        root.classList.toggle('gcq-quest-cursor', allowed());
    }
    function refresh(hit = null) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        syncPreference();
        if (!allowed() || !pointer || pointer === 'touch' || document.hidden) { apply(null, 'native'); return; }
        const el = hit instanceof Element ? hit : document.elementFromPoint(pointer.x, pointer.y);
        if (!el || el.closest('.gcq-cursor-effects')) { apply(null, 'native'); return; }
        pointerHit = el;
        // Read the page's own cursor, not ours (which children inherit): lift our marker for this
        // synchronous read only, so nothing is ever painted without it.
        if (target?.contains(el)) unmark();
        const style = getComputedStyle(el);
        const cursor = style.cursor;
        const control = el.closest(INTERACTIVE);
        const field = el.closest(TEXT_INPUT);
        const disabled = Boolean(el.closest(':disabled, [aria-disabled="true"], [inert]'));
        const waiting = Boolean(el.closest(WAITING));
        const busy = waiting ? 'wait' : Boolean(el.closest(BUSY)) ||
            Boolean(disabled && control?.querySelector('.fa-spinner.fa-spin, .fa-circle-notch.fa-spin, .animate-spin, [role="progressbar"]'));
        const ownText = Array.from(el.childNodes).some(node => node.nodeType === 3 && node.textContent.trim());
        let next = resolveQuestCursor({ cursor, busy, disabled,
            interactive: Boolean(control),
            field: Boolean(field && !field.readOnly),
            text: Boolean(field) || (!control && ownText && selectable(style)),
            gift: control && GIFTS.find(([, places]) => control.matches(places))?.[0],
            native: Boolean(el.closest('[data-gcq-native-cursor], iframe')) });
        if (dragging) next = 'native';
        edges = edgesAt(pointer, innerWidth, innerHeight);
        // The work is done while the mouse waited there: the sand bursts into stars.
        const waited = seen && seen.x === pointer.x && seen.y === pointer.y && ANIMATED_STATES.has(goal) && !ANIMATED_STATES.has(next);
        if (waited && performance.now() - sandBegan > 500 && animate()) sparkle(pointer.x, pointer.y, 'is-sand');
        seen = pointer;
        apply(next === 'native' ? null : el, next, next === 'default' && cursor.includes('gcq-quest-cursor'));
    }
    function schedule() {
        if (!raf) raf = requestAnimationFrame(() => refresh());
    }
    // Something changed elsewhere on the page. Is another element under the pointer now? Asked once, on the
    // next frame: asked at every change, it makes the page measure itself in the middle of a tap.
    function look() {
        if (raf || looking) return;
        looking = requestAnimationFrame(() => {
            looking = 0;
            if (pointer && pointer !== 'touch' && document.elementFromPoint(pointer.x, pointer.y) !== pointerHit) refresh();
        });
    }
    /** Heard before the browser chooses the cursor for this move: whatever comes under the mouse, or
        near an edge of the window, already carries the present picture by then. */
    function foresee(event) {
        if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
        const at = { x: event.clientX, y: event.clientY };
        if (event.target === pointerHit && edgesAt(at, innerWidth, innerHeight) === edges) return;
        pointer = at;
        movedAt = performance.now();
        travel(at);
        refresh(event.target);
    }
    function move(event) {
        if (event.pointerType !== 'mouse') {
            hide();
            if (event.pointerType === 'touch') {
                pointer = 'touch';
                syncPreference();
            }
            return;
        }
        const before = scouted;
        pointer = { x: event.clientX, y: event.clientY };
        if (event.type === 'pointermove') {
            if (before) scout(before, pointer);
            scouted = pointer;
        }
        movedAt = performance.now();
        travel(pointer);
        // Movement itself never touches styles; only crossing into another element or an edge does.
        if (event.type === 'pointerover' || !pointerHit || edgesAt(pointer, innerWidth, innerHeight) !== edges) refresh(event.target);
    }
    function press(event) {
        move(event);
        pressedAt = performance.now();
        dropCarriers(part => target && part.contains(target));
        if (!allowed() || event.pointerType !== 'mouse' || event.button !== 0) return;
        refresh();
        lookBeneath();
        if (!target || !animate()) return;
        if (mode === 'blocked') { if (goal === mode && !turning()) play([...Object.keys(NUDGES), 'nudge1'].map(kind => `blocked!${kind}`), 62); return; }
        if (!PRESSED.includes(mode)) return;
        pressed = true;
        if (['pointer', 'star', 'coin'].includes(mode)) sparkle(event.clientX, event.clientY);
        // Halfway through a change the glass finishes it first, and gives way then if still pressed.
        if (!heavy() && goal === mode && !turning()) squeeze();
    }
    function squeeze() {
        play([`${goal}!soft`], 45, `${goal}!press`);
    }
    function release(event) {
        if (pressed) {
            pressed = false;
            if (target && frame?.includes('!')) play([`${goal}!soft`, `${goal}!spring`], 70);
        }
        if (event.type === 'pointerup') {
            pressedAt = performance.now();
            schedule();
        }
    }
    /** Light in water: one soft ring and a few motes of gold. The sand's burst falls instead. */
    function sparkle(x, y, kind = '') {
        const spark = document.createElement('span');
        spark.className = `gcq-cursor-spark ${kind}`;
        spark.style.transform = `translate(${x}px, ${y}px)`;
        spark.innerHTML = '<b></b><i></i><i></i><i></i><i></i>';
        // Rapid clicking keeps a bounded number of decorative elements.
        while (effects.children.length > 2) effects.firstElementChild.remove();
        effects.append(spark);
        setTimeout(() => spark.remove(), 620);
    }
    function preference(event) {
        if (event.target.id !== 'quest-cursor-toggle') return;
        enabled = event.target.checked;
        try { localStorage.setItem(STORAGE_KEY, String(enabled)); } catch { /* session preference still works */ }
        if (!enabled) effects.replaceChildren();
        schedule();
    }
    function environmentChanged() {
        prepare();
        if (!fine.matches || contrast.matches || document.hidden) hide();
        if (!animate()) {
            effects.replaceChildren();
            stop();
            show(null);
        }
        // Force a fresh evaluation so a resumed hourglass starts ticking again.
        const hit = pointerHit;
        pointerHit = null;
        if (pointer && pointer !== 'touch' && hit) refresh();
        else schedule();
    }
    const on = (node, name, callback, options = {}) => node.addEventListener(name, callback, { ...options, signal: abort.signal });
    on(document, 'pointerover', move, { passive: true });
    on(document, 'pointermove', move, { passive: true });
    on(document, 'pointerrawupdate', foresee, { capture: true, passive: true });
    on(document, 'pointerdown', press, { capture: true, passive: true });
    on(document, 'pointerup', release, { capture: true, passive: true });
    on(document, 'pointercancel', event => { release(event); hide(); }, { passive: true });
    on(document, 'scroll', schedule, { capture: true, passive: true });
    on(document, 'change', preference);
    on(root, 'pointerleave', hide);
    on(window, 'blur', hide);
    on(window, 'resize', () => {
        // Resize/zoom invalidates cached client coordinates; wait for the next real pointer event.
        hide();
        prepare();
    }, { passive: true });
    on(document, 'visibilitychange', environmentChanged);
    on(document, 'dragstart', () => { dragging = true; apply(null, 'native'); });
    on(document, 'dragend', () => { dragging = false; schedule(); });
    for (const query of [fine, contrast, motion]) on(query, 'change', environmentChanged);
    // Only observed UI changes trigger refreshes while the mouse is stationary.
    const observer = new MutationObserver(records => {
        if (!pointer || pointer === 'touch') { syncPreference(); return; }
        const changes = records.filter(record => !effects.contains(record.target) &&
            !(record.type === 'attributes' && record.oldValue === record.target.getAttribute(record.attributeName)));
        if (!changes.length) return;
        // A click redrew what was under the mouse: go on with what stands there now, before anything is shown.
        if (target && !target.isConnected) refresh();
        welcome(changes);
        const affected = target || pointerHit;
        if (changes.some(record => affected &&
            (record.target.contains(affected) || affected.contains(record.target)))) {
            schedule();
            return;
        }
        // Background animations must not recalculate the cursor. Recheck only
        // when an unrelated UI change actually puts another element under it.
        look();
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true,
        attributeFilter: ['class', 'style', 'disabled', 'readonly', 'aria-disabled', 'aria-busy', 'hidden', 'inert', 'data-cursor-busy'] });

    /** The page at rest shows the arrow, also on everything the app gives another cursor: that form comes
        with its change. It brings its cuts for the edges (the finest at the bottom, where the tabs are), and short blob
        addresses, because every button on the page reads them (scripts/postcss-quest-cursor.cjs). */
    function plainRule() {
        const made = [];
        const blob = data => {
            const bytes = Uint8Array.from(atob(data.split(',')[1]), char => char.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([bytes], { type: data.slice(5, data.indexOf(';')) }));
            const img = new Image();
            img.src = `${url}#gcq-quest-cursor`;
            made.push([url, img]);
            return url;
        };
        const item = ready.get('default'), [x, y, data] = item.picture;
        const every = (n, list) => list.filter((_, i) => i % n === n - 1 || i === list.length - 1);
        const cuts = [...cutsOf(item, 'b'), ...every(3, cutsOf(item, 'r')), ...every(2, cutsOf(item, 't')), ...every(2, cutsOf(item, 'l'))]
            .map(([hx, hy, url]) => [hx, hy, blob(url)]);
        const css = edgeCss([x, y, blob(`data:image/webp;base64,${data}`)], cuts, artSize, '', imageSet).trim();
        const around = KEYWORDS.map(keyword => `[data-gcq-around="${keyword}"] { cursor: var(--gcq-cursor-now, var(--gcq-cursor-rest,)) ${keyword} !important; }`);
        return { made, rule: `@media ${MEDIA} {\nhtml.gcq-quest-cursor { --gcq-cursor-rest: ${css}; cursor: var(--gcq-cursor-rest) default; }\n${around.join('\n')}\n}` };
    }
    function dropBlobs(old) {
        for (const [url] of old) URL.revokeObjectURL(url);
    }

    /** Puts one set of pictures in the page, all decoded first, so no system arrow can flash between. */
    async function install(part, size, mine) {
        const art = (await ART[size][part]()).default;
        const names = Object.keys(art), images = await Promise.all(names.map(name => decoded(art[name], size)));
        if (abort.signal.aborted || mine !== revision || !images.every(Boolean)) return false;
        imageSet = CSS.supports('cursor', cursorCss(art[part ? ALL_FRAMES.find(name => !FIRST_FRAMES.includes(name)) : 'default'], 64, 'default'));
        if (!part) { sheets[1].textContent = ''; ready = new Map(); edgeRules.clear(); edgeRule = ''; }
        sheets[part].textContent = cursorRules(art, size, imageSet);
        names.forEach((name, i) => ready.set(name, { picture: art[name], img: images[i] }));
        if (part) { schedule(); return true; }
        const { rule, made } = plainRule();
        await Promise.all(made.map(([, img]) => img.decode().catch(() => {})));
        if (abort.signal.aborted || mine !== revision) { dropBlobs(made); return false; }
        sheets[3].textContent = rule;
        dropBlobs(blobs);
        blobs = made;
        schedule();
        return true;
    }
    const pageReady = () => new Promise(resolve => {
        const idle = () => (window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 5000 }) : setTimeout(resolve, 1200));
        if (document.readyState === 'complete') idle();
        else window.addEventListener('load', idle, { once: true });
    });
    async function prepare() {
        const size = sizeFor(window.devicePixelRatio);
        if (size === artSize || !fine.matches) return; // a touch screen never fetches the pictures
        artSize = size;
        const mine = ++revision;
        try {
            // The everyday forms now; the in-betweens and rarer forms once the page has settled.
            if (await install(0, size, mine)) await pageReady().then(() => install(1, size, mine));
        } catch { /* offline or an old page: the system cursor simply stays */ }
    }
    prepare();
    teardown = () => {
        abort.abort();
        observer.disconnect();
        cancelAnimationFrame(raf);
        stop();
        clearTimeout(waiting);
        unmark();
        dropCarriers();
        effects.remove();
        sheets.forEach(sheet => sheet.remove());
        dropBlobs(blobs);
        root.classList.remove('gcq-quest-cursor');
        teardown = undefined;
    };
    if (import.meta.hot) import.meta.hot.dispose(teardown);
    return teardown;
}
