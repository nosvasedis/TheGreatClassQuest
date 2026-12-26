// features/teacherHero/maker.js: the window where a teacher makes a Quest Master. It knows nothing of Firebase:
// features/teacherHero/profile.js passes `save` and `remove`, so it also opens in living-heroes-preview.html.
import '../../styles/desk.css';
import '../../styles/quest_master.css';
import '../../styles/teacher_maker.css';
import { heroPicture } from '../heroArt/element.js';
import { createPreviews } from '../heroForge/forgePreviews.js';
import { GM_READY, normalizeTeacher, surpriseTeacher, teacherWords } from '../../functions/livingHero/teacher.mjs';
import { morphInto } from '../../utils/domMorph.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { chosen, makerHtml, PAGES, pageHtml, picturesFor, tabsHtml } from './makerView.mjs';

const ANSWER = { ready: 'wave', outfit: 'proud', cloth: 'proud', thing: 'nod', place: 'look', mood: '', hair: 'nod', beard: 'nod', moustache: 'nod', glasses: 'wink' };
const HELLO = ['wave', 'nod', 'wink', 'cheer'];
const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
let open = null;

/** @param {{ name:string, figure?:object|null, save:(figure:object, imageDataUrl:string)=>Promise<void>, remove?:()=>Promise<void>, failed?:(error:Error)=>void, closed?:()=>void }} o */
export function openTeacherMaker(o) {
    if (open) return; let steps = [normalizeTeacher(o.figure || GM_READY[0])]; let at = 0; let page = o.figure ? 'face' : 'ready'; let busy = false; let dirty = !o.figure; let hello = 0; let touched = false; const asked = document.activeElement; const now = () => steps[at];
    const root = document.createElement('div'); root.id = 'teacher-maker-modal'; root.className = 'tmk-veil dk-veil'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'tmk-title');
    root.innerHTML = makerHtml({ name: o.name, canRemove: Boolean(o.figure && o.remove) }); document.body.append(root); open = root;
    const $ = (s) => root.querySelector(s); const act = (n) => $(`[data-tmk-act="${n}"]`); const figure = $('living-hero'); const sheet = $('.tmk-page'); if (detectLowPowerTier()) figure.classList.add('lh--lite');
    const previews = createPreviews((slot, url) => { const img = sheet.querySelector(`[data-tmk-live="${CSS.escape(slot)}"]`); if (img) img.src = url; });
    function show(top = false) {
        const t = now(); figure.setAttribute('label', `Your figure: ${teacherWords(t)}`); figure.hero = t; morphInto($('.tmk-tabs'), tabsHtml(page)); morphInto(sheet, pageHtml(t, page, previews.urlOf)); sheet.setAttribute('aria-labelledby', `tmk-tab-${page}`); act('undo').disabled = at === 0; act('redo').disabled = at === steps.length - 1;
        if (top) sheet.scrollTop = 0;
        // After a colour or style change refresh the visible cards before offscreen haircuts.
        const bounds = sheet.getBoundingClientRect();
        const visible = new Set([...sheet.querySelectorAll('[data-tmk-live]')].filter((img) => {
            const rect = img.getBoundingClientRect();
            return rect.bottom > bounds.top && rect.top < bounds.bottom;
        }).map((img) => img.dataset.tmkLive));
        void previews.want(picturesFor(t, page).sort((a, b) => Number(visible.has(b.slot)) - Number(visible.has(a.slot))));
    }
    function put(next, answer) {
        if (JSON.stringify(next.look) === JSON.stringify(now().look)) return; steps = [...steps.slice(Math.max(0, at - 58), at + 1), next]; at = steps.length - 1; dirty = touched = true; show(); if (answer) figure.ready?.then(() => figure.play(answer));
    }
    async function close(ask = true) {
        if (busy) return;
        if (ask && dirty && touched) { const { askConfirm } = await import('../../ui/modals/base.js'); if (!await askConfirm({ title: 'Leave without saving?', message: 'Your figure is not saved yet.', confirmText: 'Leave', cancelText: 'Keep making' })) return; }
        removeEventListener('keydown', keys, true); previews.end(); open = null; root.classList.add('is-leaving'); setTimeout(() => root.remove(), 200); asked?.focus?.({ preventScroll: true }); o.closed?.();
    }
    async function work(button, words, job) {
        if (busy) return; busy = true; const text = button.querySelector('span') || button; const was = text.textContent; text.textContent = words; button.setAttribute('aria-busy', 'true');
        try { await job(); busy = false; dirty = false; close(false); } catch (error) { busy = false; text.textContent = was; button.removeAttribute('aria-busy'); o.failed?.(error); }
    }
    async function take() { const { askConfirm } = await import('../../ui/modals/base.js'); if (await askConfirm({ title: 'Remove your figure?', message: 'Your initials will show again.', confirmText: 'Remove', cancelText: 'Keep it' })) await work(act('remove'), 'Removing…', o.remove); }
    function press(e) {
        const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
        if (d.tmkPage) { page = d.tmkPage; show(true); } else if (d.tmkKey) put(chosen(now(), d.tmkKey, JSON.parse(d.tmkValue)), ANSWER[d.tmkKey]);
        else if (d.tmkAct === 'undo') { at -= 1; dirty = touched = true; show(); } else if (d.tmkAct === 'redo') { at += 1; show(); } else if (d.tmkAct === 'surprise') put(surpriseTeacher(now()), 'wave');
        else if (d.tmkAct === 'greet') figure.play(HELLO[hello++ % HELLO.length]); else if (d.tmkAct === 'close') close(); else if (d.tmkAct === 'remove') take();
        else if (d.tmkAct === 'save') work(b, 'Saving…', async () => { const t = now(); await o.save(t, await asBase64(await heroPicture(t, 384, { frame: 'head' }))); figure.play('cheer'); });
    }
    function keys(e) {
        if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); act(e.shiftKey ? 'redo' : 'undo').click(); return; }
        const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (way && e.target.closest?.('.tmk-tab')) { e.preventDefault(); page = PAGES[(PAGES.findIndex((p) => p.id === page) + way + PAGES.length) % PAGES.length].id; show(true); $(`#tmk-tab-${page}`).focus(); return; }
        if (e.key === 'Tab') { const all = [...root.querySelectorAll('button:not(:disabled)')].filter((x) => x.tabIndex >= 0 && x.offsetParent); const edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } }
    }
    root.addEventListener('click', press); addEventListener('keydown', keys, true); show(true); figure.addEventListener('hero-shown', () => figure.play('wave'), { once: true }); act('save').focus({ preventScroll: true, focusVisible: false });
}
