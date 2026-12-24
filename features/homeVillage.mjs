// The Home village: which painted picture fits the month and the light, which house each of
// today's lessons lives in, and the markup of the scene. Pure strings, no app state and no DOM
// (features/homeScene.js brings it to life). Pictures: tools/home-art/render.mjs.
import { escapeHtml as esc } from '../utils/html.mjs';
import { VILLAGE_MAP } from './homeVillageMap.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';

const LOOKS = ['january', 'february', 'march', 'april', 'may', 'june', 'summer', 'summer', 'september', 'october', 'november', 'december'];
const LIGHTS = { dawn: 'golden', day: 'day', golden: 'golden', twilight: 'night', night: 'night' };

const SNOWY = new Set(['december', 'january', 'february']);

/**
 * The picture for a moment: 'december-golden'. `light` and `tone` are the live sky's words for
 * the hour and the weather; real snow whitens the village whatever the month.
 */
export function villagePicture(month, light = 'day', tone = 'fair') {
    let look = LOOKS[((month % 12) + 12) % 12];
    if (tone === 'snow' && !SNOWY.has(look)) look = 'january';
    // Under a covered sky there is no golden sun on the roofs.
    const lit = LIGHTS[light] || 'day';
    return `${look}-${lit === 'golden' && tone !== 'fair' ? 'day' : lit}`;
}

/** The projector's clock tower beside that village: 'snow-golden' or 'green-day'. */
export function towerPicture(village) {
    const [look, light] = village.split('-');
    return `${SNOWY.has(look) ? 'snow' : 'green'}-${light}`;
}

// The best places first: the open front row, then the houses between them, then the back.
const WIDE_ORDER = [1, 2, 0, 3, 5, 6, 10, 4, 7];
/** Houses whose doorstep is hidden behind a neighbour carry their sign on the roof. */
const ON_ROOF = new Set([4, 7, 10]);
export const VILLAGE_ROOM = WIDE_ORDER.length;

/**
 * Gives each lesson a house, earliest on the left. More lessons than houses: the first ones that
 * still matter get a house and `more` says how many are left for the list below.
 */
export function placeLessons(rows, room = VILLAGE_ROOM) {
    const order = { now: 0, later: 1, past: 2 };
    const chosen = rows.length <= room ? rows : [...rows].sort((a, b) => order[a.status] - order[b.status] || (a.start ?? 9999) - (b.start ?? 9999)).slice(0, room);
    const kept = rows.filter((r) => chosen.includes(r));
    const houses = WIDE_ORDER.slice(0, kept.length).sort((a, b) => VILLAGE_MAP.wide[a].door[0] - VILLAGE_MAP.wide[b].door[0]);
    return {
        more: rows.length - kept.length,
        placed: kept.map((row, i) => {
            const house = houses[i]; const spot = VILLAGE_MAP.wide[house];
            const [x, y] = ON_ROOF.has(house) ? [spot.roof[0], spot.roof[1] + 2] : [spot.door[0], spot.door[1] - 2.6];
            return { row, house, x, y, chimney: spot.chimney };
        })
    };
}

/** One lesson's sign: gold for the teacher's own classes, carved wood for a colleague's. */
export function lessonSignHtml({ row, x, y, house }, { mine = false, index = 0 } = {}) {
    const c = row.cls;
    const time = row.status === 'now' ? `now · ${row.label}` : (c.timeStart || 'Today');
    const who = c.createdBy?.name || 'a colleague';
    const words = `${c.name}, ${time}${mine ? ', with you' : `, with ${who}`}. See the class list`;
    return `<button type="button" class="hv-sign schedule-class-peek-btn is-${row.status}${mine ? ' is-mine' : ''}${row.next ? ' is-next' : ''}" data-id="${esc(c.id)}" data-house="${house}"
        style="left:${x}%;--y:${y};--i:${index}" aria-label="${esc(words)}" title="${esc(mine ? `${c.name}, with you` : `${c.name}, with ${who}`)}">
        <span class="hv-sign__name"><span aria-hidden="true">${classLogoHtml(c.logo || '📚')}</span> ${esc(c.name)}</span>
        <span class="hv-sign__time">${row.status === 'past' ? '<i class="fas fa-check" aria-hidden="true"></i> ' : ''}${esc(time)}${mine && row.status !== 'now' ? ' · with you' : ''}</span>
    </button>`;
}

