// features/familiarForge.mjs — the Familiar Forge: hand-built SVG companions, assembled from parts.
//
// Every familiar is a small rig of layered parts (body, head, ears or horns, eyes, wings, tail,
// markings, a keepsake) painted with a palette. Each of the 10 classes has 10 palettes x 3 forms
// = 30 named presets, and every individual also rolls its own eyes, markings, keepsake, blush,
// a rare cross-breed part borrowed from another class and a very rare Shiny coat, so two
// children almost never share the same companion. It grows through 5 forms: the last two wear
// regalia (a ring of fire, an aurora, a canopy, a crescent moon, a sun disc, a tide halo, a
// storm crown, a prism arc, a turning galaxy, a lucky golden horseshoe) and the Mythic form gathers Starbond marks for every 150 stars
// earned together after it. The look is stored as { v, preset, seed } and redrawn on the fly,
// so the art can keep improving without touching saved data.
//
// Pure module: no DOM, no Firebase. Everything that moves is a CSS transform or opacity
// (styles/familiar_creatures.css); this file only names the moving groups.

import { callSound } from '../utils/familiarSound/cues.mjs';
import { EARS, MORE_EYES, shapeTraits, TAILS, WINGS } from './familiarArt/shapes.mjs';

export const FAMILIAR_LOOK_VERSION = 1;

// ─── Seeded randomness and colour helpers ─────────────────────────────────────

export function hashString(value) {
    let h = 2166136261;
    const str = String(value ?? '');
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function seededRandom(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const pick = (rand, list) => list[Math.floor(rand() * list.length) % list.length];

function weighted(rand, entries) {
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = rand() * total;
    for (const [value, w] of entries) {
        roll -= w;
        if (roll <= 0) return value;
    }
    return entries[entries.length - 1][0];
}

function hexToHsl(hex) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
    }
    return [h, s, l];
}

