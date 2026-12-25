// ui/modals/realmRaidView.mjs — Realm Raid markup: the Raid Hall, its menu, "How the raid works"
// and the projector card. Pure string builders from a raid view (features/realmRaid.js#buildRaidView);
// no state, no Firebase, so the preview page can use them as they are.
//
// The hall is one picture: Eldhorn in his season, inside his shield of coloured glass (one pane per
// class). Over it, only what a class needs to read from the back of the room: the round and the week
// (top left), one number (the stars still to go) and, under the picture, one class and its heroes.
import { RAID_REWARDS, LEGENDARY_AT, RAID_EFFORT, RAID_LENGTH_DAYS, guardianMood, raidCountdown, readDate, raidDays, dayKey, raidDayPlan } from '../../features/realmRaidCore.mjs';
import { HERO_ARTS, STAR_ART, heroArt, classArt, strikeArts, leagueRank, wordTier, battleMessages, battleTitle, bossLine, caption } from '../../features/realmRaidBattle.mjs';
import { worldHtml } from '../../features/realmRaidScene.mjs';
import { shieldPanes, coatFor } from '../../features/realmRaidArt.mjs';
import { heroPicHtml } from '../../features/realmRaidHeroes.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';

const fmt = (n) => (Math.round((Number(n) || 0) * 2) / 2).toLocaleString('en-GB', { maximumFractionDigits: 1 });
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const artStyle = (art) => `--art:${art.color};--art-deep:${art.deep}`;

/** The five turns (raid days): stars the school dealt, whether anyone had a lesson, past / now / next. */
export function raidTurns(view, now = new Date()) {
    const { raid, tally } = view;
    const byDay = tally?.byDay || {};
    const lessonDays = new Set(view.rows.flatMap((r) => r.lessonDates || []));
    const today = dayKey(now);
    return raidDays(raid).map((d, i) => {
        const key = dayKey(d);
        return { n: i + 1, key, d, stars: Number(byDay[key]) || 0, lessons: lessonDays.has(key), when: key < today ? 'past' : key === today ? 'now' : 'next' };
    });
}

/** Eldhorn's mood on screen. */
export function moodFor(view) {
    const { raid, status } = view;
    if (raid.phase === 'herald') return 'proud';
    if (raid.phase !== 'active' && !status.broken) return 'bow';
    return guardianMood(status);
}

/** The rounds of this raid (one per weekday, sized by that day's lessons). */
export function roundsFor(view) {
    return raidDayPlan(view.raid, view.rows.filter((r) => r.share > 0), view.tally?.byDay || {});
}

