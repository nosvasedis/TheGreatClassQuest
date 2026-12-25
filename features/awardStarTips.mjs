// The three star badges of a hero's cloud open three little skies: Today is a sunrise (the sun climbs
// with today's stars), Month a moonlit evening (four columns of light, one for each virtue) and Total
// deep space (a comet flies as far as this month's part of the year).
// Pure markup; award.js gathers the numbers, ui/awardRollTip.js shows the card.
// Styles: styles/award_star_tips.css (class prefix `asky-`).
import { AWARD_VIRTUES, formatAwardStars } from './awardCloudCard.mjs';
import { charmHtml } from '../ui/awardCharms.mjs';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';
import { GOLD_COIN_HTML } from '../utils/goldCoin.js';

const VIRTUE_COLORS = { teamwork: '#7c3aed', creativity: '#db2777', respect: '#059669', focus: '#d97706' };

/** Award log reasons as people say them. */
export const AWARD_REASON_NAMES = {
    teamwork: 'Teamwork', creativity: 'Creativity', respect: 'Respect', focus: 'Focus',
    welcome_back: 'Welcome Back', story_weaver: 'Story Weavers', vanishing_hoard: 'Vanishing Hoard', torn_map: 'Torn Map',
    round_table: 'Round Table', scholar_s_bonus: 'Scholar\u2019s Bonus', teacher_boon: 'Teacher Boon', peer_boon: 'Hero\u2019s Boon',
    pathfinder_map: 'Pathfinder\u2019s Map', quiz_of_the_week: 'Quiz of the Week', wheel_fortune: 'Fortune\u2019s Wheel',
    wheel_curse: 'Fortune\u2019s Wheel', excellence: 'Excellence', special_quest: 'Special Quest', quiet_dragon: 'The Quiet Dragon',
    showdown: 'Showdown Arena', ember_oath: 'Ember Oath kept', correction: 'Correction'
};

const stars = (n) => esc(formatAwardStars(n));
const signed = (n) => `${Number(n) > 0 ? '+' : ''}${stars(n)}`;
const starWord = (n) => (Number(n) === 1 ? 'star' : 'stars');

/** The hero's round portrait, or their initial (`data-initial` is the fallback for a broken picture). */
export function tipFaceHtml(name, avatar) {
    const initial = esc(String(name || '?').charAt(0));
    return avatar
        ? `<img class="asky-face" data-initial="${initial}" src="${esc(avatar)}" alt="">`
        : `<span class="asky-face asky-face--initial">${initial}</span>`;
}

/** The whole card: a window of sky, the hero's ribbon across its sill, then the page below. */
function skyCard(kind, data, { scene, count, page, vars = '', cls = '' }) {
    return `<span class="asky asky--${kind}${cls ? ` ${cls}` : ''}"${vars ? ` style="${vars}"` : ''}>`
        + `<span class="asky-window"><span class="asky-scene" aria-hidden="true">${scene}</span>${count}</span>`
        + `<span class="asky-name">${tipFaceHtml(data.name, data.avatar)}<b>${esc(data.name || '?')}</b></span>`
        + `<span class="asky-page">${page}</span></span>`;
}

const countHtml = (n, label) => `<span class="asky-count"><b>${stars(n)}</b><small>${label}</small></span>`;
const wordHtml = (word) => `<span class="asky-count asky-count--word"><b>${word}</b></span>`;
const lineHtml = (charm, words, cls = '') => `<span class="asky-line${cls ? ` ${cls}` : ''}">${charmHtml(charm)}<span>${words}</span></span>`;
const sealHtml = () => `<span class="asky-wax">${charmHtml('crown')}</span>`;

function reasonChips(reasons = []) {
    return reasons.map(({ reason, stars: n }) => {
        const virtue = AWARD_VIRTUES.find((v) => v.key === reason);
        return `<span class="asky-chip" style="--v:${VIRTUE_COLORS[virtue?.key] || '#4f56b8'}">${virtue ? powerIconHtml(virtue.key) : charmHtml('star')}`
            + `${esc(AWARD_REASON_NAMES[reason] || reason)}<b>${signed(n)}</b></span>`;
    }).join('');
}

