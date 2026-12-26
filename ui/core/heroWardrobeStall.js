// ui/core/heroWardrobeStall.js: the Living Heroes stall of the Mystic Market (Elite). A child at the till sees
// their own hero in the mirror, taps things to try them on, buys them, and wears them. Loaded with the Market by
// shop.js, only on the plan that has Living Heroes. Markup: heroWardrobeView.mjs. Buying: db/actions/heroWardrobe.js.
import '../../styles/hero_wardrobe.css';
import * as state from '../../state.js';
import '../../features/heroArt/element.js';
import { heroBook, heroFile } from '../../features/heroArt/files.js';
import { heroFromPreset } from '../../features/heroArt/recipe.mjs';
import { choose } from '../../features/heroForge/forgeCore.mjs';
import { heroNow } from '../../features/heroForge/heroClothes.js';
import { COLLECTIONS, quoteFor, wardrobeOf, wareById, waresOf } from '../../functions/livingHero/boutique.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { showToast } from '../effects.js';
import { marketIcon } from '../../features/marketIcons.mjs';
import { MODELS, setButton, wardrobeAisle } from './heroWardrobeView.mjs';

let sheets = {}; let shopper = ''; let tried = new Map(); let till = { gold: null, off: (n) => n, voucher: 0 }; let busy = false;
const stall = () => document.querySelector('#shop-items-container .hwb');
const studentAt = (id) => (state.get('allStudents') || []).find((s) => s.id === id) || null;

/** The addresses of the small pictures, read once. */
export const readyWardrobe = async () => { if (!sheets.hat) { const book = await (await fetch(heroBook())).json(); sheets = Object.fromEntries(Object.entries(book.thumbs).map(([slot, names]) => [slot, { url: heroFile(`thumbs-${slot}`), names }])); } return sheets; };
export const wardrobeHtml = (o) => wardrobeAisle({ ...o, sheets });

const put = (hero, w) => choose(hero, w.slot, w.value, { keep: true });
/** Who is in the mirror now: { hero, own }. Nobody at the till, or a child without a hero: a model shows the first set. */
function inMirror() {
    const own = shopper ? heroNow(shopper) : null; const first = stall()?.querySelector('[data-hwb-rack]')?.dataset.hwbRack; const things = [...tried.values()].map(wareById).filter(Boolean);
    if (own) return { own, hero: things.reduce(put, own) }; if (!first) return { own: null, hero: null };
    let model = { ...heroFromPreset(MODELS[first]), scene: COLLECTIONS[things[0]?.collection || first].scene, aura: 'none' }; if (!things.length || things.some((w) => w.slot === 'hat')) model = { ...model, hat: undefined };
    return { own: null, hero: (things.length ? things : waresOf(first)).reduce(put, model) };
}
function paintRoom({ act = '' } = {}) {
    const box = stall(); if (!box) return; const { own, hero } = inMirror(); const glass = box.querySelector('.hwb-mirror__glass'); let el = glass.querySelector('living-hero');
    if (hero && !el) { el = document.createElement('living-hero'); el.setAttribute('scene', ''); glass.append(el); } const key = JSON.stringify(hero); if (el && hero && el.dataset.now !== key) { el.dataset.now = key; el.hero = hero; } if (act && el) el.play(act);
    const student = studentAt(shopper); const first = String(student?.name || '').trim().split(/\s+/)[0]; const things = [...tried.values()]; const mine = wardrobeOf(student); const paid = things.length > 0 && things.every((id) => mine.includes(id));
    const line = !student ? 'Pick a shopper, and their hero steps in front of the mirror.' : !own ? `${first} has no Living Hero yet.` : !things.length ? `This is ${first}'s hero. Tap anything to try it on.` : paid ? 'It is yours. Wear it!' : things.length === 1 ? `${wareById(things[0]).name}: how does it look?` : 'How does it all look together?';
    const words = box.querySelector('.hwb-room__line'); if (words.textContent !== line) words.textContent = line;
    const make = student && !own ? `<button type="button" class="gcq-btn gcq-btn--gold" data-hwb-make>Make a Living Hero</button>` : ''; const wear = own && paid ? `<button type="button" class="gcq-btn gcq-btn--gold" data-hwb-wear${busy ? ' disabled' : ''}>${busy ? 'Getting dressed…' : 'Wear it now'}</button>` : ''; const off = things.length ? '<button type="button" class="hwb-pill" data-hwb-off>Take it all off</button>' : '';
    const html = make + wear + off; const doing = box.querySelector('.hwb-room__do'); if (doing.dataset.now !== html) { doing.dataset.now = html; doing.innerHTML = html; }
    box.querySelectorAll('[data-hwb-try]').forEach((b) => { const on = things.includes(b.dataset.hwbTry); b.setAttribute('aria-pressed', on); b.querySelector('.hwb-try__word > span').textContent = on ? 'On' : 'Try on'; });
    box.querySelectorAll('[data-hwb-all]').forEach((b) => b.setAttribute('aria-pressed', waresOf(b.dataset.hwbAll).every((w) => things.includes(w.id))));
    box.querySelectorAll('[data-hwb-set]').forEach((b) => { const q = quoteFor(`set:${b.dataset.hwbSet}`, mine, till); const s = setButton(q, student ? till.gold : null); if (b.dataset.now !== s.html) { b.dataset.now = s.html; b.innerHTML = s.html; } b.disabled = s.off; b.dataset.state = s.state; });
}

