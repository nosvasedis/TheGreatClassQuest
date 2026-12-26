// ui/modals/sortingIcons.mjs
// The Sorting Ceremony's questions and answers carry a picture sign in their text. The ceremony
// never shows that sign: it shows our own drawing of it (ui/classIcons), or of its nearest
// neighbour in ALIKE. A sign with no drawing gives '' and the answer wears its letter instead.

export const ALIKE = Object.freeze({
    '🔁': '🪃', '🦍': '🐵', '😂': '🎭', '🔐': '🗝️', '🕒': '🕰️', '📣': '🔔', '🍗': '🍔', '💃': '🎶', '💚': '🍀', '🏫': '🎒',
    '🛏️': '🌙', '😴': '🌙', '🏛️': '🏰', '🔍': '🔬', '🌭': '🍔', '😊': '🌞', '💨': '🌪️', '🏍️': '🚲', '🐾': '🐶', '💦': '💧',
    '🏄': '🌊', '💬': '📜', '🏊': '🌊', '🐈': '🐱', '🏋️': '🏅', '👥': '🧩', '🏗️': '🧱', '🐆': '🐯', '🔎': '🔬', '🤸': '🎪',
    '🪢': '🧶', '❓': '🧩', '🕊️': '🍃', '🧗': '🏔️', '🏃': '⚡', '🎠': '🎡', '📸': '📷', '💪': '🏆', '📵': '🔔', '⏪': '⏳', '🐈‍⬛': '🐱', '🫧': '💧',
    '🏁': '🏆', '🏖️': '🏝️', '🚦': '🧭', '⛏️': '🪓', '🤫': '🕯️', '🚌': '🚂', '🍽️': '🥞', '👀': '🔭', '💭': '☁️', '🏠': '🛖',
    '🔄': '🪃', '🤓': '🎓', '🤗': '🧸', '🕵️': '🔦', '🛋️': '🧸', '🙈': '🐵', '😀': '🌞', '🙋': '🔔', '🌅': '🌞', '😎': '🌟',
    '🏡': '🛖', '😄': '🎉', '🤔': '🧠', '🏎️': '🚀', '👏': '🎊',
});

let iconSvg = null;

/** The drawings are a large file: read once, before the ceremony opens. Without them, letters stand in. */
export async function warmSortingIcons() {
    if (iconSvg) return;
    try {
        ({ classIconSvg: iconSvg } = await import('../classIcons/index.mjs'));
    } catch (_) { /* offline: the answers wear their letters */ }
}

export function sortingIconHtml(sign) {
    if (!iconSvg || !sign) return '';
    return iconSvg(sign) || iconSvg(`${sign}\uFE0F`) || iconSvg(String(sign).replace(/\uFE0F/g, '')) || iconSvg(ALIKE[sign]) || '';
}
