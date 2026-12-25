// The Quest cursor is always a real system cursor: it moves with no delay and never blurs. Its life
// comes from swapping ready pictures on the hovered element: one form melts into the next, the glass
// gives way to a press, sand runs in the hourglass. What to show is decided in questCursorCore.mjs;
// the pictures in questCursorArt/ are painted by tools/cursor-art/bake.mjs.
import { ALL_FRAMES, ANIMATED_STATES, CARRIED, FIRST_FRAMES, FORMS, GLINTS, NUDGES, PRESS, PRESSED, STEP_MS,
    cursorCss, cursorPath, loopFrameAt, resolveQuestCursor, restFrame, sizeFor } from './questCursorCore.mjs';

const STORAGE_KEY = 'gcq-quest-cursor-enabled';
const PICKED = ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file', 'date', 'time', 'month', 'week', 'datetime-local'];
const INTERACTIVE = `button, a[href], select, summary, label[for], ${PICKED.map(type => `input[type="${type}"]`).join(', ')}, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], .cursor-pointer`;
const TEXT_INPUT = `textarea, input${[...PICKED, 'hidden'].map(type => `:not([type="${type}"])`).join('')}, [contenteditable=""], [contenteditable="true"], [role="textbox"]`;
const WAITING = '#loading-screen:not(.hidden), [data-cursor-busy="wait"]';
const BUSY = '[aria-busy="true"], [data-cursor-busy="true"]';
// Two beloved places where the hand offers what the button is about.
const GIFTS = [['star', '.aw-stars button'], ['coin', '.shop-buy-btn']];
const MEDIA = '(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)';
// Changing form again this soon means the mouse is crossing many things: go straight to the new form.
const CALM_MS = 170;
// The cursor is inherited, so a new picture on a huge container restyles all it holds: no show there.
const HEAVY = 900;
// Leaving and re-entering a busy place quickly keeps the hourglass where it was.
const HOURGLASS_MEMORY = 1500;
const GLINT = { rest: 7000, again: 15000, step: 60, times: 3 };
const ART = {
    32: [() => import('./questCursorArt/first32.js'), () => import('./questCursorArt/more32.js')],
    40: [() => import('./questCursorArt/first40.js'), () => import('./questCursorArt/more40.js')],
    48: [() => import('./questCursorArt/first48.js'), () => import('./questCursorArt/more48.js')],
    64: [() => import('./questCursorArt/first64.js'), () => import('./questCursorArt/more64.js')],
};
let teardown;

// text_selection.css marks selectable regions with --gcq-select because Firefox reports a
// child of an unselectable parent as user-select: auto even though it can't be selected.
function selectable(style) {
    return style.userSelect !== 'none' && style.webkitUserSelect !== 'none' &&
        style.getPropertyValue('--gcq-select').trim() !== 'none';
}

