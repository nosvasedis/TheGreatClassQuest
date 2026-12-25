// features/parent/doorstep.mjs: which picture of the family's cottage fits the month and the hour,
// and what drifts through the air in front of it. Pure. Pictures: tools/family-art/render.mjs.
const LOOKS = ['january', 'february', 'march', 'april', 'may', 'june', 'summer', 'summer', 'september', 'october', 'november', 'december'];
const LIGHTS = { morning: 'day', day: 'day', evening: 'golden', night: 'night' };
const AIR = { december: 'snow', january: 'snow', february: 'snow', march: 'petal', april: 'petal', may: 'petal', october: 'leaf', november: 'leaf' };

/** 'december-golden' for a December evening. */
export function doorstepPicture(date = new Date(), time = 'day') {
    return `${LOOKS[date.getMonth()]}-${LIGHTS[time] || 'day'}`;
}

/** Snow, petals, leaves, or little lights over a summer meadow. */
export function doorstepAir(date = new Date()) {
    return AIR[LOOKS[date.getMonth()]] || 'mote';
}
