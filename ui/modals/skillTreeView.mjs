// ui/modals/skillTreeView.mjs: HTML for the Skill Tree window.
// Pure: no state, no DOM. The model comes from features/skillTreeCore.mjs; ui/modals/skillTree.js puts the
// markup on the page and wires it. The guidebook capture draws the same markup.
// Left, the hero's page (who, how far, and one card: the choice, a skill, or the Legend Quest); right, the tree.

import { formatPathStars } from '../../features/skillTreeCore.mjs';
import { draw, charmHtml } from '../../features/homeCharms.mjs';
import { heroEmblemHtml, crownPart, HERO_EMBLEM_NAMES } from '../heroEmblems.mjs';
import { heroRankBadgeHtml } from '../heroRankBadge.mjs';
import { skillIconHtml } from '../skillIcons.mjs';
import { goldCoinHtml } from '../../utils/goldCoin.js';
import { treeArtHtml, treeBloom, treeRows, treePicture, TREE_TOP } from '../heroTree.mjs';

export function escTree(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

const BITS = {
    crown: `<circle cx="32" cy="32" r="31" fill="{glow*}" opacity=".8"/>${crownPart(32, 32, 1.5)}`,
    crownAsleep: `<g opacity=".95"><path d="M6.500 20L19.300 33.500L32 11L44.700 33.500L57.500 20L53 48.500H11Z" fill="{mist}" stroke="#cfc8e8" stroke-width="3" stroke-linejoin="round"/><rect x="9.500" y="44" width="45" height="9.700" rx="4.500" fill="{silver}"/></g>`,
    check: '<circle cx="32" cy="32" r="29" fill="{emerald*}"/><path d="M18 33L28 43L47 22" fill="none" stroke="#fff" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/>',
    cross: '<path d="M18 13L32 27L46 13L51 18L37 32L51 46L46 51L32 37L18 51L13 46L27 32L13 18Z" fill="{wood}" stroke="#8a5a2f" stroke-width="3" stroke-linejoin="round"/>'
};
const drawn = new Map();
export function treeBit(name, cls = '') {
    if (!drawn.has(name)) drawn.set(name, draw(BITS[name]));
    return `<img class="skt-bit${cls ? ` ${cls}` : ''}" src="${drawn.get(name)}" alt="" draggable="false">`;
}

/** CSS custom properties that colour the whole window from the Hero Class. */
export function skillTreeThemeStyle(model) {
    return `--skt-aura:${model.aura};`;
}

/** "boons given" / "Trial stars": the name of the path's steps, singular for exactly 1. */
function stepWord(model, n) {
    return Number(n) === 1 ? model.unitOne : model.unitMany;
}
const stepIcon = (model) => (model.countsBoons ? heroEmblemHtml('Patron') : charmHtml('star', { cls: 'skt-bit' }));

function gainsHtml(branch) {
    return branch.gains.map((g) =>
        `<span class="skt-gain">+${formatPathStars(g.amount)} ${g.what === 'gold' ? goldCoinHtml('skt-coin') : charmHtml('star', { cls: 'skt-bit' })} ${escTree(g.who)}</span>`).join('');
}

/* ---------- The hero's page ---------- */

function headHtml(model, legend, { avatar = '' } = {}) {
    const face = avatar
        ? `<img src="${escTree(avatar)}" alt="" decoding="async" draggable="false">`
        : `<span>${escTree(String(model.studentName || '?').trim().charAt(0).toUpperCase())}</span>`;
    const isLegend = legend?.status === 'legend';
    const title = String(isLegend ? legend.quest.legend : model.title);
    // "Elder Sage" already says the class.
    const cls = title.includes(model.heroClass) ? '' : `<span>${escTree(model.heroClass)}</span>`;
    return `
        <header class="skt-head">
            <span class="skt-head__leaves" aria-hidden="true"><img src="${treePicture(model.hasPath ? model.heroClass : '')}" alt="" draggable="false"></span>
            <span class="skt-face" data-no-hero-face>${face}${model.hasPath ? `${heroRankBadgeHtml({ cls: model.heroClass, level: model.level, maxLevel: model.maxLevel, legend: isLegend }, 'skt-face__badge')}` : ''}</span>
            <div class="skt-head__words">
                <h2 id="skill-tree-modal-title" class="skt-name"><span class="skt-sr">Skill Tree of </span><span id="skill-tree-student-name">${escTree(model.studentName)}</span></h2>
                <p class="skt-rank">${model.hasPath
        ? `<b>${escTree(title)}</b>${cls}`
        : '<span>No Hero Class yet</span>'}</p>
            </div>
        </header>`;
}

/* The way so far is a vine: every level won is an open blossom, the next one is still a bud. */
const VINE = { width: 320, left: 8, right: 300, low: 35, high: 25 };
const PETAL = 'M0 -3C-7.500 -7 -7 -16.500 0 -18C7 -16.500 7.500 -7 0 -3Z';
const petals = (turn, cls) => Array.from({ length: 6 }, (_, i) => `<path class="${cls}" d="${PETAL}" transform="rotate(${turn + i * 60})"/>`).join('');

export function vineHtml(model) {
    const step = (VINE.right - VINE.left) / model.maxLevel;
    const spot = (n) => [VINE.left + step * n, n % 2 ? VINE.high : VINE.low];
    const parts = model.tiers.map((tier, i) => {
        const [x0, y0] = spot(i);
        const [x1, y1] = spot(i + 1);
        const grown = i < model.level ? 1 : i === model.level ? Math.max(0, Math.min(1, tier.fill || 0)) : 0;
        const d = `M${x0} ${y0}C${x0 + step / 2} ${y0} ${x1 - step / 2} ${y1} ${x1} ${y1}`;
        const up = i % 2 ? 1 : -1;
        const leaf = `<path class="skt-vine__leaf${grown > 0.5 ? ' is-green' : ''}" d="M0 0C3 -9 11 -11 17 -9C15 -2 8 3 0 0Z" transform="translate(${x0 + step / 2} ${(y0 + y1) / 2}) scale(1 ${-up})"/>`;
        const won = i < model.level;
        return {
            stem: `${leaf}<path class="skt-vine__stem" d="${d}"/>${grown ? `<path class="skt-vine__grown" d="${d}" pathLength="1" stroke-dasharray="${grown} 2"/>` : ''}`,
            head: `<g class="skt-vine__level${won ? ' is-won' : i === model.level ? ' is-next' : ''}" transform="translate(${x1} ${y1})">${won ? `${petals(30, 'skt-vine__petal is-back')}${petals(0, 'skt-vine__petal')}` : ''}<circle r="${won ? 9.5 : 10.5}"/><text y="4.600">${tier.level}</text></g>`
        };
    });
    return `<svg class="skt-vine" viewBox="0 0 ${VINE.width} 58" aria-hidden="true">${parts.map((p) => p.stem).join('')}${parts.map((p) => p.head).join('')}</svg>`;
}

function meterHtml(model, legend) {
    if (!model.hasPath) return '';
    const next = `<b>${formatPathStars(model.toNext)}</b> more ${escTree(stepWord(model, model.toNext))}`;
    const caption = model.isMax
        ? legend?.status === 'legend' ? 'Every level is won and the Legend Quest is done.'
            : legend?.status === 'open' ? 'Every level is won. One Legend Quest is left!'
                : 'Every level is won!'
        : model.level === 0 ? `${next} to reach level 1` : `${next} to become <b>${escTree(model.nextTitle)}</b>`;
    return `
        <section class="skt-meter${model.isMax ? ' is-full' : ''}" aria-label="Progress">
            <p class="skt-meter__top"><span><b>Level ${model.level}</b> of ${model.maxLevel}</span><span class="skt-meter__stars">${stepIcon(model)} ${formatPathStars(model.stars)} ${escTree(stepWord(model, model.stars))}</span></p>
            ${vineHtml(model)}
            <p class="skt-meter__next">${caption}</p>
        </section>`;
}

/** The blossom a skill (or the Legend Quest) sits in. */
export function blossomHtml(inner) {
    const ring = (turn, cls) => Array.from({ length: 8 }, (_, i) => `<path class="${cls}" d="M0 -20C-21 -28 -17 -57 0 -60C17 -57 21 -28 0 -20Z" transform="rotate(${turn + i * 45})"/>`).join('');
    return `<span class="skt-bloom"><svg viewBox="-62 -62 124 124" aria-hidden="true">${ring(22.5, 'skt-bloom__petal is-back')}${ring(0, 'skt-bloom__petal')}</svg><span class="skt-skill__orb">${inner}</span></span>`;
}

const branchOf = (model, id) => {
    for (const tier of model.tiers) {
        const branch = tier.branches.find((b) => b.id === id);
        if (branch) return { tier, branch };
    }
    return null;
};

function choiceHtml(tier, pick) {
    const picked = tier.branches.find((b) => b.id === pick);
    return `
        <section class="skt-card skt-choice" aria-label="Choose a skill">
            <h3 class="skt-card__title">Level ${tier.level}! Pick one skill</h3>
            <div class="skt-options" role="radiogroup" aria-label="Skills of level ${tier.level}">
                ${tier.branches.map((b) => `<button type="button" class="skt-option" role="radio" aria-checked="${b.id === pick}" data-pick="${escTree(b.id)}">
                    <span class="skt-option__orb">${skillIconHtml(b.id, 'skt-option__icon')}</span>
                    <span class="skt-option__words"><b>${escTree(b.name)}</b><span>${escTree(b.desc)}</span></span>
                    ${b.id === pick ? treeBit('check', 'skt-option__check') : ''}
                </button>`).join('')}
            </div>
            <button type="button" class="skt-go" data-awaken="${escTree(picked?.id || '')}" data-level-index="${tier.index}"${picked ? '' : ' disabled'}>${picked ? `Wake up ${escTree(picked.name)}` : 'Tap a skill first'}</button>
            <p class="skt-fine">The skill stays with the hero for good.</p>
        </section>`;
}

function skillHtml(model, tier, branch, canGoBack) {
    const chosen = tier.branches.find((b) => b.state === 'chosen');
    const where = {
        chosen: `${treeBit('check')} Awake. ${escTree(model.studentName)} has this skill.`,
        forsaken: `Level ${tier.level} went to ${escTree(chosen?.name || 'the other skill')}.`,
        waiting: 'Pick the skill of the level below first.',
        choosable: 'Ready to pick.',
        sealed: `Opens at level ${tier.level}, with ${tier.threshold} ${escTree(stepWord(model, tier.threshold))}.`
    }[branch.state];
    return `
        <section class="skt-card skt-skill is-${branch.state}" aria-label="${escTree(branch.name)}">
            ${blossomHtml(skillIconHtml(branch.id))}
            <h3 class="skt-card__title">${escTree(branch.name)}</h3>
            <p class="skt-skill__desc">${escTree(branch.desc)}</p>
            <p class="skt-skill__where">${where}</p>
            ${canGoBack ? '<button type="button" class="skt-back" data-back>Back to the choice</button>' : ''}
        </section>`;
}

/** What the page's card shows when nobody has pressed a skill: the choice, the Legend Quest, else the newest or the next skill. */
export function defaultSelection(model, legend = null) {
    if (!model.hasPath) return '';
    if (model.hasChoice) return 'choice';
    if (legend && (legend.status === 'open' || legend.status === 'legend')) return 'legend';
    const awake = [...model.tiers].reverse().find((t) => t.state === 'awakened');
    return (awake || model.tiers[0]).branches.find((b) => b.state === 'chosen')?.id || model.tiers[0].branches[0]?.id || '';
}

/** The one card on the hero's page. `selected`: 'choice', 'legend' or a skill's id. */
export function renderSkillCardHtml(model, { selected = '', pick = '', legendHtml = '' } = {}) {
    if (!model.hasPath) {
        return `
        <section class="skt-card skt-empty">
            <div class="skt-empty__classes" aria-hidden="true">${HERO_EMBLEM_NAMES.map((name) => heroEmblemHtml(name)).join('')}</div>
            <h3 class="skt-card__title">The tree is asleep</h3>
            <p>It wakes up when ${escTree(model.studentName) || 'the hero'} chooses a Hero Class. Then the right stars make it bloom.</p>
            <button type="button" class="skt-go" data-choose-class>Choose a Hero Class</button>
        </section>`;
    }
    const choosing = model.tiers.find((t) => t.state === 'choosing');
    if (selected === 'choice' && choosing) return choiceHtml(choosing, pick);
    if (selected === 'legend' && legendHtml) return `${legendHtml}${choosing ? '<button type="button" class="skt-back" data-back>Back to the choice</button>' : ''}`;
    const found = branchOf(model, selected);
    return found ? skillHtml(model, found.tier, found.branch, Boolean(choosing)) : '';
}

/* ---------- The tree ---------- */

const at = ([x, y]) => `left:${x}%;top:${y}%`;

function branchNodeHtml(branch, tier, spot, { selected, pick }) {
    const on = branch.id === selected || (branch.id === pick && branch.state === 'choosable');
    const state = { chosen: 'awake', choosable: 'ready to pick', forsaken: 'not chosen', waiting: 'waiting', sealed: `opens at level ${tier.level}` }[branch.state];
    return `
        <button type="button" class="skt-node skt-node--${branch.side} is-${branch.state}${on ? ' is-on' : ''}" style="${at(spot)};--i:${tier.index}" data-skill="${escTree(branch.id)}" data-level-index="${tier.index}" aria-label="${escTree(`${branch.name}, ${state}`)}">
            <span class="skt-orb"><span class="skt-orb__glow"></span>${skillIconHtml(branch.id)}${branch.state === 'chosen' ? treeBit('check', 'skt-orb__check') : ''}</span>
            <span class="skt-label"><b>${escTree(branch.name)}</b>${branch.state === 'forsaken' ? '' : `<span class="skt-gains">${gainsHtml(branch)}</span>`}</span>
        </button>`;
}

function tierHtml(tier, model, row, view) {
    const note = tier.state === 'sealed' ? `<span class="skt-seal__need">${tier.threshold} ${stepIcon(model)}</span>` : '';
    return `
        <li class="skt-tier is-${tier.state}" data-level="${tier.level}">
            ${tier.branches.map((b, i) => branchNodeHtml(b, tier, row[i % 2], view)).join('')}
            <div class="skt-seal" style="${at(row[2])}"><span class="skt-seal__num">${tier.level}</span><span class="skt-seal__title">${escTree(tier.title)}</span>${note}</div>
        </li>`;
}

const PETALS = Array.from({ length: 9 }, (_, i) => `<i style="left:${18 + (i * 37) % 66}%;top:${12 + (i * 23) % 42}%;--t:${9 + (i * 5) % 7}s;--w:${-((i * 3.7) % 13).toFixed(1)}s;--x:${(i % 2 ? 1 : -1) * (30 + (i * 17) % 50)}px"></i>`).join('');

export const skillTreeBloom = (model) => {
    if (!model.hasPath) return 0;
    const next = model.tiers[model.bloomLevels];
    return treeBloom(model.maxLevel, model.bloomLevels, next ? next.fill : 0);
};

/**
 * The whole window except its painted land and the close button.
 * `view`: { selected, pick, avatar, legendHtml, bloom } (bloom: start from another height and let the page move it).
 */
export function renderSkillTreeStage(model, { legend = null, ...view } = {}) {
    const selected = view.selected ?? defaultSelection(model, legend);
    const state = { ...view, selected };
    const rows = treeRows(model.maxLevel || 5);
    const crownState = legend?.status || 'hidden';
    const crown = !model.hasPath || crownState === 'hidden' ? '' : `
            <button type="button" class="skt-crown is-${crownState}${selected === 'legend' ? ' is-on' : ''}" style="${at(TREE_TOP)}" data-legend-open aria-label="Legend Quest, ${{ locked: 'opens when every skill is awake', open: 'open', legend: 'done' }[crownState]}">
                <span class="skt-crown__glow"></span>${treeBit(crownState === 'locked' ? 'crownAsleep' : 'crown')}
                <span class="skt-crown__name">${escTree(crownState === 'legend' ? legend.quest.legend : 'Legend Quest')}</span>
            </button>`;
    return `
        <aside class="skt-page" id="skill-tree-content">
            ${headHtml(model, legend, view)}
            ${meterHtml(model, legend)}
            <div id="skt-card" class="skt-card-slot" aria-live="polite">${renderSkillCardHtml(model, state)}</div>
        </aside>
        <div class="skt-scene${selected === 'choice' ? ' is-choosing' : ''}">
            <div class="skt-canvas">
                <span class="skt-halo" aria-hidden="true"></span>
                ${treeArtHtml(model.hasPath ? model.heroClass : '', view.bloom ?? skillTreeBloom(model))}
                <div class="skt-petals" aria-hidden="true">${model.bloomLevels > 0 ? PETALS : ''}</div>
                ${model.hasPath ? `<ol class="skt-tiers">${model.tiers.map((t, i) => tierHtml(t, model, rows[i], state)).join('')}</ol>` : ''}
                ${crown}
            </div>
        </div>`;
}

/** Petals and light for the moment a skill wakes up (places are fixed, so nothing is measured). */
export function renderAwakenBurstHtml(count = 14) {
    const sparks = Array.from({ length: count }, (_, i) => {
        const angle = Math.round((360 / count) * i);
        const dist = 70 + ((i * 37) % 55);
        return `<span class="skt-burst__petal${i % 3 ? '' : ' is-star'}" style="--a:${angle}deg;--d:${dist}px;--w:${(i % 4) * 40}ms"></span>`;
    }).join('');
    return `<span class="skt-burst" aria-hidden="true"><span class="skt-burst__ring"></span><span class="skt-burst__ring skt-burst__ring--2"></span>${sparks}</span>`;
}
