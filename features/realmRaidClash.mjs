/**
 * The Raid Hall's doors: a hero's sword and Eldhorn's shield clash to open the hall (the dark
 * curtain splits along the clash line) and cross again to close it. Pure string builders; the
 * motion is in styles/realm_raid.css (.rr-clash, transform and opacity only).
 */
import { escapeHtml as esc } from '../utils/html.mjs';
import { coatFor, sigilShape } from './realmRaidArt.mjs';

const INK = '#1b1630';

/** The heroes' sword, point up (inked, a bright fuller, gold guard, star pommel). */
export function clashSwordSvg(id = 'rrcs') {
    return `<svg viewBox="0 0 80 320" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="#cbd5e1"/><stop offset=".48" stop-color="#ffffff"/><stop offset=".52" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
            <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#b45309"/><stop offset=".5" stop-color="#fde68a"/><stop offset="1" stop-color="#b45309"/></linearGradient>
        </defs>
        <path d="M40,6 L54,34 L52,214 L28,214 L26,34 Z" fill="url(#${id}b)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M40,22 L40,206" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
        <path d="M33,40 L33,120" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>
        <path d="M6,212 C18,204 62,204 74,212 L74,226 C62,220 18,220 6,226 Z" fill="url(#${id}g)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="6" cy="219" r="6" fill="#fde68a" stroke="${INK}" stroke-width="3"/><circle cx="74" cy="219" r="6" fill="#fde68a" stroke="${INK}" stroke-width="3"/>
        <rect x="32" y="224" width="16" height="58" rx="5" fill="#7c2d12" stroke="${INK}" stroke-width="4"/>
        <path d="M33,236 L47,244 M33,250 L47,258 M33,264 L47,272" stroke="#c2410c" stroke-width="3"/>
        <path d="M40,280 L49,292 L40,312 L31,292 Z" fill="url(#${id}g)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M40,288 L42.5,294 L40,302 L37.5,294 Z" fill="#fff"/>
    </svg>`;
}

/** Eldhorn's shield in the season's coat: rim, rivets, boss, the season's sigil. */
export function clashShieldSvg(seasonId = 'winter', id = 'rrch') {
    const c = coatFor(seasonId);
    const rivets = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<circle cx="${(100 + Math.cos(a) * 86).toFixed(1)}" cy="${(100 + Math.sin(a) * 86).toFixed(1)}" r="4.5" fill="${c.metalLight}" stroke="${INK}" stroke-width="2"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs>
            <radialGradient id="${id}f" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${c.mantleLight}"/><stop offset="1" stop-color="${c.mantle}"/></radialGradient>
            <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.metalLight}"/><stop offset=".5" stop-color="${c.metal}"/><stop offset="1" stop-color="${c.metalDeep}"/></linearGradient>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#${id}r)" stroke="${INK}" stroke-width="5"/>
        <circle cx="100" cy="100" r="76" fill="url(#${id}f)" stroke="${INK}" stroke-width="4"/>
        ${rivets}
        <path d="M100,30 L100,170 M30,100 L170,100" stroke="${c.trim}" stroke-width="5" opacity=".55"/>
        <circle cx="100" cy="100" r="34" fill="${c.mantle}" stroke="${c.trim}" stroke-width="5"/>
        <g transform="translate(100 100) scale(1.15)">${sigilShape(seasonId, c.glow, c)}</g>
        <path d="M46,62 C60,40 84,30 104,30" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".45"/>
    </svg>`;
}

/**
 * The clash overlay. `mode` 'open' (sword and shield fly in, clash, the curtain splits) or 'close'
 * (the curtain slams shut, sword and shield cross on the seam). `title`/`small` show on opening.
 */
export function clashHtml(seasonId = 'winter', { mode = 'open', title = '', small = '', lite = false } = {}) {
    const sparks = lite ? '' : `<span class="rr-clash__sparks">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${Math.round(i * (360 / 14) + (i % 2) * 8)}deg;--r:${(7 + (i % 3) * 2.2).toFixed(1)}rem"></i>`).join('')}</span>`;
    return `<div class="rr-clash rr-clash--${mode} rr-clash--${esc(seasonId)}" aria-hidden="true">
        <span class="rr-clash__half rr-clash__half--a"></span>
        <span class="rr-clash__half rr-clash__half--b"></span>
        <span class="rr-clash__seam"></span>
        <span class="rr-clash__flash"></span>
        <span class="rr-clash__ring"></span>
        ${sparks}
        <span class="rr-clash__sword">${clashSwordSvg(`rrcs${mode}`)}</span>
        <span class="rr-clash__shield">${clashShieldSvg(seasonId, `rrch${mode}`)}</span>
        ${mode === 'open' && title ? `<p class="rr-clash__title">${small ? `<small>${esc(small)}</small>` : ''}<b>${esc(title)}</b></p>` : ''}
    </div>`;
}
