// features/secretary/glyphs.mjs — the School Office's own pictures and signs. Pure, no imports: the shell uses it too.

// Same order as NAMES in tools/office-art/pack.py: 7 across, 5 down.
const OBJECTS = 'bell book cabinet calendar cap chair coin desk door family folder gem home hourglass key lantern letter lock medkit megaphone mug pencil person phone pin printer question school scroll seal star suitcase tick tray weather'.split(' ');

export function officeObject(name, className = '') {
    const at = Math.max(0, OBJECTS.indexOf(name));
    return `<i class="so-obj${className ? ` ${className}` : ''}" style="--ox:${(at % 7) * 100 / 6}%;--oy:${Math.floor(at / 7) * 25}%" aria-hidden="true"></i>`;
}

const GLYPHS = {
    search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',
    back: '<path d="M19 12H6M11 6.5 5.5 12l5.5 5.5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    check: '<path d="m5 12.8 4.6 4.6L19.2 7"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.6"/><path d="M15.5 5.6A2.4 2.4 0 0 0 13.2 4H7a3 3 0 0 0-3 3v6.2a2.4 2.4 0 0 0 1.6 2.3"/>',
    link: '<path d="M10 14.2a4 4 0 0 0 5.8.3l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 9.8a4 4 0 0 0-5.8-.3l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
    trash: '<path d="M5 7h14M10 7V4.8h4V7M7 7l.8 11.2A2 2 0 0 0 9.8 20h4.4a2 2 0 0 0 2-1.8L17 7M10.3 11v5M13.7 11v5"/>',
    renew: '<path d="M19 11.5A7 7 0 0 0 6.3 8M5 4.6V8.4h3.8M5 12.5A7 7 0 0 0 17.7 16M19 19.4v-3.8h-3.8"/>',
    power: '<path d="M12 4v7.5M7.2 7.4a6.8 6.8 0 1 0 9.6 0"/>',
    wait: '<circle cx="12" cy="12" r="7.6"/><path d="M12 7.6V12l3 2"/>',
    alert: '<path d="M12 6v7.2M12 17.6v.1"/>'
};

export function glyph(name) {
    return `<svg class="so-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${GLYPHS[name] || ''}</svg>`;
}
