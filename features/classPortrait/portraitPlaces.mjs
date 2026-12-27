// features/classPortrait/portraitPlaces.mjs: where a class portrait is taken. Pure: names, lights and colours only;
// the pictures are the ones Home, its rooms and the ceremony already have (portraitPaint.js draws them).
import { villagePicture } from '../homeVillagePicture.mjs';

/**
 * sky: from top to horizon. sun: x, y (shares of the picture), its colour. warm: the light that falls on the heroes from
 * above; dusk: the shade at their feet and on those further back. ground: the colour of the shadows on the ground.
 */
const DAY = { sky: ['#3f8fe0', '#8ccbf5', '#e4f6ff'], sun: [0.16, 0.08, '255 250 220', 0.55], warm: ['255 250 224', 0.05], dusk: ['30 60 90', 0.13], ground: '30 45 60', cloud: 0.95 };
const GOLDEN = { sky: ['#5f5bb8', '#f0917f', '#ffdf9e'], sun: [0.3, 0.3, '255 226 150', 0.95], warm: ['255 180 80', 0.1], dusk: ['92 34 60', 0.14], ground: '70 25 50', cloud: 0.8 };
const NIGHT = { sky: ['#0e1244', '#2b2f86', '#6f64bd'], moon: [0.2, 0.16], sun: [0.2, 0.16, '190 205 255', 0.5], warm: ['190 200 255', 0.12], dusk: ['16 14 74', 0.27], ground: '8 8 40', cloud: 0.28, stars: true };
export const PLACES = Object.freeze({
    village: { name: 'The village', light: DAY, hour: 'day' },
    golden: { name: 'Golden hour', light: GOLDEN, hour: 'golden' },
    night: { name: 'Starry night', light: NIGHT, hour: 'night' },
    castle: { name: 'Castle fair', light: { ...GOLDEN, sky: ['#6a57c4', '#d987c6', '#ffd0b0'], sun: [0.5, 0.42, '255 232 190', 0.95], warm: ['255 205 150', 0.08], dusk: ['84 40 60', 0.13] } },
    room: { name: 'Our house', light: { warm: ['255 215 150', 0.07], dusk: ['80 30 20', 0.13], ground: '60 24 10', sky: ['#7db9ea', '#bfe3fa', '#eef9ff'] } }
});
/** What drifts through the air, by month: petals, sunny motes, leaves or snow. */
export const airOf = (month, place) => (place === 'room' || place === 'castle' ? 'motes' : [11, 0, 1].includes(month) ? 'snow' : [2, 3, 4].includes(month) ? 'petals' : [8, 9, 10].includes(month) ? 'leaves' : place === 'night' ? 'fireflies' : 'motes');
/** The village of this month in this place's light: 'october-golden'. */
export const villageAt = (month, place) => villagePicture(month, PLACES[place]?.hour || 'day');
