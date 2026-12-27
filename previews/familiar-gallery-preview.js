// Familiar gallery preview: every species and form side by side, plus the moments, the parade and the small places.
//   npx vite --config previews/ceremony-preview.vite.mjs --port 3007
//   /familiar-gallery-preview.html?show=forms|kids|small|notice|evolve|hatch|parade [&type=][&seed=][&level=][&size=]
import * as state from '../state.js';
import { FAMILIAR_TYPES, familiarArtSvg, renderFamiliarSprite } from '../features/familiars.js';
import { FAMILIAR_STAGE_BOND } from '../features/familiarProgression.mjs';
import { getFamiliarPresets } from '../features/familiarForge.mjs';

const q = new URLSearchParams(location.search);
const show = q.get('show') || 'forms';
const types = q.get('type') ? q.get('type').split(',') : Object.keys(FAMILIAR_TYPES);
const seed = Number(q.get('seed') || 4242);
const size = Number(q.get('size') || 170);
const root = document.getElementById('root');
const NAMES = ['Eleni', 'Markos', 'Danae', 'Petros', 'Iris', 'Alexis', 'Zoe', 'Nikos', 'Anna', 'Thanos', 'Lydia', 'Orestis', 'Myrto', 'Stavros', 'Phaedra', 'Leon', 'Kleio', 'Ares', 'Nefeli', 'Jason'];
const make = (typeId, level, s, preset) => ({ typeId, state: level ? 'alive' : 'egg', level, seenLevel: level, name: '', starsWhenPurchased: 0, bond: { banked: 0, anchor: 0, year: '2026-27' }, look: { v: 1, preset: preset || getFamiliarPresets(typeId)[s % 30].id, seed: s }, trickMonth: null });
const cell = (html, px = size) => `<div style="width:${px}px;height:${px}px">${html}</div>`;
document.body.style.cssText = `margin:0;background:${q.get('bg') || 'linear-gradient(180deg,#cfe6f7,#f6ecd8)'};min-height:100vh`;

if (show === 'forms') {
    root.innerHTML = types.map((t) => `<div style="display:flex;gap:6px;padding:4px 10px">${[0, 1, 2, 3, 4, 5].map((l) => { const f = make(t, l, seed, q.get('preset') || getFamiliarPresets(t)[Number(q.get('n') || 0)].id); return cell(familiarArtSvg(f, 's', { egg: !l, level: l || 1, progress: 0, starbond: 0 })); }).join('')}</div>`).join('');
} else if (show === 'kids') {
    const lv = Number(q.get('level') || 3);
    root.innerHTML = types.map((t) => `<div style="display:flex;flex-wrap:wrap;gap:4px;padding:4px 10px">${Array.from({ length: Number(q.get('count') || 8) }, (_, i) => { const f = make(t, lv, seed + i * 7919 + 13); return cell(familiarArtSvg(f, 's', { level: lv, egg: !lv, starbond: 0 })); }).join('')}</div>`).join('');
} else {
    const roster = NAMES.map((n, i) => ({ id: `s${i}`, name: `${n} Sample`, classId: 'c1' }));
    const lvl = (i) => (show === 'parade' ? 1 + (i % 5) : i % 6);
    state.setAllStudents(roster);
    state.setAllStudentScores(roster.map((s, i) => {
        const t = types[i % types.length];
        const f = make(t, lvl(i), seed + i * 7919);
        if (i === 0 && (show === 'evolve' || show === 'notice')) { f.level = Number(q.get('level') || 3); f.state = 'alive'; f.seenLevel = f.level - 1; }
        if (i === 0 && show === 'hatch') { f.level = 1; f.state = 'alive'; f.seenLevel = 0; }
        return { id: s.id, totalStars: f.level ? FAMILIAR_STAGE_BOND[f.level] + 10 : 12, familiar: f };
    }));
    if (show === 'small') {
        root.innerHTML = ['small', 'medium', 'large'].map((k) => `<div style="display:flex;flex-wrap:wrap;gap:14px;padding:16px">${state.get('allStudentScores').map((s) => renderFamiliarSprite(s.familiar, k, s.id)).join('')}</div>`).join('');
    } else {
        const m = await import('../features/familiarMoments.js');
        if (show === 'notice') m.showFamiliarNotice('s0', state.get('allStudentScores')[0].familiar);
        else if (show === 'parade') { document.body.style.background = 'linear-gradient(#1e1b4b,#4c1d95)'; await import('../styles/familiar_creatures.css'); (await import('../utils/subscription.js')).applySubscriptionPreview({ tier: 'elite' }); window.__parade = (await import('../features/familiarParade.js')).startFamiliarParade('c1', { muted: true }); }
        else m.playFamiliarEvolution('s0', {});
    }
}
document.body.dataset.ready = '1';