function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.min(1, Math.max(0, s));
    l = Math.min(1, Math.max(0, l));
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${to(r)}${to(g)}${to(b)}`;
}

export function shade(hex, amount) {
    const [h, s, l] = hexToHsl(hex);
    return hslToHex(h, s, l + amount);
}

function shiftHue(hex, degrees) {
    const [h, s, l] = hexToHsl(hex);
    return hslToHex(h + degrees, s, l);
}

// ─── Palettes: 10 per class (the first five keep the names of the original variants) ──

const P = (key, label, main, second, belly, accent, eye, glow = accent) => ({ key, label, main, second, belly, accent, eye, glow });

export const FAMILIAR_PALETTES = {
    emberfang: [
        P('cindercrest', 'Cindercrest', '#c2412d', '#f97316', '#fcd9a8', '#3b3440', '#fbbf24', '#fb923c'),
        P('sunscale', 'Sunscale', '#ea7a1e', '#fbbf24', '#fff1c2', '#fde047', '#b45309', '#fbbf24'),
        P('lavatail', 'Lavatail', '#b91c1c', '#fb923c', '#fed7aa', '#f97316', '#fde047', '#f97316'),
        P('ashwing', 'Ashwing', '#57534e', '#dc2626', '#e7e5e4', '#ef4444', '#f87171', '#ef4444'),
        P('sparkfang', 'Sparkfang', '#dc2626', '#fcd34d', '#ffedd5', '#fff3a8', '#f59e0b', '#fcd34d'),
        P('emberheart', 'Emberheart', '#e11d48', '#fb7185', '#ffe4e6', '#fbbf24', '#fde68a', '#fb7185'),
        P('copperclaw', 'Copperclaw', '#b45309', '#f59e0b', '#fef3c7', '#78350f', '#fbbf24', '#f59e0b'),
        P('rubyhorn', 'Rubyhorn', '#9f1239', '#f43f5e', '#fecdd3', '#fef08a', '#fb7185', '#f43f5e'),
        P('bluefire', 'Bluefire', '#1e40af', '#38bdf8', '#e0f2fe', '#7dd3fc', '#67e8f9', '#38bdf8'),
        P('jadeflame', 'Jadeflame', '#047857', '#34d399', '#d1fae5', '#facc15', '#fde047', '#34d399')
    ],
    frostpaw: [
        P('auroratail', 'Auroratail', '#dbeafe', '#a78bfa', '#ffffff', '#5eead4', '#0ea5e9', '#a78bfa'),
        P('crystalear', 'Crystalear', '#eef2f7', '#7dd3fc', '#ffffff', '#bae6fd', '#0284c7', '#7dd3fc'),
        P('snowmask', 'Snowmask', '#cbd5e1', '#f1f5f9', '#ffffff', '#94a3b8', '#1d4ed8', '#e2e8f0'),
        P('glacierstep', 'Glacierstep', '#bfdbfe', '#60a5fa', '#eff6ff', '#2563eb', '#1e3a8a', '#60a5fa'),
        P('winterbloom', 'Winterbloom', '#fce7f3', '#f9a8d4', '#ffffff', '#fbbf24', '#db2777', '#f9a8d4'),
        P('moonfrost', 'Moonfrost', '#c7d2fe', '#818cf8', '#eef2ff', '#e0e7ff', '#4338ca', '#818cf8'),
        P('silverfox', 'Silverfox', '#9ca3af', '#e5e7eb', '#f9fafb', '#67e8f9', '#0e7490', '#67e8f9'),
        P('hearthfrost', 'Hearthfrost', '#fde4c8', '#fdba74', '#ffffff', '#fb923c', '#c2410c', '#fdba74'),
        P('glacierlake', 'Glacierlake', '#99f6e4', '#2dd4bf', '#f0fdfa', '#0d9488', '#115e59', '#2dd4bf'),
        P('polarnight', 'Polar Night', '#334155', '#93c5fd', '#e2e8f0', '#fde68a', '#fbbf24', '#93c5fd')
    ],
    thornback: [
        P('mosscrown', 'Mosscrown', '#4d7c0f', '#84cc16', '#ecfccb', '#a3e635', '#fbbf24', '#a3e635'),
        P('amberroot', 'Amberroot', '#92400e', '#65a30d', '#fde68a', '#f59e0b', '#fcd34d', '#f59e0b'),
        P('fernback', 'Fernback', '#15803d', '#4ade80', '#dcfce7', '#166534', '#facc15', '#4ade80'),
        P('stonehide', 'Stonehide', '#6b7280', '#84cc16', '#e5e7eb', '#4d7c0f', '#a3e635', '#a3e635'),
        P('wildbloom', 'Wildbloom', '#65a30d', '#f472b6', '#f7fee7', '#fde047', '#be185d', '#f472b6'),
        P('toadstool', 'Toadstool', '#a16207', '#ef4444', '#fef9c3', '#fafafa', '#7c2d12', '#fca5a5'),
        P('autumnleaf', 'Autumnleaf', '#c2410c', '#f59e0b', '#ffedd5', '#65a30d', '#fef08a', '#f59e0b'),
        P('willowmist', 'Willowmist', '#3f7f6a', '#a7f3d0', '#ecfdf5', '#6ee7b7', '#fde68a', '#6ee7b7'),
        P('berrybush', 'Berrybush', '#166534', '#a855f7', '#dcfce7', '#c084fc', '#facc15', '#c084fc'),
        P('goldenoak', 'Goldenoak', '#854d0e', '#eab308', '#fef9c3', '#ca8a04', '#fde047', '#eab308')
    ],
    veilshade: [
        P('starveil', 'Starveil', '#312e81', '#6366f1', '#a5b4fc', '#fde68a', '#fde047', '#818cf8'),
        P('moonclaw', 'Moonclaw', '#1f2937', '#94a3b8', '#cbd5e1', '#e2e8f0', '#a5f3fc', '#cbd5e1'),
        P('misttail', 'Misttail', '#4c1d95', '#a78bfa', '#ddd6fe', '#c4b5fd', '#f0abfc', '#a78bfa'),
        P('riftmark', 'Riftmark', '#2e1065', '#c026d3', '#f5d0fe', '#e879f9', '#f0abfc', '#d946ef'),
        P('nightspark', 'Nightspark', '#0f172a', '#7c3aed', '#a78bfa', '#a855f7', '#c084fc', '#8b5cf6'),
        P('duskember', 'Duskember', '#3b0764', '#f97316', '#fed7aa', '#fb923c', '#fdba74', '#f97316'),
        P('willowisp', "Will-o'-Wisp", '#134e4a', '#2dd4bf', '#99f6e4', '#5eead4', '#ccfbf1', '#2dd4bf'),
        P('rosemoon', 'Rosemoon', '#4a044e', '#f472b6', '#fbcfe8', '#f9a8d4', '#fbcfe8', '#f472b6'),
        P('frostshade', 'Frostshade', '#1e3a8a', '#93c5fd', '#dbeafe', '#e0f2fe', '#e0f2fe', '#93c5fd'),
        P('voidglass', 'Voidglass', '#18181b', '#22d3ee', '#a5f3fc', '#67e8f9', '#67e8f9', '#22d3ee')
    ],
    sparkling: [
        P('sunribbon', 'Sunribbon', '#fbbf24', '#fb923c', '#fff7ed', '#f97316', '#7c2d12', '#fbbf24'),
        P('roseflare', 'Roseflare', '#fb7185', '#fdba74', '#fff1f2', '#f59e0b', '#881337', '#fda4af'),
        P('haloheart', 'Haloheart', '#fcd34d', '#f472b6', '#fffbeb', '#fde68a', '#9d174d', '#fcd34d'),
        P('daybreak', 'Daybreak', '#fda4af', '#fcd34d', '#fff7ed', '#f9a8d4', '#7e22ce', '#fcd34d'),
        P('goldsong', 'Goldsong', '#eab308', '#fde047', '#fefce8', '#fbbf24', '#713f12', '#fde047'),
        P('skyflare', 'Skyflare', '#7dd3fc', '#fde047', '#f0f9ff', '#f59e0b', '#075985', '#fde047'),
        P('firebloom', 'Firebloom', '#f97316', '#ef4444', '#ffedd5', '#fde047', '#7c2d12', '#fb923c'),
        P('lilacdawn', 'Lilacdawn', '#c4b5fd', '#fbcfe8', '#faf5ff', '#fde68a', '#5b21b6', '#e9d5ff'),
        P('mintglow', 'Mintglow', '#6ee7b7', '#fde68a', '#ecfdf5', '#fbbf24', '#065f46', '#a7f3d0'),
        P('moonsong', 'Moonsong', '#e2e8f0', '#c4b5fd', '#ffffff', '#fde68a', '#334155', '#e9d5ff')
    ],
    // Tidefin: main = fur, second = fins and water, accent = coral and pearl.
    tidefin: [
        P('riverbrown', 'Riverbrown', '#8b5a3c', '#38bdf8', '#fde7cf', '#22d3ee', '#f59e0b', '#7dd3fc'),
        P('seafoam', 'Seafoam', '#5eead4', '#0ea5e9', '#f0fdfa', '#f472b6', '#0891b2', '#5eead4'),
        P('coralkiss', 'Coralkiss', '#fb7185', '#2dd4bf', '#fff1f2', '#fde68a', '#0d9488', '#fda4af'),
        P('deepblue', 'Deepblue', '#1e3a8a', '#22d3ee', '#bfdbfe', '#67e8f9', '#67e8f9', '#22d3ee'),
        P('pearlmist', 'Pearlmist', '#e2e8f0', '#93c5fd', '#ffffff', '#f9a8d4', '#3b82f6', '#bfdbfe'),
        P('kelpwood', 'Kelpwood', '#4d7c0f', '#14b8a6', '#ecfccb', '#fb7185', '#facc15', '#5eead4'),
        P('sunsetshoal', 'Sunset Shoal', '#ea580c', '#06b6d4', '#ffedd5', '#fde047', '#0e7490', '#fb923c'),
        P('stormsea', 'Stormsea', '#475569', '#38bdf8', '#e2e8f0', '#bae6fd', '#7dd3fc', '#38bdf8'),
        P('lagoon', 'Lagoon', '#0d9488', '#a3e635', '#ccfbf1', '#facc15', '#f59e0b', '#2dd4bf'),
        P('moonpool', 'Moonpool', '#6d28d9', '#67e8f9', '#ede9fe', '#a5f3fc', '#67e8f9', '#67e8f9')
    ],
    // Stormwing: main = feathers, second = wing and disc, accent = lightning.
    stormwing: [
        P('thundergrey', 'Thundergrey', '#64748b', '#94a3b8', '#e2e8f0', '#fde047', '#f59e0b', '#fde047'),
        P('stormblue', 'Stormblue', '#1d4ed8', '#60a5fa', '#dbeafe', '#fde047', '#facc15', '#93c5fd'),
        P('snowyowl', 'Snowy', '#f1f5f9', '#cbd5e1', '#ffffff', '#38bdf8', '#ca8a04', '#e0f2fe'),
        P('barnwing', 'Barnwing', '#d6a76c', '#f5deb3', '#fffaf0', '#f59e0b', '#78350f', '#fde68a'),
        P('duskfeather', 'Duskfeather', '#6b21a8', '#c084fc', '#f5d0fe', '#fde047', '#fbbf24', '#e879f9'),
        P('emberwing', 'Emberwing', '#b45309', '#f97316', '#fed7aa', '#fde047', '#fbbf24', '#fb923c'),
        P('tempest', 'Tempest', '#334155', '#22d3ee', '#cbd5e1', '#a5f3fc', '#22d3ee', '#67e8f9'),
        P('rainbowgale', 'Rainbow Squall', '#0ea5e9', '#f472b6', '#e0f2fe', '#facc15', '#facc15', '#f9a8d4'),
        P('midnight', 'Midnight', '#1e1b4b', '#818cf8', '#c7d2fe', '#fde047', '#fde047', '#818cf8'),
        P('mossfeather', 'Mossfeather', '#4d7c0f', '#a3e635', '#ecfccb', '#fde047', '#f59e0b', '#bef264')
    ],
    // Gemshell: main = skin, second = shell, accent = crystals.
    gemshell: [
        P('amethyst', 'Amethyst', '#86b049', '#6d28d9', '#fef3c7', '#c084fc', '#7c3aed', '#c084fc'),
        P('emerald', 'Emerald', '#9ca34a', '#047857', '#fef9c3', '#34d399', '#047857', '#6ee7b7'),
        P('rubyback', 'Rubyback', '#a8a29e', '#9f1239', '#fafaf9', '#fb7185', '#be123c', '#fb7185'),
        P('sapphire', 'Sapphire', '#94a3b8', '#1e40af', '#f1f5f9', '#60a5fa', '#1d4ed8', '#93c5fd'),
        P('topaz', 'Topaz', '#a16207', '#ca8a04', '#fef3c7', '#fde047', '#b45309', '#fde047'),
        P('rosequartz', 'Rose Quartz', '#d6b4a7', '#db2777', '#fff1f2', '#f9a8d4', '#be185d', '#f9a8d4'),
        P('obsidian', 'Obsidian', '#57534e', '#18181b', '#d6d3d1', '#a78bfa', '#a78bfa', '#a78bfa'),
        P('jadeshell', 'Jadeshell', '#65a30d', '#15803d', '#ecfccb', '#86efac', '#166534', '#86efac'),
        P('opal', 'Opal', '#cbd5e1', '#7dd3fc', '#ffffff', '#f0abfc', '#0ea5e9', '#e9d5ff'),
        P('mossback', 'Mossback', '#78716c', '#4d7c0f', '#e7e5e4', '#a3e635', '#3f6212', '#bef264')
    ],
    // Starfoal: main = coat, second = mane and tail, accent = horn and stars.
    starfoal: [
        P('stardust', 'Stardust', '#f5f3ff', '#a78bfa', '#ffffff', '#fde68a', '#6d28d9', '#c4b5fd'),
        P('nebula', 'Nebula', '#c7d2fe', '#f472b6', '#eef2ff', '#fde047', '#4338ca', '#f9a8d4'),
        P('cometblue', 'Cometblue', '#bfdbfe', '#38bdf8', '#eff6ff', '#e0f2fe', '#1d4ed8', '#7dd3fc'),
        P('rosecomet', 'Rosecomet', '#fce7f3', '#fb7185', '#fff1f2', '#fcd34d', '#be185d', '#fda4af'),
        P('galaxy', 'Galaxy', '#3730a3', '#e879f9', '#a5b4fc', '#fde047', '#f0abfc', '#c084fc'),
        P('aurorafoal', 'Aurora', '#ecfeff', '#2dd4bf', '#ffffff', '#c4b5fd', '#0f766e', '#5eead4'),
        P('sunrisefoal', 'Sunrise', '#ffedd5', '#fb923c', '#fff7ed', '#fde047', '#c2410c', '#fdba74'),
        P('moonsilver', 'Moonsilver', '#e2e8f0', '#94a3b8', '#f8fafc', '#c7d2fe', '#334155', '#cbd5e1'),
        P('twilight', 'Twilight', '#7c3aed', '#fbcfe8', '#ddd6fe', '#fef08a', '#fde68a', '#e9d5ff'),
        P('cottoncandy', 'Cotton Candy', '#fbcfe8', '#7dd3fc', '#fdf2f8', '#fde68a', '#db2777', '#bae6fd')
    ],
    // Cloverhop: main = fur, second = clover, accent = lucky gold.
    cloverhop: [
        P('clovermint', 'Clovermint', '#f5f5f4', '#22c55e', '#ffffff', '#facc15', '#15803d', '#86efac'),
        P('honeyhop', 'Honeyhop', '#e7b97a', '#4ade80', '#fef3c7', '#fbbf24', '#78350f', '#fde68a'),
        P('cocoa', 'Cocoa', '#8b5e3c', '#65a30d', '#f5deb3', '#facc15', '#3f2a1d', '#bef264'),
        P('snowdrop', 'Snowdrop', '#ffffff', '#34d399', '#fdf2f8', '#f9a8d4', '#be185d', '#a7f3d0'),
        P('lilachop', 'Lilac', '#ddd6fe', '#4ade80', '#f5f3ff', '#fde047', '#6d28d9', '#c4b5fd'),
        P('peachfuzz', 'Peachfuzz', '#fed7aa', '#22c55e', '#fff7ed', '#fbbf24', '#c2410c', '#fdba74'),
        P('greymist', 'Greymist', '#a8a29e', '#16a34a', '#f5f5f4', '#fde047', '#1c1917', '#86efac'),
        P('goldrush', 'Goldrush', '#fcd34d', '#15803d', '#fffbeb', '#fef08a', '#92400e', '#fde047'),
        P('moonhare', 'Moonhare', '#cbd5e1', '#2dd4bf', '#f8fafc', '#e0e7ff', '#334155', '#99f6e4'),
        P('rosebud', 'Rosebud', '#fbcfe8', '#4ade80', '#fff1f2', '#fde047', '#9d174d', '#f9a8d4')
    ]
};

// ─── Forms: 3 per class. A form fixes the silhouette parts; the palette paints them. ──

export const FAMILIAR_FORMS = {
    emberfang: [
        { key: 'glider', label: 'Glider', crown: ['curvedHorns'], tail: 'spade', wings: 'bat', wingScale: 1.1 },
        { key: 'brawler', label: 'Brawler', crown: ['ramHorns'], tail: 'spiked', wings: 'bat', wingScale: 0.85, body: 'stout' },
        { key: 'flicker', label: 'Flicker', crown: ['nubHorns', 'spikeCrest'], tail: 'flame', wings: 'bat', wingScale: 1 }
    ],
    frostpaw: [
        { key: 'prowler', label: 'Prowler', crown: ['foxEars'], tail: 'fluffy' },
        { key: 'mystic', label: 'Mystic', crown: ['longEars'], tail: 'fluffy', legendTail: 'twinFluffy', legendWings: 'crystal' },
        { key: 'tundra', label: 'Tundra', crown: ['tuftedEars'], tail: 'fluffy', ruff: true }
    ],
    thornback: [
        { key: 'sprout', label: 'Sprout', crown: ['leafSprout'], tail: 'stub' },
        { key: 'bloom', label: 'Bloom', crown: ['flowerSprout'], tail: 'stub' },
        { key: 'cap', label: 'Toadcap', crown: ['mushroomCap'], tail: 'stub' }
    ],
    veilshade: [
        { key: 'stalker', label: 'Stalker', crown: ['catEars'], tail: 'curl' },
        { key: 'seer', label: 'Seer', crown: ['catEars', 'crescentHorns'], tail: 'wisp' },
        { key: 'phantom', label: 'Phantom', crown: ['starEars'], tail: 'wisp' }
    ],
    sparkling: [
        { key: 'songbird', label: 'Songbird', crown: ['plumeCrest'], tail: 'plume' },
        { key: 'sunburst', label: 'Sunburst', crown: ['sunCrest'], tail: 'ribbon' },
        { key: 'flare', label: 'Flare', crown: ['flameCrest'], tail: 'plume' }
    ],
    tidefin: [
        { key: 'brook', label: 'Brook', crown: ['otterEars'], tail: 'otterTail' },
        { key: 'reef', label: 'Reef', crown: ['finEars'], tail: 'otterTail' },
        { key: 'pearl', label: 'Pearl', crown: ['otterEars', 'pearlCrest'], tail: 'otterTail' }
    ],
    stormwing: [
        { key: 'hoot', label: 'Hooter', crown: ['owlEars'], tail: 'owlTail' },
        { key: 'barn', label: 'Barn', crown: [], tail: 'owlTail' },
        { key: 'gale', label: 'Gale', crown: ['owlEars', 'plumeCrest'], tail: 'owlTail' }
    ],
    gemshell: [
        { key: 'pebble', label: 'Pebble', crown: [], tail: 'stub' },
        { key: 'geode', label: 'Geode', crown: ['gemSpike'], tail: 'stub' },
        { key: 'moss', label: 'Mossy', crown: ['leafSprout'], tail: 'stub' }
    ],
    starfoal: [
        { key: 'dreamer', label: 'Dreamer', crown: ['ponyEars', 'unicornHorn'], tail: 'maneTail' },
        { key: 'comet', label: 'Comet', crown: ['ponyEars', 'blazeStar'], tail: 'maneTail' },
        { key: 'moonlit', label: 'Moonlit', crown: ['ponyEars', 'moonClip'], tail: 'maneTail' }
    ],
    cloverhop: [
        { key: 'meadow', label: 'Meadow', crown: ['hopEars'], tail: 'cottonTail' },
        { key: 'lop', label: 'Lop', crown: ['lopEars'], tail: 'cottonTail' },
        { key: 'sprig', label: 'Sprig', crown: ['hopEars', 'cloverSprig'], tail: 'cottonTail' }
    ]
};

const TYPE_LABELS = {
    emberfang: 'Emberfang', frostpaw: 'Frostpaw', thornback: 'Thornback', veilshade: 'Veilshade', sparkling: 'Sparkling',
    tidefin: 'Tidefin', stormwing: 'Stormwing', gemshell: 'Gemshell', starfoal: 'Starfoal', cloverhop: 'Cloverhop'
};

// Parts each class can lend to another (the rare cross-breed).
const CROSS_PARTS = {
    emberfang: { tail: 'flame', crown: 'nubHorns', wings: 'bat', noun: { tail: 'flame tail', crown: 'dragon horns', wings: 'dragon wings' } },
    frostpaw: { tail: 'fluffy', crown: 'crystalEars', wings: 'crystal', noun: { tail: 'fox tail', crown: 'crystal ears', wings: 'ice wings' } },
    thornback: { tail: 'leafTail', crown: 'leafSprout', wings: 'leaf', noun: { tail: 'leaf tail', crown: 'little sprout', wings: 'leaf wings' } },
    veilshade: { tail: 'wisp', crown: 'crescentHorns', wings: 'smoke', noun: { tail: 'shadow tail', crown: 'moon horns', wings: 'shadow wings' } },
    sparkling: { tail: 'plume', crown: 'heartCrest', wings: 'fairy', noun: { tail: 'plume tail', crown: 'heart crest', wings: 'fairy wings' } },
    tidefin: { tail: 'flukeTail', crown: 'finEars', wings: 'fin', noun: { tail: 'fish tail', crown: 'fin ears', wings: 'sea fins' } },
    stormwing: { tail: 'owlTail', crown: 'boltCrest', wings: 'storm', noun: { tail: 'owl tail', crown: 'lightning crest', wings: 'storm wings' } },
    gemshell: { tail: 'stub', crown: 'gemSpike', wings: 'crystal', noun: { tail: 'stubby tail', crown: 'crystal spike', wings: 'crystal wings' } },
    starfoal: { tail: 'maneTail', crown: 'unicornHorn', wings: 'astral', noun: { tail: 'starry mane', crown: 'unicorn horn', wings: 'astral wings' } },
    cloverhop: { tail: 'cottonTail', crown: 'cloverSprig', wings: 'clover', noun: { tail: 'cotton tail', crown: 'four-leaf clover', wings: 'clover wings' } }
};

const EYE_STYLES = {
    emberfang: [['gem', 3], ['round', 3], ['big', 2], ['star', 1], ['happy', 1]],
    frostpaw: [['round', 3], ['big', 3], ['happy', 2], ['star', 1], ['gem', 1]],
    thornback: [['round', 4], ['big', 2], ['happy', 2], ['star', 1]],
    veilshade: [['moon', 4], ['gem', 2], ['big', 2], ['star', 1]],
    sparkling: [['big', 3], ['star', 3], ['round', 2], ['happy', 2]],
    tidefin: [['round', 3], ['big', 3], ['happy', 2], ['star', 1], ['gem', 1]],
    stormwing: [['big', 5], ['round', 2], ['star', 2], ['gem', 1]],
    gemshell: [['round', 3], ['happy', 3], ['gem', 2], ['big', 1], ['star', 1]],
    starfoal: [['big', 3], ['star', 3], ['round', 2], ['happy', 2]],
    cloverhop: [['round', 3], ['big', 3], ['happy', 3], ['star', 1]]
};
const EYE_LABELS = { sleepy: 'Sleepy eyes', almond: 'Almond eyes', tall: 'Tall eyes', button: 'Button eyes', sparkle: 'Sparkling eyes', slit: 'Cat eyes', heart: 'Heart eyes', wide: 'Surprised eyes', lashes: 'Long lashes', round: 'Bright eyes', big: 'Wide eyes', gem: 'Gem eyes', star: 'Starry eyes', happy: 'Smiling eyes', moon: 'Moonglow eyes' };

const MARKINGS = [['none', 3], ['spots', 3], ['stripes', 2], ['scales', 2], ['stars', 2], ['swirl', 1], ['freckles', 2], ['runes', 1]];
const MARKING_LABELS = { none: 'Plain coat', spots: 'Spotted', stripes: 'Striped', scales: 'Scaled', stars: 'Star-flecked', swirl: 'Swirl mark', freckles: 'Freckled', runes: 'Rune-marked' };

const KEEPSAKES = [['none', 5], ['scarf', 2], ['bell', 2], ['bandana', 1], ['gem', 1], ['bow', 2], ['flower', 2]];
const KEEPSAKE_LABELS = { none: '', scarf: 'Cosy scarf', bell: 'Silver bell', bandana: 'Bandana', gem: 'Gem pendant', bow: 'Ribbon bow', flower: 'Flower' };
const KEEPSAKE_COLOURS = ['#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f59e0b', '#ec4899', '#14b8a6', '#f8fafc'];

/** All 30 named presets for a class. */
export function getFamiliarPresets(typeId) {
    const palettes = FAMILIAR_PALETTES[typeId] || [];
    const forms = FAMILIAR_FORMS[typeId] || [];
    const out = [];
    for (const palette of palettes) {
        for (const form of forms) {
            out.push({ id: `${palette.key}-${form.key}`, label: `${palette.label} ${form.label}`, palette, form });
        }
    }
    return out;
}

function findPreset(typeId, presetId) {
    return getFamiliarPresets(typeId).find((p) => p.id === presetId) || null;
}

/** A brand-new random look for a freshly bought egg. */
export function createFamiliarLook(typeId, rand = Math.random) {
    const presets = getFamiliarPresets(typeId);
    const preset = presets.length ? presets[Math.floor(rand() * presets.length) % presets.length] : null;
    return { v: FAMILIAR_LOOK_VERSION, preset: preset?.id || '', seed: Math.floor(rand() * 2147483646) + 1 };
}

/**
 * The look an older familiar gets on first sight of the new art. It is deterministic, so every
 * screen agrees before it is ever saved, and it keeps the variant name the child already knows.
 */
export function legacyFamiliarLook(typeId, studentId = '', variantKey = '') {
    const palettes = FAMILIAR_PALETTES[typeId] || [];
    const forms = FAMILIAR_FORMS[typeId] || [];
    const palette = palettes.find((p) => p.key === variantKey) || palettes[hashString(`${typeId}:${studentId}:palette`) % Math.max(1, palettes.length)];
    const form = forms[hashString(`${typeId}:${studentId}:form`) % Math.max(1, forms.length)];
    return {
        v: FAMILIAR_LOOK_VERSION,
        preset: palette && form ? `${palette.key}-${form.key}` : '',
        seed: (hashString(`${typeId}:${studentId}:seed`) % 2147483646) + 1
    };
}

/** The look to draw for a saved familiar, falling back to the legacy look when none is saved yet. */
export function resolveFamiliarLook(familiar, studentId = '') {
    const typeId = familiar?.typeId;
    const look = familiar?.look;
    if (look && findPreset(typeId, look.preset) && Number(look.seed) > 0) return look;
    return legacyFamiliarLook(typeId, studentId, familiar?.variant?.key || '');
}

// ─── Growth genes: how THIS familiar evolves ──────────────────────────────────
// Rolled from the same saved seed on a separate stream (so the colours, eyes and markings a
// child already knows never change). They decide the build, which of three evolution paths
// the class signature takes from form 3, the form-4 regalia, the Mythic extra, a chest
// emblem, a cape or mantle, ankle bands, a Mythic crown and the shape of the ground sigil.
// Two children with the same egg and even the same colours almost never grow the same way.
export const GROWTH_LABELS = {
    build: { sturdy: 'Sturdy build', chubby: 'Round build', sleek: 'Sleek build' },
    emblem: { gem: 'Gem emblem', star: 'Star emblem', moon: 'Moon emblem', sun: 'Sun emblem', heart: 'Heart emblem', rune: 'Rune emblem', leaf: 'Leaf emblem' },
    mantle: { cape: 'Hero cape', mantle: 'Short mantle', scarfCape: 'Banner cape' },
    crown5: { circlet: 'Gold circlet', laurel: 'Golden laurel', tiara: 'Tiara', starDiadem: 'Star diadem', flowerCrown: 'Flower crown', horned: 'Horned crown' },
    regalia4: ['', 'Orbit of charms', 'Rune circle', 'Wings of light', 'Starburst'],
    extra5: { motesOrbit: 'Orbit of charms', runeCircle: 'Rune circle', lightWings: 'Wings of light', starburst: 'Starburst', petalHalo: 'Petal halo' },
    tuft: { cowlick: 'Cowlick', curl: 'Curly tuft', spikes: 'Spiky tuft', floof: 'Fluffy floof', antenna: 'Star antenna', twinCurl: 'Twin curls', leafy: 'Leafy tuft' },
    faceMark: { star: 'Star mark', heart: 'Heart mark', crescent: 'Moon mark', diamond: 'Diamond mark', dots: 'Three dots', blaze: 'White blaze' },
    cheek: { freckles: 'Cheek freckles', swirls: 'Cheek swirls', whiskerStripes: 'Whisker stripes', hearts: 'Heart cheeks' },
    coat: { eyePatch: 'Eye patch', socks: 'Little socks', saddle: 'Saddle coat', bellyStar: 'Star belly', twoTone: 'Two-tone coat' },
    pattern: { rosettes: 'Rosettes', tigerBack: 'Tiger back', constellation: 'Constellation coat', zigzag: 'Zigzag coat', hearts: 'Heart coat', bands: 'Banded coat' },
    gear: { glasses: 'Round glasses', monocle: 'Monocle', earring: 'Gold earring', sash: 'Adventurer sash', satchel: 'Tiny satchel', leafCape: 'Leaf cloak' },
    regaliaB: { rainbowArc: 'Rainbow arc', lanternOrbit: 'Lantern orbit', featherFan: 'Feather fan', bubbleOrbit: 'Bubble orbit' },
    sigil: { ring: 'Rune ring', star: 'Star sigil', hex: 'Hex sigil', flower: 'Flower sigil', moon: 'Moon sigil', sun: 'Sun sigil' }
};

function rollGrowthGenes(typeId, seed) {
    const rand = seededRandom(hashString(`${typeId}:${seed}:growth`));
    return {
        build: weighted(rand, [['sturdy', 3], ['chubby', 2], ['sleek', 2]]),
        path: Math.floor(rand() * 3),
        regalia4: weighted(rand, [[0, 3], [1, 1], [2, 1], [3, 1], [4, 1]]),
        extra5: weighted(rand, [['none', 2], ['motesOrbit', 1], ['runeCircle', 1], ['lightWings', 1], ['starburst', 1], ['petalHalo', 1]]),
        emblem: weighted(rand, [['none', 3], ['gem', 1], ['star', 1], ['moon', 1], ['sun', 1], ['heart', 1], ['rune', 1], ['leaf', 1]]),
        mantle: weighted(rand, [['none', 4], ['cape', 2], ['mantle', 2], ['scarfCape', 1]]),
        bands: rand() < 0.4,
        crown5: weighted(rand, [['none', 3], ['circlet', 1], ['laurel', 1], ['tiara', 1], ['starDiadem', 1], ['flowerCrown', 1], ['horned', 1]]),
        sigil: pick(rand, ['ring', 'star', 'hex', 'flower', 'moon', 'sun']),
        hornGrowth: 0.9 + rand() * 0.24,
        wingGrowth: 0.92 + rand() * 0.18,
        shell: pick(rand, ['dots', 'zigzag', 'stripes', 'stars', 'hearts']),
        tuft: weighted(rand, [['none', 3], ['cowlick', 1], ['curl', 1], ['spikes', 1], ['floof', 1], ['antenna', 1], ['twinCurl', 1], ['leafy', 1]]),
        faceMark: weighted(rand, [['none', 4], ['star', 1], ['heart', 1], ['crescent', 1], ['diamond', 1], ['dots', 1], ['blaze', 1]]),
        cheek: weighted(rand, [['none', 4], ['freckles', 1], ['swirls', 1], ['whiskerStripes', 1], ['hearts', 1]]),
        coat: weighted(rand, [['none', 3], ['eyePatch', 1], ['socks', 2], ['saddle', 1], ['bellyStar', 1], ['twoTone', 1]]),
        pattern: weighted(rand, [['none', 4], ['rosettes', 1], ['tigerBack', 1], ['constellation', 1], ['zigzag', 1], ['hearts', 1], ['bands', 1]]),
        gear: weighted(rand, [['none', 5], ['glasses', 1], ['monocle', 1], ['earring', 1], ['sash', 1], ['satchel', 1], ['leafCape', 1]]),
        armour: weighted(rand, [['none', 3], ['shoulderPlates', 1], ['chestPlate', 1], ['vambraces', 1]]),
        regaliaB: weighted(rand, [['none', 3], ['rainbowArc', 1], ['banners', 1], ['lanternOrbit', 1], ['featherFan', 1], ['bubbleOrbit', 1]]),
        ...rollSculpture(typeId, seed)
    };
}

// A third stream, so everything above stays what each child already knows: which of three sculpted
// tails and bodies it has, its very own proportions, and the design, shape and shade of its egg.
const between = (rand, low, high) => Math.round((low + rand() * (high - low)) * 1000) / 1000;
const CLOTHS = ['#dc2626', '#2563eb', '#15803d', '#7e22ce', '#c2410c', '#be185d', '#0f766e', '#1e3a8a', '#a16207', '#475569'];
function rollSculpture(typeId, seed) {
    const rand = seededRandom(hashString(`${typeId}:${seed}:sculpture`));
    return {
        sculpt: { tail: Math.floor(rand() * 3), body: Math.floor(rand() * 3) },
        cloth: pick(rand, CLOTHS),
        shades: [between(rand, -9, 9), between(rand, -0.06, 0.06), between(rand, -14, 14), between(rand, -0.05, 0.05), between(rand, -16, 16)],
        shape: { head: between(rand, 0.94, 1.07), ears: between(rand, 0.95, 1.06), wide: between(rand, 0.95, 1.07), legs: between(rand, 0.93, 1.08), tail: between(rand, 0.86, 1.14), tailTurn: between(rand, -9, 9), wings: between(rand, 0.9, 1.12), eyes: between(rand, 0.94, 1.07), nod: between(rand, -4, 4) },
        egg: { design: Math.floor(rand() * 3), paint: pick(rand, ['accent', 'belly', 'light', 'dark']), wide: between(rand, 0.92, 1.08), tall: between(rand, 0.94, 1.06), lean: between(rand, -5, 5), size: between(rand, 0.95, 1.03), hue: between(rand, -10, 10), light: between(rand, -0.06, 0.06) }
    };
}

// A fifth stream: the shapes. Which ears (or horns, or crest), tail, wings and eyes it was born with, and how much of
// each. Heads 0-2 are the species' own three; 3-11 are the same three faces with other ears (familiarArt/shapes.mjs).
function rollShapes(typeId, seed, own) {
    const rand = seededRandom(hashString(`${typeId}:${seed}:shapes`));
    const head = Math.floor(rand() * (3 + EARS[typeId].length)); const tail = rand() < 0.3 ? own.tail : 3 + Math.floor(rand() * TAILS[typeId].length);
    return {
        head, tail, wings: pick(rand, WINGS), eyes: rand() < 0.62 ? pick(rand, Object.keys(MORE_EYES)) : null,
        shape: { head: between(rand, 0.9, 1.12), ears: between(rand, 0.94, 1.08), wide: between(rand, 0.92, 1.12), legs: between(rand, 0.86, 1.16), tail: between(rand, 0.76, 1.22), tailTurn: between(rand, -13, 13), wings: between(rand, 0.82, 1.2), eyes: between(rand, 0.86, 1.13), eyesTall: between(rand, 0.9, 1.08), nod: between(rand, -5, 5) }
    };
}

// A fourth stream: the colours. The palette says which family of colours a familiar comes from (a Midnight Barn owl
// is a dark blue one); its own coat shade, second colour, tips, tummy and eyes are its alone, so children who drew
// the same palette can still tell their familiars apart from across the room.
const IRISES = ['#f59e0b', '#fde047', '#22c55e', '#0d9488', '#38bdf8', '#2563eb', '#8b5cf6', '#c026d3', '#f43f5e', '#b45309', '#65a30d', '#a5f3fc'];
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a, b, t) => { const [x, y] = [channels(a), channels(b)]; return `#${x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('')}`; };
/** How far apart two colours look, 0 to 765. */
export const colourGap = (a, b) => { const [x, y] = [channels(a), channels(b)]; return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0); };

