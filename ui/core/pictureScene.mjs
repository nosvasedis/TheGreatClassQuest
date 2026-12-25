// ui/core/pictureScene.mjs — a square picture that flows out into the place around it.
// Generated pictures come on any background (white, grey, dark, two colours), so nothing guesses a
// colour: the same picture is also used as a border-image, whose outermost pixels are stretched to
// the sides. A small blur melts the stretched rows and the picture's own edges fade into them.
// The Market shelf (.mm-ware__scene) and the item window (.itw-scene) each have their own CSS for it;
// what they share is the safe picture address. Pure: no state, no DOM.

/** A picture's address as a CSS url(). Percent-encoded, so nothing in it can end the url() or the style attribute. */
export function cssPicture(src) {
    const pic = String(src ?? '').replace(/["'()\\\s<>]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
    return `url('${pic}')`;
}
