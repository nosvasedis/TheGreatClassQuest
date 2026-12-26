// ui/honourIcons.mjs: the icons of the Weekly Report and the Hero Certificate.
// Most come from the class logo pack (ui/classIcons), so a star, a crown or a scroll looks the same
// here as everywhere else. The few it does not hold are drawn below in the same way: 32 x 32, flat
// layers shaped by light, no outlines and no ids, because the same icon is on a page many times and
// the PDF redraws every one. Loaded only with these two windows.
import { heroEmblemHtml } from './heroEmblems.mjs';
import { classIconBody } from './classIcons/index.mjs';
import { escapeHtml } from '../utils/html.mjs';

const stroke = (d, colour, width = 3) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const OWN = {
    left: stroke('M19.5 7.5 11 16l8.5 8.5', '#7a4d0b', 4),
    right: stroke('M12.5 7.5 21 16l-8.500 8.5', '#7a4d0b', 4),
    copy: '<rect x="5" y="4" width="16" height="20" rx="3" fill="#c9a25a"/><rect x="5" y="4" width="16" height="18.5" rx="3" fill="#f4dfae"/><rect x="11" y="9" width="16" height="20" rx="3" fill="#b98a3a"/><rect x="11" y="9" width="16" height="18.500" rx="3" fill="#fffaf0"/><path d="M14.500 14.500h9M14.500 18.500h9M14.500 22.500h5.500" stroke="#c99a3e" stroke-width="1.8" stroke-linecap="round"/>',
    save: '<path d="M7 3h13l6 6v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="#d9c08c"/><path d="M7 3h13l6 6v15.500a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="#fffaf0"/><path d="M20 3l6 6h-4a2 2 0 0 1-2-2Z" fill="#e8cf96"/><path d="M15 9.500v9" stroke="#b91c1c" stroke-width="3.4" stroke-linecap="round"/><path d="M10 15.500l5 5.500 5-5.500Z" fill="#dc2626" stroke="#dc2626" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 24.500h12" stroke="#c99a3e" stroke-width="1.8" stroke-linecap="round"/>',
    redo: `${stroke('M25.500 17a9.500 9.500 0 1 1-3-7.900', '#b45309', 3.6)}${stroke('M25 16.400a9.200 9.200 0 1 1-3-7.200', '#f59e0b', 2)}<path d="M26.800 4.500v8.200h-8.200Z" fill="#d97706"/>`,
    house: '<path d="M6 14h20v12a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 6 26Z" fill="#f2d9a4"/><path d="M17 14h9v12a2.500 2.500 0 0 1-2.500 2.500H17Z" fill="#dfbb78"/><path d="M16 3 29 14.200c1 1-.2 2.300-1.400 2.300H4.400C3.200 16.500 2 15.200 3 14.200Z" fill="#9f2334"/><path d="M16 3 3 14.200c-.7.700-.300 1.500.400 2L16 6.200Z" fill="#e5566a"/><path d="M16 25.500c-4-2.700-5.200-4.300-5.200-6.200 0-1.500 1.100-2.600 2.500-2.600 1.100 0 2.100.700 2.700 1.700.600-1 1.600-1.700 2.700-1.700 1.400 0 2.500 1.100 2.500 2.600 0 1.900-1.200 3.500-5.200 6.200Z" fill="#e11d48"/><path d="M12.400 19c0-.700.400-1.100 1-1.200" stroke="#ffe4e6" stroke-width="1.100" stroke-linecap="round" fill="none"/>',
    hands: '<path d="M2 11l7-3 5 2-6 12-6-3Z" fill="#7c3aed"/><path d="M30 11l-7-3-5 2 6 12 6-3Z" fill="#0f766e"/><path d="M9 9.500l7-1 8 7.500-1.500 5.500-6.500 4.500c-3 .500-7-3.500-9-6Z" fill="#f6bd8b"/><path d="M23 9.500l-6-1.500-6.500 5c-.300 2 2.500 2.500 4.500 1l1.500-.800 7.500 6.500 1.500-3Z" fill="#c98a5b"/><path d="M12.500 21.500l2 2M15.500 20l2.500 2.500" stroke="#d98e58" stroke-width="1.500" stroke-linecap="round"/>',
    boot: '<path d="M10 4h9v11c0 2 2 3 5 3.800 3 .800 4.500 2.400 4.500 5.200H10Z" fill="#a9683c"/><path d="M10 4h4v20h-4Z" fill="#c98a5b"/><path d="M8.500 24H29v2.500a2 2 0 0 1-2 2H10.500a2 2 0 0 1-2-2Z" fill="#5b3216"/><rect x="8.800" y="3" width="11.400" height="4" rx="2" fill="#f3dfb6"/><path d="M19 11.500h-4M19 15h-4" stroke="#fde68a" stroke-width="1.600" stroke-linecap="round"/>',
    lily: '<path d="M16 2.500c4 5 4.200 10 1.800 15h-3.600c-2.400-5-2.200-10 1.800-15Z" fill="#fcd34d"/><path d="M16 2.500c4 5 4.200 10 1.800 15H16Z" fill="#d97706"/><path d="M13.500 17.500C12.500 11 9 8.500 5.500 10c-4 1.800-2.500 7.500 1.500 6.500 1.500-.400 1.200-2 .500-2.300 2-.700 3.500 1 3.500 3.300Z" fill="#fbbf24"/><path d="M18.500 17.500C19.500 11 23 8.500 26.500 10c4 1.800 2.500 7.500-1.500 6.500-1.500-.400-1.200-2-.500-2.300-2-.700-3.500 1-3.500 3.300Z" fill="#b45309"/><rect x="9" y="17" width="14" height="4" rx="2" fill="#2563eb"/><rect x="9" y="17" width="14" height="1.800" rx=".900" fill="#93c5fd"/><path d="M13 21h6l2.500 6.500L16 30l-5.500-2.500Z" fill="#f59e0b"/><path d="M16 21h3l2.500 6.500L16 30Z" fill="#b45309"/>',
    paw: '<ellipse cx="16" cy="21.500" rx="7.500" ry="6.500" fill="#b45309"/><ellipse cx="15.500" cy="20.800" rx="6.600" ry="5.600" fill="#f59e0b"/><ellipse cx="6.500" cy="14.500" rx="2.900" ry="3.700" fill="#d97706"/><ellipse cx="12" cy="8.500" rx="3" ry="4" fill="#f59e0b"/><ellipse cx="20" cy="8.500" rx="3" ry="4" fill="#f59e0b"/><ellipse cx="25.500" cy="14.500" rx="2.900" ry="3.700" fill="#d97706"/>',
    lantern: '<path d="M11 8a5 5 0 0 1 10 0" fill="none" stroke="#92400e" stroke-width="2"/><rect x="9.500" y="8" width="13" height="4" rx="2" fill="#d97706"/><rect x="9.500" y="8" width="13" height="1.800" rx=".900" fill="#fcd34d"/><rect x="10.500" y="12" width="11" height="12" rx="2" fill="#fff3c4"/><path d="M16 13.500c3 3.500 3.200 8.500 0 8.500s-3-5 0-8.500Z" fill="#f59e0b"/><path d="M16 17c1.300 1.800 1.300 4.200 0 4.200S14.700 18.800 16 17Z" fill="#fff7d6"/><path d="M10.500 12v12M21.500 12v12" stroke="#b45309" stroke-width="1.800"/><rect x="8.500" y="24" width="15" height="4.500" rx="2" fill="#b45309"/><rect x="8.500" y="24" width="15" height="2" rx="1" fill="#f59e0b"/>',
};
/** Emoji the app stores (hero classes, familiars, guilds) that the logo pack has no picture for. */
const FOR_EMOJI = { '🤝': 'hands', '👟': 'boot', '⚜️': 'lily', '🐾': 'paw', '🏠': 'house', '🏮': 'lantern' };

/** The drawing of an icon by name or stored emoji, or '' when there is none. */
export function honourIconBody(key) {
    const k = String(key || '');
    if (Object.hasOwn(OWN, k)) return OWN[k];
    return classIconBody(k) || (FOR_EMOJI[k] ? OWN[FOR_EMOJI[k]] : '') || '';
}

/** Sized by the text around it (1.4em). A Hero Class's name gives its emblem (ui/heroEmblems.mjs). An emoji nobody drew stays as it was typed. */
export function honourIconHtml(key, className = '') {
    const emblem = heroEmblemHtml(key, `hw-ic${className ? ` ${className}` : ''}`);
    if (emblem) return emblem;
    const body = honourIconBody(key);
    const cls = `hw-ic${className ? ` ${className}` : ''}`;
    if (!body) return `<i class="${cls}" aria-hidden="true">${escapeHtml(String(key || ''))}</i>`;
    return `<i class="${cls}" aria-hidden="true"><svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">${body}</svg></i>`;
}