/** The classes in the raid, youngest league first, then by name. */
export function raidClasses(view) {
    return view.rows.filter((row) => row.share > 0 || row.stars > 0)
        .sort((a, b) => leagueRank(a.league) - leagueRank(b.league) || String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
}

/** The colour of a class's pane of glass, so its card under the picture matches it. */
export function glassFor(view, classId) {
    const at = shieldPanes(view.rows).findIndex((p) => p.classId === classId);
    const { glass } = coatFor(view.raid.season.id);
    return glass[Math.max(0, at) % glass.length];
}

/** Everything that changes the big picture itself (when it is the same, only the glass is updated). */
export function worldKey(view) {
    return [view.raid.raidId, moodFor(view), view.status.broken, view.status.legendary, shieldPanes(view.rows).map((p) => `${p.classId}:${p.logo}`).join()].join('|');
}

export function hallWorldHtml(view, { focusId = '', lite = false } = {}) {
    const { raid, status } = view;
    return worldHtml(raid.season, {
        rows: view.rows, pct: status.hp ? status.dealt / status.hp : 0, broken: status.broken, legendary: status.legendary,
        mood: moodFor(view), focusId, id: 'rrh', lite, button: true
    });
}

/** The big words of the moment: the round, the countdown, or how it ended. */
function headline(view, tier, rounds) {
    const { raid, status } = view;
    if (raid.phase === 'active' && !status.broken) {
        const playing = rounds.filter((r) => !r.rest);
        if (rounds[raid.dayNumber - 1]?.rest) return caption('rest', tier);
        return playing.length && raid.dayNumber === playing[playing.length - 1].n ? caption('lastRound', tier) : caption('round', tier, { n: raid.dayNumber });
    }
    if (raid.phase === 'herald') return raid.daysToStart === 1 ? 'Tomorrow!' : `In ${raid.daysToStart} days`;
    return battleTitle({ raid, status, tier });
}

/** The week: one lantern per school day, lit as far as that day's stars filled it. */
function daysHtml(rounds, now) {
    const today = dayKey(now);
    return `<ol class="rr-days">${rounds.map((r) => {
        const when = r.key < today ? 'past' : r.key === today ? 'now' : 'next';
        const fill = r.plan > 0 ? Math.min(1, r.dealt / r.plan) : 0;
        const words = `${r.date.toLocaleDateString('en-GB', { weekday: 'long' })}: ${r.rest ? 'no lessons' : `${fmt(r.dealt)} of ${fmt(r.plan)} stars, ${plural(r.classes.length, 'class', 'classes')}`}`;
        return `<li class="rr-day is-${when}${r.rest ? ' is-rest' : ''}${r.cleared ? ' is-cleared' : ''}" title="${esc(words)}" aria-label="${esc(words)}">
            <span class="rr-day__glass"><i style="--p:${fill.toFixed(4)}"></i>${r.cleared ? '<b class="fas fa-check" aria-hidden="true"></b>' : r.rest ? '<b class="fas fa-moon" aria-hidden="true"></b>' : ''}</span>
            <small>${esc(r.date.toLocaleDateString('en-GB', { weekday: 'short' }))}</small>
        </li>`;
    }).join('')}</ol>`;
}

/** The one number: the stars still to go (then what was won). */
function coreHtml(view, tier) {
    const { raid, status } = view;
    const r = RAID_REWARDS;
    if (status.broken) {
        const spoils = [[GOLD_COIN_HTML, `+${r.victoryGold + (status.legendary ? r.legendaryGold : 0)} each`], ['🗺️', 'Map step'], ['🎁', 'Treasure']];
        const more = status.legendary ? `${fmt(status.dealt)} stars together` : raid.phase === 'active' ? `${fmt(Math.max(0, status.legendaryAt - status.dealt))} ★ more for Legendary` : `${fmt(status.dealt)} stars together`;
        return `<div class="rr-core is-won"><b class="rr-core__word">${status.legendary ? 'LEGENDARY!' : 'VICTORY!'}</b>
            <ul class="rr-core__spoils">${spoils.map(([i, w]) => `<li><span aria-hidden="true">${i}</span>${w}</li>`).join('')}</ul><small>${esc(more)}</small></div>`;
    }
    const left = Math.max(0, status.hp - status.dealt);
    if (raid.phase === 'herald') return `<div class="rr-core"><b class="rr-core__num">${fmt(status.hp)} ★</b><small>${tier === 'young' ? 'to break the shield!' : 'will break the shield'}</small></div>`;
    const over = raid.phase !== 'active';
    return `<div class="rr-core"><b class="rr-core__num" data-rr-left>${fmt(over ? status.dealt : left)} ★</b><small>${over ? `of ${fmt(status.hp)}. The shield held.` : tier === 'young' ? 'to go!' : 'to break the shield'}</small></div>`;
}

/** Round and week, the one number, Eldhorn's words and the three buttons, over the picture. */
export function hudHtml(view, { focusId = '', now = new Date(), musicOn = true } = {}) {
    const { raid, status } = view;
    const tier = wordTier(view.rows.find((r) => r.classId === focusId)?.league);
    const rounds = roundsFor(view);
    const mood = moodFor(view);
    const said = bossLine({ phase: raid.phase, mood, broken: status.broken, legendary: status.legendary, guardian: raid.season.guardian, tier }).replace(/^[^:]+: /, '').replace(/[“”]/g, '');
    const story = battleMessages({ raid, status, turns: raidTurns(view, now), byDayClass: view.tally?.byDayClass || {}, rows: view.rows, mood, tier, limit: 3 });
    return `<header class="rr-plate"><small>${esc(raid.season.name)}</small><h2 id="rr-hall-title">${esc(headline(view, tier, rounds))}</h2>${daysHtml(rounds, now)}</header>
        <nav class="rr-tools" aria-label="Raid Hall">
            <button type="button" class="rr-btn" data-rr-story aria-label="Watch the story" title="Watch the story"><i class="fas fa-film" aria-hidden="true"></i></button>
            <button type="button" class="rr-btn${musicOn ? '' : ' is-off'}" data-rr-music aria-pressed="${musicOn}" aria-label="Music" title="Music"><i class="fas fa-music" aria-hidden="true"></i></button>
            <button type="button" class="rr-btn" data-rr-menu aria-label="More" title="More: this year's raids, how it works"><i class="fas fa-bars" aria-hidden="true"></i></button>
            <button type="button" class="rr-btn" data-rr-close aria-label="Close" title="Close (Esc)"><i class="fas fa-xmark" aria-hidden="true"></i></button>
        </nav>
        <p class="rr-say"><b>${esc(raid.season.guardian)}</b>${esc(said)}</p>
        ${coreHtml(view, tier)}
        ${view.loading ? '<span class="rr-loading"><i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i></span>' : ''}
        <ol class="rr-sr" aria-live="polite">${story.map((l) => `<li>${esc(l.text)}</li>`).join('')}</ol>`;
}

/** Every hero of the class: their picture and name; the ones who struck are lit, with their stars. */
export function rosterHtml(roster = []) {
    if (!roster.length) return '';
    const size = roster.length > 20 ? ' is-many' : roster.length > 11 ? ' is-some' : '';
    return `<ul class="rr-heroes${size}">${roster.map((h) => {
        const art = heroArt(h.heroClass);
        const tip = `${h.fullName || h.name}${art !== STAR_ART ? `, ${art.heroClass}` : ''}${h.stars > 0 ? `: ${fmt(h.stars)} ★` : ''}`;
        return `<li class="rr-hero${h.stars > 0 ? ' is-lit' : ''}" data-hero="${esc(h.id)}" style="${artStyle(art)}" title="${esc(tip)}">
            <span class="rr-hero__pic">${heroPicHtml(h)}</span><b>${esc(h.name)}</b>${h.stars > 0 ? `<em>${fmt(h.stars)}★</em>` : ''}
        </li>`;
    }).join('')}</ul>`;
}

function raidHeroHtml(hero) {
    if (!hero) return '';
    if (hero.none) return '<p class="rr-champ is-none">No hero struck the shield this time.</p>';
    const prize = hero.prize?.kind === 'treasure'
        ? `<span class="rr-champ__prize">${hero.prize.image ? `<img src="${esc(hero.prize.image)}" alt="">` : `<i>${esc(hero.prize.icon || '🎁')}</i>`}${esc(hero.prize.name)}${hero.prize.setGold > 0 ? ` · charm set +${hero.prize.setGold} ${GOLD_COIN_HTML}` : ''}</span>`
        : hero.prize?.kind === 'gold' ? `<span class="rr-champ__prize">${GOLD_COIN_HTML} +${hero.prize.gold} Gold (the stall was empty)</span>` : '';
    return `<div class="rr-champ">${hero.faceHtml || ''}<span><small>Raid Hero</small><b>${esc(hero.name || 'Our hero')}</b><em>Struck in ${plural(hero.days, 'lesson')} (${fmt(hero.stars)} ★)</em>${prize}</span></div>`;
}

/**
 * Under the picture: one class, its pane of glass, its heroes and the one thing to press.
 * `battle` is { fresh, total, when }: heroes whose strikes this device has not watched, and all of them.
 */
export function dockHtml(view, { focusId = '', roster = [], heroCard = null, canReveal = false, battle = null } = {}) {
    const row = view.rows.find((r) => r.classId === focusId);
    if (!row) return '<section class="rr-dock"></section>';
    const tier = wordTier(row.league);
    const { phase } = view.raid;
    const fill = Math.min(1, row.pct || 0);
    let goal;
    if (!row.share) goal = caption('away', tier);
    else if (phase === 'herald') goal = `${plural(roster.length || row.heroes || 0, 'hero', 'heroes')} ready`;
    else if (row.valor) goal = `✨ ${caption('valor', tier)}`;
    else if (phase !== 'active') goal = 'Every star helped';
    else goal = `${fmt(Math.max(0, row.share - row.stars))} ★ to go${tier === 'young' ? '!' : ''}`;
    let action = '';
    if (canReveal) action = '<button type="button" class="rr-act" data-rr-reveal><span aria-hidden="true">🏅</span><b>Reveal our Raid Hero</b></button>';
    else if (heroCard) action = raidHeroHtml(heroCard);
    else if (battle?.fresh) action = `<button type="button" class="rr-act is-ready" data-rr-battle="fresh"><span aria-hidden="true">⚔️</span><b>${tier === 'young' ? 'Go, heroes!' : 'Strike the shield!'}</b><small>${plural(battle.fresh, 'hero', 'heroes')} ${battle.when}</small></button>`;
    else if (battle?.total) action = `<button type="button" class="rr-act is-quiet" data-rr-battle="all"><span aria-hidden="true">⚔️</span><b>Strike again</b><small>${plural(battle.total, 'hero', 'heroes')} ${battle.when}</small></button>`;
    else if (phase === 'active' && row.share) action = '<p class="rr-hint">Stars you earn in class strike the shield.</p>';
    const nav = raidClasses(view).length > 1;
    return `<section class="rr-dock${row.valor ? ' is-full' : ''}" style="--glass:${glassFor(view, focusId)}" aria-label="${esc(row.name)}">
        ${nav ? '<button type="button" class="rr-nav" data-rr-step="-1" aria-label="Previous class"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>' : ''}
        <div class="rr-who">
            <span class="rr-who__glass" aria-hidden="true"><i style="--p:${fill.toFixed(4)}"></i><b>${esc(row.logo)}</b></span>
            <div><h3>${esc(row.name)}</h3><p class="rr-who__num"><b>${fmt(row.stars)}</b>${row.share ? ` / ${fmt(row.share)}` : ''} ★</p><p class="rr-who__goal">${esc(goal)}</p></div>
        </div>
        ${rosterHtml(roster)}
        <div class="rr-do">${action}</div>
        ${nav ? '<button type="button" class="rr-nav" data-rr-step="1" aria-label="Next class"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>' : ''}
    </section>`;
}

/** The empty hall: the controller fills and updates each part on its own. */
export function hallHtml(view, options = {}) {
    const { raid, status } = view;
    return `<div class="rr-hall rr-hall--${raid.season.id} rr-phase--${raid.phase}${status.broken ? ' is-broken' : ''}${options.lite ? ' is-lite' : ''}">
        <div class="rr-picture"><div class="rr-worldbox">${hallWorldHtml(view, options)}</div>
            <canvas class="rr-fx" aria-hidden="true"></canvas>
            <div class="rr-hud">${hudHtml(view, options)}</div>
            <div class="rr-battle" aria-live="polite"></div>
        </div>
        <div class="rr-dockbox">${dockHtml(view, options)}</div>
        <div class="rr-over"></div>
    </div>`;
}

const GUILD_LOOK = Object.freeze({
    dragon_flame: { name: 'Dragon Flame', emoji: '🔥', color: '#ef4444' },
    grizzly_might: { name: 'Grizzly Might', emoji: '🐻', color: '#d97706' },
    owl_wisdom: { name: 'Owl Wisdom', emoji: '🦉', color: '#3b82f6' },
    phoenix_rising: { name: 'Phoenix Rising', emoji: '🦅', color: '#ec4899' }
});

/** The side sheet: how it works, this year's raids, the virtues that struck, the guilds' stars. */
export function menuSheetHtml(view, { year = [] } = {}) {
    const label = { won: 'Won', legendary: 'Legendary', held: 'The shield held', live: 'Now', soon: '' };
    const raids = year.map((y) => {
        const current = y.raidId === view.raid.raidId;
        const date = readDate(y.start)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) || '';
        return `<li><button type="button" class="rr-raid is-${esc(y.state)}${current ? ' is-current' : ''}" data-rr-raid="${esc(y.raidId)}"${current ? ' aria-current="true"' : ''}>
            <span aria-hidden="true">${esc(y.season.emoji)}</span><b>${esc(y.season.name)}</b><small>${esc(label[y.state] || date)}</small>
        </button></li>`;
    }).join('');
    const bar = (style, icon, name, small, stars, max) => `<li style="${style}"><span aria-hidden="true">${icon}</span><b>${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</b><em>${fmt(stars)} ★</em><i style="--p:${(stars / max).toFixed(4)}"></i></li>`;
    const guildStars = view.guilds || {};
    const gMax = Math.max(1, ...Object.values(guildStars));
    const guilds = Object.entries(GUILD_LOOK).map(([id, g]) => bar(`--art:${g.color}`, g.emoji, g.name, '', guildStars[id] || 0, gMax)).join('');
    const school = {};
    view.rows.forEach((row) => Object.entries(row.reasons || {}).forEach(([reason, n]) => { school[reason] = (school[reason] || 0) + n; }));
    const arts = strikeArts(school);
    const aMax = Math.max(1, ...arts.map((a) => a.stars));
    const artRows = arts.map(({ art, stars }) => bar(artStyle(art), art.icon, art.art, art.virtue, stars, aMax)).join('') || '<li class="is-empty">No strikes yet.</li>';
    return `<aside class="rr-sheet" role="dialog" aria-modal="true" aria-label="More about the raid"><div class="rr-sheet__panel">
        <header><h3>${esc(view.raid.season.name)}</h3><button type="button" class="rr-btn" data-rr-over-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button></header>
        <button type="button" class="rr-act is-quiet" data-rr-help><span aria-hidden="true">📖</span><b>How the raid works</b></button>
        ${raids ? `<h4>This year</h4><ul class="rr-raids">${raids}</ul>` : ''}
        <h4>What struck the shield</h4><ul class="rr-bars">${artRows}</ul>
        <h4>Guilds</h4><ul class="rr-bars">${guilds}</ul>
    </div></aside>`;
}

