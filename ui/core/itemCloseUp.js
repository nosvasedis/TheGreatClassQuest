// ui/core/itemCloseUp.js — the close-up of one thing in a hero's Satchel.
// Opened from a tile on the Hero Stage or in the Satchel modal. The thing flies from its tile onto
// a stage painted by its own picture; a sheet of paper beside it says what it is, whose it is,
// where it came from, the charm set it counts toward and, for relics, whether it can be used now.
// Arrows, ← → and swiping flip through the rest of the Satchel. Use hands this same window over to
// the Use moment (itemUseRite.js).
// Markup: itemWindowView.mjs. Styles: item_window.css + item_closeup.css (lazy, with this module).
import '../../styles/item_window.css';
import '../../styles/item_closeup.css';
import * as state from '../../state.js';
import { getMonthKey } from '../../utils.js';
import { legendaryArtUrl } from '../../features/legendaryArt.mjs';
import { LEGENDARY_ARTIFACTS } from '../../features/legendaryCatalog.mjs';
import { currentArtifactFor, isItemUsable, handleUseItem, pathfinderUsedThisMonth } from '../../features/powerUps.js';
import { buildTrophySatchel } from '../../features/trophyRoomCore.mjs';
import { closeButton, closeUpWordsHtml, firstName, pagerHtml, relicMoment, riteLook, sceneHtml, splitKeptPromise } from './itemWindowView.mjs';
import { flyOntoStage, pictureReady, standInForLostPicture } from './itemWindowMotion.js';
import { findSelection, itemSelection } from './itemCloseUpSelection.mjs';
import { handWindowOver } from './itemUseRite.js';

/** The picture that must be ready before a thing is shown: a relic's own, or the item's. */
const pictureOf = (item) => legendaryArtUrl(currentArtifactFor(item)?.id || item?.id) || item?.image || '';

const SOURCE_SIGNS = {
    'Oath kept': 'flame',
    'Star Path': 'star',
    'Quiz prize': 'medal',
    Legendary: 'crown',
    'Mystic Market': 'stall',
};

/** What the class and the hero have going on, for the words about when a relic can be used. */
function momentFor(artId, count, student, score) {
    const now = new Date();
    const classId = student?.classId;
    const classData = classId ? (state.get('allTeachersClasses') || []).find((c) => c.id === classId) : null;
    const timers = (state.get('allQuestBounties') || []).filter((b) => b.classId === classId && b.type === 'timer' && b.status === 'active').length;
    const monthKey = getMonthKey(now);
    return relicMoment(artId, {
        score: score || {}, guildId: student?.guildId || '', timers, monthKey, count,
        mapUsed: pathfinderUsedThisMonth(classData, monthKey), name: student ? firstName(student.name) : '',
    });
}

/**
 * Everything the close-up shows for one inventory slot. Returns null when the slot is empty.
 */
