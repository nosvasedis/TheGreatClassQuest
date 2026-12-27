// The Class Portrait without a login; every name is made up and nothing is saved.
// ?n=14 (students) &guests=3 (without a hero) &alone=1 (no teacher figure) &t=1 (which Quest Master) &month=0-11 &room=library &pets=0
import './style.css';
import { PRESETS } from './features/heroArt/catalogue.mjs';
import { heroFromPreset } from './features/heroArt/recipe.mjs';
import { familiarPictureData } from './features/familiarArt/element.js';
import { describeFamiliar } from './features/familiarForge.mjs';
import { SPECIES } from './features/familiarArt/recipe.mjs';
import { GM_READY, normalizeTeacher } from './functions/livingHero/teacher.mjs';
import { openPortraitRoom } from './features/classPortrait/portraitRoom.js';
import { seeded } from './features/classPortrait/portraitPlan.mjs';

const q = new URLSearchParams(location.search); const number = (key, or) => (q.has(key) ? Number(q.get(key)) : or); const many = number('n', 14); const guests = number('guests', 0); const month = number('month', new Date().getMonth()); const rnd = seeded(number('deal', 5));
const NAMES = 'Anna Maria Nikos Eleni Giorgos Sofia Konstantina Petros Iris Leo Danae Orestis Zoe Markos Kimon Thalia Alexis Myrto Aris Nefeli Stella Pavlos Lydia Filippos Ariadne Jason Melina Tasos Vera Maria'.split(' ');
const deck = PRESETS.map((p) => [rnd(), p.id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
const pet = (i) => (q.get('pets') === '0' || i % 5 > 2 ? null : () => familiarPictureData(describeFamiliar(SPECIES[i % SPECIES.length], { v: 2, preset: i % 10, seed: i * 13 + 5 }), 1 + (i % 4), 360));
const kids = Array.from({ length: many }, (_, i) => ({ id: `s${i}`, name: `${NAMES[i % NAMES.length]} ${'PKD'[i % 3]}ale`, hero: heroFromPreset(deck[i % deck.length]), guest: i < guests, bare: i < guests, pet: pet(i) }));
const teacher = { name: 'Ms. Vale', hero: normalizeTeacher(GM_READY[number('t', 1)]) };
openPortraitRoom({ className: q.get('title') || 'The Golden Owls', month, date: new Date(2026, month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), room: q.get('room') || 'library', seed: number('seed', 1), kids, teacher: q.has('alone') ? null : teacher, teacherNow: () => teacher, makeTeacher: (done) => done(), keep: () => new Promise((ok) => { setTimeout(ok, 300); }), closed: (kept) => { document.body.dataset.kept = kept; } });