function ownColours(typeId, seed, base) {
    const rand = seededRandom(hashString(`${typeId}:${seed}:colours`));
    const family = FAMILIAR_PALETTES[typeId] || [base];
    const [h, s, l] = hexToHsl(base.main);
    // Snow, soot and silver have no colour to turn: they take a tint of their own instead.
    const plain = s < 0.22 || l > 0.86 || l < 0.12;
    const main = plain
        ? blend(base.main, hslToHex(rand() * 360, 0.75, l > 0.5 ? 0.72 : 0.34), between(rand, 0.06, 0.4))
        : hslToHex(h + between(rand, -34, 34), s * between(rand, 0.72, 1.12), l + between(rand, -0.09, 0.12));
    const from = (own, clear) => {
        const others = Array.from({ length: 8 }, () => pick(rand, family)[rand() < 0.5 ? 'second' : 'accent']).map((c) => shiftHue(c, rand() < 0.3 ? between(rand, 80, 280) : between(rand, -20, 20)));
        const keep = shiftHue(own, between(rand, -24, 24));
        return [...(rand() < 0.3 ? [keep, ...others] : [...others, keep])].find(clear) || keep;
    };
    const second = from(base.second, (c) => colourGap(c, main) > 130);
    const accent = from(base.accent, (c) => colourGap(c, main) > 110 && colourGap(c, second) > 90);
    const belly = rand() < 0.4 ? shiftHue(base.belly, between(rand, -30, 30)) : blend(rand() < 0.5 ? second : accent, '#fffaf0', between(rand, 0.66, 0.9));
    const eye = rand() < 0.2 ? base.eye : pick(rand, IRISES);
    return { main, second, belly, accent, eye, glow: rand() < 0.5 ? base.glow : blend(second, '#ffffff', 0.2) };
}