/** shop.js calls this whenever the shopper or their purse changes. */
export function showWardrobeShopper(studentId, purse = {}) { if (studentId !== shopper) { shopper = studentId || ''; tried = new Map(); } till = { gold: null, off: (n) => n, voucher: 0, ...purse }; paintRoom(); }

function tryOn(ids, on) { for (const id of ids) { const w = wareById(id); if (on) tried.set(w.slot, id); else if (tried.get(w.slot) === id) tried.delete(w.slot); } }
async function wear() {
    const { own, hero } = inMirror(); const id = shopper; if (!own || busy) return; busy = true; paintRoom();
    try { const { wearHero } = await import('../../features/heroForge/heroClothes.js'); const saved = await wearHero(id, hero); busy = false; if (!saved) { if (shopper === id) { paintRoom(); showToast('The clothes could not be saved. Please try again.', 'error'); } return; } if (shopper === id) { tried = new Map(); paintRoom({ act: 'spin>proud' }); } import('../../features/avatar.js').then((m) => m.refreshVisibleStudentPortraits?.()).catch(quietly('portraits')); } catch (error) { console.error('The new clothes were not saved:', error); busy = false; paintRoom(); showToast('The clothes could not be saved. Please try again.', 'error'); }
}
async function make() { const student = studentAt(shopper); if (!student) return; const { openLivingHeroFor } = await import('../../features/heroForge/openForge.js'); await openLivingHeroFor(student, { refresh: () => paintRoom({ act: 'wave' }) }); }

/** Once for the Market: every press in the stall. */
let wired = false;
export function wireWardrobe(container) {
    if (wired || !container) return; wired = true;
    container.addEventListener('click', (e) => {
        const at = (what) => e.target.closest(`[data-hwb-${what}]`); let b;
        if ((b = at('try'))) { const on = b.getAttribute('aria-pressed') !== 'true'; tryOn([b.dataset.hwbTry], on); paintRoom({ act: on ? 'wow' : '' }); }
        else if ((b = at('all'))) { const on = b.getAttribute('aria-pressed') !== 'true'; tryOn(waresOf(b.dataset.hwbAll).map((w) => w.id), on); paintRoom({ act: on ? 'spin>cheer' : '' }); }
        else if (at('off')) { tried = new Map(); paintRoom(); } else if (at('wear')) void wear(); else if (at('make')) void make().catch((error) => { console.error('Hero Maker did not open:', error); showToast('The Hero Maker could not open. Please try again.', 'error'); });
        else if ((b = at('set')) && !b.disabled) { b.disabled = true; b.innerHTML = `${marketIcon('spinner', { cls: 'is-turning' })}<span>Paying…</span>`; b.dataset.now = ''; void import('../../db/actions/heroWardrobe.js').then((m) => m.buyHeroWare(shopper, `set:${b.dataset.hwbSet}`)).finally(() => paintRoom()); }
    });
    window.addEventListener('gcq:wardrobe-bought', (e) => { if (e.detail?.studentId !== shopper) return; tryOn(e.detail.ids, true); paintRoom({ act: 'cheer' }); });
}