/** "How the raid works": three steps, the treasure, the hero arts. */
export function howItWorksHtml(view) {
    const guardian = esc(view?.raid?.season?.guardian || 'Eldhorn');
    const r = RAID_REWARDS;
    const arts = [...Object.values(HERO_ARTS), STAR_ART].map((art) => `<li style="${artStyle(art)}"><span aria-hidden="true">${art.icon}</span><b>${esc(art.art)}</b><small>${esc(art.virtue)}</small></li>`).join('');
    return `<div class="rr-help" role="dialog" aria-modal="true" aria-labelledby="rr-help-title"><div class="rr-help__card">
        <button type="button" class="rr-btn" data-rr-over-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
        <h3 id="rr-help-title">How the raid works</h3>
        <ol class="rr-steps">
            <li><span aria-hidden="true">⭐</span><b>Earn stars</b><small>in any lesson, Monday to Friday</small></li>
            <li><span aria-hidden="true">⚔️</span><b>Every star strikes</b><small>and fills your class's glass with light</small></li>
            <li><span aria-hidden="true">🛡️</span><b>Break it together</b><small>all the classes against ${guardian}'s shield</small></li>
        </ol>
        <ul class="rr-loot">
            <li><span aria-hidden="true">✨</span><b>Valor</b><small>Your class breaks its own shard: +${r.valorGold} Gold each</small></li>
            <li><span aria-hidden="true">🏆</span><b>Victory</b><small>The shield breaks: +${r.victoryGold} Gold each, a Team Quest map step, a treasure for each Raid Hero</small></li>
            <li><span aria-hidden="true">👑</span><b>Legendary</b><small>${Math.round(LEGENDARY_AT * 100)}% of the shield: +${r.legendaryGold} Gold more, another map step</small></li>
        </ul>
        <h4>Every star is a hero art</h4><ul class="rr-arts">${arts}</ul>
        <p>Three raids a year, ${RAID_LENGTH_DAYS} rounds each. Every shard fits its class (${Math.round(RAID_EFFORT * 100)}% of a normal week). Nothing is ever taken away.</p>
    </div></div>`;
}