/** Every familiar grows through five forms. */
const FAMILIAR_FORM_COUNT = 5;

/** The growth traits this familiar has shown so far (for the Den's trait list). */
export function familiarGrowthTraits(genome, level) {
    const gr = genome?.growth;
    const lvl = Math.max(1, Math.min(FAMILIAR_FORM_COUNT, Math.floor(Number(level)) || 1));
    if (!gr) return [];
    const out = [...shapeTraits(genome.typeId, gr.sculpt, lvl, genome.crossbreed?.slot === 'wings', genome.crossbreed?.slot === 'tail'), GROWTH_LABELS.build[gr.build], GROWTH_LABELS.tuft[gr.tuft], GROWTH_LABELS.faceMark[gr.faceMark], GROWTH_LABELS.cheek[gr.cheek], GROWTH_LABELS.coat[gr.coat]];
    if (lvl >= 2) out.push(GROWTH_LABELS.pattern[gr.pattern], GROWTH_LABELS.gear[gr.gear]);
    if (lvl >= 3) out.push(GROWTH_LABELS.sigil[gr.sigil]);
    if (lvl >= 4) {
        if (gr.regalia4 && lvl === 4) out.push(GROWTH_LABELS.regalia4[gr.regalia4]);
        if (gr.emblem !== 'none') out.push(GROWTH_LABELS.emblem[gr.emblem]);
        if (gr.mantle !== 'none') out.push(GROWTH_LABELS.mantle[gr.mantle]);
        if (gr.bands || gr.armour === 'vambraces') out.push('Golden bands');
    }
    if (lvl === 5) {
        if (gr.extra5 !== 'none') out.push(GROWTH_LABELS.extra5[gr.extra5]);
        if (gr.crown5 !== 'none') out.push(GROWTH_LABELS.crown5[gr.crown5]);
        out.push(GROWTH_LABELS.regaliaB[gr.regaliaB]);
    }
    return out.filter(Boolean);
}

