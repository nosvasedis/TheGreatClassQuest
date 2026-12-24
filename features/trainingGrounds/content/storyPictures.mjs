/**
 * Pictures for the Pre-Junior Story Spark cards and Lucky Dip words, so children who cannot read
 * yet can still choose. Pure; used by features/storyWeaverHelpers.js.
 * Tests: tests/story-pictures.test.mjs (every Pre-Junior card and word has one).
 */
import { getLeagueKey } from '../leagueKey.mjs';

const PICTURES = Object.freeze({
    // Who
    frog: '🐸', bear: '🐻', cat: '🐱', robot: '🤖', duck: '🦆', fish: '🐟', pig: '🐷', owl: '🦉', dragon: '🐉', chick: '🐥', mouse: '🐭', bunny: '🐰', bird: '🐦', giraffe: '🦒', teddy: '🧸',
    // Where
    garden: '🌻', park: '🛝', beach: '🏖️', box: '📦', bus: '🚌', sea: '🌊', farm: '🚜', castle: '🏰', snow: '❄️', tree: '🌳', school: '🏫', moon: '🌙', forest: '🌲', kitchen: '🍳', zoo: '🦁',
    // Uh-oh
    'ball is lost': '⚽', raining: '🌧️', cake: '🍰', door: '🚪', dark: '🌑', 'hat is in the tree': '🎩', 'friend is sad': '😢', balloon: '🎈', 'very cold': '🥶', 'toy is broken': '💔', hole: '🕳️', shoes: '👟', 'car is stuck': '🚗', 'very hot': '🥵', 'fish is hungry': '🐟',
    // Lucky Dip
    star: '⭐', ball: '⚽', hat: '🎩', sun: '☀️', egg: '🥚',
    jump: '🤾', run: '🏃', sing: '🎤', swim: '🏊', fly: '🪁', dance: '💃', eat: '😋', sleep: '😴', play: '🪀', clap: '👏', hop: '🦘', look: '👀',
    big: '🐘', little: '🐜', happy: '😀', sad: '😢', red: '🔴', blue: '🔵', funny: '🤪', sleepy: '🥱', hot: '🥵', cold: '🥶', yellow: '🟡', green: '🟢', fast: '🐆', slow: '🐢'
});
// Longest first, so "The hat is in the tree!" shows the hat and "a sleepy owl" the owl.
const PHRASES = Object.keys(PICTURES).filter((key) => key.includes(' '));

/** The picture for a Pre-Junior card or word; '' for the leagues that read. */
export function storyPicture(league, text) {
    if (getLeagueKey(league) !== 'prejunior') return '';
    const line = String(text || '').toLowerCase();
    const phrase = PHRASES.find((key) => line.includes(key));
    if (phrase) return PICTURES[phrase];
    // The thing itself stands last: "a pink pig", "on the moon".
    const found = line.match(/\p{L}+/gu)?.reverse().find((word) => PICTURES[word]);
    return found ? PICTURES[found] : '';
}
