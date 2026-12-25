// Fortune's Wheel saves a find as "🌊 Golden Tide". The Guild Hall shows the same find with a picture of its own
// (assets/guild-hall/prizes, hung on `.ghp--<name>` in styles/guild_prizes.css) in the Fortune Ledger and the
// Guild Spotlight. Pure markup: no app state.
import { GOLD_COIN_HTML } from '../utils/goldCoin.js';
import { guildIconHtml } from './guildIcons.mjs';

const GOLD = new Set(['🪙', '💰']);

/** Signs the Hall already has an icon for. */
const HALL = {
    '⭐': 'star', '🌟': 'star', '⚜': 'glory', '👑': 'crown', '🎁': 'gift', '🏆': 'trophy',
    '✨': 'sparkle', '🎵': 'note', '🌬': 'wind',
};

/** Signs with a picture of their own. */
export const PRIZE_PICTURES = {
    '🗺': 'map', '🎒': 'pack', '🌠': 'shooting', '🪨': 'rock', '🪧': 'signpost', '🪞': 'mirror',
    '🧾': 'receipt', '🧭': 'compass', '🧞': 'lamp', '🦹': 'mask', '🦁': 'sphinx', '🤹': 'juggle',
    '🚩': 'pennant', '🙃': 'flip', '🗣': 'whisper', '🗝': 'key', '🕵': 'spy', '🕳': 'pouch',
    '🔮': 'orb', '🔥': 'flame', '🔄': 'swap', '📦': 'chest', '📜': 'letter', '📚': 'books',
    '💝': 'heart', '👺': 'goblin', '🐉': 'dragon', '🏹': 'bow', '🏰': 'tower', '🎲': 'dice',
    '🎯': 'target', '🎭': 'theatre', '🎪': 'tent', '🎤': 'mic', '🎆': 'firework', '🍗': 'feast',
    '🍎': 'apple', '🍀': 'clover', '🌫': 'fog', '🌪': 'tornado', '🌧': 'rain', '🌑': 'eclipse',
    '🌌': 'galaxy', '🌊': 'wave', '🌈': 'rainbow', '🌅': 'dawn', '🃏': 'card', '⛈': 'thunder',
    '🌩': 'thunder', '⚡': 'bolt', '⚖': 'scales', '☄': 'comet', '⏰': 'clock',
};

const SIGN = /\p{Extended_Pictographic}\uFE0F?/gu;
const bare = (emoji) => String(emoji || '').replace(/\uFE0F/g, '');

export function hasPrizePicture(emoji) {
    const key = bare(emoji);
    return GOLD.has(key) || key in HALL || key in PRIZE_PICTURES;
}

/** The picture for a find's sign, as tall as its words unless a class says otherwise. */
export function prizeIconHtml(emoji) {
    const key = bare(emoji);
    if (GOLD.has(key)) return GOLD_COIN_HTML;
    if (PRIZE_PICTURES[key]) return `<i class="ghi ghp ghp--${PRIZE_PICTURES[key]}" aria-hidden="true"></i>`;
    return guildIconHtml(HALL[key] || 'sparkle');
}

/** "🌪️ Whirlwind → 🌊 Golden Tide" → its first sign, and the words alone. */
export function splitPrizeLabel(label) {
    const text = String(label || '');
    const sign = text.match(SIGN)?.[0] || '✨';
    return [sign, text.replace(SIGN, '').replace(/\s+/g, ' ').trim() || 'A spin'];
}
