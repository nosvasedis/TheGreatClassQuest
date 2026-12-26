// tools/livingPreview.js: gives made-up students on a preview page Living Heroes (never a real child), then wakes the moments.
import * as state from '../state.js';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { heroPicture } from '../features/heroArt/element.js';
import { startHeroMoments } from '../ui/core/heroMoments.js';

const CAST = ['fox', 'princess', 'robot', 'wizard', 'knight', 'fairy', 'dragon', 'mermaid', 'panda', 'pirate', 'unicorn', 'chef'];
export async function dressPreview({ count = 9, before = () => {} } = {}) {
    const all = state.get('allStudents') || [];
    const dressed = await Promise.all(all.map(async (s, i) => { if (i >= count) return s; const livingHero = heroFromPreset(CAST[i % CAST.length]); const avatar = URL.createObjectURL(await heroPicture(livingHero, 300)); return { ...s, avatar, livingPortrait: avatar, livingHero }; }));
    state.setAllStudents(dressed); await before(); startHeroMoments();
}
