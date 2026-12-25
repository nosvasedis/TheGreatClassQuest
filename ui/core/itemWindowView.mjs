// ui/core/itemWindowView.mjs — the item window's markup (no state, no DOM access).
// One window for one thing: the item on a stage painted by its own picture, and a sheet of paper
// beside it with the words. The close-up (itemCloseUp.js) and the Use moment (itemUseRite.js) both
// fill this same window, so pressing Use turns the page instead of opening something new.
// Styles: styles/item_window.css.
import { legendaryArtLive } from '../../features/legendaryArt.mjs';
import { LEGENDARY_ARTIFACTS, LEGENDARY_FAMILIES } from '../../features/legendaryCatalog.mjs';
import { charmSetRule } from '../../features/treasureCharmsCore.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { arrowSign, bottleArt, chestArt, itemSign, keepsakeArt, keepsakeDrawing, stoneArt } from './itemArt.mjs';
import { cssPicture } from './pictureScene.mjs';

export const escItem = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const firstName = (name) => String(name || 'Hero').trim().split(/\s+/)[0] || 'Hero';

const FAMILY_TONES = {
    purse: { tone: '#f5b33d', deep: '#7c3410', label: "Fortune's Purse" },
    guild: { tone: '#f0506e', deep: '#7a1230', label: 'The Guild Standard' },
    wayfinder: { tone: '#2dd4bf', deep: '#0b5a52', label: "The Wayfinder's Kit" },
    story: { tone: '#a78bfa', deep: '#43207e', label: "The Storyteller's Relics" },
    heart: { tone: '#f472b6', deep: '#7a1a4f', label: "The Hero's Heart" },
    retired: { tone: '#93c5fd', deep: '#1e3a6e', label: 'An old relic' },
};
const TIER_TONES = {
    common: { tone: '#34d399', deep: '#065f46', label: 'Common' },
    rare: { tone: '#60a5fa', deep: '#1e3a8a', label: 'Rare' },
    legendary: { tone: '#fbbf24', deep: '#78350f', label: 'Legendary' },
};

/** Colour and kicker for a relic (by its relic family) or a treasure (by rarity). */
export function riteLook({ kind = 'relic', itemId = '', tier = 'common' } = {}) {
    if (kind === 'treasure') {
        const t = TIER_TONES[tier] || TIER_TONES.common;
        return { ...t, kicker: `Treasure · ${t.label}` };
    }
    if (kind === 'keepsake') return { tone: '#8d86ea', deep: '#2c2168', kicker: 'Keepsake' };
    const family = LEGENDARY_ARTIFACTS.find((a) => a.id === itemId)?.family || 'retired';
    const t = FAMILY_TONES[family] || FAMILY_TONES.retired;
    const familyName = LEGENDARY_FAMILIES.find((f) => f.id === family)?.name || t.label;
    return { ...t, kicker: `Legendary relic · ${familyName}` };
}

/**
 * When a relic can be used, in the words a class understands. `ready`: now. `spare`: one like it is
 * already at work, so a second would be wasted (it can still be used). `wait`: it cannot work now.
 * The same checks as features/powerUps.js, read only: this never decides what a use does.
 */
