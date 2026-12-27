/**
 * Where the sun and the moon really stand, and where that is in the painted valley's sky
 * (ui/heavens.js). Pure math: the usual low-precision formulas (Meeus), good to a fraction of
 * a degree, which is far less than a pixel's worth of doubt in a painted sky.
 */

const RAD = Math.PI / 180;
const DAY_MS = 24 * 60 * 60 * 1000;
const J2000_MS = Date.UTC(2000, 0, 1, 12);
const TILT = 23.4397 * RAD;
/** Athens, the app's default school (features/skyMemory.mjs). */
const DEFAULT_PLACE = { latitude: 37.9667, longitude: 23.7167 };

/** Altitude, and azimuth from due south (east negative, west positive), in degrees. */
function onTheSky(days, { lon, lat }, place) {
    const ra = Math.atan2(Math.sin(lon) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(lon));
    const dec = Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(lon));
    const phi = place.latitude * RAD;
    const hour = (280.16 + 360.9856235 * days + place.longitude) * RAD - ra;
    return {
        altitude: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hour)) / RAD,
        azimuth: Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / RAD
    };
}

export function sunPosition(now, place = DEFAULT_PLACE) {
    const d = (now - J2000_MS) / DAY_MS;
    const m = (357.5291 + 0.98560028 * d) * RAD;
    const centre = 1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m);
    return onTheSky(d, { lon: m + (centre + 102.9372 + 180) * RAD, lat: 0 }, place);
}

export function moonPosition(now, place = DEFAULT_PLACE) {
    const d = (now - J2000_MS) / DAY_MS;
    const m = (134.963 + 13.064993 * d) * RAD;
    const lon = (218.316 + 13.176396 * d + 6.289 * Math.sin(m)) * RAD;
    const lat = 5.128 * Math.sin((93.272 + 13.22935 * d) * RAD) * RAD;
    return onTheSky(d, { lon, lat }, place);
}

const HIGHEST = Math.sin(76 * RAD);

/**
 * A place in the painted sky. `x` runs 0 to 1 across it, east on the left and west on the right as
 * on Home's day ring. `up` is 0 at the horizon and 1 at the top; below the horizon it is negative,
 * where the painted hills hide it.
 */
export function paintedPlace({ altitude, azimuth }, latitude = DEFAULT_PLACE.latitude) {
    // South of the equator the noon sun stands in the north; east stays on the left all the same.
    const side = latitude >= 0 ? azimuth : Math.sign(azimuth || 1) * (180 - Math.abs(azimuth));
    const x = 0.5 + Math.max(-1, Math.min(1, side / 130)) * 0.46;
    const high = Math.sin(altitude * RAD) / HIGHEST;
    // Low winter suns are lifted a little clear of the hills; the curve has no corner anywhere.
    return { x, up: high >= 0 ? Math.min(1, high / (0.5 + 0.5 * high)) : Math.max(-0.6, high * 2) };
}

/** Everything in the sky at `now`. `scene` (features/skyWeather.mjs) says what the clouds let through. */
export function heavensAt(now, { place, scene } = {}) {
    const at = place || DEFAULT_PLACE;
    const sun = paintedPlace(sunPosition(now, at), at.latitude);
    const moon = paintedPlace(moonPosition(now, at), at.latitude);
    return {
        sun: { ...sun, shown: Boolean(scene?.sun) && sun.up > -0.3 },
        moon: { ...moon, shown: Boolean(scene?.moon) && moon.up > -0.3 },
        stars: !scene?.stars ? '0' : scene.shootingStars ? '1' : 'dim'
    };
}
