// ui/core/heroStageView.mjs: HTML for the Hero Stage, the card behind every portrait in the app.
// Pure: no state, no DOM. `ui/core/avatar.js` gathers the data and wires the clicks.
// The hero is the sun over the village: one star of light stands around the portrait for every star won
// this month. Beside it lie the counts, the road of the Hero Path, spells working now and the Satchel.
import { legendaryArtSvg } from '../../features/legendaryArt.mjs';
import { draw, shade, glint, star, charmSrc } from '../../features/homeCharms.mjs';
import { powerIconHtml, isPower } from '../powerIcons.mjs';
import { goldCoinHtml } from '../../utils/goldCoin.js';

export function escStage(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/** 12 → "12", 12.5 → "12.5", junk → "0". */
export function formatStageNumber(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    return String(Math.round(n * 10) / 10);
}

export const STAGE_TILE_LIMIT = 7;

/* ---------- Drawings of the card's own ---------- */
const OWN = {
    tree: `${shade(32, 59, 16)}<path d="M29 58C30 48 29 42 24 36L28 34L32 39L37 32L41 35C36 41 35 48 37 58Z" fill="{wood}"/><circle cx="19" cy="28" r="13" fill="{emerald*}"/><circle cx="45" cy="28" r="13" fill="{emerald*}"/><circle cx="32" cy="18" r="15" fill="{emerald*}"/>${star(32, 17, 6, '{gold}')}<circle cx="18" cy="29" r="4" fill="{ruby*}"/><circle cx="46" cy="29" r="4" fill="{sapphire*}"/>${glint(25, 9, 5, 2.4)}`,
    bag: `${shade(32, 59, 22)}<path d="M20 22C20 5 44 5 44 22H39C39 12 25 12 25 22Z" fill="{wood}"/><rect x="8" y="20" width="48" height="37" rx="10" fill="{wood}"/><path d="M8 30C8 23 12 20 18 20H46C52 20 56 23 56 30V36C40 46 24 46 8 36Z" fill="{honey}"/><rect x="26" y="34" width="12" height="12" rx="3.500" fill="{gold}"/><circle cx="32" cy="39.500" r="2.200" fill="#8a4b10"/>${glint(20, 25, 7, 2.2, -8)}`,
    up: `<circle cx="32" cy="32" r="27" fill="{amethyst*}"/><path d="M32 13L49 32H39V49H25V32H15Z" fill="{gold}"/>${glint(23, 16, 7, 3)}`,
    bolt: `<circle cx="32" cy="32" r="27" fill="{ember*}"/><path d="M36 11L18 36H30L27 53L46 27H34Z" fill="{paper}"/>`,
    cross: `<path d="M18 13L32 27L46 13L51 18L37 32L51 46L46 51L32 37L18 51L13 46L27 32L13 18Z" fill="{wood}"/>`
};
const drawn = new Map();
function charm(name, cls = '') {
    if (!drawn.has(name)) drawn.set(name, OWN[name] ? draw(OWN[name]) : charmSrc(name));
    return `<img class="hs-charm${cls ? ` ${cls}` : ''}" src="${drawn.get(name)}" alt="" draggable="false">`;
}

/** What each road is walked with: a virtue's own icon, or a charm for the roads that are not virtues. */
const ROAD_CHARM = { scholar_s_bonus: 'scroll', welcome_back: 'compass', peer_boon: 'heart' };
const roadIcon = (reason) => (isPower(reason) ? powerIconHtml(reason) : charm(ROAD_CHARM[reason] || 'target'));

/** One of the doors at the hero's feet. */
function doorHtml(action, tone, icon, title, hint) {
    return `<button type="button" class="hs-door hs-door--${tone}" data-hs-action="${action}">
                    <span class="hs-door__gem" aria-hidden="true">${charm(icon)}</span>
                    <span class="hs-door__text"><b>${escStage(title)}</b><small>${escStage(hint)}</small></span>
                </button>`;
}

/* ---------- The ring of stars ---------- */
export const HALO_LIMIT = 37;
/**
 * Where each star of the month stands round the portrait: [{x, y, r, today}] on a 400 board with the
 * portrait (radius 100) in the middle. They spread from the top to both sides and leave the foot free
 * for the name; a half star is a small one.
 */
export function haloStars(monthStars, todayStars = 0) {
    const n = Math.max(0, Math.min(HALO_LIMIT, Math.ceil((Number(monthStars) || 0) - 0.001)));
    const half = n > 0 && n < HALO_LIMIT && (Number(monthStars) % 1) > 0;
    const fresh = Math.min(n, Math.ceil(Number(todayStars) || 0));
    return Array.from({ length: n }, (_, i) => {
        const outer = i >= 17;
        const [k, room, step, far] = outer ? [i - 17, n - 17, 12, 166] : [i, Math.min(n, 17), 14.6, 133];
        const a = ((k - (room - 1) / 2) * step - 90) * Math.PI / 180;
        return {
            x: Math.round((200 + Math.cos(a) * far) * 10) / 10,
            y: Math.round((200 + Math.sin(a) * far) * 10) / 10,
            r: half && i === n - 1 ? 7 : 11.5,
            today: i >= n - fresh
        };
    });
}

const starPath = (x, y, r) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const d = i % 2 ? r * 0.52 : r;
    return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
}).join('L');

