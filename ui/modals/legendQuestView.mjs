// ui/modals/legendQuestView.mjs: HTML for the Legend Quest at the top of the Skill Tree.
// Pure: state comes from features/legendQuestCore.mjs; ui/modals/skillTree.js wires the buttons.
// Styles: styles/skill_tree.css (.skt-legend, .skt-born).

import { escTree, treeBit } from './skillTreeView.mjs';
import { formatLegendDay } from '../../features/legendQuestCore.mjs';
import { charmHtml } from '../../features/homeCharms.mjs';

function stepsHtml(legend) {
    return Array.from({ length: legend.stepsNeeded }, (_, i) => {
        const day = legend.steps[i];
        return `<li class="skt-step${day ? ' is-lit' : ''}">${day ? charmHtml('star', { cls: 'skt-bit' }) : `<span class="skt-step__num">${i + 1}</span>`}<small>${day ? escTree(formatLegendDay(day)) : 'A lesson'}</small></li>`;
    }).join('');
}

function actionsHtml(legend) {
    if (legend.status !== 'open') return '';
    const mark = legend.canMark
        ? `<button type="button" class="skt-go" data-legend="mark">${escTree(legend.quest.stepLabel)} today</button>`
        : `<p class="skt-skill__where">${treeBit('check')} Marked for today. The next one waits for another lesson.</p>`;
    return `${mark}${legend.steps.length ? '<button type="button" class="skt-back" data-legend="undo">Undo the last step</button>' : ''}`;
}

/** The Legend Quest's card on the hero's page. */
export function renderLegendCardHtml(legend, model) {
    if (!legend || legend.status === 'hidden') return '';
    const q = legend.quest;
    const note = {
        locked: `When all ${model.maxLevel} skills are awake, the ${escTree(model.heroClass)} Legend Quest opens here.`,
        open: `${escTree(q.task)} Do it in <b>${legend.stepsNeeded} different lessons</b>.`,
        legend: `${escTree(model.studentName)} is a <b>${escTree(q.legend)}</b>. The title shines in gold on the Hero's Challenge and on the certificate.`
    }[legend.status];
    return `
        <section class="skt-card skt-legend is-${legend.status}" aria-label="Legend Quest">
            <span class="skt-skill__orb">${treeBit(legend.status === 'locked' ? 'crownAsleep' : 'crown')}</span>
            <h3 class="skt-card__title">${escTree(legend.status === 'legend' ? q.legend : q.quest)}</h3>
            <p class="skt-skill__desc">${note}</p>
            ${legend.status === 'locked' ? '' : `<ol class="skt-steps" aria-label="${legend.steps.length} of ${legend.stepsNeeded} steps done">${stepsHtml(legend)}</ol>`}
            ${actionsHtml(legend)}
        </section>`;
}

/** The moment the quest is fulfilled. */
export function renderLegendBornHtml(legend, model) {
    const q = legend.quest;
    const petals = Array.from({ length: 20 }, (_, i) =>
        `<span class="skt-burst__petal${i % 2 ? '' : ' is-star'}" style="--a:${i * 18}deg;--d:${110 + ((i * 29) % 90)}px;--w:${(i % 5) * 60}ms"></span>`).join('');
    return `
        <div class="skt-born__card" role="dialog" aria-modal="true" aria-labelledby="skt-born-title">
            <div class="skt-born__crown" aria-hidden="true"><span class="skt-born__rays"></span><span class="skt-burst">${petals}</span>${treeBit('crown')}</div>
            <p class="skt-born__lead">A legend is born</p>
            <h3 id="skt-born-title" class="skt-born__title">${escTree(q.legend)}</h3>
            <p><b>${escTree(model.studentName)}</b> has finished the Legend Quest: ${escTree(q.quest)}. From today the title shines in gold.</p>
            <button type="button" class="skt-go" data-born-ok>Hooray!</button>
        </div>`;
}
