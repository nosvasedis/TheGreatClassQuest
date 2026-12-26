// ui/modals/heroClassView.mjs: everything the class window shows, as markup (no DOM, no saving).
// Every class has its own Hero Tree: reading a class wakes its tree beside the cards. The welcome after the
// choice and the page of a hero who has no change left stand by the same tree.
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getHeroPathUnit, HERO_SKILL_TREE } from '../../features/heroSkillTree.js';
import { TRAINING_HERO } from '../../features/heroClassNames.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';
import { heroEmblemHtml } from '../heroEmblems.mjs';
import { heroRankBadgeHtml } from '../heroRankBadge.mjs';
import { skillIconHtml } from '../skillIcons.mjs';
import { treeArtHtml, treeBloom } from '../heroTree.mjs';

export const CLASS_NAMES = Object.keys(HERO_CLASSES);

const MOTTOS = {
    Guardian: 'Stands tall and keeps every friend safe.',
    Sage: 'Dreams up ideas nobody has seen before.',
    Paladin: 'Leads the guild, shoulder to shoulder.',
    Artificer: 'Builds greatness one careful step at a time.',
    Scholar: 'Turns every trial into treasure.',
    [TRAINING_HERO]: 'First onto every field in the Training Grounds.',
    Nomad: 'Always finds the way back to the quest.',
    Patron: 'Grows stronger by giving to others.'
};
// What the child does to grow, short enough for a card.
const GROWS_BY = {
    Guardian: 'Respect',
    Sage: 'Creativity',
    Paladin: 'Teamwork',
    Artificer: 'Focus',
    Scholar: 'Trial results',
    [TRAINING_HERO]: 'Training Grounds',
    Nomad: 'Coming back',
    Patron: 'Giving'
};

export const aOrAn = (word) => (/^[AEIOU]/i.test(word) ? 'an' : 'a');
export const classTint = (name) => (HERO_CLASSES[name] ? `--hcp-aura:${HERO_CLASSES[name].theme.accent}` : '');

function faceHtml({ id, name, avatar }) {
    return avatar
        ? `<span class="hcp-face"><img src="${esc(avatar)}" alt="" decoding="async"></span>`
        : `<span class="hcp-face"${heroFaceAttr(id)}>${esc(String(name || '?').trim().charAt(0).toUpperCase())}</span>`;
}

function cardHtml(name, held, i) {
    return `<button type="button" class="hcp-card" role="option" aria-selected="false" data-class="${name}" style="${classTint(name)};--i:${i}">
            <span class="hcp-card__glow">${heroEmblemHtml(name, 'hcp-card__emblem')}</span>
            <span class="hcp-card__name">${name}</span>
            <span class="hcp-card__by">${esc(GROWS_BY[name])}</span>
            ${name === held ? '<span class="hcp-card__held">Now</span>' : ''}
        </button>`;
}

const ranksHtml = (name, reached = 0) => {
    const titles = HERO_SKILL_TREE[name]?.titles || [];
    return `<ol class="hcp-ranks">${titles.map((title, i) => `<li${reached && i + 1 > reached ? ' class="is-ahead"' : ''}>${heroRankBadgeHtml({ cls: name, level: i + 1, maxLevel: titles.length })}<span>${esc(title)}</span></li>`).join('')}</ol>`;
};

const gainsHtml = (name) => `<ul class="hcp-gains">
            <li><b>Grows with</b> ${esc(getHeroPathUnit(name).many)}</li>
            <li><b>Reward</b> ${esc(HERO_CLASSES[name].desc)}</li>
        </ul>`;

function firstSkillsHtml(name) {
    const two = (HERO_SKILL_TREE[name]?.levels?.[0]?.branches || []).slice(0, 2);
    if (two.length < 2) return '';
    return `<p class="hcp-first"><b>First skill</b> ${two.map((s) => `<span>${skillIconHtml(s.id)}${esc(s.name)}</span>`).join(' or ')}</p>`;
}

/** The right side while choosing: the tree of the class being read, or the sleeping one. */
export function classReadingHtml(name) {
    if (!HERO_CLASSES[name]) {
        return `<div class="hcp-tree">${treeArtHtml('', 0)}</div>
            <div class="hcp-paper hcp-paper--empty"><p class="hcp-paper__name">Every class has its own tree.</p><p>Tap a class to wake it up.</p></div>`;
    }
    return `<div class="hcp-tree">${treeArtHtml(name, 0)}</div>
        <div class="hcp-paper">
            <h3 class="hcp-paper__name">${heroEmblemHtml(name)}${name}</h3>
            <p class="hcp-paper__motto">${esc(MOTTOS[name])}</p>
            ${gainsHtml(name)}
            ${firstSkillsHtml(name)}
            <p class="hcp-paper__lead">Ranks to reach</p>
            ${ranksHtml(name)}
        </div>`;
}

export function classChoiceHtml(hero, { held = null, note = '' } = {}) {
    return `<div class="hcp-choose">
            <header class="hcp-head">
                ${faceHtml(hero)}
                <div><h2 id="hcp-title" class="hcp-title">Choose a Hero Class</h2><p class="hcp-for">for <b>${esc(hero.name)}</b></p></div>
            </header>
            ${note ? `<p class="hcp-note" role="status">${esc(note)}</p>` : ''}
            <div class="hcp-cards" role="listbox" aria-label="Hero Classes">${CLASS_NAMES.map((name, i) => cardHtml(name, held, i)).join('')}</div>
            <footer class="hcp-foot">
                <button type="button" class="hcp-btn hcp-btn--plain" data-hcp="close">Not yet</button>
                <button type="button" class="hcp-btn hcp-btn--gold" data-hcp="choose" disabled>Choose a class</button>
            </footer>
        </div>
        <div class="hcp-reading" aria-live="polite">${classReadingHtml(null)}</div>`;
}

/** The welcome after the choice, or (settled) the page of a hero who has used both changes of the year. */
export function classWelcomeHtml(hero, name, { settled = false, level = 0 } = {}) {
    const levels = HERO_SKILL_TREE[name]?.titles?.length || 5;
    return `<div class="hcp-welcome">
            <div class="hcp-tree">${treeArtHtml(name, settled ? treeBloom(levels, level) : 0)}</div>
            ${settled ? '' : `<div class="hcp-petals" aria-hidden="true">${'<i></i>'.repeat(14)}</div>`}
            <div class="hcp-words">
                <span class="hcp-big">${heroEmblemHtml(name)}${faceHtml(hero)}</span>
                <h2 id="hcp-title" class="hcp-welcome__name">${esc(hero.name)}</h2>
                <p class="hcp-welcome__is">${settled ? 'is' : 'is now'} ${aOrAn(name)} <b>${name}</b>${settled ? '' : '!'}</p>
                <div class="hcp-paper">
                    <p class="hcp-paper__motto">${esc(MOTTOS[name])}</p>
                    ${gainsHtml(name)}
                    <p class="hcp-paper__lead">${settled && level ? 'Ranks reached' : 'Ranks to reach'}</p>
                    ${ranksHtml(name, settled ? level || -1 : 0)}
                    ${settled ? '<p class="hcp-paper__lock">Both class changes of this school year are used. A new school year brings two more.</p>' : ''}
                </div>
                <button type="button" class="hcp-btn hcp-btn--gold" data-hcp="close">${settled ? 'Close' : "Let's go!"}</button>
            </div>
        </div>`;
}