export function relicMoment(artId, { score = {}, guildId = '', timers = 0, mapUsed = false, monthKey = '', count = 1, name = '' } = {}) {
    const who = name || 'This hero';
    const wait = (text) => ({ tone: 'wait', title: 'Not just now', text });
    const spare = (text) => ({ tone: 'spare', title: 'One is already working', text });
    const voucher = score.aurumVoucherMonth === monthKey ? Number(score.aurumVoucherPercent) || 0 : 0;
    if (['leg_glory_chalice', 'leg_glory_crown', 'leg_bulwark'].includes(artId) && !guildId) return wait(`It needs a guild, and ${who} is not in one yet.`);
    if (artId === 'leg_pathfinder' && mapUsed) return wait('The class already used the map this month. It wakes again next month.');
    if (artId === 'leg_hourglass' && !timers) return wait('It needs a running Bounty timer. This class has none right now.');
    if ((artId === 'leg_aurum' && voucher >= 50) || (artId === 'leg_aurum_silver' && voucher >= 25)) return wait(`${who} already has ${voucher}% off the next Market buy. Spend that first.`);
    if ((artId === 'leg_gilded' && score.hasGildedEffect)
        || (artId === 'leg_quill' && score.storyWeaverDoubleNext)
        || (artId === 'leg_bulwark' && score.fortuneFavorArmed)
        || (artId === 'leg_protagonist' && score.pendingHeroStatus)
        || (artId === 'leg_glory_banner' && Number(score.gloryBannerCharges) > 0)
        || (artId === 'leg_compassion' && score.peerBoonFreeMonthKey && score.peerBoonFreeMonthKey === monthKey)) return spare('Keep this one until that is finished.');
    return { tone: 'ready', title: 'Ready to use', text: count > 1 ? `Any time you like. ${count} uses left.` : 'Any time you like. It works once.' };
}

/** "Kept The Artist's Promise: I draw a comic." → { oath, promise } (Star-Ember keepsakes). */
export function splitKeptPromise(text) {
    const match = /^Kept\s+(.+?):\s+(.+)$/s.exec(String(text || '').trim());
    return match ? { oath: match[1].trim(), promise: match[2].trim() } : null;
}

/** What stands on the stage: a relic with its aurora, a keepsake's drawing, the item's own picture, or our chest. */
function stageArt({ id = '', artId = '', image = '', tier = '', kind = '' }) {
    const relic = artId ? legendaryArtLive(artId, { className: 'lg-live itw-drawing itw-relic' }) : '';
    if (relic) return { html: relic };
    const keepsake = keepsakeDrawing(id);
    if (keepsake) return { html: keepsakeArt(keepsake) };
    if (image) {
        // a drawing sent as an address has no background to flow out; it stands on the stone instead
        if (/^data:image\/svg/i.test(image)) return { html: `<img class="itw-drawing" src="${escItem(image)}" alt="" draggable="false">` };
        return { picture: image };
    }
    return { html: kind === 'relic' ? bottleArt() : chestArt(tier) };
}