function ordinal(n) {
    const tens = n % 100;
    return `${n}${tens > 10 && tens < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
}

function rankHtml(rank) {
    if (!rank?.place) return '';
    return `<span class="asky-rank" data-place="${rank.place <= 3 ? rank.place : 'more'}"><b>${ordinal(rank.place)}</b><small>of ${rank.of} in class</small></span>`;
}

/**
 * The Today badge.
 * data: { name, avatar, status, today: {stars, reasons: [{reason, stars}]},
 *   lastLesson: { date, away, stars, reasons, loading } | null }
 */
export function buildAwardTodayTipHtml(data = {}) {
    const today = Number(data.today?.stars) || 0;
    const away = data.status === 'away';
    const sockets = [1, 2, 3].map((n) => `<i class="asky-socket${today >= n ? ' is-lit' : ''}" style="--i:${n}"></i>`).join('');
    let page = '';
    if (away) page = lineHtml('raincloud', 'The sun waits for the next lesson');
    else if (today > 0) page = `<span class="asky-chips">${reasonChips(data.today.reasons)}</span>`;
    else if (data.status === 'returning') page = lineHtml('suncloud', 'Back from an absence: welcome them!');
    else page = lineHtml('hourglass', 'The first star lifts the sun');

    const last = data.lastLesson;
    if (last) {
        let was;
        if (last.loading) was = lineHtml('feather', 'Opening the log…', 'is-soft');
        else if (last.away) was = lineHtml('raincloud', 'Away that day', 'is-soft');
        else if (Number(last.stars) > 0) was = `<span class="asky-chips"><span class="asky-sum"><b>${stars(last.stars)}</b>${charmHtml('star')}</span>${reasonChips(last.reasons)}</span>`;
        else was = lineHtml('cloud', 'No stars that lesson', 'is-soft');
        page += `<span class="asky-part"><span class="asky-label">Last lesson · ${esc(last.date)}</span>${was}</span>`;
    }
    return skyCard('today', data, {
        cls: away ? 'is-away' : '',
        vars: `--sun:${(Math.min(3, Math.max(0, today)) / 3).toFixed(2)}`,
        scene: `<span class="asky-sun"></span><i class="asky-cloud"></i><i class="asky-cloud asky-cloud--b"></i><span class="asky-hills"></span>`,
        count: away ? wordHtml('Away today') : today > 0 ? `${countHtml(today, `${starWord(today)} today`)}<span class="asky-sockets" aria-hidden="true">${sockets}</span>`
            : `${wordHtml('No star yet today')}<span class="asky-sockets" aria-hidden="true">${sockets}</span>`,
        page
    });
}

/**
 * The Month badge.
 * data: { name, avatar, month, rank: {place, of}, virtues, other, games }
 *   or, on the class's last lesson of the month, { name, avatar, sealed: true, monthName }
 */
export function buildAwardMonthTipHtml(data = {}) {
    const scene = '<span class="asky-moon"></span><i class="asky-cloud"></i><i class="asky-cloud asky-cloud--b"></i>';
    if (data.sealed) {
        return skyCard('month', data, {
            cls: 'is-sealed', scene: scene + sealHtml(), count: wordHtml('Sealed until the Ceremony'),
            page: `<span class="asky-words">Every star of ${data.monthName ? esc(data.monthName) : 'this month'} is counted. Who wears the crown is revealed next lesson!</span>`
        });
    }
    const of = (v) => Number(data.virtues?.[v?.key]) || 0;
    const top = Math.max(1, ...AWARD_VIRTUES.map(of));
    const best = AWARD_VIRTUES.reduce((lead, v) => (of(v) > of(lead) ? v : lead), null);
    const beams = AWARD_VIRTUES.map((v, i) => `<span class="asky-beam${of(v) > 0 ? '' : ' is-empty'}${v === best ? ' is-best' : ''}" style="--v:${VIRTUE_COLORS[v.key]};--h:${(Math.max(0, of(v)) / top).toFixed(2)};--i:${i}">`
        + `<b>${stars(of(v))}</b><span class="asky-beam__glass"><span></span></span>${powerIconHtml(v.key)}<small>${esc(v.name)}</small></span>`).join('');
    const more = (list, title) => (list?.length
        ? `<span class="asky-part"><span class="asky-label">${title}</span><span class="asky-list">`
            + list.map((x) => `<span>${esc(AWARD_REASON_NAMES[x.reason] || x.reason)} <b>${signed(x.stars)}</b></span>`).join('') + '</span></span>'
        : '');
    return skyCard('month', data, {
        scene, count: countHtml(data.month, `${starWord(data.month)} this month`) + rankHtml(data.rank),
        page: `<span class="asky-beams">${beams}</span>`
            + (best ? lineHtml('heart', `Strongest virtue: <b>${esc(best.name)}</b>`) : '')
            + more(data.other, 'Other stars') + more(data.games, 'Game bonuses (month and total only)')
    });
}

/**
 * The Total badge.
 * data: { name, avatar, total, month, rank: {place, of}, gold, heroTitle }
 * month: null while the month's stars are sealed (the class's last lesson of the month)
 * total: null while the year total is sealed too (it would give the month away)
 */
export function buildAwardTotalTipHtml(data = {}) {
    const totalSealed = data.total == null;
    const total = Number(data.total) || 0;
    const month = Number(data.month) || 0;
    const share = total > 0 ? Math.min(1, Math.max(0, month / total)) : 0;
    const page = [
        totalSealed ? '<span class="asky-words">The year\u2019s stars stay hidden too, so nobody can guess the winner.</span>'
            : data.month == null ? lineHtml('crown', 'This month sealed until the Ceremony')
                : `<span class="asky-flight" style="--share:${share.toFixed(3)}"><span class="asky-flight__path"><span class="asky-flight__trail"><span></span></span><span class="asky-flight__run">${charmHtml('star')}</span></span>`
                    + `<span class="asky-flight__words"><b>${stars(month)}</b> earned this month</span></span>`,
        '<span class="asky-tiles">'
            + (data.gold != null ? `<span class="asky-tile">${GOLD_COIN_HTML}<span><b>${stars(data.gold)}</b><small>Gold in the purse</small></span></span>` : '')
            + (data.heroTitle ? `<span class="asky-tile">${charmHtml('shield')}<span><b>${esc(data.heroTitle)}</b><small>hero rank</small></span></span>` : '')
            + '</span>'
    ].join('');
    return skyCard('total', data, {
        cls: totalSealed ? 'is-sealed' : '',
        scene: `<span class="asky-orbit"></span><span class="asky-star"></span>${totalSealed ? sealHtml() : ''}`,
        count: totalSealed ? wordHtml('Sealed until the Ceremony') : countHtml(total, `${starWord(total)} all year`) + rankHtml(data.rank),
        page
    });
}