/** The projector card body (The Director deck). */
export function raidCardHtml(view, { focusId = '' } = {}) {
    const { raid, status } = view;
    const { season } = raid;
    const row = view.rows.find((r) => r.classId === focusId);
    const pct = status.hp ? status.dealt / status.hp : 0;
    const tier = wordTier(row?.league);
    const left = Math.max(0, status.hp - status.dealt);
    const big = raid.phase === 'active' && !status.broken ? `Round ${raid.dayNumber} of ${RAID_LENGTH_DAYS}` : battleTitle({ raid, status, tier });
    const sub = raid.phase === 'herald' ? `${season.guardian} ${raidCountdown(raid)}`
        : status.broken ? `${fmt(status.dealt)} stars together` : raid.phase === 'active' ? `${fmt(left)} ★ to break the shield` : `${fmt(status.dealt)} ★ from the whole school`;
    const art = row ? classArt(row) : null;
    return `<div class="rr-qc rr-hall--${season.id}">
        <div class="rr-qc__art">${worldHtml(season, { rows: view.rows, pct, broken: status.broken, legendary: status.legendary, mood: moodFor(view), focusId, id: 'rrqc', lite: true, showLogos: view.rows.length <= 16 })}</div>
        <div class="rr-qc__copy">
            <p class="sc-big sc-big--sm">${esc(big)}</p>
            <p class="sc-sub">${esc(sub)}</p>
            ${raid.phase === 'herald' ? '' : `<span class="rr-qc__bar" role="img" aria-label="${Math.round(Math.min(1, pct) * 100)}% of the shield"><i style="--p:${Math.min(1, pct).toFixed(4)}"></i></span>`}
            ${row?.share ? `<p class="rr-qc__mine">${esc(row.logo)} <b>${esc(row.name)}</b> ${art.icon} ${row.valor ? 'shard broken!' : `${fmt(row.stars)} / ${fmt(row.share)} ★`}</p>` : ''}
        </div>
    </div>`;
}