export function describeSatchelItem(inventory, index, { satchel, student = null, score = null } = {}) {
    const raw = Array.isArray(inventory) ? inventory[index] : null;
    if (!raw || !raw.name) return null;
    const current = currentArtifactFor(raw);
    const relic = satchel?.relics.find((r) => r.indices.includes(index)) || null;
    const treasure = satchel?.treasures.find((t) => t.index === index) || null;
    const base = {
        index,
        id: raw.id || '',
        name: current?.name || raw.name,
        description: current?.description || raw.description || raw.desc || '',
        image: raw.image || '',
        artId: current ? current.id : '',
        tags: [],
        owner: student ? firstName(student.name) : '',
    };
    if (relic) {
        const def = LEGENDARY_ARTIFACTS.find((a) => a.id === relic.artId);
        const look = riteLook({ kind: 'relic', itemId: relic.artId });
        const status = student
            ? momentFor(relic.artId, relic.count, student, score)
            : { tone: 'ready', title: 'A relic to use', text: 'It works once.' };
        return {
            ...base, kind: 'relic', look, kicker: look.kicker, ownerWord: 'relic',
            // The kicker names the family and the status counts the uses, so tags only add the form.
            tags: def?.form ? [{ icon: 'star', text: `${def.form} form` }] : [],
            status,
            action: student && status.tone !== 'wait' ? { label: 'Use it', quiet: status.tone === 'spare' } : null,
        };
    }
    const t = treasure || {};
    const sourceTag = t.sourceLabel ? { icon: SOURCE_SIGNS[t.sourceLabel] || 'gift', text: t.sourceLabel } : null;
    const dateTag = t.acquiredLabel ? { icon: 'calendar', text: `${t.kind === 'keepsake' ? 'Kept' : 'Found'} ${t.acquiredLabel}` } : null;
    const tags = [sourceTag, dateTag].filter(Boolean);
    if (t.kind === 'keepsake') {
        return {
            ...base, kind: 'keepsake', look: riteLook({ kind: 'keepsake' }), kicker: `Keepsake · ${t.sourceLabel || 'kept for good'}`, ownerWord: 'keepsake', tags,
            kept: splitKeptPromise(base.description),
            status: { tone: 'kept', title: 'Kept for good', text: 'A memory of the quest, not a power.' },
            action: null,
        };
    }
    if (t.tier) {
        const look = riteLook({ kind: 'treasure', tier: t.tier });
        return {
            ...base, kind: 'treasure', tier: t.tier, look, kicker: look.kicker, ownerWord: 'treasure', tags,
            set: satchel?.charmSets?.tiers?.[t.tier] || null, status: null, action: null,
        };
    }
    if (base.artId === 'leg_mirror') {
        const look = riteLook({ kind: 'relic', itemId: base.artId });
        return {
            ...base, kind: 'treasure', look, kicker: look.kicker, ownerWord: 'relic', tags,
            status: { tone: 'ready', title: 'Used at home', text: 'Open the Family Portal together and try on a new hero.' }, action: null,
        };
    }
    return {
        ...base, kind: 'treasure', look: { tone: '#fbbf24', deep: '#5b3d0e' }, kicker: `Treasure · ${t.sourceLabel || 'kept for good'}`, ownerWord: 'treasure', tags,
        status: null, action: null,
    };
}

let active = null;

/** Stop listening. The window itself is removed by whoever asked for this. */
function letGo() {
    const was = active;
    active = null;
    was?.unsubscribe?.();
    if (was) document.removeEventListener('keydown', was.onKey, true);
    return was;
}

function closeCloseUp({ instant = false } = {}) {
    const was = letGo();
    if (!was) return;
    const { overlay, previousFocus } = was;
    overlay.classList.remove('is-open', 'is-settled');
    overlay.classList.add('is-leaving');
    if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) overlay.remove();
    else setTimeout(() => overlay.remove(), 260);
    if (!instant) {
        try { previousFocus?.focus?.({ preventScroll: true }); } catch (_) { /* ignore */ }
    }
}

/** Satchel order for flipping: relic stacks, then treasures newest first (same as the Hero Stage). */
function flipOrder(satchel) {
    return [...satchel.relics.map((r) => r.indices[0]), ...satchel.treasures.map((t) => t.index)];
}

/**
 * Open the close-up.
 * @param {{ item: object, studentId?: string, index?: number, from?: Element, onUsed?: () => void,
 *   useItem?: (studentId: string, index: number) => Promise<any> }} opts  `useItem` is for previews only.
 */