function haloHtml(stats) {
    const stars = haloStars(stats.monthlyStars, stats.todayStars);
    if (!stars.length) return '';
    return `<svg class="hs-halo" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
            <defs><radialGradient id="hs-star-light" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd54a"/><stop offset="1" stop-color="#e08a12"/></radialGradient></defs>
            ${stars.map((s, i) => `<path class="hs-halo__star${s.today ? ' is-today' : ''}" style="--i:${i}" d="M${starPath(s.x, s.y, s.r)}Z"/>`).join('')}
        </svg>`;
}

/**
 * Tiles for the Satchel peek: every relic stack first (ready to use), then the newest treasures.
 * `readyCharms` holds inventory indices whose treasure charm is awake. Returns { tiles, more }.
 */
export function stageSatchelTiles(satchel, { limit = STAGE_TILE_LIMIT, readyCharms = [] } = {}) {
    const awake = new Set(readyCharms);
    const relics = (Array.isArray(satchel?.relics) ? satchel.relics : []).map((r) => ({
        index: r.indices?.[0] ?? 0, name: r.name, artId: r.artId, icon: r.icon, image: r.image,
        count: r.count || 1, kind: 'relic', ready: true,
    }));
    const treasures = (Array.isArray(satchel?.treasures) ? satchel.treasures : []).map((t) => ({
        index: t.index, name: t.name, icon: t.icon, image: t.image, artId: '', count: 1,
        kind: t.kind === 'keepsake' ? 'keepsake' : 'treasure', tier: t.tier || '',
        ready: awake.has(t.index),
    }));
    const all = [...relics, ...treasures];
    const cap = Math.max(0, Math.floor(Number(limit) || 0));
    // A lone extra tile is better shown than hidden behind "+1".
    const shown = all.length <= cap + 1 ? all : all.slice(0, cap);
    return { tiles: shown, more: all.length - shown.length };
}

function artHtml(item) {
    const art = item.artId ? legendaryArtSvg(item.artId, { className: 'lg-art lg-art--stage' }) : '';
    if (art) return art;
    if (item.image) return `<img src="${escStage(item.image)}" alt="" loading="lazy" draggable="false">`;
    return `<span class="hs-emoji" aria-hidden="true">${escStage(item.icon || '📦')}</span>`;
}

function tileHtml(tile, i) {
    const kindClass = tile.kind === 'relic' ? ' is-relic' : tile.kind === 'keepsake' ? ' is-keepsake' : '';
    const tierClass = tile.tier ? ` is-${escStage(tile.tier)}` : '';
    const readyWord = tile.ready ? (tile.kind === 'relic' ? ', ready to use' : ', charm awake') : '';
    return `
        <li style="--i:${i}">
            <button type="button" class="hs-thing${kindClass}${tierClass}${tile.ready ? ' is-ready' : ''}" data-hs-zoom="${tile.index}"
                title="${escStage(tile.name)}" aria-label="Look closer at ${escStage(tile.name)}${readyWord}">
                ${artHtml(tile)}
                ${tile.count > 1 ? `<span class="hs-stack">×${tile.count}</span>` : ''}
                ${tile.ready ? `<span class="hs-ready" aria-hidden="true">${charm('bolt')}</span>` : ''}
            </button>
        </li>`;
}

