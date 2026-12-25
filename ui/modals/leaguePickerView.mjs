// ui/modals/leaguePickerView.mjs
// Pure markup of the Quest League picker: seven silk banners over the village, one per league, let
// down from the race header (ui/modals/leagueSheet.js moves it, styles/league_controls.css paints it).
// A banner carries the league's own sign and the classes that race there; a league without classes
// hangs rolled up. No app state, so league-controls-preview.js draws exactly what the app draws.
import { escapeHtml } from '../../utils/html.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import { leagueSignHtml } from '../../features/questArt/leagueSigns.mjs';

// The leagues in age order, in the four stages of a hero's journey (QUEST_LEAGUE_DEFINITIONS' ageCategory).
export const LEAGUE_PICKER_STAGES = [
    { key: 'early', title: 'Little Explorers' },
    { key: 'junior', title: 'Junior Adventurers' },
    { key: 'mid', title: 'Pathfinders' },
    { key: 'senior', title: 'Champions' }
];

/** Faces of classes on one banner before "+N" takes the last place. */
export const BANNER_ROOM = 4;

/** "League A", "Junior B": a bare letter needs the word beside it. */
export const leagueWords = (name) => (String(name).length <= 2 ? `League ${name}` : String(name));

/** The classes of one league, the teacher's own first, cut to the room on a banner. */
export function bannerParties(classes, league, mine, room = BANNER_ROOM) {
    const all = classes.filter((c) => c?.questLevel === league)
        .sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)) || String(a.name || '').localeCompare(String(b.name || '')));
    const shown = all.length > room ? all.slice(0, room - 1) : all;
    return {
        shown: shown.map((c) => ({ id: c.id, name: c.name || 'Class', logo: c.logo, mine: mine.has(c.id) })),
        more: all.length - shown.length,
        count: all.length,
        own: all.filter((c) => mine.has(c.id)).length
    };
}

/** The class in the header and its league; while peeking, the way back. */
export function leaguePickerFollowHtml({ activeClass, peeking }) {
    if (!activeClass && !peeking) return '';
    const face = activeClass ? `<span class="lp-face is-mine" aria-hidden="true">${classLogoHtml(activeClass.logo)}</span>` : '';
    if (peeking) {
        return `<button type="button" class="league-match-active-btn lp-home">${face}<span>${activeClass ? `Back to ${escapeHtml(activeClass.name)}` : 'Back to my league'}</span></button>`;
    }
    return `<p class="lp-follow">${face}<span><b>${escapeHtml(activeClass.name)}</b> races in ${escapeHtml(leagueWords(activeClass.questLevel || 'no league yet'))}</span></p>`;
}

// The silk: straight at the pole, drawn to a point below. Rolled: a short cloth with its roll at the hem.
const CLOTH = 'M1 0H99V123Q73 128 50 149Q27 128 1 123Z';
const TRIM = 'M7 0V117Q30 122 50 140.500Q70 122 93 117V0';
const clothSvg = (theme) => `<svg class="lp-silk" viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <linearGradient id="lp-silk-${theme}" x1="0" x2="0" y1="0" y2="1"><stop class="lp-silk__light" offset="0"/><stop class="lp-silk__deep" offset=".72"/></linearGradient>
                <path d="${CLOTH}" fill="url(#lp-silk-${theme})"/><path class="lp-silk__folds" d="${CLOTH}"/><path class="lp-silk__trim" d="${TRIM}" vector-effect="non-scaling-stroke"/></svg>`;

/** One league's banner. */
export function leaguePickerCardHtml(definition, index, { currentLeague, classes, mine }) {
    const age = String(definition.ageGroup || '').replace('-', '–');
    const { shown, more, count, own } = bannerParties(classes, definition.name, mine);
    const isCurrent = definition.name === currentLeague;
    const words = count ? `${count} ${count === 1 ? 'class' : 'classes'}` : 'No classes yet';
    const label = `${leagueWords(definition.name)}, ages ${age}, ${words.toLowerCase()}${own ? `, ${own} yours` : ''}${isCurrent ? ', showing now' : ''}`;
    const faces = shown.map((c) => `<span class="lp-face${c.mine ? ' is-mine' : ''}" title="${escapeHtml(c.name)}${c.mine ? ' (yours)' : ''}">${classLogoHtml(c.logo)}</span>`).join('')
        + (more ? `<span class="lp-face lp-face--more">+${more}</span>` : '');
    return `<button type="button"
            class="league-select-btn lp-banner lp-banner--${definition.pickerTheme}${isCurrent ? ' is-current' : ''}${count ? '' : ' is-empty'}"
            style="--i:${index}" data-league="${escapeHtml(definition.name)}" aria-pressed="${isCurrent}" aria-label="${escapeHtml(label)}">
            <span class="lp-banner__pole" aria-hidden="true"></span>
            <span class="lp-banner__hang">
                ${count ? clothSvg(definition.pickerTheme) : '<span class="lp-rolled" aria-hidden="true"></span>'}
                <span class="lp-medal" aria-hidden="true">${leagueSignHtml(definition.pickerIcon)}</span>
                <span class="lp-banner__name">${escapeHtml(definition.name)}</span>
                <span class="lp-banner__age">Ages ${age}</span>
                ${count ? `<span class="lp-banner__faces" aria-hidden="true">${faces}</span>` : ''}
                <span class="lp-banner__count">${words}</span>
            </span>
            ${isCurrent ? '<span class="lp-banner__now">Showing now</span>' : ''}
        </button>`;
}

/**
 * All the banners, standing in their four stages.
 * @param {{ definitions: object[], currentLeague: string|null, classes: object[], mine: Set<string> }} model
 *   classes = every class of the school, mine = the ids of the teacher's own.
 */
export function renderLeaguePickerHtml({ definitions, currentLeague, classes, mine }) {
    let order = 0;
    return LEAGUE_PICKER_STAGES.map((stage) => {
        const leagues = definitions.filter((d) => d.ageCategory === stage.key);
        if (!leagues.length) return '';
        const banners = leagues.map((d) => leaguePickerCardHtml(d, order++, { currentLeague, classes, mine })).join('');
        return `<section class="lp-stage" style="--n:${leagues.length}" aria-label="${stage.title}">
                <div class="lp-stage__banners">${banners}</div>
                <h3 class="lp-stage__sign">${stage.title}</h3>
            </section>`;
    }).join('');
}