/**
 * Turn a saved look into a full genome: palette, parts and personal traits.
 * @returns {object|null}
 */
export function describeFamiliar(typeId, look) {
    const preset = findPreset(typeId, look?.preset) || getFamiliarPresets(typeId)[0];
    if (!preset) return null;
    const rand = seededRandom(look?.seed || hashString(`${typeId}:${look?.preset}`));

    const hueJitter = (rand() - 0.5) * 12;
    const base = preset.palette;
    const own = ownColours(typeId, look?.seed || hashString(`${typeId}:${look?.preset}`), base);
    const palette = {
        ...base,
        ...own,
        main: shiftHue(own.main, hueJitter),
        second: shiftHue(own.second, hueJitter * 0.6)
    };

    let eyes = weighted(rand, EYE_STYLES[typeId] || EYE_STYLES.emberfang);
    const marking = weighted(rand, MARKINGS);
    const keepsake = weighted(rand, KEEPSAKES);
    const keepsakeColour = pick(rand, KEEPSAKE_COLOURS);
    const blush = rand() < 0.6;
    const shiny = rand() < 1 / 30;
    const voice = 0.86 + rand() * 0.32;

    let crossbreed = null;
    if (rand() < 0.14) {
        const donors = Object.keys(CROSS_PARTS).filter((t) => t !== typeId);
        const donor = pick(rand, donors);
        const slot = pick(rand, ['tail', 'crown', 'wings']);
        crossbreed = { donor, slot, part: CROSS_PARTS[donor][slot], label: `${TYPE_LABELS[donor]} ${CROSS_PARTS[donor].noun[slot]}` };
    }

    const born = look?.seed || hashString(`${typeId}:${look?.preset}`);
    const growth = rollGrowthGenes(typeId, born);
    const shapes = rollShapes(typeId, born, growth.sculpt);
    growth.sculpt = { head: shapes.head, tail: shapes.tail, body: growth.sculpt.body, wings: shapes.wings };
    growth.shape = shapes.shape;
    eyes = shapes.eyes || eyes;

    const traits = [preset.label, EYE_LABELS[eyes], MARKING_LABELS[marking], KEEPSAKE_LABELS[keepsake]].filter(Boolean);
    if (crossbreed) traits.push(`Cross-breed: ${crossbreed.label}`);
    if (shiny) traits.unshift('Shiny');

    // Its own shade of the family's colours.
    const [secondHue, mainLight, bellyHue, bellyLight, accentHue] = growth.shades;
    palette.main = shade(palette.main, mainLight);
    palette.second = shiftHue(palette.second, secondHue);
    palette.belly = shade(shiftHue(palette.belly, bellyHue), bellyLight);
    palette.accent = shiftHue(palette.accent, accentHue);
    growth.dusk = shade(palette.main, -0.22);
    return { typeId, preset, seed: Number(look?.seed) || 0, palette, form: preset.form, eyes, marking, keepsake, keepsakeColour, blush, shiny, voice, crossbreed, traits, growth };
}

