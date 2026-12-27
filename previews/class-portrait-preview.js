// The Class Portrait without a login; every name is made up and nothing is saved.
// ?n=14 (students) &guests=3 (without anything) &painted=5 (with a painted portrait, after the guests; broken=1: the first cannot be read) &alone=1 (no teacher figure) &t=1 (which Quest Master) &month=0-11 &room=library &pets=0
import '../style.css';
import { PRESETS } from '../features/heroArt/catalogue.mjs';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { familiarPictureData } from '../features/familiarArt/element.js';
import { describeFamiliar } from '../features/familiarForge.mjs';
import { SPECIES } from '../features/familiarArt/recipe.mjs';
import { GM_READY, normalizeTeacher } from '../functions/livingHero/teacher.mjs';
import { openPortraitRoom } from '../features/classPortrait/portraitRoom.js';
import { seeded } from '../features/classPortrait/portraitPlan.mjs';

const q = new URLSearchParams(location.search); const number = (key, or) => (q.has(key) ? Number(q.get(key)) : or); const many = number('n', 14); const guests = number('guests', 0); const month = number('month', new Date().getMonth()); const rnd = seeded(number('deal', 5));
const NAMES = 'Anna Maria Nikos Eleni Giorgos Sofia Konstantina Petros Iris Leo Danae Orestis Zoe Markos Kimon Thalia Alexis Myrto Aris Nefeli Stella Pavlos Lydia Filippos Ariadne Jason Melina Tasos Vera Maria'.split(' ');
const deck = PRESETS.map((p) => [rnd(), p.id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
/** Stand-ins for painted portraits: a made-up face before a coloured sky. */
const painted = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100"><defs><radialGradient id="a"><stop stop-color="hsl(${i * 67} 80% 84%)"/><stop offset="1" stop-color="hsl(${i * 67 + 30} 55% 46%)"/></radialGradient></defs><path fill="url(#a)" d="M0 0h100v100H0z"/><path d="M22 104V52q0-34 28-34t28 34v52z" fill="hsl(${20 + i * 9} 45% ${20 + (i % 3) * 14}%)"/><path d="M12 104q4-30 38-30t38 30z" fill="hsl(${i * 97} 60% 42%)"/><circle cx="50" cy="50" r="24" fill="hsl(28 60% ${58 + (i % 4) * 8}%)"/><path d="M26 47q0-24 24-24t24 24q-22-2-30-14-4 12-18 14" fill="hsl(${20 + i * 9} 45% ${26 + (i % 3) * 14}%)"/><g fill="#321"><circle cx="41" cy="53" r="3.200"/><circle cx="59" cy="53" r="3.200"/></g><path d="M42 62q8 7 16 0" stroke="#a33" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`)}`;
const pet = (i) => (q.get('pets') === '0' || i % 5 > 2 ? null : () => familiarPictureData(describeFamiliar(SPECIES[i % SPECIES.length], { v: 2, preset: i % 10, seed: i * 13 + 5 }), 1 + (i % 4), 360));
const kids = Array.from({ length: many }, (_, i) => ({ id: `s${i}`, name: `${NAMES[i % NAMES.length]} ${'PKD'[i % 3]}ale`, hero: heroFromPreset(deck[i % deck.length]), guest: i < guests, picture: i >= guests && i < guests + number('painted', 0) ? (q.has('broken') && i === guests ? './none.webp' : painted(i)) : '', pet: pet(i) }));
const teacher = { name: 'Ms. Vale', hero: normalizeTeacher(GM_READY[number('t', 1)]) };
openPortraitRoom({ className: q.get('title') || 'The Golden Owls', month, date: new Date(2026, month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), room: q.get('room') || 'library', seed: number('seed', 1), kids, teacher: q.has('alone') ? null : teacher, teacherNow: () => teacher, makeTeacher: (done) => done(), keep: () => new Promise((ok) => { setTimeout(ok, 300); }), closed: (kept) => { document.body.dataset.kept = kept; } });
