// features/ceremonyMoments.js — "The Chronicle of the Month" and "Honours of the Month"
// scenes of the Ceremony of the Month. Loaded on demand with its stylesheet (the start-up CSS
// budget is full). Pure markup: features/ceremony.js runs the timelines; the data comes from
// ceremonyMomentsCore.mjs.

import { heroFaceAttr } from '../ui/core/heroFace.mjs';
import '../styles/ceremony_moments.css';
import '../styles/hero_seals.css';
import { escapeCeremonyHtml as esc } from './ceremonyArenaView.js';
import { sealArtHtml } from './heroSealsCore.mjs';

function fmt(value) {
    const n = Number(value) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function faceHtml(hero, className) {
    return hero.avatar
        ? `<img src="${esc(hero.avatar)}" class="${className}" alt="" decoding="async">`
        : `<span${heroFaceAttr(hero.id)} class="${className} ${className}--initial">${esc(String(hero.name || '?').charAt(0))}</span>`;
}

function tileItemsHtml(tile) {
    if (!tile.items?.length) return '';
    return `<span class="cer-mom__items">${tile.items.map((item) => `<span class="cer-mom__item${item.done === false ? ' is-ahead' : ''}">
            <span aria-hidden="true">${esc(item.icon)}</span>${esc(item.label)}${item.value ? ` <b>${fmt(item.value)}</b>` : ''}
        </span>`).join('')}</span>`;
}

/**
 * The Chronicle: a letter from the Quest Master to the class, on a parchment that unrolls. Each
 * of the month's deeds is an entry stamped with a wax seal; the letter is signed and sealed at
 * the end. `garden` is the Growth Festival (storybook) skin. Entries start hidden (.is-pending);
 * the ceremony stamps them in one by one. Every line is written in full (nothing cut short).
 */
export function monthMomentsHtml(tiles = [], { monthName = '', className = '', garden = false } = {}) {
    const many = tiles.length > 4;
    const cols = tiles.length <= 2 ? Math.max(1, tiles.length) : (tiles.length <= 4 ? 2 : (tiles.length <= 6 ? 3 : 4));
    const opening = garden
        ? `Dear ${esc(className)}, look at everything we grew together in ${esc(monthName)}:`
        : `To the heroes of ${esc(className)}: this ${esc(monthName)}, your class wrote its story in deeds.`;
    return `<div class="cer-mom${garden ? ' cer-mom--garden' : ''}${many ? ' cer-mom--many' : ''}" data-count="${tiles.length}">
        <div class="cer-mom__letter">
            <span class="cer-mom__rod cer-mom__rod--top" aria-hidden="true"></span>
            <span class="cer-mom__paper" aria-hidden="true"></span>
            <div class="cer-mom__page">
                <header class="cer-mom__head">
                    <p class="cer-mom__kicker">${garden ? 'A letter from the garden' : 'A letter from the Quest Master'}</p>
                    <h2 class="cer-mom__title">${garden ? `Our ${esc(monthName)} Story` : `The Chronicle of ${esc(monthName)}`}</h2>
                    <span class="cer-mom__flourish" aria-hidden="true"><i></i>${garden ? '🌸' : '❦'}<i></i></span>
                </header>
                <p class="cer-mom__opening"><span class="cer-mom__dropcap" aria-hidden="true">${esc(opening.charAt(0))}</span>${opening.slice(1)}</p>
                <ol class="cer-mom__grid" style="--cols:${cols}">
                    ${tiles.map((tile, i) => `<li class="cer-mom__tile is-pending" data-moment="${esc(tile.id)}" style="--i:${i}">
                        <span class="cer-mom__seal" aria-hidden="true"><span class="cer-mom__ring"></span><span class="cer-mom__icon">${esc(tile.icon)}</span></span>
                        <span class="cer-mom__body">
                            <small class="cer-mom__label">${esc(tile.title)}</small>
                            <b class="cer-mom__value"><span class="cer-count" data-count="${fmt(tile.value)}">${fmt(tile.value)}</span> <em>${esc(tile.unit)}</em></b>
                            ${tile.line ? `<span class="cer-mom__line">${esc(tile.line)}</span>` : ''}
                            ${tileItemsHtml(tile)}
                        </span>
                    </li>`).join('')}
                </ol>
                <footer class="cer-mom__sign">
                    <span class="cer-mom__quill" aria-hidden="true"><i class="fas fa-feather-pointed"></i></span>
                    <span class="cer-mom__signed">${garden ? 'With love, the Garden Keeper' : 'Sealed by the Quest Master'}</span>
                    <span class="cer-mom__stamp" aria-hidden="true">${garden ? '🌼' : '✦'}</span>
                </footer>
            </div>
            <span class="cer-mom__rod cer-mom__rod--bottom" aria-hidden="true"></span>
        </div>
    </div>`;
}

const HONOUR_LINES = {
    quiz: 'Sharpest minds of the week',
    seals: 'New seals pressed in wax',
    legends: 'Names now told in legend'
};

/**
 * Named honours: one heraldic banner per honour (Quiz Champions, Seal Bearers, New Legends),
 * hanging from a gilded pole. Each banner unfurls, then its heroes are called one by one, each in
 * a laurel ring. Every hero is named: no "and N more".
 */
export function monthHonoursHtml(honours = { sections: [] }, { monthName = '' } = {}) {
    const sections = honours.sections || [];
    const total = sections.reduce((sum, s) => sum + s.heroes.length, 0);
    let k = 0;
    return `<div class="cer-hon" data-sections="${sections.length}" style="--sections:${sections.length}">
        <header class="cer-hon__head">
            <span class="cer-hon__crest" aria-hidden="true"><i class="fas fa-crown"></i></span>
            <p class="cer-mom__kicker">${esc(monthName)}</p>
            <h2 class="cer-mom__title">Honours of the Month</h2>
        </header>
        <div class="cer-hon__cols${total > 10 ? ' is-dense' : ''}">
            ${sections.map((section, si) => `<section class="cer-hon__col is-pending" data-honour="${esc(section.id)}" style="--si:${si}">
                <span class="cer-hon__pole" aria-hidden="true"><i></i><i></i></span>
                <div class="cer-hon__cloth">
                    <div class="cer-hon__inner">
                        <h3 class="cer-hon__banner">
                            <span class="cer-hon__emblem" aria-hidden="true"><i class="fas ${esc(section.icon)}"></i></span>
                            <span class="cer-hon__title">${esc(section.title)}</span>
                            <small class="cer-hon__motto">${esc(HONOUR_LINES[section.id] || '')}</small>
                        </h3>
                        <ul class="cer-hon__list">
                            ${section.heroes.map((hero) => `<li class="cer-hon__hero is-pending" style="--k:${k++}">
                                <span class="cer-hon__face-wrap">${faceHtml(hero, 'cer-hon__face')}</span>
                                <span class="cer-hon__who"><b>${esc(hero.name)}</b>${hero.note ? `<small>${esc(hero.note)}</small>` : ''}</span>
                                ${hero.sealIds?.length ? `<span class="cer-hon__seals">${hero.sealIds.map((id) => sealArtHtml(id, { size: 34 })).join('')}</span>` : ''}
                            </li>`).join('')}
                        </ul>
                    </div>
                </div>
            </section>`).join('')}
        </div>
    </div>`;
}