/** The egg's shell and mark colours (the hatchling keeps sitting in the same shell). */
function eggColours(genome) {
    const pal = genome.palette;
    const paleShell = ['frostpaw', 'sparkling', 'stormwing', 'cloverhop'].includes(genome.typeId);
    let mark = paleShell ? shade(pal.second, -0.08) : genome.typeId === 'gemshell' ? pal.accent : pal.accent === '#3b3440' ? '#f97316' : pal.accent;
    if (genome.typeId === 'stormwing') mark = pal.accent;
    if (genome.typeId === 'starfoal' || genome.typeId === 'cloverhop') mark = pal.second;
    const base = paleShell ? pal.belly : genome.typeId === 'gemshell' || genome.typeId === 'tidefin' ? pal.second : pal.main;
    return { mark, base };
}

/** The egg's four colours for its picture: shell, marks, belly, accent. */
export function eggTints(genome) {
    const { mark, base } = eggColours(genome);
    const { hue, light } = genome.growth.egg;
    return [shade(shiftHue(base, hue), light), mark, genome.palette.belly, genome.palette.accent];
}

/** This familiar's own voice: its species' call for the form and the mood, a little higher or lower than its brothers'. */
export function familiarVoice(genome, level = 1, mood = 'hello') {
    return { sound: callSound(genome?.typeId || 'sparkling', level, mood), rate: genome?.voice || 1, shiny: Boolean(genome?.shiny) };
}

