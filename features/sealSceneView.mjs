// features/sealSceneView.mjs — markup of the full-screen Hero Seals scene (features/sealScene.js).
// Two sheets lie on the same desk, high above the lands of the Team Quest:
//   the pressing   one hero at a time, the brass stamp comes down and presses what they earned
//   the class      this month's seals where they were pressed on the road, who is one step from
//                  another, and every hero's book
// Pure. Styles: styles/seal_scene.css. Tests: tests/seal-scene.test.mjs.

import { heroFaceAttr } from '../ui/core/heroFace.mjs';
import { firstNameOf, getSeal, sealArtHtml, sealDateLabel, sealPicture } from './heroSealsCore.mjs';
import { escSeal as esc } from './heroSealsView.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from './questArt/questCrests.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function sealFaceHtml(student, className = '') {
    const cls = `ssc-face${className ? ` ${className}` : ''}`;
    if (student?.avatar) return `<span class="${cls}"><img src="${esc(student.avatar)}" alt="" decoding="async" draggable="false"></span>`;
    return `<span${heroFaceAttr(student?.id)} class="${cls} is-initial" aria-hidden="true">${esc(firstNameOf(student?.name).charAt(0).toUpperCase())}</span>`;
}

const ICONS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>'
};
const icon = (name) => `<svg class="ssc-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/** The desk both sheets lie on. `body` is one of the sheets below. */
export function sealSceneHtml(body, { label = 'Hero Seals' } = {}) {
    return `<div class="ssc__land" aria-hidden="true"><img src="${sealPicture('far-land')}" alt="" decoding="async"></div>
        <div class="ssc__veil" data-ssc-close></div>
        <div class="ssc__sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}" data-ssc-sheet>${body}</div>
        <button type="button" class="ssc__close" data-ssc-close aria-label="Close">${icon('close')}</button>`;
}

// ─── The pressing ────────────────────────────────────────────────────────────

/** How big the seals of one sheet are: a few stand large, many share the room. */
const sizeFor = (n) => (n === 1 ? 236 : n === 2 ? 206 : n <= 4 ? 156 : n <= 8 ? 118 : 92);

/** One hero's sheet. `group` is one entry of collectNewSeals(); `at` its place among `groups`. */
export function pressingSheetHtml(groups, at) {
    const group = groups[at];
    const { student, seals } = group;
    const last = at === groups.length - 1;
    // Oldest first, so the story is pressed in the order it happened.
    const told = [...seals].reverse();
    return `
        <div class="ssc-press" data-count="${seals.length > 8 ? 'many' : seals.length > 4 ? 'some' : 'few'}">
            <header class="ssc-press__head">
                ${sealFaceHtml(student, 'ssc-face--big')}
                <h2 class="ssc-press__name">${esc(student.name)}</h2>
                <p class="ssc-press__sub">${group.classLabel ? `${esc(group.classLabel)}, ` : ''}${plural(seals.length, 'new seal')}</p>
            </header>
            <ul class="ssc-press__seals" style="--size:${sizeFor(seals.length)}px">
                ${told.map((s, i) => `<li class="ssc-mark" data-press="${i}" style="--hs-tint:${s.tint}">
                    <span class="ssc-mark__spot">
                        ${sealArtHtml(s, { earned: false, size: 100, className: 'ssc-mark__die' })}
                        ${sealArtHtml(s, { size: 100, className: 'ssc-mark__wax' })}
                        <span class="ssc-mark__glow"></span>
                    </span>
                    <b>${esc(s.name)}</b>
                    <small>${esc(firstNameOf(student.name))} ${esc(s.told)}${s.dateLabel ? `, ${esc(s.dateLabel).replace(' ', '&nbsp;')}` : ''}</small>
                </li>`).join('')}
            </ul>
            <img class="ssc-stamp" data-ssc-stamp src="${sealPicture('stamp')}" alt="" draggable="false">
            <footer class="ssc-press__foot">
                ${groups.length > 1 ? `<div class="ssc-rail" role="group" aria-label="Heroes with new seals">${groups.map((g, i) => `
                    <button type="button" class="ssc-rail__hero" data-ssc-hero="${i}" aria-current="${i === at}" aria-label="${esc(g.student.name)}, ${plural(g.seals.length, 'seal')}">${sealFaceHtml(g.student)}</button>`).join('')}</div>` : ''}
                <div class="ssc-press__buttons">
                    <button type="button" class="ssc-btn" data-ssc-book="${esc(student.id)}">${esc(firstNameOf(student.name))}’s Seal Book</button>
                    ${last ? `<button type="button" class="ssc-btn ssc-btn--wax" data-ssc-close>Done</button>` : `<button type="button" class="ssc-btn ssc-btn--wax" data-ssc-hero="${at + 1}">Next: ${esc(firstNameOf(groups[at + 1].student.name))}</button>`}
                </div>
            </footer>
        </div>`;
}

// ─── The class ───────────────────────────────────────────────────────────────

const STOPS = [['bronze', 0], ['silver', 30], ['gold', 60], ['crystal', 85], ['portal', 100]];

/** This month's road with a stone for every place a seal was pressed. `stones` is sealStones(). */
function monthRoadHtml({ stones, reach, canOpen }) {
    return `<div class="ssc-road" style="--reach:${(Math.min(100, Math.max(0, reach)) / 100).toFixed(3)}">
        <span class="ssc-road__bed"></span><span class="ssc-road__done"></span>
        ${STOPS.map(([id, at]) => `<img class="ssc-road__stop${reach >= at ? ' is-reached' : ''}" src="${id === 'portal' ? PORTAL_SWIRL.open : REALM_CRESTS[id]}" alt="" style="left:${at}%" draggable="false">`).join('')}
        ${stones.map((stone, i) => {
            if (!canOpen) {
                const count = stone.count ?? stone.seals.length;
                const label = plural(count, 'seal');
                return `<button type="button" class="ssc-stone" style="left:${stone.at.toFixed(1)}%;--i:${i}" aria-label="${label}">
                    ${sealArtHtml(stone.top.sealId, { size: 62 })}${count > 1 ? `<i>${count}</i>` : ''}
                    <span class="ssc-stone__tip${stone.at > 78 ? ' is-left' : stone.at < 22 ? ' is-right' : ''}"><span>${label}</span></span>
                </button>`;
            }
            const names = stone.seals.map((s) => `${firstNameOf(s.name)}, ${getSeal(s.sealId).name}`);
            return `<button type="button" class="ssc-stone" style="left:${stone.at.toFixed(1)}%;--i:${i}"${canOpen ? ` data-ssc-book="${esc(stone.top.studentId)}" data-ssc-seal="${esc(stone.top.sealId)}"` : ''} aria-label="${esc(names.join('; '))}">
                ${sealArtHtml(stone.top.sealId, { size: 62 })}${stone.seals.length > 1 ? `<i>${stone.seals.length}</i>` : ''}
                <span class="ssc-stone__tip${stone.at > 78 ? ' is-left' : stone.at < 22 ? ' is-right' : ''}">${stone.seals.slice(0, 5).map((s) => `<span><b>${esc(firstNameOf(s.name))}</b> ${esc(getSeal(s.sealId).name)} <small>${esc(sealDateLabel(s.date))}</small></span>`).join('')}${stone.seals.length > 5 ? `<span>and ${stone.seals.length - 5} more</span>` : ''}</span>
            </button>`;
        }).join('')}
    </div>`;
}

/**
 * The class's own sheet.
 * @param {{ name: string, logo: string, month: string, reach: number, stones: object[], heroes: { student: object, count: number, total: number, latest: object[] }[], close: object[], canOpen: boolean }} model
 *   `close` is sealsWithinReach(); it is empty for a class of another teacher.
 */
export function classSheetHtml(model) {
    const pressed = model.stones.reduce((n, stone) => n + (stone.count ?? stone.seals.length), 0);
    return `
        <div class="ssc-class">
            <header class="ssc-class__head">
                <span class="ssc-class__logo">${classLogoHtml(model.logo || '📚')}</span>
                <h2>${esc(model.name)}</h2>
                <p>${pressed ? `${plural(pressed, 'seal')} pressed on the road in ${esc(model.month)}` : `No seal pressed yet in ${esc(model.month)}`}</p>
            </header>
            ${monthRoadHtml(model)}
            ${model.canOpen ? `<div class="ssc-class__pages${model.close.length ? '' : ' is-single'}">
                ${model.close.length ? `<section class="ssc-close">
                    <h3>Within reach</h3>
                    <ul>${model.close.map(({ student, seal, have, need, next }) => `<li>
                        <button type="button" class="ssc-close__row" data-ssc-book="${esc(student.id)}" data-ssc-seal="${esc(seal.id)}" style="--hs-tint:${seal.tint}">
                            ${sealFaceHtml(student)}
                            <span class="ssc-close__words"><b>${esc(firstNameOf(student.name))}</b><span>${esc(next)}</span>${need > 1 ? `<i class="ssc-close__bar" aria-hidden="true"><i style="transform:scaleX(${(have / need).toFixed(3)})"></i></i>` : ''}</span>
                            <span class="ssc-close__seal">${sealArtHtml(seal, { earned: false, size: 58 })}<small>${esc(seal.name)}</small></span>
                        </button></li>`).join('')}</ul>
                </section>` : ''}
                <section class="ssc-heroes">
                    <h3>Seal Books</h3>
                    <ul>${model.heroes.map(({ student, count, total, latest }) => `<li>
                        <button type="button" class="ssc-hero"${model.canOpen ? ` data-ssc-book="${esc(student.id)}"` : ' disabled'} aria-label="${esc(student.name)}, ${count} of ${total} seals">
                            ${sealFaceHtml(student)}<b>${esc(firstNameOf(student.name))}</b><small>${count} of ${total}</small>
                            <span class="ssc-hero__seals">${latest.map((s) => sealArtHtml(s, { size: 30 })).join('')}</span>
                        </button></li>`).join('')}</ul>
                </section>
            </div>` : ''}
        </div>`;
}