// A picture's CSS keyword: the form it is, or the one it is becoming.
const keywordOf = name => FORMS[name.replace(/^.+>/, '').replace(/[.+!*]\d*[a-z]*\d*$/, '')][2];
function cursorRules(art, size, imageSet) {
    const rules = [];
    for (const [name, picture] of Object.entries(art)) {
        const css = cursorCss(picture, size, keywordOf(name), imageSet);
        if (name === 'default') rules.push(`html.gcq-quest-cursor { cursor: ${css}; }`);
        // Until its own picture has arrived, a form that carries something is the plain arrow or hand.
        for (const state of Object.keys(FORMS)) if (restFrame(state) === name || CARRIED[state] === name) rules.push(`[data-gcq-cursor="${state}"] { cursor: ${css} !important; }`);
        rules.push(`[data-gcq-cursor][data-gcq-frame="${name}"] { cursor: ${css} !important; }`);
    }
    return `@media ${MEDIA} {\n${rules.join('\n')}\n}`;
}
const decoded = (picture, size) => new Promise(resolve => {
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().then(() => resolve(true), () => resolve(true)) : resolve(true));
    img.onerror = () => resolve(false);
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

    const sheets = ['gcq-quest-cursor-frames', 'gcq-quest-cursor-more'].map(id => Object.assign(document.createElement('style'), { id }));
    document.head.append(...sheets);
    const effects = document.createElement('div');
    effects.className = 'gcq-cursor-effects';
    effects.setAttribute('aria-hidden', 'true');
    document.body.append(effects);

    let target = null;
    let mode = 'native';
    let frame = null;
    let pointer = null;
    let pointerHit = null;
    let looking = 0;
    let raf = 0;
    let ready = new Set(); // the pictures that are decoded and in the page
    let artSize = 0;
    let revision = 0;
    let dragging = false;
    let pressed = false;
    let bare = false; // the plain arrow the page already has: nothing to mark
    let timer = 0; // the one clock: a change of form, the sand or the glint
    let changedAt = -Infinity;
    let movedAt = 0;
    let glints = 0;
    let sandBegan = 0;
    let sandLeft = -Infinity;
    let seen = null;
    const allowed = () => ready.has('default') && enabled && fine.matches && !contrast.matches && pointer !== 'touch';
    const animate = () => !motion.matches && !document.hidden;
    const lite = () => root.dataset.wxLite === '1';
    const heavy = () => target.getElementsByTagName('*').length > HEAVY;

    function show(next) {
        frame = next;
        if (!target) return;
        if (bare && next === null) { unmark(); return; }
        if (target.getAttribute('data-gcq-cursor') !== mode) target.setAttribute('data-gcq-cursor', mode);
        if (next === null) target.removeAttribute('data-gcq-frame');
        else target.setAttribute('data-gcq-frame', next);
    }
    function unmark() {
        target?.removeAttribute('data-gcq-cursor');
        target?.removeAttribute('data-gcq-frame');
    }
    function stop() {
        clearTimeout(timer);
        timer = 0;
    }
    /** Shows pictures one after another, then the resting form. */
    function play(frames, step = STEP_MS) {
        stop();
        const queue = animate() ? frames.filter(name => ready.has(name)) : [];
        const next = () => {
            timer = 0;
            if (!queue.length) { show(null); restForGlint(); return; }
            show(queue.shift());
            timer = setTimeout(next, step);
        };
        next();
    }
    function restForGlint(wait = GLINT.rest) {
        if (timer || !GLINTS[mode] || !animate() || lite() || glints >= GLINT.times) return;
        timer = setTimeout(() => {
            timer = 0;
            const still = performance.now() - movedAt;
            if (still < GLINT.rest) { restForGlint(GLINT.rest - still); return; }
            if (!target || pressed || heavy()) return;
            glints++;
            play(GLINTS[mode].map((_, i) => `${mode}*${i}`), GLINT.step);
        }, glints ? Math.max(wait, GLINT.again) : wait);
    }
    function runSand() {
        stop();
        if (!animate()) { show(null); return; }
        const { frame: name, remaining, turning } = loopFrameAt(mode, performance.now() - sandBegan);
        // Over something huge the sand moves about once a second, and the glass is not seen turning.
        const slow = heavy(), next = slow && turning ? restFrame(mode) : name;
        if (ready.has(next) && frame !== next) show(next);
        timer = setTimeout(runSand, Math.max(slow ? 1000 : 16, remaining));
    }
    function apply(nextTarget, nextMode, plain = false) {
        const from = mode, now = performance.now(), sameSpot = nextTarget === target;
        if (!sameSpot) {
            unmark();
            target = nextTarget;
            glints = 0;
        }
        mode = nextMode;
        bare = plain;
        if (mode !== from && ANIMATED_STATES.has(from)) sandLeft = now;
        if (!target) {
            stop();
            frame = null;
            pressed = false;
            return;
        }
        if (mode === from) {
            // The same form on something new: carry on exactly where it was.
            show(frame);
            if (!timer) ANIMATED_STATES.has(mode) ? runSand() : restForGlint();
            return;
        }
        pressed = false;
        const hurried = now - changedAt < CALM_MS;
        changedAt = now;
        const between = hurried || !animate() || heavy() ? [] : cursorPath(from, mode, lite());
        if (!ANIMATED_STATES.has(mode)) { play(between); return; }
        if (now - sandLeft > HOURGLASS_MEMORY) sandBegan = now + between.length * STEP_MS;
        stop();
        const queue = between.filter(name => ready.has(name));
        const next = () => {
            if (!queue.length) { frame = null; show(null); runSand(); return; }
            show(queue.shift());
            timer = setTimeout(next, STEP_MS);
        };
        next();
    }
    function hide() {
        pointer = null;
        pointerHit = null;
        pressed = false;
        seen = null;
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
        // The work is done while the mouse waited there: the sand bursts into stars.
        const waited = seen && seen.x === pointer.x && seen.y === pointer.y && ANIMATED_STATES.has(mode) && !ANIMATED_STATES.has(next);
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
    function move(event) {
        if (event.pointerType !== 'mouse') {
            hide();
            if (event.pointerType === 'touch') {
                pointer = 'touch';
                syncPreference();
            }
            return;
        }
        pointer = { x: event.clientX, y: event.clientY };
        movedAt = performance.now();
        // Movement itself never touches styles; only crossing into another element does.
        if (event.type === 'pointerover' || !pointerHit) refresh(event.target);
    }
    function press(event) {
        move(event);
        if (!allowed() || event.pointerType !== 'mouse' || event.button !== 0) return;
        refresh();
        if (!target || !animate()) return;
        if (mode === 'blocked') { play([...Object.keys(NUDGES), 'nudge1'].map(kind => `blocked!${kind}`), 62); return; }
        if (!PRESSED.includes(mode)) return;
        pressed = true;
        if (['pointer', 'star', 'coin'].includes(mode)) sparkle(event.clientX, event.clientY);
        if (heavy()) return;
        stop();
        if (ready.has(`${mode}!press`)) show(`${mode}!press`);
    }
    function release(event) {
        if (pressed) {
            pressed = false;
            if (target && frame) play([`${mode}!${Object.keys(PRESS)[1]}`], 80);
        }
        if (event.type === 'pointerup') schedule();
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

    /** Puts one set of pictures in the page, all decoded first, so no system arrow can flash between. */
    async function install(part, size, mine) {
        const art = (await ART[size][part]()).default;
        const good = await Promise.all(Object.values(art).map(picture => decoded(picture, size)));
        if (abort.signal.aborted || mine !== revision || !good.every(Boolean)) return false;
        const imageSet = CSS.supports('cursor', cursorCss(art[part ? ALL_FRAMES.find(name => !FIRST_FRAMES.includes(name)) : 'default'], 64, 'default'));
        if (!part) { sheets[1].textContent = ''; ready = new Set(); }
        sheets[part].textContent = cursorRules(art, size, imageSet);
        for (const name of Object.keys(art)) ready.add(name);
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
        unmark();
        effects.remove();
        sheets.forEach(sheet => sheet.remove());
        root.classList.remove('gcq-quest-cursor');
        teardown = undefined;
    };
    if (import.meta.hot) import.meta.hot.dispose(teardown);
    return teardown;
}
