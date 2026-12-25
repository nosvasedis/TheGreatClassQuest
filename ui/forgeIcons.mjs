/**
 * Pictures for the Avatar Forge's choices. The recipe (functions/avatarForgeRecipe.mjs) names each
 * choice with an emoji; here it becomes one of our own drawings: a class logo where the pack has one,
 * a near neighbour from the pack where it has not, and a few small drawings made for the forge.
 */
import { deskIcon } from './deskIcons.mjs';

// The pack has no drawing for these, so a close relative stands in.
const STAND_INS = {
    Witch: '🪄', Dwarf: '🪓', Goblin: '👾', Alien: '🛸', Mermaid: '🧜‍♀️', Prince: '👑', Princess: '🌹',
    Astronaut: '🚀', Ballerina: '🎀', Detective: '🔦', Chef: '🍰', Horse: '🐎',
    Paintbrush: '🎨', Lantern: '🕯️', 'Pet Companion': '🐶', 'Ballet Slippers': '🎀',
    Beach: '🏝️', 'Full Hero': '🦸', 'Action Pose': '⚡'
};

const svg = (body, box = '0 0 48 48') => `<svg class="gcq-cico" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, color = '#5b3312', width = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x, y = 21, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5b3312"/>`;

// One golden face, ten moods.
const FACES = {
    Happy: eye(17) + eye(31) + line('M15 28q9 9 18 0'),
    Brave: line('M12 16l8 3') + line('M36 16l-8 3') + eye(17, 22) + eye(31, 22) + line('M17 31q7 4 14 0'),
    Curious: line('M12 15q5-4 9-1') + eye(17, 22) + eye(31, 21, 3.4) + `<circle cx="25" cy="32" r="3" fill="#8a3d14"/>`,
    Silly: line('M13 21l4-3 4 3') + eye(31) + line('M15 28q9 8 18 0') + `<path d="M23 32h9v3a4.500 4.500 0 0 1-9 0z" fill="#ee6f86"/>`,
    Calm: line('M12 21q5 4 9 0') + line('M27 21q5 4 9 0') + line('M18 31q6 3 12 0'),
    Proud: `<path d="M10 17h28l-2 7a5 5 0 0 1-9 0l-3-4-3 4a5 5 0 0 1-9 0z" fill="#3b3f86"/>` + line('M17 31q8 5 14-1'),
    Excited: line('M13 22q4-6 8 0') + line('M27 22q4-6 8 0') + `<path d="M14 28h20a10 10 0 0 1-20 0z" fill="#8a3d14"/><path d="M18 35q6-4 12 0-6 4-12 0z" fill="#ee6f86"/>`,
    Sleepy: line('M12 22q5 3 9 0') + line('M27 22q5 3 9 0') + `<circle cx="24" cy="32" r="3" fill="#8a3d14"/>` + line('M36 6h6l-6 7h6', '#6b78e6', 2.6),
    Surprised: eye(17, 20, 3.2) + eye(31, 20, 3.2) + `<ellipse cx="24" cy="32" rx="4" ry="5" fill="#8a3d14"/>`,
    Thoughtful: eye(19, 19) + eye(33, 19) + line('M12 14q4-3 8-1') + line('M19 32h10')
};
const face = (mood) => svg(`<defs><radialGradient id="fg-face" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#fff3b4"/><stop offset=".55" stop-color="#ffcf4d"/><stop offset="1" stop-color="#e8952a"/></radialGradient></defs><circle cx="24" cy="25" r="19" fill="url(#fg-face)"/>${FACES[mood]}`);

const OWN = {
    'Pointy Hat': () => deskIcon('hero', 'gcq-cico'),
    'Big Glasses': () => svg(`<circle cx="14" cy="26" r="8.500" fill="#d9ecff" stroke="#5a6cec" stroke-width="4"/><circle cx="34" cy="26" r="8.500" fill="#d9ecff" stroke="#5a6cec" stroke-width="4"/>${line('M22 24q2-2 4 0', '#5a6cec', 4)}${line('M10 23l4-3M30 23l4-3', '#fff', 2.4)}`, '3 6 42 42'),
    'Cosy Scarf': () => svg(`<path d="M28 26l8 15-9 3-6-16z" fill="#c93b56"/><path d="M8 16c8 7 24 7 32 0l2 8c-9 8-27 8-36 0z" fill="#ee6f86"/>${line('M14 20l-1 7M24 22v7M34 20l1 7', '#ffd9df', 2.4)}`, '5 11 38 38'),
    None: () => svg(line('M14 14l20 20M34 14L14 34', '#b3a27c', 4)),
    'Plain White': () => svg('<rect x="8" y="8" width="32" height="32" rx="7" fill="#fff" stroke="#d3b77f" stroke-width="2"/>')
};

/** The drawing for one choice. `fromPack(emoji)` returns a class logo's markup. */
export function forgeIcon(option, fromPack) {
    const name = option.label || option.value;
    if (FACES[name] && option.value === name) return face(name);
    if (OWN[name]) return OWN[name]();
    return fromPack(STAND_INS[name] || option.icon || '✨');
}

/** Which choices still rely on the pack, and with which picture (checked by the tests). */
export function forgePackEmoji(option) {
    const name = option.label || option.value;
    if (FACES[name] || OWN[name]) return null;
    return STAND_INS[name] || option.icon || '✨';
}
