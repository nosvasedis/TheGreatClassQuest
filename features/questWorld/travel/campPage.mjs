/**
 * The page of the Party Book that lies open beside a class's campfire: its road of the month, what it has done, its
 * runes, its seals. The fire shows who they are and the sign says where they stand, so neither is repeated here.
 * Pure markup from the words of partyBook.mjs#partyCardModel. Styles: styles/quest_camp.css.
 */
import { classIconSvg } from '../../../ui/classIcons/index.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { powerIconHtml } from '../../../ui/powerIcons.mjs';
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from '../../questArt/questCrests.mjs';
import { rankCrestSvg } from '../../questRankCrest.mjs';
import { QUEST_ROAD_STOPS, formatQuestStars } from '../../teamQuestRace.mjs';
import { partySealsHtml } from '../partyBook.mjs';

const POWERS = new Set(['teamwork', 'creativity', 'respect', 'focus']);
const NOTE_ICONS = { strength: '💪', diary: '📖', gold: '🪙', pathfinder: '🧭', goal: '📅', spoils: '🎁' };
const SKILL_ICONS = { scholar_s_bonus: '📜', story_weaver: '🖋️', vanishing_hoard: '🔮', torn_map: '🗺️', round_table: '🛡️' };
const icon = (name) => `<span class="tv-page-camp__icon" aria-hidden="true">${classIconSvg(name) || ''}</span>`;
const STOPS = [{ id: 'bronze', progress: 0 }, ...QUEST_ROAD_STOPS];
const arrow = (way) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way < 0 ? 'M14.5 5 8 12l6.5 7' : 'M9.5 5 16 12l-6.5 7'}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** "Rune of the Four Virtues" stands under the words "Portal runes". */
const runeName = (name) => String(name || '').replace(/^Rune of (the )?/i, '').replace(/^The (?=Guardian)/, '');

function roadHtml(model) {
    const at = Math.min(100, Math.max(0, model.pct));
    return `<div class="tv-page-camp__road" style="--p:${at.toFixed(2)}" role="img" aria-label="How far they are this month"><span class="tv-page-camp__way"><i></i></span>
        ${STOPS.map((stop) => `<span class="tv-page-camp__stop${at >= stop.progress ? ' is-reached' : ''}" style="left:${stop.progress}%"><img src="${stop.progress >= 100 ? PORTAL_SWIRL.open : REALM_CRESTS[stop.id] || REALM_CRESTS.crystal}" alt="" draggable="false">${model.arrived?.[stop.id] ? `<small>${esc(model.arrived[stop.id])}</small>` : ''}</span>`).join('')}
        <span class="tv-page-camp__walker"><span>${classLogoHtml(model.logo)}</span></span></div>`;
}

/** `many`: other classes to turn to. `quiet`: the youngest league, where no page compares. */
export function campPageHtml(model, { many = false, quiet = false } = {}) {
    const { portal, inside, id } = model;
    const facts = [
        [icon('⭐'), `<b>${esc(model.starsDisplay)}</b> of ${formatQuestStars(model.goal)} stars`],
        [icon('🔥'), `<b>+${formatQuestStars(model.weeklyStars)}</b> this week`],
        ...model.notes.map((note) => [note.id === 'strength' && POWERS.has(note.power) ? `<span class="tv-page-camp__icon" aria-hidden="true">${powerIconHtml(note.power, '')}</span>` : icon(SKILL_ICONS[note.power] || NOTE_ICONS[note.id] || '⭐'), `${note.big ? `<b>${esc(note.big)}</b> ` : ''}${esc(note.text)}`]),
        [`<span class="tv-page-camp__icon" aria-hidden="true">${rankCrestSvg(model.displayLevel, { className: 'tv-page-camp__crest' })}</span>`, `<b>${esc(model.rank.title)}</b>, Level ${model.displayLevel}`]
    ];
    const runes = portal?.runes || []; const lit = (rune) => inside || rune.met;
    const line = model.promoted || model.note || (quiet ? '' : model.raceLine);
    return `
        <article class="tv-page-camp tv-page-camp--${model.placeId}" data-party-book>
            <header><h3>This month</h3>${quiet ? '' : `<strong>${model.percent}%</strong>`}
                ${many ? `<button type="button" class="tv-page-camp__round" data-book-turn="-1" aria-label="The class before">${arrow(-1)}</button><button type="button" class="tv-page-camp__round" data-book-turn="1" aria-label="The next class">${arrow(1)}</button>` : ''}
                <button type="button" class="tv-page-camp__round" data-book-close aria-label="Close the Party Book"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></button></header>
            ${roadHtml(model)}
            <ul class="tv-page-camp__facts">${facts.map(([art, words]) => `<li>${art}<span>${words}</span></li>`).join('')}</ul>
            ${runes.length ? `<p class="tv-page-camp__runes"><span>Portal runes</span>${runes.map((rune) => `<span class="tv-page-camp__rune${lit(rune) ? ' is-lit' : ''}"><i aria-hidden="true"></i>${esc(runeName(rune.name))}<span class="sr-only">${lit(rune) ? ', lit' : ', still asleep'}</span></span>`).join('')}</p>` : ''}
            <footer>${line ? `<p class="tv-page-camp__line">${esc(line)}</p>` : ''}${partySealsHtml(model.seals, id, 'tv-page-camp__seals')}
                ${model.canFaceGuardian ? `<button type="button" class="tv-page-camp__go" data-face-guardian="${esc(id)}">Face the Portal Guardian</button>` : ''}
                ${inside ? `<button type="button" class="tv-page-camp__go" data-portal-story="${esc(id)}">Watch them step through</button>` : ''}</footer>
        </article>`;
}
