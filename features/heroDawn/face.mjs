// One child on the Hero of the Day stage. Every portrait of the show comes from here: to show the
// children differently one day, change this function only. Pure.

const HUES = [['#7dd3fc', '#2563eb'], ['#f9a8d4', '#be185d'], ['#fcd34d', '#d97706'], ['#86efac', '#15803d'], ['#c4b5fd', '#6d28d9'], ['#fda4af', '#be123c'], ['#5eead4', '#0f766e'], ['#fdba74', '#c2410c']];

export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** @param {{ id: string, name: string, avatar?: string|null }} hero */
export function heroFaceHtml(hero) {
    if (hero?.avatar) return `<img class="hdd-face" src="${escapeHtml(hero.avatar)}" alt="" decoding="async" draggable="false">`;
    const [light, deep] = HUES[[...String(hero?.id || hero?.name || '')].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) >>> 0, 7) % HUES.length];
    const letter = [...String(hero?.name || '').trim()][0]?.toLocaleUpperCase() || '★';
    return `<span class="hdd-face hdd-face--letter" style="--fa:${light};--fb:${deep}">${escapeHtml(letter)}</span>`;
}
