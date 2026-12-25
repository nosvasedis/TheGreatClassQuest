// Which painted village fits the month and the light. Pure and tiny: the sign-in book and the
// loading screens need it before the rest of Home has loaded. Pictures: tools/home-art/render.mjs.
const LOOKS = ['january', 'february', 'march', 'april', 'may', 'june', 'summer', 'summer', 'september', 'october', 'november', 'december'];
const LIGHTS = { dawn: 'golden', day: 'day', golden: 'golden', twilight: 'night', night: 'night' };

/** The months whose own picture has snow. */
export const SNOWY = new Set(['december', 'january', 'february']);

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
