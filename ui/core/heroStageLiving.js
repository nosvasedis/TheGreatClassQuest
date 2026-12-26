// ui/core/heroStageLiving.js: on the Hero Stage a Living Hero steps out of its medal. The medal's picture turns
// into the hero's own world and the hero stands in front of it, alive. Loaded only for a child who has one.
import '../../styles/hero_stage_living.css';
import '../../features/heroArt/element.js';
import { heroFile } from '../../features/heroArt/files.js';
import { sceneOf } from '../../features/heroArt/catalogue.mjs';
import { cheerFor, hushHero } from '../../features/heroArt/voice.js';

/** The Familiar beside the medal answers its hero, one after the other. */
function answer(slot, el) {
    const button = slot.parentElement?.querySelector('.hs-familiar'); const pet = button?.querySelector('familiar-art'); if (!pet) return () => {};
    const timers = []; const later = (ms, f) => timers.push(setTimeout(f, ms));
    return (wait = 700) => { timers.splice(0).forEach(clearTimeout); later(wait, () => { pet.dataset.mood = 'happy'; button.classList.add('hs-familiar--answers'); el.lookAt(1, .7); }); later(wait + 1300, () => { delete pet.dataset.mood; button.classList.remove('hs-familiar--answers'); el.play('nod'); }); later(wait + 2400, () => el.lookAt(0, 0)); };
}
const TRICKS = ['cheer', 'wave', 'proud', 'shy', 'hop'];
/**
 * @param {HTMLElement} slot the medal's place on the card, with the medal in it
 * @returns {() => void} puts the plain portrait back at once, before the medal flies home
 */
export function wakeHero(slot, hero, name) {
    const face = slot.querySelector('.hs-coin__face'); const picture = face?.querySelector('img'); let gone = false; let turn = 0; let reply = () => {};
    const box = document.createElement('button'); box.type = 'button'; box.className = 'hs-living'; box.setAttribute('aria-label', `${name}'s hero. Press to see a trick`);
    const el = document.createElement('living-hero'); el.setAttribute('label', `${name}'s hero`); box.append(el); const world = new Image(); world.className = 'hs-living__world'; world.alt = ''; world.src = heroFile(sceneOf(hero));
    el.addEventListener('hero-shown', async () => { await world.decode().catch(() => {}); if (gone) return; face?.append(world); slot.classList.add('has-living'); reply = answer(slot, el); setTimeout(() => { if (!gone) { el.play('wave'); reply(1500); } }, 420); }, { once: true });
    box.addEventListener('click', (e) => { e.stopPropagation(); const trick = TRICKS[turn++ % TRICKS.length]; el.play(trick); reply(); if (trick === 'cheer') cheerFor(hero); });
    slot.append(box); el.hero = hero;
    return () => { if (gone) return; gone = true; hushHero(); slot.classList.remove('has-living'); box.remove(); world.remove(); if (picture) picture.style.opacity = ''; };
}