export function openItemCloseUp({ item, studentId = '', index = -1, from = null, onUsed = null, useItem = handleUseItem } = {}) {
    if (active) closeCloseUp({ instant: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const student = studentId ? (state.get('allStudents') || []).find((s) => s.id === studentId) || null : null;
    const readScore = () => (studentId ? (state.get('allStudentScores') || []).find((s) => s.id === studentId) : null);

    // Without a student (or an index) the card still shows the item, just without flipping or using.
    const fallbackInventory = [item];
    const snapshot = (list = readScore()?.inventory || (studentId ? [] : fallbackInventory)) => {
        const bag = buildTrophySatchel(list, { isUsable: isItemUsable, present: currentArtifactFor });
        return { inventory: list, satchel: bag, order: flipOrder(bag) };
    };

    let { inventory, satchel, order } = snapshot();
    let at = index >= 0 && inventory[index] === item ? index : inventory.indexOf(item);
    if (at < 0 && item) {
        const original = snapshot(fallbackInventory);
        at = findSelection(itemSelection(original.inventory, original.satchel, 0), inventory, satchel);
    }
    let detached = false;
    if (at < 0) {
        detached = Boolean(studentId);
        ({ inventory, satchel, order } = snapshot(fallbackInventory));
        at = 0;
    }
    // A stacked relic flips as one entry: point at its first copy.
    const relicOf = (i) => satchel.relics.find((r) => r.indices.includes(i));
    if (relicOf(at)) at = relicOf(at).indices[0];

    const overlay = document.createElement('div');
    overlay.className = 'itw-overlay icu-overlay';
    overlay.innerHTML = `
        <span class="itw-veil" data-icu="close"></span>
        <div class="itw-card" role="dialog" aria-modal="true" aria-labelledby="icu-title">
            <div class="itw-stage" data-itw-stage></div>
            <div class="itw-pager" data-icu-pager></div>
            <div class="itw-paper" data-itw-paper><div class="itw-page" data-icu-page></div>${closeButton('data-icu="close"')}</div>
        </div>`;
    const card = overlay.querySelector('.itw-card');
    const stage = overlay.querySelector('[data-itw-stage]');
    const paper = overlay.querySelector('[data-itw-paper]');
    const page = overlay.querySelector('[data-icu-page]');
    const pager = overlay.querySelector('[data-icu-pager]');
    let busy = false;
    let shown = {};

    const describe = (i) => describeSatchelItem(inventory, i, { satchel, student: detached ? null : student, score: readScore() });

    function paint(direction = '') {
        const info = describe(at);
        if (!info) { closeCloseUp(); return; }
        const scene = sceneHtml(info, info.look);
        const words = closeUpWordsHtml(info, student);
        // Only what changed is drawn again: a star given meanwhile must not make the window blink.
        const key = `${info.id}|${info.artId}|${info.image}|${info.tier || ''}`;
        if (key !== shown.key) {
            const old = [...stage.children];
            stage.insertAdjacentHTML('beforeend', scene);
            const fresh = stage.lastElementChild;
            standInForLostPicture(fresh, info, info.look);
            if (direction && !reduced) {
                fresh.dataset.way = direction;
                fresh.classList.add('is-coming');
                setTimeout(() => old.forEach((el) => el.remove()), 420);
            } else old.forEach((el) => el.remove());
        }
        if (words !== shown.words) {
            const hadFocus = page.contains(document.activeElement);
            overlay.style.setProperty('--deep', info.look.deep);
            page.innerHTML = words;
            if (hadFocus) focusMain();
            if (direction) {
                paper.style.setProperty('--wait', '0s');
                paper.classList.remove('is-fresh');
                void paper.offsetWidth;
                paper.classList.add('is-fresh');
            }
        }
        const pos = Math.max(0, order.indexOf(at));
        const pages = `${pos}/${order.length}`;
        if (pages !== shown.pages) {
            const way = pager.contains(document.activeElement) ? document.activeElement.dataset.icu : '';
            pager.innerHTML = pagerHtml(pos, order.length);
            if (way) pager.querySelector(`[data-icu="${way}"]`)?.focus({ preventScroll: true, focusVisible: false });
        }
        shown = { key, words, pages };
        warmNeighbours(pos);
    }

    /** The pictures on either side are ready before anyone flips to them. */
    function warmNeighbours(pos) {
        if (order.length < 2) return;
        [1, -1].forEach((step) => {
            const image = pictureOf(inventory[order[(pos + step + order.length) % order.length]]);
            if (image) pictureReady(image);
        });
    }

    async function flip(step) {
        if (busy || order.length < 2) return;
        const pos = order.indexOf(at);
        const next = order[(pos + step + order.length) % order.length];
        const selected = itemSelection(inventory, satchel, next);
        busy = true;
        await pictureReady(pictureOf(inventory[next]), 250);
        busy = false;
        if (active !== me) return;
        const current = findSelection(selected, inventory, satchel);
        if (!order.includes(current)) return;
        at = current;
        paint(step > 0 ? 'next' : 'prev');
    }

    function focusMain() {
        (page.querySelector('[data-icu="use"]') || page.querySelector('[data-icu="close"]'))?.focus({ preventScroll: true, focusVisible: false });
    }

    async function use() {
        if (busy || !studentId || detached) return;
        const fresh = snapshot();
        const usedIndex = findSelection(itemSelection(inventory, satchel, at), fresh.inventory, fresh.satchel);
        if (usedIndex < 0) { closeCloseUp(); return; }
        busy = true;
        letGo();
        // The window stays where it is; the Use moment asks, wakes the magic and reveals in it.
        handWindowOver({ overlay, previousFocus: me.previousFocus });
        try {
            await useItem(studentId, usedIndex);
        } finally {
            if (overlay.isConnected) overlay.remove();
            onUsed?.();
        }
    }

    const me = {
        overlay,
        previousFocus: document.activeElement,
        onKey: (e) => {
            if (document.querySelector('.iur-overlay')) return;
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCloseUp(); return; }
            if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); return; }
            if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); return; }
            if (e.key === 'Tab') {
                const focusables = [...card.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        },
    };
    active = me;
    document.addEventListener('keydown', me.onKey, true);

    overlay.addEventListener('click', (e) => {
        // Keep the tap from reaching the app's avatar handler (it would close the Hero Stage).
        e.stopPropagation();
        if (active !== me) return;
        const action = e.target.closest('[data-icu]')?.dataset.icu;
        if (action === 'close' || e.target === overlay) closeCloseUp();
        else if (action === 'prev') flip(-1);
        else if (action === 'next') flip(1);
        else if (action === 'use') use();
    });

    // Swipe left/right on phones flips through the Satchel.
    let touch = null;
    card.addEventListener('touchstart', (e) => { const t = e.touches[0]; touch = t ? [t.clientX, t.clientY] : null; }, { passive: true });
    card.addEventListener('touchend', (e) => {
        const t = e.changedTouches[0];
        if (!touch || !t) return;
        const dx = t.clientX - touch[0];
        const dy = t.clientY - touch[1];
        touch = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) flip(dx < 0 ? 1 : -1);
    }, { passive: true });

    // The item leans a little toward the pointer, like turning it in your hand.
    if (!reduced && document.documentElement.dataset.wxLite !== '1') {
        let box = null;
        const lean = (x, y) => { stage.style.setProperty('--tx', x.toFixed(2)); stage.style.setProperty('--ty', y.toFixed(2)); };
        card.addEventListener('pointerenter', () => { box = null; });
        card.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse' || !overlay.classList.contains('is-settled')) return;
            box ||= card.getBoundingClientRect();
            lean((e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1);
        });
        card.addEventListener('pointerleave', () => lean(0, 0));
    }

    // Keep the card honest if the Satchel changes underneath it (a use elsewhere, a purchase).
    me.unsubscribe = studentId && typeof state.subscribe === 'function'
        ? state.subscribe(['allStudentScores'], () => {
            if (active !== me) return;
            const fresh = snapshot();
            const kept = itemSelection(inventory, satchel, at);
            ({ inventory, satchel, order } = fresh);
            const nextAt = findSelection(kept, inventory, satchel);
            if (nextAt < 0) { closeCloseUp(); return; }
            detached = false; at = relicOf(nextAt)?.indices[0] ?? nextAt;
            paint();
        })
        : null;

    paint();
    if (active !== me) return { close: closeCloseUp };
    (document.fullscreenElement || document.body).appendChild(overlay);
    pictureReady(pictureOf(inventory[at]), 300).then(() => {
        if (active !== me) return;
        paper.style.setProperty('--wait', '0.46s');
        paper.classList.add('is-fresh');
        flyOntoStage({ overlay, stage, from, reduced }).then(() => { if (active === me) focusMain(); });
    });
    return { close: closeCloseUp };
}
