// Home: the class on the village green, and the class virtue on its paper card.
// Pure markup, no app state. Styles: .hv-heroes and .hv-virtue in styles/home_village.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { AWARD_LOG_REASON_ICONS, getAwardReasonLabel } from './awardLogReasonMeta.js';
import { charmHtml } from './homeCharms.mjs';
import { VIRTUES as SOFT_SKILLS } from './questRanksCore.mjs';

/** Only the soft-skill reasons can be the class virtue; game and bonus stars never compete. */
const SOFT_SKILL_IDS = new Set(SOFT_SKILLS.map((v) => v.id));

/** Crest icon and colour family for each soft skill. */
const VIRTUES = {
    teamwork: { icon: 'fa-users', tone: 'violet' },
    creativity: { icon: 'fa-lightbulb', tone: 'rose' },
    respect: { icon: 'fa-hands-helping', tone: 'emerald' },
    focus: { icon: 'fa-brain', tone: 'amber' }
};

function virtueInfo(key) {
    const known = VIRTUES[key] || {};
    return {
        icon: known.icon || AWARD_LOG_REASON_ICONS[key] || 'fa-star',
        // Shared names, so the card says "Quiz of the Week", never the raw "quiz of the week" key.
        name: getAwardReasonLabel(key),
        tone: known.tone || 'slate'
    };
}

function formatStars(n) {
    const v = Math.round((Number(n) || 0) * 10) / 10;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function heroHtml(s, index, { leadId, absent }) {
    const name = String(s.name || '');
    const first = name.split(' ')[0] || name;
    const stars = formatStars(s.monthlyStars);
    const isAbsent = absent.has(s.id);
    const label = isAbsent ? `${name} — away today` : `${name} (${stars} ⭐)`;
    const inner = s.avatar
        ? `<img src="${esc(s.avatar)}" alt="${esc(name)}" loading="lazy" decoding="async" class="home-party__avatar enlargeable-avatar" data-student-id="${esc(s.id)}" title="${esc(label)}">`
        : `<div class="home-party__avatar home-party__avatar--initial enlargeable-avatar" data-student-id="${esc(s.id)}" title="${esc(label)}">${esc(name.charAt(0))}</div>`;
    // Same markup as ui/core/avatar.js wrapAvatarWithLevelUpIndicator.
    const avatar = s.pendingSkillChoice
        ? `<div class="avatar-with-level-up-wrap"><span class="level-up-badge" aria-hidden="true" title="Level up! Assign skill in Skill Tree"><i class="fas fa-arrow-up"></i></span>${inner}</div>`
        : inner;
    const lead = s.id === leadId
        ? '<span class="home-party__lead" title="Most stars this month" aria-hidden="true"><i class="fas fa-star"></i></span>'
        : '';
    // Away today: a small grey cloud, the same language the Award Stars card uses.
    const away = isAbsent
        ? '<span class="home-party__away" title="Away today" aria-hidden="true"><i class="fas fa-cloud-rain"></i></span>'
        : '';
    const tag = isAbsent
        ? `<span class="home-party__tag home-party__tag--away" aria-hidden="true">${esc(first)} <b>away</b></span>`
        : `<span class="home-party__tag" aria-hidden="true">${esc(first)} <b>${stars}★</b></span>`;
    const classes = `home-party__hero${s.id === leadId ? ' is-lead' : ''}${isAbsent ? ' is-absent' : ''}`;
    return `<div class="${classes}" style="--i:${index}">${lead}${away}${avatar}${tag}</div>`;
}

/** How many heroes stand side by side before a second row starts behind them. */
const HEROES_PER_ROW = 13;

/** The class standing on the village green: everyone by name, big enough to see from the back of the room. */
export function buildVillageHeroesHtml({ students = [], absentIds = [] } = {}) {
    if (!students.length) return '<div class="hv-heroes hv-heroes--empty"><p>No heroes in this class yet. Add them in My Classes and they will gather here.</p></div>';
    const absent = absentIds instanceof Set ? absentIds : new Set(absentIds);
    const heroes = [...students].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const leader = heroes.reduce((best, s) => ((Number(s.monthlyStars) || 0) > (Number(best?.monthlyStars) || 0) ? s : best), null);
    const leadId = leader && Number(leader.monthlyStars) > 0 ? leader.id : null;
    const rowCount = Math.ceil(heroes.length / HEROES_PER_ROW);
    const base = Math.floor(heroes.length / rowCount);
    const extra = heroes.length % rowCount;
    let at = 0;
    const rows = Array.from({ length: rowCount }, (_, r) => {
        // The front row takes the leftovers, so the back row is never the wider one.
        const n = base + (extra > rowCount - 1 - r ? 1 : 0);
        const row = heroes.slice(at, at + n).map((s, k) => {
            // Where the hero stands across the row (-1 to 1): the ends step a little closer.
            const across = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
            return heroHtml(s, at + k, { leadId, absent }).replace('style="', `style="--k:${across.toFixed(3)};`);
        }).join('');
        at += n;
        return `<div class="hv-heroes__row">${row}</div>`;
    }).join('');
    return `<div class="hv-heroes" data-rows="${rowCount}" style="--per-row:${Math.ceil(heroes.length / rowCount)}" role="group" aria-label="The class">${rows}</div>`;
}

/** The class virtue: what the class earned most of its stars for this month, and the rest of the mix. */
export function buildClassVirtueHtml(virtueStars = {}) {
    const ranked = Object.entries(virtueStars || {})
        .filter(([key, n]) => SOFT_SKILL_IDS.has(key) && Number(n) > 0)
        .sort((a, b) => b[1] - a[1]);
    const total = ranked.reduce((sum, [, n]) => sum + Number(n), 0);
    if (!total) {
        return `<section class="hv-card hv-virtue" data-virtue="none"><h3 class="hv-card__title">${charmHtml('heart')}<span>Class virtue</span></h3><div class="hv-card__body">
            <div class="hv-virtue__top"><span class="hv-gem" data-tone="slate" aria-hidden="true">${charmHtml('compass')}</span><p class="hv-virtue__name">Ready to quest!<small>The first stars pick it</small></p></div></div></section>`;
    }
    const [topKey, topStars] = ranked[0];
    const top = virtueInfo(topKey);
    return `<section class="hv-card hv-virtue" data-virtue="${top.tone}"><h3 class="hv-card__title">${charmHtml('heart')}<span>Class virtue</span></h3><div class="hv-card__body">
        <div class="hv-virtue__top"><span class="hv-gem" data-tone="${top.tone}" aria-hidden="true">${charmHtml(topKey, { fallback: `<i class="fas ${top.icon}"></i>` })}</span><p class="hv-virtue__name">${esc(top.name)}<small>${formatStars(topStars)} of ${formatStars(total)} ${Number(total) === 1 ? 'star' : 'stars'} this month</small></p></div>
        <ul class="hv-virtue__mix">${ranked.map(([k, n]) => { const v = virtueInfo(k); return `<li data-tone="${v.tone}">${charmHtml(k, { fallback: `<i class="fas ${v.icon}" aria-hidden="true"></i>` })}<span>${esc(v.name)}</span><b>${formatStars(n)}</b><span class="hv-bar" aria-hidden="true"><i style="--share:${(Number(n) / Number(topStars)).toFixed(3)}"></i></span></li>`; }).join('')}</ul></div></section>`;
}
