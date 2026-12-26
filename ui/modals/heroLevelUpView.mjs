// The hero level-up moment: the model and markup (no DOM, so it can be tested in node).
// The modal itself, its timeline and sparks live in ui/modals/heroLevelUp.js;
// styles in styles/hero_level_up.css (.hlu-*).
import { escapeHtml as esc } from '../../utils/html.mjs';
import { heroFaceAttr } from '../core/heroFace.mjs';
import { heroRankBadgeHtml } from '../heroRankBadge.mjs';
import { skillIconHtml } from '../skillIcons.mjs';
import { treeArtHtml, treeBloom, treeRows } from '../heroTree.mjs';

/** When each piece arrives, in ms from opening. The burst is the moment the new level lights. */
export const HLU_TIMELINE = Object.freeze({
    medal: 180,
    ladder: 620,
    burst: 1450,
    ribbon: 1800,
    details: 2150,
    actions: 2400,
    done: 2900
});

function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return '124, 58, 237';
    const n = parseInt(m[1], 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/**
 * Everything the moment shows, from the level-up info and the hero's skill tree.
 * `tree` is HERO_SKILL_TREE[heroClass] (titles, levels, auraColor).
 */
export function buildHeroLevelUpModel({ studentId = '', studentName, newHeroLevel, heroClass, avatar = '', living = false, tree = null, waiting = 0 } = {}) {
    const name = String(studentName || 'Hero').trim() || 'Hero';
    const levels = Math.max(1, tree?.levels?.length || tree?.titles?.length || 1);
    const level = Math.min(levels, Math.max(1, Math.floor(Number(newHeroLevel) || 1)));
    const titles = tree?.titles || [];
    const title = titles[level - 1] || heroClass || 'Hero';
    const branches = tree?.levels?.[level - 1]?.branches || [];
    return {
        studentId,
        name,
        initial: name.charAt(0).toUpperCase(),
        avatar: String(avatar || ''),
        living: Boolean(living),
        heroClass: String(heroClass || ''),
        aura: tree?.auraColor || '#7c3aed',
        auraRgb: hexToRgb(tree?.auraColor),
        level,
        levels,
        title,
        prevTitle: level > 1 ? (titles[level - 2] || '') : '',
        isMax: level >= levels,
        paths: branches.slice(0, 2).map((b) => ({ id: b.id || '', name: b.name || '' })),
        // The tree in bloom up to the old level, then up to the boughs of the new one.
        bloomFrom: treeBloom(levels, level - 1, 0),
        bloomTo: level >= levels ? treeBloom(levels, levels) : treeBloom(levels, level - 1, 1),
        waiting: Math.max(0, Math.floor(Number(waiting) || 0))
    };
}

/** When each rung of the ladder lights: the old ones climb quickly, the new one lights at the burst. */
export function ladderDelays(level, t = HLU_TIMELINE) {
    const held = Math.max(0, level - 1);
    const span = t.burst - t.ladder - 260;
    const step = held > 0 ? Math.min(150, span / held) : 0;
    return Array.from({ length: level }, (_, i) => (i < held ? Math.round(t.ladder + 140 + i * step) : t.burst));
}

const KICKER = 'LEVEL UP!';

/** The line under the buttons when more heroes levelled up at the same time. */
export function waitingText(count) {
    return count === 1 ? 'One more hero levelled up too!' : `${count} more heroes levelled up too!`;
}

export function buildHeroLevelUpHtml(model, t = HLU_TIMELINE) {
    const m = model;
    const delays = ladderDelays(m.level, t);
    const rows = treeRows(m.levels);
    const at = ([x, y]) => `left:${x}%;top:${y}%`;
    const seat = rows[m.level - 1];
    // The portrait climbs from the seat of the level before (or from the grass) to the new one.
    const from = m.level > 1 ? rows[m.level - 2][2][1] : 96;
    const face = m.avatar
        ? `<img src="${esc(m.avatar)}" alt="" class="hlu-medal__img" decoding="async">`
        : `<span${heroFaceAttr(m.studentId)} class="hlu-medal__initial">${esc(m.initial)}</span>`;
    const kicker = [...KICKER].map((ch, i) =>
        `<span style="--d:${t.burst + 60 + i * 45}ms">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('');
    const ladder = rows.map((row, i) => {
        const n = i + 1;
        const cls = n < m.level ? 'is-held' : n === m.level ? 'is-new' : 'is-ahead';
        return `<li class="hlu-rung ${cls}" style="${at(row[2])}${n <= m.level ? `;--d:${delays[i]}ms` : ''}"><span>${n}</span></li>`;
    }).join('');
    const orbs = m.paths.map((p, i) => (p.id ? `<span class="hlu-orb" style="${at(seat[i % 2])};--d:${t.ribbon + i * 160}ms">${skillIconHtml(p.id)}</span>` : '')).join('');
    const sub = m.isMax
        ? `The highest rank ${/^[AEIOU]/i.test(m.heroClass) ? 'an' : 'a'} ${esc(m.heroClass)} can reach!`
        : `${esc(m.heroClass)}, level ${m.level} of ${m.levels}`;
    const paths = m.paths.length
        ? `<div class="hlu-paths" style="--d:${t.details}ms">
                <p class="hlu-paths__lead">A new skill is waiting. Pick one:</p>
                <div class="hlu-paths__row">
                    ${m.paths.map((p, i) => `${i ? '<span class="hlu-paths__or">or</span>' : ''}<span class="hlu-path">${skillIconHtml(p.id, 'hlu-path__icon')}${esc(p.name)}</span>`).join('')}
                </div>
            </div>`
        : `<p class="hlu-paths hlu-paths__lead" style="--d:${t.details}ms">A new skill is waiting in the Skill Tree!</p>`;
    const waiting = m.waiting
        ? `<p class="hlu-queue" style="--d:${t.actions}ms">${waitingText(m.waiting)}</p>`
        : '';
    const later = m.waiting ? 'Next hero' : 'Later';
    return `
        <div class="hlu-sky" data-hlu-backdrop><div class="hlu-land" aria-hidden="true"></div></div>
        <div class="hlu-stage" data-hlu-backdrop>
            <div class="hlu-scene" data-hlu-backdrop>
                <div class="hlu-canvas">
                    <span class="hlu-rays" style="${at(seat[2])}" aria-hidden="true"></span>
                    ${treeArtHtml(m.heroClass, m.bloomFrom)}
                    <ol class="hlu-ladder" aria-label="Level ${m.level} of ${m.levels}">${ladder}</ol>
                    ${orbs}
                    <div class="hlu-medal" style="${at(seat[2])};--from:${Math.round((from - seat[2][1]) * 10) / 10};--d:${t.medal}ms">
                        <span class="hlu-medal__wave" aria-hidden="true"></span>
                        <span class="hlu-medal__wave hlu-medal__wave--2" aria-hidden="true"></span>
                        <span class="hlu-medal__face">${face}</span>
                        <span class="hlu-gem" aria-hidden="true"><span class="hlu-gem__old">${m.level - 1 || ''}</span><span class="hlu-gem__new">${m.level}</span></span>
                    </div>
                </div>
                ${m.living ? '<div class="hlu-hero" data-hlu-backdrop></div>' : ''}
            </div>
            <div class="hlu-words" data-hlu-backdrop>
                <p class="hlu-kicker" aria-hidden="true">${kicker}</p>
                <h2 id="hlu-title" class="hlu-name" style="--d:${t.ladder}ms"><span class="hlu-sr">Level up! </span>${esc(m.name)}</h2>
                <div class="hlu-ribbon${m.isMax ? ' hlu-ribbon--max' : ''}" style="--d:${t.ribbon}ms">
                    <span class="hlu-ribbon__body">${heroRankBadgeHtml({ cls: m.heroClass, level: m.level, maxLevel: m.levels }, 'hlu-ribbon__badge')}<span class="hlu-ribbon__title">${esc(m.title)}</span></span>
                </div>
                <p class="hlu-sub" style="--d:${t.ribbon + 160}ms">${sub}</p>
                ${paths}
                <div class="hlu-actions" style="--d:${t.actions}ms">
                    <button type="button" id="hero-level-up-skill-tree-btn" class="hlu-btn hlu-btn--gold" data-hlu="skills">Choose a skill</button>
                    <button type="button" id="hero-level-up-close-btn" class="hlu-btn hlu-btn--ghost" data-hlu="later">${later}</button>
                </div>
                ${waiting}
            </div>
        </div>
        <div class="hlu-fx" aria-hidden="true"></div>`;
}