function jewelHtml({ tone, icon, value, label, extra = '' }) {
    const n = formatStageNumber(value);
    return `
        <div class="hs-jewel hs-jewel--${tone}" role="listitem">
            <span class="hs-jewel__icon" aria-hidden="true">${icon}</span>
            <span class="hs-jewel__words"><b data-hs-count="${n}">${n}</b><small>${label}</small></span>
            ${extra}
        </div>`;
}

/* ---------- The road of the Hero Path ---------- */
/** The road's height (% of its strip) at `t` (0 the start, 1 the end). */
export const roadY = (t) => 50 + Math.sin(t * Math.PI * 2.4 + 0.5) * 21;
const ROAD_IN = 0.035;
/** Level stones sit evenly along the road; the first step starts at its very beginning. */
export const stoneAt = (i, count) => ROAD_IN + ((i + 1) / count) * (1 - ROAD_IN * 2.4);
const roadLine = Array.from({ length: 61 }, (_, i) => `${i * 10} ${roadY(i / 60).toFixed(1)}`).join('L');

function pathHtml(path) {
    if (!path) return '';
    const p = path.progress || {};
    const pct = Math.max(0, Math.min(1, Number(p.pct) || 0));
    const titles = path.titles?.length ? path.titles : Array.from({ length: Math.max(path.level, p.nextLevel || 0, 1) }, (_, i) => `Level ${i + 1}`);
    const count = titles.length;
    const from = path.level > 0 ? stoneAt(path.level - 1, count) : ROAD_IN;
    const at = p.mastered || path.level >= count ? stoneAt(count - 1, count) : from + (stoneAt(path.level, count) - from) * pct;
    let note = '';
    let bar = '';
    if (p.mastered) {
        note = `<p class="hs-path-note">Path mastered. Every level is won.</p>`;
    } else if (p.nextLevel) {
        const toNext = formatStageNumber(p.toNext);
        bar = ` role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}" aria-label="Progress to level ${p.nextLevel}"`;
        note = `<p class="hs-path-note">${toNext} more ${escStage(toNext === '1' ? (p.unitOne || `${p.reasonLabel || ''} star`) : (p.unitMany || `${p.reasonLabel || ''} stars`))} to <b>${escStage(p.nextTitle || `Level ${p.nextLevel}`)}</b></p>`;
    }
    const stones = titles.map((title, i) => {
        const x = stoneAt(i, count);
        const kind = i < path.level ? 'is-won' : i === path.level ? 'is-next' : 'is-far';
        return `<span class="hs-stone ${kind}" style="left:${(x * 100).toFixed(1)}%;top:${roadY(x).toFixed(1)}%;--i:${i}" title="Level ${i + 1}: ${escStage(title)}">${i < path.level ? charm('star') : i + 1}</span>`;
    }).join('');
    const walker = p.mastered ? '' : `<span class="hs-walker" style="left:${(at * 100).toFixed(1)}%;top:${roadY(at).toFixed(1)}%">${path.avatar ? `<img src="${escStage(path.avatar)}" alt="" draggable="false">` : charm('banner')}</span>`;
    return `<section class="hs-path hs-sheet" style="--hs-path:${escStage(path.color || '#8b5cf6')}" aria-label="Hero Path">
            <div class="hs-path-head"><span class="hs-path-icon" aria-hidden="true">${roadIcon(path.reason)}</span>
                <span class="hs-path-name"><b>${escStage(path.name)} Path</b><small>${path.level > 0 ? `Level ${path.level} · ${escStage(path.title)}` : 'Starting out'}</small></span>
                ${note}</div>
            <div class="hs-path-${p.nextLevel ? 'road' : 'walked'}"${bar} style="--pct:${(p.mastered ? 1 : pct).toFixed(3)};--way:${at.toFixed(3)}">
                <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="hs-road-bed" d="M${roadLine}"/><path class="hs-road-top" d="M${roadLine}"/></svg>
                <svg class="hs-road-lit" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M${roadLine}"/></svg>
                ${stones}${walker}
            </div>
        </section>`;
}

