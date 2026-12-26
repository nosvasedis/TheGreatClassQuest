/**
 * The page of the Party Book that lies open beside a class's campfire. On top a painted view of the realm they have
 * come to, with their road of the month running through it; under it what they have collected, their rank, their runes
 * and their seals. The fire shows who they are and the sign says where they stand, so neither is repeated here.
 * Pure markup from the words of partyBook.mjs#partyCardModel; travelBook.js hangs the painting. Styles: styles/quest_camp.css.
 */
import { classIconSvg } from '../../../ui/classIcons/index.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { powerIconHtml } from '../../../ui/powerIcons.mjs';
import { goldCoinHtml } from '../../../utils/goldCoin.js';
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from '../../questArt/questCrests.mjs';
import { rankCrestSvg } from '../../questRankCrest.mjs';
import { QUEST_ROAD_STOPS, formatQuestStars } from '../../teamQuestRace.mjs';
import { partySealsHtml } from '../partyBook.mjs';
import { PLACE_ICONS, runeStone } from '../places/placeIcons.mjs';

const POWERS = new Set(['teamwork', 'creativity', 'respect', 'focus']);
const NOTE_ICONS = { strength: '💪', diary: '📖', pathfinder: '🧭', goal: '📅' };
const SKILL_ICONS = { scholar_s_bonus: '📜', story_weaver: '🖋️', vanishing_hoard: '🔮', torn_map: '🗺️', round_table: '🛡️' };
const STOPS = [{ id: 'bronze', progress: 0 }, ...QUEST_ROAD_STOPS];
const arrow = (way) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way < 0 ? 'M14.5 5 8 12l6.5 7' : 'M9.5 5 16 12l-6.5 7'}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** "Rune of the Four Virtues" stands under its own stone. */
const runeName = (name) => String(name || '').replace(/^Rune of (the )?/i, '').replace(/^The (?=Guardian)/, '');
const artOf = (note) => (note.id === 'gold' || note.id === 'spoils' ? goldCoinHtml() : note.id === 'strength' && POWERS.has(note.power) ? powerIconHtml(note.power, '') : classIconSvg(SKILL_ICONS[note.power] || NOTE_ICONS[note.id] || '⭐') || PLACE_ICONS.star);

function roadHtml(model) {
    const at = Math.min(100, Math.max(0, model.pct));
    return `<div class="tv-page-camp__road" style="--p:${at.toFixed(2)}" role="img" aria-label="How far they are this month"><span class="tv-page-camp__way"><i></i></span>
        ${STOPS.map((stop) => `<span class="tv-page-camp__stop${at >= stop.progress ? ' is-reached' : ''}" style="left:${stop.progress}%"><img src="${stop.progress >= 100 ? PORTAL_SWIRL.open : REALM_CRESTS[stop.id] || REALM_CRESTS.crystal}" alt="" draggable="false">${model.arrived?.[stop.id] ? `<small>${esc(model.arrived[stop.id])}</small>` : ''}</span>`).join('')}
        <span class="tv-page-camp__walker"><span>${classLogoHtml(model.logo)}</span></span></div>`;
}

/** `many`: other classes to turn to. `quiet`: the youngest league, where no page compares. `cloth`: the class's colour, 0–5. */
export function campPageHtml(model, { many = false, quiet = false, cloth = 0 } = {}) {
    const { portal, inside, id } = model;
    const facts = [
        [PLACE_ICONS.star, model.starsDisplay, `of ${formatQuestStars(model.goal)} stars`],
        [PLACE_ICONS.up, `+${formatQuestStars(model.weeklyStars)}`, 'this week'],
        ...model.notes.map((note) => [artOf(note), String(note.big || '').replace('★', ''), note.text])
    ];
    const runes = portal?.runes || []; const lit = (rune) => inside || rune.met;
    const line = model.promoted || model.note || (quiet ? '' : model.raceLine);
    const round = (attrs, label, art) => `<button type="button" class="tv-page-camp__round" ${attrs} aria-label="${label}">${art}</button>`;
    return `
        <article class="tv-page-camp tv-page-camp--${model.placeId}" data-party-book data-cloth="${cloth}">
            <span class="tv-page-camp__mark" aria-hidden="true"></span>
            <div class="tv-page-camp__view"><span class="tv-page-camp__paint" data-book-view="${model.placeId}" aria-hidden="true"></span>
                <header><h3><span>This month</span>${quiet ? '' : `<strong>${model.percent}%</strong>`}</h3>
                    ${many ? round('data-book-turn="-1"', 'The class before', arrow(-1)) + round('data-book-turn="1"', 'The next class', arrow(1)) : ''}
                    ${round('data-book-close', 'Close the Party Book', PLACE_ICONS.close)}</header>
                ${roadHtml(model)}</div>
            <ul class="tv-page-camp__facts">${facts.map(([art, big, words]) => `<li><span class="tv-page-camp__icon" aria-hidden="true">${art}</span><span>${big ? `<b>${esc(big)}</b>` : ''}${esc(words)}</span></li>`).join('')}</ul>
            <div class="tv-page-camp__honours"><p class="tv-page-camp__rank">${rankCrestSvg(model.displayLevel, { className: 'tv-page-camp__crest' })}<span><b>${esc(model.rank.title)}</b>Level ${model.displayLevel}</span></p>
                ${runes.length ? `<ul class="tv-page-camp__runes" aria-label="Portal runes">${runes.map((rune) => `<li class="${lit(rune) ? 'is-lit' : ''}">${runeStone(rune.id, lit(rune))}<span>${esc(runeName(rune.name))}<span class="sr-only">${lit(rune) ? ', lit' : ', still asleep'}</span></span></li>`).join('')}</ul>` : ''}</div>
            <footer>${line ? `<p class="tv-page-camp__line">${esc(line)}</p>` : ''}${partySealsHtml(model.seals, id, 'tv-page-camp__seals')}
                ${model.canFaceGuardian ? `<button type="button" class="tv-page-camp__go" data-face-guardian="${esc(id)}">Face the Portal Guardian</button>` : ''}
                ${inside ? `<button type="button" class="tv-page-camp__go" data-portal-story="${esc(id)}">Watch them step through</button>` : ''}</footer>
        </article>`;
}
