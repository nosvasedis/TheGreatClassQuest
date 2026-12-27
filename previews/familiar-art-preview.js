// Familiar art preview: the painted creatures alone, without the app.
//   /familiar-art-preview.html?type=frostpaw&forms=1,2,3,4,5&size=260&count=6&chip&egg=60&mood=walk&seed=
import '../features/familiarArt/element.js';
import { familiarMarkup } from '../features/familiarArt/markup.mjs';
import { describeFamiliar, getFamiliarPresets } from '../features/familiarForge.mjs';

const q = new URLSearchParams(location.search); const types = (q.get('type') || 'frostpaw').split(','); const forms = (q.get('forms') || '1,2,3,4,5').split(',').map(Number);
const size = Number(q.get('size') || 240); const count = Number(q.get('count') || 5); const seed = Number(q.get('seed') || 4242); const egg = q.has('egg') ? q.get('egg').split(',').map(Number) : null;
const root = document.getElementById('root'); let html = '';
for (const t of types) { html += '<div style="display:flex;flex-wrap:wrap">'; for (const f of egg || forms) for (let i = 0; i < count; i++) { const s = seed + i * 7919; const p = getFamiliarPresets(t)[q.has('preset') ? Number(q.get('preset')) : i % getFamiliarPresets(t).length]; html += `<div style="width:${size}px;height:${size}px">${familiarMarkup(describeFamiliar(t, { v: 1, preset: p.id, seed: s }), { level: f, egg: egg ? f : null, chip: q.has('chip'), marks: Number(q.get('marks') || 0) })}</div>`; } html += '</div>'; }
const t0 = performance.now(); root.innerHTML = html; const all = [...root.querySelectorAll('familiar-art')]; if (q.get('mood')) all.forEach((e) => { e.mood = q.get('mood'); });
await Promise.all(all.map((e) => e.ready)); document.body.dataset.ready = String(Math.round(performance.now() - t0)); console.log('painted in', document.body.dataset.ready, 'ms');