/** Stars, Gold, spells working now and the Satchel peek: the part that re-renders after an item is used. */
export function renderHeroStageBodyHtml({ stats = {}, path = null, effects = [], satchel = { tiles: [], more: 0 }, total = 0, ready = 0, firstName = 'This hero' }) {
    const today = Number(stats.todayStars) || 0;
    const statsHtml = `
        <div class="hs-jewels" role="list" aria-label="Stars and Gold">
            ${jewelHtml({ tone: 'star', icon: charm('star'), value: stats.monthlyStars, label: 'This month',
                extra: today > 0 ? `<span class="hs-today">+${formatStageNumber(today)} today</span>` : '' })}
            ${jewelHtml({ tone: 'year', icon: charm('crown'), value: stats.totalStars, label: 'This year' })}
            ${jewelHtml({ tone: 'gold', icon: goldCoinHtml(), value: stats.gold, label: 'Gold' })}
        </div>`;

    const effectsHtml = effects.length ? `
        <section class="hs-spells" aria-label="Working now">
            <ul>${effects.map((e, i) => `
                <li style="--i:${i}"><span class="hs-spell-art" aria-hidden="true">${(e.artId && legendaryArtSvg(e.artId)) || escStage(e.icon)}</span><span class="hs-spell-text"><b>${escStage(e.title)}</b><small>${escStage(e.body)}</small></span><em>Working now</em></li>`).join('')}
            </ul>
        </section>` : '';

    const name = `${escStage(firstName)}'s Satchel`;
    const sub = total === 0
        ? 'Empty for now'
        : `${total} item${total === 1 ? '' : 's'}${ready > 0 ? ` · <em>${ready} ready to use</em>` : ''}`;
    const pocket = total === 0
        ? `<p class="hs-pocket-empty">Relics, quiz prizes and kept promises will sparkle here.</p>`
        : `<ul class="hs-pocket">${satchel.tiles.map(tileHtml).join('')}${satchel.more > 0
            ? `<li style="--i:${satchel.tiles.length}"><button type="button" class="hs-thing hs-thing--more" data-hs-action="vault" aria-label="${satchel.more} more in the Satchel">+${satchel.more}</button></li>`
            : ''}</ul>`;

    return `
        ${statsHtml}
        ${pathHtml(path)}
        ${effectsHtml}
        <section class="hs-satchel hs-sheet" aria-label="Satchel">
            <button type="button" class="hs-satchel-head" data-hs-action="vault">
                ${charm('bag', 'hs-bag')}
                <span class="hs-satchel-title"><b>${name}</b><small>${sub}</small></span>
                <span class="hs-open">Open</span>
            </button>
            ${pocket}
        </section>`;
}

/** The painted land of the hour behind the whole card. `land` = { src, light: 'day'|'golden'|'night', clouds: [src] }. */
const landHtml = (land) => `<div class="hs-land" aria-hidden="true">
                ${(land.clouds || []).map((src, i) => `<img class="hs-cloud hs-cloud--${i + 1}" src="${escStage(src)}" alt="" draggable="false">`).join('')}
                ${land.src ? `<img class="hs-land__pic" src="${escStage(land.src)}" alt="" draggable="false" decoding="async">` : ''}
            </div>`;

const CLOSE = `<button type="button" class="hs-close" data-hs-action="close" aria-label="Close">${charm('cross')}</button>`;
const sunHtml = (inner = '', halo = '') => `<div class="hs-sun">
                    <span class="hs-rays" aria-hidden="true"></span>
                    ${halo}
                    <div class="hs-portrait-slot" data-hs-portrait></div>
                    ${inner}
                </div>`;

/** A portrait of someone who is not on the list any more: the picture over the land, and nothing else. */
export const renderPortraitOnlyHtml = ({ land = {}, name = '' } = {}) => `
        <div class="hs-card hs-card--bare" role="dialog" aria-modal="true" aria-label="${escStage(name || 'Portrait')}" data-light="${escStage(land.light || 'day')}"${land.snow ? ' data-snow' : ''}>
            ${landHtml(land)}${CLOSE}
            <div class="hs-scene">${sunHtml()}${name ? `<div class="hs-id"><h2 class="hs-name">${escStage(name)}</h2></div>` : ''}</div>
        </div>`;