/** The trick each class learns at its third form (used in the Quiz of the Week). */
export const FAMILIAR_TRICKS = {
    emberfang: { name: 'Ember Puff', verb: 'puffs a wrong answer into smoke' },
    frostpaw: { name: 'Frost Whisper', verb: 'freezes a wrong answer in ice' },
    thornback: { name: 'Bramble Wall', verb: 'grows a bramble over a wrong answer' },
    veilshade: { name: 'Shadow Veil', verb: 'hides a wrong answer in shadow' },
    sparkling: { name: 'Sunbeam', verb: 'shines a light that fades a wrong answer' },
    tidefin: { name: 'Bubble Pop', verb: 'pops a wrong answer inside a bubble' },
    stormwing: { name: 'Thunderclap', verb: 'strikes a wrong answer with a tiny bolt' },
    gemshell: { name: 'Crystal Seal', verb: 'seals a wrong answer in crystal' },
    starfoal: { name: 'Wishing Star', verb: 'wishes a wrong answer away on a falling star' },
    cloverhop: { name: 'Lucky Hop', verb: 'hops on a wrong answer and it vanishes' }
};

export const FAMILIAR_TRICK_LEVEL = 3;
/** At its fifth (Mythic) form the trick can be used twice a month. */
export const FAMILIAR_MYTHIC_LEVEL = 5;

/** Month key used to limit the trick to once a month. */
export function trickMonthKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** How many times this familiar may use its trick in a month. */
export function familiarTricksPerMonth(familiar) {
    const level = Number(familiar?.level) || 0;
    if (!familiar || familiar.state !== 'alive' || level < FAMILIAR_TRICK_LEVEL) return 0;
    return level >= FAMILIAR_MYTHIC_LEVEL ? 2 : 1;
}

/** Tricks used this month (older saves only kept the month of the last use). */
export function familiarTricksUsed(familiar, date = new Date()) {
    if (!familiar || familiar.trickMonth !== trickMonthKey(date)) return 0;
    return Math.max(1, Number(familiar.trickUses) || 1);
}

export function isFamiliarTrickReady(familiar, date = new Date()) {
    return familiarTricksUsed(familiar, date) < familiarTricksPerMonth(familiar);
}
