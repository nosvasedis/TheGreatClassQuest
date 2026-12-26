// features/parent/heroPlate.js: the painted plate in the family's letter. The child's Living Hero stands in its own
// world, whose edges melt into the paper like a picture in a storybook. When a Mirror of Many Faces waits, it hangs
// in the same picture with the child's face in its glass, and the hero looks at it: the picture itself says what to do.
// The page draws only the frame; the hero comes once the page is quiet, so a phone shows the letter first.
import { escapeHtml, firstName, initials, isGreek, tr } from './helpers.js';
import { bi } from './i18n.js';
import { legendaryArtSvg } from '../legendaryArt.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';

export function renderHeroPlate(snapshot) {
    const mirror = Number(snapshot.mirrors || 0) > 0; const hero = Boolean(snapshot.livingHero); if (!mirror && !hero) return '';
    const name = escapeHtml(firstName(snapshot.studentName));
    const face = snapshot.avatar ? `<img src="${escapeHtml(snapshot.avatar)}" alt="" decoding="async">` : `<b>${escapeHtml(initials(snapshot.studentName))}</b>`;
    const words = mirror
        ? `<h3>${bi('The Mirror of Many Faces', 'Ο Καθρέφτης με τα Πολλά Πρόσωπα')}</h3>
           <p>${isGreek() ? `${name}, ένας νέος ήρωας σε περιμένει! Δοκιμάστε μαζί όσα θέλετε. Ο Καθρέφτης ξοδεύεται μόνο με την αποθήκευση.` : `${name} can change their hero, once. Try on as much as you like together. The Mirror is used only when you save.`}</p>
           <button type="button" class="fp-btn fhp__open" data-parent-mirror>${bi('Open the Mirror', 'Ανοίξτε τον Καθρέφτη')}</button>`
        : `<h3>${isGreek() ? `Ο ήρωας: ${name}` : `${name}'s hero`}</h3><p>${tr('Tap the hero for a trick.', 'Πατήστε τον ήρωα για ένα κόλπο.')}</p>`;
    return `
        <section class="fp-part fhp${mirror ? ' has-mirror' : ''}${hero ? ' has-hero' : ''}" aria-label="${mirror ? tr('The Mirror of Many Faces', 'Ο Καθρέφτης με τα Πολλά Πρόσωπα') : isGreek() ? `Ο ήρωας: ${name}` : `${name}'s hero`}">
            <div class="fhp__picture">
                <span class="fhp__world" data-parent-world aria-hidden="true"></span>
                ${hero ? `<button type="button" class="fhp__hero" data-parent-hero aria-label="${isGreek() ? `${name}: δείτε ένα κόλπο` : `${name}'s hero: see a trick`}"></button>` : ''}
                ${mirror ? `<span class="fhp__mirror" aria-hidden="true"><span class="fhp__float"><span class="fhp__face">${face}</span>${legendaryArtSvg('leg_mirror')}<i class="fhp__shine"></i></span></span>` : ''}
            </div>
            <div class="fhp__words">${words}</div>
        </section>`;
}

const TRICKS = ['wave', 'giggle', 'power', 'look', 'dance', 'proud', 'spin'];
let kept = null; // one hero for the whole visit: fresh news redraws the letter, not the hero

/** Brings the hero (and its world) into the plate. */
export function greetHero(root, snapshot) {
    const section = root?.querySelector('.fhp'); if (!section) { kept = null; return; } const world = section.querySelector('[data-parent-world]'); const slot = section.querySelector('[data-parent-hero]');
    const place = () => { const { el, scene } = kept; world.style.backgroundImage = `url("${scene}")`; if (el && slot) { slot.append(el); slot.onclick = () => el.play(TRICKS[kept.turn++ % TRICKS.length]); } section.classList.add('is-here'); };
    const key = JSON.stringify(snapshot.livingHero || null); if (kept?.key === key) { place(); return; }
    const go = async () => {
        const [{ heroFile }, { sceneOf }, { detectLowPowerTier }] = await Promise.all([import('../heroArt/files.js'), import('../heroArt/catalogue.mjs'), import('../../utils/devicePerformance.mjs')]);
        const now = { key, el: null, turn: 1, scene: heroFile(snapshot.livingHero ? sceneOf(snapshot.livingHero) : 'scene-castle') }; const picture = new Image(); picture.src = now.scene; const ready = [picture.decode().catch(() => {})];
        if (slot) { await import('../heroArt/element.js'); now.el = document.createElement('living-hero'); if (detectLowPowerTier()) now.el.classList.add('lh--lite'); now.el.setAttribute('label', firstName(snapshot.studentName)); ready.push(new Promise((ok) => { now.el.addEventListener('hero-shown', ok, { once: true }); setTimeout(ok, 6000); })); if (section.isConnected) slot.append(now.el); now.el.hero = snapshot.livingHero; }
        await Promise.all(ready); if (!section.isConnected) return; kept = now; place(); if (!now.el) return;
        setTimeout(() => { if (now.el.isConnected) now.el.play('wave'); }, 500); if (section.classList.contains('has-mirror')) setTimeout(() => { if (now.el.isConnected) now.el.lookAt(0.62, -0.1); }, 3200);
    };
    const start = () => { if (section.isConnected) go().catch(quietly('family hero')); };
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 2500 }); else setTimeout(start, 600);
}