/**
 * The whole Hero Stage card.
 * @param {{ student: {id:string,name:string}, classLabel?: string, classHtml?: string,
 *   path?: {name:string,title:string,level:number,reason?:string,titles?:string[],avatar?:string,color?:string,progress?:object}|null,
 *   guild?: {name:string,emoji?:string,emblem?:string,primary:string}|null, shines?: {reason:string,label:string}|null,
 *   land?: {src?:string,light?:string,snow?:boolean,clouds?:string[]},
 *   pendingSkillChoice?: boolean, hasFamiliar?: boolean, showSkillTree?: boolean, showFolio?: boolean,
 *   stats: {monthlyStars:number,totalStars:number,gold:number,todayStars?:number}, effects?: Array,
 *   satchel: {tiles:Array,more:number}, total: number, ready?: number }} view
 */
export function renderHeroStageHtml(view) {
    const { student, classLabel = '', classHtml = '', path = null, guild = null, shines = null, land = {}, pendingSkillChoice = false, hasFamiliar = false, showSkillTree = true, showFolio = false } = view;
    const firstName = String(student.name || 'Hero').trim().split(/\s+/)[0] || 'Hero';
    const titleId = `hs-name-${escStage(student.id)}`;

    const chips = [
        classHtml || classLabel ? `<span class="hs-chip">${classHtml || escStage(classLabel)}</span>` : '',
        shines ? `<span class="hs-chip hs-chip--shines">${powerIconHtml(shines.reason)}<span>Shines in ${escStage(shines.label)}</span></span>` : '',
    ].join('');

    const drape = guild
        ? `<div class="hs-drape"><span class="hs-drape__cloth" aria-hidden="true"></span><span class="hs-drape__crest" aria-hidden="true">${guild.emblem ? `<img src="${escStage(guild.emblem)}" alt="" draggable="false">` : escStage(guild.emoji || '')}</span><span class="hs-drape__name">${escStage(guild.name)}</span></div>`
        : '';

    const styleVars = [
        guild ? `--hs-accent:${escStage(guild.primary)}` : '',
        path?.color ? `--hs-aura:${escStage(path.color)}` : '',
    ].filter(Boolean).join(';');

    const companions = `${hasFamiliar ? `<button type="button" class="hs-familiar" data-hs-action="familiar" aria-label="Meet ${escStage(firstName)}'s Familiar" title="${escStage(firstName)}'s Familiar"></button>` : ''}
                    ${pendingSkillChoice && showSkillTree ? `<button type="button" class="hs-levelup" data-hs-action="skills" aria-label="Level up! Open the Skill Tree" title="Level up! Open the Skill Tree">${charm('up')}</button>` : ''}`;

    return `
        <div class="hs-card" role="dialog" aria-modal="true" aria-labelledby="${titleId}" data-student-id="${escStage(student.id)}" data-light="${escStage(land.light || 'day')}"${land.snow ? ' data-snow' : ''}
            ${styleVars ? `style="${styleVars}"` : ''}>
            ${landHtml(land)}
            ${drape}
            ${CLOSE}
            <div class="hs-scene">
                ${sunHtml(companions, haloHtml(view.stats || {}))}
                <div class="hs-id">
                    <h2 id="${titleId}" class="hs-name${String(student.name || '').length > 17 ? ' is-long' : ''}">${escStage(student.name)}</h2>
                    ${chips ? `<div class="hs-chips">${chips}</div>` : ''}
                </div>
                <footer class="hs-actions">
                    ${doorHtml('stats', 'sky', 'castle', 'Hero Stats', 'The year in stars')}
                    ${showFolio ? doorHtml('folio', 'ruby', 'book', 'Scholar\u2019s Folio', 'Trials and marks') : ''}
                    ${showSkillTree ? doorHtml('skills', `violet${pendingSkillChoice ? ' is-levelup' : ''}`, 'tree',
        'Skill Tree', pendingSkillChoice ? 'Level up! Pick a skill' : 'Path and skills') : ''}
                </footer>
            </div>
            <div class="hs-body" data-hs-body>
                ${renderHeroStageBodyHtml({ ...view, firstName })}
            </div>
        </div>`;
}
