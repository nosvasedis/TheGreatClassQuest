// ui/modals/trophyRoomView.js — HTML for the Satchel modal (code name trophy room; no state, no DOM access).
// The hero's open bag stands in the village: their portrait under its handle, the three charm sets
// on its rim, and three pockets inside (Relics, Treasures, Seals). Drawings: satchelArt.mjs.
// Styles: styles/satchel.css. Kept pure so the guidebook capture can render the real markup.
import { heroFaceAttr } from '../core/heroFace.mjs';
import { sealArtHtml } from '../../features/heroSealsCore.mjs';
import { legendaryArtLive, legendaryArtSvg } from '../../features/legendaryArt.mjs';
import { charmSetRule, treasureTierLabel, TREASURE_TIERS } from '../../features/treasureCharmsCore.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { satchelBagHtml, satchelIcon } from './satchelArt.mjs';

export function escTrophy(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function portraitHtml(student, className) {
    if (student?.avatar) {
        return `<span class="${className}"><img src="${escTrophy(student.avatar)}" alt="" loading="lazy"></span>`;
    }
    const initial = String(student?.name || '?').trim().charAt(0).toUpperCase() || '?';
    return `<span${heroFaceAttr(student?.id)} class="${className} is-initial" aria-hidden="true">${escTrophy(initial)}</span>`;
}

function itemArtHtml(item) {
    const art = item.artId ? legendaryArtLive(item.artId, { className: 'lg-live lg-live--trophy', still: true }) : '';
    if (art) return art;
    if (item.image) return `<img src="${escTrophy(item.image)}" alt="" loading="lazy">`;
    return `<span class="tr-emoji" aria-hidden="true">${escTrophy(item.icon || '📦')}</span>`;
}

/** Hero list: one row per student with item count and a spark when a relic is ready. */
export function renderTrophyRosterHtml(students, selectedId) {
    if (!students.length) {
        return '<p class="tr-roster-empty">No students in this class yet.</p>';
    }
    return students.map((s) => {
        const selected = s.id === selectedId;
        const readyNote = s.ready > 0 ? `, ${s.ready} ready to use` : '';
        const countLabel = `${s.total} item${s.total === 1 ? '' : 's'}${readyNote}`;
        return `
            <button type="button" class="tr-roster-item${selected ? ' is-selected' : ''}${s.total === 0 ? ' is-empty' : ''}"
                data-student-id="${escTrophy(s.id)}" aria-pressed="${selected}" aria-label="${escTrophy(s.name)}: ${countLabel}">
                <span class="tr-roster-face">${portraitHtml(s, 'tr-roster-portrait')}${s.ready > 0 ? satchelIcon('bolt', 'tr-roster-ready') : ''}</span>
                <span class="tr-roster-name">${escTrophy(s.name)}</span>
                ${s.total > 0 ? `<span class="tr-roster-count">${s.total}</span>` : ''}
            </button>`;
    }).join('');
}

/** Before a hero is picked: the bag stands open in the village, with the class totals. */
export function renderTrophyIdleHtml({ heroCount = 0, itemCount = 0, readyCount = 0 } = {}) {
    return `
        <div class="tr-idle">
            <span class="tr-idle-glow" aria-hidden="true"></span>
            ${satchelBagHtml('sat-bag--idle')}
            <h3 class="sat-plaque">Whose Satchel shall we open?</h3>
            <div class="tr-idle-stats">
                <span><b>${heroCount}</b> hero${heroCount === 1 ? '' : 'es'}</span>
                <span><b>${itemCount}</b> item${itemCount === 1 ? '' : 's'} kept</span>
                <span><b>${readyCount}</b> ready to use</span>
            </div>
        </div>`;
}

/**
 * The three charm sets on the bag's rim: a gem for each rarity, one socket for every treasure
 * the set needs, and the Gold a full set pays.
 */
export function renderCharmSetsHtml(charmSets) {
    if (!charmSets?.tiers) return '';
    return `
        <ul class="sat-sets" aria-label="Charm sets">
            ${TREASURE_TIERS.map((tier) => {
        const set = charmSets.tiers[tier];
        const label = treasureTierLabel(tier);
        const sockets = Array.from({ length: set.need }, (_, i) => `<i class="sat-socket${i < set.inSet ? ' is-filled' : ''}">${i < set.inSet ? satchelIcon(tier) : ''}</i>`).join('');
        return `
                <li class="sat-set is-${tier}" title="${escTrophy(charmSetRule(tier))}">
                    ${satchelIcon(tier, 'sat-set__gem')}
                    <span class="sat-set__words"><b>${label}</b><small>${set.toNext} more to fill</small></span>
                    ${set.filled ? `<em class="sat-set__filled">${set.filled} filled</em>` : ''}
                    <span class="sat-set__row" aria-hidden="true">${sockets}</span>
                    <span class="sat-set__pay">+${set.gold}${GOLD_COIN_HTML}<span class="sr-only"> Gold for a full set</span></span>
                </li>`;
    }).join('')}
        </ul>`;
}

function relicCardHtml(relic, studentId, i = 0) {
    return `
        <article class="tr-relic" style="--i:${Math.min(i, 12)}">
            <button type="button" class="tr-relic-art tr-zoom" data-item-index="${relic.indices[0]}" aria-label="Look closer at ${escTrophy(relic.name)}">
                ${itemArtHtml(relic)}
                ${relic.count > 1 ? `<span class="tr-stack" aria-label="${relic.count} owned">×${relic.count}</span>` : ''}
            </button>
            <div class="tr-relic-text">
                <h5>${escTrophy(relic.name)}</h5>
                <p>${escTrophy(relic.description || 'A relic with a single use.')}</p>
            </div>
            <button type="button" class="tr-use-btn sat-gold-btn" data-student-id="${escTrophy(studentId)}" data-item-index="${relic.indices[0]}">Use</button>
        </article>`;
}

function treasureTileHtml(treasure, i = 0) {
    const meta = [treasure.sourceLabel === 'Mystic Market' ? '' : treasure.sourceLabel, treasure.acquiredLabel].filter(Boolean).join(' · ');
    return `
        <button type="button" class="tr-treasure tr-zoom${treasure.kind === 'keepsake' ? ' is-keepsake' : ''}${treasure.tier ? ` is-${treasure.tier}` : ''}" style="--i:${Math.min(i, 12)}" data-item-index="${treasure.index}"
            aria-label="Look closer at ${escTrophy(treasure.name)}${treasure.tierLabel ? `, ${treasure.tierLabel}` : ''}">
            <span class="tr-treasure-art">${itemArtHtml(treasure)}${treasure.tier ? satchelIcon(treasure.tier, 'tr-treasure-gem') : ''}</span>
            <span class="tr-treasure-name">${escTrophy(treasure.name)}</span>
            ${meta ? `<span class="tr-treasure-meta">${escTrophy(meta)}</span>` : ''}
        </button>`;
}

/**
 * Hero Seals in the satchel: the pressed seals, newest first, and a way into the Seal Book.
 * `seals` is buildSealBookView() from features/heroSealsCore.mjs.
 */
export function renderTrophySealsHtml(seals, student) {
    if (!seals) return '';
    const first = String(student?.name || '').trim().split(/\s+/)[0] || 'This hero';
    const pressed = seals.pressed || [];
    const shown = pressed.slice(0, 12);
    const more = pressed.length - shown.length;
    return `
        <div class="tr-seal-head">
            <p><b>${pressed.length} of ${seals.total}</b> milestones from ${escTrophy(first)}’s own story.</p>
            <button type="button" class="tr-seal-book-btn sat-gold-btn" data-student-id="${escTrophy(student?.id)}">Seal Book</button>
        </div>
        ${shown.length ? `
        <div class="tr-seal-row">
            ${shown.map((s, i) => `
                <div class="tr-seal" style="--i:${i}" title="${escTrophy(s.name)}${s.dateLabel ? `, ${escTrophy(s.dateLabel)}` : ''}">
                    ${sealArtHtml(s, { size: 70 })}
                    <span class="tr-seal-name">${escTrophy(s.name)}</span>
                    ${s.dateLabel ? `<span class="tr-seal-date">${escTrophy(s.dateLabel)}</span>` : ''}
                </div>`).join('')}
            ${more > 0 ? `<button type="button" class="tr-seal tr-seal--more tr-seal-book-btn" data-student-id="${escTrophy(student?.id)}"><span class="tr-seal-more">+${more}</span><span class="tr-seal-name">more in the book</span></button>` : ''}
        </div>`
        : '<p class="tr-section-empty">No seals pressed yet. A first star for any virtue presses the first one.</p>'}`;
}

/** The three pockets, in order. */
export const SATCHEL_TABS = [
    { id: 'relics', label: 'Relics', icon: 'relic' },
    { id: 'treasures', label: 'Treasures', icon: 'chest' },
    { id: 'seals', label: 'Seals', icon: 'seal' },
];

/** Which pocket opens first: whatever can be used right now, else what the hero holds. */
export function satchelDefaultTab(satchel, seals = null) {
    if ((satchel?.relicCount || 0) > 0) return 'relics';
    if ((satchel?.treasureCount || 0) > 0) return 'treasures';
    if ((seals?.pressed || []).length > 0) return 'seals';
    return 'treasures';
}

/**
 * The open satchel: the hero under its handle, the charm sets on its rim, three pockets with one showing.
 * @param {{ student: {id:string,name:string,avatar?:string}, gold: number,
 *   satchel: ReturnType<import('../../features/trophyRoomCore.mjs').buildTrophySatchel>,
 *   effects: Array<{icon:string,title:string,body:string}>, tab?: string }} view
 */
export function renderTrophySatchelHtml({ student, gold = 0, satchel, effects = [], seals = null, tab = '' }) {
    const { relics, treasures, relicCount, treasureCount, total } = satchel;
    const active = SATCHEL_TABS.some((t) => t.id === tab) ? tab : satchelDefaultTab(satchel, seals);
    const sid = escTrophy(student.id);

    const effectsHtml = effects.length ? `
        <section class="tr-effects" aria-label="Working now">
            ${effects.map((e, i) => `
                <div class="tr-effect" style="--i:${i}">
                    <span class="tr-effect-icon" aria-hidden="true">${(e.artId && legendaryArtSvg(e.artId, { small: true })) || escTrophy(e.icon)}</span>
                    <span class="tr-effect-text"><b>${escTrophy(e.title)}</b><span>${escTrophy(e.body)}</span></span>
                    <em>Working now</em>
                </div>`).join('')}
        </section>` : '';

    const emptyBag = `
        <div class="tr-empty">
            ${satchelBagHtml('sat-bag--empty', { empty: true })}
            <p>Nothing here yet. Relics and treasures from the Mystic Market, quiz prizes and kept Ember Oaths wait in this bag.</p>
        </div>`;
    const empty = (line) => (total === 0 ? emptyBag : `<p class="tr-section-empty">${line}</p>`);

    const pockets = {
        relics: {
            count: relicCount,
            body: `${effectsHtml}${relics.length
                ? `<div class="tr-relic-grid">${relics.map((r, i) => relicCardHtml(r, student.id, i)).join('')}</div>`
                : empty('No relics right now. Legendary Artifacts from the Mystic Market wait here until used.')}`,
        },
        treasures: {
            count: treasureCount,
            body: treasures.length
                ? `<div class="tr-treasure-grid">${treasures.map((t, i) => treasureTileHtml(t, i)).join('')}</div>`
                : empty('No treasures yet. Market treasures, quiz prizes and Star-Embers collect here.'),
        },
        seals: {
            count: (seals?.pressed || []).length,
            body: seals ? renderTrophySealsHtml(seals, student) : '<p class="tr-section-empty">Hero Seals are still being read for this class.</p>',
        },
    };

    const tabsHtml = SATCHEL_TABS.map((t) => {
        const on = t.id === active;
        return `
            <button type="button" role="tab" class="sat-tab sat-tab--${t.id}${on ? ' is-active' : ''}"
                id="sat-tab-${t.id}-${sid}" data-tr-tab="${t.id}" aria-selected="${on}" aria-controls="sat-pocket-${t.id}-${sid}" tabindex="${on ? '0' : '-1'}">
                ${satchelIcon(t.icon, 'sat-tab__icon')}
                <span class="sat-tab__label">${t.label}</span>
                <span class="sat-tab__count">${pockets[t.id].count}</span>
            </button>`;
    }).join('');

    const pocketsHtml = SATCHEL_TABS.map((t) => `
            <section class="sat-pocket sat-pocket--${t.id}${t.id === active ? ' is-active' : ''}" role="tabpanel" id="sat-pocket-${t.id}-${sid}"
                aria-labelledby="sat-tab-${t.id}-${sid}" data-tr-pocket="${t.id}"${t.id === active ? '' : ' hidden'}>
                ${pockets[t.id].body}
            </section>`).join('');

    return `
        <div class="tr-satchel" data-student-id="${sid}" data-tab="${active}">
            <header class="tr-hero">
                <span class="sat-handle" aria-hidden="true"></span>
                <span class="tr-hero-chip">${total} item${total === 1 ? '' : 's'}</span>
                <span class="tr-hero-sun">${portraitHtml(student, 'tr-hero-portrait')}</span>
                <span class="tr-hero-chip tr-hero-chip--gold">${GOLD_COIN_HTML}<b>${escTrophy(gold)}</b><span class="tr-hero-chip__word">Gold</span></span>
            </header>
            <div class="sat-body">
                <h3 class="sat-plaque${String(student.name || '').length > 22 ? ' is-long' : ''}">${escTrophy(student.name)}</h3>
                ${renderCharmSetsHtml(satchel.charmSets)}
                <div class="sat-tabs" role="tablist" aria-label="Satchel pockets">${tabsHtml}</div>
                <div class="sat-pockets">${pocketsHtml}</div>
            </div>
        </div>`;
}
