// ui/starHeroArt.js: the little cloaked hero seen from behind (Starfall, Sorting Ceremony) and the Sorting orb's stand.
// Pictures: tools/star-hero-art. Poses: wait, raise, lit (out under the moon), stand (in the Guild Hall).
const CLOAKS = new Set(['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising']);

/** A hero of a guild wears its cloak; one without a guild wears the traveller's violet. */
export const starHeroSrc = (pose, guildId) => new URL(`../assets/star-hero/${pose}-${CLOAKS.has(guildId) ? guildId : 'traveller'}.avif`, import.meta.url).href;
export const orbStandSrc = () => new URL('../assets/star-hero/orb-stand.avif', import.meta.url).href;
/** The hilltop under the Starfall heroes: snow, grass or autumn. */
export const knollSrc = (look) => new URL(`../assets/star-hero/knoll-${look}.avif`, import.meta.url).href;