const motes = `<span class="itw-motes" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;

/**
 * The stage. A picture's own background flows out over the whole window (styles/item_window.css);
 * a drawn thing floats over a stone between silks in its own colour.
 */
export function sceneHtml(item, look) {
    const art = stageArt(item);
    const tones = `--tone:${look.tone};--deep:${look.deep}`;
    if (art.picture) {
        return `
        <div class="itw-scene itw-scene--picture" style="${tones};--pic:${escItem(cssPicture(art.picture))}">
            <span class="itw-flow" aria-hidden="true"></span>
            <span class="itw-dim" aria-hidden="true"></span>
            <span class="itw-art" data-itw-art><img class="itw-picture" src="${escItem(art.picture)}" alt="" decoding="sync" draggable="false"></span>
            ${motes}
        </div>`;
    }
    return `
        <div class="itw-scene itw-scene--drawn" style="${tones}">
            <span class="itw-silk" aria-hidden="true"></span>
            ${stoneArt()}
            <span class="itw-art" data-itw-art><span class="itw-float">${art.html}</span></span>
            ${motes}
        </div>`;
}

export const closeButton = (attr) => `<button type="button" class="itw-close" ${attr} aria-label="Close">${itemSign('cross')}</button>`;

export function kickerHtml(text, sign) {
    return `<p class="itw-kicker">${itemSign(sign)}<span>${escItem(text)}</span></p>`;
}

/** Long names take a smaller size, so nothing is ever cut. */
export function titleHtml(id, text) {
    const n = String(text || '').length;
    const longest = Math.max(0, ...String(text || '').split(/\s+/).map((w) => w.length));
    const size = n > 44 || longest > 18 ? ' is-longer' : n > 22 || longest > 13 ? ' is-long' : '';
    return `<h2 id="${id}" class="itw-name${size}">${escItem(text)}</h2>`;
}

export function faceHtml(student, words) {
    const face = student?.avatar
        ? `<img src="${escItem(student.avatar)}" alt="" decoding="async">`
        : escItem(String(student?.name || '?').trim().charAt(0).toUpperCase() || '?');
    return `<p class="itw-owner"><span class="itw-owner__face">${face}</span><span>${words}</span></p>`;
}

export function momentHtml(moment) {
    const sign = { ready: 'bolt', spare: 'hourglass', wait: 'wait', kept: 'heart' }[moment.tone] || 'bolt';
    return `<p class="itw-moment is-${moment.tone}">${itemSign(sign)}<span>${moment.title ? `<b>${escItem(moment.title)}</b> ` : ''}${escItem(moment.text)}</span></p>`;
}

function storyHtml(info) {
    if (info.kept) {
        return `
            <figure class="itw-promise">
                <figcaption>Kept ${escItem(info.kept.oath)}</figcaption>
                <blockquote>${escItem(info.kept.promise)}</blockquote>
            </figure>`;
    }
    if (info.kind === 'keepsake' && info.description) return `<figure class="itw-promise"><blockquote>${escItem(info.description)}</blockquote></figure>`;
    return info.description ? `<p class="itw-story${info.description.length > 170 ? ' is-long' : ''}">${escItem(info.description)}</p>` : '';
}

function setHtml(set) {
    if (!set) return '';
    const sockets = Array.from({ length: set.need }, (_, i) => `<i class="${i < set.inSet ? 'is-filled' : ''}">${i < set.inSet ? itemSign(set.tier) : ''}</i>`).join('');
    const filled = set.filled ? `<span>${set.filled} set${set.filled === 1 ? '' : 's'} filled.</span> ` : '';
    return `
        <div class="itw-set">
            <span class="itw-set__row" aria-hidden="true">${sockets}</span>
            <span class="itw-set__words"><b>${escItem(charmSetRule(set.tier).replace(' Gold', ''))} ${GOLD_COIN_HTML}<span class="sr-only"> Gold</span></b><span>${filled}<span>${set.toNext} more for the next.</span></span></span>
        </div>`;
}

const tagsHtml = (tags) => (tags.length
    ? `<ul class="itw-tags">${tags.map((t) => `<li>${itemSign(t.icon)}<span>${escItem(t.text)}</span></li>`).join('')}</ul>`
    : '');

const KIND_SIGNS = { relic: 'relic', keepsake: 'flame', treasure: 'chest' };

/** The close-up's words. `info` comes from describeSatchelItem (itemCloseUp.js). */
export function closeUpWordsHtml(info, student) {
    return `
        <div class="itw-words">
            ${kickerHtml(info.kicker, info.tier || KIND_SIGNS[info.kind])}
            ${titleHtml('icu-title', info.name)}
            ${student ? faceHtml(student, `<b>${escItem(info.owner)}</b>’s ${escItem(info.ownerWord)}`) : ''}
            ${storyHtml(info)}
            ${setHtml(info.set)}
            ${info.status ? momentHtml(info.status) : ''}
            ${tagsHtml(info.tags)}
        </div>
        <div class="itw-actions">
            ${info.action ? `<button type="button" class="itw-btn itw-btn--${info.action.quiet ? 'quiet' : 'gold'}" data-icu="use">${itemSign('use')}<span>${escItem(info.action.label)}</span></button>` : ''}
            <button type="button" class="itw-btn itw-btn--quiet" data-icu="close"><span>${info.action ? 'Keep it' : 'Back'}</span></button>
        </div>`;
}

export function pagerHtml(at, count) {
    if (count < 2) return '';
    return `
        <button type="button" data-icu="prev" aria-label="Previous item">${arrowSign('prev')}</button>
        <span aria-live="polite"><b>${at + 1}</b> of ${count} <span class="itw-pager__more">in the Satchel</span></span>
        <button type="button" data-icu="next" aria-label="Next item">${arrowSign('next')}</button>`;
}
