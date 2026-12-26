// ui/core/heroReacts.js: "something just happened to this hero". Tiny, so that every screen can say it; whether the
// hero answers is decided by ui/core/heroMoments.js, which is there only when the class has Living Heroes.

/**
 * @param {string} id a student
 * @param {string|string[]} feeling a name from FEELINGS (features/heroArt/momentsCore.mjs), a list to draw from, or acts ('wow>cheer')
 * @param {Element} [near] where the portrait stands
 * @param {{to?: number, late?: number}} [more] to: -1 left, 1 right (whom it is about); late: ms to wait
 */
export function heroReacts(id, feeling, near = null, more = {}) { if (id && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('gcq:hero-react', { detail: { id, feeling, near, ...more } })); }
