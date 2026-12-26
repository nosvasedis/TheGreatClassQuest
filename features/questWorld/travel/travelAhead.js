/**
 * Gets the travelling Team Quest map ready while the teacher is still on Home, so that the tab opens at once: its code,
 * this month's small pictures and, where none is kept on this device yet, a first picture of the land in the light of
 * now, painted in a worker. The fine picture follows once the map lies open (travelMap.js#repaint).
 */
import { getSolarTimes } from '../../../utils.js';
import { currentLightSpan, moonPhase } from '../../../utils/dayCycle.mjs';
import { computeSkyScene, getLastSkyReading, getSkyScene } from '../../skyWeatherStage.js';
import { monthLookFor } from '../monthLook.mjs';
import { canTravel } from './travelGate.mjs';
import { lookFor } from './travelLook.mjs';
import { getPainting, holdReady, keptLike } from './travelPainting.js';
import { atlasFor } from './travelPieces.js';

let ahead = null;
async function prepare() {
    if (!canTravel()) return;
    await import('./travelMap.js');
    const season = monthLookFor(Date.now()); const sun = { now: Date.now(), ...getSolarTimes() };
    const { light, soft } = lookFor(getSkyScene() || computeSkyScene(getLastSkyReading(), sun), currentLightSpan(sun.now, sun.sunrise, sun.sunset), moonPhase(sun.now));
    const job = { season, light, soft: Boolean(soft), width: 2048 };
    const land = (await keptLike(job)) || { ...(await getPainting(job)), job };
    if (land.picture.width <= 2100) holdReady(land); else land.picture.close?.();
    await atlasFor(season);
}
/** Once per visit; a failure here costs nothing, the map does the same work when it opens. */
export const prepareTravel = () => { ahead ||= prepare().catch(() => { ahead = null; }); return ahead; };