/** Everything that hangs in the village: signs, smoke from the houses in use, the light of a lesson. */
export function villageLessonsHtml(rows, mineIds = new Set()) {
    const { placed, more } = placeLessons(rows);
    const smoke = placed.filter((p) => p.row.status !== 'past').slice(0, 5)
        .map((p, i) => `<span class="hv-smoke" style="left:${p.chimney[0]}%;top:${p.chimney[1]}%;--i:${i}"><i></i><i></i><i></i></span>`).join('');
    const glow = placed.filter((p) => p.row.status === 'now')
        .map((p) => { const [x, y] = VILLAGE_MAP.wide[p.house].door; return `<span class="hv-lit" style="left:${x}%;top:${y}%"></span>`; }).join('');
    return {
        life: `${glow}${smoke}`,
        signs: placed.map((p, i) => lessonSignHtml(p, { mine: mineIds.has(p.row.cls.id), index: i })).join('')
            + (more ? `<button type="button" class="hv-sign hv-sign--more" data-home-more-lessons style="left:73%;--y:80;--i:${placed.length}"><span class="hv-sign__name">+${more} more</span><span class="hv-sign__time">see them all</span></button>` : '')
    };
}

/**
 * A special day's name, on bunting strung across the village: one letter to a flag, plain flags to
 * both ends. `slots` is the fewest flags on the cord.
 */
export function buntingHtml(day, { slots = 20 } = {}) {
    if (!day?.name) return '';
    const letters = [...day.name.toUpperCase()];
    const count = Math.max(slots, letters.length + 2);
    const first = Math.floor((count - letters.length) / 2);
    const at = (i) => { const x = (i + 0.5) / count; return [x * 100, 20 * (1 - x) + 60 * 4 * x * (1 - x)]; };
    const cord = Array.from({ length: 25 }, (_, i) => { const x = i / 24; return `${(x * 100).toFixed(1)} ${(20 * (1 - x) + 240 * x * (1 - x)).toFixed(1)}`; }).join('L');
    const flags = Array.from({ length: count }, (_, i) => {
        const letter = letters[i - first] || '';
        if (letter === ' ') return '';
        const [x, y] = at(i);
        return `<span class="hv-flag${letter ? '' : ' is-plain'}${i % 3 === 1 ? ' is-pale' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(1)}%;--i:${i};--c:var(--flag-${i % 3})"><i>${esc(letter)}</i></span>`;
    }).join('');
    return `<div class="hv-box hv-bunting" data-morph-key="bunting" data-scene="${esc(day.scene || 'holiday')}" role="img" aria-label="${esc(day.name)}"><div class="hv-bunting__cord" style="--n:${count}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${cord}"/></svg>${flags}</div></div>`;
}

/** The sails turn on the realm's windmill (their place in the picture: styles/home_village.css). */
const SAILS = `<span class="hv-sails"></span>`;

const picHtml = (src) => (src ? `<img class="hv-pic" src="${esc(src)}" alt="" decoding="async" loading="lazy" draggable="false">` : '');

/** What lies under Home's cards: the meadow, laid on `times` more times for a long page, and the nearest treetops where the page ends. */
export function villageEarthHtml(footSrc, name, meadowSrc = '', times = 0) {
    const more = Array.from({ length: times }, (_, i) => `<div class="hv-land" data-hv-land="glade" data-hv-picture="${esc(name)}" style="--i:${i}">${picHtml(meadowSrc)}</div>`).join('');
    return `${more ? `<div class="hv-more" aria-hidden="true">${more}</div>` : ''}<div class="hv-earth" aria-hidden="true"><div class="hv-land hv-foot" data-hv-land="foot" data-hv-picture="${esc(name)}">${picHtml(footSrc)}</div></div>`;
}

/** The painted land, behind everything that can be pressed. `src` may be '' until the sky is known. */
export function villageLandHtml(src, name, view = 'wide') {
    return `<div class="hv-box hv-land" data-hv-land="${view}" data-hv-picture="${esc(name)}">${src ? `<img class="hv-pic" src="${esc(src)}" alt="" decoding="async" fetchpriority="high" draggable="false">` : ''}${view === 'realm' ? SAILS : ''}</div>`;
}
